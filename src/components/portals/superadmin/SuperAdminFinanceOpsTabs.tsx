import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  Gauge,
  Plus,
  Receipt,
  Save,
} from 'lucide-react';
import type {
  OrganizationRecord,
  OrganizationSubscriptionRecord,
  PlatformInvoiceRecord,
  PlatformPaymentRecord,
} from '../../../types/gymos.ts';
import {
  computeInvoiceAmounts,
  createPlatformInvoice,
  createPlatformPayment,
  updateOrganizationAsSuperAdmin,
  updatePlatformInvoiceStatus,
  updatePlatformPaymentStatus,
} from '../../../services/superAdminService.ts';

interface FinanceOpsProps {
  organizations: OrganizationRecord[];
  subscriptions: OrganizationSubscriptionRecord[];
  invoices: PlatformInvoiceRecord[];
  payments: PlatformPaymentRecord[];
  gstPercentage: number;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

const INV_BADGE: Record<string, string> = {
  PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ISSUED: 'bg-sky-50 text-sky-700 border-sky-200',
  FAILED: 'bg-red-50 text-red-700 border-red-200',
  VOID: 'bg-slate-100 text-slate-500 border-slate-200',
  CAPTURED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REFUNDED: 'bg-amber-50 text-amber-700 border-amber-200',
  RECONCILED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  MISMATCH: 'bg-red-50 text-red-700 border-red-200',
};

// ============================================================================
// PLATFORM BILLING TAB
// ============================================================================

export function BillingTab({
  organizations,
  subscriptions,
  invoices,
  gstPercentage,
  onRefresh,
  onNotify,
  onError,
}: FinanceOpsProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | PlatformInvoiceRecord['status']>('ALL');
  const [showCreate, setShowCreate] = useState(false);
  const [orgId, setOrgId] = useState(organizations[0]?.id || '');
  const [subId, setSubId] = useState('sub_manual');
  const [subtotalInr, setSubtotalInr] = useState(2999);
  const [invStatus, setInvStatus] = useState<PlatformInvoiceRecord['status']>('ISSUED');
  const [saving, setSaving] = useState(false);

  const orgMap = useMemo(() => new Map(organizations.map((o) => [o.id, o])), [organizations]);
  const preview = computeInvoiceAmounts(subtotalInr, gstPercentage);
  const filtered = invoices.filter((i) => statusFilter === 'ALL' || i.status === statusFilter);

  const openModal = () => {
    const firstOrg = organizations[0]?.id || '';
    setOrgId(firstOrg);
    const matchingSub = subscriptions.find((s) => s.organizationId === firstOrg);
    setSubId(matchingSub?.id || 'sub_manual');
    setSubtotalInr(matchingSub?.mrrInr || 2999);
    setInvStatus('ISSUED');
    setShowCreate(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) {
      onError('Create or select a gym organization first.');
      return;
    }
    setSaving(true);
    try {
      await createPlatformInvoice({
        organizationId: orgId,
        subscriptionId: subId,
        subtotalInr,
        gstPercentage,
        status: invStatus,
      });
      setShowCreate(false);
      await onRefresh();
      onNotify(`Issued GST invoice for ₹${preview.totalInr.toLocaleString('en-IN')}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to issue invoice.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (
    inv: PlatformInvoiceRecord,
    nextStatus: PlatformInvoiceRecord['status']
  ) => {
    setSaving(true);
    try {
      await updatePlatformInvoiceStatus(inv.id, nextStatus);
      await onRefresh();
      onNotify(`Invoice ${inv.invoiceNumber} updated to ${nextStatus}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update invoice.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Platform SaaS Invoices
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Issue GST-compliant platform subscription invoices ({gstPercentage}% GST) and track settlement.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | PlatformInvoiceRecord['status'])
              }
              className="h-9 px-3 text-xs font-medium border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">All Invoices</option>
              <option value="ISSUED">ISSUED</option>
              <option value="PAID">PAID</option>
              <option value="FAILED">FAILED</option>
              <option value="VOID">VOID</option>
            </select>
            <button
              type="button"
              disabled={organizations.length === 0}
              onClick={openModal}
              className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Issue Invoice</span>
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <Receipt className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-900 mb-1">No platform invoices yet</h3>
            <p className="text-xs text-slate-500">
              Issue a SaaS invoice for any onboarded gym organization.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Organization</th>
                  <th className="py-3 px-4 text-right">Subtotal</th>
                  <th className="py-3 px-4 text-right">GST</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-3 px-4 text-slate-800">
                      {orgMap.get(inv.organizationId)?.name || inv.organizationId}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-xs text-slate-600">
                      ₹{inv.subtotalInr.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-xs text-slate-600">
                      ₹{inv.gstInr.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-xs font-semibold text-slate-900">
                      ₹{inv.totalInr.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-mono ${
                          INV_BADGE[inv.status] || ''
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {inv.status !== 'VOID' && (
                        <div className="inline-flex items-center gap-1.5">
                          {inv.status !== 'PAID' && (
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleUpdateStatus(inv, 'PAID')}
                              className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                            >
                              Mark Paid
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleUpdateStatus(inv, 'VOID')}
                            className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
                          >
                            Void
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleCreate(e)}
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display text-base font-semibold text-slate-900">
              Issue Platform SaaS Invoice
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Organization</label>
                <select
                  required
                  value={orgId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setOrgId(id);
                    const sub = subscriptions.find((s) => s.organizationId === id);
                    setSubId(sub?.id || 'sub_manual');
                    if (sub && sub.mrrInr > 0) setSubtotalInr(sub.mrrInr);
                  }}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {organizations.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Subtotal Before GST (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={subtotalInr}
                  onChange={(e) => setSubtotalInr(Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-600">GST ({gstPercentage}%)</span>
                  <span className="font-mono-tabular">₹{preview.gstInr.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between font-semibold text-slate-900">
                  <span>Invoice Total</span>
                  <span className="font-mono-tabular">₹{preview.totalInr.toLocaleString('en-IN')}</span>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Initial Status</label>
                <select
                  value={invStatus}
                  onChange={(e) => setInvStatus(e.target.value as PlatformInvoiceRecord['status'])}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ISSUED">ISSUED</option>
                  <option value="PAID">PAID</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="h-9 px-4 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                {saving ? 'Issuing...' : 'Issue Invoice'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// PLATFORM PAYMENTS TAB
// ============================================================================

export function PaymentsTab({
  organizations,
  invoices,
  payments,
  onRefresh,
  onNotify,
  onError,
}: FinanceOpsProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [orgId, setOrgId] = useState(organizations[0]?.id || '');
  const [invoiceId, setInvoiceId] = useState(invoices[0]?.id || 'inv_manual');
  const [amountInr, setAmountInr] = useState(invoices[0]?.totalInr || 2999);
  const [status, setStatus] = useState<PlatformPaymentRecord['status']>('CAPTURED');
  const [gatewayRef, setGatewayRef] = useState('');
  const [reconStatus, setReconStatus] =
    useState<PlatformPaymentRecord['reconciliationStatus']>('RECONCILED');
  const [markInvoicePaid, setMarkInvoicePaid] = useState(true);
  const [saving, setSaving] = useState(false);

  const orgMap = useMemo(() => new Map(organizations.map((o) => [o.id, o])), [organizations]);

  const openModal = () => {
    const firstInv = invoices.find((i) => i.status === 'ISSUED') || invoices[0];
    setOrgId(firstInv?.organizationId || organizations[0]?.id || '');
    setInvoiceId(firstInv?.id || 'inv_manual');
    setAmountInr(firstInv?.totalInr || 2999);
    setGatewayRef(`RZP_${Date.now().toString(36).toUpperCase()}`);
    setStatus('CAPTURED');
    setReconStatus('RECONCILED');
    setMarkInvoicePaid(Boolean(firstInv && firstInv.status !== 'VOID'));
    setShowCreate(true);
  };

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) {
      onError('Select an organization first.');
      return;
    }
    setSaving(true);
    try {
      const linkedInv = invoices.find((i) => i.id === invoiceId);
      await createPlatformPayment({
        organizationId: orgId,
        invoiceId,
        amountInr,
        status,
        gatewayReference: gatewayRef,
        reconciliationStatus: reconStatus,
        markInvoicePaid: markInvoicePaid && Boolean(linkedInv && linkedInv.status !== 'VOID'),
      });
      setShowCreate(false);
      await onRefresh();
      onNotify(`Recorded payment of ₹${amountInr.toLocaleString('en-IN')}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to record payment.');
    } finally {
      setSaving(false);
    }
  };

  const handleReconcile = async (
    pay: PlatformPaymentRecord,
    nextRecon: PlatformPaymentRecord['reconciliationStatus']
  ) => {
    setSaving(true);
    try {
      await updatePlatformPaymentStatus(pay.id, pay.status, nextRecon);
      await onRefresh();
      onNotify(`Payment ${pay.gatewayReference} marked ${nextRecon}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update reconciliation status.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Platform SaaS Payments & Reconciliation
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track subscription settlements, Razorpay/bank gateway references, and reconciliation.
            </p>
          </div>
          <button
            type="button"
            disabled={organizations.length === 0}
            onClick={openModal}
            className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Payment</span>
          </button>
        </div>

        {payments.length === 0 ? (
          <div className="p-10 text-center">
            <CreditCard className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-900 mb-1">No platform payments logged</h3>
            <p className="text-xs text-slate-500">
              Record incoming SaaS subscription settlements against issued invoices.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Gateway Ref</th>
                  <th className="py-3 px-4">Organization</th>
                  <th className="py-3 px-4">Invoice ID</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Reconciliation</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((pay) => (
                  <tr key={pay.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs text-slate-900">
                      {pay.gatewayReference}
                    </td>
                    <td className="py-3 px-4 text-slate-800">
                      {orgMap.get(pay.organizationId)?.name || pay.organizationId}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500">{pay.invoiceId}</td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-xs font-semibold text-slate-900">
                      ₹{pay.amountInr.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-mono ${
                          INV_BADGE[pay.status] || ''
                        }`}
                      >
                        {pay.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-mono ${
                          INV_BADGE[pay.reconciliationStatus] || ''
                        }`}
                      >
                        {pay.reconciliationStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {pay.reconciliationStatus !== 'RECONCILED' && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleReconcile(pay, 'RECONCILED')}
                          className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                        >
                          Mark Reconciled
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleRecord(e)}
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display text-base font-semibold text-slate-900">
              Record Platform Payment
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Organization</label>
                <select
                  required
                  value={orgId}
                  onChange={(e) => setOrgId(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {organizations.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Invoice</label>
                {invoices.length > 0 ? (
                  <select
                    value={invoiceId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setInvoiceId(id);
                      const inv = invoices.find((i) => i.id === id);
                      if (inv) {
                        setOrgId(inv.organizationId);
                        setAmountInr(inv.totalInr);
                      }
                    }}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {invoices.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.invoiceNumber} — ₹{i.totalInr.toLocaleString('en-IN')} ({i.status})
                      </option>
                    ))}
                    <option value="inv_manual">Manual / Offline Settlement</option>
                  </select>
                ) : (
                  <input
                    required
                    value={invoiceId}
                    onChange={(e) => setInvoiceId(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Amount (INR)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={amountInr}
                    onChange={(e) => setAmountInr(Number(e.target.value))}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Payment Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PlatformPaymentRecord['status'])}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="CAPTURED">CAPTURED</option>
                    <option value="FAILED">FAILED</option>
                    <option value="REFUNDED">REFUNDED</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Gateway / UTR Reference
                </label>
                <input
                  required
                  value={gatewayRef}
                  onChange={(e) => setGatewayRef(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={markInvoicePaid}
                  onChange={(e) => setMarkInvoicePaid(e.target.checked)}
                />
                <span>Automatically mark linked invoice as PAID</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="h-9 px-4 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                {saving ? 'Recording...' : 'Save Payment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// USAGE & LIMITS TAB
// ============================================================================

export function UsageLimitsTab({
  organizations,
  onRefresh,
  onNotify,
  onError,
}: Pick<FinanceOpsProps, 'organizations' | 'onRefresh' | 'onNotify' | 'onError'>) {
  const [drafts, setDrafts] = useState<
    Record<string, { branchLimit: number; memberLimit: number }>
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const getDraft = (org: OrganizationRecord) =>
    drafts[org.id] ?? { branchLimit: org.branchLimit, memberLimit: org.memberLimit };

  const handleSave = async (org: OrganizationRecord) => {
    const draft = getDraft(org);
    setSavingId(org.id);
    try {
      await updateOrganizationAsSuperAdmin(org.id, {
        name: org.name,
        city: org.city,
        state: org.state,
        status: org.status,
        planId: org.planId,
        branchLimit: draft.branchLimit,
        memberLimit: draft.memberLimit,
      });
      await onRefresh();
      onNotify(`Saved quotas for ${org.name}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update limits.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-5 border-b border-slate-200">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Tenant Quotas & Usage Limits
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Adjust branch and active member entitlements per gym organization.
        </p>
      </div>

      {organizations.length === 0 ? (
        <div className="p-10 text-center">
          <Gauge className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-900 mb-1">No organizations to govern</h3>
          <p className="text-xs text-slate-500">
            Provision or onboard gym organizations to configure custom quota caps.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Organization</th>
                <th className="py-3 px-4">Plan ID</th>
                <th className="py-3 px-4">Branch Limit (1–500)</th>
                <th className="py-3 px-4">Member Limit (10–1M)</th>
                <th className="py-3 px-4 text-right">Save</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {organizations.map((org) => {
                const draft = getDraft(org);
                const changed =
                  draft.branchLimit !== org.branchLimit ||
                  draft.memberLimit !== org.memberLimit;
                return (
                  <tr key={org.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium text-slate-900">{org.name}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">{org.planId}</td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={draft.branchLimit}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [org.id]: { ...draft, branchLimit: Number(e.target.value) },
                          }))
                        }
                        className="w-28 h-9 px-2.5 text-sm font-mono-tabular border border-slate-300 rounded-lg"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        min={10}
                        max={1000000}
                        value={draft.memberLimit}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [org.id]: { ...draft, memberLimit: Number(e.target.value) },
                          }))
                        }
                        className="w-36 h-9 px-2.5 text-sm font-mono-tabular border border-slate-300 rounded-lg"
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        disabled={!changed || savingId === org.id}
                        onClick={() => void handleSave(org)}
                        className="h-9 px-3.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{savingId === org.id ? 'Saving...' : 'Update'}</span>
                      </button>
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
