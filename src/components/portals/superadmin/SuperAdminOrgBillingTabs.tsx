import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  Layers,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import type {
  OrgStatus,
  OrganizationRecord,
  OrganizationSubscriptionRecord,
  SubscriptionPlanRecord,
} from '../../../types/gymos.ts';
import {
  computeSubscriptionRevenue,
  createOrganizationSubscription,
  createSubscriptionPlan,
  provisionOrganizationAsSuperAdmin,
  seedDefaultSubscriptionPlans,
  updateOrganizationAsSuperAdmin,
  updateOrganizationSubscription,
  updateSubscriptionPlan,
} from '../../../services/superAdminService.ts';

interface SharedTabProps {
  organizations: OrganizationRecord[];
  plans: SubscriptionPlanRecord[];
  subscriptions: OrganizationSubscriptionRecord[];
  defaultTrialDays: number;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

const STATUS_BADGE: Record<string, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  TRIAL: 'bg-sky-50 text-sky-700 border-sky-200',
  TRIALING: 'bg-sky-50 text-sky-700 border-sky-200',
  PAST_DUE: 'bg-amber-50 text-amber-700 border-amber-200',
  SUSPENDED: 'bg-red-50 text-red-700 border-red-200',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
  ARCHIVED: 'bg-slate-100 text-slate-600 border-slate-200',
};

function formatDate(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return '—';
  return new Date(ts).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// ============================================================================
// 1. ORGANIZATION MANAGEMENT TAB
// ============================================================================

export function OrganizationsTab({
  organizations,
  plans,
  onRefresh,
  onNotify,
  onError,
}: SharedTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrgStatus>('ALL');
  const [editingOrg, setEditingOrg] = useState<OrganizationRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [editName, setEditName] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editState, setEditState] = useState('');
  const [editStatus, setEditStatus] = useState<OrgStatus>('ACTIVE');
  const [editPlanId, setEditPlanId] = useState('');
  const [editBranches, setEditBranches] = useState(1);
  const [editMembers, setEditMembers] = useState(250);

  const openEdit = (org: OrganizationRecord) => {
    setEditingOrg(org);
    setEditName(org.name);
    setEditCity(org.city);
    setEditState(org.state);
    setEditStatus(org.status);
    setEditPlanId(org.planId);
    setEditBranches(org.branchLimit);
    setEditMembers(org.memberLimit);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrg) return;
    setSaving(true);
    try {
      await updateOrganizationAsSuperAdmin(editingOrg.id, {
        name: editName,
        city: editCity,
        state: editState,
        status: editStatus,
        planId: editPlanId || editingOrg.planId,
        branchLimit: editBranches,
        memberLimit: editMembers,
      });
      setEditingOrg(null);
      await onRefresh();
      onNotify(`Updated ${editName.trim()}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update organization.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (org: OrganizationRecord, nextStatus: OrgStatus) => {
    setSaving(true);
    try {
      await updateOrganizationAsSuperAdmin(org.id, {
        name: org.name,
        city: org.city,
        state: org.state,
        status: nextStatus,
        planId: org.planId,
        branchLimit: org.branchLimit,
        memberLimit: org.memberLimit,
      });
      await onRefresh();
      onNotify(`${org.name} status changed to ${nextStatus}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setSaving(false);
    }
  };

  const filtered = organizations.filter((org) => {
    if (statusFilter !== 'ALL' && org.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      org.name.toLowerCase().includes(q) ||
      org.city.toLowerCase().includes(q) ||
      org.ownerEmail.toLowerCase().includes(q) ||
      org.planId.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Registered Gym Organizations
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage gym tenant lifecycle, plan limits, and activation status across India.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | OrgStatus)}
              className="h-10 px-3 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value="ALL">All Statuses</option>
              <option value="TRIAL">TRIAL</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search gyms, city, or email..."
              className="h-10 w-full sm:w-64 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <Building2 className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-900 mb-1">
              No matching gym organizations
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Provision a new gym from the Gym Onboarding tab or clear your active filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Organization</th>
                  <th className="py-3 px-4">City / State</th>
                  <th className="py-3 px-4">Owner Email</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Quotas</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((org) => (
                  <tr key={org.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{org.name}</div>
                      <div className="text-[11px] font-mono text-slate-400">{org.id}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {org.city}, {org.state}
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-mono text-xs">
                      {org.ownerEmail}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-700">
                      {plans.find((p) => p.id === org.planId)?.name || org.planId}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-mono ${
                          STATUS_BADGE[org.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {org.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-xs text-slate-700">
                      {org.branchLimit} br · {org.memberLimit.toLocaleString('en-IN')} mem
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(org)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        {org.status !== 'ACTIVE' ? (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleQuickStatus(org, 'ACTIVE')}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <PlayCircle className="w-3.5 h-3.5" />
                            <span>Activate</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleQuickStatus(org, 'SUSPENDED')}
                            className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <PauseCircle className="w-3.5 h-3.5" />
                            <span>Suspend</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editingOrg && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleSaveEdit(e)}
            className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display text-base font-semibold text-slate-900">
              Edit Organization — {editingOrg.name}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Gym Name</label>
                <input
                  required
                  minLength={2}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                <input
                  required
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
                <input
                  required
                  value={editState}
                  onChange={(e) => setEditState(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as OrgStatus)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="TRIAL">TRIAL</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Plan</label>
                {plans.length > 0 ? (
                  <select
                    value={editPlanId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setEditPlanId(nextId);
                      const plan = plans.find((p) => p.id === nextId);
                      if (plan) {
                        setEditBranches(plan.maxBranches);
                        setEditMembers(plan.maxMembers);
                      }
                    }}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (₹{p.priceInr})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    required
                    value={editPlanId}
                    onChange={(e) => setEditPlanId(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Branch Limit</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={editBranches}
                  onChange={(e) => setEditBranches(Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Member Limit</label>
                <input
                  type="number"
                  min={10}
                  max={1000000}
                  value={editMembers}
                  onChange={(e) => setEditMembers(Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingOrg(null)}
                className="h-9 px-4 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2. GYM ONBOARDING TAB
// ============================================================================

export function OnboardingTab({
  organizations,
  plans,
  defaultTrialDays,
  onRefresh,
  onNotify,
  onError,
}: SharedTabProps) {
  const [gymName, setGymName] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerUid, setOwnerUid] = useState('');
  const [planId, setPlanId] = useState(plans[0]?.id || 'plan_trial_14d');
  const [status, setStatus] = useState<OrgStatus>('TRIAL');
  const [branchLimit, setBranchLimit] = useState(1);
  const [memberLimit, setMemberLimit] = useState(250);
  const [createSub, setCreateSub] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const selectedPlan = plans.find((p) => p.id === planId);

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const orgId = await provisionOrganizationAsSuperAdmin({
        name: gymName,
        city,
        state: stateName,
        ownerEmail,
        ownerUid: ownerUid.trim() || undefined,
        planId,
        status,
        branchLimit,
        memberLimit,
        trialDays: selectedPlan?.trialDays ?? defaultTrialDays,
        planPriceInr: selectedPlan?.priceInr ?? 0,
        billingCycle: selectedPlan?.billingCycle ?? 'MONTHLY',
        createSubscription: createSub,
      });
      setGymName('');
      setCity('');
      setStateName('');
      setOwnerEmail('');
      setOwnerUid('');
      await onRefresh();
      onNotify(`Provisioned ${gymName.trim()} (${orgId}).`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to provision gym organization.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={(e) => void handleProvision(e)}
        className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
            <UserPlus className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Provision New Gym Tenant
            </h2>
            <p className="text-xs text-slate-500">
              Onboard a gym organization and optionally initialize its subscription contract.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Gym Business Name</label>
            <input
              required
              minLength={2}
              value={gymName}
              onChange={(e) => setGymName(e.target.value)}
              placeholder="e.g., IronCore Fitness Studio"
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Bengaluru"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
              <input
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="Karnataka"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Owner Email</label>
            <input
              required
              type="email"
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="founder@ironcore.in"
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Owner Firebase UID (optional)
            </label>
            <input
              value={ownerUid}
              onChange={(e) => setOwnerUid(e.target.value)}
              placeholder="Auto-generated pending ID if blank"
              className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">SaaS Plan</label>
              {plans.length > 0 ? (
                <select
                  value={planId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setPlanId(id);
                    const found = plans.find((p) => p.id === id);
                    if (found) {
                      setBranchLimit(found.maxBranches);
                      setMemberLimit(found.maxMembers);
                    }
                  }}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  required
                  value={planId}
                  onChange={(e) => setPlanId(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg"
                />
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Initial Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as OrgStatus)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="TRIAL">TRIAL</option>
                <option value="ACTIVE">ACTIVE</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Branch Limit</label>
              <input
                type="number"
                min={1}
                max={500}
                value={branchLimit}
                onChange={(e) => setBranchLimit(Number(e.target.value))}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Member Limit</label>
              <input
                type="number"
                min={10}
                max={1000000}
                value={memberLimit}
                onChange={(e) => setMemberLimit(Number(e.target.value))}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 pt-1">
            <input
              type="checkbox"
              checked={createSub}
              onChange={(e) => setCreateSub(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Automatically create linked Subscription Contract</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-10 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{submitting ? 'Provisioning...' : 'Provision Gym Organization'}</span>
        </button>
      </form>

      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Recent Gym Onboardings
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Includes both self-registered gyms and Super Admin provisioned workspaces.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">{organizations.length} total</span>
        </div>
        <div className="divide-y divide-slate-100">
          {organizations.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No gyms provisioned yet. Use the form on the left to add your first customer gym.
            </div>
          ) : (
            organizations.slice(0, 10).map((org) => (
              <div key={org.id} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="font-medium text-sm text-slate-900 truncate">{org.name}</div>
                  <div className="text-xs text-slate-500">
                    {org.city}, {org.state} · {org.ownerEmail}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-mono ${
                      STATUS_BADGE[org.status] || 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {org.status}
                  </span>
                  <div className="text-[11px] text-slate-400 mt-1">{formatDate(org.createdAt)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. SUBSCRIPTION PLANS TAB
// ============================================================================

export function PlansTab({ plans, onRefresh, onNotify, onError }: SharedTabProps) {
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlanRecord | null>(null);
  const [name, setName] = useState('');
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');
  const [priceInr, setPriceInr] = useState(1499);
  const [maxBranches, setMaxBranches] = useState(1);
  const [maxMembers, setMaxMembers] = useState(500);
  const [trialDays, setTrialDays] = useState(14);
  const [entitlementsText, setEntitlementsText] = useState('Members CRM, Attendance, GST Billing');
  const [status, setStatus] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setModalMode('create');
    setEditingPlan(null);
    setName('');
    setBillingCycle('MONTHLY');
    setPriceInr(1999);
    setMaxBranches(2);
    setMaxMembers(1000);
    setTrialDays(14);
    setEntitlementsText('Multi-Branch CRM, Biometric Turnstile Sync, GST Billing');
    setStatus('ACTIVE');
  };

  const openEdit = (plan: SubscriptionPlanRecord) => {
    setModalMode('edit');
    setEditingPlan(plan);
    setName(plan.name);
    setBillingCycle(plan.billingCycle);
    setPriceInr(plan.priceInr);
    setMaxBranches(plan.maxBranches);
    setMaxMembers(plan.maxMembers);
    setTrialDays(plan.trialDays);
    setEntitlementsText(plan.entitlements.join(', '));
    setStatus(plan.status);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const entitlements = entitlementsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      if (modalMode === 'create') {
        await createSubscriptionPlan({
          name,
          billingCycle,
          priceInr,
          maxBranches,
          maxMembers,
          trialDays,
          entitlements,
          status,
        });
        onNotify(`Created plan "${name.trim()}".`);
      } else if (modalMode === 'edit' && editingPlan) {
        await updateSubscriptionPlan(editingPlan.id, {
          name,
          priceInr,
          maxBranches,
          maxMembers,
          trialDays,
          entitlements,
          status,
        });
        onNotify(`Updated plan "${name.trim()}".`);
      }
      setModalMode(null);
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save SaaS plan.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedDefaults = async () => {
    setSaving(true);
    try {
      const added = await seedDefaultSubscriptionPlans(plans.map((p) => p.id));
      await onRefresh();
      onNotify(added > 0 ? `Seeded ${added} GymOS SaaS plans.` : 'All default SaaS plans already exist.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to seed default plans.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            GymOS SaaS Pricing Plans
          </h2>
          <p className="text-xs text-slate-500">
            Configure commercial tiers, branch caps, member quotas, and trial windows.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSeedDefaults()}
            className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-700" />
            <span>Seed Starter Plans</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Plan</span>
          </button>
        </div>
      </div>

      {plans.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <Layers className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-900 mb-1">No SaaS plans created yet</h3>
          <p className="text-xs text-slate-500 mb-4">
            Click &ldquo;Seed Starter Plans&rdquo; or create a custom pricing tier for your gyms.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900">{plan.name}</h3>
                    <div className="text-[11px] font-mono text-slate-400">{plan.id}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-mono ${
                      STATUS_BADGE[plan.status] || ''
                    }`}
                  >
                    {plan.status}
                  </span>
                </div>

                <div className="my-3 flex items-baseline gap-1">
                  <span className="font-mono-tabular text-2xl font-bold text-slate-900">
                    ₹{plan.priceInr.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs text-slate-500">
                    / {plan.billingCycle === 'ANNUAL' ? 'year' : 'month'}
                  </span>
                </div>

                <div className="text-xs text-slate-600 space-y-1 mb-3">
                  <div>Branches: {plan.maxBranches} · Members: {plan.maxMembers.toLocaleString('en-IN')}</div>
                  <div>Trial Window: {plan.trialDays} days</div>
                </div>

                <ul className="space-y-1 text-xs text-slate-700">
                  {plan.entitlements.map((item) => (
                    <li key={item} className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => openEdit(plan)}
                className="w-full h-9 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Plan</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {modalMode && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display text-base font-semibold text-slate-900">
              {modalMode === 'create' ? 'Create SaaS Plan' : `Edit Plan — ${editingPlan?.name}`}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Plan Name</label>
                <input
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Billing Cycle</label>
                <select
                  disabled={modalMode === 'edit'}
                  value={billingCycle}
                  onChange={(e) => setBillingCycle(e.target.value as 'MONTHLY' | 'ANNUAL')}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
                >
                  <option value="MONTHLY">MONTHLY</option>
                  <option value="ANNUAL">ANNUAL</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Price (INR)</label>
                <input
                  type="number"
                  min={0}
                  value={priceInr}
                  onChange={(e) => setPriceInr(Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Max Branches</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={maxBranches}
                  onChange={(e) => setMaxBranches(Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Max Members</label>
                <input
                  type="number"
                  min={10}
                  max={1000000}
                  value={maxMembers}
                  onChange={(e) => setMaxMembers(Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Trial Days</label>
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={trialDays}
                  onChange={(e) => setTrialDays(Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'ACTIVE' | 'ARCHIVED')}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Entitlements (comma separated)
                </label>
                <input
                  value={entitlementsText}
                  onChange={(e) => setEntitlementsText(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="h-9 px-4 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                {saving ? 'Saving...' : modalMode === 'create' ? 'Create Plan' : 'Save Plan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. SUBSCRIPTION MANAGEMENT TAB
// ============================================================================

export function SubscriptionsTab({
  organizations,
  plans,
  subscriptions,
  onRefresh,
  onNotify,
  onError,
}: SharedTabProps) {
  const [filterStatus, setFilterStatus] = useState<'ALL' | OrganizationSubscriptionRecord['status']>('ALL');
  const [showCreate, setShowCreate] = useState(false);
  const [orgId, setOrgId] = useState(organizations[0]?.id || '');
  const [planId, setPlanId] = useState(plans[0]?.id || 'plan_starter_monthly');
  const [subStatus, setSubStatus] = useState<OrganizationSubscriptionRecord['status']>('ACTIVE');
  const [saving, setSaving] = useState(false);

  const orgMap = useMemo(() => new Map(organizations.map((o) => [o.id, o])), [organizations]);
  const planMap = useMemo(() => new Map(plans.map((p) => [p.id, p])), [plans]);

  const filtered = subscriptions.filter(
    (s) => filterStatus === 'ALL' || s.status === filterStatus
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) {
      onError('Select a gym organization first.');
      return;
    }
    const plan = planMap.get(planId);
    const org = orgMap.get(orgId);
    const billingCycle = plan?.billingCycle ?? 'MONTHLY';
    const periodDays =
      subStatus === 'TRIALING'
        ? plan?.trialDays || 14
        : billingCycle === 'ANNUAL'
        ? 365
        : 30;

    setSaving(true);
    try {
      await createOrganizationSubscription({
        organizationId: orgId,
        planId,
        billingCycle,
        status: subStatus,
        priceInr: plan?.priceInr ?? 0,
        periodDays,
        syncOrganization: org
          ? {
              ...org,
              branchLimit: plan?.maxBranches ?? org.branchLimit,
              memberLimit: plan?.maxMembers ?? org.memberLimit,
            }
          : undefined,
      });
      setShowCreate(false);
      await onRefresh();
      onNotify('Assigned subscription contract and synced organization limits.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to create subscription.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (
    sub: OrganizationSubscriptionRecord,
    nextStatus: OrganizationSubscriptionRecord['status']
  ) => {
    setSaving(true);
    const org = orgMap.get(sub.organizationId);
    try {
      await updateOrganizationSubscription(sub.id, {
        organizationId: sub.organizationId,
        planId: sub.planId,
        billingCycle: sub.billingCycle,
        status: nextStatus,
        mrrInr: sub.mrrInr,
        arrInr: sub.arrInr,
        currentPeriodStart: new Date(sub.currentPeriodStart),
        currentPeriodEnd: new Date(sub.currentPeriodEnd),
        syncOrgUpdates: org
          ? {
              name: org.name,
              city: org.city,
              state: org.state,
              status:
                nextStatus === 'TRIALING'
                  ? 'TRIAL'
                  : nextStatus === 'SUSPENDED'
                  ? 'SUSPENDED'
                  : nextStatus === 'CANCELLED'
                  ? 'CANCELLED'
                  : 'ACTIVE',
              planId: sub.planId,
              branchLimit: org.branchLimit,
              memberLimit: org.memberLimit,
            }
          : undefined,
      });
      await onRefresh();
      onNotify(`Subscription updated to ${nextStatus}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update subscription.');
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
              Organization Subscription Contracts
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track MRR, ARR, billing periods, renewals, and contract state per gym tenant.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <select
              value={filterStatus}
              onChange={(e) =>
                setFilterStatus(e.target.value as 'ALL' | OrganizationSubscriptionRecord['status'])
              }
              className="h-9 px-3 text-xs font-medium border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="TRIALING">TRIALING</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="PAST_DUE">PAST_DUE</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
            <button
              type="button"
              onClick={() => {
                setOrgId(organizations[0]?.id || '');
                setPlanId(plans[0]?.id || 'plan_starter_monthly');
                setShowCreate(true);
              }}
              className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Assign Subscription</span>
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <ShieldCheck className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-900 mb-1">No subscriptions found</h3>
            <p className="text-xs text-slate-500">
              Assign a subscription contract to any registered gym organization.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Organization</th>
                  <th className="py-3 px-4">Plan / Cycle</th>
                  <th className="py-3 px-4">Period</th>
                  <th className="py-3 px-4 text-right">MRR / ARR</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((sub) => {
                  const org = orgMap.get(sub.organizationId);
                  const plan = planMap.get(sub.planId);
                  return (
                    <tr key={sub.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">
                          {org?.name || sub.organizationId}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">{sub.id}</div>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <div className="font-medium text-slate-800">{plan?.name || sub.planId}</div>
                        <div className="text-slate-500">{sub.billingCycle}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {formatDate(sub.currentPeriodStart)} → {formatDate(sub.currentPeriodEnd)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-xs">
                        <div className="font-semibold text-slate-900">
                          ₹{sub.mrrInr.toLocaleString('en-IN')}/mo
                        </div>
                        <div className="text-slate-500">
                          ₹{sub.arrInr.toLocaleString('en-IN')}/yr
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-mono ${
                            STATUS_BADGE[sub.status] || ''
                          }`}
                        >
                          {sub.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {sub.status !== 'CANCELLED' && (
                          <div className="inline-flex items-center gap-1.5">
                            {sub.status !== 'ACTIVE' && (
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void handleStatusChange(sub, 'ACTIVE')}
                                className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                              >
                                Activate
                              </button>
                            )}
                            {sub.status === 'ACTIVE' && (
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void handleStatusChange(sub, 'SUSPENDED')}
                                className="px-2.5 py-1 rounded-md border border-amber-300 bg-amber-50 text-amber-800 text-xs font-medium cursor-pointer"
                              >
                                Suspend
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleStatusChange(sub, 'CANCELLED')}
                              className="px-2.5 py-1 rounded-md border border-red-200 bg-red-50 text-red-700 text-xs font-medium cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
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
              Assign Subscription Contract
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
                      {o.name} ({o.city})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Plan</label>
                <select
                  required
                  value={planId}
                  onChange={(e) => setPlanId(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — ₹{p.priceInr.toLocaleString('en-IN')}/{p.billingCycle}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={subStatus}
                  onChange={(e) =>
                    setSubStatus(e.target.value as OrganizationSubscriptionRecord['status'])
                  }
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="TRIALING">TRIALING</option>
                  <option value="PAST_DUE">PAST_DUE</option>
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
                {saving ? 'Assigning...' : 'Assign Contract'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 5. TRIALS MANAGEMENT TAB
// ============================================================================

export function TrialsTab({
  organizations,
  plans,
  subscriptions,
  onRefresh,
  onNotify,
  onError,
}: SharedTabProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [convertOrg, setConvertOrg] = useState<OrganizationRecord | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState(
    plans.find((p) => p.priceInr > 0)?.id || plans[0]?.id || ''
  );

  const trialOrgs = organizations.filter((o) => o.status === 'TRIAL');
  const subByOrg = useMemo(() => {
    const map = new Map<string, OrganizationSubscriptionRecord>();
    for (const s of subscriptions) {
      if (!map.has(s.organizationId)) map.set(s.organizationId, s);
    }
    return map;
  }, [subscriptions]);

  const handleExtendTrial = async (org: OrganizationRecord, days: number) => {
    setBusyId(org.id);
    const sub = subByOrg.get(org.id);
    try {
      if (sub && sub.status !== 'CANCELLED') {
        const currentEnd = new Date(sub.currentPeriodEnd);
        const baseTime = Number.isFinite(currentEnd.getTime()) ? currentEnd.getTime() : Date.now();
        const nextEnd = new Date(baseTime + days * 24 * 60 * 60 * 1000);
        await updateOrganizationSubscription(sub.id, {
          organizationId: org.id,
          planId: sub.planId,
          billingCycle: sub.billingCycle,
          status: 'TRIALING',
          mrrInr: sub.mrrInr,
          arrInr: sub.arrInr,
          currentPeriodStart: new Date(sub.currentPeriodStart),
          currentPeriodEnd: nextEnd,
        });
      } else {
        await createOrganizationSubscription({
          organizationId: org.id,
          planId: org.planId || 'plan_trial_14d',
          billingCycle: 'MONTHLY',
          status: 'TRIALING',
          priceInr: 0,
          periodDays: days,
        });
      }
      await onRefresh();
      onNotify(`Extended trial for ${org.name} by ${days} days.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to extend trial.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertOrg) return;
    const plan = plans.find((p) => p.id === selectedPlanId);
    if (!plan) {
      onError('Please create or seed paid SaaS plans first.');
      return;
    }
    setBusyId(convertOrg.id);
    const existingSub = subByOrg.get(convertOrg.id);
    const { mrrInr, arrInr } = computeSubscriptionRevenue(plan.priceInr, plan.billingCycle);
    const now = new Date();
    const end = new Date(
      now.getTime() + (plan.billingCycle === 'ANNUAL' ? 365 : 30) * 24 * 60 * 60 * 1000
    );

    try {
      if (existingSub && existingSub.status !== 'CANCELLED') {
        await updateOrganizationSubscription(existingSub.id, {
          organizationId: convertOrg.id,
          planId: plan.id,
          billingCycle: plan.billingCycle,
          status: 'ACTIVE',
          mrrInr,
          arrInr,
          currentPeriodStart: now,
          currentPeriodEnd: end,
          syncOrgUpdates: {
            name: convertOrg.name,
            city: convertOrg.city,
            state: convertOrg.state,
            status: 'ACTIVE',
            planId: plan.id,
            branchLimit: plan.maxBranches,
            memberLimit: plan.maxMembers,
          },
        });
      } else {
        await createOrganizationSubscription({
          organizationId: convertOrg.id,
          planId: plan.id,
          billingCycle: plan.billingCycle,
          status: 'ACTIVE',
          priceInr: plan.priceInr,
          periodDays: plan.billingCycle === 'ANNUAL' ? 365 : 30,
          syncOrganization: {
            ...convertOrg,
            branchLimit: plan.maxBranches,
            memberLimit: plan.maxMembers,
          },
        });
      }
      setConvertOrg(null);
      await onRefresh();
      onNotify(`Converted ${convertOrg.name} to paid ${plan.name} plan.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to convert trial.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-5 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Active Trial Accounts
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor trial gym workspaces, extend evaluation periods, or convert them to paid plans.
          </p>
        </div>
        <span className="text-xs font-mono text-sky-700 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-md">
          {trialOrgs.length} in Trial
        </span>
      </div>

      {trialOrgs.length === 0 ? (
        <div className="p-10 text-center">
          <Clock className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-900 mb-1">No active trial gyms</h3>
          <p className="text-xs text-slate-500">
            Newly registered or provisioned gyms on Trial status appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {trialOrgs.map((org) => {
            const sub = subByOrg.get(org.id);
            const isBusy = busyId === org.id;
            return (
              <div
                key={org.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="font-medium text-sm text-slate-900">{org.name}</div>
                  <div className="text-xs text-slate-500">
                    {org.ownerEmail} · {org.city}, {org.state}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 mt-1">
                    {sub
                      ? `Trial ends ${formatDate(sub.currentPeriodEnd)}`
                      : `Created ${formatDate(org.createdAt)}`}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleExtendTrial(org, 14)}
                    className="h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>+14 Days</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || plans.length === 0}
                    onClick={() => {
                      setConvertOrg(org);
                      setSelectedPlanId(
                        plans.find((p) => p.priceInr > 0)?.id || plans[0]?.id || ''
                      );
                    }}
                    className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Convert to Paid
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {convertOrg && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleConvert(e)}
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4 shadow-xl"
          >
            <h3 className="font-display text-base font-semibold text-slate-900">
              Convert Trial — {convertOrg.name}
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Select Paid Subscription Plan
              </label>
              <select
                required
                value={selectedPlanId}
                onChange={(e) => setSelectedPlanId(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — ₹{p.priceInr.toLocaleString('en-IN')}/{p.billingCycle}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConvertOrg(null)}
                className="h-9 px-4 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === convertOrg.id}
                className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                {busyId === convertOrg.id ? 'Converting...' : 'Confirm Activation'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
