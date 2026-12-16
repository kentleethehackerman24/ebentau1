import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import crypto from 'crypto';
import { deriveRefundStatus, sumProcessedRefunds } from '@/lib/refund-policy';
import { formatPHP } from '@/lib/utils';

const PAYMONGO_WEBHOOK_SECRET = process.env.PAYMONGO_WEBHOOK_SECRET!;

interface PayMongoEvent {
  id: string;
  type: string;
  data: {
    id: string;
    type: string;
    attributes: any;
  };
}

async function verifySignature(
  rawBody: string,
  signatureHeader: string | null
): Promise<boolean> {
  if (!signatureHeader) return false;

  // PayMongo uses: t=<timestamp>,v1=<signature>
  const parts = signatureHeader.split(',');
  let timestamp = '';
  let signature = '';

  for (const part of parts) {
    if (part.startsWith('t=')) timestamp = part.slice(2);
    if (part.startsWith('v1=')) signature = part.slice(3);
  }

  if (!timestamp || !signature) return false;

  // Check timestamp (prevent replay attacks - 5 min tolerance)
  const eventTime = parseInt(timestamp, 10) * 1000;
  const now = Date.now();
  if (Math.abs(now - eventTime) > 5 * 60 * 1000) {
    console.warn('PayMongo webhook timestamp too old');
    return false;
  }

  // Compute expected signature
  const signedPayload = `${timestamp}.${rawBody}`;
  const expectedSignature = crypto
    .createHmac('sha256', PAYMONGO_WEBHOOK_SECRET)
    .update(signedPayload)
    .digest('hex');

  // Constant-time comparison
  return crypto.timingSafeEqual(
    Buffer.from(signature, 'hex'),
    Buffer.from(expectedSignature, 'hex')
  );
}

async function processEvent(event: PayMongoEvent) {
  const { id: eventId, type, data } = event;

  // Idempotency check
  const existing = await prisma.webhookEvent.findUnique({
    where: { eventId },
  });
  if (existing) {
    console.log(`Webhook event ${eventId} already processed`);
    return { processed: false, reason: 'duplicate' };
  }

  await prisma.webhookEvent.create({
    data: {
      eventId,
      type,
      payloadJson: data as any,
    },
  });

  switch (type) {
    case 'checkout_session.payment.paid':
    case 'payment.paid': {
      const payment = data.attributes;
      const metadata = payment.metadata || {};
      const orderId = metadata.order_id;
      const paymentIntentId = payment.id;
      const paymentMethod = payment.payment_method_type || 'unknown';

      if (!orderId) {
        console.warn('No order_id in payment metadata');
        return { processed: true };
      }

      // Retrieve order
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { items: true, buyer: true, seller: true, meetupSpot: true },
      });

      if (!order) {
        console.error(`Order ${orderId} not found`);
        return { processed: true };
      }

      // Verify amount matches
      const expectedAmount = order.totalCentavos;
      const actualAmount = payment.amount;
      if (expectedAmount !== actualAmount) {
        console.error(`Amount mismatch for order ${orderId}: expected ${expectedAmount}, got ${actualAmount}`);
        // Flag for admin review
        await prisma.payment.updateMany({
          where: { orderId },
          data: { rawJson: { ...payment, amountMismatch: true } as any },
        });
      }

      // Update order status
      await prisma.$transaction(async (tx) => {
        // Update order
        await tx.order.update({
          where: { id: orderId },
          data: {
            status: 'PAID_HELD',
            paymongoCheckoutId: payment.checkout_session_id || null,
          },
        });

        // Update payment
        await tx.payment.updateMany({
          where: { orderId },
          data: {
            providerPaymentId: paymentIntentId,
            method: paymentMethod,
            status: 'PAID',
            amountCentavos: actualAmount,
            paidAt: new Date(),
            rawJson: payment as any,
          },
        });

        // Create notifications
        await tx.notification.createMany({
          data: [
            {
              userId: order.buyerId,
              type: 'ORDER_PAID',
              payloadJson: { orderId, orderNumber: order.orderNumber, amount: actualAmount },
            },
            {
              userId: order.sellerId,
              type: 'ORDER_RECEIVED',
              payloadJson: { orderId, orderNumber: order.orderNumber, amount: actualAmount },
            },
          ],
        });

        // Audit log
        await tx.auditLog.create({
          data: {
            actorId: 'system',
            action: 'ORDER_PAID',
            entityType: 'Order',
            entityId: orderId,
            metaJson: { paymentIntentId, paymentMethod, amount: actualAmount },
          },
        });
      });

      console.log(`Order ${orderId} marked as PAID_HELD`);
      break;
    }

    case 'payment.failed': {
      const payment = data.attributes;
      const metadata = payment.metadata || {};
      const orderId = metadata.order_id;

      if (orderId) {
        await prisma.$transaction(async (tx) => {
          await tx.order.update({
            where: { id: orderId },
            data: { status: 'CANCELLED' },
          });

          await tx.payment.updateMany({
            where: { orderId },
            data: { status: 'FAILED', rawJson: payment as any },
          });

          // Release reserved stock
          const items = await tx.orderItem.findMany({
            where: { orderId },
            include: { listing: true },
          });

          for (const item of items) {
            if (!item.listing) continue;
            const listingId = item.listingId ?? undefined;
            if (item.listing.type === 'PRODUCT') {
              await tx.listing.update({
                where: { id: listingId },
                data: { stock: { increment: item.qty } },
              });
            } else if (item.listing.type === 'SERVICE' && ((item.listing.slots ?? 0) > 0)) {
              await tx.listing.update({
                where: { id: listingId },
                data: { slots: { increment: item.qty } },
              });
            }
          }

          const order = await tx.order.findUnique({ where: { id: orderId }, select: { buyerId: true } });
          if (order?.buyerId) {
            await tx.notification.create({
              data: {
                userId: order.buyerId,
                type: 'PAYMENT_FAILED',
                payloadJson: { orderId, reason: payment.failure_message },
              },
            });
          }
        });
      }
      break;
    }

    case 'refund.succeeded': {
      const refund = data.attributes || {};
      const providerPaymentId = refund.payment_id;
      const providerRefundId = refund.id || data.id;
      const amountCentavos = Number(refund.amount) || 0;

      // Find our payment record
      const payment = await prisma.payment.findFirst({
        where: { providerPaymentId },
      });

      if (payment && providerRefundId) {
        await prisma.$transaction(async (tx) => {
          // Refunds we initiated already have a row (PENDING); webhooks or
          // dashboard-issued refunds without one get created here. Matching on
          // providerRefundId keeps repeated events idempotent.
          const existing = await tx.refund.findFirst({
            where: { providerRefundId },
          });

          let alreadyProcessed = false;
          if (existing) {
            if (existing.status === 'PROCESSED') {
              alreadyProcessed = true;
            } else {
              await tx.refund.update({
                where: { id: existing.id },
                data: { status: 'PROCESSED' },
              });
            }
          } else {
            await tx.refund.create({
              data: {
                paymentId: payment.id,
                amountCentavos: amountCentavos || payment.amountCentavos,
                reason: refund.notes || refund.reason || 'Refund processed via PayMongo',
                providerRefundId,
                status: 'PROCESSED',
              },
            });
          }

          if (alreadyProcessed) return;

          const refunds = await tx.refund.findMany({
            where: { paymentId: payment.id },
            select: { amountCentavos: true, status: true },
          });
          const processedTotal = sumProcessedRefunds(refunds);
          const nextStatus = deriveRefundStatus(payment.amountCentavos, processedTotal);

          const order = await tx.order.findUnique({
            where: { id: payment.orderId },
            select: { id: true, orderNumber: true, buyerId: true, sellerId: true },
          });

          if (nextStatus) {
            await tx.payment.update({
              where: { id: payment.id },
              data: { status: nextStatus },
            });
            await tx.order.update({
              where: { id: payment.orderId },
              data: { status: nextStatus },
            });
          }

          const refundedAmount = existing?.amountCentavos ?? (amountCentavos || payment.amountCentavos);

          if (order) {
            await tx.notification.createMany({
              data: [order.buyerId, order.sellerId].map((uid) => ({
                userId: uid,
                type: 'REFUND_PROCESSED',
                payloadJson: {
                  orderId: order.id,
                  orderNumber: order.orderNumber,
                  amountCentavos: refundedAmount,
                  message: `${formatPHP(refundedAmount)} was refunded for order ${order.orderNumber}.`,
                },
              })),
            });

            await tx.auditLog.create({
              data: {
                actorId: null,
                action: 'REFUND_SUCCEEDED',
                entityType: 'Order',
                entityId: order.id,
                metaJson: {
                  providerRefundId,
                  amountCentavos: refundedAmount,
                  orderStatus: nextStatus,
                },
              },
            });
          }
        });
      }
      break;
    }

    case 'refund.failed': {
      const refund = data.attributes || {};
      const providerRefundId = refund.id || data.id;
      const payment = await prisma.payment.findFirst({
        where: { providerPaymentId: refund.payment_id },
      });

      if (payment && providerRefundId) {
        const existing = await prisma.refund.findFirst({
          where: { providerRefundId },
        });

        if (existing && existing.status !== 'PROCESSED') {
          await prisma.$transaction(async (tx) => {
            await tx.refund.update({
              where: { id: existing.id },
              data: { status: 'FAILED' },
            });

            const order = await tx.order.findUnique({
              where: { id: payment.orderId },
              include: { dispute: true },
            });
            if (!order) return;

            // Re-open the dispute (or restore the cancelled order) so an admin
            // can retry the refund instead of leaving the order stuck.
            if (order.dispute && order.dispute.status === 'RESOLVED_REFUND') {
              await tx.dispute.update({
                where: { id: order.dispute.id },
                data: { status: 'OPEN' },
              });
              await tx.order.update({
                where: { id: order.id },
                data: { status: 'DISPUTED' },
              });
            } else if (order.status === 'REFUND_PENDING') {
              await tx.order.update({
                where: { id: order.id },
                data: { status: 'CANCELLED' },
              });
            }

            const payload = {
              orderId: order.id,
              orderNumber: order.orderNumber,
              disputeId: order.dispute?.id ?? null,
              amountCentavos: existing.amountCentavos,
              message: `A refund for order ${order.orderNumber} failed and needs review.`,
            };

            await tx.notification.createMany({
              data: [order.buyerId, order.sellerId].map((uid) => ({
                userId: uid,
                type: 'REFUND_FAILED',
                payloadJson: payload,
              })),
            });

            const admins = await tx.user.findMany({
              where: { role: 'ADMIN', status: 'VERIFIED' },
              select: { id: true },
            });
            if (admins.length > 0) {
              await tx.notification.createMany({
                data: admins.map((admin) => ({
                  userId: admin.id,
                  type: 'REFUND_FAILED',
                  payloadJson: payload,
                })),
              });
            }

            await tx.auditLog.create({
              data: {
                actorId: null,
                action: 'REFUND_FAILED',
                entityType: 'Order',
                entityId: order.id,
                metaJson: {
                  providerRefundId,
                  amountCentavos: existing.amountCentavos,
                },
              },
            });
          });
        }
      }
      break;
    }
  }

  return { processed: true };
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signatureHeader = request.headers.get('paymongo-signature');

    // Verify signature
    const isValid = await verifySignature(rawBody, signatureHeader);
    if (!isValid) {
      console.warn('Invalid PayMongo webhook signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    const event: PayMongoEvent = JSON.parse(rawBody);
    await processEvent(event);

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('PayMongo webhook error:', error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}