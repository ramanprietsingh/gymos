import React, { useMemo, useState } from 'react';
import {
  Activity,
  FileText,
  Flag,
  LifeBuoy,
  Plug,
  Plus,
  RefreshCw,
  Save,
  Settings,
  Shield,
  Sparkles,
} from 'lucide-react';
import { testConnection } from '../../../lib/firebase.ts';
import type {
  FeatureFlagRecord,
  OrganizationRecord,
  PlatformAdminRecord,
  PlatformAuditLogRecord,
  PlatformSettingRecord,
  SupportTicketRecord,
} from '../../../types/gymos.ts';
import {
  createFeatureFlag,
  savePlatformSettings,
  seedDefaultFeatureFlags,
  updateFeatureFlag,
  updateSupportTicketAsAdmin,
  upsertPlatformAdmin,
} from '../../../services/superAdminService.ts';

interface SystemTabsProps {
  organizations: OrganizationRecord[];
  featureFlags: FeatureFlagRecord[];
  supportTickets: SupportTicketRecord[];
  settings: PlatformSettingRecord | null;
  auditLogs: PlatformAuditLogRecord[];
  platformAdmins: PlatformAdminRecord[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

// ============================================================================
// FEATURE FLAGS TAB
// ============================================================================

export function FeatureFlagsTab({
  featureFlags,
  onRefresh,
  onNotify,
  onError,
}: Pick<SystemTabsProps, 'featureFlags' | 'onRefresh' | 'onNotify' | 'onError'>) {
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [busy, setBusy] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await createFeatureFlag({ key, description, enabled });
      setKey('');
      setDescription('');
      await onRefresh();
      onNotify(`Created feature flag "${key}".`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to create feature flag.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async (flag: FeatureFlagRecord) => {
    setBusy(true);
    try {
      await updateFeatureFlag(flag.id, {
        description: flag.description,
        enabled: !flag.enabled,
      });
      await onRefresh();
      onNotify(`${flag.key} is now ${!flag.enabled ? 'ENABLED' : 'DISABLED'}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update feature flag.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeed = async () => {
    setBusy(true);
    try {
      const added = await seedDefaultFeatureFlags(featureFlags.map((f) => f.key));
      await onRefresh();
      onNotify(added > 0 ? `Seeded ${added} GymOS feature flags.` : 'Default flags already exist.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to seed flags.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={(e) => void handleCreate(e)}
        className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-slate-900">
            New Feature Flag
          </h2>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSeed()}
            className="text-xs font-medium text-blue-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Seed Defaults</span>
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Flag Key (lowercase_snake_case)
            </label>
            <input
              required
              minLength={2}
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="e.g., ai_diet_planner"
              className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Controls rollout across active GymOS organizations"
              className="w-full p-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            <span>Enable globally on creation</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full h-10 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Feature Flag</span>
        </button>
      </form>

      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Platform Feature Toggles
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Instant rollout controls persisted in Firestore.
          </p>
        </div>
        {featureFlags.length === 0 ? (
          <div className="p-10 text-center">
            <Flag className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <p className="text-xs text-slate-500">
              No feature flags yet. Click &ldquo;Seed Defaults&rdquo; or create one on the left.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {featureFlags.map((flag) => (
              <div key={flag.id} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-slate-900">{flag.key}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{flag.description}</div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleToggle(flag)}
                  className={`h-8 px-3.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                    flag.enabled
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-slate-100 border-slate-300 text-slate-700'
                  }`}
                >
                  {flag.enabled ? 'ENABLED' : 'DISABLED'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// SUPPORT TICKETS TAB
// ============================================================================

export function SupportTicketsTab({
  organizations,
  supportTickets,
  onRefresh,
  onNotify,
  onError,
}: Pick<SystemTabsProps, 'organizations' | 'supportTickets' | 'onRefresh' | 'onNotify' | 'onError'>) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | SupportTicketRecord['status']>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);

  const orgMap = useMemo(() => new Map(organizations.map((o) => [o.id, o])), [organizations]);
  const filtered = supportTickets.filter(
    (t) => statusFilter === 'ALL' || t.status === statusFilter
  );

  const handleUpdate = async (
    ticket: SupportTicketRecord,
    priority: SupportTicketRecord['priority'],
    status: SupportTicketRecord['status']
  ) => {
    setBusyId(ticket.id);
    try {
      await updateSupportTicketAsAdmin(ticket.id, priority, status);
      await onRefresh();
      onNotify(`Ticket "${ticket.subject}" updated to ${status}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update ticket.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Customer Support Desk
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Triage, prioritize, and resolve gym organization support requests.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'ALL' | SupportTicketRecord['status'])
          }
          className="h-9 px-3 text-xs font-medium border border-slate-300 rounded-lg bg-white"
        >
          <option value="ALL">All Tickets</option>
          <option value="OPEN">OPEN</option>
          <option value="IN_PROGRESS">IN_PROGRESS</option>
          <option value="RESOLVED">RESOLVED</option>
          <option value="CLOSED">CLOSED</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 text-center">
          <LifeBuoy className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-900 mb-1">No support tickets found</h3>
          <p className="text-xs text-slate-500">
            Tickets submitted by Gym Admins appear here in real time for triage.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filtered.map((ticket) => (
            <div key={ticket.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="font-medium text-sm text-slate-900">{ticket.subject}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {orgMap.get(ticket.organizationId)?.name || ticket.organizationId} ·{' '}
                  {ticket.description}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  disabled={busyId === ticket.id}
                  value={ticket.priority}
                  onChange={(e) =>
                    void handleUpdate(
                      ticket,
                      e.target.value as SupportTicketRecord['priority'],
                      ticket.status
                    )
                  }
                  className="h-8 px-2 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="URGENT">URGENT</option>
                </select>
                <select
                  disabled={busyId === ticket.id}
                  value={ticket.status}
                  onChange={(e) =>
                    void handleUpdate(
                      ticket,
                      ticket.priority,
                      e.target.value as SupportTicketRecord['status']
                    )
                  }
                  className="h-8 px-2 text-xs font-medium border border-slate-300 rounded-md bg-white"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="RESOLVED">RESOLVED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// INTEGRATIONS MONITORING TAB
// ============================================================================

export function IntegrationsTab({
  featureFlags,
  onNotify,
}: Pick<SystemTabsProps, 'featureFlags' | 'onNotify'>) {
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [testing, setTesting] = useState(false);

  const flagEnabled = (key: string) =>
    featureFlags.find((f) => f.key === key)?.enabled ?? false;

  const runCheck = async () => {
    setTesting(true);
    const t0 = performance.now();
    await testConnection();
    const elapsed = Math.round(performance.now() - t0);
    setPingMs(elapsed);
    setTesting(false);
    onNotify(`Cloud Firestore responded in ${elapsed} ms.`);
  };

  const services = [
    {
      name: 'Firebase Authentication (Google Identity)',
      status: 'CONNECTED',
      detail: 'Verified email & JWT role claims enforced on /superadmin and /admin',
    },
    {
      name: 'Cloud Firestore Multi-Tenant Database',
      status: 'CONNECTED',
      detail: pingMs !== null ? `Latest reachability check: ${pingMs} ms` : 'Hardened rules deployed',
    },
    {
      name: 'Razorpay Subscriptions & Auto-Pay',
      status: flagEnabled('razorpay_autopay_mandates') ? 'FEATURE FLAG ON' : 'AWAITING KEYS',
      detail: 'Controlled by razorpay_autopay_mandates feature flag & merchant credentials',
    },
    {
      name: 'WhatsApp Business Cloud Alerts',
      status: flagEnabled('whatsapp_auto_reminders') ? 'FEATURE FLAG ON' : 'PAUSED',
      detail: 'Controlled by whatsapp_auto_reminders feature flag',
    },
    {
      name: 'Biometric & Turnstile Device Bridge',
      status: flagEnabled('biometric_cloud_sync') ? 'FEATURE FLAG ON' : 'PAUSED',
      detail: 'Controlled by biometric_cloud_sync feature flag',
    },
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Plug className="w-5 h-5 text-blue-700" />
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Platform Integrations Health
            </h2>
            <p className="text-xs text-slate-500">
              Monitor core cloud infrastructure and third-party module rollouts.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={testing}
          onClick={() => void runCheck()}
          className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
          <span>Run Health Ping</span>
        </button>
      </div>

      <div className="divide-y divide-slate-100">
        {services.map((svc) => (
          <div key={svc.name} className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-slate-900">{svc.name}</div>
              <div className="text-xs text-slate-500">{svc.detail}</div>
            </div>
            <span
              className={`text-xs font-mono px-2.5 py-1 rounded-md border shrink-0 ${
                svc.status === 'CONNECTED' || svc.status === 'FEATURE FLAG ON'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              {svc.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// PLATFORM SETTINGS & ADMINS TAB
// ============================================================================

export function SettingsTab({
  settings,
  platformAdmins,
  onRefresh,
  onNotify,
  onError,
}: Pick<SystemTabsProps, 'settings' | 'platformAdmins' | 'onRefresh' | 'onNotify' | 'onError'>) {
  const [trialDays, setTrialDays] = useState(settings?.defaultTrialDays ?? 14);
  const [gstPct, setGstPct] = useState(settings?.gstPercentage ?? 18);
  const [supportEmail, setSupportEmail] = useState(
    settings?.supportEmail ?? 'support@akaalinnovations.in'
  );
  const [savingSettings, setSavingSettings] = useState(false);

  const [adminUid, setAdminUid] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminRole, setAdminRole] = useState<'SUPER_ADMIN' | 'PLATFORM_OPS'>('PLATFORM_OPS');
  const [savingAdmin, setSavingAdmin] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await savePlatformSettings(settings?.id || null, {
        defaultTrialDays: trialDays,
        gstPercentage: gstPct,
        supportEmail,
      });
      await onRefresh();
      onNotify('Saved global GymOS platform settings.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save platform settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAdmin(true);
    try {
      await upsertPlatformAdmin(
        {
          uid: adminUid,
          email: adminEmail,
          displayName: adminName,
          role: adminRole,
          status: 'ACTIVE',
        },
        false
      );
      setAdminUid('');
      setAdminEmail('');
      setAdminName('');
      await onRefresh();
      onNotify(`Added ${adminEmail} as ${adminRole}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to add platform admin.');
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleToggleAdminStatus = async (admin: PlatformAdminRecord) => {
    setSavingAdmin(true);
    try {
      await upsertPlatformAdmin(
        {
          ...admin,
          status: admin.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
        },
        true
      );
      await onRefresh();
      onNotify(`Updated ${admin.email} access.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update admin.');
    } finally {
      setSavingAdmin(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={(e) => void handleSaveSettings(e)}
        className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit"
      >
        <div className="flex items-center gap-2">
          <Settings className="w-4 h-4 text-blue-700" />
          <h2 className="font-display text-base font-semibold text-slate-900">
            Global Commercial Defaults
          </h2>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Default Trial Duration (Days, 0–90)
            </label>
            <input
              type="number"
              min={0}
              max={90}
              required
              value={trialDays}
              onChange={(e) => setTrialDays(Number(e.target.value))}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Default SaaS GST % (0–28)
            </label>
            <input
              type="number"
              min={0}
              max={28}
              step="0.5"
              required
              value={gstPct}
              onChange={(e) => setGstPct(Number(e.target.value))}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Platform Support Email
            </label>
            <input
              type="email"
              required
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={savingSettings}
          className="w-full h-10 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{savingSettings ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </form>

      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-blue-700" />
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Akaal Innovations Platform Admins
            </h2>
            <p className="text-xs text-slate-500">
              Authorize team members with SUPER_ADMIN or PLATFORM_OPS access.
            </p>
          </div>
        </div>

        <form onSubmit={(e) => void handleAddAdmin(e)} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            required
            value={adminUid}
            onChange={(e) => setAdminUid(e.target.value)}
            placeholder="Firebase UID"
            className="h-9 px-2.5 text-xs font-mono border border-slate-300 rounded-lg"
          />
          <input
            required
            type="email"
            value={adminEmail}
            onChange={(e) => setAdminEmail(e.target.value)}
            placeholder="team@akaal.in"
            className="h-9 px-2.5 text-xs border border-slate-300 rounded-lg"
          />
          <input
            required
            value={adminName}
            onChange={(e) => setAdminName(e.target.value)}
            placeholder="Display Name"
            className="h-9 px-2.5 text-xs border border-slate-300 rounded-lg"
          />
          <div className="flex gap-2">
            <select
              value={adminRole}
              onChange={(e) =>
                setAdminRole(e.target.value as 'SUPER_ADMIN' | 'PLATFORM_OPS')
              }
              className="h-9 px-2 text-xs border border-slate-300 rounded-lg bg-white flex-1"
            >
              <option value="PLATFORM_OPS">OPS</option>
              <option value="SUPER_ADMIN">SUPER</option>
            </select>
            <button
              type="submit"
              disabled={savingAdmin}
              className="h-9 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              Add
            </button>
          </div>
        </form>

        <div className="divide-y divide-slate-100">
          {platformAdmins.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              Owner bootstrap access active (`ramanprietsingh@gmail.com`). Add additional ops admins above.
            </div>
          ) : (
            platformAdmins.map((admin) => (
              <div key={admin.uid} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    {admin.displayName} <span className="font-mono text-xs text-slate-500">({admin.role})</span>
                  </div>
                  <div className="text-xs text-slate-500 font-mono">{admin.email}</div>
                </div>
                <button
                  type="button"
                  disabled={savingAdmin}
                  onClick={() => void handleToggleAdminStatus(admin)}
                  className={`h-8 px-3 rounded-md text-xs font-medium border cursor-pointer ${
                    admin.status === 'ACTIVE'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}
                >
                  {admin.status}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// AUDIT LOGS TAB
// ============================================================================

export function AuditLogsTab({
  auditLogs,
}: Pick<SystemTabsProps, 'auditLogs'>) {
  const [query, setQuery] = useState('');
  const filtered = auditLogs.filter((log) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      log.action.toLowerCase().includes(q) ||
      log.summary.toLowerCase().includes(q) ||
      log.targetId.toLowerCase().includes(q)
    );
  });

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-blue-700" />
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Immutable Platform Audit Logs
            </h2>
            <p className="text-xs text-slate-500">
              Tamper-proof trail of all Super Admin provisioning, billing, quota, and flag changes.
            </p>
          </div>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter action, target, or summary..."
          className="h-9 w-full sm:w-64 px-3 text-xs border border-slate-300 rounded-lg"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 text-center">
          <FileText className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="text-xs text-slate-500">
            No audit events recorded yet. Actions you perform in Super Admin are logged here automatically.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filtered.map((log) => (
            <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-700">{log.action}</span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {log.targetType} · {log.targetId}
                  </span>
                </div>
                <div className="text-xs text-slate-700 mt-1">{log.summary}</div>
              </div>
              <div className="text-[11px] font-mono text-slate-400 shrink-0">
                {new Date(log.createdAt).toLocaleString('en-IN')}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
