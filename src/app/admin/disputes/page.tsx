import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { formatPHP } from '@/lib/utils';
import {
  Scale,
  Clock,
  Eye,
  RotateCcw,
  XCircle,
  Send,
  CheckCircle,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

type DisputeStatusKey =
  | 'OPEN'
  | 'INVESTIGATING'
  | 'RESOLVED_REFUND'
  | 'RESOLVED_RELEASE'
  | 'DISMISSED';

const STATUSES: DisputeStatusKey[] = [
  'OPEN',
  'INVESTIGATING',
  'RESOLVED_REFUND',
  'RESOLVED_RELEASE',
  'DISMISSED',
];

const STATUS_CONFIG: Record<
  DisputeStatusKey,
  { label: string; color: string; icon: React.ReactNode; active: string }
> = {
  OPEN: {
    label: 'Open',
    color: 'bg-amber-100 text-amber-800',
    icon: <Clock className="w-4 h-4" />,
    active: 'border-amber-500 text-amber-700',
  },
  INVESTIGATING: {
    label: 'Investigating',
    color: 'bg-blue-100 text-blue-800',
    icon: <Eye className="w-4 h-4" />,
    active: 'border-blue-500 text-blue-700',
  },
  RESOLVED_REFUND: {
    label: 'Refunded',
    color: 'bg-rose-100 text-rose-800',
    icon: <RotateCcw className="w-4 h-4" />,
    active: 'border-rose-500 text-rose-700',
  },
  RESOLVED_RELEASE: {
    label: 'Released to seller',
    color: 'bg-emerald-100 text-emerald-800',
    icon: <Send className="w-4 h-4" />,
    active: 'border-emerald-500 text-emerald-700',
  },
  DISMISSED: {
    label: 'Dismissed',
    color: 'bg-gray-100 text-gray-700',
    icon: <XCircle className="w-4 h-4" />,
    active: 'border-gray-500 text-gray-700',
  },
};

export default async function AdminDisputesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== 'ADMIN') {
    redirect('/home');
  }

  const params = await searchParams;
  const requested = params.status as DisputeStatusKey | undefined;
  const activeStatus: DisputeStatusKey = STATUSES.includes(requested as DisputeStatusKey)
    ? (requested as DisputeStatusKey)
    : 'OPEN';

  const [grouped, disputes] = await Promise.all([
    prisma.dispute.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.dispute.findMany({
      where: { status: activeStatus },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            totalCentavos: true,
            buyer: { select: { fullName: true } },
            seller: { select: { fullName: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
  ]);

  const counts = Object.fromEntries(
    STATUSES.map((status) => [
      status,
      grouped.find((row) => row.status === status)?._count._all ?? 0,
    ])
  ) as Record<DisputeStatusKey, number>;

  const openerIds = Array.from(new Set(disputes.map((d) => d.openedById)));
  const openers =
    openerIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: openerIds } },
          select: { id: true, fullName: true },
        })
      : [];
  const openerNames = new Map(openers.map((u) => [u.id, u.fullName]));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="text-sm text-[#4b7a5e] hover:text-[#16a34a] mb-2 inline-flex items-center gap-1"
          >
            <Scale className="w-4 h-4" />
            Admin Dashboard
          </Link>
          <h1 className="font-display text-3xl font-black text-[#0c1f13]">
            Disputes &amp; Refunds
          </h1>
          <p className="text-sm text-[#4b7a5e] mt-1">
            Review buyer claims, evidence, and decide refunds or fund releases.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {STATUSES.map((status) => (
            <Link
              key={status}
              href={`/admin/disputes?status=${status}`}
              className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider font-mono-data transition-opacity hover:opacity-80 ${
                activeStatus === status
                  ? STATUS_CONFIG[status].color + ' ring-2 ring-offset-1 ring-current'
                  : STATUS_CONFIG[status].color
              }`}
            >
              {counts[status]} {STATUS_CONFIG[status].label}
            </Link>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-[#bbf7d0] mb-6" role="tablist" aria-label="Dispute status">
        {STATUSES.map((status) => {
          const active = activeStatus === status;
          return (
            <Link
              key={status}
              href={`/admin/disputes?status=${status}`}
              role="tab"
              aria-selected={active}
              className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
                active
                  ? STATUS_CONFIG[status].active
                  : 'border-transparent text-[#4b7a5e] hover:text-[#0c1f13]'
              }`}
            >
              {STATUS_CONFIG[status].label} ({counts[status]})
            </Link>
          );
        })}
      </div>

      {disputes.length === 0 ? (
        <div className="text-center py-16">
          <CheckCircle className="w-12 h-12 text-[#bbf7d0] mx-auto mb-3" />
          <h3 className="font-display text-xl font-bold text-[#0c1f13]">
            No {STATUS_CONFIG[activeStatus].label.toLowerCase()} disputes
          </h3>
          <p className="text-sm text-[#4b7a5e] mt-1">Try another status tab above.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="text-left text-xs font-semibold text-[#4b7a5e] uppercase tracking-wider border-b border-[#bbf7d0]">
                <th className="pb-3 px-2">Dispute</th>
                <th className="pb-3 px-2">Order</th>
                <th className="pb-3 px-2">Buyer → Seller</th>
                <th className="pb-3 px-2">Opened by</th>
                <th className="pb-3 px-2">Status</th>
                <th className="pb-3 px-2">Opened</th>
                <th className="pb-3 px-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#bbf7d0]/60">
              {disputes.map((dispute) => {
                const config = STATUS_CONFIG[dispute.status as DisputeStatusKey] ?? STATUS_CONFIG.OPEN;
                const evidenceCount = Array.isArray(dispute.evidenceUrls)
                  ? dispute.evidenceUrls.length
                  : 0;
                return (
                  <tr key={dispute.id} className="hover:bg-[#f0fdf4]">
                    <td className="py-3 px-2">
                      <div className="font-medium text-[#0c1f13] max-w-xs truncate">
                        {dispute.reason}
                      </div>
                      <div className="text-xs text-[#4b7a5e] mt-1">
                        {evidenceCount > 0 ? `${evidenceCount} evidence photo${evidenceCount === 1 ? '' : 's'}` : 'No evidence attached'}
                      </div>
                    </td>
                    <td className="py-3 px-2">
                      <div className="font-mono-data text-xs font-semibold text-[#0c1f13]">
                        {dispute.order.orderNumber}
                      </div>
                      <div className="text-xs text-[#4b7a5e]">{formatPHP(dispute.order.totalCentavos)}</div>
                    </td>
                    <td className="py-3 px-2 text-xs text-[#0c1f13]">
                      {dispute.order.buyer.fullName} → {dispute.order.seller.fullName}
                    </td>
                    <td className="py-3 px-2 text-xs text-[#4b7a5e]">
                      {openerNames.get(dispute.openedById) ?? 'Buyer'}
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider font-mono-data ${config.color} flex items-center gap-1.5 w-fit`}
                      >
                        {config.icon}
                        {config.label}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-xs text-[#4b7a5e]">
                      {new Date(dispute.createdAt).toLocaleDateString('en-PH', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-2">
                      <Link
                        href={`/admin/disputes/${dispute.id}`}
                        className="px-3 py-1.5 rounded-lg bg-[#16a34a] text-white text-xs font-semibold hover:bg-[#15803d] transition-colors flex items-center gap-1 w-fit"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Review
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
