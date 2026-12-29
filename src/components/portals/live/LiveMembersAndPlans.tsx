import React, { useMemo, useState } from 'react';
import {
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
  CreditCard,
} from 'lucide-react';
import type {
  BranchRecord,
  GymWorkspaceSnapshot,
  MemberRecord,
  MemberStatus,
  MembershipPlanRecord,
  PaymentMode,
  PlanDurationType,
} from '../../../types/gymos.ts';
import {
  assignMembership,
  createMember,
  createPlan,
  softDeleteMember,
  updateMember,
  updateMembershipStatus,
  updatePlan,
  type BulkImportCollection,
} from '../../../services/gymAdminService.ts';
import { exportRowsToExcel } from '../../../utils/excelImport.ts';
import {
  isValidTenDigitPhone,
  PHONE_VALIDATION_MESSAGE,
  sanitizePhoneInput,
} from '../../../utils/phone.ts';
import { EmptyStateCard, formatInr, formatShortDate, LiveModal, StatusBadge, toDateInputValue } from './liveUi.tsx';

const DURATION_TYPES: PlanDurationType[] = [
  'DAILY',
  'WEEKLY',
  'MONTHLY',
  'QUARTERLY',
  'HALF_YEARLY',
  'YEARLY',
  'CUSTOM',
  'SESSION_BASED',
  'FAMILY',
  'CORPORATE',
  'PT',
];

const PAYMENT_MODES: PaymentMode[] = ['UPI', 'CASH', 'CARD', 'RAZORPAY', 'BANK_TRANSFER'];

export function LiveMembersTab({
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
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | MemberStatus>('ALL');
  const [editing, setEditing] = useState<MemberRecord | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [memberCode, setMemberCode] = useState('');
  const [branchId, setBranchId] = useState(snapshot.branches[0]?.id ?? '');
  const [status, setStatus] = useState<MemberStatus>('ACTIVE');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const branchMap = useMemo(() => {
    const m = new Map<string, BranchRecord>();
    snapshot.branches.forEach((b) => m.set(b.id, b));
    return m;
  }, [snapshot.branches]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.members.filter((m) => {
      if (branchFilter !== 'ALL' && m.branchId !== branchFilter) return false;
      if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q) ||
        (m.email ?? '').toLowerCase().includes(q)
      );
    });
  }, [snapshot.members, branchFilter, statusFilter, search]);

  const openAddModal = () => {
    setEditing(null);
    setFullName('');
    setPhone('');
    setEmail('');
    setMemberCode('');
    setBranchId(branchFilter !== 'ALL' ? branchFilter : snapshot.branches[0]?.id ?? '');
    setStatus('ACTIVE');
    setFormError(null);
    setShowAdd(true);
  };

  const openEditModal = (m: MemberRecord) => {
    setEditing(m);
    setFullName(m.fullName);
    setPhone(sanitizePhoneInput(m.phone));
    setEmail(m.email ?? '');
    setMemberCode(m.memberCode);
    setBranchId(m.branchId);
    setStatus(m.status);
    setFormError(null);
    setShowAdd(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (fullName.trim().length < 2) {
      setFormError('Full name must be at least 2 characters.');
      return;
    }
    if (!isValidTenDigitPhone(phone)) {
      setFormError(PHONE_VALIDATION_MESSAGE);
      return;
    }
    if (!branchId) {
      setFormError('Create a branch first before adding members.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await updateMember(organizationId, editing.id, {
          branchId,
          fullName,
          phone,
          email,
          status,
          isOrgOwner,
        });
        onNotify(`Updated member "${fullName.trim()}".`);
      } else {
        await createMember(organizationId, uid, {
          branchId,
          fullName,
          phone,
          email,
          memberCode,
          status,
        });
        onNotify(`Added member "${fullName.trim()}".`);
      }
      setShowAdd(false);
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save member.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (m: MemberRecord) => {
    try {
      await softDeleteMember(organizationId, m.id);
      onNotify(`Removed member "${m.fullName}".`);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not remove member.');
    }
  };

  const handleExport = () => {
    exportRowsToExcel(
      'gymos-members-export.xlsx',
      'Members',
      filtered.map((m) => ({
        'Member Code': m.memberCode,
        'Full Name': m.fullName,
        Phone: m.phone,
        Email: m.email ?? '',
        Branch: branchMap.get(m.branchId)?.name ?? m.branchId,
        Status: m.status,
        Joined: formatShortDate(m.createdAt),
      }))
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, or code..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | MemberStatus)}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="EXPIRED">Expired</option>
            <option value="FROZEN">Frozen</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenImport('members')}
            className="h-9 px-3 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Excel
          </button>
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={handleExport}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
          )}
          <button
            type="button"
            onClick={openAddModal}
            className="h-9 px-3.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Member
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyStateCard
          icon={Users}
          title={snapshot.members.length === 0 ? 'No members yet' : 'No matching members'}
          description={
            snapshot.members.length === 0
              ? 'Add your first member manually or upload an Excel / CSV file to import your entire roster.'
              : 'Try adjusting your search query or status filter.'
          }
          primaryAction={
            <button
              type="button"
              onClick={openAddModal}
              className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
            >
              Add Member
            </button>
          }
          secondaryAction={
            <button
              type="button"
              onClick={() => onOpenImport('members')}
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
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">{m.memberCode}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{m.fullName}</div>
                      {m.email && <div className="text-xs text-slate-500">{m.email}</div>}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700">{m.phone}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {branchMap.get(m.branchId)?.name ?? '—'}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {formatShortDate(m.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(m)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-blue-700 hover:bg-blue-50 cursor-pointer"
                          aria-label={`Edit ${m.fullName}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {isOrgOwner && (
                          <button
                            type="button"
                            onClick={() => void handleDelete(m)}
                            className="p-1.5 rounded-md text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                            aria-label={`Remove ${m.fullName}`}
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
        <LiveModal
          title={editing ? 'Edit Member' : 'Add New Member'}
          onClose={() => setShowAdd(false)}
        >
          <form onSubmit={(e) => void handleSave(e)} className="space-y-3.5">
            {formError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                  placeholder="e.g. Rohit Kumar"
                />
              </div>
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
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Member Code
                </label>
                <input
                  disabled={Boolean(editing)}
                  value={memberCode}
                  onChange={(e) => setMemberCode(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm disabled:bg-slate-50"
                  placeholder="Auto if blank"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Email (optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                  placeholder="member@example.com"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Branch *</label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  disabled={Boolean(editing && !isOrgOwner)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                >
                  {snapshot.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as MemberStatus)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="EXPIRED">EXPIRED</option>
                  <option value="FROZEN">FROZEN</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Member'}
              </button>
            </div>
          </form>
        </LiveModal>
      )}
    </div>
  );
}

export function LiveMembershipsTab({
  organizationId,
  isOrgOwner,
  snapshot,
  branchFilter,
  onRefresh,
  onNotify,
  onOpenImport,
}: {
  organizationId: string;
  isOrgOwner: boolean;
  snapshot: GymWorkspaceSnapshot;
  branchFilter: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  onOpenImport: (entity: BulkImportCollection) => void;
}) {
  const [subView, setSubView] = useState<'memberships' | 'plans'>('plans');
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<MembershipPlanRecord | null>(null);
  const [planName, setPlanName] = useState('');
  const [durationType, setDurationType] = useState<PlanDurationType>('MONTHLY');
  const [durationDays, setDurationDays] = useState('30');
  const [priceInr, setPriceInr] = useState('1500');
  const [planBranchId, setPlanBranchId] = useState(snapshot.branches[0]?.id ?? '');
  const [planStatus, setPlanStatus] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignMemberId, setAssignMemberId] = useState('');
  const [assignPlanId, setAssignPlanId] = useState('');
  const [assignStartDate, setAssignStartDate] = useState(toDateInputValue());
  const [assignPaidInr, setAssignPaidInr] = useState('');
  const [assignMode, setAssignMode] = useState<PaymentMode>('UPI');
  const [assignCreateInvoice, setAssignCreateInvoice] = useState(true);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const plans = snapshot.plans.filter(
    (p) => branchFilter === 'ALL' || p.branchId === branchFilter
  );
  const memberships = snapshot.memberships.filter(
    (ms) => branchFilter === 'ALL' || ms.branchId === branchFilter
  );
  const memberById = useMemo(
    () => new Map(snapshot.members.map((m) => [m.id, m])),
    [snapshot.members]
  );
  const planById = useMemo(
    () => new Map(snapshot.plans.map((p) => [p.id, p])),
    [snapshot.plans]
  );
  const branchById = useMemo(
    () => new Map(snapshot.branches.map((b) => [b.id, b])),
    [snapshot.branches]
  );

  const activePlans = snapshot.plans.filter((p) => p.status === 'ACTIVE');

  const openAddPlan = () => {
    setEditingPlan(null);
    setPlanName('');
    setDurationType('MONTHLY');
    setDurationDays('30');
    setPriceInr('1500');
    setPlanBranchId(branchFilter !== 'ALL' ? branchFilter : snapshot.branches[0]?.id ?? '');
    setPlanStatus('ACTIVE');
    setFormError(null);
    setShowPlanModal(true);
  };

  const openEditPlan = (p: MembershipPlanRecord) => {
    setEditingPlan(p);
    setPlanName(p.name);
    setDurationType(p.durationType);
    setDurationDays(String(p.durationDays));
    setPriceInr(String(p.priceInr));
    setPlanBranchId(p.branchId);
    setPlanStatus(p.status);
    setFormError(null);
    setShowPlanModal(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!planBranchId) {
      setFormError('Create a branch first.');
      return;
    }
    setSaving(true);
    try {
      if (editingPlan) {
        await updatePlan(organizationId, editingPlan.id, {
          name: planName,
          durationDays: Number(durationDays) || 30,
          priceInr: Number(priceInr) || 0,
          status: planStatus,
        });
        onNotify(`Updated plan "${planName.trim()}".`);
      } else {
        await createPlan(organizationId, {
          branchId: planBranchId,
          name: planName,
          durationType,
          durationDays: Number(durationDays) || 30,
          priceInr: Number(priceInr) || 0,
        });
        onNotify(`Created plan "${planName.trim()}".`);
      }
      setShowPlanModal(false);
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save plan.');
    } finally {
      setSaving(false);
    }
  };

  const openAssign = () => {
    const firstMember = snapshot.members[0];
    const firstPlan = activePlans[0];
    setAssignMemberId(firstMember?.id ?? '');
    setAssignPlanId(firstPlan?.id ?? '');
    setAssignStartDate(toDateInputValue());
    setAssignPaidInr(firstPlan ? String(firstPlan.priceInr) : '0');
    setAssignMode('UPI');
    setAssignCreateInvoice(true);
    setFormError(null);
    setShowAssignModal(true);
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const member = memberById.get(assignMemberId);
    const plan = planById.get(assignPlanId);
    if (!member || !plan) {
      setFormError('Select both a member and an active plan.');
      return;
    }
    setSaving(true);
    try {
      await assignMembership(organizationId, {
        branchId: member.branchId,
        memberId: member.id,
        memberName: member.fullName,
        planId: plan.id,
        planName: plan.name,
        durationDays: plan.durationDays,
        startDate: new Date(assignStartDate),
        totalInr: plan.priceInr,
        paidInr: Number(assignPaidInr) || 0,
        paymentMode: assignMode,
        createInvoice: assignCreateInvoice,
      });
      onNotify(`Assigned "${plan.name}" to ${member.fullName}.`);
      setShowAssignModal(false);
      setSubView('memberships');
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not assign membership.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-lg bg-slate-100 border border-slate-200">
          <button
            type="button"
            onClick={() => setSubView('plans')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              subView === 'plans' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Plans ({plans.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView('memberships')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              subView === 'memberships' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Assigned Memberships ({memberships.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenImport('membership_plans')}
            className="h-9 px-3 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Plans
          </button>
          {isOrgOwner && (
            <button
              type="button"
              onClick={openAddPlan}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Plan
            </button>
          )}
          <button
            type="button"
            onClick={openAssign}
            disabled={snapshot.members.length === 0 || activePlans.length === 0}
            className="h-9 px-3.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <CreditCard className="w-3.5 h-3.5" />
            Assign Plan
          </button>
        </div>
      </div>

      {subView === 'plans' ? (
        plans.length === 0 ? (
          <EmptyStateCard
            icon={CreditCard}
            title="No membership plans yet"
            description="Create your monthly, quarterly, or annual gym packages — or upload them from Excel."
            primaryAction={
              isOrgOwner ? (
                <button
                  type="button"
                  onClick={openAddPlan}
                  className="h-9 px-4 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Create First Plan
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {plans.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-display text-sm font-semibold text-slate-900">{p.name}</h4>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {branchById.get(p.branchId)?.name ?? 'Branch'} · {p.durationType}
                      </div>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="mt-3 font-display text-2xl font-bold text-slate-900 tabular-nums">
                    {formatInr(p.priceInr)}
                  </div>
                  <div className="text-xs text-slate-500">{p.durationDays} days validity</div>
                </div>
                {isOrgOwner && (
                  <button
                    type="button"
                    onClick={() => openEditPlan(p)}
                    className="h-8 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    Edit Plan
                  </button>
                )}
              </div>
            ))}
          </div>
        )
      ) : memberships.length === 0 ? (
        <EmptyStateCard
          icon={CreditCard}
          title="No memberships assigned yet"
          description="Assign an active plan to a member to track expiry dates, paid amounts, and dues."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Validity</th>
                  <th className="py-3 px-4">Total / Paid / Due</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {memberships.map((ms) => (
                  <tr key={ms.id}>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {memberById.get(ms.memberId)?.fullName ?? 'Member'}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {planById.get(ms.planId)?.name ?? 'Plan'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {formatShortDate(ms.startDate)} – {formatShortDate(ms.endDate)}
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums">
                      <span className="font-semibold text-slate-900">{formatInr(ms.totalInr)}</span>
                      <span className="text-emerald-700 ml-2">Paid {formatInr(ms.paidInr)}</span>
                      {ms.dueInr > 0 && (
                        <span className="text-rose-700 ml-2">Due {formatInr(ms.dueInr)}</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={ms.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {ms.status === 'ACTIVE' && (
                        <button
                          type="button"
                          onClick={() =>
                            void updateMembershipStatus(organizationId, ms.id, {
                              status: 'FROZEN',
                              paidInr: ms.paidInr,
                              totalInr: ms.totalInr,
                            }).then(() => {
                              onNotify('Membership frozen.');
                              return onRefresh();
                            })
                          }
                          className="text-xs font-medium text-sky-700 hover:underline cursor-pointer"
                        >
                          Freeze
                        </button>
                      )}
                      {ms.status === 'FROZEN' && (
                        <button
                          type="button"
                          onClick={() =>
                            void updateMembershipStatus(organizationId, ms.id, {
                              status: 'ACTIVE',
                              paidInr: ms.paidInr,
                              totalInr: ms.totalInr,
                            }).then(() => {
                              onNotify('Membership resumed.');
                              return onRefresh();
                            })
                          }
                          className="text-xs font-medium text-emerald-700 hover:underline cursor-pointer"
                        >
                          Resume
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showPlanModal && (
        <LiveModal
          title={editingPlan ? 'Edit Membership Plan' : 'Create Membership Plan'}
          onClose={() => setShowPlanModal(false)}
        >
          <form onSubmit={(e) => void handleSavePlan(e)} className="space-y-3.5">
            {formError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Plan Name *</label>
              <input
                required
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                placeholder="e.g. Quarterly Strength & Cardio"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Branch *</label>
                <select
                  value={planBranchId}
                  disabled={Boolean(editingPlan)}
                  onChange={(e) => setPlanBranchId(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                >
                  {snapshot.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
                <select
                  value={durationType}
                  disabled={Boolean(editingPlan)}
                  onChange={(e) => setDurationType(e.target.value as PlanDurationType)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                >
                  {DURATION_TYPES.map((dt) => (
                    <option key={dt} value={dt}>
                      {dt.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Days *</label>
                <input
                  required
                  type="number"
                  min={1}
                  max={3650}
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Price (INR) *</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={priceInr}
                  onChange={(e) => setPriceInr(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
            </div>
            {editingPlan && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={planStatus}
                  onChange={(e) => setPlanStatus(e.target.value as 'ACTIVE' | 'ARCHIVED')}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>
            )}
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPlanModal(false)}
                className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Plan'}
              </button>
            </div>
          </form>
        </LiveModal>
      )}

      {showAssignModal && (
        <LiveModal
          title="Assign Membership Plan"
          subtitle="Optionally generates an invoice and records the initial payment."
          onClose={() => setShowAssignModal(false)}
        >
          <form onSubmit={(e) => void handleAssign(e)} className="space-y-3.5">
            {formError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Member *</label>
              <select
                value={assignMemberId}
                onChange={(e) => setAssignMemberId(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
              >
                {snapshot.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} ({m.memberCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Plan *</label>
              <select
                value={assignPlanId}
                onChange={(e) => {
                  const id = e.target.value;
                  setAssignPlanId(id);
                  const found = planById.get(id);
                  if (found) setAssignPaidInr(String(found.priceInr));
                }}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
              >
                {activePlans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatInr(p.priceInr)} ({p.durationDays}d)
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
                <input
                  type="date"
                  value={assignStartDate}
                  onChange={(e) => setAssignStartDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Amount Paid Now (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={assignPaidInr}
                  onChange={(e) => setAssignPaidInr(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={assignCreateInvoice}
                  onChange={(e) => setAssignCreateInvoice(e.target.checked)}
                />
                Create invoice & payment entry
              </label>
              <select
                value={assignMode}
                onChange={(e) => setAssignMode(e.target.value as PaymentMode)}
                className="h-8 px-2 rounded-md border border-slate-200 bg-white text-xs"
              >
                {PAYMENT_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAssignModal(false)}
                className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Assigning...' : 'Assign Plan'}
              </button>
            </div>
          </form>
        </LiveModal>
      )}
    </div>
  );
}
