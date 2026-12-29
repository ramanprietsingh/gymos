import React, { useMemo, useState } from 'react';
import {
  ArrowRightCircle,
  Download,
  Plus,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import type {
  AttendanceMethod,
  AttendanceOutcome,
  GymWorkspaceSnapshot,
  LeadRecord,
  LeadStage,
} from '../../../types/gymos.ts';
import {
  convertLeadToMember,
  createLead,
  deleteLead,
  recordAttendanceEvent,
  updateLead,
  type BulkImportCollection,
} from '../../../services/gymAdminService.ts';
import { exportRowsToExcel } from '../../../utils/excelImport.ts';
import {
  isValidTenDigitPhone,
  PHONE_VALIDATION_MESSAGE,
  sanitizePhoneInput,
} from '../../../utils/phone.ts';
import { EmptyStateCard, formatShortDate, LiveModal, StatusBadge } from './liveUi.tsx';

const LEAD_STAGES: LeadStage[] = [
  'NEW',
  'CONTACTED',
  'INTERESTED',
  'TRIAL_SCHEDULED',
  'TRIAL_COMPLETED',
  'NEGOTIATION',
  'CONVERTED',
  'LOST',
];

const ATT_METHODS: AttendanceMethod[] = ['MANUAL', 'QR', 'RFID', 'BIOMETRIC', 'FACE'];
const ATT_OUTCOMES: AttendanceOutcome[] = ['ALLOWED', 'DENIED', 'REVIEW_REQUIRED', 'UNKNOWN'];

export function LiveLeadsTab({
  organizationId,
  uid,
  isOrgOwner,
  snapshot,
  branchFilter,
  onRefresh,
  onNotify,
  onOpenImport,
}: {
  organizationId: string;
  uid: string;
  isOrgOwner: boolean;
  snapshot: GymWorkspaceSnapshot;
  branchFilter: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  onOpenImport: (entity: BulkImportCollection) => void;
}) {
  const [stageFilter, setStageFilter] = useState<'ALL' | LeadStage>('ALL');
  const [showAdd, setShowAdd] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [source, setSource] = useState('Walk-in');
  const [branchId, setBranchId] = useState(snapshot.branches[0]?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      snapshot.leads.filter((l) => {
        if (branchFilter !== 'ALL' && l.branchId !== branchFilter) return false;
        if (stageFilter !== 'ALL' && l.stage !== stageFilter) return false;
        return true;
      }),
    [snapshot.leads, branchFilter, stageFilter]
  );

  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!isValidTenDigitPhone(phone)) {
      setFormError(PHONE_VALIDATION_MESSAGE);
      return;
    }
    if (!branchId) {
      setFormError('Create a branch first.');
      return;
    }
    setSaving(true);
    try {
      await createLead(organizationId, { branchId, fullName, phone, source });
      onNotify(`Added lead "${fullName.trim()}".`);
      setShowAdd(false);
      setFullName('');
      setPhone('');
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to add lead.');
    } finally {
      setSaving(false);
    }
  };

  const handleStageChange = async (lead: LeadRecord, next: LeadStage) => {
    try {
      await updateLead(organizationId, lead.id, {
        fullName: lead.fullName,
        phone: lead.phone,
        source: lead.source,
        stage: next,
      });
      onNotify(`Updated ${lead.fullName} to ${next.replace(/_/g, ' ')}.`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update lead.');
    }
  };

  const handleConvert = async (lead: LeadRecord) => {
    try {
      await convertLeadToMember(organizationId, uid, lead);
      onNotify(`Converted "${lead.fullName}" to an active Member!`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to convert lead.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value as 'ALL' | LeadStage)}
          className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
        >
          <option value="ALL">All Stages ({snapshot.leads.length})</option>
          {LEAD_STAGES.map((st) => (
            <option key={st} value={st}>
              {st.replace(/_/g, ' ')}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenImport('leads')}
            className="h-9 px-3 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Excel
          </button>
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={() =>
                exportRowsToExcel(
                  'gymos-leads-export.xlsx',
                  'Leads',
                  filtered.map((l) => ({
                    'Full Name': l.fullName,
                    Phone: l.phone,
                    Source: l.source,
                    Stage: l.stage,
                    Created: formatShortDate(l.createdAt),
                  }))
                )
              }
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setBranchId(branchFilter !== 'ALL' ? branchFilter : snapshot.branches[0]?.id ?? '');
              setFormError(null);
              setShowAdd(true);
            }}
            className="h-9 px-3.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Lead
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyStateCard
          icon={UserPlus}
          title="No leads yet"
          description="Track walk-ins, Instagram inquiries, and referrals here — or import a lead sheet from Excel."
          primaryAction={
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="h-9 px-4 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
            >
              Add Lead
            </button>
          }
          secondaryAction={
            <button
              type="button"
              onClick={() => onOpenImport('leads')}
              className="h-9 px-4 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold cursor-pointer"
            >
              Upload Excel / CSV
            </button>
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Prospect</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((lead) => (
                  <tr key={lead.id}>
                    <td className="py-3 px-4 font-medium text-slate-900">{lead.fullName}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700">{lead.phone}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{lead.source}</td>
                    <td className="py-3 px-4">
                      <select
                        value={lead.stage}
                        disabled={lead.stage === 'CONVERTED' && !isOrgOwner}
                        onChange={(e) => void handleStageChange(lead, e.target.value as LeadStage)}
                        className="h-8 px-2 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-800"
                      >
                        {LEAD_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {formatShortDate(lead.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {lead.stage !== 'CONVERTED' && lead.stage !== 'LOST' && (
                          <button
                            type="button"
                            onClick={() => void handleConvert(lead)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
                          >
                            <ArrowRightCircle className="w-3.5 h-3.5" />
                            Convert
                          </button>
                        )}
                        {isOrgOwner && (
                          <button
                            type="button"
                            onClick={() =>
                              void deleteLead(organizationId, lead.id).then(() => {
                                onNotify(`Deleted lead "${lead.fullName}".`);
                                return onRefresh();
                              })
                            }
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                            aria-label={`Delete ${lead.fullName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showAdd && (
        <LiveModal title="Add New Lead" onClose={() => setShowAdd(false)}>
          <form onSubmit={(e) => void handleAddLead(e)} className="space-y-3.5">
            {formError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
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
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Source</label>
                <input
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                  placeholder="Walk-in, Instagram..."
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Branch *</label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
              >
                {snapshot.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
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
                {saving ? 'Saving...' : 'Add Lead'}
              </button>
            </div>
          </form>
        </LiveModal>
      )}
    </div>
  );
}

export function LiveAttendanceTab({
  organizationId,
  snapshot,
  branchFilter,
  onRefresh,
  onNotify,
}: {
  organizationId: string;
  snapshot: GymWorkspaceSnapshot;
  branchFilter: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [method, setMethod] = useState<AttendanceMethod>('MANUAL');
  const [outcome, setOutcome] = useState<AttendanceOutcome>('ALLOWED');
  const [saving, setSaving] = useState(false);

  const memberById = useMemo(
    () => new Map(snapshot.members.map((m) => [m.id, m])),
    [snapshot.members]
  );
  const branchById = useMemo(
    () => new Map(snapshot.branches.map((b) => [b.id, b])),
    [snapshot.branches]
  );

  const events = useMemo(
    () =>
      snapshot.attendance.filter(
        (a) => branchFilter === 'ALL' || a.branchId === branchFilter
      ),
    [snapshot.attendance, branchFilter]
  );

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const member = memberById.get(selectedMemberId);
    const branchId =
      member?.branchId ?? (branchFilter !== 'ALL' ? branchFilter : snapshot.branches[0]?.id ?? '');
    if (!branchId) {
      onNotify('Create a branch first before recording check-ins.');
      return;
    }
    setSaving(true);
    try {
      await recordAttendanceEvent(organizationId, {
        branchId,
        memberId: member?.id,
        method,
        outcome,
      });
      onNotify(
        member ? `Checked in ${member.fullName}.` : 'Recorded attendance event.'
      );
      setSelectedMemberId('');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to record check-in.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => void handleCheckIn(e)}
        className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-end gap-3"
      >
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-slate-700 mb-1">Select Member</label>
          <select
            value={selectedMemberId}
            onChange={(e) => setSelectedMemberId(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
          >
            <option value="">Walk-in / General Check-in</option>
            {snapshot.members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.fullName} ({m.memberCode})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Method</label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as AttendanceMethod)}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
          >
            {ATT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Outcome</label>
          <select
            value={outcome}
            onChange={(e) => setOutcome(e.target.value as AttendanceOutcome)}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
          >
            {ATT_OUTCOMES.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={saving || snapshot.branches.length === 0}
          className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <UserCheck className="w-3.5 h-3.5" />
          {saving ? 'Logging...' : 'Mark Check-in'}
        </button>
      </form>

      {events.length === 0 ? (
        <EmptyStateCard
          icon={UserCheck}
          title="No check-ins recorded yet"
          description="Use the quick check-in bar above to log member arrivals in real time."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => {
                  const mem = ev.memberId ? memberById.get(ev.memberId) : undefined;
                  return (
                    <tr key={ev.id}>
                      <td className="py-3 px-4 text-xs font-mono text-slate-600">
                        {new Date(ev.eventTime).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {mem ? `${mem.fullName} (${mem.memberCode})` : 'General Entry'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {branchById.get(ev.branchId)?.name ?? '—'}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700">{ev.method}</td>
                      <td className="py-3 px-4">
                        <StatusBadge status={ev.outcome} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
