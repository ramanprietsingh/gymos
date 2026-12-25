import React from 'react';
import { AlertCircle, ArrowUpRight, Sparkles } from 'lucide-react';
import {
  computeDashboardSummary,
  filterByBranch,
  type DemoBranchId,
} from '../../../data/previewDemoData.ts';
import { computeBranchComparison } from '../../../domain/syncEngine.ts';
import { useDemoSandbox } from '../../../context/DemoSandboxContext.tsx';
import { SimpleBarChart } from '../../charts/SimpleCharts.tsx';

interface PreviewDashboardProps {
  branchFilter: DemoBranchId;
  onNavigateSection: (section: string) => void;
}

export function PreviewDashboard({
  branchFilter,
  onNavigateSection,
}: PreviewDashboardProps) {
  const { state } = useDemoSandbox();
  const summary = computeDashboardSummary(branchFilter, state);
  const members = filterByBranch(state.members, branchFilter);
  const leads = filterByBranch(state.leads, branchFilter);
  const attendance = filterByBranch(state.attendance, branchFilter);

  const expiringList = members.filter((m) => m.status === 'Expiring Soon').slice(0, 5);
  const todayLeadsList = leads.filter((l) => l.status !== 'Converted' && l.status !== 'Lost').slice(0, 5);

  const countHourSlot = (hour24: number) =>
    attendance.filter((a) => {
      const m = a.entryTime.match(/(\d{1,2}):\d{2}\s*(AM|PM)/i);
      if (!m) return false;
      let h = Number.parseInt(m[1], 10);
      const meridiem = m[2].toUpperCase();
      if (meridiem === 'PM' && h < 12) h += 12;
      if (meridiem === 'AM' && h === 12) h = 0;
      return h === hour24;
    }).length;

  const attendanceChartData = [
    { label: '06 AM', value: countHourSlot(6) },
    { label: '07 AM', value: countHourSlot(7) },
    { label: '08 AM', value: countHourSlot(8) },
    { label: '09 AM', value: countHourSlot(9) },
    { label: '05 PM', value: countHourSlot(17) },
    { label: '06 PM', value: countHourSlot(18) },
    { label: '07 PM', value: countHourSlot(19) },
    { label: '08 PM', value: countHourSlot(20) },
  ];

  const revenueExpenseChartData = [
    { label: 'Jul', value: 245000, secondaryValue: 185000 },
    { label: 'Aug', value: 268000, secondaryValue: 192000 },
    { label: 'Sep', value: 294000, secondaryValue: 204000 },
    { label: 'Oct', value: 312000, secondaryValue: 215000 },
    { label: 'Nov', value: 328000, secondaryValue: 221000 },
    {
      label: 'Dec (MTD)',
      value: summary.monthlyCollectionsInr,
      secondaryValue: summary.monthlyExpensesInr,
    },
  ];

  const branchMetrics = computeBranchComparison(state);

  const kpiCards = [
    { label: 'Total Members', value: String(summary.totalMembers), detail: `${summary.archivedMembersCount} archived (history kept)` },
    { label: 'Active Members', value: String(summary.activeMembers), detail: `${summary.expiringMemberships} expiring soon` },
    { label: 'New Registrations', value: String(summary.newRegistrations), detail: 'Since Sep 2026' },
    { label: 'Expiring Memberships', value: String(summary.expiringMemberships), detail: 'Next 14 days' },
    { label: "Today's Attendance", value: String(summary.todayAttendance), detail: `${summary.deniedAttendance} denied · ${summary.reviewAttendance} review` },
    { label: 'Net Collections', value: `₹${summary.netCollectionsInr.toLocaleString('en-IN')}`, detail: `Gross ₹${summary.grossCollectedInr.toLocaleString('en-IN')} · Refunds ₹${summary.refundsInr.toLocaleString('en-IN')}` },
    { label: 'Pending Dues', value: `₹${summary.pendingDuesInr.toLocaleString('en-IN')}`, detail: `Partial ₹${summary.partialPaymentsInr.toLocaleString('en-IN')} (${summary.partialInvoicesCount} inv)` },
    { label: 'Total Expenses', value: `₹${summary.monthlyExpensesInr.toLocaleString('en-IN')}`, detail: `Paid ₹${summary.paidExpensesInr.toLocaleString('en-IN')} · Unpaid ₹${summary.unpaidExpensesInr.toLocaleString('en-IN')}` },
    { label: 'Estimated Profit', value: `₹${summary.estimatedProfitInr.toLocaleString('en-IN')}`, detail: `Cash profit ₹${summary.cashProfitInr.toLocaleString('en-IN')}` },
    { label: 'Lead Conversion Rate', value: `${summary.leadConversionRate}%`, detail: `${summary.convertedLeads} of ${summary.totalLeads} leads` },
  ];

  return (
    <div className="space-y-6">
      {/* 10 Reconciled KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpiCards.map((kpi) => (
          <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs font-medium text-slate-500 mb-1.5">{kpi.label}</div>
            <div className="font-mono-tabular text-xl font-semibold text-slate-900 mb-1">
              {kpi.value}
            </div>
            <div className="text-[11px] text-slate-500 tabular-nums">{kpi.detail}</div>
          </div>
        ))}
      </div>

      {/* Daily Business Briefing + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-700" />
              <h2 className="font-display text-base font-semibold text-slate-900">
                Daily Business Briefing (Live Sandbox Metrics)
              </h2>
            </div>
            <span className="text-xs font-mono text-slate-500">DEMO SANDBOX · {state.settings.gymName}</span>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed mb-4">
            Summary computed directly from your live Demo Sandbox records for the selected branch scope:
          </p>
          <ul className="space-y-2.5 text-sm text-slate-700">
            <li className="flex items-start justify-between gap-4 py-2 border-b border-slate-100">
              <span>
                <strong>{summary.expiringMemberships} memberships</strong> are due for renewal this cycle; prioritizing renewal outreach recovers up to ₹{(summary.expiringMemberships * 8400).toLocaleString('en-IN')}.
              </span>
              <button
                type="button"
                onClick={() => onNavigateSection('memberships')}
                className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Manage renewals
              </button>
            </li>
            <li className="flex items-start justify-between gap-4 py-2 border-b border-slate-100">
              <span>
                <strong>₹{summary.pendingDuesInr.toLocaleString('en-IN')} in pending dues</strong> across partial/unpaid accounts is tracked separately and excluded from collected revenue (₹{summary.monthlyCollectionsInr.toLocaleString('en-IN')}).
              </span>
              <button
                type="button"
                onClick={() => onNavigateSection('billing')}
                className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open billing
              </button>
            </li>
            <li className="flex items-start justify-between gap-4 py-2">
              <span>
                <strong>{attendance.filter((a) => a.status !== 'Allowed').length} attendance exceptions</strong> (denied expired/frozen punches and duplicate review) are preserved in raw event logs rather than discarded.
              </span>
              <button
                type="button"
                onClick={() => onNavigateSection('attendance')}
                className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Review logs
              </button>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Important Alerts & Expiries
            </h2>
          </div>
          {expiringList.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No memberships expiring soon in this branch filter.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-sm">
              {expiringList.map((m) => (
                <div key={m.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 truncate">{m.fullName}</div>
                    <div className="text-xs text-slate-500">
                      {m.planName} · {m.branchName}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono text-amber-700">Expires {m.expiryDate}</div>
                    <div className="text-[11px] text-slate-500 font-mono-tabular">
                      {m.pendingDueInr > 0 ? `Due ₹${m.pendingDueInr.toLocaleString('en-IN')}` : 'Paid'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 mb-1">
            Peak-Hour Attendance Distribution
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Check-ins across morning and evening gym slots (TEST DATA)
          </p>
          <SimpleBarChart
            data={attendanceChartData}
            primaryLabel="Check-ins"
            primaryColor="#1D4ED8"
          />
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 mb-1">
            Collections vs Operating Expenses
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            6-month comparison (Dec MTD reconciles dynamically with sandbox invoices & expenses)
          </p>
          <SimpleBarChart
            data={revenueExpenseChartData}
            primaryLabel="Collected (₹)"
            secondaryLabel="Expenses (₹)"
            formatValue={(v) => `₹${v.toLocaleString('en-IN')}`}
            primaryColor="#0F172A"
            secondaryColor="#94A3B8"
          />
        </div>
      </div>

      {/* Branch Performance & Today's Leads */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Branch Performance
            </h2>
            <button
              type="button"
              onClick={() => onNavigateSection('branches')}
              className="text-xs font-medium text-blue-700 inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <span>Manage branches</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4 text-right">Members</th>
                  <th className="py-3 px-4 text-right">Collected</th>
                  <th className="py-3 px-4 text-right">Expenses</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {branchMetrics.map((b) => (
                  <tr key={b.branchId} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{b.branchName}</div>
                      <div className="text-xs text-slate-500 font-mono">{b.branchCode}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular">{b.totalMembers}</td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-emerald-700">
                      ₹{b.netCollectionsInr.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-slate-700">
                      ₹{b.totalExpensesInr.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Active Follow-Up Leads
            </h2>
            <button
              type="button"
              onClick={() => onNavigateSection('leads')}
              className="text-xs font-medium text-blue-700 inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <span>Open Lead CRM</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {todayLeadsList.map((lead) => (
              <div key={lead.id} className="px-5 py-3 flex items-center justify-between gap-4 text-sm">
                <div className="min-w-0">
                  <div className="font-medium text-slate-900 truncate">{lead.name}</div>
                  <div className="text-xs text-slate-500">
                    {lead.interestedPlan} · {lead.source} · {lead.branchName}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-mono text-blue-700">{lead.status}</div>
                  <div className="text-[11px] text-slate-500 font-mono-tabular">
                    Follow-up {lead.followUpDate}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
