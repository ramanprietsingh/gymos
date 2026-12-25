import React, { useEffect, useMemo, useState } from 'react';
import { Building2, CheckCircle2, Lock, Pencil, Plus, Receipt, RotateCcw, Trash2, X } from 'lucide-react';
import {
  computeDashboardSummary,
  filterByBranch,
  type DemoBranchId,
  type DemoExpense,
  type DemoInvoice,
} from '../../../data/previewDemoData.ts';
import { useDemoSandbox } from '../../../context/DemoSandboxContext.tsx';
import { SimpleBarChart } from '../../charts/SimpleCharts.tsx';

const PAYMENT_METHODS: DemoInvoice['paymentMethod'][] = [
  'UPI',
  'Card',
  'Cash',
  'Online (Razorpay Preview)',
  'Mixed',
];

export function PreviewBilling({ branchFilter }: { branchFilter: DemoBranchId }) {
  const { state, createInvoice, recordPayment, refundInvoice, removeInvoice } = useDemoSandbox();

  const [statusFilter, setStatusFilter] = useState<'ALL' | DemoInvoice['status']>('ALL');
  const [methodFilter, setMethodFilter] = useState<'ALL' | DemoInvoice['paymentMethod']>('ALL');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [showCreateInvoiceModal, setShowCreateInvoiceModal] = useState(false);

  // Create invoice state
  const [invMemberId, setInvMemberId] = useState(state.members[0]?.id || '');
  const [invPlanName, setInvPlanName] = useState(state.members[0]?.planName || 'Monthly All-Access');
  const [invTotal, setInvTotal] = useState('3200');
  const [invPaid, setInvPaid] = useState('3200');
  const [invMethod, setInvMethod] = useState<DemoInvoice['paymentMethod']>('UPI');

  // Record simulated payment & refund state
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<DemoInvoice['paymentMethod']>('Online (Razorpay Preview)');
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [billingError, setBillingError] = useState<string | null>(null);

  const selectedInvoice = useMemo(
    () => state.invoices.find((i) => i.id === selectedInvoiceId) || null,
    [state.invoices, selectedInvoiceId]
  );

  useEffect(() => {
    if (!selectedInvoice) return;
    setPayAmount(String(selectedInvoice.pendingDueInr));
    setRefundAmount(String(selectedInvoice.amountPaidInr));
  }, [selectedInvoice]);

  const summary = computeDashboardSummary(branchFilter, state);
  const invoices = filterByBranch(state.invoices, branchFilter).filter((inv) => {
    if (statusFilter !== 'ALL' && inv.status !== statusFilter) return false;
    if (methodFilter !== 'ALL' && inv.paymentMethod !== methodFilter) return false;
    return true;
  });

  const handleOpenInvoice = (inv: DemoInvoice) => {
    setBillingError(null);
    setSelectedInvoiceId(inv.id);
    setPayAmount(String(inv.pendingDueInr));
    setPayMethod(inv.paymentMethod);
    setRefundAmount(String(inv.amountPaidInr));
    setRefundReason('Membership cancellation / pro-rata adjustment');
  };

  const handleCreateInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invMemberId) return;
    setBillingError(null);
    try {
      createInvoice({
        memberId: invMemberId,
        planName: invPlanName,
        totalAmountInr: Number(invTotal),
        amountPaidInr: Number(invPaid),
        paymentMethod: invMethod,
      });
      setShowCreateInvoiceModal(false);
    } catch (err) {
      setBillingError(err instanceof Error ? err.message : 'Unable to create invoice.');
    }
  };

  const handleRecordPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    setBillingError(null);
    try {
      recordPayment({
        invoiceId: selectedInvoice.id,
        amountInr: Number(payAmount),
        paymentMethod: payMethod,
      });
    } catch (err) {
      setBillingError(err instanceof Error ? err.message : 'Unable to record payment.');
    }
  };

  const handleRefundSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    setBillingError(null);
    const amt = Number(refundAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setBillingError('Enter a valid refund amount greater than ₹0.');
      return;
    }
    try {
      refundInvoice(selectedInvoice.id, {
        amountInr: amt,
        reason: refundReason,
      });
    } catch (err) {
      setBillingError(err instanceof Error ? err.message : 'Unable to process refund.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Financial Accuracy Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Total Billed (Active Invoices)</div>
          <div className="font-mono-tabular text-2xl font-semibold text-slate-900">
            ₹{summary.totalBilledInr.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500">
            {state.settings.gstEnabled ? `Includes ${state.settings.gstRatePercent}% GST` : 'GST disabled in settings'}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Net Collections (Settled)</div>
          <div className="font-mono-tabular text-2xl font-semibold text-emerald-700">
            ₹{summary.netCollectionsInr.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500">
            Gross ₹{summary.grossCollectedInr.toLocaleString('en-IN')} − Refunds ₹{summary.refundsInr.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Outstanding Dues</div>
          <div className="font-mono-tabular text-2xl font-semibold text-amber-700">
            ₹{summary.pendingDuesInr.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500">
            Partial settled: ₹{summary.partialPaymentsInr.toLocaleString('en-IN')} ({summary.partialInvoicesCount} inv)
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Simulated Refunds Issued</div>
          <div className="font-mono-tabular text-2xl font-semibold text-slate-900">
            ₹{summary.refundsInr.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500">Ledger-backed (never inflates revenue)</div>
        </div>
      </div>

      {/* Invoice Directory */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by invoice status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | DemoInvoice['status'])}
              className="h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">All Invoice Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Partial">Partial</option>
              <option value="Pending">Pending</option>
              <option value="Refunded">Refunded</option>
            </select>
            <select
              aria-label="Filter by payment method"
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value as 'ALL' | DemoInvoice['paymentMethod'])}
              className="h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">All Payment Modes</option>
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>{pm}</option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setBillingError(null);
              const firstMember = state.members[0];
              setInvMemberId(firstMember?.id || '');
              setInvPlanName(firstMember?.planName || 'Monthly All-Access');
              setInvTotal(String(firstMember?.planAmountInr || 3200));
              setInvPaid(String(firstMember?.planAmountInr || 3200));
              setShowCreateInvoiceModal(true);
            }}
            className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Demo Invoice & Payment</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Member & Plan</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4 text-right">Total (incl. GST)</th>
                <th className="py-3 px-4 text-right">Net Collected</th>
                <th className="py-3 px-4 text-right">Due</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <tr
                  key={inv.id}
                  onClick={() => handleOpenInvoice(inv)}
                  className="hover:bg-blue-50/40 cursor-pointer"
                >
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-blue-700">
                    {inv.invoiceNumber}
                    <div className="text-[11px] text-slate-500 font-normal">{inv.issueDate}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{inv.memberName}</div>
                    <div className="text-xs text-slate-500">{inv.planName} · {inv.branchName}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">{inv.paymentMethod}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular">₹{inv.totalAmountInr.toLocaleString('en-IN')}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-emerald-700">
                    ₹{inv.amountPaidInr.toLocaleString('en-IN')}
                    {inv.refundedInr > 0 && (
                      <div className="text-[11px] text-amber-700">
                        (-₹{inv.refundedInr.toLocaleString('en-IN')} ref)
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-amber-700">
                    {inv.pendingDueInr > 0 ? `₹${inv.pendingDueInr.toLocaleString('en-IN')}` : '—'}
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold text-slate-800">
                    {inv.isVoid ? 'Void' : inv.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Demo Invoice Modal */}
      {showCreateInvoiceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form
            onSubmit={handleCreateInvoiceSubmit}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Create Demo Invoice (Simulated Payment)
                </h3>
                <p className="text-xs text-slate-500">
                  Calculates GST automatically and updates Demo Sandbox collections & dues. No real charge occurs.
                </p>
              </div>
              <button type="button" onClick={() => setShowCreateInvoiceModal(false)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {billingError && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {billingError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Member</label>
                <select
                  value={invMemberId}
                  onChange={(e) => {
                    const m = state.members.find((x) => x.id === e.target.value);
                    setInvMemberId(e.target.value);
                    if (m) {
                      setInvPlanName(m.planName);
                      setInvTotal(String(m.planAmountInr));
                      setInvPaid(String(m.planAmountInr));
                    }
                  }}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {state.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.memberCode} · {m.branchName})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Line Item / Plan</label>
                <input
                  type="text"
                  required
                  value={invPlanName}
                  onChange={(e) => setInvPlanName(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Total Invoice Amount (₹)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={invTotal}
                  onChange={(e) => setInvTotal(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Simulated Amount Paid Now (₹)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={invPaid}
                  onChange={(e) => setInvPaid(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Payment Mode (Simulated)</label>
                <select
                  value={invMethod}
                  onChange={(e) => setInvMethod(e.target.value as DemoInvoice['paymentMethod'])}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>{pm}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreateInvoiceModal(false)} className="h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                Issue Demo Invoice
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Invoice Detail & Simulated Payment / Partial Refund Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-blue-700" />
                <h3 className="font-display text-base font-bold text-slate-900">
                  Tax Invoice (Demo) — {selectedInvoice.invoiceNumber}
                </h3>
              </div>
              <button type="button" onClick={() => setSelectedInvoiceId(null)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {billingError && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {billingError}
              </div>
            )}
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between"><span>Member</span><strong>{selectedInvoice.memberName} ({selectedInvoice.memberCode})</strong></div>
              <div className="flex justify-between"><span>Branch</span><span>{selectedInvoice.branchName}</span></div>
              <div className="flex justify-between"><span>Plan</span><span>{selectedInvoice.planName}</span></div>
              <div className="border-t border-slate-200 pt-2 flex justify-between font-mono-tabular"><span>Taxable Value</span><span>₹{selectedInvoice.subtotalInr.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between font-mono-tabular"><span>GST ({state.settings.gstRatePercent}%)</span><span>₹{selectedInvoice.gstInr.toLocaleString('en-IN')}</span></div>
              <div className="border-t border-slate-200 pt-2 flex justify-between font-mono-tabular font-bold text-slate-900"><span>Grand Total</span><span>₹{selectedInvoice.totalAmountInr.toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between font-mono-tabular text-emerald-700"><span>Net Paid ({selectedInvoice.paymentMethod})</span><span>₹{selectedInvoice.amountPaidInr.toLocaleString('en-IN')}</span></div>
              {selectedInvoice.refundedInr > 0 && (
                <div className="flex justify-between font-mono-tabular text-red-700"><span>Refunded</span><span>₹{selectedInvoice.refundedInr.toLocaleString('en-IN')}</span></div>
              )}
              <div className="flex justify-between font-mono-tabular text-amber-700"><span>Balance Due</span><span>₹{selectedInvoice.pendingDueInr.toLocaleString('en-IN')}</span></div>
            </div>

            {/* Itemized Immutable Payment & Refund Ledger */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-900">Payment & Refund Ledger Entries</div>
              {!selectedInvoice.transactions || selectedInvoice.transactions.length === 0 ? (
                <div className="p-3 rounded-lg border border-slate-200 text-xs text-slate-500">
                  No settled payment or refund transactions recorded yet.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {selectedInvoice.transactions.map((tx) => (
                    <div key={tx.id} className="p-2.5 rounded-lg border border-slate-200 text-xs flex items-center justify-between gap-2">
                      <div>
                        <span className={`font-semibold ${tx.type === 'REFUND' ? 'text-red-700' : 'text-emerald-700'}`}>
                          {tx.type}
                        </span>
                        <span className="text-slate-500"> · {tx.date} · {tx.method}</span>
                        <div className="text-[11px] text-slate-500">{tx.note} ({tx.referenceNo})</div>
                      </div>
                      <span className={`font-mono-tabular font-semibold ${tx.type === 'REFUND' ? 'text-red-700' : 'text-emerald-700'}`}>
                        {tx.type === 'REFUND' ? '-' : '+'}₹{tx.amountInr.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {selectedInvoice.pendingDueInr > 0 && selectedInvoice.status !== 'Refunded' && !selectedInvoice.isVoid && (
              <form onSubmit={handleRecordPaymentSubmit} className="p-4 rounded-lg border border-blue-200 bg-blue-50/40 space-y-3 text-xs">
                <div className="font-semibold text-slate-900">Record Simulated Payment (No Real Charge)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={1}
                    max={selectedInvoice.pendingDueInr}
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    placeholder="Amount (₹)"
                    className="h-9 px-3 border border-slate-300 rounded-lg bg-white font-mono-tabular"
                  />
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as DemoInvoice['paymentMethod'])}
                    className="h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>{pm}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold cursor-pointer"
                >
                  Apply Simulated Payment
                </button>
              </form>
            )}

            {selectedInvoice.status !== 'Refunded' && selectedInvoice.amountPaidInr > 0 && (
              <form onSubmit={handleRefundSubmit} className="p-4 rounded-lg border border-amber-200 bg-amber-50/50 space-y-2.5 text-xs">
                <div className="font-semibold text-amber-900">Simulate Partial or Full Refund</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={1}
                    max={selectedInvoice.amountPaidInr}
                    value={refundAmount}
                    onChange={(e) => setRefundAmount(e.target.value)}
                    placeholder="Refund Amount (₹)"
                    className="h-9 px-3 border border-amber-300 rounded-lg bg-white font-mono-tabular"
                  />
                  <input
                    type="text"
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    placeholder="Refund reason"
                    className="h-9 px-3 border border-amber-300 rounded-lg bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="h-9 px-3.5 rounded-lg border border-amber-300 bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Process Simulated Refund
                </button>
              </form>
            )}

            <div className="flex flex-wrap justify-between items-center gap-2 text-xs pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  removeInvoice(selectedInvoice.id);
                  setSelectedInvoiceId(null);
                }}
                className="h-9 px-3 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Invoice
              </button>

              <button
                type="button"
                onClick={() => setSelectedInvoiceId(null)}
                className="h-9 px-3.5 rounded-lg border border-slate-200 text-slate-700 font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const EXPENSE_CATEGORIES: DemoExpense['category'][] = [
  'Rent',
  'Salaries',
  'Electricity',
  'Equipment',
  'Maintenance',
  'Marketing',
  'Vendor Payments',
];

const EXPENSE_MODES: DemoExpense['paymentMode'][] = [
  'Bank Transfer',
  'UPI',
  'Card',
  'Cash',
];

export function PreviewExpenses({ branchFilter }: { branchFilter: DemoBranchId }) {
  const { state, createExpense, editExpense, markVoucherPaid, removeExpense, createVendor, editVendor } =
    useDemoSandbox();

  const [categoryFilter, setCategoryFilter] = useState<'ALL' | DemoExpense['category']>('ALL');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'ALL' | 'Paid' | 'Unpaid'>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [vendorModalOpen, setVendorModalOpen] = useState(false);
  const [editingVendorId, setEditingVendorId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [expenseError, setExpenseError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DemoExpense['category']>('Maintenance');
  const [vendor, setVendor] = useState('');
  const [vendorId, setVendorId] = useState<string>('');
  const [branchId, setBranchId] = useState(state.branches[0]?.id || 'branch_indiranagar');
  const [date, setDate] = useState('2026-12-09');
  const [amount, setAmount] = useState('5000');
  const [mode, setMode] = useState<DemoExpense['paymentMode']>('UPI');
  const [status, setStatus] = useState<DemoExpense['status']>('Recorded');
  const [paymentStatus, setPaymentStatus] = useState<'Paid' | 'Unpaid'>('Paid');
  const [staffId, setStaffId] = useState<string>('');
  const [payPeriod, setPayPeriod] = useState<string>('2026-12');

  // Vendor form state
  const [vName, setVName] = useState('');
  const [vCategory, setVCategory] = useState<DemoExpense['category']>('Maintenance');
  const [vPhone, setVPhone] = useState('');
  const [vGstin, setVGstin] = useState('');
  const [vBranchId, setVBranchId] = useState(state.branches[0]?.id || 'branch_indiranagar');

  const summary = computeDashboardSummary(branchFilter, state);
  const allExpenses = filterByBranch(state.expenses, branchFilter);
  const filtered = allExpenses.filter((e) => {
    if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
    if (paymentStatusFilter !== 'ALL' && (e.paymentStatus ?? 'Paid') !== paymentStatusFilter) {
      return false;
    }
    return true;
  });

  const editingExpense = useMemo(
    () => (editingId ? state.expenses.find((e) => e.id === editingId) || null : null),
    [editingId, state.expenses]
  );
  const isPaidSalaryLocked = Boolean(
    editingExpense &&
      editingExpense.category === 'Salaries' &&
      (editingExpense.paymentStatus ?? 'Paid') === 'Paid'
  );

  const categoryTotals = EXPENSE_CATEGORIES.map((cat) => ({
    label: cat.split(' ')[0],
    value: allExpenses.filter((e) => e.category === cat).reduce((s, e) => s + e.amountInr, 0),
  }));

  const openAdd = () => {
    setExpenseError(null);
    setEditingId(null);
    setTitle('');
    setCategory('Maintenance');
    const firstVendor = state.vendors[0];
    setVendorId(firstVendor?.id || '');
    setVendor(firstVendor?.name || '');
    setBranchId(branchFilter !== 'ALL' ? branchFilter : state.branches[0]?.id || 'branch_indiranagar');
    setDate('2026-12-09');
    setAmount('4500');
    setMode('UPI');
    setStatus('Recorded');
    setPaymentStatus('Paid');
    setStaffId('');
    setPayPeriod('2026-12');
    setModalOpen(true);
  };

  const openEdit = (exp: DemoExpense) => {
    setExpenseError(null);
    setEditingId(exp.id);
    setTitle(exp.title);
    setCategory(exp.category);
    setVendorId(exp.vendorId || '');
    setVendor(exp.vendor);
    setBranchId(exp.branchId);
    setDate(exp.date);
    setAmount(String(exp.amountInr));
    setMode(exp.paymentMode);
    setStatus(exp.status);
    setPaymentStatus(exp.paymentStatus ?? 'Paid');
    setStaffId(exp.staffId || '');
    setPayPeriod(exp.payPeriod || '2026-12');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !vendor.trim()) return;
    setExpenseError(null);
    const payload = {
      title,
      category,
      vendor,
      vendorId: vendorId || undefined,
      branchId,
      date,
      amountInr: Number(amount) || 0,
      paymentMode: mode,
      status,
      paymentStatus,
      staffId: category === 'Salaries' && staffId ? staffId : undefined,
      payPeriod: category === 'Salaries' ? payPeriod.trim() || '2026-12' : undefined,
    };
    try {
      if (editingId) {
        editExpense(editingId, payload);
      } else {
        createExpense(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setExpenseError(err instanceof Error ? err.message : 'Unable to save expense voucher.');
    }
  };

  const handleVendorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim()) return;
    if (editingVendorId) {
      editVendor(editingVendorId, {
        name: vName.trim(),
        category: vCategory,
        phone: vPhone.trim() || '+91 98450 00000',
        gstin: vGstin.trim() || undefined,
        branchId: vBranchId,
      });
    } else {
      createVendor({
        name: vName.trim(),
        category: vCategory,
        phone: vPhone.trim() || '+91 98450 00000',
        email: 'accounts@demo-vendor.local',
        gstin: vGstin.trim() || undefined,
        branchId: vBranchId,
        paymentTerms: 'Net 15',
        status: 'Active',
      });
    }
    setVendorModalOpen(false);
    setEditingVendorId(null);
    setVName('');
    setVPhone('');
    setVGstin('');
  };

  return (
    <div className="space-y-6">
      {/* P&L Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Net Collected Revenue</div>
          <div className="font-mono-tabular text-2xl font-semibold text-emerald-700">
            ₹{summary.netCollectionsInr.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500">
            Excludes ₹{summary.pendingDuesInr.toLocaleString('en-IN')} pending dues
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Total Operating Expenses</div>
          <div className="font-mono-tabular text-2xl font-semibold text-slate-900">
            ₹{summary.monthlyExpensesInr.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500">
            Paid ₹{summary.paidExpensesInr.toLocaleString('en-IN')} · Unpaid ₹{summary.unpaidExpensesInr.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Estimated Net Position</div>
          <div className={`font-mono-tabular text-2xl font-semibold ${summary.estimatedProfitInr >= 0 ? 'text-blue-700' : 'text-red-700'}`}>
            {summary.estimatedProfitInr < 0 ? '-' : ''}₹{Math.abs(summary.estimatedProfitInr).toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500">
            Cash Profit: {summary.cashProfitInr < 0 ? '-' : ''}₹{Math.abs(summary.cashProfitInr).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 mb-1">Outstanding Receivables</div>
          <div className="font-mono-tabular text-2xl font-semibold text-amber-700">
            ₹{summary.pendingDuesInr.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500">Tracked separately from P&L cash</div>
        </div>
      </div>

      {/* Category Chart & Vendor Directory Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 mb-1">
            Expense Breakdown by Category
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Paid + Unpaid synced vouchers across Rent, Salaries (auto-synced with Staff), Power, Equipment & Maintenance
          </p>
          <SimpleBarChart
            data={categoryTotals}
            primaryLabel="Expense (₹)"
            formatValue={(v) => `₹${v.toLocaleString('en-IN')}`}
            primaryColor="#0F172A"
          />
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-700" />
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Vendor Directory ({state.vendors.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingVendorId(null);
                setVName('');
                setVCategory('Maintenance');
                setVPhone('');
                setVGstin('');
                setVendorModalOpen(true);
              }}
              className="h-7 px-2.5 rounded-md border border-blue-200 text-blue-700 hover:bg-blue-50 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              Add Vendor
            </button>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto text-xs">
            {state.vendors.map((v) => (
              <div key={v.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium text-slate-900 truncate">{v.name}</div>
                  <div className="text-[11px] text-slate-500 truncate">{v.category} · {v.phone}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingVendorId(v.id);
                    setVName(v.name);
                    setVCategory(v.category);
                    setVPhone(v.phone);
                    setVGstin(v.gstin || '');
                    setVBranchId(v.branchId);
                    setVendorModalOpen(true);
                  }}
                  className="p-1.5 rounded border border-slate-200 bg-white text-slate-600 hover:text-slate-900 cursor-pointer shrink-0"
                  title="Edit vendor"
                >
                  <Pencil className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {expenseError && (
        <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
          {expenseError}
        </div>
      )}

      {/* Expense Ledger */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by expense category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | DemoExpense['category'])}
              className="h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">All Categories ({allExpenses.length})</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['ALL', 'Paid', 'Unpaid'] as const).map((ps) => (
                <button
                  key={ps}
                  type="button"
                  onClick={() => setPaymentStatusFilter(ps)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    paymentStatusFilter === ps ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {ps === 'ALL' ? 'All Payment States' : ps}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={openAdd}
            className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Demo Expense</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Voucher</th>
                <th className="py-3 px-4">Description & Vendor</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Branch</th>
                <th className="py-3 px-4">Payment State</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((exp) => {
                const isPaid = (exp.paymentStatus ?? 'Paid') === 'Paid';
                const paidSalaryLocked = exp.category === 'Salaries' && isPaid;
                return (
                  <tr key={exp.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">
                      {exp.voucherNo}
                      <div className="text-[11px]">{exp.date}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{exp.title}</div>
                      <div className="text-xs text-slate-500">
                        {exp.vendor}
                        {exp.payPeriod ? ` · Cycle ${exp.payPeriod}` : ''}
                        {exp.staffId
                          ? ` · Staff: ${state.staff.find((s) => s.id === exp.staffId)?.name ?? exp.staffId}`
                          : ''}
                        {exp.adjustmentNote ? ` · ${exp.adjustmentNote}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{exp.category}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{exp.branchName}</td>
                    <td className="py-3 px-4 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium ${
                          isPaid
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {paidSalaryLocked && <Lock className="w-2.5 h-2.5" />}
                        {isPaid ? 'Paid' : 'Unpaid'}
                      </span>
                      <span className="text-slate-500 ml-1.5">{exp.paymentMode}</span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-medium text-slate-900">
                      ₹{exp.amountInr.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5 text-xs">
                        {!isPaid && (
                          <button
                            type="button"
                            onClick={() => markVoucherPaid(exp.id)}
                            className="px-2 py-1 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 inline-flex items-center gap-1 cursor-pointer font-medium"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Mark Paid
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(exp)}
                          className="px-2 py-1 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                        {paidSalaryLocked ? (
                          <span
                            className="px-2 py-1 rounded-md bg-slate-100 text-slate-500 inline-flex items-center gap-1"
                            title="Settled Paid salary transactions are immutable"
                          >
                            <Lock className="w-3 h-3" />
                            Locked
                          </span>
                        ) : confirmDeleteId === exp.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              try {
                                removeExpense(exp.id);
                              } catch (err) {
                                setExpenseError(err instanceof Error ? err.message : 'Cannot delete expense.');
                              }
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 rounded-md bg-red-600 text-white font-semibold cursor-pointer"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(exp.id)}
                            className="px-2 py-1 rounded-md border border-red-200 text-red-700 hover:bg-red-50 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Expense Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  {editingId ? 'Edit Demo Expense' : 'Add Demo Expense'}
                </h3>
                {isPaidSalaryLocked && (
                  <p className="text-[11px] text-amber-700 mt-0.5">
                    Paid Salary Locked: historical paid salary amounts cannot be altered.
                  </p>
                )}
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Description *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Squat Rack Cable Replacement"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Linked Vendor</label>
                <select
                  value={vendorId}
                  onChange={(e) => {
                    const v = state.vendors.find((x) => x.id === e.target.value);
                    setVendorId(e.target.value);
                    if (v) setVendor(v.name);
                  }}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Custom Vendor Name</option>
                  {state.vendors.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Vendor Name *</label>
                <input
                  type="text"
                  required
                  value={vendor}
                  onChange={(e) => {
                    setVendor(e.target.value);
                    setVendorId('');
                  }}
                  placeholder="Vendor name"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  disabled={isPaidSalaryLocked}
                  onChange={(e) => {
                    const nextCat = e.target.value as DemoExpense['category'];
                    setCategory(nextCat);
                    if (nextCat === 'Salaries' && !editingId) {
                      setPaymentStatus('Unpaid');
                      setVendor('Internal Payroll');
                      setVendorId('');
                      if (!payPeriod) setPayPeriod('2026-12');
                    }
                  }}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              {category === 'Salaries' && (
                <>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Linked Staff / Trainer</label>
                    <select
                      value={staffId}
                      disabled={isPaidSalaryLocked}
                      onChange={(e) => {
                        const nextStaffId = e.target.value;
                        setStaffId(nextStaffId);
                        const st = state.staff.find((s) => s.id === nextStaffId);
                        if (st && !editingId) {
                          setBranchId(st.branchId);
                          setAmount(String(st.monthlySalaryPreviewInr));
                          setTitle(`Pending ${payPeriod || '2026-12'} Payroll — ${st.name}`);
                        }
                      }}
                      className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
                    >
                      <option value="">Select Staff / Trainer...</option>
                      {state.staff.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name} (₹{st.monthlySalaryPreviewInr.toLocaleString('en-IN')})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Pay Period (YYYY-MM)</label>
                    <input
                      type="text"
                      value={payPeriod}
                      disabled={isPaidSalaryLocked}
                      onChange={(e) => setPayPeriod(e.target.value)}
                      placeholder="2026-12"
                      className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular disabled:bg-slate-100"
                    />
                  </div>
                </>
              )}
              <div>
                <label className="block font-medium text-slate-700 mb-1">Amount (₹)</label>
                <input
                  type="number"
                  min={0}
                  required
                  disabled={isPaidSalaryLocked}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Branch</label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {state.branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.shortName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Payment Mode</label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as DemoExpense['paymentMode'])}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {EXPENSE_MODES.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Payment Status</label>
                <select
                  value={paymentStatus}
                  disabled={isPaidSalaryLocked}
                  onChange={(e) => setPaymentStatus(e.target.value as 'Paid' | 'Unpaid')}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
                >
                  <option value="Paid">Paid</option>
                  <option value="Unpaid">Unpaid</option>
                </select>
              </div>
            </div>
            {expenseError && (
              <div role="alert" className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {expenseError}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                {editingId ? 'Save Expense' : 'Create Expense'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Vendor Modal */}
      {vendorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form onSubmit={handleVendorSubmit} className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                {editingVendorId ? 'Edit Vendor (Syncs Linked Expenses)' : 'Add Vendor to Directory'}
              </h3>
              <button type="button" onClick={() => setVendorModalOpen(false)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Vendor Name *</label>
                <input
                  type="text"
                  required
                  value={vName}
                  onChange={(e) => setVName(e.target.value)}
                  placeholder="e.g., Apex Facility Engineers"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={vCategory}
                    onChange={(e) => setVCategory(e.target.value as DemoExpense['category'])}
                    className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={vPhone}
                    onChange={(e) => setVPhone(e.target.value)}
                    placeholder="+91 98450 00000"
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">GSTIN (Optional)</label>
                  <input
                    type="text"
                    value={vGstin}
                    onChange={(e) => setVGstin(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Primary Branch</label>
                  <select
                    value={vBranchId}
                    onChange={(e) => setVBranchId(e.target.value)}
                    className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                  >
                    {state.branches.map((b) => (
                      <option key={b.id} value={b.id}>{b.shortName}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setVendorModalOpen(false)} className="h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                {editingVendorId ? 'Save Vendor' : 'Add Vendor'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

