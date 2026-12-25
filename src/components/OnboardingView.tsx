import React, { useState } from 'react';
import { Building2, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { onboardGymOrganization } from '../services/onboardingService.ts';
import { BrandFooter } from './LegalModal.tsx';

export const ONBOARDING_DRAFT_KEY = 'gymos_onboarding_draft';

interface OnboardingDraft {
  gymName?: string;
  branchName?: string;
  branchCode?: string;
  city?: string;
  state?: string;
  phone?: string;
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

  const [gymName, setGymName] = useState(initialDraft.gymName || '');
  const [branchName, setBranchName] = useState(initialDraft.branchName || 'Main Branch');
  const [branchCode, setBranchCode] = useState(initialDraft.branchCode || 'MAIN-01');
  const [city, setCity] = useState(initialDraft.city || '');
  const [stateName, setStateName] = useState(initialDraft.state || '');
  const [phone, setPhone] = useState(initialDraft.phone || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onboardGymOrganization({
        gymName,
        branchName,
        branchCode,
        city,
        state: stateName,
        phone,
      });
      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem(ONBOARDING_DRAFT_KEY);
      }
      await refreshSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create gym workspace.');
    } finally {
      setSubmitting(false);
    }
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
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                {t.onboardingTitle}
              </h1>
              <p className="text-xs text-slate-500">
                {trustedUser?.email} · Trial Workspace Provisioning
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-600 mb-6">{t.onboardingSubtitle}</p>

          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5" htmlFor="gym-name">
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
                <label className="block text-xs font-medium text-slate-700 mb-1.5" htmlFor="branch-name">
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
                <label className="block text-xs font-medium text-slate-700 mb-1.5" htmlFor="branch-code">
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
                <label className="block text-xs font-medium text-slate-700 mb-1.5" htmlFor="gym-city">
                  {t.cityLabel}
                </label>
                <input
                  id="gym-city"
                  type="text"
                  required
                  maxLength={80}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Pune"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5" htmlFor="gym-state">
                  {t.stateLabel}
                </label>
                <input
                  id="gym-state"
                  type="text"
                  required
                  maxLength={80}
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="e.g., Maharashtra"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5" htmlFor="gym-phone">
                {t.phoneLabel}
              </label>
              <input
                id="gym-phone"
                type="tel"
                required
                minLength={6}
                maxLength={20}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                {submitting ? t.creatingWorkspace : t.createGymWorkspace}
              </button>
            </div>
          </form>
        </div>
      </main>
      <BrandFooter />
    </div>
  );
}
