import React, { useCallback, useEffect, useState } from 'react';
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
  Loader2,
  LogIn,
  LogOut,
  Menu,
  Receipt,
  RefreshCw,
  RotateCcw,
  Settings,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { DemoSandboxProvider, useDemoSandbox } from '../../context/DemoSandboxContext.tsx';
import { TRANSLATIONS } from '../../i18n/translations.ts';
import type { DemoBranchId } from '../../data/previewDemoData.ts';
import type { GymWorkspaceSnapshot } from '../../types/gymos.ts';
import {
  fetchGymWorkspaceSnapshot,
  type BulkImportCollection,
} from '../../services/gymAdminService.ts';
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
import { ExcelImportModal } from './live/ExcelImportModal.tsx';
import { LiveDashboard } from './live/LiveDashboard.tsx';
import { LiveMembersTab, LiveMembershipsTab } from './live/LiveMembersAndPlans.tsx';
import { LiveAttendanceTab, LiveLeadsTab } from './live/LiveLeadsAndAttendance.tsx';
import { LiveBillingTab, LiveExpensesTab } from './live/LiveBillingAndExpenses.tsx';
import { LiveClassesTab, LiveEquipmentTab, LiveStaffTab } from './live/LiveOperations.tsx';
import {
  LiveAutomationsTab,
  LiveBranchesTab,
  LiveReportsTab,
  LiveSettingsTab,
} from './live/LiveReportsBranchesSettings.tsx';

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
  const EMPTY_SNAPSHOT: GymWorkspaceSnapshot = {
    branches: [],
    members: [],
    plans: [],
    memberships: [],
    leads: [],
    attendance: [],
    invoices: [],
    payments: [],
    expenses: [],
    staff: [],
    classes: [],
    equipment: [],
    automations: [],
  };

  const [loadingReal, setLoadingReal] = useState(!isPreviewMode);
  const [refreshingReal, setRefreshingReal] = useState(false);
  const [realError, setRealError] = useState<string | null>(null);
  const [realWarnings, setRealWarnings] = useState<string[]>([]);
  const [realNotice, setRealNotice] = useState<string | null>(null);
  const [realSnapshot, setRealSnapshot] = useState<GymWorkspaceSnapshot>(EMPTY_SNAPSHOT);
  const [liveBranchFilter, setLiveBranchFilter] = useState<string>('ALL');
  const [importModalEntity, setImportModalEntity] = useState<BulkImportCollection | null>(null);

  const showNotice = useCallback((msg: string) => {
    setRealNotice(msg);
  }, []);

  useEffect(() => {
    if (!realNotice) return;
    const timer = window.setTimeout(() => setRealNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [realNotice]);

  const loadRealTenantWorkspace = useCallback(
    async (silent = false) => {
      if (isPreviewMode) return;
      if (silent) {
        setRefreshingReal(true);
      } else {
        setLoadingReal(true);
      }
      setRealError(null);
      try {
        const orgId = trustedUser?.organizationId;
        if (!orgId) {
          throw new Error('No authorized gym organization associated with this account.');
        }
        const { snapshot, warnings } = await fetchGymWorkspaceSnapshot({
          organizationId: orgId,
          orgRole: trustedUser?.orgRole,
          branchScope: trustedUser?.branchScope,
          authorizedBranchIds: trustedUser?.authorizedBranchIds ?? [],
        });
        setRealSnapshot(snapshot);
        setRealWarnings(warnings);
      } catch (err) {
        setRealError(err instanceof Error ? err.message : 'Unable to load gym workspace.');
      } finally {
        setLoadingReal(false);
        setRefreshingReal(false);
      }
    },
    [
      isPreviewMode,
      trustedUser?.organizationId,
      trustedUser?.orgRole,
      trustedUser?.branchScope,
      trustedUser?.authorizedBranchIds,
    ]
  );

  useEffect(() => {
    if (!isPreviewMode) {
      void loadRealTenantWorkspace(false);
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

            <div className="flex items-center gap-2 shrink-0">
              {realSnapshot.branches.length > 0 && (
                <select
                  aria-label="Filter by branch"
                  value={liveBranchFilter}
                  onChange={(e) => setLiveBranchFilter(e.target.value)}
                  className="hidden md:block h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700"
                >
                  <option value="ALL">All Branches ({realSnapshot.branches.length})</option>
                  {realSnapshot.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => setImportModalEntity('members')}
                className="h-9 px-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Import Excel / CSV</span>
                <span className="sm:hidden">Import</span>
              </button>

              <button
                type="button"
                onClick={() => void loadRealTenantWorkspace(true)}
                disabled={refreshingReal || loadingReal}
                title="Refresh live data"
                className="h-9 w-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer disabled:opacity-50"
                aria-label="Refresh workspace"
              >
                <RefreshCw className={`w-4 h-4 ${refreshingReal ? 'animate-spin' : ''}`} />
              </button>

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

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            <div className="space-y-5">
              {realNotice && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    {realNotice}
                  </span>
                  <button
                    type="button"
                    onClick={() => setRealNotice(null)}
                    className="p-1 text-emerald-700 hover:bg-emerald-100 rounded cursor-pointer"
                    aria-label="Dismiss notification"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {realError && (
                <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
                  {realError}
                </div>
              )}

              {realWarnings.length > 0 && !loadingReal && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  {realWarnings[0]}
                </div>
              )}

              {loadingReal ? (
                <div className="bg-white border border-slate-200 rounded-xl p-12 flex flex-col items-center justify-center gap-2 text-sm text-slate-500">
                  <Loader2 className="w-5 h-5 animate-spin text-blue-700" />
                  <span>Loading your live gym workspace...</span>
                </div>
              ) : trustedUser?.organizationId ? (
                (() => {
                  const orgId = trustedUser.organizationId;
                  const uid = trustedUser.uid;
                  const isOrgOwner = trustedUser.orgRole === 'GYM_ADMIN';
                  const refresh = () => loadRealTenantWorkspace(true);

                  switch (activeSection) {
                    case 'dashboard':
                      return (
                        <LiveDashboard
                          snapshot={realSnapshot}
                          branchFilter={liveBranchFilter}
                          onNavigate={(sec) => setActiveSection(sec as GymAdminSection)}
                          onOpenImport={(entity) => setImportModalEntity(entity)}
                        />
                      );
                    case 'members':
                      return (
                        <LiveMembersTab
                          organizationId={orgId}
                          uid={uid}
                          isOrgOwner={isOrgOwner}
                          snapshot={realSnapshot}
                          branchFilter={liveBranchFilter}
                          onRefresh={refresh}
                          onNotify={showNotice}
                          onOpenImport={(entity) => setImportModalEntity(entity)}
                        />
                      );
                    case 'memberships':
                      return (
                        <LiveMembershipsTab
                          organizationId={orgId}
                          isOrgOwner={isOrgOwner}
                          snapshot={realSnapshot}
                          branchFilter={liveBranchFilter}
                          onRefresh={refresh}
                          onNotify={showNotice}
                          onOpenImport={(entity) => setImportModalEntity(entity)}
                        />
                      );
                    case 'leads':
                      return (
                        <LiveLeadsTab
                          organizationId={orgId}
                          uid={uid}
                          isOrgOwner={isOrgOwner}
                          snapshot={realSnapshot}
                          branchFilter={liveBranchFilter}
                          onRefresh={refresh}
                          onNotify={showNotice}
                          onOpenImport={(entity) => setImportModalEntity(entity)}
                        />
                      );
                    case 'attendance':
                      return (
                        <LiveAttendanceTab
                          organizationId={orgId}
                          snapshot={realSnapshot}
                          branchFilter={liveBranchFilter}
                          onRefresh={refresh}
                          onNotify={showNotice}
                        />
                      );
                    case 'billing':
                      return (
                        <LiveBillingTab
                          organizationId={orgId}
                          snapshot={realSnapshot}
                          branchFilter={liveBranchFilter}
                          onRefresh={refresh}
                          onNotify={showNotice}
                        />
                      );
                    case 'expenses':
                      return (
                        <LiveExpensesTab
                          organizationId={orgId}
                          uid={uid}
                          isOrgOwner={isOrgOwner}
                          snapshot={realSnapshot}
                          branchFilter={liveBranchFilter}
                          onRefresh={refresh}
                          onNotify={showNotice}
                          onOpenImport={(entity) => setImportModalEntity(entity)}
                        />
                      );
                    case 'staff':
                      return (
                        <LiveStaffTab
                          organizationId={orgId}
                          isOrgOwner={isOrgOwner}
                          snapshot={realSnapshot}
                          branchFilter={liveBranchFilter}
                          onRefresh={refresh}
                          onNotify={showNotice}
                          onOpenImport={(entity) => setImportModalEntity(entity)}
                        />
                      );
                    case 'classes':
                      return (
                        <LiveClassesTab
                          organizationId={orgId}
                          isOrgOwner={isOrgOwner}
                          snapshot={realSnapshot}
                          branchFilter={liveBranchFilter}
                          onRefresh={refresh}
                          onNotify={showNotice}
                        />
                      );
                    case 'equipment':
                      return (
                        <LiveEquipmentTab
                          organizationId={orgId}
                          isOrgOwner={isOrgOwner}
                          snapshot={realSnapshot}
                          branchFilter={liveBranchFilter}
                          onRefresh={refresh}
                          onNotify={showNotice}
                          onOpenImport={(entity) => setImportModalEntity(entity)}
                        />
                      );
                    case 'reports':
                      return (
                        <LiveReportsTab
                          snapshot={realSnapshot}
                          branchFilter={liveBranchFilter}
                        />
                      );
                    case 'branches':
                      return (
                        <LiveBranchesTab
                          organizationId={orgId}
                          isOrgOwner={isOrgOwner}
                          snapshot={realSnapshot}
                          onRefresh={refresh}
                          onNotify={showNotice}
                        />
                      );
                    case 'automations':
                      return (
                        <LiveAutomationsTab
                          organizationId={orgId}
                          isOrgOwner={isOrgOwner}
                          snapshot={realSnapshot}
                          onRefresh={refresh}
                          onNotify={showNotice}
                        />
                      );
                    case 'settings':
                      return (
                        <LiveSettingsTab
                          organizationId={orgId}
                          isOrgOwner={isOrgOwner}
                          snapshot={realSnapshot}
                          onRefresh={refresh}
                          onNotify={showNotice}
                        />
                      );
                  }
                })()
              ) : null}
            </div>
          </main>

          <BrandFooter />
        </div>
      </div>

      {importModalEntity && trustedUser?.organizationId && (
        <ExcelImportModal
          organizationId={trustedUser.organizationId}
          createdByUid={trustedUser.uid}
          branches={realSnapshot.branches}
          existingMembers={realSnapshot.members}
          existingLeads={realSnapshot.leads}
          initialEntity={importModalEntity}
          onClose={() => setImportModalEntity(null)}
          onImported={async (summary) => {
            showNotice(summary);
            await loadRealTenantWorkspace(true);
          }}
        />
      )}
    </div>
  );
}
