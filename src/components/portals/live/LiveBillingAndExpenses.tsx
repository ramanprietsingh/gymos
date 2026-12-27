import React, { useMemo, useState } from 'react';
import {
  Download,
  IndianRupee,
  Plus,
  Receipt,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';
import type {
  ExpensePaymentMode,
  GymInvoiceRecord,
  GymWorkspaceSnapshot,
  PaymentMode,
} from '../../../types/gymos.ts';
import {
  createExpense,
  createInvoiceWithOptionalPayment,
  deleteExpense,
  recordInvoicePayment,
  type BulkImportCollection,
} from '../../../services/gymAdminService.ts';
import { exportRowsToExcel } from '../../../utils/excelImport.ts';
import { EmptyStateCard, formatInr, formatShortDate, LiveModal, StatusBadge, toDateInputValue } from './liveUi.tsx';

const PAYMENT_MODES: PaymentMode[] = ['UPI', 'CASH', 'CARD', 'RAZORPAY', 'BANK_TRANSFER'];
const EXPENSE_MODES: ExpensePaymentMode[] = ['UPI', 'CASH', 'CARD', 'BANK_TRANSFER'];
const EXPENSE_CATEGORIES = ['Rent', 'Utilities', 'Salaries', 'Maintenance', 'Equipment', 'Marketing', 'Supplies', 'General'];

export function LiveBillingTab({
  organizationId,
  snapshot,
  branchFilter,
  onRefresh,
  onNotify,
}: {
  organizationId: string;
  snapshot: GymWorkspaceSnapshot;
  branchFilter: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [memberId, setMemberId] = useState('');
  const [planName, setPlanName] = useState('');
  const [amountInr, setAmountInr] = useState('');
  const [paidInr, setPaidInr] = useState('');
  const [dueDate, setDueDate] = useState(toDateInputValue());
  const [payMode, setPayMode] = useState<PaymentMode>('UPI');

  const [payTarget, setPayTarget] = useState<GymInvoiceRecord | null>(null);
  const [collectAmt, setCollectAmt] = useState('');
  const [collectMode, setCollectMode] = useState<PaymentMode>('UPI');

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const invoices = useMemo(
    () =>
      snapshot.invoices.filter(
        (inv) => branchFilter === 'ALL' || inv.branchId === branchFilter
      ),
    [snapshot.invoices, branchFilter]
  );

  const totals = useMemo(() => {
    return invoices.reduce(
      (acc, inv) => {
        acc.billed += inv.amountInr;
        acc.collected += inv.paidInr;
        acc.due += inv.dueInr;
        return acc;
      },
      { billed: 0, collected: 0, due: 0 }
    );
  }, [invoices]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const member = snapshot.members.find((m) => m.id === memberId);
    if (!member) {
      setFormError('Select a member first.');
      return;
    }
    const total = Number(amountInr) || 0;
    if (total <= 0) {
      setFormError('Invoice amount must be greater than zero.');
      return;
    }
    setSaving(true);
    try {
      await createInvoiceWithOptionalPayment(organizationId, {
        branchId: member.branchId,
        memberId: member.id,
        memberName: member.fullName,
        planName,
        amountInr: total,
        paidInr: Number(paidInr) || 0,
        dueDate: new Date(dueDate),
        paymentMode: payMode,
      });
      onNotify(`Created invoice for ${member.fullName}.`);
      setShowCreate(false);
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create invoice.');
    } finally {
      setSaving(false);
    }
  };

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    setFormError(null);
    setSaving(true);
    try {
      await recordInvoicePayment(
        organizationId,
        payTarget,
        Number(collectAmt) || 0,
        collectMode
      );
      onNotify(`Recorded payment for ${payTarget.invoiceNumber}.`);
      setPayTarget(null);
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to record payment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Total Billed</div>
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {formatInr(totals.billed)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Collected</div>
          <div className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {formatInr(totals.collected)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Pending Dues</div>
          <div className="font-display text-2xl font-bold text-amber-700 tabular-nums mt-1">
            {formatInr(totals.due)}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {invoices.length > 0 && (
          <button
            type="button"
            onClick={() =>
              exportRowsToExcel(
                'gymos-invoices-export.xlsx',
                'Invoices',
                invoices.map((i) => ({
                  'Invoice #': i.invoiceNumber,
                  Member: i.memberName,
                  Plan: i.planName ?? '',
                  Total: i.amountInr,
                  Paid: i.paidInr,
                  Due: i.dueInr,
                  Status: i.status,
                  'Due Date': formatShortDate(i.dueDate),
                }))
              )
            }
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
        )}
        <button
          type="button"
          disabled={snapshot.members.length === 0}
          onClick={() => {
            setMemberId(snapshot.members[0]?.id ?? '');
            setPlanName('');
            setAmountInr('');
            setPaidInr('');
            setDueDate(toDateInputValue());
            setFormError(null);
            setShowCreate(true);
          }}
          className="h-9 px-3.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" />
          Create Invoice
        </button>
      </div>

      {invoices.length === 0 ? (
        <EmptyStateCard
          icon={Receipt}
          title="No invoices yet"
          description="Create an invoice for a member or assign a membership plan to start tracking revenue and dues."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Invoice</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Paid</th>
                  <th className="py-3 px-4">Due</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs font-medium text-slate-900">
                        {inv.invoiceNumber}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Due {formatShortDate(inv.dueDate)}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{inv.memberName}</div>
                      {inv.planName && <div className="text-xs text-slate-500">{inv.planName}</div>}
                    </td>
                    <td className="py-3 px-4 tabular-nums font-medium">{formatInr(inv.amountInr)}</td>
                    <td className="py-3 px-4 tabular-nums text-emerald-700">{formatInr(inv.paidInr)}</td>
                    <td className="py-3 px-4 tabular-nums text-amber-700">{formatInr(inv.dueInr)}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={inv.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {inv.dueInr > 0 && inv.status !== 'REFUNDED' && (
                        <button
                          type="button"
                          onClick={() => {
                            setPayTarget(inv);
                            setCollectAmt(String(inv.dueInr));
                            setCollectMode('UPI');
                            setFormError(null);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
                        >
                          <IndianRupee className="w-3 h-3" />
                          Collect
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showCreate && (
        <LiveModal title="Create Invoice" onClose={() => setShowCreate(false)}>
          <form onSubmit={(e) => void handleCreate(e)} className="space-y-3.5">
            {formError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Member *</label>
              <select
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
              >
                {snapshot.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} ({m.memberCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Description / Plan</label>
              <input
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                placeholder="e.g. Monthly Membership Fee"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Total (INR) *</label>
                <input
                  required
                  type="number"
                  min={1}
                  value={amountInr}
                  onChange={(e) => setAmountInr(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Paid Now (INR)</label>
                <input
                  type="number"
                  min={0}
                  value={paidInr}
                  onChange={(e) => setPaidInr(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Mode</label>
                <select
                  value={payMode}
                  onChange={(e) => setPayMode(e.target.value as PaymentMode)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                >
                  {PAYMENT_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Create Invoice'}
              </button>
            </div>
          </form>
        </LiveModal>
      )}

      {payTarget && (
        <LiveModal
          title={`Collect Payment — ${payTarget.invoiceNumber}`}
          subtitle={`${payTarget.memberName} · Pending due: ${formatInr(payTarget.dueInr)}`}
          onClose={() => setPayTarget(null)}
        >
          <form onSubmit={(e) => void handleCollect(e)} className="space-y-3.5">
            {formError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Amount (INR) *</label>
                <input
                  required
                  type="number"
                  min={1}
                  max={payTarget.dueInr}
                  value={collectAmt}
                  onChange={(e) => setCollectAmt(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Payment Mode</label>
                <select
                  value={collectMode}
                  onChange={(e) => setCollectMode(e.target.value as PaymentMode)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                >
                  {PAYMENT_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Recording...' : 'Record Payment'}
              </button>
            </div>
          </form>
        </LiveModal>
      )}
    </div>
  );
}

export function LiveExpensesTab({
  organizationId,
  uid,
  isOrgOwner,
  snapshot,
  branchFilter,
  onRefresh,
  onNotify,
  onOpenImport,
}: {
  organizationId: string;
  uid: string;
  isOrgOwner: boolean;
  snapshot: GymWorkspaceSnapshot;
  branchFilter: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  onOpenImport: (entity: BulkImportCollection) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Rent');
  const [amountInr, setAmountInr] = useState('');
  const [paymentMode, setPaymentMode] = useState<ExpensePaymentMode>('UPI');
  const [vendor, setVendor] = useState('');
  const [expenseDate, setExpenseDate] = useState(toDateInputValue());
  const [branchId, setBranchId] = useState(snapshot.branches[0]?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const expenses = useMemo(
    () =>
      snapshot.expenses.filter(
        (ex) => branchFilter === 'ALL' || ex.branchId === branchFilter
      ),
    [snapshot.expenses, branchFilter]
  );

  const totalSpent = expenses.reduce((sum, ex) => sum + ex.amountInr, 0);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!branchId) {
      setFormError('Create a branch first.');
      return;
    }
    setSaving(true);
    try {
      await createExpense(organizationId, uid, {
        branchId,
        title,
        category,
        amountInr: Number(amountInr) || 0,
        paymentMode,
        vendor,
        expenseDate: new Date(expenseDate),
      });
      onNotify(`Added expense "${title.trim()}".`);
      setShowAdd(false);
      setTitle('');
      setAmountInr('');
      setVendor('');
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save expense.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-2 text-xs">
          Total Recorded Expenses:{' '}
          <strong className="text-slate-900 tabular-nums">{formatInr(totalSpent)}</strong>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenImport('expenses')}
            className="h-9 px-3 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Excel
          </button>
          {expenses.length > 0 && (
            <button
              type="button"
              onClick={() =>
                exportRowsToExcel(
                  'gymos-expenses-export.xlsx',
                  'Expenses',
                  expenses.map((ex) => ({
                    Date: formatShortDate(ex.expenseDate),
                    Title: ex.title,
                    Category: ex.category,
                    Vendor: ex.vendor ?? '',
                    Mode: ex.paymentMode,
                    Amount: ex.amountInr,
                  }))
                )
              }
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setBranchId(branchFilter !== 'ALL' ? branchFilter : snapshot.branches[0]?.id ?? '');
              setFormError(null);
              setShowAdd(true);
            }}
            className="h-9 px-3.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Expense
          </button>
        </div>
      </div>

      {expenses.length === 0 ? (
        <EmptyStateCard
          icon={Wallet}
          title="No expenses recorded yet"
          description="Log rent, electricity, salaries, and repairs — or import your expense sheet from Excel."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.map((ex) => (
                  <tr key={ex.id}>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {formatShortDate(ex.expenseDate)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{ex.title}</div>
                      {ex.vendor && <div className="text-xs text-slate-500">{ex.vendor}</div>}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{ex.category}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">{ex.paymentMode}</td>
                    <td className="py-3 px-4 font-semibold text-rose-700 tabular-nums">
                      {formatInr(ex.amountInr)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {isOrgOwner && (
                        <button
                          type="button"
                          onClick={() =>
                            void deleteExpense(organizationId, ex.id).then(() => {
                              onNotify(`Deleted expense "${ex.title}".`);
                              return onRefresh();
                            })
                          }
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                          aria-label={`Delete ${ex.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showAdd && (
        <LiveModal title="Add Expense" onClose={() => setShowAdd(false)}>
          <form onSubmit={(e) => void handleAdd(e)} className="space-y-3.5">
            {formError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Expense Title *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                placeholder="e.g. Monthly Electricity Bill"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Amount (INR) *</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={amountInr}
                  onChange={(e) => setAmountInr(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Payment Mode</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as ExpensePaymentMode)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                >
                  {EXPENSE_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Vendor (optional)</label>
                <input
                  value={vendor}
                  onChange={(e) => setVendor(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Branch *</label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                >
                  {snapshot.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Add Expense'}
              </button>
            </div>
          </form>
        </LiveModal>
      )}
    </div>
  );
}
