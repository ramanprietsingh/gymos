import React, { useMemo } from 'react';
import {
  ArrowUpRight,
  Building2,
  CalendarClock,
  IndianRupee,
  Receipt,
  TrendingUp,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import type { GymWorkspaceSnapshot } from '../../../types/gymos.ts';
import type { BulkImportCollection } from '../../../services/gymAdminService.ts';
import { formatInr, formatShortDate, StatusBadge } from './liveUi.tsx';

interface LiveDashboardProps {
  snapshot: GymWorkspaceSnapshot;
  branchFilter: string;
  onNavigate: (section: string) => void;
  onOpenImport: (entity: BulkImportCollection) => void;
}

export function LiveDashboard({
  snapshot,
  branchFilter,
  onNavigate,
  onOpenImport,
}: LiveDashboardProps) {
  const matchBranch = (branchId: string) => branchFilter === 'ALL' || branchId === branchFilter;

  const stats = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const monthStr = now.toISOString().slice(0, 7);

    const members = snapshot.members.filter((m) => matchBranch(m.branchId));
    const activeMembers = members.filter((m) => m.status === 'ACTIVE').length;
    const newMembersThisMonth = members.filter((m) => m.createdAt.startsWith(monthStr)).length;

    const memberships = snapshot.memberships.filter((ms) => matchBranch(ms.branchId));
    const inSevenDays = now.getTime() + 7 * 86400000;
    const expiringSoon = memberships.filter((ms) => {
      if (ms.status !== 'ACTIVE') return false;
      const end = new Date(ms.endDate).getTime();
      return end >= now.getTime() && end <= inSevenDays;
    }).length;

    const attendance = snapshot.attendance.filter((a) => matchBranch(a.branchId));
    const todayAttendance = attendance.filter(
      (a) => a.eventTime.startsWith(todayStr) && a.outcome === 'ALLOWED'
    ).length;

    const payments = snapshot.payments.filter(
      (p) => matchBranch(p.branchId) && p.status === 'VERIFIED'
    );
    const todayCollectionsInr = payments
      .filter((p) => p.createdAt.startsWith(todayStr))
      .reduce((sum, p) => sum + p.amountInr, 0);
    const monthlyRevenueInr = payments
      .filter((p) => p.createdAt.startsWith(monthStr))
      .reduce((sum, p) => sum + p.amountInr, 0);

    const invoices = snapshot.invoices.filter((inv) => matchBranch(inv.branchId));
    const outstandingDuesInr = invoices
      .filter((inv) => inv.status === 'PENDING' || inv.status === 'PARTIAL')
      .reduce((sum, inv) => sum + inv.dueInr, 0);

    const expenses = snapshot.expenses.filter((ex) => matchBranch(ex.branchId));
    const monthlyExpensesInr = expenses
      .filter((ex) => ex.expenseDate.startsWith(monthStr))
      .reduce((sum, ex) => sum + ex.amountInr, 0);

    const openLeads = snapshot.leads.filter(
      (l) => matchBranch(l.branchId) && l.stage !== 'CONVERTED' && l.stage !== 'LOST'
    ).length;

    return {
      totalMembers: members.length,
      activeMembers,
      newMembersThisMonth,
      expiringSoon,
      todayAttendance,
      todayCollectionsInr,
      monthlyRevenueInr,
      outstandingDuesInr,
      monthlyExpensesInr,
      estimatedProfitInr: monthlyRevenueInr - monthlyExpensesInr,
      openLeads,
      recentMembers: members.slice(0, 5),
      recentInvoices: invoices.slice(0, 5),
    };
  }, [snapshot, branchFilter]);

  const branchNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of snapshot.branches) map.set(b.id, b.name);
    return map;
  }, [snapshot.branches]);

  const isBrandNew =
    snapshot.members.length === 0 &&
    snapshot.leads.length === 0 &&
    snapshot.plans.length === 0;

  const kpis = [
    {
      label: 'Active Members',
      value: String(stats.activeMembers),
      sub: `${stats.newMembersThisMonth} joined this month`,
      icon: Users,
      accent: 'text-blue-700 bg-blue-50',
      target: 'members',
    },
    {
      label: 'Monthly Collections',
      value: formatInr(stats.monthlyRevenueInr),
      sub: `${formatInr(stats.todayCollectionsInr)} collected today`,
      icon: IndianRupee,
      accent: 'text-emerald-700 bg-emerald-50',
      target: 'billing',
    },
    {
      label: 'Pending Dues',
      value: formatInr(stats.outstandingDuesInr),
      sub: `${stats.expiringSoon} plans expiring in 7d`,
      icon: Receipt,
      accent: 'text-amber-700 bg-amber-50',
      target: 'billing',
    },
    {
      label: 'Monthly Expenses',
      value: formatInr(stats.monthlyExpensesInr),
      sub: `Est. net: ${formatInr(stats.estimatedProfitInr)}`,
      icon: Wallet,
      accent: 'text-rose-700 bg-rose-50',
      target: 'expenses',
    },
    {
      label: 'Today Check-ins',
      value: String(stats.todayAttendance),
      sub: `${snapshot.branches.length} active branch${snapshot.branches.length === 1 ? '' : 'es'}`,
      icon: UserCheck,
      accent: 'text-indigo-700 bg-indigo-50',
      target: 'attendance',
    },
    {
      label: 'Open Leads',
      value: String(stats.openLeads),
      sub: 'Ready for follow-up',
      icon: UserPlus,
      accent: 'text-sky-700 bg-sky-50',
      target: 'leads',
    },
  ];

  return (
    <div className="space-y-6">
      {isBrandNew && (
        <div className="bg-white border border-blue-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Welcome to your live gym workspace!
            </h2>
            <p className="text-sm text-slate-600">
              All data you add here saves directly to your private database in real time. Start by
              adding members manually, or upload your existing Excel / CSV sheet to import
              everything in seconds.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenImport('members')}
              className="h-10 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Excel / CSV</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('members')}
              className="h-10 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add First Member</span>
            </button>
          </div>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigate(kpi.target)}
              className="text-left bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-5 transition-colors cursor-pointer group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-500">{kpi.label}</div>
                  <div className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
                    {kpi.value}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{kpi.sub}</div>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${kpi.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-medium text-slate-400 group-hover:text-blue-700">
                <span>View details</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Quick Actions Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
          Quick Actions
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenImport('members')}
            className="h-9 px-3.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Excel / CSV
          </button>
          <button
            type="button"
            onClick={() => onNavigate('members')}
            className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            Manage Members
          </button>
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5" />
            Mark Attendance
          </button>
          <button
            type="button"
            onClick={() => onNavigate('billing')}
            className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            Create Invoice
          </button>
          <button
            type="button"
            onClick={() => onNavigate('branches')}
            className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Building2 className="w-3.5 h-3.5" />
            Branches
          </button>
        </div>
      </div>

      {/* Recent Members & Recent Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900">Recent Members</h3>
            <button
              type="button"
              onClick={() => onNavigate('members')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              View all ({stats.totalMembers})
            </button>
          </div>
          {stats.recentMembers.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No members added yet. Add one manually or import an Excel sheet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.recentMembers.map((m) => (
                <div key={m.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">{m.fullName}</div>
                    <div className="text-xs text-slate-500 font-mono">
                      {m.memberCode} · {m.phone} · {branchNameById.get(m.branchId) ?? 'Branch'}
                    </div>
                  </div>
                  <StatusBadge status={m.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900">Recent Invoices</h3>
            <button
              type="button"
              onClick={() => onNavigate('billing')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              Open billing
            </button>
          </div>
          {stats.recentInvoices.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No invoices created yet. Assign a membership plan or create an invoice.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.recentInvoices.map((inv) => (
                <div key={inv.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      {inv.memberName}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-1.5">
                      <CalendarClock className="w-3 h-3" />
                      <span>
                        {inv.invoiceNumber} · Due {formatShortDate(inv.dueDate)}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-semibold text-slate-900 tabular-nums">
                      {formatInr(inv.amountInr)}
                    </div>
                    <StatusBadge status={inv.status} />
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
