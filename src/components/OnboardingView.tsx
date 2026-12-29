import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { formatFriendlyFirestoreError } from '../lib/firestoreErrors.ts';
import {
  DEFAULT_ACTIVATION_PLAN_OPTIONS,
  fetchActiveSubscriptionPlans,
  fetchMyActivationRequest,
  submitActivationRequest,
  type ActivationPlanOption,
} from '../services/onboardingService.ts';
import type { ActivationRequestRecord } from '../types/gymos.ts';
import {
  isValidTenDigitPhone,
  PHONE_VALIDATION_MESSAGE,
  sanitizePhoneInput,
} from '../utils/phone.ts';
import { BrandFooter } from './LegalModal.tsx';

export const ONBOARDING_DRAFT_KEY = 'gymos_onboarding_draft';

interface OnboardingDraft {
  gymName?: string;
  branchName?: string;
  branchCode?: string;
  city?: string;
  state?: string;
  phone?: string;
  requestedPlanId?: string;
  requestedPlanName?: string;
}

function readOnboardingDraft(): OnboardingDraft {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(ONBOARDING_DRAFT_KEY);
    return raw ? (JSON.parse(raw) as OnboardingDraft) : {};
  } catch {
    return {};
  }
}

export function OnboardingView() {
  const { trustedUser, logout, refreshSession, locale } = useAuth();
  const t = TRANSLATIONS[locale];
  const initialDraft = readOnboardingDraft();

  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [existingRequest, setExistingRequest] = useState<ActivationRequestRecord | null>(null);
  const [editingRejected, setEditingRejected] = useState(false);
  const [planOptions, setPlanOptions] = useState<ActivationPlanOption[]>(
    DEFAULT_ACTIVATION_PLAN_OPTIONS
  );

  const [gymName, setGymName] = useState(initialDraft.gymName || '');
  const [branchName, setBranchName] = useState(initialDraft.branchName || 'Main Branch');
  const [branchCode, setBranchCode] = useState(initialDraft.branchCode || 'MAIN-01');
  const [city, setCity] = useState(initialDraft.city || '');
  const [stateName, setStateName] = useState(initialDraft.state || '');
  const [phone, setPhone] = useState(sanitizePhoneInput(initialDraft.phone || ''));
  const [requestedPlanId, setRequestedPlanId] = useState(
    initialDraft.requestedPlanId || DEFAULT_ACTIVATION_PLAN_OPTIONS[0].id
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadState = useCallback(async () => {
    if (!trustedUser?.uid) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [req, plans] = await Promise.all([
        fetchMyActivationRequest(trustedUser.uid),
        fetchActiveSubscriptionPlans(),
      ]);
      setPlanOptions(plans);
      setExistingRequest(req);
      if (req) {
        setGymName(req.gymName);
        setBranchName(req.branchName);
        setBranchCode(req.branchCode);
        setCity(req.city);
        setStateName(req.state);
        setPhone(sanitizePhoneInput(req.phone));
        setRequestedPlanId(req.requestedPlanId);
      } else if (
        initialDraft.requestedPlanId &&
        plans.some((p) => p.id === initialDraft.requestedPlanId)
      ) {
        setRequestedPlanId(initialDraft.requestedPlanId);
      } else if (plans.length > 0 && !plans.some((p) => p.id === requestedPlanId)) {
        setRequestedPlanId(plans[0].id);
      }
    } catch (err) {
      setError(formatFriendlyFirestoreError(err, 'Unable to check activation status.'));
    } finally {
      setLoading(false);
    }
  }, [trustedUser?.uid]);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  const handleCheckStatus = async () => {
    if (!trustedUser?.uid) return;
    setChecking(true);
    setError(null);
    try {
      await refreshSession();
      const latest = await fetchMyActivationRequest(trustedUser.uid);
      setExistingRequest(latest);
    } catch (err) {
      setError(formatFriendlyFirestoreError(err, 'Unable to refresh activation status.'));
    } finally {
      setChecking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidTenDigitPhone(phone)) {
      setError(PHONE_VALIDATION_MESSAGE);
      return;
    }
    const chosenPlan =
      planOptions.find((p) => p.id === requestedPlanId) ||
      (initialDraft.requestedPlanName
        ? { id: requestedPlanId, name: initialDraft.requestedPlanName }
        : planOptions[0]);

    setSubmitting(true);
    setError(null);
    try {
      const saved = await submitActivationRequest(
        {
          gymName,
          branchName,
          branchCode,
          city,
          state: stateName,
          phone,
          requestedPlanId: chosenPlan.id,
          requestedPlanName: chosenPlan.name,
        },
        existingRequest?.status === 'REJECTED'
      );
      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem(ONBOARDING_DRAFT_KEY);
      }
      setExistingRequest(saved);
      setEditingRejected(false);
    } catch (err) {
      setError(formatFriendlyFirestoreError(err, 'Unable to submit activation request.'));
    } finally {
      setSubmitting(false);
    }
  };

  const formatPlanLabel = (plan: ActivationPlanOption) => {
    if (plan.priceInr <= 0) return `${plan.name} — Free`;
    const cycle = plan.billingCycle === 'ANNUAL' ? '/yr' : '/mo';
    return `${plan.name} — ₹${plan.priceInr.toLocaleString('en-IN')}${cycle}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src="/assets/aistudio/logo_635a9338.png"
            alt="Akaal Innovations"
            className="h-7 w-auto object-contain"
          />
          <div>
            <span className="font-display text-base font-bold text-slate-900">GymOS</span>
            <span className="text-[11px] text-slate-500 ml-1.5 hidden sm:inline">
              by Akaal Innovations
            </span>
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm text-slate-600">
          <span className="hidden sm:inline">{trustedUser?.email}</span>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t.signOut}
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-xl w-full bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          {loading ? (
            <div className="py-10 text-center space-y-2">
              <RefreshCw className="w-5 h-5 text-blue-600 animate-spin mx-auto" />
              <p className="text-sm text-slate-600">Checking account activation status...</p>
            </div>
          ) : existingRequest && existingRequest.status === 'PENDING' ? (
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="font-display text-xl font-bold text-slate-900">
                    Waiting for Plan Activation
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {trustedUser?.email} · Pending Approval
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                Your gym activation request has been sent to the GymOS owner. Once your selected
                plan is activated, click <strong>Check Status</strong> to enter your workspace.
              </p>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-slate-500">Gym Name</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{existingRequest.gymName}</div>
                </div>
                <div>
                  <div className="text-slate-500">Requested Plan</div>
                  <div className="font-semibold text-blue-700 mt-0.5">
                    {existingRequest.requestedPlanName}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Primary Branch</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {existingRequest.branchName} ({existingRequest.branchCode})
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Location & Phone</div>
                  <div className="font-medium text-slate-900 mt-0.5 tabular-nums">
                    {existingRequest.city}, {existingRequest.state} · {existingRequest.phone}
                  </div>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 break-words"
                >
                  {error}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => void handleCheckStatus()}
                  disabled={checking}
                  className="flex-1 h-10 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
                  <span>{checking ? 'Checking...' : 'Check Status'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t.signOut}</span>
                </button>
              </div>
            </div>
          ) : existingRequest && existingRequest.status === 'APPROVED' ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="font-display text-xl font-bold text-slate-900">
                    Your Plan is Active
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">{trustedUser?.email}</p>
                </div>
              </div>
              <p className="text-sm text-slate-600">
                Your workspace for <strong>{existingRequest.gymName}</strong> has been approved and
                activated. Refresh your session to open your Gym Admin dashboard.
              </p>
              <button
                type="button"
                onClick={() => void handleCheckStatus()}
                disabled={checking}
                className="w-full h-10 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
                <span>{checking ? 'Opening...' : 'Open My Gym Dashboard'}</span>
              </button>
            </div>
          ) : existingRequest && existingRequest.status === 'REJECTED' && !editingRejected ? (
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-50 text-red-700 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="font-display text-xl font-bold text-slate-900">
                    Activation Request Not Approved
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">{trustedUser?.email}</p>
                </div>
              </div>

              {existingRequest.rejectionReason && (
                <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                  <div className="text-xs font-semibold mb-1">Reason from admin</div>
                  <div>{existingRequest.rejectionReason}</div>
                </div>
              )}

              <p className="text-sm text-slate-600">
                You can update your gym details or selected plan and resubmit your request.
              </p>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => setEditingRejected(true)}
                  className="flex-1 h-10 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium cursor-pointer"
                >
                  Edit & Resubmit Request
                </button>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium cursor-pointer"
                >
                  {t.signOut}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="font-display text-xl font-bold text-slate-900">
                    Request Gym Activation
                  </h1>
                  <p className="text-xs text-slate-500">
                    {trustedUser?.email} · Activated after owner approval
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-600 mb-6">
                Submit your gym details and the plan you chose. Once the GymOS owner verifies and
                activates your plan, your dashboard will unlock automatically.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 break-words"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                    htmlFor="gym-name"
                  >
                    {t.gymNameLabel}
                  </label>
                  <input
                    id="gym-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={gymName}
                    onChange={(e) => setGymName(e.target.value)}
                    placeholder="e.g., IronCore Fitness Studio"
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                      htmlFor="branch-name"
                    >
                      {t.branchNameLabel}
                    </label>
                    <input
                      id="branch-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      value={branchName}
                      onChange={(e) => setBranchName(e.target.value)}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                      htmlFor="branch-code"
                    >
                      {t.branchCodeLabel}
                    </label>
                    <input
                      id="branch-code"
                      type="text"
                      required
                      minLength={2}
                      maxLength={24}
                      value={branchCode}
                      onChange={(e) => setBranchCode(e.target.value.toUpperCase())}
                      className="w-full h-10 px-3 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                      htmlFor="gym-city"
                    >
                      {t.cityLabel}
                    </label>
                    <input
                      id="gym-city"
                      type="text"
                      required
                      maxLength={80}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g., Amritsar"
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                      htmlFor="gym-state"
                    >
                      {t.stateLabel}
                    </label>
                    <input
                      id="gym-state"
                      type="text"
                      required
                      maxLength={80}
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="e.g., Punjab"
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        className="block text-xs font-medium text-slate-700"
                        htmlFor="gym-phone"
                      >
                        {t.phoneLabel}
                      </label>
                      <span
                        className={`text-[11px] tabular-nums ${
                          phone.length === 10 ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        {phone.length}/10
                      </span>
                    </div>
                    <input
                      id="gym-phone"
                      type="tel"
                      inputMode="numeric"
                      required
                      minLength={10}
                      maxLength={10}
                      pattern="[0-9]{10}"
                      value={phone}
                      onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                      placeholder="9876543210"
                      className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                      htmlFor="requested-plan"
                    >
                      Selected Plan
                    </label>
                    <select
                      id="requested-plan"
                      value={requestedPlanId}
                      onChange={(e) => setRequestedPlanId(e.target.value)}
                      className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {planOptions.map((plan) => (
                        <option key={plan.id} value={plan.id}>
                          {formatPlanLabel(plan)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-2 flex gap-3">
                  {editingRejected && (
                    <button
                      type="button"
                      onClick={() => setEditingRejected(false)}
                      className="h-11 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 h-11 px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-sm font-medium transition-colors cursor-pointer"
                  >
                    {submitting
                      ? 'Submitting request...'
                      : existingRequest?.status === 'REJECTED'
                        ? 'Resubmit Activation Request'
                        : 'Submit Activation Request'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </main>
      <BrandFooter />
    </div>
  );
}
