import React, { useMemo, useState } from 'react';
import {
  Building2,
  Download,
  Plus,
  Save,
} from 'lucide-react';
import type { GymWorkspaceSnapshot, LocaleCode } from '../../../types/gymos.ts';
import {
  createBranch,
  DEFAULT_AUTOMATION_TEMPLATES,
  saveAutomationRule,
  saveOrganizationSettings,
  updateBranch,
} from '../../../services/gymAdminService.ts';
import { exportRowsToExcel } from '../../../utils/excelImport.ts';
import {
  isValidTenDigitPhone,
  PHONE_VALIDATION_MESSAGE,
  sanitizePhoneInput,
} from '../../../utils/phone.ts';
import { formatInr, formatShortDate, LiveModal, StatusBadge } from './liveUi.tsx';

export function LiveReportsTab({
  snapshot,
  branchFilter,
}: {
  snapshot: GymWorkspaceSnapshot;
  branchFilter: string;
}) {
  const matchBranch = (branchId: string) => branchFilter === 'ALL' || branchId === branchFilter;

  const summary = useMemo(() => {
    const payments = snapshot.payments.filter(
      (p) => matchBranch(p.branchId) && p.status === 'VERIFIED'
    );
    const expenses = snapshot.expenses.filter((ex) => matchBranch(ex.branchId));
    const totalRevenue = payments.reduce((sum, p) => sum + p.amountInr, 0);
    const totalExpenses = expenses.reduce((sum, ex) => sum + ex.amountInr, 0);

    const byExpenseCategory = new Map<string, number>();
    for (const ex of expenses) {
      byExpenseCategory.set(ex.category, (byExpenseCategory.get(ex.category) ?? 0) + ex.amountInr);
    }

    const byPaymentMode = new Map<string, number>();
    for (const p of payments) {
      byPaymentMode.set(p.mode, (byPaymentMode.get(p.mode) ?? 0) + p.amountInr);
    }

    const branchRows = snapshot.branches
      .filter((b) => matchBranch(b.id))
      .map((b) => ({
        branch: b.name,
        code: b.code,
        members: snapshot.members.filter((m) => m.branchId === b.id && m.status === 'ACTIVE').length,
        revenue: snapshot.payments
          .filter((p) => p.branchId === b.id && p.status === 'VERIFIED')
          .reduce((s, p) => s + p.amountInr, 0),
        expenses: snapshot.expenses
          .filter((e) => e.branchId === b.id)
          .reduce((s, e) => s + e.amountInr, 0),
        dues: snapshot.invoices
          .filter((i) => i.branchId === b.id)
          .reduce((s, i) => s + i.dueInr, 0),
      }));

    return {
      totalRevenue,
      totalExpenses,
      net: totalRevenue - totalExpenses,
      byExpenseCategory: Array.from(byExpenseCategory.entries()),
      byPaymentMode: Array.from(byPaymentMode.entries()),
      branchRows,
    };
  }, [snapshot, branchFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900">
            Live Financial & Membership Report
          </h3>
          <p className="text-xs text-slate-500">
            Computed directly from your real Firestore payments, invoices, expenses, and members.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            exportRowsToExcel(
              'gymos-financial-report.xlsx',
              'Branch Summary',
              summary.branchRows.map((r) => ({
                Branch: r.branch,
                Code: r.code,
                'Active Members': r.members,
                'Total Revenue (INR)': r.revenue,
                'Total Expenses (INR)': r.expenses,
                'Net Profit (INR)': r.revenue - r.expenses,
                'Pending Dues (INR)': r.dues,
              }))
            )
          }
          className="h-9 px-3.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export Report (.xlsx)
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Verified Collections</div>
          <div className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {formatInr(summary.totalRevenue)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Total Expenses</div>
          <div className="font-display text-2xl font-bold text-rose-700 tabular-nums mt-1">
            {formatInr(summary.totalExpenses)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Estimated Net</div>
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {formatInr(summary.net)}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 font-display text-sm font-semibold text-slate-900">
          Branch Breakdown
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Branch</th>
                <th className="py-3 px-4">Active Members</th>
                <th className="py-3 px-4">Revenue</th>
                <th className="py-3 px-4">Expenses</th>
                <th className="py-3 px-4">Net</th>
                <th className="py-3 px-4">Pending Dues</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.branchRows.map((r) => (
                <tr key={r.code}>
                  <td className="py-3 px-4 font-medium text-slate-900">
                    {r.branch} <span className="font-mono text-xs text-slate-500">({r.code})</span>
                  </td>
                  <td className="py-3 px-4 tabular-nums">{r.members}</td>
                  <td className="py-3 px-4 tabular-nums text-emerald-700">{formatInr(r.revenue)}</td>
                  <td className="py-3 px-4 tabular-nums text-rose-700">{formatInr(r.expenses)}</td>
                  <td className="py-3 px-4 tabular-nums font-semibold">{formatInr(r.revenue - r.expenses)}</td>
                  <td className="py-3 px-4 tabular-nums text-amber-700">{formatInr(r.dues)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h4 className="font-display text-sm font-semibold text-slate-900 mb-3">
            Collections by Mode
          </h4>
          {summary.byPaymentMode.length === 0 ? (
            <p className="text-xs text-slate-500">No payments collected yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {summary.byPaymentMode.map(([mode, total]) => (
                <div key={mode} className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">{mode}</span>
                  <span className="tabular-nums font-semibold text-slate-900">
                    {formatInr(total)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h4 className="font-display text-sm font-semibold text-slate-900 mb-3">
            Expenses by Category
          </h4>
          {summary.byExpenseCategory.length === 0 ? (
            <p className="text-xs text-slate-500">No expenses logged yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {summary.byExpenseCategory.map(([cat, total]) => (
                <div key={cat} className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">{cat}</span>
                  <span className="tabular-nums font-semibold text-rose-700">
                    {formatInr(total)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function LiveBranchesTab({
  organizationId,
  isOrgOwner,
  snapshot,
  onRefresh,
  onNotify,
}: {
  organizationId: string;
  isOrgOwner: boolean;
  snapshot: GymWorkspaceSnapshot;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [city, setCity] = useState(snapshot.organization?.city ?? '');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!isValidTenDigitPhone(phone)) {
      setFormError(PHONE_VALIDATION_MESSAGE);
      return;
    }
    setSaving(true);
    try {
      await createBranch(organizationId, { name, code, city, phone });
      onNotify(`Created branch "${name.trim()}".`);
      setShowAdd(false);
      setName('');
      setCode('');
      setPhone('');
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create branch.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          Active Branches: <strong>{snapshot.branches.length}</strong>
          {snapshot.organization?.branchLimit ? ` / ${snapshot.organization.branchLimit} plan limit` : ''}
        </div>
        {isOrgOwner && (
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setShowAdd(true);
            }}
            className="h-9 px-3.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Branch
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {snapshot.branches.map((b) => {
          const memberCount = snapshot.members.filter((m) => m.branchId === b.id).length;
          return (
            <div key={b.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-sm font-semibold text-slate-900 truncate">
                      {b.name}
                    </div>
                    <div className="font-mono text-xs text-slate-500">{b.code}</div>
                  </div>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <div>City: {b.city}</div>
                <div>Phone: {b.phone}</div>
                <div>Members: {memberCount}</div>
              </div>
              {isOrgOwner && (
                <div className="pt-2 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      void updateBranch(organizationId, b.id, {
                        name: b.name,
                        city: b.city,
                        phone: b.phone,
                        status: b.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                      }).then(() => {
                        onNotify(`Updated branch "${b.name}".`);
                        return onRefresh();
                      })
                    }
                    className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                  >
                    Mark {b.status === 'ACTIVE' ? 'Inactive' : 'Active'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showAdd && (
        <LiveModal title="Add Gym Branch" onClose={() => setShowAdd(false)}>
          <form onSubmit={(e) => void handleCreate(e)} className="space-y-3.5">
            {formError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Branch Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                  placeholder="e.g. Model Town Branch"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Branch Code *</label>
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                  placeholder="BR-02"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">City *</label>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div className="col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-700">Phone *</label>
                  <span className={`text-[11px] tabular-nums ${phone.length === 10 ? 'text-emerald-600' : 'text-slate-400'}`}>
                    {phone.length}/10
                  </span>
                </div>
                <input
                  required
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  minLength={10}
                  pattern="[0-9]{10}"
                  value={phone}
                  onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                  placeholder="9876543210"
                />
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
                {saving ? 'Creating...' : 'Create Branch'}
              </button>
            </div>
          </form>
        </LiveModal>
      )}
    </div>
  );
}

export function LiveAutomationsTab({
  organizationId,
  isOrgOwner,
  snapshot,
  onRefresh,
  onNotify,
}: {
  organizationId: string;
  isOrgOwner: boolean;
  snapshot: GymWorkspaceSnapshot;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const rules = DEFAULT_AUTOMATION_TEMPLATES.map((tpl) => {
    const saved = snapshot.automations.find((a) => a.key === tpl.key);
    return saved ?? { ...tpl, id: tpl.key, organizationId, updatedAt: '' };
  });

  const handleToggle = async (rule: (typeof rules)[number]) => {
    setBusyKey(rule.key);
    try {
      await saveAutomationRule(
        organizationId,
        {
          key: rule.key,
          name: rule.name,
          channel: rule.channel,
          triggerLabel: rule.triggerLabel,
          enabled: !rule.enabled,
          templateText: rule.templateText,
        },
        rule.id
      );
      onNotify(`${rule.name} ${!rule.enabled ? 'enabled' : 'disabled'}.`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save automation.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-600">
        Configure your preferred WhatsApp, Email, and SMS templates. Preferences save directly to
        your live organization settings.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rules.map((r) => (
          <div key={r.key} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-display text-sm font-semibold text-slate-900">{r.name}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {r.channel} · {r.triggerLabel}
                </div>
              </div>
              <button
                type="button"
                disabled={!isOrgOwner || busyKey === r.key}
                onClick={() => void handleToggle(r)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold border cursor-pointer disabled:opacity-50 ${
                  r.enabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {r.enabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-700">
              {r.templateText}
            </div>
            {r.updatedAt && (
              <div className="text-[11px] text-slate-400">
                Last updated {formatShortDate(r.updatedAt)}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function LiveSettingsTab({
  organizationId,
  isOrgOwner,
  snapshot,
  onRefresh,
  onNotify,
}: {
  organizationId: string;
  isOrgOwner: boolean;
  snapshot: GymWorkspaceSnapshot;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [businessName, setBusinessName] = useState(
    snapshot.settings?.businessName ?? snapshot.organization?.name ?? ''
  );
  const [timezone, setTimezone] = useState(snapshot.settings?.timezone ?? 'Asia/Kolkata');
  const [defaultLocale, setDefaultLocale] = useState<LocaleCode>(
    snapshot.settings?.defaultLocale ?? 'en'
  );
  const [gstEnabled, setGstEnabled] = useState(Boolean(snapshot.settings?.gstEnabled));
  const [gstPercentage, setGstPercentage] = useState(
    String(snapshot.settings?.gstPercentage ?? 18)
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveOrganizationSettings(organizationId, {
        businessName,
        timezone,
        defaultLocale,
        gstEnabled,
        gstPercentage: Number(gstPercentage) || 0,
      });
      onNotify('Saved gym settings.');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSave(e)}
      className="bg-white border border-slate-200 rounded-xl p-6 max-w-2xl space-y-4"
    >
      <div>
        <h3 className="font-display text-base font-semibold text-slate-900">
          Workspace & Tax Settings
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Organization ID: <span className="font-mono">{organizationId}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">Business Name</label>
          <input
            required
            disabled={!isOrgOwner}
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm disabled:bg-slate-50"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Timezone</label>
          <input
            disabled={!isOrgOwner}
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm disabled:bg-slate-50"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Default Language</label>
          <select
            disabled={!isOrgOwner}
            value={defaultLocale}
            onChange={(e) => setDefaultLocale(e.target.value as LocaleCode)}
            className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm disabled:bg-slate-50"
          >
            <option value="en">English (EN)</option>
            <option value="hi">Hindi (हिं)</option>
          </select>
        </div>
        <div className="flex items-center gap-2 pt-2">
          <input
            id="gst-enabled"
            type="checkbox"
            disabled={!isOrgOwner}
            checked={gstEnabled}
            onChange={(e) => setGstEnabled(e.target.checked)}
          />
          <label htmlFor="gst-enabled" className="text-xs font-medium text-slate-700">
            Enable GST on invoices
          </label>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">GST % (0–28)</label>
          <input
            type="number"
            min={0}
            max={28}
            disabled={!isOrgOwner || !gstEnabled}
            value={gstPercentage}
            onChange={(e) => setGstPercentage(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm disabled:bg-slate-50"
          />
        </div>
      </div>

      {isOrgOwner && (
        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      )}
    </form>
  );
}
