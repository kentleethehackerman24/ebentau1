/**
 * Pure refund/dispute rules shared by API routes, the UI and unit tests.
 * Nothing here touches Prisma or the network.
 */

export const DISPUTE_WINDOW_MS = 72 * 60 * 60 * 1000;

/** Order statuses where the buyer may still open a dispute. */
export const DISPUTE_ELIGIBLE_STATUSES = [
  'PAID_HELD',
  'READY_FOR_MEETUP',
  'IN_PROGRESS',
  'DELIVERED',
] as const;

/** Paid/held statuses that may be cancelled with an automatic refund. */
export const REFUNDABLE_CANCEL_STATUSES = [
  'PAID_HELD',
  'READY_FOR_MEETUP',
  'IN_PROGRESS',
] as const;

export type RefundTargetStatus = 'REFUNDED' | 'PARTIALLY_REFUNDED';

type DisputeOrderLike = {
  status: string;
  completedAt?: Date | string | null;
  meetupAt?: Date | string | null;
};

/**
 * End of the 72-hour dispute window, or null when the window has not started
 * yet (e.g. a meetup has not taken place and nothing was delivered).
 */
export function disputeWindowEndsAt(
  order: DisputeOrderLike,
  now: Date = new Date()
): Date | null {
  let anchor: Date | string | null | undefined = null;
  if (order.status === 'DELIVERED' && order.completedAt) {
    anchor = order.completedAt;
  } else if (order.meetupAt && new Date(order.meetupAt).getTime() <= now.getTime()) {
    anchor = order.meetupAt;
  }
  if (!anchor) return null;
  return new Date(new Date(anchor).getTime() + DISPUTE_WINDOW_MS);
}

export function validateDisputeOpening(
  order: DisputeOrderLike,
  now: Date = new Date()
): { ok: true } | { ok: false; error: string } {
  if (!(DISPUTE_ELIGIBLE_STATUSES as readonly string[]).includes(order.status)) {
    return { ok: false, error: 'This order cannot be disputed in its current status.' };
  }
  const endsAt = disputeWindowEndsAt(order, now);
  if (endsAt && now.getTime() > endsAt.getTime()) {
    return { ok: false, error: 'The 72-hour dispute window for this order has closed.' };
  }
  return { ok: true };
}

export type RefundRecordLike = { amountCentavos: number; status: string };

/**
 * Every refund that still counts against the payment: both confirmed
 * (PROCESSED) and in-flight (PENDING). Failed attempts free the amount again.
 */
export function sumCommittedRefunds(refunds: RefundRecordLike[]): number {
  return refunds
    .filter((refund) => refund.status !== 'FAILED')
    .reduce((sum, refund) => sum + refund.amountCentavos, 0);
}

export function sumProcessedRefunds(refunds: RefundRecordLike[]): number {
  return refunds
    .filter((refund) => refund.status === 'PROCESSED')
    .reduce((sum, refund) => sum + refund.amountCentavos, 0);
}

export function deriveRefundStatus(
  totalPaidCentavos: number,
  processedRefundCentavos: number
): RefundTargetStatus | null {
  if (processedRefundCentavos <= 0) return null;
  if (processedRefundCentavos >= totalPaidCentavos) return 'REFUNDED';
  return 'PARTIALLY_REFUNDED';
}

export function validateRefundAmount(params: {
  totalPaidCentavos: number;
  alreadyRefundedCentavos: number;
  amountCentavos: number;
}): string | null {
  const { totalPaidCentavos, alreadyRefundedCentavos, amountCentavos } = params;
  if (!Number.isInteger(amountCentavos) || amountCentavos <= 0) {
    return 'Enter a refund amount greater than zero.';
  }
  const remaining = totalPaidCentavos - alreadyRefundedCentavos;
  if (remaining <= 0) return 'This payment has already been fully refunded.';
  if (amountCentavos > remaining) {
    return 'The refund cannot exceed the remaining refundable amount.';
  }
  return null;
}
