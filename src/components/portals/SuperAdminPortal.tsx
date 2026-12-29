import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  CheckCircle2,
  CreditCard,
  Eye,
  FileText,
  Flag,
  Gauge,
  Hourglass,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Plug,
  Receipt,
  RefreshCw,
  Settings,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { TRANSLATIONS } from '../../i18n/translations.ts';
import { formatFriendlyFirestoreError } from '../../lib/firestoreErrors.ts';
import { BrandFooter } from '../LegalModal.tsx';
import {
  fetchSuperAdminSnapshot,
  type SuperAdminPlatformSnapshot,
} from '../../services/superAdminService.ts';
import {
  OnboardingTab,
  OrganizationsTab,
  PlansTab,
  SubscriptionsTab,
  TrialsTab,
} from './superadmin/SuperAdminOrgBillingTabs.tsx';
import {
  BillingTab,
  PaymentsTab,
  UsageLimitsTab,
} from './superadmin/SuperAdminFinanceOpsTabs.tsx';
import {
  AuditLogsTab,
  FeatureFlagsTab,
  IntegrationsTab,
  SettingsTab,
  SupportTicketsTab,
} from './superadmin/SuperAdminSystemTabs.tsx';
import { ActivationRequestsTab } from './superadmin/SuperAdminRequestsTab.tsx';

type SuperAdminSection =
  | 'overview'
  | 'requests'
  | 'organizations'
  | 'onboarding'
  | 'plans'
  | 'subscriptions'
  | 'trials'
  | 'billing'
  | 'payments'
  | 'featureFlags'
  | 'usageLimits'
  | 'support'
  | 'integrations'
  | 'settings'
  | 'auditLogs';

interface SuperAdminPortalProps {
  onSwitchToPreview: () => void;
  onViewPortal?: () => void;
}

const EMPTY_SNAPSHOT: SuperAdminPlatformSnapshot = {
  activationRequests: [],
  organizations: [],
  plans: [],
  subscriptions: [],
  invoices: [],
  payments: [],
  featureFlags: [],
  supportTickets: [],
  settings: null,
  auditLogs: [],
  platformAdmins: [],
};

export function SuperAdminPortal({ onSwitchToPreview, onViewPortal }: SuperAdminPortalProps) {
  const { trustedUser, logout, locale, setLocale } = useAuth();
  const t = TRANSLATIONS[locale];

  const [activeSection, setActiveSection] = useState<SuperAdminSection>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<SuperAdminPlatformSnapshot>(EMPTY_SNAPSHOT);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSuperAdminSnapshot();
      setSnapshot(data);
    } catch (err) {
      setError(formatFriendlyFirestoreError(err, 'Unable to fetch platform data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  const notify = useCallback((message: string) => {
    setError(null);
    setNotice(message);
  }, []);

  const reportError = useCallback((message: string) => {
    setNotice(null);
    setError(formatFriendlyFirestoreError(message, 'Action could not be completed.'));
  }, []);

  const metrics = useMemo(() => {
    const orgs = snapshot.organizations;
    const activeGyms = orgs.filter((o) => o.status === 'ACTIVE').length;
    const trialAccounts = orgs.filter((o) => o.status === 'TRIAL').length;
    const suspendedGyms = orgs.filter((o) => o.status === 'SUSPENDED').length;

    const activeSubs = snapshot.subscriptions.filter((s) => s.status === 'ACTIVE');
    const mrrInr = activeSubs.reduce((sum, s) => sum + s.mrrInr, 0);
    const arrInr = activeSubs.reduce((sum, s) => sum + s.arrInr, 0);
    const collectedInr = snapshot.payments
      .filter((p) => p.status === 'CAPTURED')
      .reduce((sum, p) => sum + p.amountInr, 0);
    const openTickets = snapshot.supportTickets.filter(
      (tk) => tk.status === 'OPEN' || tk.status === 'IN_PROGRESS'
    ).length;
    const pendingRequests = snapshot.activationRequests.filter(
      (r) => r.status === 'PENDING'
    ).length;

    return {
      pendingRequests,
      totalRegisteredGyms: orgs.length,
      activeGyms,
      trialAccounts,
      suspendedGyms,
      mrrInr,
      arrInr,
      collectedInr,
      activePlans: snapshot.plans.filter((p) => p.status === 'ACTIVE').length,
      totalPlans: snapshot.plans.length,
      openTickets,
      enabledFlags: snapshot.featureFlags.filter((f) => f.enabled).length,
      totalFlags: snapshot.featureFlags.length,
    };
  }, [snapshot]);

  const navItems: Array<{
    id: SuperAdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Platform Dashboard', icon: LayoutDashboard },
    {
      id: 'requests',
      label: 'Activation Requests',
      icon: CheckCircle2,
      badge: metrics.pendingRequests > 0 ? metrics.pendingRequests : undefined,
    },
    { id: 'organizations', label: 'Organization Management', icon: Building2 },
    { id: 'onboarding', label: 'Gym Onboarding', icon: UserPlus },
    { id: 'plans', label: 'Subscription Plans', icon: Layers },
    { id: 'subscriptions', label: 'Subscription Management', icon: ShieldCheck },
    { id: 'trials', label: 'Trials Management', icon: Hourglass },
    { id: 'billing', label: 'Platform Billing', icon: Receipt },
    { id: 'payments', label: 'Platform Payments', icon: CreditCard },
    { id: 'featureFlags', label: 'Feature Flags', icon: Flag },
    { id: 'usageLimits', label: 'Usage & Limits', icon: Gauge },
    { id: 'support', label: 'Support Tickets', icon: LifeBuoy },
    { id: 'integrations', label: 'Integrations Monitoring', icon: Plug },
    { id: 'settings', label: 'Platform Settings', icon: Settings },
    { id: 'auditLogs', label: 'Audit Logs', icon: FileText },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeSection)?.label || '';
  const defaultTrialDays = snapshot.settings?.defaultTrialDays ?? 14;
  const gstPercentage = snapshot.settings?.gstPercentage ?? 18;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-slate-900 text-slate-200 border-r border-slate-800">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-800">
          <div className="bg-white rounded-md p-1 shrink-0">
            <img
              src="/assets/aistudio/logo_635a9338.png"
              alt="Akaal Innovations"
              className="h-6 w-auto object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-bold text-white truncate">GymOS</div>
            <div className="text-[11px] text-slate-400 truncate">Akaal Innovations Owner</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto" aria-label="Super Admin Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setNotice(null);
                }}
                className={`w-full min-h-[38px] px-3 py-2 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-3 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate flex-1 text-left">{item.label}</span>
                {item.badge !== undefined && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-bold tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="text-xs text-slate-400 truncate">{trustedUser?.email}</div>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 max-w-full bg-slate-900 text-slate-200 flex flex-col z-50">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
              <span className="font-display text-sm font-bold text-white">GymOS Platform</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-2 text-slate-400 hover:text-white"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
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
                      setNotice(null);
                    }}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-3 cursor-pointer ${
                      active ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.badge !== undefined && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-bold tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline">Akaal Innovations</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {activeNavLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void loadSnapshot()}
              disabled={loading}
              title="Refresh platform data"
              className="h-10 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Sync</span>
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

            {onViewPortal && (
              <button
                type="button"
                onClick={onViewPortal}
                className="h-10 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Portal Screen</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSwitchToPreview}
              className="h-10 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Eye className="w-4 h-4 shrink-0" />
              <span>{t.switchToGymAdminView}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {error && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center justify-between gap-4"
            >
              <span className="break-words">{error}</span>
              <button
                type="button"
                onClick={() => void loadSnapshot()}
                className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-medium text-red-800 hover:bg-red-100 shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-800 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{notice}</span>
              </div>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
                aria-label="Dismiss notice"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeSection === 'overview' && (
            <>
              {metrics.pendingRequests > 0 && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm text-amber-900">
                    <strong>{metrics.pendingRequests}</strong>{' '}
                    {metrics.pendingRequests === 1 ? 'gym activation request is' : 'gym activation requests are'} waiting for your approval.
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('requests')}
                    className="h-9 px-3.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Review Requests
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Registered Gyms',
                    value: loading ? '—' : String(metrics.totalRegisteredGyms),
                    sub: `${metrics.activeGyms} Active · ${metrics.trialAccounts} Trial · ${metrics.suspendedGyms} Suspended`,
                  },
                  {
                    label: 'Monthly Recurring Revenue',
                    value: loading ? '—' : `₹${metrics.mrrInr.toLocaleString('en-IN')}`,
                    sub: `ARR ₹${metrics.arrInr.toLocaleString('en-IN')}`,
                  },
                  {
                    label: 'Collected Platform Revenue',
                    value: loading ? '—' : `₹${metrics.collectedInr.toLocaleString('en-IN')}`,
                    sub: `${snapshot.invoices.length} invoices · ${snapshot.payments.length} settlements`,
                  },
                  {
                    label: 'Plans, Flags & Support',
                    value: loading ? '—' : `${metrics.activePlans} Plans`,
                    sub: `${metrics.enabledFlags}/${metrics.totalFlags} Flags On · ${metrics.openTickets} Open Tickets`,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white border border-slate-200 rounded-xl p-5"
                  >
                    <div className="text-xs font-medium text-slate-500 mb-2">{kpi.label}</div>
                    <div className="font-mono-tabular text-2xl font-semibold text-slate-900 mb-1">
                      {kpi.value}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">{kpi.sub}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      Quick Commercial Operations
                    </h2>
                    <span className="text-xs font-mono text-emerald-700">Live Firestore</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      {
                        section: 'onboarding' as const,
                        title: 'Provision New Gym',
                        desc: 'Onboard a customer gym and assign trial or active plan',
                      },
                      {
                        section: 'plans' as const,
                        title: 'Configure SaaS Plans',
                        desc: 'Create monthly or annual pricing tiers and quotas',
                      },
                      {
                        section: 'billing' as const,
                        title: 'Issue GST Invoice',
                        desc: `Generate SaaS tax invoice at ${gstPercentage}% GST`,
                      },
                      {
                        section: 'featureFlags' as const,
                        title: 'Manage Feature Flags',
                        desc: 'Control biometric sync, WhatsApp, and autopay rollout',
                      },
                    ].map((action) => (
                      <button
                        key={action.section}
                        type="button"
                        onClick={() => setActiveSection(action.section)}
                        className="text-left p-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 transition-colors cursor-pointer"
                      >
                        <div className="text-sm font-semibold text-slate-900">{action.title}</div>
                        <div className="text-xs text-slate-500 mt-1">{action.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Activity className="w-4 h-4 text-blue-700" />
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      Recent Platform Audit Trail
                    </h2>
                  </div>
                  {snapshot.auditLogs.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">
                      All changes made across plans, gyms, billing, and flags will appear here.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 text-xs">
                      {snapshot.auditLogs.slice(0, 5).map((log) => (
                        <div key={log.id} className="py-2.5">
                          <div className="font-mono font-semibold text-blue-700">{log.action}</div>
                          <div className="text-slate-600 truncate mt-0.5">{log.summary}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {activeSection === 'requests' && (
            <ActivationRequestsTab
              requests={snapshot.activationRequests}
              plans={snapshot.plans}
              defaultTrialDays={defaultTrialDays}
              onRefresh={loadSnapshot}
              onNotify={notify}
              onError={reportError}
            />
          )}

          {activeSection === 'organizations' && (
            <OrganizationsTab
              organizations={snapshot.organizations}
              plans={snapshot.plans}
              subscriptions={snapshot.subscriptions}
              defaultTrialDays={defaultTrialDays}
              onRefresh={loadSnapshot}
              onNotify={notify}
              onError={reportError}
            />
          )}

          {activeSection === 'onboarding' && (
            <OnboardingTab
              organizations={snapshot.organizations}
              plans={snapshot.plans}
              subscriptions={snapshot.subscriptions}
              defaultTrialDays={defaultTrialDays}
              onRefresh={loadSnapshot}
              onNotify={notify}
              onError={reportError}
            />
          )}

          {activeSection === 'plans' && (
            <PlansTab
              organizations={snapshot.organizations}
              plans={snapshot.plans}
              subscriptions={snapshot.subscriptions}
              defaultTrialDays={defaultTrialDays}
              onRefresh={loadSnapshot}
              onNotify={notify}
              onError={reportError}
            />
          )}

          {activeSection === 'subscriptions' && (
            <SubscriptionsTab
              organizations={snapshot.organizations}
              plans={snapshot.plans}
              subscriptions={snapshot.subscriptions}
              defaultTrialDays={defaultTrialDays}
              onRefresh={loadSnapshot}
              onNotify={notify}
              onError={reportError}
            />
          )}

          {activeSection === 'trials' && (
            <TrialsTab
              organizations={snapshot.organizations}
              plans={snapshot.plans}
              subscriptions={snapshot.subscriptions}
              defaultTrialDays={defaultTrialDays}
              onRefresh={loadSnapshot}
              onNotify={notify}
              onError={reportError}
            />
          )}

          {activeSection === 'billing' && (
            <BillingTab
              organizations={snapshot.organizations}
              subscriptions={snapshot.subscriptions}
              invoices={snapshot.invoices}
              payments={snapshot.payments}
              gstPercentage={gstPercentage}
              onRefresh={loadSnapshot}
              onNotify={notify}
              onError={reportError}
            />
          )}

          {activeSection === 'payments' && (
            <PaymentsTab
              organizations={snapshot.organizations}
              subscriptions={snapshot.subscriptions}
              invoices={snapshot.invoices}
              payments={snapshot.payments}
              gstPercentage={gstPercentage}
              onRefresh={loadSnapshot}
              onNotify={notify}
              onError={reportError}
            />
          )}

          {activeSection === 'usageLimits' && (
            <UsageLimitsTab
              organizations={snapshot.organizations}
              onRefresh={loadSnapshot}
              onNotify={notify}
              onError={reportError}
            />
          )}

          {activeSection === 'featureFlags' && (
            <FeatureFlagsTab
              featureFlags={snapshot.featureFlags}
              onRefresh={loadSnapshot}
              onNotify={notify}
              onError={reportError}
            />
          )}

          {activeSection === 'support' && (
            <SupportTicketsTab
              organizations={snapshot.organizations}
              supportTickets={snapshot.supportTickets}
              onRefresh={loadSnapshot}
              onNotify={notify}
              onError={reportError}
            />
          )}

          {activeSection === 'integrations' && (
            <IntegrationsTab featureFlags={snapshot.featureFlags} onNotify={notify} />
          )}

          {activeSection === 'settings' && (
            <SettingsTab
              settings={snapshot.settings}
              platformAdmins={snapshot.platformAdmins}
              onRefresh={loadSnapshot}
              onNotify={notify}
              onError={reportError}
            />
          )}

          {activeSection === 'auditLogs' && (
            <AuditLogsTab auditLogs={snapshot.auditLogs} />
          )}
        </main>

        <BrandFooter />
      </div>
    </div>
  );
}
