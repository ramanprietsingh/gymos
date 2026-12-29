import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, UserPlus, X, XCircle } from 'lucide-react';
import {
  activateGymUserDirectly,
  approveActivationRequest,
  rejectActivationRequest,
} from '../../../services/superAdminService.ts';
import { DEFAULT_ACTIVATION_PLAN_OPTIONS } from '../../../services/onboardingService.ts';
import {
  isValidTenDigitPhone,
  PHONE_VALIDATION_MESSAGE,
  sanitizePhoneInput,
} from '../../../utils/phone.ts';
import type {
  ActivationRequestRecord,
  ActivationRequestStatus,
  SubscriptionPlanRecord,
} from '../../../types/gymos.ts';

interface ActivationRequestsTabProps {
  requests: ActivationRequestRecord[];
  plans: SubscriptionPlanRecord[];
  defaultTrialDays: number;
  onRefresh: () => Promise<void>;
  onNotify: (message: string) => void;
  onError: (message: string) => void;
}

type FilterValue = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL';

const STATUS_BADGE: Record<ActivationRequestStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  APPROVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-red-50 text-red-800 border-red-200',
};

export function ActivationRequestsTab({
  requests,
  plans,
  defaultTrialDays,
  onRefresh,
  onNotify,
  onError,
}: ActivationRequestsTabProps) {
  const [filter, setFilter] = useState<FilterValue>('PENDING');
  const [approvingReq, setApprovingReq] = useState<ActivationRequestRecord | null>(null);
  const [rejectingReq, setRejectingReq] = useState<ActivationRequestRecord | null>(null);
  const [directOpen, setDirectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [busy, setBusy] = useState(false);

  // Direct activation fields
  const [directUid, setDirectUid] = useState('');
  const [directEmail, setDirectEmail] = useState('');
  const [directGymName, setDirectGymName] = useState('');
  const [directBranchName, setDirectBranchName] = useState('Main Branch');
  const [directBranchCode, setDirectBranchCode] = useState('MAIN-01');
  const [directCity, setDirectCity] = useState('');
  const [directState, setDirectState] = useState('Punjab');
  const [directPhone, setDirectPhone] = useState('');

  // Approval modal fields
  const [planId, setPlanId] = useState('plan_trial_14d');
  const [workspaceStatus, setWorkspaceStatus] = useState<'ACTIVE' | 'TRIAL'>('ACTIVE');
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');
  const [priceInr, setPriceInr] = useState('0');
  const [branchLimit, setBranchLimit] = useState('1');
  const [memberLimit, setMemberLimit] = useState('500');
  const [periodDays, setPeriodDays] = useState('30');

  const availablePlans = useMemo(() => {
    const active = plans.filter((p) => p.status === 'ACTIVE');
    if (active.length > 0) {
      return active.map((p) => ({
        id: p.id,
        name: p.name,
        billingCycle: p.billingCycle,
        priceInr: p.priceInr,
        maxBranches: p.maxBranches,
        maxMembers: p.maxMembers,
        trialDays: p.trialDays || defaultTrialDays,
      }));
    }
    return DEFAULT_ACTIVATION_PLAN_OPTIONS.map((p) => ({
      ...p,
      trialDays: defaultTrialDays,
    }));
  }, [plans, defaultTrialDays]);

  const counts = useMemo(
    () => ({
      PENDING: requests.filter((r) => r.status === 'PENDING').length,
      APPROVED: requests.filter((r) => r.status === 'APPROVED').length,
      REJECTED: requests.filter((r) => r.status === 'REJECTED').length,
      ALL: requests.length,
    }),
    [requests]
  );

  const visibleRequests = useMemo(
    () => (filter === 'ALL' ? requests : requests.filter((r) => r.status === filter)),
    [requests, filter]
  );

  const applyPlanPreset = (nextPlanId: string) => {
    setPlanId(nextPlanId);
    const match = availablePlans.find((p) => p.id === nextPlanId);
    if (!match) return;
    setBillingCycle(match.billingCycle);
    setPriceInr(String(match.priceInr));
    setBranchLimit(String(match.maxBranches));
    setMemberLimit(String(match.maxMembers));
    if (match.priceInr <= 0 || nextPlanId.includes('trial')) {
      setWorkspaceStatus('TRIAL');
      setPeriodDays(String(match.trialDays || defaultTrialDays));
    } else {
      setWorkspaceStatus('ACTIVE');
      setPeriodDays(match.billingCycle === 'ANNUAL' ? '365' : '30');
    }
  };

  const openApproveModal = (req: ActivationRequestRecord) => {
    setApprovingReq(req);
    const matched =
      availablePlans.find((p) => p.id === req.requestedPlanId) || availablePlans[0];
    if (matched) {
      applyPlanPreset(matched.id);
    }
  };

  const handleApproveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingReq) return;
    setBusy(true);
    try {
      await approveActivationRequest(approvingReq, {
        planId,
        status: workspaceStatus,
        billingCycle,
        priceInr: Number(priceInr) || 0,
        branchLimit: Number(branchLimit) || 1,
        memberLimit: Number(memberLimit) || 250,
        periodDays: Number(periodDays) || (workspaceStatus === 'TRIAL' ? defaultTrialDays : 30),
      });
      const gymName = approvingReq.gymName;
      setApprovingReq(null);
      await onRefresh();
      onNotify(`Activated ${gymName} on ${planId} (${workspaceStatus}).`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to activate gym account.');
    } finally {
      setBusy(false);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingReq) return;
    setBusy(true);
    try {
      await rejectActivationRequest(rejectingReq, rejectReason);
      const gymName = rejectingReq.gymName;
      setRejectingReq(null);
      setRejectReason('');
      await onRefresh();
      onNotify(`Marked activation request for ${gymName} as rejected.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to reject activation request.');
    } finally {
      setBusy(false);
    }
  };

  const openDirectModal = () => {
    const first = availablePlans[0];
    if (first) applyPlanPreset(first.id);
    setDirectOpen(true);
  };

  const handleDirectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidTenDigitPhone(directPhone)) {
      onError(PHONE_VALIDATION_MESSAGE);
      return;
    }
    setBusy(true);
    try {
      await activateGymUserDirectly({
        ownerUid: directUid,
        ownerEmail: directEmail,
        gymName: directGymName,
        branchName: directBranchName,
        branchCode: directBranchCode,
        city: directCity,
        state: directState,
        phone: directPhone,
        planId,
        status: workspaceStatus,
        billingCycle,
        priceInr: Number(priceInr) || 0,
        branchLimit: Number(branchLimit) || 1,
        memberLimit: Number(memberLimit) || 250,
        periodDays: Number(periodDays) || (workspaceStatus === 'TRIAL' ? defaultTrialDays : 30),
      });
      const gymName = directGymName;
      const email = directEmail;
      setDirectOpen(false);
      setDirectUid('');
      setDirectEmail('');
      setDirectGymName('');
      setDirectCity('');
      setDirectPhone('');
      await onRefresh();
      onNotify(`Activated ${gymName} (${email}) on ${planId} (${workspaceStatus}).`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to activate gym user.');
    } finally {
      setBusy(false);
    }
  };

  const formatDate = (iso: string) => {
    const parsed = Date.parse(iso);
    if (Number.isNaN(parsed)) return '—';
    return new Date(parsed).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filter === key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {key === 'ALL'
                ? `All (${counts.ALL})`
                : `${key.charAt(0) + key.slice(1).toLowerCase()} (${counts[key]})`}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openDirectModal}
          className="h-9 px-3.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Direct Activate</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {visibleRequests.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-slate-500">
            {filter === 'PENDING'
              ? 'No pending activation requests right now. New Google logins requesting access will appear here.'
              : 'No activation requests match this filter.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                  <th className="py-3 px-4">Gym & Branch</th>
                  <th className="py-3 px-4">Owner</th>
                  <th className="py-3 px-4">Requested Plan</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{req.gymName}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {req.branchName} ({req.branchCode}) · {req.city}, {req.state}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-900 font-medium">{req.displayName}</div>
                      <div className="text-xs text-slate-500">{req.ownerEmail}</div>
                      <div className="text-xs font-mono text-slate-500">{req.phone}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-xs font-semibold text-blue-700">
                        {req.requestedPlanName}
                      </div>
                      {req.activatedPlanId && req.status === 'APPROVED' && (
                        <div className="text-[11px] text-emerald-700 mt-0.5">
                          Activated: {req.activatedPlanId}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${STATUS_BADGE[req.status]}`}
                      >
                        {req.status === 'PENDING' && <Clock className="w-3 h-3" />}
                        {req.status === 'APPROVED' && <CheckCircle2 className="w-3 h-3" />}
                        {req.status === 'REJECTED' && <XCircle className="w-3 h-3" />}
                        <span>{req.status}</span>
                      </span>
                      {req.status === 'REJECTED' && req.rejectionReason && (
                        <div className="text-[11px] text-red-700 mt-1 max-w-[180px] truncate" title={req.rejectionReason}>
                          {req.rejectionReason}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(req.updatedAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {req.status === 'PENDING' ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openApproveModal(req)}
                            className="h-8 px-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium cursor-pointer"
                          >
                            Activate Plan
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectingReq(req);
                              setRejectReason('');
                            }}
                            className="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-slate-700 text-xs font-medium cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {req.status === 'APPROVED' ? 'Active' : 'Closed'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Activate Plan Modal */}
      {approvingReq && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Activate Gym Plan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {approvingReq.gymName} · {approvingReq.ownerEmail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApprovingReq(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleApproveSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="approve-plan">
                  Plan to Activate
                </label>
                <select
                  id="approve-plan"
                  value={planId}
                  onChange={(e) => applyPlanPreset(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {availablePlans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — ₹{p.priceInr.toLocaleString('en-IN')}/{p.billingCycle === 'ANNUAL' ? 'yr' : 'mo'}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  User requested: <strong>{approvingReq.requestedPlanName}</strong>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="approve-status">
                    Workspace Status
                  </label>
                  <select
                    id="approve-status"
                    value={workspaceStatus}
                    onChange={(e) => setWorkspaceStatus(e.target.value as 'ACTIVE' | 'TRIAL')}
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="ACTIVE">ACTIVE (Paid Plan)</option>
                    <option value="TRIAL">TRIAL</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="approve-cycle">
                    Billing Cycle
                  </label>
                  <select
                    id="approve-cycle"
                    value={billingCycle}
                    onChange={(e) => {
                      const next = e.target.value as 'MONTHLY' | 'ANNUAL';
                      setBillingCycle(next);
                      if (workspaceStatus === 'ACTIVE') {
                        setPeriodDays(next === 'ANNUAL' ? '365' : '30');
                      }
                    }}
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="MONTHLY">Monthly</option>
                    <option value="ANNUAL">Annual</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="approve-price">
                    Price (₹)
                  </label>
                  <input
                    id="approve-price"
                    type="number"
                    min={0}
                    required
                    value={priceInr}
                    onChange={(e) => setPriceInr(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="approve-branches">
                    Branch Limit
                  </label>
                  <input
                    id="approve-branches"
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={branchLimit}
                    onChange={(e) => setBranchLimit(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="approve-members">
                    Member Limit
                  </label>
                  <input
                    id="approve-members"
                    type="number"
                    min={10}
                    max={1000000}
                    required
                    value={memberLimit}
                    onChange={(e) => setMemberLimit(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="approve-days">
                  Validity Period (days)
                </label>
                <input
                  id="approve-days"
                  type="number"
                  min={1}
                  max={3650}
                  required
                  value={periodDays}
                  onChange={(e) => setPeriodDays(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setApprovingReq(null)}
                  className="h-10 px-4 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="h-10 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-xs font-semibold cursor-pointer"
                >
                  {busy ? 'Activating...' : 'Approve & Activate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectingReq && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">Reject Request</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {rejectingReq.gymName} · {rejectingReq.ownerEmail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRejectingReq(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRejectSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="reject-reason">
                  Reason (optional — shown to user)
                </label>
                <textarea
                  id="reject-reason"
                  rows={3}
                  maxLength={300}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g., Payment not confirmed yet. Please contact support or resubmit."
                  className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setRejectingReq(null)}
                  className="h-10 px-4 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="h-10 px-4 rounded-lg bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-xs font-semibold cursor-pointer"
                >
                  {busy ? 'Rejecting...' : 'Reject Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Direct Activate Modal */}
      {directOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Direct Activate Gym User
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Activate a user directly using their Google email & Firebase UID
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDirectOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleDirectSubmit} className="p-5 space-y-3.5 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="direct-email">
                    Google Email *
                  </label>
                  <input
                    id="direct-email"
                    type="email"
                    required
                    value={directEmail}
                    onChange={(e) => setDirectEmail(e.target.value)}
                    placeholder="owner@gmail.com"
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="direct-uid">
                    Firebase User UID *
                  </label>
                  <input
                    id="direct-uid"
                    type="text"
                    required
                    value={directUid}
                    onChange={(e) => setDirectUid(e.target.value)}
                    placeholder="e.g., dGF3teUbFz..."
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="direct-gym">
                  Gym Name *
                </label>
                <input
                  id="direct-gym"
                  type="text"
                  required
                  minLength={2}
                  value={directGymName}
                  onChange={(e) => setDirectGymName(e.target.value)}
                  placeholder="e.g., Iron Gym"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="direct-branch">
                    Branch Name *
                  </label>
                  <input
                    id="direct-branch"
                    type="text"
                    required
                    value={directBranchName}
                    onChange={(e) => setDirectBranchName(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="direct-code">
                    Branch Code *
                  </label>
                  <input
                    id="direct-code"
                    type="text"
                    required
                    value={directBranchCode}
                    onChange={(e) => setDirectBranchCode(e.target.value.toUpperCase())}
                    className="w-full h-10 px-3 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="direct-city">
                    City *
                  </label>
                  <input
                    id="direct-city"
                    type="text"
                    required
                    value={directCity}
                    onChange={(e) => setDirectCity(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="direct-state">
                    State *
                  </label>
                  <input
                    id="direct-state"
                    type="text"
                    required
                    value={directState}
                    onChange={(e) => setDirectState(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="direct-phone">
                    Phone (10d) *
                  </label>
                  <input
                    id="direct-phone"
                    type="tel"
                    inputMode="numeric"
                    required
                    minLength={10}
                    maxLength={10}
                    pattern="[0-9]{10}"
                    value={directPhone}
                    onChange={(e) => setDirectPhone(sanitizePhoneInput(e.target.value))}
                    placeholder="9876543210"
                    className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="direct-plan">
                    Plan
                  </label>
                  <select
                    id="direct-plan"
                    value={planId}
                    onChange={(e) => applyPlanPreset(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {availablePlans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — ₹{p.priceInr.toLocaleString('en-IN')}/{p.billingCycle === 'ANNUAL' ? 'yr' : 'mo'}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1" htmlFor="direct-status">
                    Status
                  </label>
                  <select
                    id="direct-status"
                    value={workspaceStatus}
                    onChange={(e) => setWorkspaceStatus(e.target.value as 'ACTIVE' | 'TRIAL')}
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="ACTIVE">ACTIVE (Paid Plan)</option>
                    <option value="TRIAL">TRIAL</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDirectOpen(false)}
                  className="h-10 px-4 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="h-10 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-xs font-semibold cursor-pointer"
                >
                  {busy ? 'Activating...' : 'Activate Workspace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
