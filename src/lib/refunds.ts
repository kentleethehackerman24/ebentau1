import crypto from 'crypto';
import type { Prisma } from '@prisma/client';
import { deriveRefundStatus, sumProcessedRefunds } from '@/lib/refund-policy';

const PAYMONGO_API_BASE = 'https://api.paymongo.com/v1';

export function isTestPaymentEnvironment(): boolean {
  return (
    process.env.PAYMONGO_MODE === 'test' ||
    (process.env.PAYMONGO_SECRET_KEY || '').includes('placeholder')
  );
}

/** True when the payment actually went through PayMongo (not cash at meetup). */
export function isElectronicPayment(payment: {
  provider: string;
  method: string | null;
  providerPaymentId: string | null;
}): boolean {
  return (
    payment.provider === 'PAYMONGO' &&
    payment.method !== 'cash' &&
    Boolean(payment.providerPaymentId)
  );
}

/**
 * Local/test payments are simulated (checkout route uses `pi_test_...` ids),
 * so refunds for them are recorded immediately without calling PayMongo.
 */
export function isSimulatedPayment(payment: { providerPaymentId: string | null }): boolean {
  if (isTestPaymentEnvironment()) return true;
  const id = payment.providerPaymentId || '';
  return id.startsWith('pi_test_') || id.startsWith('pay_test_') || id.startsWith('cs_test_');
}

export type ProviderRefundResult = {
  providerRefundId: string | null;
  status: 'succeeded' | 'pending';
  simulated: boolean;
};

/**
 * Ask PayMongo to refund a payment. Cash meetup payments are recorded as a
 * manual refund (handed back in person). Throws when the provider rejects it.
 */
export async function requestRefundFromProvider(params: {
  payment: { provider: string; method: string | null; providerPaymentId: string | null };
  amountCentavos: number;
  notes?: string;
}): Promise<ProviderRefundResult> {
  const { payment, amountCentavos, notes } = params;

  if (!isElectronicPayment(payment)) {
    return { providerRefundId: null, status: 'succeeded', simulated: true };
  }

  if (isSimulatedPayment(payment)) {
    return {
      providerRefundId: `rf_test_${crypto.randomBytes(12).toString('hex')}`,
      status: 'succeeded',
      simulated: true,
    };
  }

  const secretKey = process.env.PAYMONGO_SECRET_KEY;
  if (!secretKey) throw new Error('PayMongo is not configured.');

  const response = await fetch(`${PAYMONGO_API_BASE}/refunds`, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + Buffer.from(secretKey + ':').toString('base64'),
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      data: {
        attributes: {
          amount: amountCentavos,
          payment_id: payment.providerPaymentId,
          reason: 'requested_by_customer',
          notes: notes || 'e-benTAU refund',
        },
      },
    }),
  });

  const payload = (await response.json().catch(() => null)) as
    | {
        data?: { id?: string; attributes?: { status?: string } };
        errors?: { detail?: string; code?: string }[];
      }
    | null;

  if (!response.ok) {
    const detail =
      payload?.errors?.[0]?.detail ||
      payload?.errors?.[0]?.code ||
      `HTTP ${response.status}`;
    throw new Error(`PayMongo refund failed: ${detail}`);
  }

  const providerRefundId = payload?.data?.id || null;
  const providerStatus = payload?.data?.attributes?.status;
  if (!providerRefundId) throw new Error('PayMongo did not return a refund id.');
  if (providerStatus === 'failed') throw new Error('PayMongo rejected the refund.');

  return {
    providerRefundId,
    status: providerStatus === 'succeeded' ? 'succeeded' : 'pending',
    simulated: false,
  };
}

type TxClient = Prisma.TransactionClient;

/**
 * Record a refund and move payment/order status forward. Runs inside the
 * caller's transaction so the refund row, payment and order stay consistent.
 */
export async function recordRefundInTransaction(
  tx: TxClient,
  params: {
    orderId: string;
    payment: { id: string; amountCentavos: number };
    amountCentavos: number;
    reason: string;
    providerRefundId: string | null;
    providerStatus: 'succeeded' | 'pending';
  }
) {
  const processedNow = params.providerStatus === 'succeeded';

  const refund = await tx.refund.create({
    data: {
      paymentId: params.payment.id,
      amountCentavos: params.amountCentavos,
      reason: params.reason,
      providerRefundId: params.providerRefundId,
      status: processedNow ? 'PROCESSED' : 'PENDING',
    },
  });

  let orderStatus: 'REFUNDED' | 'PARTIALLY_REFUNDED' | 'REFUND_PENDING' = 'REFUND_PENDING';
  let paymentStatus: 'REFUNDED' | 'PARTIALLY_REFUNDED' | null = null;
  let processedTotal = 0;

  if (processedNow) {
    const refunds = await tx.refund.findMany({
      where: { paymentId: params.payment.id },
      select: { amountCentavos: true, status: true },
    });
    processedTotal = sumProcessedRefunds(refunds);
    const derived = deriveRefundStatus(params.payment.amountCentavos, processedTotal);
    paymentStatus = derived ?? 'PARTIALLY_REFUNDED';
    orderStatus = paymentStatus;

    await tx.payment.update({
      where: { id: params.payment.id },
      data: { status: paymentStatus },
    });
  }

  await tx.order.update({
    where: { id: params.orderId },
    data: { status: orderStatus },
  });

  return { refund, orderStatus, paymentStatus, processedTotal };
}
