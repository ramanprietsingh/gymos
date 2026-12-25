import React, { useEffect, useState } from 'react';
import { Activity, Download, Pencil, Play, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import {
  filterByBranch,
  type DemoBranch,
  type DemoBranchId,
} from '../../../data/previewDemoData.ts';
import {
  computeBranchComparison,
  computeReconciledSummary,
  computeTrainerPerformance,
  getInvoiceNetPaidInr,
  getInvoiceRefundedInr,
  resolveAutomationTargets,
} from '../../../domain/syncEngine.ts';
import { useDemoSandbox } from '../../../context/DemoSandboxContext.tsx';

type ReportCategory =
  | 'Member Reports'
  | 'Membership Reports'
  | 'Revenue Reports'
  | 'Expense Reports'
  | 'Attendance Reports'
  | 'Lead Reports'
  | 'Trainer Performance'
  | 'Branch Performance'
  | 'Membership Renewals'
  | 'Outstanding Dues';

export function PreviewReports({
  branchFilter,
  onBranchChange,
}: {
  branchFilter: DemoBranchId;
  onBranchChange: (b: DemoBranchId) => void;
}) {
  const { state } = useDemoSandbox();
  const [selectedReport, setSelectedReport] = useState<ReportCategory>('Revenue Reports');
  const [dateRange, setDateRange] = useState('Dec 2026 (MTD)');

  const summary = computeReconciledSummary(branchFilter, state);
  const branchMetrics = computeBranchComparison(state);
  const trainerMetrics = computeTrainerPerformance(branchFilter, state);
  const scopedMembers = filterByBranch(
    state.members.filter((m) => !m.isArchived),
    branchFilter
  );
  const scopedInvoices = filterByBranch(
    state.invoices.filter((i) => !i.isVoid),
    branchFilter
  );
  const scopedExpenses = filterByBranch(state.expenses, branchFilter);
  const scopedAttendance = filterByBranch(state.attendance, branchFilter);
  const scopedLeads = filterByBranch(state.leads, branchFilter);

  const reportList: ReportCategory[] = [
    'Member Reports',
    'Membership Reports',
    'Revenue Reports',
    'Expense Reports',
    'Attendance Reports',
    'Lead Reports',
    'Trainer Performance',
    'Branch Performance',
    'Membership Renewals',
    'Outstanding Dues',
  ];

  const handleDownloadDemoCsv = () => {
    const rows = [
      ['Report', selectedReport],
      ['Date Range', dateRange],
      ['Branch Scope', branchFilter],
      ['Data Label', 'DEMO SANDBOX (APEX IRON ATHLETICS)'],
      ['Total Active Roster', String(summary.totalMembers)],
      ['Active Members', String(summary.activeMembers)],
      ['Total Billed (INR)', String(summary.totalBilledInr)],
      ['Gross Collected (INR)', String(summary.grossCollectedInr)],
      ['Refunds Issued (INR)', String(summary.refundsInr)],
      ['Net Collections (INR)', String(summary.netCollectionsInr)],
      ['Pending Dues (INR)', String(summary.pendingDuesInr)],
      ['Paid Expenses (INR)', String(summary.paidExpensesInr)],
      ['Unpaid Expenses (INR)', String(summary.unpaidExpensesInr)],
      ['Total Expenses (INR)', String(summary.monthlyExpensesInr)],
      ['Cash Profit (INR)', String(summary.cashProfitInr)],
      ['Estimated Profit (INR)', String(summary.estimatedProfitInr)],
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `demo_sandbox_${selectedReport.toLowerCase().replace(/\s+/g, '_')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const leadStages = [
    'New',
    'Contacted',
    'Interested',
    'Trial Scheduled',
    'Trial Completed',
    'Negotiation',
    'Converted',
    'Lost',
  ] as const;

  const renewalMembers = scopedMembers
    .filter((m) => m.status === 'Expiring Soon' || m.status === 'Expired')
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

  const dueMembers = scopedMembers.filter((m) => m.pendingDueInr > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-1 self-start">
        <div className="px-3 py-2 text-xs font-semibold text-slate-500">Report Centre</div>
        {reportList.map((rep) => (
          <button
            key={rep}
            type="button"
            onClick={() => setSelectedReport(rep)}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
              selectedReport === rep ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            {rep}
          </button>
        ))}
      </div>

      <div className="lg:col-span-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">{selectedReport}</h2>
              <p className="text-xs text-slate-500">
                DEMO SANDBOX · Reconciled Live Ledger · {dateRange}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Report date range"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option>Dec 2026 (MTD)</option>
                <option>Q4 2026 (Oct–Dec)</option>
                <option>FY 2026–27</option>
              </select>
              <select
                aria-label="Report branch filter"
                value={branchFilter}
                onChange={(e) => onBranchChange(e.target.value as DemoBranchId)}
                className="h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">All Branches</option>
                {state.branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.shortName}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleDownloadDemoCsv}
                className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Demo CSV</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500 mb-1">Active Members</div>
              <div className="font-mono-tabular text-lg font-semibold text-slate-900">
                {summary.activeMembers}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {summary.totalMembers} roster · {summary.archivedMembersCount} archived
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500 mb-1">Net Collections</div>
              <div className="font-mono-tabular text-lg font-semibold text-emerald-700">
                ₹{summary.netCollectionsInr.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Gross ₹{summary.grossCollectedInr.toLocaleString('en-IN')} − Refunds ₹
                {summary.refundsInr.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500 mb-1">Pending Dues / Cash Profit</div>
              <div className="font-mono-tabular text-lg font-semibold text-amber-700">
                ₹{summary.pendingDuesInr.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Cash Profit ₹{summary.cashProfitInr.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            {selectedReport === 'Member Reports' && (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Member</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">30d Visits</th>
                    <th className="py-2.5 px-4">Plan & Branch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {scopedMembers.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {m.fullName} <span className="font-mono text-slate-500">({m.memberCode})</span>
                      </td>
                      <td className="py-2.5 px-4 text-slate-700">{m.status}</td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular">{m.totalVisits30d}</td>
                      <td className="py-2.5 px-4 text-slate-600">
                        {m.planName} · {m.branchName}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {selectedReport === 'Membership Reports' && (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Membership Plan</th>
                    <th className="py-2.5 px-4">Category & Duration</th>
                    <th className="py-2.5 px-4 text-right">Active Subscribers</th>
                    <th className="py-2.5 px-4 text-right">Tariff</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {state.plans.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {p.name} {p.isArchived ? '(Archived)' : ''}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">
                        {p.category} · {p.durationLabel}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold text-blue-700">
                        {p.activeSubscribers}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular">
                        ₹{p.priceInr.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {selectedReport === 'Revenue Reports' && (
              <div className="space-y-4">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      <th className="py-2.5 px-4">Reconciled Revenue Metric</th>
                      <th className="py-2.5 px-4 text-right">Amount (INR)</th>
                      <th className="py-2.5 px-4">Basis</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    <tr>
                      <td className="py-2.5 px-4 font-medium text-slate-900">Total Billed</td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular">₹{summary.totalBilledInr.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-slate-600">{scopedInvoices.length} active invoices</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-medium text-slate-900">Gross Collected</td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular">₹{summary.grossCollectedInr.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-slate-600">All settled payment transactions</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-medium text-red-700">Simulated Refunds Issued</td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular text-red-700">−₹{summary.refundsInr.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-slate-600">Deducted from Net Collections</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold text-emerald-800">Net Collections</td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold text-emerald-800">₹{summary.netCollectionsInr.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-slate-600">Includes ₹{summary.partialPaymentsInr.toLocaleString('en-IN')} partial settlements</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-medium text-amber-800">Outstanding Receivables</td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold text-amber-800">₹{summary.pendingDuesInr.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-slate-600">Open invoice balances</td>
                    </tr>
                  </tbody>
                </table>
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      <th className="py-2 px-4">Invoice</th>
                      <th className="py-2 px-4">Member</th>
                      <th className="py-2 px-4 text-right">Net Paid</th>
                      <th className="py-2 px-4 text-right">Refunded</th>
                      <th className="py-2 px-4 text-right">Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {scopedInvoices.slice(0, 10).map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-2 px-4 font-mono text-slate-800">{inv.invoiceNumber}</td>
                        <td className="py-2 px-4 text-slate-700">{inv.memberName} ({inv.status})</td>
                        <td className="py-2 px-4 text-right font-mono-tabular text-emerald-700">
                          ₹{getInvoiceNetPaidInr(inv).toLocaleString('en-IN')}
                        </td>
                        <td className="py-2 px-4 text-right font-mono-tabular text-red-700">
                          ₹{getInvoiceRefundedInr(inv).toLocaleString('en-IN')}
                        </td>
                        <td className="py-2 px-4 text-right font-mono-tabular text-amber-700">
                          ₹{inv.pendingDueInr.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {selectedReport === 'Expense Reports' && (
              <div className="space-y-4">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      <th className="py-2.5 px-4">Expense & Profit Summary</th>
                      <th className="py-2.5 px-4 text-right">Amount (INR)</th>
                      <th className="py-2.5 px-4">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    <tr>
                      <td className="py-2.5 px-4 font-medium text-slate-900">Paid Operating Expenses</td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular">₹{summary.paidExpensesInr.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-slate-600">Immutable settled vouchers</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-medium text-amber-800">Unpaid / Pending Expenses</td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular text-amber-800">₹{summary.unpaidExpensesInr.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-slate-600">Auto-synced pending payroll &amp; vendor dues</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">Total Operating Expenses</td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold">₹{summary.monthlyExpensesInr.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-slate-600">{scopedExpenses.length} vouchers</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-semibold text-emerald-800">Cash Profit (Net Collections − Paid)</td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold text-emerald-800">₹{summary.cashProfitInr.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-slate-600">Accrual Est. Profit: ₹{summary.estimatedProfitInr.toLocaleString('en-IN')}</td>
                    </tr>
                  </tbody>
                </table>
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      <th className="py-2 px-4">Voucher</th>
                      <th className="py-2 px-4">Category & Vendor</th>
                      <th className="py-2 px-4">Status</th>
                      <th className="py-2 px-4 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {scopedExpenses.slice(0, 10).map((exp) => (
                      <tr key={exp.id}>
                        <td className="py-2 px-4 font-medium text-slate-900">{exp.title}</td>
                        <td className="py-2 px-4 text-slate-600">{exp.category} · {exp.vendor}</td>
                        <td className="py-2 px-4 text-slate-700">{exp.paymentStatus ?? 'Paid'}</td>
                        <td className="py-2 px-4 text-right font-mono-tabular">₹{exp.amountInr.toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {selectedReport === 'Attendance Reports' && (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Member (TEST DATA)</th>
                    <th className="py-2.5 px-4">Method & Device</th>
                    <th className="py-2.5 px-4">Outcome</th>
                    <th className="py-2.5 px-4">Time & Branch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-slate-900" colSpan={4}>
                      Allowed: {summary.todayAttendance} · Denied: {summary.deniedAttendance} · Review Required: {summary.reviewAttendance}
                    </td>
                  </tr>
                  {scopedAttendance.slice(0, 12).map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{a.memberName} ({a.memberCode})</td>
                      <td className="py-2.5 px-4 text-slate-600">{a.method} · {a.deviceName}</td>
                      <td className="py-2.5 px-4 text-slate-700">{a.status}</td>
                      <td className="py-2.5 px-4 text-slate-600">{a.date} {a.entryTime} · {a.branchName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {selectedReport === 'Lead Reports' && (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Pipeline Stage</th>
                    <th className="py-2.5 px-4 text-right">Lead Count</th>
                    <th className="py-2.5 px-4">Conversion Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {leadStages.map((stage) => {
                    const count = scopedLeads.filter((l) => l.status === stage).length;
                    return (
                      <tr key={stage}>
                        <td className="py-2.5 px-4 font-medium text-slate-900">{stage}</td>
                        <td className="py-2.5 px-4 text-right font-mono-tabular">{count}</td>
                        <td className="py-2.5 px-4 text-slate-600">
                          {stage === 'Converted'
                            ? `${summary.leadConversionRate}% conversion (${summary.convertedLeads}/${summary.totalLeads})`
                            : `${scopedLeads.length} total scoped leads`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {selectedReport === 'Trainer Performance' && (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Trainer & Status</th>
                    <th className="py-2.5 px-4 text-right">Classes & Bookings</th>
                    <th className="py-2.5 px-4 text-right">PT Progress</th>
                    <th className="py-2.5 px-4 text-right">Payroll (Paid / Unpaid)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {trainerMetrics.map((tr) => (
                    <tr key={tr.trainerId}>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{tr.name}</div>
                        <div className="text-slate-500">
                          {tr.branchName} · {tr.status} · ★ {tr.rating}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular">
                        {tr.assignedClassesCount} classes · {tr.totalClassBookings} booked
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular">
                        {tr.completedPtSessions}/{tr.totalPtSessions} sessions ({tr.activePtPackagesCount} pkgs)
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular">
                        ₹{tr.paidPayrollInr.toLocaleString('en-IN')} / ₹{tr.unpaidPayrollInr.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {selectedReport === 'Branch Performance' && (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Branch</th>
                    <th className="py-2.5 px-4 text-right">Active / Total</th>
                    <th className="py-2.5 px-4 text-right">Net Collections</th>
                    <th className="py-2.5 px-4 text-right">Expenses</th>
                    <th className="py-2.5 px-4 text-right">Est. Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {branchMetrics.map((bm) => (
                    <tr key={bm.branchId}>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {bm.branchName} <span className="font-mono text-slate-500">({bm.branchCode})</span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular">
                        {bm.activeMembers} / {bm.totalMembers}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular text-emerald-700">
                        ₹{bm.netCollectionsInr.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular">
                        ₹{bm.totalExpensesInr.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold">
                        ₹{bm.estimatedProfitInr.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {selectedReport === 'Membership Renewals' && (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Member</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4">Expiry Date</th>
                    <th className="py-2.5 px-4">Plan & Branch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {renewalMembers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-4 px-4 text-slate-500 text-center">
                        No expiring or expired memberships in current branch scope.
                      </td>
                    </tr>
                  ) : (
                    renewalMembers.map((m) => (
                      <tr key={m.id}>
                        <td className="py-2.5 px-4 font-medium text-slate-900">
                          {m.fullName} ({m.memberCode})
                        </td>
                        <td className="py-2.5 px-4 font-medium text-amber-700">{m.status}</td>
                        <td className="py-2.5 px-4 font-mono-tabular">{m.expiryDate}</td>
                        <td className="py-2.5 px-4 text-slate-600">{m.planName} · {m.branchName}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {selectedReport === 'Outstanding Dues' && (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Member</th>
                    <th className="py-2.5 px-4 text-right">Paid</th>
                    <th className="py-2.5 px-4 text-right">Pending Due</th>
                    <th className="py-2.5 px-4">Plan & Branch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {dueMembers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-4 px-4 text-slate-500 text-center">
                        No outstanding dues in current branch scope.
                      </td>
                    </tr>
                  ) : (
                    dueMembers.map((m) => (
                      <tr key={m.id}>
                        <td className="py-2.5 px-4 font-medium text-slate-900">
                          {m.fullName} ({m.memberCode})
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-tabular text-emerald-700">
                          ₹{m.paidAmountInr.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-tabular font-semibold text-amber-700">
                          ₹{m.pendingDueInr.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">
                          {m.planName} · {m.branchName}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Platform Sync Audit Trail */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-700" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                Platform Sync Audit Trail
              </h3>
            </div>
            <span className="text-xs text-slate-500 font-mono-tabular">
              Latest {Math.min(12, state.auditLogs.length)} events
            </span>
          </div>
          {state.auditLogs.length === 0 ? (
            <p className="text-xs text-slate-500">
              Cross-module actions (payments, refunds, salary syncs, renewals, bookings) appear here automatically.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {state.auditLogs.slice(0, 12).map((log) => (
                <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="inline-flex px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 font-medium mr-2">
                      {log.module}
                    </span>
                    <span className="font-medium text-slate-900">{log.summary}</span>
                  </div>
                  <div className="text-slate-500 font-mono-tabular">
                    {log.timestamp.replace('T', ' ').slice(0, 16)} · {log.actor}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function PreviewBranches({
  activeBranch,
  onSelectBranch,
}: {
  activeBranch: DemoBranchId;
  onSelectBranch: (b: DemoBranchId) => void;
}) {
  const { state, createBranch, editBranch, removeBranch } = useDemoSandbox();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<DemoBranch | null>(null);
  const [branchError, setBranchError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [code, setCode] = useState('');
  const [location, setLocation] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [managerName, setManagerName] = useState('');
  const [managerPhone, setManagerPhone] = useState('');
  const [openingHours, setOpeningHours] = useState('06:00 AM – 10:00 PM');
  const [squareFeet, setSquareFeet] = useState('4500');

  const openAdd = () => {
    setEditingBranch(null);
    setName('');
    setShortName('');
    setCode('BLR-HSR');
    setLocation('');
    setCity('Bengaluru');
    setManagerName('');
    setManagerPhone('+91 98450 55001');
    setOpeningHours('06:00 AM – 10:00 PM');
    setSquareFeet('4500');
    setBranchError(null);
    setModalOpen(true);
  };

  const openEdit = (b: DemoBranch) => {
    setEditingBranch(b);
    setName(b.name);
    setShortName(b.shortName);
    setCode(b.code);
    setLocation(b.location);
    setCity(b.city);
    setManagerName(b.managerName);
    setManagerPhone(b.managerPhone);
    setOpeningHours(b.openingHours);
    setSquareFeet(String(b.squareFeet));
    setBranchError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !shortName.trim() || !code.trim()) return;
    setBranchError(null);
    const payload = {
      name,
      shortName,
      code,
      location,
      city,
      managerName,
      managerPhone,
      openingHours,
      squareFeet: Number(squareFeet) || 4000,
    };
    try {
      if (editingBranch) {
        editBranch(editingBranch.id, payload);
      } else {
        createBranch(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setBranchError(err instanceof Error ? err.message : 'Unable to save branch.');
    }
  };

  const handleDelete = (branchId: string) => {
    setBranchError(null);
    try {
      removeBranch(branchId);
      if (activeBranch === branchId) {
        onSelectBranch('ALL');
      }
    } catch (err) {
      setBranchError(err instanceof Error ? err.message : 'Unable to delete branch.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Branch Directory ({state.branches.length} Demo Branches)
          </h2>
          <p className="text-xs text-slate-500">
            Add, edit, or delete demo branches and switch workspace branch filters dynamically.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Demo Branch</span>
        </button>
      </div>

      {branchError && (
        <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
          {branchError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {state.branches.map((b) => {
          const branchMetric = computeBranchComparison(state).find((m) => m.branchId === b.id);
          const totalMembers = branchMetric?.totalMembers ?? 0;
          const active = branchMetric?.activeMembers ?? 0;
          const revenue = branchMetric?.netCollectionsInr ?? 0;
          const att = branchMetric?.todayAttendance ?? 0;
          const selected = activeBranch === b.id;

          return (
            <div key={b.id} className={`bg-white border rounded-xl p-6 space-y-4 ${selected ? 'border-blue-600' : 'border-slate-200'}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-slate-500">{b.code} · {b.city}</div>
                  <h3 className="font-display text-lg font-bold text-slate-900">{b.name}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">{b.location}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectBranch(selected ? 'ALL' : b.id)}
                  className={`h-9 px-3 rounded-lg text-xs font-medium cursor-pointer shrink-0 ${
                    selected ? 'bg-blue-700 text-white' : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {selected ? 'Active Filter (Clear)' : 'Filter Workspace'}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 text-xs">
                <div><div className="text-slate-500">Total Members</div><div className="font-mono-tabular text-base font-semibold text-slate-900">{totalMembers}</div></div>
                <div><div className="text-slate-500">Active</div><div className="font-mono-tabular text-base font-semibold text-emerald-700">{active}</div></div>
                <div><div className="text-slate-500">Net Collected</div><div className="font-mono-tabular text-base font-semibold text-slate-900">₹{revenue.toLocaleString('en-IN')}</div></div>
                <div><div className="text-slate-500">Attendance</div><div className="font-mono-tabular text-base font-semibold text-slate-900">{att}</div></div>
              </div>
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Manager: <strong className="text-slate-800">{b.managerName}</strong> · {b.openingHours}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(b)}
                    className="h-7 px-2.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(b.id)}
                    className="h-7 px-2.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                {editingBranch ? 'Edit Demo Branch' : 'Add Demo Branch'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {branchError && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {branchError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Full Branch Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Apex Iron Athletics — HSR Sector 2"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Short Label *</label>
                <input
                  type="text"
                  required
                  value={shortName}
                  onChange={(e) => setShortName(e.target.value)}
                  placeholder="e.g., HSR Layout"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Branch Code *</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono uppercase"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Area / Street</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="27th Main Road, HSR"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Branch Manager</label>
                <input
                  type="text"
                  value={managerName}
                  onChange={(e) => setManagerName(e.target.value)}
                  placeholder="Manager name"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Opening Hours</label>
                <input
                  type="text"
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                {editingBranch ? 'Save Branch' : 'Create Branch'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function PreviewAutomations() {
  const { state, createAutomation, toggleAutomation, simulateAutomationRun, removeAutomation } =
    useDemoSandbox();
  const [modalOpen, setModalOpen] = useState(false);
  const [wfName, setWfName] = useState('');
  const [wfTrigger, setWfTrigger] = useState('On member birthday at 09:00 AM');
  const [wfConditions, setWfConditions] = useState('Status = Active; Opt-in = Yes');
  const [wfTemplate, setWfTemplate] = useState('gymos_custom_demo_v1');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wfName.trim()) return;
    createAutomation({
      name: wfName,
      trigger: wfTrigger,
      conditions: wfConditions,
      templateName: wfTemplate,
    });
    setModalOpen(false);
    setWfName('');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            WhatsApp & Notification Automation Centre (Simulator Sandbox)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Test workflows, toggle triggers, and run simulated dry-runs. Real WhatsApp messages are NEVER sent.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Demo Workflow</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Workflow & Trigger</th>
                <th className="py-3 px-4">Template & Status</th>
                <th className="py-3 px-4">Live Sync Targets</th>
                <th className="py-3 px-4 text-right">30d Simulated Runs</th>
                <th className="py-3 px-4 text-right">Sandbox Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.automations.map((wf) => {
                const resolution = resolveAutomationTargets(state, wf, 'ALL');
                return (
                <tr key={wf.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{wf.name}</div>
                    <div className="text-xs text-slate-500">{wf.trigger} · {wf.lastRun}</div>
                    <div className="text-[11px] text-blue-700 mt-0.5">{resolution.ruleExplanation}</div>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <div className="font-mono text-slate-800">{wf.templateName}</div>
                    <div className="text-slate-500">{wf.templateStatus}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    <div className="font-mono-tabular font-semibold text-slate-900">
                      {resolution.eligibleCount} live eligible ({wf.optedOutCount} opted-out)
                    </div>
                    {resolution.sampleTargets.length > 0 && (
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate max-w-xs">
                        {resolution.sampleTargets.join(', ')}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-xs text-slate-900">
                    {wf.executions30d}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => simulateAutomationRun(wf.id)}
                        className="h-7 px-2.5 rounded-md border border-blue-200 text-blue-700 hover:bg-blue-50 font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        Simulate
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleAutomation(wf.id)}
                        className="h-7 px-2.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {wf.status === 'Active (Simulated)' ? 'Pause' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeAutomation(wf.id)}
                        className="h-7 px-2 rounded-md border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">Add Simulated Workflow</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Workflow Name *</label>
                <input type="text" required value={wfName} onChange={(e) => setWfName(e.target.value)} placeholder="e.g., Welcome Onboarding Day 3" className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Trigger</label>
                <input type="text" value={wfTrigger} onChange={(e) => setWfTrigger(e.target.value)} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Conditions</label>
                <input type="text" value={wfConditions} onChange={(e) => setWfConditions(e.target.value)} className="w-full h-9 px-3 border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Template Name</label>
                <input type="text" value={wfTemplate} onChange={(e) => setWfTemplate(e.target.value)} className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                Create Workflow
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

const SETTINGS_SECTIONS = [
  { id: 'gymProfile', label: 'Gym Profile' },
  { id: 'businessInfo', label: 'Business Information' },
  { id: 'branding', label: 'Branding' },
  { id: 'gst', label: 'GST Configuration' },
  { id: 'membership', label: 'Membership Settings' },
  { id: 'attendance', label: 'Attendance Settings' },
  { id: 'notifications', label: 'Notification Preferences' },
  { id: 'branches', label: 'Branch Settings' },
  { id: 'usersRoles', label: 'User & Role Settings Preview' },
  { id: 'integrations', label: 'Integration Settings' },
  { id: 'security', label: 'Security Settings' },
] as const;

export function PreviewSettings({ onRequestReset }: { onRequestReset: () => void }) {
  const { state, saveSettings } = useDemoSandbox();
  const [activeTab, setActiveTab] = useState<string>(SETTINGS_SECTIONS[0].id);
  const [draft, setDraft] = useState(state.settings);

  useEffect(() => {
    setDraft(state.settings);
  }, [state.settings]);

  const current = SETTINGS_SECTIONS.find((s) => s.id === activeTab) || SETTINGS_SECTIONS[0];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveSettings(draft);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-1">
        <div className="px-3 py-2 text-xs font-semibold text-slate-500">Gym Configuration</div>
        {SETTINGS_SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActiveTab(s.id)}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
              activeTab === s.id ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            {s.label}
          </button>
        ))}

        <div className="pt-3 mt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onRequestReset}
            className="w-full h-9 px-3 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Data
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">{current.label}</h2>
            <p className="text-xs text-slate-500">{state.settings.gymName} · Editable Demo Sandbox Settings</p>
          </div>
          <button
            type="submit"
            className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Demo Settings</span>
          </button>
        </div>

        {activeTab === 'gymProfile' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Gym Display Name</label>
              <input
                type="text"
                value={draft.gymName}
                onChange={(e) => setDraft({ ...draft, gymName: e.target.value })}
                className="w-full h-9 px-3 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Tagline</label>
              <input
                type="text"
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                className="w-full h-9 px-3 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={draft.city}
                onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                className="w-full h-9 px-3 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Business Phone</label>
              <input
                type="text"
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
              />
            </div>
          </div>
        )}

        {activeTab === 'businessInfo' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-700 mb-1">Legal Entity Name (Demo)</label>
              <input
                type="text"
                value={draft.entityName}
                onChange={(e) => setDraft({ ...draft, entityName: e.target.value })}
                className="w-full h-9 px-3 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Currency</label>
              <input
                type="text"
                value={draft.currency}
                onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
                className="w-full h-9 px-3 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Timezone</label>
              <input
                type="text"
                value={draft.timezone}
                onChange={(e) => setDraft({ ...draft, timezone: e.target.value })}
                className="w-full h-9 px-3 border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        )}

        {activeTab === 'gst' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="sm:col-span-2 flex items-center gap-2 font-medium text-slate-800">
              <input
                type="checkbox"
                checked={draft.gstEnabled}
                onChange={(e) => setDraft({ ...draft, gstEnabled: e.target.checked })}
              />
              Enable GST Billing on Demo Invoices
            </label>
            <div>
              <label className="block font-medium text-slate-700 mb-1">GST Rate (%)</label>
              <input
                type="number"
                min={0}
                max={28}
                value={draft.gstRatePercent}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setDraft({
                    ...draft,
                    gstRatePercent: Number.isFinite(val) ? Math.max(0, Math.min(28, val)) : 0,
                  });
                }}
                className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Demo GSTIN</label>
              <input
                type="text"
                value={draft.gstin}
                onChange={(e) => setDraft({ ...draft, gstin: e.target.value })}
                className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono"
              />
            </div>
          </div>
        )}

        {activeTab === 'membership' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Auto-Expiry Grace Days</label>
              <input
                type="number"
                min={0}
                max={30}
                value={draft.graceDays}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setDraft({
                    ...draft,
                    graceDays: Number.isFinite(val) ? Math.max(0, Math.min(30, val)) : 0,
                  });
                }}
                className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Max Freeze Days / Year</label>
              <input
                type="number"
                min={0}
                max={180}
                value={draft.maxFreezeDaysPerYear}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setDraft({
                    ...draft,
                    maxFreezeDaysPerYear: Number.isFinite(val) ? Math.max(0, Math.min(180, val)) : 0,
                  });
                }}
                className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
              />
            </div>
            <label className="sm:col-span-2 flex items-center gap-2 font-medium text-slate-800">
              <input
                type="checkbox"
                checked={draft.duplicatePhoneGuard}
                onChange={(e) => setDraft({ ...draft, duplicatePhoneGuard: e.target.checked })}
              />
              Block Duplicate Mobile Numbers When Adding Members
            </label>
          </div>
        )}

        {activeTab === 'attendance' && (
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Duplicate Punch Deduplication Window (Seconds)</label>
              <input
                type="number"
                min={10}
                max={600}
                value={draft.attendanceDedupeSeconds}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setDraft({
                    ...draft,
                    attendanceDedupeSeconds: Number.isFinite(val) ? Math.max(10, Math.min(600, val)) : 180,
                  });
                }}
                className="w-full max-w-xs h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
              />
            </div>
            <p className="text-slate-500">Denied punches for Expired/Frozen members are always preserved in raw logs.</p>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="space-y-3 text-xs">
            <label className="flex items-center gap-2 font-medium text-slate-800">
              <input
                type="checkbox"
                checked={draft.whatsappRemindersEnabled}
                onChange={(e) => setDraft({ ...draft, whatsappRemindersEnabled: e.target.checked })}
              />
              Enable Simulated WhatsApp Renewal Reminders (Dry-Run Only)
            </label>
            <label className="flex items-center gap-2 font-medium text-slate-800">
              <input
                type="checkbox"
                checked={draft.emailReceiptsEnabled}
                onChange={(e) => setDraft({ ...draft, emailReceiptsEnabled: e.target.checked })}
              />
              Enable Digital Receipt Preview Generation
            </label>
          </div>
        )}

        {activeTab === 'branches' && (
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5">
            <div className="font-semibold text-slate-900">Active Demo Branches ({state.branches.length})</div>
            {state.branches.map((b) => (
              <div key={b.id} className="font-mono">
                {b.code} — {b.name} ({b.openingHours})
              </div>
            ))}
          </div>
        )}

        {(activeTab === 'branding' || activeTab === 'usersRoles' || activeTab === 'integrations' || activeTab === 'security') && (
          <div className="space-y-3 text-xs">
            <label className="block font-medium text-slate-700">Configuration Note</label>
            <textarea
              rows={3}
              value={draft.sectionsNotes[activeTab] || ''}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  sectionsNotes: { ...draft.sectionsNotes, [activeTab]: e.target.value },
                })
              }
              className="w-full p-3 border border-slate-300 rounded-lg"
            />
          </div>
        )}

        <p className="text-xs text-slate-500">
          Demo Sandbox Permission Mode persists settings changes locally in browser storage only. Live production Firestore tenant rules remain untouched.
        </p>
      </form>
    </div>
  );
}
