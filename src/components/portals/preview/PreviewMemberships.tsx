import React, { useState } from 'react';
import { Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import {
  filterByBranch,
  type DemoBranchId,
  type DemoMember,
  type DemoMemberStatus,
  type DemoMembershipPlan,
} from '../../../data/previewDemoData.ts';
import type { MembershipLifecycleAction } from '../../../data/demoSandboxStore.ts';
import { useDemoSandbox } from '../../../context/DemoSandboxContext.tsx';

interface PreviewMembershipsProps {
  branchFilter: DemoBranchId;
}

const CATEGORIES: DemoMembershipPlan['category'][] = [
  'Daily',
  'Weekly',
  'Monthly',
  'Quarterly',
  'Half-Yearly',
  'Annual',
  'Custom',
  'Session-Based',
  'Family',
  'Corporate',
  'Personal Training',
];

export function PreviewMemberships({ branchFilter }: PreviewMembershipsProps) {
  const { state, createPlan, editPlan, removePlan, executeLifecycle } = useDemoSandbox();

  const [tab, setTab] = useState<'subscriptions' | 'plans'>('subscriptions');
  const [statusFilter, setStatusFilter] = useState<'ALL' | DemoMemberStatus>('ALL');

  // Plan Create / Edit Modal
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planName, setPlanName] = useState('');
  const [planCategory, setPlanCategory] = useState<DemoMembershipPlan['category']>('Monthly');
  const [planDurationLabel, setPlanDurationLabel] = useState('30 Days');
  const [planDurationDays, setPlanDurationDays] = useState('30');
  const [planPrice, setPlanPrice] = useState('3500');
  const [planScope, setPlanScope] = useState('Single Branch');
  const [planDesc, setPlanDesc] = useState('');

  // Lifecycle Modal
  const [activeWorkflow, setActiveWorkflow] = useState<{
    member: DemoMember;
    action: MembershipLifecycleAction;
    targetPlanId: string;
    targetBranchId: string;
    extraDays: string;
    reason: string;
  } | null>(null);
  const [membershipError, setMembershipError] = useState<string | null>(null);

  const members = filterByBranch(state.members, branchFilter).filter((m) =>
    statusFilter === 'ALL' ? true : m.status === statusFilter
  );

  const lifecycleActions: MembershipLifecycleAction[] = [
    'Renew',
    'Freeze',
    'Extend',
    'Upgrade',
    'Downgrade',
    'Transfer',
    'Cancel',
  ];

  const openCreatePlan = () => {
    setMembershipError(null);
    setEditingPlanId(null);
    setPlanName('');
    setPlanCategory('Monthly');
    setPlanDurationLabel('30 Days');
    setPlanDurationDays('30');
    setPlanPrice('3500');
    setPlanScope('Single Branch');
    setPlanDesc('');
    setPlanModalOpen(true);
  };

  const openEditPlan = (p: DemoMembershipPlan) => {
    setMembershipError(null);
    setEditingPlanId(p.id);
    setPlanName(p.name);
    setPlanCategory(p.category);
    setPlanDurationLabel(p.durationLabel);
    setPlanDurationDays(String(p.durationDays));
    setPlanPrice(String(p.priceInr));
    setPlanScope(p.accessScope);
    setPlanDesc(p.description);
    setPlanModalOpen(true);
  };

  const handlePlanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planName.trim()) return;
    setMembershipError(null);
    const payload = {
      name: planName,
      category: planCategory,
      durationLabel: planDurationLabel,
      durationDays: Number(planDurationDays) || 30,
      priceInr: Number(planPrice) || 0,
      gstIncluded: true,
      accessScope: planScope,
      description: planDesc,
    };
    try {
      if (editingPlanId) {
        editPlan(editingPlanId, payload);
      } else {
        createPlan(payload);
      }
      setPlanModalOpen(false);
    } catch (err) {
      setMembershipError(err instanceof Error ? err.message : 'Unable to save membership plan.');
    }
  };

  const openLifecycle = (m: DemoMember) => {
    setMembershipError(null);
    const altBranch = state.branches.find((b) => b.id !== m.branchId) || state.branches[0];
    setActiveWorkflow({
      member: m,
      action: 'Renew',
      targetPlanId: m.planId,
      targetBranchId: altBranch?.id || m.branchId,
      extraDays: '14',
      reason: 'Demo Sandbox lifecycle test',
    });
  };

  const handleExecuteLifecycle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkflow) return;
    setMembershipError(null);
    try {
      executeLifecycle({
        memberId: activeWorkflow.member.id,
        action: activeWorkflow.action,
        targetPlanId: activeWorkflow.targetPlanId,
        targetBranchId: activeWorkflow.targetBranchId,
        extraDays: Number(activeWorkflow.extraDays),
        reason: activeWorkflow.reason,
        paymentMethod: 'Online (Razorpay Preview)',
      });
      setActiveWorkflow(null);
    } catch (err) {
      setMembershipError(err instanceof Error ? err.message : 'Unable to execute membership action.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('subscriptions')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'subscriptions' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Active & Past Memberships ({filterByBranch(state.members, branchFilter).length})
          </button>
          <button
            type="button"
            onClick={() => setTab('plans')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'plans' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Membership Plans ({state.plans.length})
          </button>
        </div>

        <button
          type="button"
          onClick={openCreatePlan}
          className="h-10 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create Demo Plan</span>
        </button>
      </div>

      {tab === 'plans' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.plans.map((plan) => (
            <div key={plan.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                  <span>{plan.category}</span>
                  <span>{plan.accessScope}</span>
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900 mb-1 flex items-center gap-2">
                  <span>{plan.name}</span>
                  {plan.isArchived && (
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                      Archived
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">{plan.description}</p>
              </div>
              <div className="space-y-3">
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-mono-tabular text-base font-bold text-slate-900">
                      ₹{plan.priceInr.toLocaleString('en-IN')}
                    </span>
                    <span className="text-slate-500"> · {plan.durationLabel}</span>
                  </div>
                  <span className="font-mono-tabular text-blue-700 font-medium">
                    {plan.activeSubscribers} active
                  </span>
                </div>
                <div className="flex items-center justify-end gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => openEditPlan(plan)}
                    className="h-8 px-2.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => removePlan(plan.id)}
                    className="h-8 px-2.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    {plan.activeSubscribers > 0 ? 'Archive' : 'Delete'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'Active', 'Expiring Soon', 'Expired', 'Frozen', 'Cancelled'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                    statusFilter === s
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {s === 'ALL' ? 'All' : s}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500">
              Click Lifecycle to Renew, Freeze, Extend, Upgrade, Downgrade, Transfer, or Cancel
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Validity</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.slice(0, 30).map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{m.fullName}</div>
                      <div className="text-xs font-mono text-slate-500">{m.memberCode} · {m.branchName}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{m.planName}</td>
                    <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600">
                      {m.startDate} → {m.expiryDate}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-slate-900">
                      ₹{m.planAmountInr.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {m.pendingDueInr > 0 ? `Partial (Due ₹${m.pendingDueInr.toLocaleString('en-IN')})` : 'Paid'}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-slate-800">{m.status}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openLifecycle(m)}
                        className="px-2.5 py-1 rounded-md border border-slate-200 text-xs font-medium text-blue-700 hover:bg-blue-50 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Lifecycle</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Plan Modal */}
      {planModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form
            onSubmit={handlePlanSubmit}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                {editingPlanId ? 'Edit Demo Membership Plan' : 'Create Demo Membership Plan'}
              </h3>
              <button type="button" onClick={() => setPlanModalOpen(false)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {membershipError && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {membershipError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Plan Name *</label>
                <input
                  type="text"
                  required
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  placeholder="e.g., Monsoon Conditioning 60d"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={planCategory}
                  onChange={(e) => setPlanCategory(e.target.value as DemoMembershipPlan['category'])}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Price (₹ incl. GST)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={planPrice}
                  onChange={(e) => setPlanPrice(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Duration Days</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={planDurationDays}
                  onChange={(e) => setPlanDurationDays(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Duration Label</label>
                <input
                  type="text"
                  value={planDurationLabel}
                  onChange={(e) => setPlanDurationLabel(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Branch Access Scope</label>
                <select
                  value={planScope}
                  onChange={(e) => setPlanScope(e.target.value)}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Single Branch">Single Branch</option>
                  <option value="All Branches">All Branches</option>
                  <option value="Assigned Trainer">Assigned Trainer</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  value={planDesc}
                  onChange={(e) => setPlanDesc(e.target.value)}
                  placeholder="Included perks, freeze credits, InBody scan..."
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPlanModalOpen(false)}
                className="h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                {editingPlanId ? 'Save Plan' : 'Create Plan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lifecycle Workflow Execution Modal */}
      {activeWorkflow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form
            onSubmit={handleExecuteLifecycle}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Membership Lifecycle — {activeWorkflow.member.fullName}
                </h3>
                <p className="text-xs text-slate-500">
                  {activeWorkflow.member.planName} · Status: {activeWorkflow.member.status} · Expiry {activeWorkflow.member.expiryDate}
                </p>
              </div>
              <button type="button" onClick={() => setActiveWorkflow(null)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {lifecycleActions.map((act) => (
                <button
                  key={act}
                  type="button"
                  onClick={() => {
                    setMembershipError(null);
                    setActiveWorkflow({ ...activeWorkflow, action: act });
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                    activeWorkflow.action === act
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {act}
                </button>
              ))}
            </div>

            {membershipError && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {membershipError}
              </div>
            )}

            {(activeWorkflow.action === 'Renew' ||
              activeWorkflow.action === 'Upgrade' ||
              activeWorkflow.action === 'Downgrade') && (
              <div className="text-xs">
                <label className="block font-medium text-slate-700 mb-1">Select Target Plan</label>
                <select
                  value={activeWorkflow.targetPlanId}
                  onChange={(e) => setActiveWorkflow({ ...activeWorkflow, targetPlanId: e.target.value })}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {state.plans
                    .filter((p) => !p.isArchived || p.id === activeWorkflow.member.planId)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (₹{p.priceInr.toLocaleString('en-IN')} · {p.durationLabel})
                      </option>
                    ))}
                </select>
              </div>
            )}

            {(activeWorkflow.action === 'Freeze' || activeWorkflow.action === 'Extend') && (
              <div className="text-xs">
                <label className="block font-medium text-slate-700 mb-1">Number of Days</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={activeWorkflow.extraDays}
                  onChange={(e) => setActiveWorkflow({ ...activeWorkflow, extraDays: e.target.value })}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
            )}

            {activeWorkflow.action === 'Transfer' && (
              <div className="text-xs">
                <label className="block font-medium text-slate-700 mb-1">Destination Branch</label>
                <select
                  value={activeWorkflow.targetBranchId}
                  onChange={(e) => setActiveWorkflow({ ...activeWorkflow, targetBranchId: e.target.value })}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {state.branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="text-xs">
              <label className="block font-medium text-slate-700 mb-1">Audit Reason / Note</label>
              <input
                type="text"
                value={activeWorkflow.reason}
                onChange={(e) => setActiveWorkflow({ ...activeWorkflow, reason: e.target.value })}
                className="w-full h-9 px-3 border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-500">Updates Demo Sandbox & logs simulated GST invoice</span>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                Execute {activeWorkflow.action} (Sandbox)
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
