import React, { useCallback, useEffect, useState } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import {
  ArrowLeft,
  BarChart3,
  Bot,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Dumbbell,
  FileSpreadsheet,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  Menu,
  Receipt,
  RotateCcw,
  Settings,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { DemoSandboxProvider, useDemoSandbox } from '../../context/DemoSandboxContext.tsx';
import { TRANSLATIONS } from '../../i18n/translations.ts';
import { db } from '../../lib/firebase.ts';
import { handleFirestoreError, OperationType } from '../../lib/firestoreErrors.ts';
import type { DemoBranchId } from '../../data/previewDemoData.ts';
import type { BranchRecord } from '../../types/gymos.ts';
import { BrandFooter } from '../LegalModal.tsx';
import { PreviewDashboard } from './preview/PreviewDashboard.tsx';
import { PreviewMembers } from './preview/PreviewMembers.tsx';
import { PreviewMemberships } from './preview/PreviewMemberships.tsx';
import { PreviewLeads } from './preview/PreviewLeads.tsx';
import { PreviewAttendance } from './preview/PreviewAttendance.tsx';
import { PreviewBilling, PreviewExpenses } from './preview/PreviewBillingExpenses.tsx';
import { PreviewClasses, PreviewEquipment, PreviewStaff } from './preview/PreviewOperations.tsx';
import {
  PreviewAutomations,
  PreviewBranches,
  PreviewReports,
  PreviewSettings,
} from './preview/PreviewReportsBranchesAutoSettings.tsx';

export type GymAdminSection =
  | 'dashboard'
  | 'members'
  | 'memberships'
  | 'leads'
  | 'attendance'
  | 'billing'
  | 'expenses'
  | 'staff'
  | 'classes'
  | 'equipment'
  | 'reports'
  | 'branches'
  | 'automations'
  | 'settings';

interface GymAdminPortalProps {
  isPreviewMode: boolean;
  onExitPreview?: () => void;
  onOpenLogin?: () => void;
}

function DemoSandboxWorkspace({
  onExitPreview,
  onOpenLogin,
}: {
  onExitPreview?: () => void;
  onOpenLogin?: () => void;
}) {
  const { trustedUser, locale, setLocale } = useAuth();
  const { state, notice, clearNotice, resetDemoData } = useDemoSandbox();
  const t = TRANSLATIONS[locale];

  const [activeSection, setActiveSection] = useState<GymAdminSection>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [demoBranchFilter, setDemoBranchFilter] = useState<DemoBranchId>('ALL');
  const [showResetModal, setShowResetModal] = useState(false);

  // If the currently filtered branch was deleted in Demo Sandbox, reset filter to ALL
  useEffect(() => {
    if (
      demoBranchFilter !== 'ALL' &&
      !state.branches.some((b) => b.id === demoBranchFilter)
    ) {
      setDemoBranchFilter('ALL');
    }
  }, [demoBranchFilter, state.branches]);

  const navItems: Array<{
    id: GymAdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', label: t.gymNav.dashboard, icon: LayoutDashboard },
    { id: 'members', label: t.gymNav.members, icon: Users },
    { id: 'memberships', label: t.gymNav.memberships, icon: CreditCard },
    { id: 'leads', label: t.gymNav.leads, icon: UserPlus },
    { id: 'attendance', label: t.gymNav.attendance, icon: UserCheck },
    { id: 'billing', label: t.gymNav.billing, icon: Receipt },
    { id: 'expenses', label: t.gymNav.expenses, icon: FileSpreadsheet },
    { id: 'staff', label: t.gymNav.staff, icon: ClipboardCheck },
    { id: 'classes', label: t.gymNav.classes, icon: Calendar },
    { id: 'equipment', label: t.gymNav.equipment, icon: Dumbbell },
    { id: 'reports', label: t.gymNav.reports, icon: BarChart3 },
    { id: 'branches', label: t.gymNav.branches, icon: Building2 },
    { id: 'automations', label: t.gymNav.automations, icon: Bot },
    { id: 'settings', label: t.gymNav.settings, icon: Settings },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeSection)?.label || '';
  const workspaceName = state.settings.gymName || 'Apex Iron Athletics';

  const renderPreviewSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <PreviewDashboard
            branchFilter={demoBranchFilter}
            onNavigateSection={(sec) => setActiveSection(sec as GymAdminSection)}
          />
        );
      case 'members':
        return <PreviewMembers branchFilter={demoBranchFilter} />;
      case 'memberships':
        return <PreviewMemberships branchFilter={demoBranchFilter} />;
      case 'leads':
        return <PreviewLeads branchFilter={demoBranchFilter} />;
      case 'attendance':
        return <PreviewAttendance branchFilter={demoBranchFilter} />;
      case 'billing':
        return <PreviewBilling branchFilter={demoBranchFilter} />;
      case 'expenses':
        return <PreviewExpenses branchFilter={demoBranchFilter} />;
      case 'staff':
        return <PreviewStaff branchFilter={demoBranchFilter} />;
      case 'classes':
        return <PreviewClasses branchFilter={demoBranchFilter} />;
      case 'equipment':
        return <PreviewEquipment branchFilter={demoBranchFilter} />;
      case 'reports':
        return (
          <PreviewReports
            branchFilter={demoBranchFilter}
            onBranchChange={setDemoBranchFilter}
          />
        );
      case 'branches':
        return (
          <PreviewBranches
            activeBranch={demoBranchFilter}
            onSelectBranch={setDemoBranchFilter}
          />
        );
      case 'automations':
        return <PreviewAutomations />;
      case 'settings':
        return <PreviewSettings onRequestReset={() => setShowResetModal(true)} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Unmistakable DEMO SANDBOX Banner */}
      <div
        role="status"
        className="bg-slate-900 text-slate-100 border-b border-slate-800 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 text-xs sm:text-sm min-w-0">
          <span className="font-mono font-semibold tracking-wide text-amber-400 whitespace-nowrap">
            {t.previewBannerTitle}
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-slate-200 truncate">
            {workspaceName} · Interactive Demo CRUD Enabled Locally · Real DB, Payments, WhatsApp & Biometrics Untouched
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="h-9 px-3 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Data</span>
          </button>

          {onExitPreview && (
            <button
              type="button"
              onClick={onExitPreview}
              className="h-9 px-3.5 rounded-lg bg-white text-slate-900 hover:bg-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.returnToSuperAdmin}</span>
            </button>
          )}
          {!trustedUser && onOpenLogin && (
            <button
              type="button"
              onClick={onOpenLogin}
              className="h-9 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In (Admin / Owner)</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 flex min-w-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200">
          <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200">
            <img
              src="/assets/aistudio/logo_635a9338.png"
              alt="Akaal Innovations"
              className="h-7 w-auto object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-slate-900 truncate">
                {workspaceName}
              </div>
              <div className="text-[11px] text-amber-700 font-medium truncate">
                DEMO SANDBOX Mode
              </div>
            </div>
          </div>

          <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto" aria-label="Gym Admin Navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full min-h-[40px] px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-3 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-200 space-y-2">
            <div className="text-xs font-medium text-slate-700 truncate">
              {trustedUser ? trustedUser.email : 'Demo Sandbox Admin'}
            </div>
            <div className="text-[11px] text-slate-500">
              {state.isModified ? 'Local sandbox edits active' : 'Default Apex Iron seed'}
            </div>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-950/50"
              onClick={() => setMobileNavOpen(false)}
            />
            <aside className="relative w-64 max-w-full bg-white flex flex-col z-50 border-r border-slate-200">
              <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
                <span className="font-display text-sm font-bold text-slate-900 truncate">
                  {workspaceName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-2 text-slate-500"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveSection(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-3 cursor-pointer ${
                        active ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Viewport */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="text-slate-500 hidden sm:inline truncate">{workspaceName}</span>
                <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
                <h1 className="font-display font-semibold text-slate-900 truncate">
                  {activeNavLabel}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <select
                aria-label="Switch demo branch"
                value={demoBranchFilter}
                onChange={(e) => setDemoBranchFilter(e.target.value as DemoBranchId)}
                className="h-9 px-2.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-700"
              >
                <option value="ALL">All Branches ({state.branches.length})</option>
                {state.branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.shortName}</option>
                ))}
              </select>

              <div className="hidden sm:flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setLocale('en')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    locale === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLocale('hi')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    locale === 'hi' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  हिं
                </button>
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-4">
            {notice && (
              <div
                role="status"
                className="px-4 py-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>{notice}</span>
                </div>
                <button
                  type="button"
                  onClick={clearNotice}
                  className="text-blue-700 hover:text-blue-900 p-1 cursor-pointer"
                  aria-label="Dismiss notice"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {renderPreviewSection()}
          </main>

          <BrandFooter />
        </div>
      </div>

      {/* Reset Demo Data Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Reset Demo Sandbox Data?
              </h3>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="p-1.5 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              This will clear all local Demo Sandbox changes (added members, plans, invoices, expenses, leads, classes, branches, and settings) and restore the initial <strong>Apex Iron Athletics</strong> seed dataset. Real production data is never affected.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setDemoBranchFilter('ALL');
                  setShowResetModal(false);
                }}
                className="h-9 px-4 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Reset Demo Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function GymAdminPortal({
  isPreviewMode,
  onExitPreview,
  onOpenLogin,
}: GymAdminPortalProps) {
  const { trustedUser, logout, locale, setLocale } = useAuth();
  const t = TRANSLATIONS[locale];

  const [activeSection, setActiveSection] = useState<GymAdminSection>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Real authenticated tenant state (only used when isPreviewMode === false)
  const [loadingReal, setLoadingReal] = useState(!isPreviewMode);
  const [realError, setRealError] = useState<string | null>(null);
  const [realBranches, setRealBranches] = useState<BranchRecord[]>([]);

  const loadRealTenantWorkspace = useCallback(async () => {
    if (isPreviewMode) return;
    setLoadingReal(true);
    setRealError(null);
    try {
      const orgId = trustedUser?.organizationId;
      if (!orgId) {
        throw new Error('No authorized gym organization associated with this account.');
      }
      const path = `organizations/${orgId}/branches`;
      try {
        const isRestrictedManager =
          trustedUser?.orgRole !== 'GYM_ADMIN' && trustedUser?.branchScope === 'RESTRICTED';

        if (isRestrictedManager) {
          const allowedIds = (trustedUser?.authorizedBranchIds ?? []).slice(0, 30);
          if (allowedIds.length === 0) {
            setRealBranches([]);
            return;
          }
          const restrictedQ = query(
            collection(db, 'organizations', orgId, 'branches'),
            where('organizationId', '==', orgId),
            where('id', 'in', allowedIds),
            limit(30)
          );
          const snap = await getDocs(restrictedQ);
          setRealBranches(snap.docs.map((d) => d.data() as BranchRecord));
          return;
        }

        const q = query(
          collection(db, 'organizations', orgId, 'branches'),
          where('organizationId', '==', orgId),
          limit(50)
        );
        const snap = await getDocs(q);
        setRealBranches(snap.docs.map((d) => d.data() as BranchRecord));
      } catch (fsErr) {
        handleFirestoreError(fsErr, OperationType.LIST, path);
      }
    } catch (err) {
      setRealError(err instanceof Error ? err.message : 'Unable to load gym workspace.');
    } finally {
      setLoadingReal(false);
    }
  }, [isPreviewMode, trustedUser?.organizationId, trustedUser?.orgRole, trustedUser?.branchScope, trustedUser?.authorizedBranchIds]);

  useEffect(() => {
    if (!isPreviewMode) {
      void loadRealTenantWorkspace();
    }
  }, [isPreviewMode, loadRealTenantWorkspace]);

  if (isPreviewMode) {
    return (
      <DemoSandboxProvider>
        <DemoSandboxWorkspace
          onExitPreview={onExitPreview}
          onOpenLogin={onOpenLogin}
        />
      </DemoSandboxProvider>
    );
  }

  const navItems: Array<{
    id: GymAdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', label: t.gymNav.dashboard, icon: LayoutDashboard },
    { id: 'members', label: t.gymNav.members, icon: Users },
    { id: 'memberships', label: t.gymNav.memberships, icon: CreditCard },
    { id: 'leads', label: t.gymNav.leads, icon: UserPlus },
    { id: 'attendance', label: t.gymNav.attendance, icon: UserCheck },
    { id: 'billing', label: t.gymNav.billing, icon: Receipt },
    { id: 'expenses', label: t.gymNav.expenses, icon: FileSpreadsheet },
    { id: 'staff', label: t.gymNav.staff, icon: ClipboardCheck },
    { id: 'classes', label: t.gymNav.classes, icon: Calendar },
    { id: 'equipment', label: t.gymNav.equipment, icon: Dumbbell },
    { id: 'reports', label: t.gymNav.reports, icon: BarChart3 },
    { id: 'branches', label: t.gymNav.branches, icon: Building2 },
    { id: 'automations', label: t.gymNav.automations, icon: Bot },
    { id: 'settings', label: t.gymNav.settings, icon: Settings },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeSection)?.label || '';
  const workspaceName = trustedUser?.organizationName || 'Gym Workspace';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <div className="flex-1 flex min-w-0">
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200">
          <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200">
            <img
              src="/assets/aistudio/logo_635a9338.png"
              alt="Akaal Innovations"
              className="h-7 w-auto object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-slate-900 truncate">
                {workspaceName}
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                GymOS by Akaal Innovations
              </div>
            </div>
          </div>

          <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto" aria-label="Gym Admin Navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full min-h-[40px] px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-3 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-200 space-y-3">
            <div className="text-xs text-slate-500 truncate">{trustedUser?.email}</div>
            {trustedUser && (
              <button
                type="button"
                onClick={() => void logout()}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.signOut}</span>
              </button>
            )}
          </div>
        </aside>

        {mobileNavOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-950/50"
              onClick={() => setMobileNavOpen(false)}
            />
            <aside className="relative w-64 max-w-full bg-white flex flex-col z-50 border-r border-slate-200">
              <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
                <span className="font-display text-sm font-bold text-slate-900 truncate">
                  {workspaceName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-2 text-slate-500"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveSection(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-3 cursor-pointer ${
                        active ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="text-slate-500 hidden sm:inline truncate">{workspaceName}</span>
                <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
                <h1 className="font-display font-semibold text-slate-900 truncate">
                  {activeNavLabel}
                </h1>
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  locale === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale('hi')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  locale === 'hi' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                हिं
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            <div className="space-y-6">
              {realError && (
                <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
                  {realError}
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                  <div>
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      {activeNavLabel} — Authenticated Tenant Workspace
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Organization ID: <span className="font-mono">{trustedUser?.organizationId}</span> · Role:{' '}
                      <span className="font-mono">{trustedUser?.orgRole}</span> · Branch Scope:{' '}
                      <span className="font-mono">{trustedUser?.branchScope}</span>
                    </p>
                  </div>
                </div>

                {loadingReal ? (
                  <div className="p-4 text-xs text-slate-500">Loading organization branches...</div>
                ) : realBranches.length === 0 ? (
                  <div className="p-5 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-600">
                    Your tenant workspace is active and isolated under Phase 0 security rules. Phase 1 operational CRUD workflows unlock upon Phase 0 approval.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                          <th className="py-3 px-4">Branch Name</th>
                          <th className="py-3 px-4">Code</th>
                          <th className="py-3 px-4">City</th>
                          <th className="py-3 px-4">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {realBranches.map((b) => (
                          <tr key={b.id}>
                            <td className="py-3 px-4 font-medium text-slate-900">{b.name}</td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-600">{b.code}</td>
                            <td className="py-3 px-4 text-slate-600">{b.city}</td>
                            <td className="py-3 px-4 font-mono text-xs text-emerald-700">{b.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Live tenant mutations unlock in Phase 1 after Phase 0 sign-off.</span>
                </div>
              </div>
            </div>
          </main>

          <BrandFooter />
        </div>
      </div>
    </div>
  );
}
