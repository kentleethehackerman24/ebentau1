import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { formatPHP } from '@/lib/utils';
import {
  ArrowLeft,
  Scale,
  AlertTriangle,
  User,
  Package2,
  MapPin,
  Image as ImageIcon,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle,
  Send,
} from 'lucide-react';
import { DisputeResolutionPanel } from '@/components/admin/DisputeResolutionPanel';
import { sumCommittedRefunds, sumProcessedRefunds } from '@/lib/refund-policy';

export const dynamic = 'force-dynamic';

const DISPUTE_STATUS_STYLES: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
  OPEN: {
    label: 'Open',
    className: 'bg-amber-100 text-amber-800',
    icon: <Clock className="w-3.5 h-3.5" />,
  },
  INVESTIGATING: {
    label: 'Investigating',
    className: 'bg-blue-100 text-blue-800',
    icon: <Scale className="w-3.5 h-3.5" />,
  },
  RESOLVED_REFUND: {
    label: 'Resolved — refunded',
    className: 'bg-rose-100 text-rose-800',
    icon: <RotateCcw className="w-3.5 h-3.5" />,
  },
  RESOLVED_RELEASE: {
    label: 'Resolved — released to seller',
    className: 'bg-emerald-100 text-emerald-800',
    icon: <Send className="w-3.5 h-3.5" />,
  },
  DISMISSED: {
    label: 'Dismissed',
    className: 'bg-gray-100 text-gray-700',
    icon: <XCircle className="w-3.5 h-3.5" />,
  },
};

const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: 'Pending payment',
  PAID_HELD: 'Paid — held in escrow',
  READY_FOR_MEETUP: 'Ready for meetup',
  IN_PROGRESS: 'In progress',
  DELIVERED: 'Delivered',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
  DISPUTED: 'Under dispute',
  REFUND_PENDING: 'Refund pending',
  REFUNDED: 'Refunded',
  PARTIALLY_REFUNDED: 'Partially refunded',
};

function parseEvidence(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is string =>
      typeof item === 'string' && (item.startsWith('https://') || item.startsWith('http://') || item.startsWith('/'))
  );
}

export default async function AdminDisputeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== 'ADMIN') {
    redirect('/home');
  }

  const { id } = await params;
  const dispute = await prisma.dispute.findUnique({
    where: { id },
    include: {
      order: {
        include: {
          buyer: { select: { id: true, fullName: true, email: true, trustScore: true } },
          seller: { select: { id: true, fullName: true, email: true, trustScore: true } },
          items: { select: { id: true, titleSnapshot: true, qty: true, unitPriceCentavos: true } },
          meetupSpot: { select: { name: true } },
          payments: {
            orderBy: { createdAt: 'desc' },
            include: { refunds: { orderBy: { createdAt: 'desc' } } },
          },
        },
      },
    },
  });

  if (!dispute) notFound();

  const [openedBy, resolvedBy] = await Promise.all([
    prisma.user.findUnique({
      where: { id: dispute.openedById },
      select: { id: true, fullName: true, email: true },
    }),
    dispute.resolvedById
      ? prisma.user.findUnique({
          where: { id: dispute.resolvedById },
          select: { id: true, fullName: true },
        })
      : Promise.resolve(null),
  ]);

  const order = dispute.order;
  const evidence = parseEvidence(dispute.evidenceUrls);
  const statusStyle = DISPUTE_STATUS_STYLES[dispute.status] ?? DISPUTE_STATUS_STYLES.OPEN;
  const isResolved = ['RESOLVED_REFUND', 'RESOLVED_RELEASE', 'DISMISSED'].includes(dispute.status);

  const paidPayment = order.payments.find(
    (p) => p.status === 'PAID' || p.status === 'PARTIALLY_REFUNDED'
  );
  const refundablePayment = paidPayment ?? order.payments.find((p) => p.status === 'REFUNDED');
  const totalPaid = refundablePayment?.amountCentavos ?? 0;
  const committed = refundablePayment
    ? sumCommittedRefunds(
        refundablePayment.refunds.map((r) => ({
          amountCentavos: r.amountCentavos,
          status: r.status,
        }))
      )
    : 0;
  const processed = refundablePayment
    ? sumProcessedRefunds(
        refundablePayment.refunds.map((r) => ({
          amountCentavos: r.amountCentavos,
          status: r.status,
        }))
      )
    : 0;
  const refundableCentavos = Math.max(0, totalPaid - committed);
  const sellerNetCentavos = Math.max(
    0,
    order.totalCentavos - order.feeCentavos - committed
  );
  const hasPayment = Boolean(paidPayment || refundablePayment);
  const paymentMethod =
    paidPayment?.method ??
    refundablePayment?.method ??
    (order.paymentMethod === 'CASH_MEETUP' ? 'cash' : order.paymentMethod);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        href="/admin/disputes"
        className="inline-flex items-center gap-1 text-sm text-[#4b7a5e] hover:text-[#16a34a]"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to disputes
      </Link>

      <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <p className="font-mono-data text-xs uppercase tracking-wider text-[#15803d] font-bold">
            Order {order.orderNumber}
          </p>
          <h1 className="font-display text-3xl font-black text-[#0c1f13] mt-1">
            Buyer dispute
          </h1>
          <p className="text-sm text-[#4b7a5e] mt-1">
            Opened {new Date(dispute.createdAt).toLocaleString('en-PH')}
            {openedBy ? ` by ${openedBy.fullName}` : ''}
          </p>
        </div>
        <span
          className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 w-fit ${statusStyle.className}`}
        >
          {statusStyle.icon}
          {statusStyle.label}
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Buyer claim + evidence */}
          <section className="bg-white rounded-2xl border border-[#bbf7d0] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0c1f13] flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#16a34a]" />
              Buyer&apos;s claim
            </h2>
            <p className="text-sm text-[#0c1f13] whitespace-pre-wrap bg-[#f5faf6] border border-[#bbf7d0] rounded-xl p-4">
              {dispute.reason}
            </p>
            {evidence.length > 0 ? (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#4b7a5e] mb-2 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" />
                  Evidence ({evidence.length})
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {evidence.map((url, index) => (
                    <a
                      key={`${url}-${index}`}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block aspect-video rounded-xl overflow-hidden border border-[#bbf7d0] bg-[#f5faf6] hover:border-[#16a34a] transition-colors"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Evidence ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </a>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#4b7a5e]">
                The buyer did not attach evidence photos. Evidence is optional; decide based on the
                claim, chat/order records, and both parties&apos; history.
              </p>
            )}
          </section>

          {/* Order + payment details */}
          <section className="bg-white rounded-2xl border border-[#bbf7d0] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0c1f13] flex items-center gap-2">
              <Package2 className="w-5 h-5 text-[#16a34a]" />
              Order &amp; payment
            </h2>
            <ul className="divide-y divide-[#bbf7d0]/60 rounded-xl border border-[#bbf7d0] overflow-hidden">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm bg-[#f9fdfa]">
                  <span className="text-[#0c1f13] min-w-0 truncate">
                    {item.titleSnapshot} <span className="text-[#4b7a5e]">× {item.qty}</span>
                  </span>
                  <span className="font-mono-data font-semibold text-[#15803d] whitespace-nowrap">
                    {formatPHP(item.unitPriceCentavos * item.qty)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-[#f5faf6] border border-[#bbf7d0]">
                <dt className="text-[11px] uppercase tracking-wider text-[#4b7a5e] font-semibold">Subtotal</dt>
                <dd className="font-mono-data font-bold text-[#0c1f13] mt-0.5">{formatPHP(order.subtotalCentavos)}</dd>
              </div>
              <div className="p-3 rounded-xl bg-[#f5faf6] border border-[#bbf7d0]">
                <dt className="text-[11px] uppercase tracking-wider text-[#4b7a5e] font-semibold">Platform fee</dt>
                <dd className="font-mono-data font-bold text-[#0c1f13] mt-0.5">{formatPHP(order.feeCentavos)}</dd>
              </div>
              <div className="p-3 rounded-xl bg-[#f5faf6] border border-[#bbf7d0]">
                <dt className="text-[11px] uppercase tracking-wider text-[#4b7a5e] font-semibold">Buyer paid</dt>
                <dd className="font-mono-data font-bold text-[#15803d] mt-0.5">{formatPHP(order.totalCentavos)}</dd>
              </div>
              <div className="p-3 rounded-xl bg-[#f5faf6] border border-[#bbf7d0]">
                <dt className="text-[11px] uppercase tracking-wider text-[#4b7a5e] font-semibold">Refundable now</dt>
                <dd className="font-mono-data font-bold text-[#0c1f13] mt-0.5">{formatPHP(refundableCentavos)}</dd>
              </div>
            </dl>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4b7a5e]">
                Payment records
              </p>
              {order.payments.length === 0 ? (
                <p className="text-sm text-[#4b7a5e]">No payment record was created for this order.</p>
              ) : (
                order.payments.map((payment) => (
                  <div key={payment.id} className="p-3 rounded-xl border border-[#bbf7d0] bg-[#f9fdfa] space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="text-[#0c1f13] font-medium">
                        {payment.provider}
                        {payment.method ? ` · ${payment.method}` : ''}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#dcfce7] text-[#15803d]">
                        {payment.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4b7a5e]">
                      <span className="font-mono-data">{formatPHP(payment.amountCentavos)}</span>
                      <span>
                        {payment.paidAt
                          ? `Paid ${new Date(payment.paidAt).toLocaleString('en-PH')}`
                          : `Created ${new Date(payment.createdAt).toLocaleString('en-PH')}`}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {order.payments.some((p) => p.refunds.length > 0) && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#4b7a5e]">
                  Refund history
                </p>
                {order.payments.flatMap((payment) =>
                  payment.refunds.map((refund) => (
                    <div
                      key={refund.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#f5faf6] border border-[#bbf7d0] text-xs"
                    >
                      <div>
                        <p className="font-mono-data font-bold text-[#0c1f13]">
                          {formatPHP(refund.amountCentavos)}
                        </p>
                        <p className="text-[#4b7a5e] mt-0.5">{refund.reason}</p>
                      </div>
                      <div className="text-right">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            refund.status === 'PROCESSED'
                              ? 'bg-[#dcfce7] text-[#15803d]'
                              : refund.status === 'FAILED'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {refund.status}
                        </span>
                        <p className="text-[#4b7a5e] mt-1">
                          {new Date(refund.createdAt).toLocaleDateString('en-PH')}
                        </p>
                      </div>
                    </div>
                  ))
                )}
                {processed > 0 && (
                  <p className="text-[11px] text-[#4b7a5e]">
                    Total processed refunds on this payment: {formatPHP(processed)}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Resolution */}
          <section className="bg-white rounded-2xl border border-[#bbf7d0] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0c1f13]">
              {isResolved ? 'Resolution' : 'Resolve this dispute'}
            </h2>
            {isResolved ? (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-[#f5faf6] border border-[#bbf7d0] text-sm text-[#0c1f13] whitespace-pre-wrap">
                  {dispute.resolutionNotes || 'No resolution notes were recorded.'}
                </div>
                <p className="text-xs text-[#4b7a5e]">
                  Resolved {new Date(dispute.updatedAt).toLocaleString('en-PH')}
                  {resolvedBy ? ` by ${resolvedBy.fullName}` : ''}
                </p>
              </div>
            ) : (
              <DisputeResolutionPanel
                disputeId={dispute.id}
                status={dispute.status}
                refundableCentavos={refundableCentavos}
                sellerNetCentavos={sellerNetCentavos}
                hasPayment={hasPayment}
                paymentMethod={paymentMethod}
              />
            )}
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-6">
          <section className="bg-white rounded-2xl border border-[#bbf7d0] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0c1f13] flex items-center gap-2">
              <User className="w-5 h-5 text-[#16a34a]" />
              Parties
            </h2>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#4b7a5e]">Buyer</p>
              <Link
                href={`/admin/users/${order.buyer.id}`}
                className="text-sm font-semibold text-[#0c1f13] hover:text-[#16a34a]"
              >
                {order.buyer.fullName}
              </Link>
              <p className="text-xs text-[#4b7a5e]">
                {order.buyer.email} · Trust {order.buyer.trustScore.toFixed(1)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#4b7a5e]">Seller</p>
              <Link
                href={`/admin/users/${order.seller.id}`}
                className="text-sm font-semibold text-[#0c1f13] hover:text-[#16a34a]"
              >
                {order.seller.fullName}
              </Link>
              <p className="text-xs text-[#4b7a5e]">
                {order.seller.email} · Trust {order.seller.trustScore.toFixed(1)}
              </p>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-[#bbf7d0] p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0c1f13] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#16a34a]" />
              Order overview
            </h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-[#4b7a5e]">Order status</dt>
                <dd className="font-semibold text-[#0c1f13] text-right">
                  {ORDER_STATUS_LABELS[order.status] ?? order.status}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#4b7a5e]">Total</dt>
                <dd className="font-mono-data font-bold text-[#15803d]">
                  {formatPHP(order.totalCentavos)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#4b7a5e]">Payment method</dt>
                <dd className="font-semibold text-[#0c1f13] text-right">
                  {order.paymentMethod === 'CASH_MEETUP' ? 'Cash at meetup' : 'PayMongo'}
                </dd>
              </div>
              {order.meetupSpot && (
                <div className="flex justify-between gap-3">
                  <dt className="text-[#4b7a5e] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    Meetup spot
                  </dt>
                  <dd className="font-semibold text-[#0c1f13] text-right">{order.meetupSpot.name}</dd>
                </div>
              )}
              {order.meetupAt && (
                <div className="flex justify-between gap-3">
                  <dt className="text-[#4b7a5e]">Meetup time</dt>
                  <dd className="font-semibold text-[#0c1f13] text-right text-xs">
                    {new Date(order.meetupAt).toLocaleString('en-PH')}
                  </dd>
                </div>
              )}
              {order.completedAt && (
                <div className="flex justify-between gap-3">
                  <dt className="text-[#4b7a5e]">Delivered/completed</dt>
                  <dd className="font-semibold text-[#0c1f13] text-right text-xs">
                    {new Date(order.completedAt).toLocaleString('en-PH')}
                  </dd>
                </div>
              )}
            </dl>
            <Link
              href={`/orders/${order.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16a34a] hover:underline pt-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              View full order page
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
