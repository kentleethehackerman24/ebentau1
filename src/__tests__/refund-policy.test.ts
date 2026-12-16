import { describe, it, expect } from 'vitest';
import {
  DISPUTE_WINDOW_MS,
  deriveRefundStatus,
  disputeWindowEndsAt,
  sumCommittedRefunds,
  sumProcessedRefunds,
  validateDisputeOpening,
  validateRefundAmount,
} from '@/lib/refund-policy';
import {
  isElectronicPayment,
  requestRefundFromProvider,
} from '@/lib/refunds';

describe('Dispute window policy', () => {
  const now = new Date('2026-03-10T12:00:00Z');

  it('opens a 72-hour window after delivery (completedAt when DELIVERED)', () => {
    const completedAt = new Date('2026-03-10T10:00:00Z');
    const endsAt = disputeWindowEndsAt(
      { status: 'DELIVERED', completedAt, meetupAt: new Date('2026-03-09T10:00:00Z') },
      now
    );
    expect(endsAt?.toISOString()).toBe(
      new Date(completedAt.getTime() + DISPUTE_WINDOW_MS).toISOString()
    );
    expect(DISPUTE_WINDOW_MS).toBe(72 * 60 * 60 * 1000);
  });

  it('anchors the window to a meetup that has already happened', () => {
    const meetupAt = new Date('2026-03-10T09:00:00Z');
    const endsAt = disputeWindowEndsAt(
      { status: 'IN_PROGRESS', completedAt: null, meetupAt },
      now
    );
    expect(endsAt?.toISOString()).toBe(
      new Date(meetupAt.getTime() + DISPUTE_WINDOW_MS).toISOString()
    );
  });

  it('does not start a window before a future meetup or without any anchor', () => {
    const futureMeetup = new Date('2026-03-11T09:00:00Z');
    expect(
      disputeWindowEndsAt({ status: 'IN_PROGRESS', meetupAt: futureMeetup }, now)
    ).toBeNull();
    expect(disputeWindowEndsAt({ status: 'PAID_HELD', meetupAt: null }, now)).toBeNull();
  });

  it('allows disputes in eligible statuses before the window closes', () => {
    for (const status of ['PAID_HELD', 'READY_FOR_MEETUP', 'IN_PROGRESS', 'DELIVERED']) {
      expect(
        validateDisputeOpening(
          { status, completedAt: new Date('2026-03-10T11:00:00Z'), meetupAt: null },
          now
        )
      ).toEqual({ ok: true });
    }
  });

  it('rejects disputes after 72 hours', () => {
    const completedAt = new Date(now.getTime() - 73 * 60 * 60 * 1000);
    const result = validateDisputeOpening(
      { status: 'DELIVERED', completedAt, meetupAt: null },
      now
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/72-hour/);
  });

  it('rejects disputes on ineligible order statuses', () => {
    for (const status of ['PENDING_PAYMENT', 'COMPLETED', 'CANCELLED', 'REFUNDED', 'DISPUTED']) {
      const result = validateDisputeOpening({ status }, now);
      expect(result.ok).toBe(false);
    }
  });
});

describe('Refund accounting', () => {
  it('sums committed refunds but ignores failed attempts', () => {
    expect(
      sumCommittedRefunds([
        { amountCentavos: 5000, status: 'PROCESSED' },
        { amountCentavos: 2500, status: 'PENDING' },
        { amountCentavos: 9999, status: 'FAILED' },
      ])
    ).toBe(7500);
  });

  it('sums only processed refunds for confirmed totals', () => {
    expect(
      sumProcessedRefunds([
        { amountCentavos: 5000, status: 'PROCESSED' },
        { amountCentavos: 2500, status: 'PENDING' },
        { amountCentavos: 1000, status: 'FAILED' },
      ])
    ).toBe(5000);
  });

  it('derives order/payment refund status from processed totals', () => {
    expect(deriveRefundStatus(10000, 0)).toBeNull();
    expect(deriveRefundStatus(10000, 4000)).toBe('PARTIALLY_REFUNDED');
    expect(deriveRefundStatus(10000, 10000)).toBe('REFUNDED');
    expect(deriveRefundStatus(10000, 12000)).toBe('REFUNDED');
  });

  it('validates refund amounts against the remaining balance', () => {
    expect(
      validateRefundAmount({ totalPaidCentavos: 10000, alreadyRefundedCentavos: 3000, amountCentavos: 0 })
    ).toMatch(/greater than zero/);
    expect(
      validateRefundAmount({ totalPaidCentavos: 10000, alreadyRefundedCentavos: 3000, amountCentavos: 7001 })
    ).toMatch(/cannot exceed/);
    expect(
      validateRefundAmount({ totalPaidCentavos: 10000, alreadyRefundedCentavos: 10000, amountCentavos: 100 })
    ).toMatch(/fully refunded/);
    expect(
      validateRefundAmount({ totalPaidCentavos: 10000, alreadyRefundedCentavos: 3000, amountCentavos: 7000 })
    ).toBeNull();
  });
});

describe('Refund provider routing', () => {
  it('treats cash meetup payments as manual, non-electronic refunds', () => {
    expect(
      isElectronicPayment({ provider: 'PAYMONGO', method: 'cash', providerPaymentId: null })
    ).toBe(false);
    expect(
      isElectronicPayment({ provider: 'PAYMONGO', method: 'gcash', providerPaymentId: 'pay_123' })
    ).toBe(true);
  });

  it('simulates test-mode refunds without calling the network', async () => {
    const result = await requestRefundFromProvider({
      payment: { provider: 'PAYMONGO', method: 'gcash', providerPaymentId: 'pi_test_abc123' },
      amountCentavos: 10000,
      notes: 'Test refund',
    });
    expect(result.simulated).toBe(true);
    expect(result.status).toBe('succeeded');
    expect(result.providerRefundId).toMatch(/^rf_test_/);
  });

  it('records cash refunds immediately with no provider refund id', async () => {
    const result = await requestRefundFromProvider({
      payment: { provider: 'PAYMONGO', method: 'cash', providerPaymentId: null },
      amountCentavos: 10000,
    });
    expect(result).toEqual({ providerRefundId: null, status: 'succeeded', simulated: true });
  });
});
