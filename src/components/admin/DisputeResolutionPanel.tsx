'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import { formatPHP } from '@/lib/utils';

type ActionId = 'REFUND_FULL' | 'REFUND_PARTIAL' | 'RELEASE_SELLER' | 'DISMISS';

interface DisputeResolutionPanelProps {
  disputeId: string;
  status: string;
  refundableCentavos: number;
  sellerNetCentavos: number;
  hasPayment: boolean;
  paymentMethod: string | null;
}

const FINAL_STATUSES = ['RESOLVED_REFUND', 'RESOLVED_RELEASE', 'DISMISSED'];

export function DisputeResolutionPanel({
  disputeId,
  status,
  refundableCentavos,
  sellerNetCentavos,
  hasPayment,
  paymentMethod,
}: DisputeResolutionPanelProps) {
  const router = useRouter();
  const [action, setAction] = useState<ActionId>('REFUND_FULL');
  const [partialPesos, setPartialPesos] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [investigating, setInvestigating] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [dialogError, setDialogError] = useState('');

  if (FINAL_STATUSES.includes(status)) {
    return (
      <div className="p-4 rounded-xl bg-[#f5faf6] border border-[#bbf7d0] text-sm text-[#4b7a5e] flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" />
        This dispute has already been resolved. Its outcome is shown above.
      </div>
    );
  }

  const canRefund = hasPayment && refundableCentavos > 0;
  const partialCentavos = Math.round((parseFloat(partialPesos) || 0) * 100);

  const options: {
    id: ActionId;
    label: string;
    description: string;
    amountLabel: string;
    disabled: boolean;
    icon: React.ComponentType<{ className?: string }>;
    tone: string;
  }[] = [
    {
      id: 'REFUND_FULL',
      label: 'Full refund to buyer',
      description: 'Return the entire remaining escrow balance to the buyer.',
      amountLabel: formatPHP(refundableCentavos),
      disabled: !canRefund,
      icon: RotateCcw,
      tone: 'border-blue-200 bg-blue-50 text-blue-800',
    },
    {
      id: 'REFUND_PARTIAL',
      label: 'Partial refund',
      description: 'Split the escrow: refund part to the buyer and release the rest as decided.',
      amountLabel: 'Custom amount',
      disabled: !canRefund,
      icon: RotateCcw,
      tone: 'border-amber-200 bg-amber-50 text-amber-800',
    },
    {
      id: 'RELEASE_SELLER',
      label: 'Release funds to seller',
      description: 'Close the dispute in the seller’s favor and pay out the held escrow to their wallet.',
      amountLabel: formatPHP(sellerNetCentavos),
      disabled: false,
      icon: Send,
      tone: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    },
    {
      id: 'DISMISS',
      label: 'Dismiss dispute',
      description: 'No refund. The order returns to its previous status and funds stay in escrow.',
      amountLabel: 'No transfer',
      disabled: false,
      icon: X,
      tone: 'border-gray-200 bg-gray-50 text-gray-700',
    },
  ];

  const validate = (): string | null => {
    const selected = options.find((o) => o.id === action);
    if (!selected || selected.disabled) return 'Choose an available resolution.';
    if (action === 'REFUND_PARTIAL') {
      if (!Number.isFinite(partialCentavos) || partialCentavos <= 0) {
        return 'Enter a partial refund amount greater than zero.';
      }
      if (partialCentavos > refundableCentavos) {
        return `The partial refund cannot exceed ${formatPHP(refundableCentavos)}.`;
      }
    }
    if (notes.trim().length < 3) {
      return 'Add resolution notes explaining the decision.';
    }
    return null;
  };

  const openConfirm = () => {
    const problem = validate();
    if (problem) {
      setMessage({ text: problem, error: true });
      return;
    }
    setMessage(null);
    setDialogError('');
    setAdminPassword('');
    setConfirmOpen(true);
  };

  const submit = async () => {
    if (!adminPassword.trim()) {
      setDialogError('Admin password is required.');
      return;
    }
    setBusy(true);
    setDialogError('');
    try {
      const res = await fetch(`/api/admin/disputes/${disputeId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          ...(action === 'REFUND_PARTIAL' ? { amountCentavos: partialCentavos } : {}),
          notes: notes.trim(),
          adminPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDialogError(data.error || 'Could not resolve the dispute.');
        return;
      }
      setConfirmOpen(false);
      setAdminPassword('');
      setMessage({
        text:
          action === 'REFUND_FULL' || action === 'REFUND_PARTIAL'
            ? data.refundStatus === 'PROCESSED'
              ? `Refund of ${formatPHP(data.amountCentavos)} recorded.`
              : `Refund of ${formatPHP(data.amountCentavos)} submitted and awaiting PayMongo confirmation.`
            : action === 'RELEASE_SELLER'
              ? `Funds (${formatPHP(data.amountCentavos)}) released to the seller.`
              : 'Dispute dismissed and order restored.',
        error: false,
      });
      router.refresh();
    } catch {
      setDialogError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const markInvestigating = async () => {
    setInvestigating(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/disputes/${disputeId}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'INVESTIGATING' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not update status');
      router.refresh();
    } catch (err: any) {
      setMessage({ text: err.message || 'Could not update status', error: true });
    } finally {
      setInvestigating(false);
    }
  };

  const selected = options.find((o) => o.id === action);

  return (
    <div className="space-y-5">
      {status === 'OPEN' && (
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs">
          <span>Start reviewing the evidence and mark this dispute as investigating.</span>
          <button
            type="button"
            onClick={() => void markInvestigating()}
            disabled={investigating || busy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-blue-200 font-semibold hover:bg-blue-100 disabled:opacity-50"
          >
            {investigating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
            Mark as investigating
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {options.map((option) => {
          const Icon = option.icon;
          const active = action === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => {
                if (!option.disabled) {
                  setAction(option.id);
                  setMessage(null);
                }
              }}
              disabled={option.disabled}
              aria-pressed={active}
              className={`text-left border rounded-xl p-3 transition-all ${option.tone} ${
                active ? 'ring-2 ring-offset-1 ring-current' : 'opacity-80 hover:opacity-100'
              } ${option.disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <Icon className="w-4 h-4 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold">{option.label}</p>
                    <p className="text-[11px] opacity-80 mt-0.5">{option.description}</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono-data font-bold whitespace-nowrap">
                  {option.amountLabel}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {!canRefund && (
        <p className="text-[11px] text-[#4b7a5e]">
          {hasPayment
            ? 'This payment has already been fully refunded, so only release or dismissal are available.'
            : 'This order has no paid payment record, so online refunds are not available.'}
        </p>
      )}

      {action === 'REFUND_PARTIAL' && canRefund && (
        <label className="block">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#4b7a5e] mb-1">
            Partial refund amount (₱)
          </span>
          <input
            type="number"
            min={0.01}
            step="0.01"
            max={refundableCentavos / 100}
            value={partialPesos}
            onChange={(e) => setPartialPesos(e.target.value)}
            placeholder="0.00"
            className="w-full sm:w-56 px-3 py-2 rounded-xl border border-[#bbf7d0] bg-[#f9fdfa] text-sm text-[#0c1f13] focus:outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
          />
          <span className="block text-[11px] text-[#4b7a5e] mt-1">
            Refundable balance: {formatPHP(refundableCentavos)}
          </span>
        </label>
      )}

      <label className="block">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-[#4b7a5e] mb-1">
          Resolution notes
        </span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="Summarize the evidence and why you reached this decision. Both parties will see the outcome."
          className="w-full px-3 py-2 rounded-xl border border-[#bbf7d0] bg-[#f9fdfa] text-sm text-[#0c1f13] focus:outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a] resize-none"
        />
      </label>

      {message && (
        <p
          className={`flex items-center gap-1.5 text-xs font-semibold ${
            message.error ? 'text-rose-600' : 'text-[#15803d]'
          }`}
        >
          {message.error ? (
            <AlertTriangle className="w-3.5 h-3.5" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5" />
          )}
          {message.text}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#bbf7d0]/60">
        <span className="flex items-center gap-1.5 text-[11px] text-[#7ba58c]">
          <ShieldAlert className="w-3.5 h-3.5" />
          Financial resolutions require your admin password and are written to the audit log.
        </span>
        <button
          type="button"
          onClick={openConfirm}
          disabled={busy}
          className="px-4 py-2 rounded-xl bg-[#16a34a] text-white text-sm font-semibold hover:bg-[#15803d] disabled:opacity-50"
        >
          Resolve dispute…
        </button>
      </div>

      {confirmOpen && selected && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-[#052e16]/50 backdrop-blur-sm"
            onClick={() => !busy && setConfirmOpen(false)}
            aria-hidden="true"
          />
          <div
            className="relative w-full max-w-md bg-white rounded-2xl border border-[#bbf7d0] shadow-2xl p-6 space-y-4"
            role="dialog"
            aria-modal="true"
            aria-label="Confirm dispute resolution"
          >
            <h2 className="font-display text-xl font-black text-[#0c1f13]">
              Confirm dispute resolution
            </h2>
            <div className="p-3 rounded-xl bg-[#f5faf6] border border-[#bbf7d0] text-sm space-y-1">
              <p className="font-semibold text-[#0c1f13]">{selected.label}</p>
              <p className="text-[#4b7a5e]">
                {action === 'REFUND_FULL' || action === 'REFUND_PARTIAL'
                  ? `Refund amount: ${formatPHP(action === 'REFUND_FULL' ? refundableCentavos : partialCentavos)}`
                  : action === 'RELEASE_SELLER'
                    ? `Seller receives: ${formatPHP(sellerNetCentavos)}`
                    : 'Order returns to its previous status with no refund.'}
              </p>
              {paymentMethod === 'cash' && (action === 'REFUND_FULL' || action === 'REFUND_PARTIAL') && (
                <p className="text-[11px] text-amber-700">
                  Cash meetup payment: this records a manual cash refund. Hand the money back in person.
                </p>
              )}
              <p className="text-xs text-[#4b7a5e] pt-1 whitespace-pre-wrap">{notes.trim()}</p>
            </div>

            <label className="block">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#4b7a5e] mb-1">
                Admin password
              </span>
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                autoFocus
                className="w-full px-3 py-2 rounded-xl border border-[#bbf7d0] bg-[#f9fdfa] text-sm text-[#0c1f13] focus:outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
                placeholder="Enter your password to confirm"
              />
            </label>

            {dialogError && (
              <p className="flex items-center gap-1.5 text-xs text-rose-600" role="alert">
                <AlertTriangle className="w-3.5 h-3.5" />
                {dialogError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#bbf7d0]/60">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={busy}
                className="px-4 py-2 rounded-xl border border-[#bbf7d0] text-sm font-semibold text-[#4b7a5e] hover:bg-[#f7fdf9] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void submit()}
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-[#16a34a] text-white text-sm font-semibold hover:bg-[#15803d] disabled:opacity-60 flex items-center gap-2"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                Confirm resolution
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
