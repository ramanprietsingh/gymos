import React from 'react';
import { X } from 'lucide-react';

export function formatInr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function toDateInputValue(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    VERIFIED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ALLOWED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    GOOD: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    CONVERTED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    PARTIAL: 'bg-amber-50 text-amber-700 border-amber-200',
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    PENDING_PAYMENT: 'bg-amber-50 text-amber-700 border-amber-200',
    NEEDS_SERVICE: 'bg-amber-50 text-amber-700 border-amber-200',
    FROZEN: 'bg-sky-50 text-sky-700 border-sky-200',
    CONTACTED: 'bg-sky-50 text-sky-700 border-sky-200',
    INTERESTED: 'bg-blue-50 text-blue-700 border-blue-200',
    TRIAL_SCHEDULED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    TRIAL_COMPLETED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    NEGOTIATION: 'bg-amber-50 text-amber-700 border-amber-200',
    NEW: 'bg-blue-50 text-blue-700 border-blue-200',
    EXPIRED: 'bg-rose-50 text-rose-700 border-rose-200',
    CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
    ARCHIVED: 'bg-slate-100 text-slate-600 border-slate-200',
    INACTIVE: 'bg-slate-100 text-slate-600 border-slate-200',
    LOST: 'bg-slate-100 text-slate-600 border-slate-200',
    DENIED: 'bg-rose-50 text-rose-700 border-rose-200',
    OUT_OF_ORDER: 'bg-rose-50 text-rose-700 border-rose-200',
    REFUNDED: 'bg-purple-50 text-purple-700 border-purple-200',
  };
  const cls = map[status] ?? 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold tracking-tight whitespace-nowrap ${cls}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export function LiveModal({
  title,
  subtitle,
  onClose,
  maxWidthClass = 'max-w-lg',
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden`}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="font-display text-base font-semibold text-slate-900 truncate">
              {title}
            </h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function EmptyStateCard({
  icon: Icon,
  title,
  description,
  primaryAction,
  secondaryAction,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  primaryAction?: React.ReactNode;
  secondaryAction?: React.ReactNode;
}) {
  return (
    <div className="p-10 text-center flex flex-col items-center justify-center bg-white border border-dashed border-slate-300 rounded-xl">
      <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 mb-3">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="font-display text-sm font-semibold text-slate-900">{title}</h3>
      <p className="text-xs text-slate-500 mt-1 max-w-md">{description}</p>
      {(primaryAction || secondaryAction) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {primaryAction}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
