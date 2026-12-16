import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import crypto from 'crypto';
import sharp from 'sharp';
import { detectImageType } from '@/lib/fileSignatures';
import { storeUpload } from '@/lib/storage';
import { validateDisputeOpening } from '@/lib/refund-policy';
import { syncTrustScoreSafe } from '@/lib/trust/sync';

export const dynamic = 'force-dynamic';

const MAX_EVIDENCE_FILES = 5;
const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).status !== 'VERIFIED') {
      return NextResponse.json({ error: 'Must be verified to open a dispute' }, { status: 403 });
    }

    const userId = (session.user as any).id;
    const { id } = await params;

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json({ error: 'Invalid dispute request' }, { status: 400 });
    }

    const reason = String(formData.get('reason') || '').trim();
    if (reason.length < 10) {
      return NextResponse.json(
        { error: 'Please describe the problem in at least 10 characters.' },
        { status: 400 }
      );
    }
    if (reason.length > 2000) {
      return NextResponse.json(
        { error: 'Keep the description under 2000 characters.' },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        dispute: { select: { id: true } },
        buyer: { select: { id: true } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    if (order.buyerId !== userId) {
      return NextResponse.json(
        { error: 'Only the buyer can open a dispute for this order' },
        { status: 403 }
      );
    }
    if (order.dispute) {
      return NextResponse.json(
        { error: 'A dispute has already been opened for this order.' },
        { status: 400 }
      );
    }

    const eligibility = validateDisputeOpening(order, new Date());
    if (!eligibility.ok) {
      return NextResponse.json({ error: eligibility.error }, { status: 400 });
    }

    // Evidence photos: validate the bytes, resize, and store like reviews.
    const evidenceFiles = formData
      .getAll('evidence')
      .filter((entry): entry is File => entry instanceof File && entry.size > 0)
      .slice(0, MAX_EVIDENCE_FILES);
    const evidenceUrls: string[] = [];

    for (const file of evidenceFiles) {
      if (file.size > MAX_EVIDENCE_BYTES) {
        return NextResponse.json(
          { error: 'Each evidence photo must be 5MB or less.' },
          { status: 400 }
        );
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      if (!detectImageType(buffer)) {
        return NextResponse.json(
          { error: 'Evidence photos must be valid JPEG, PNG, or WebP images.' },
          { status: 400 }
        );
      }
      const fileName = `dispute-${Date.now()}-${crypto.randomBytes(8).toString('hex')}.jpg`;
      const resized = await sharp(buffer)
        .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 85 })
        .toBuffer();
      evidenceUrls.push(await storeUpload('disputes', fileName, resized, 'image/jpeg'));
    }

    const dispute = await prisma.$transaction(async (tx) => {
      const created = await tx.dispute.create({
        data: {
          orderId: order.id,
          openedById: userId,
          reason,
          evidenceUrls: evidenceUrls.length > 0 ? (evidenceUrls as any) : undefined,
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: { status: 'DISPUTED' },
      });

      await tx.auditLog.create({
        data: {
          actorId: userId,
          action: 'DISPUTE_OPENED',
          entityType: 'Order',
          entityId: order.id,
          metaJson: {
            disputeId: created.id,
            previousStatus: order.status,
            reason,
            evidenceCount: evidenceUrls.length,
          },
        },
      });

      // Notify the seller and every verified admin.
      await tx.notification.create({
        data: {
          userId: order.sellerId,
          type: 'DISPUTE_OPENED',
          payloadJson: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            disputeId: created.id,
            message: `The buyer opened a dispute on order ${order.orderNumber}: ${reason}`,
          },
        },
      });

      const admins = await tx.user.findMany({
        where: { role: 'ADMIN', status: 'VERIFIED' },
        select: { id: true },
      });
      if (admins.length > 0) {
        await tx.notification.createMany({
          data: admins.map((admin) => ({
            userId: admin.id,
            type: 'DISPUTE_OPENED',
            payloadJson: {
              orderId: order.id,
              orderNumber: order.orderNumber,
              disputeId: created.id,
              message: `New dispute on order ${order.orderNumber}: ${reason}`,
            },
          })),
        });
      }

      return created;
    });

    // Opening a dispute affects the opener's Trust Score dispute signal.
    await syncTrustScoreSafe(order.buyerId);

    return NextResponse.json(
      {
        dispute: {
          id: dispute.id,
          status: dispute.status,
          reason: dispute.reason,
          evidenceUrls,
          createdAt: dispute.createdAt,
        },
        orderStatus: 'DISPUTED',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Dispute POST error:', error);
    return NextResponse.json({ error: 'Failed to open dispute' }, { status: 500 });
  }
}
