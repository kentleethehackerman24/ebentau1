import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { verifyAdminPassword } from '@/lib/admin-verify';
import {
  sumCommittedRefunds,
  validateRefundAmount,
} from '@/lib/refund-policy';
import {
  recordRefundInTransaction,
  requestRefundFromProvider,
} from '@/lib/refunds';
import { syncTrustScoreSafe } from '@/lib/trust/sync';
import { formatPHP } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const RESOLVED_STATUSES = ['RESOLVED_REFUND', 'RESOLVED_RELEASE', 'DISMISSED'];

const resolveSchema = z.object({
  action: z.enum([
    'REFUND_FULL',
    'REFUND_PARTIAL',
    'RELEASE_SELLER',
    'DISMISS',
    'INVESTIGATING',
  ]),
  amountCentavos: z.number().int().positive().optional(),
  notes: z.string().trim().max(2000).optional(),
  adminPassword: z.string().min(1).optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin only' }, { status: 403 });
    }
    const adminId = (session.user as any).id;
    const { id } = await params;

    const body = await request.json().catch(() => null);
    const parsed = resolveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }
    const { action, amountCentavos, adminPassword } = parsed.data;
    const notes = (parsed.data.notes || '').trim();

    const dispute = await prisma.dispute.findUnique({
      where: { id },
      include: {
        order: {
          include: {
            buyer: { select: { id: true, fullName: true } },
            seller: { select: { id: true, fullName: true } },
            payments: {
              include: { refunds: true },
              orderBy: { createdAt: 'desc' },
            },
          },
        },
      },
    });

    if (!dispute) {
      return NextResponse.json({ error: 'Dispute not found' }, { status: 404 });
    }
    if (RESOLVED_STATUSES.includes(dispute.status)) {
      return NextResponse.json(
        { error: 'This dispute has already been resolved.' },
        { status: 400 }
      );
    }

    const order = dispute.order;

    // Non-financial housekeeping action, no password needed.
    if (action === 'INVESTIGATING') {
      if (dispute.status === 'OPEN') {
        await prisma.dispute.update({
          where: { id: dispute.id },
          data: { status: 'INVESTIGATING' },
        });
        await prisma.auditLog.create({
          data: {
            actorId: adminId,
            action: 'DISPUTE_INVESTIGATING',
            entityType: 'Dispute',
            entityId: dispute.id,
            metaJson: { orderId: order.id, orderNumber: order.orderNumber },
          },
        });
      }
      return NextResponse.json({ success: true, status: 'INVESTIGATING' });
    }

    if (notes.length < 3) {
      return NextResponse.json(
        { error: 'Add resolution notes explaining the decision.' },
        { status: 400 }
      );
    }

    const passwordCheck = await verifyAdminPassword(adminId, adminPassword);
    if (!passwordCheck.ok) {
      return NextResponse.json({ error: passwordCheck.error }, { status: 403 });
    }

    // ----- Full or partial refund to the buyer -----
    if (action === 'REFUND_FULL' || action === 'REFUND_PARTIAL') {
      const payment = order.payments.find(
        (p) => p.status === 'PAID' || p.status === 'PARTIALLY_REFUNDED'
      );
      if (!payment) {
        return NextResponse.json(
          { error: 'This order has no paid payment to refund.' },
          { status: 400 }
        );
      }

      const committed = sumCommittedRefunds(
        payment.refunds.map((r) => ({ amountCentavos: r.amountCentavos, status: r.status }))
      );
      const remaining = payment.amountCentavos - committed;
      if (remaining <= 0) {
        return NextResponse.json(
          { error: 'This payment has already been fully refunded.' },
          { status: 400 }
        );
      }

      const refundAmount = action === 'REFUND_FULL' ? remaining : amountCentavos;
      if (!refundAmount) {
        return NextResponse.json(
          { error: 'Enter the partial refund amount.' },
          { status: 400 }
        );
      }
      const amountError = validateRefundAmount({
        totalPaidCentavos: payment.amountCentavos,
        alreadyRefundedCentavos: committed,
        amountCentavos: refundAmount,
      });
      if (amountError) {
        return NextResponse.json({ error: amountError }, { status: 400 });
      }

      // Talk to PayMongo before touching the database: if the provider
      // rejects the refund, nothing in our records changes.
      let providerResult;
      try {
        providerResult = await requestRefundFromProvider({
          payment: {
            provider: payment.provider,
            method: payment.method,
            providerPaymentId: payment.providerPaymentId,
          },
          amountCentavos: refundAmount,
          notes: `Dispute ${dispute.id}: ${notes}`,
        });
      } catch (error) {
        console.error('Dispute refund provider error:', error);
        return NextResponse.json(
          {
            error:
              error instanceof Error
                ? error.message
                : 'The refund could not be processed by PayMongo.',
          },
          { status: 502 }
        );
      }

      const amountLabel = formatPHP(refundAmount);

      const result = await prisma.$transaction(async (tx) => {
        const recorded = await recordRefundInTransaction(tx, {
          orderId: order.id,
          payment: { id: payment.id, amountCentavos: payment.amountCentavos },
          amountCentavos: refundAmount,
          reason: `Dispute resolution: ${notes}`,
          providerRefundId: providerResult.providerRefundId,
          providerStatus: providerResult.status,
        });

        await tx.dispute.update({
          where: { id: dispute.id },
          data: {
            status: 'RESOLVED_REFUND',
            resolutionNotes: notes,
            resolvedById: adminId,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: adminId,
            action: 'DISPUTE_RESOLVED_REFUND',
            entityType: 'Dispute',
            entityId: dispute.id,
            metaJson: {
              orderId: order.id,
              orderNumber: order.orderNumber,
              fullRefund: action === 'REFUND_FULL',
              amountCentavos: refundAmount,
              providerRefundId: providerResult.providerRefundId,
              simulated: providerResult.simulated,
              refundStatus: recorded.refund.status,
            },
          },
        });

        const confirmed = recorded.refund.status === 'PROCESSED';
        const buyerMessage = confirmed
          ? `Your dispute was resolved: ${amountLabel} has been refunded to you.`
          : `Your dispute was resolved: a ${amountLabel} refund is being processed.`;
        const sellerMessage = confirmed
          ? `Dispute on order ${order.orderNumber} was resolved: ${amountLabel} was refunded to the buyer.`
          : `Dispute on order ${order.orderNumber} was resolved: a ${amountLabel} refund to the buyer is being processed.`;
        const commonPayload = {
          orderId: order.id,
          orderNumber: order.orderNumber,
          disputeId: dispute.id,
          outcome: 'REFUND',
          amountCentavos: refundAmount,
          refundStatus: recorded.refund.status,
        };

        await tx.notification.createMany({
          data: [
            {
              userId: order.buyerId,
              type: 'DISPUTE_RESOLVED',
              payloadJson: { ...commonPayload, message: buyerMessage },
            },
            {
              userId: order.sellerId,
              type: 'DISPUTE_RESOLVED',
              payloadJson: { ...commonPayload, message: sellerMessage },
            },
          ],
        });

        return recorded;
      });

      await Promise.all([
        syncTrustScoreSafe(order.buyerId),
        syncTrustScoreSafe(order.sellerId),
      ]);

      return NextResponse.json({
        success: true,
        action,
        amountCentavos: refundAmount,
        refundStatus: result.refund.status,
        orderStatus: result.orderStatus,
        providerRefundId: providerResult.providerRefundId,
        simulated: providerResult.simulated,
      });
    }

    // ----- Release held funds to the seller -----
    if (action === 'RELEASE_SELLER') {
      const committedRefunds = order.payments.reduce(
        (sum, p) =>
          sum +
          sumCommittedRefunds(
            p.refunds.map((r) => ({ amountCentavos: r.amountCentavos, status: r.status }))
          ),
        0
      );
      const netAmount = Math.max(
        0,
        order.totalCentavos - order.feeCentavos - committedRefunds
      );
      const amountLabel = formatPHP(netAmount);

      await prisma.$transaction(async (tx) => {
        let wallet = await tx.wallet.findUnique({ where: { userId: order.sellerId } });
        if (!wallet) {
          wallet = await tx.wallet.create({
            data: { userId: order.sellerId, balanceCentavos: 0 },
          });
        }

        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balanceCentavos: { increment: netAmount } },
        });

        await tx.ledgerEntry.create({
          data: {
            walletId: wallet.id,
            orderId: order.id,
            type: 'SALE',
            amountCentavos: netAmount,
            balanceAfter: wallet.balanceCentavos + netAmount,
            description: `Sale from order ${order.orderNumber} (dispute resolved)`,
          },
        });

        if (order.feeCentavos > 0) {
          await tx.ledgerEntry.create({
            data: {
              orderId: order.id,
              type: 'PLATFORM_FEE',
              amountCentavos: order.feeCentavos,
              balanceAfter: 0,
              description: `Platform fee from order ${order.orderNumber}`,
            },
          });
        }

        await tx.order.update({
          where: { id: order.id },
          data: { status: 'COMPLETED', completedAt: new Date() },
        });

        await tx.dispute.update({
          where: { id: dispute.id },
          data: {
            status: 'RESOLVED_RELEASE',
            resolutionNotes: notes,
            resolvedById: adminId,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: adminId,
            action: 'DISPUTE_RESOLVED_RELEASE',
            entityType: 'Dispute',
            entityId: dispute.id,
            metaJson: {
              orderId: order.id,
              orderNumber: order.orderNumber,
              netAmountCentavos: netAmount,
              feeCentavos: order.feeCentavos,
            },
          },
        });

        const commonPayload = {
          orderId: order.id,
          orderNumber: order.orderNumber,
          disputeId: dispute.id,
          outcome: 'RELEASE',
          amountCentavos: netAmount,
        };

        await tx.notification.createMany({
          data: [
            {
              userId: order.buyerId,
              type: 'DISPUTE_RESOLVED',
              payloadJson: {
                ...commonPayload,
                message: `Dispute on order ${order.orderNumber} was resolved: the held funds were released to the seller.`,
              },
            },
            {
              userId: order.sellerId,
              type: 'DISPUTE_RESOLVED',
              payloadJson: {
                ...commonPayload,
                message: `Dispute resolved in your favor: ${amountLabel} was released to your wallet.`,
              },
            },
          ],
        });
      });

      await Promise.all([
        syncTrustScoreSafe(order.buyerId),
        syncTrustScoreSafe(order.sellerId),
      ]);

      return NextResponse.json({
        success: true,
        action,
        amountCentavos: netAmount,
        orderStatus: 'COMPLETED',
      });
    }

    // ----- Dismiss the dispute: order resumes its previous state -----
    if (action === 'DISMISS') {
      const lastStatusLog = await prisma.auditLog.findFirst({
        where: {
          entityType: 'Order',
          entityId: order.id,
          action: { in: ['DISPUTE_OPENED', 'ORDER_STATUS_UPDATED'] },
        },
        orderBy: { createdAt: 'desc' },
        select: { metaJson: true },
      });

      const previousStatus =
        lastStatusLog?.metaJson && typeof lastStatusLog.metaJson === 'object'
          ? (lastStatusLog.metaJson as Record<string, unknown>).previousStatus
          : null;
      const restorable = ['PAID_HELD', 'READY_FOR_MEETUP', 'IN_PROGRESS', 'DELIVERED'];
      const restoredStatus =
        typeof previousStatus === 'string' && restorable.includes(previousStatus)
          ? previousStatus
          : order.completedAt
            ? 'DELIVERED'
            : 'READY_FOR_MEETUP';

      await prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: order.id },
          data: { status: restoredStatus as any },
        });

        await tx.dispute.update({
          where: { id: dispute.id },
          data: {
            status: 'DISMISSED',
            resolutionNotes: notes,
            resolvedById: adminId,
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: adminId,
            action: 'DISPUTE_DISMISSED',
            entityType: 'Dispute',
            entityId: dispute.id,
            metaJson: {
              orderId: order.id,
              orderNumber: order.orderNumber,
              restoredStatus,
            },
          },
        });

        const commonPayload = {
          orderId: order.id,
          orderNumber: order.orderNumber,
          disputeId: dispute.id,
          outcome: 'DISMISSED',
        };

        await tx.notification.createMany({
          data: [
            {
              userId: order.buyerId,
              type: 'DISPUTE_RESOLVED',
              payloadJson: {
                ...commonPayload,
                message: `Dispute on order ${order.orderNumber} was reviewed and closed with no refund. The order continues from its previous step.`,
              },
            },
            {
              userId: order.sellerId,
              type: 'DISPUTE_RESOLVED',
              payloadJson: {
                ...commonPayload,
                message: `Dispute on order ${order.orderNumber} was reviewed and dismissed. The order continues and funds remain in escrow.`,
              },
            },
          ],
        });
      });

      await Promise.all([
        syncTrustScoreSafe(order.buyerId),
        syncTrustScoreSafe(order.sellerId),
      ]);

      return NextResponse.json({
        success: true,
        action,
        orderStatus: restoredStatus,
      });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (error) {
    console.error('Admin dispute resolve error:', error);
    return NextResponse.json({ error: 'Failed to resolve dispute' }, { status: 500 });
  }
}
