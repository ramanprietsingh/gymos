import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  filterByBranch,
  type DemoBranchId,
  type DemoMember,
  type DemoMemberStatus,
} from '../../../data/previewDemoData.ts';
import { collectMemberPaymentTransactions } from '../../../domain/syncEngine.ts';
import { useDemoSandbox } from '../../../context/DemoSandboxContext.tsx';

interface PreviewMembersProps {
  branchFilter: DemoBranchId;
}

type SortKey = 'fullName' | 'joiningDate' | 'expiryDate' | 'pendingDueInr';

export function PreviewMembers({ branchFilter }: PreviewMembersProps) {
  const { state, createMember, editMember, removeMember, runSampleCsvImport } = useDemoSandbox();

  const [search, setSearch] = useState('');
  const [rosterView, setRosterView] = useState<'active' | 'archived'>('active');
  const [statusFilter, setStatusFilter] = useState<'ALL' | DemoMemberStatus>('ALL');
  const [joinMonthFilter, setJoinMonthFilter] = useState('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('fullName');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [profileTab, setProfileTab] = useState<'overview' | 'payments' | 'attendance' | 'documents'>('overview');
  const [showImportPreview, setShowImportPreview] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  // Add Member form state
  const defaultBranchId =
    branchFilter !== 'ALL' ? branchFilter : state.branches[0]?.id || 'branch_indiranagar';
  const activePlans = state.plans.filter((p) => !p.isArchived);
  const defaultPlan = activePlans[2] || activePlans[0] || state.plans[0];

  const [newName, setNewName] = useState('');
  const [newMobile, setNewMobile] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newGender, setNewGender] = useState<'Male' | 'Female'>('Male');
  const [newDob, setNewDob] = useState('1995-06-15');
  const [newBranchId, setNewBranchId] = useState(defaultBranchId);
  const [newPlanId, setNewPlanId] = useState(defaultPlan?.id || '');
  const [newStartDate, setNewStartDate] = useState('2026-12-09');
  const [newPaidAmount, setNewPaidAmount] = useState(String(defaultPlan?.priceInr || 3200));
  const [newGoal, setNewGoal] = useState('Strength & Hypertrophy');
  const [newAddress, setNewAddress] = useState('');
  const [newEmergencyName, setNewEmergencyName] = useState('');
  const [newEmergencyPhone, setNewEmergencyPhone] = useState('');
  const [newNote, setNewNote] = useState('');

  // Edit Drawer form state
  const selectedMember = useMemo(
    () =>
      state.members.find((m) => m.id === selectedMemberId) ||
      (state.archivedMembers ?? []).find((m) => m.id === selectedMemberId) ||
      null,
    [state.members, state.archivedMembers, selectedMemberId]
  );

  const [editDraft, setEditDraft] = useState<{
    fullName: string;
    mobile: string;
    email: string;
    branchId: string;
    status: DemoMemberStatus;
    fitnessGoal: string;
    address: string;
    expiryDate: string;
    newNote: string;
  } | null>(null);

  const openMemberDrawer = (m: DemoMember) => {
    setSelectedMemberId(m.id);
    setProfileTab('overview');
    setConfirmDeleteId(null);
    setEditError(null);
    setEditDraft({
      fullName: m.fullName,
      mobile: m.mobile,
      email: m.email,
      branchId: m.branchId,
      status: m.status,
      fitnessGoal: m.fitnessGoal,
      address: m.address,
      expiryDate: m.expiryDate,
      newNote: '',
    });
  };

  const pageSize = 10;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const basePool =
      rosterView === 'archived' ? state.archivedMembers ?? [] : state.members;
    const list = filterByBranch(basePool, branchFilter).filter((m) => {
      if (rosterView === 'active' && statusFilter !== 'ALL' && m.status !== statusFilter) {
        return false;
      }
      if (joinMonthFilter !== 'ALL' && !m.joiningDate.startsWith(joinMonthFilter)) return false;
      if (q) {
        return (
          m.fullName.toLowerCase().includes(q) ||
          m.memberCode.toLowerCase().includes(q) ||
          m.mobile.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.planName.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortAsc ? valA - valB : valB - valA;
      }
      return sortAsc
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [state.members, state.archivedMembers, rosterView, branchFilter, search, statusFilter, joinMonthFilter, sortKey, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const statusColor = (s: DemoMemberStatus) => {
    if (s === 'Active') return 'text-emerald-700';
    if (s === 'Expiring Soon') return 'text-amber-700';
    if (s === 'Expired' || s === 'Cancelled') return 'text-red-700';
    return 'text-blue-700';
  };

  const handleOpenAddModal = () => {
    const bId = branchFilter !== 'ALL' ? branchFilter : state.branches[0]?.id || '';
    const availablePlans = state.plans.filter((pl) => !pl.isArchived);
    const p = availablePlans[2] || availablePlans[0] || state.plans[0];
    setNewBranchId(bId);
    setNewPlanId(p?.id || '');
    setNewPaidAmount(String(p?.priceInr || 3200));
    setNewName('');
    setNewMobile('');
    setNewEmail('');
    setNewAddress('');
    setNewEmergencyName('');
    setNewEmergencyPhone('');
    setNewNote('');
    setFormError(null);
    setShowAddModal(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!newName.trim() || !newMobile.trim()) {
      setFormError('Full name and mobile number are required.');
      return;
    }
    try {
      createMember({
        fullName: newName,
        mobile: newMobile,
        email: newEmail,
        gender: newGender,
        dateOfBirth: newDob,
        branchId: newBranchId,
        planId: newPlanId,
        startDate: newStartDate,
        paidAmountInr: Number(newPaidAmount) || 0,
        fitnessGoal: newGoal,
        bloodGroup: 'O+',
        address: newAddress,
        emergencyContactName: newEmergencyName,
        emergencyContactPhone: newEmergencyPhone,
        paymentMethod: 'UPI',
        note: newNote,
      });
      setShowAddModal(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to add demo member.');
    }
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember || !editDraft || selectedMember.isArchived) return;
    setEditError(null);
    try {
      editMember(selectedMember.id, {
        fullName: editDraft.fullName,
        mobile: editDraft.mobile,
        email: editDraft.email,
        branchId: editDraft.branchId,
        status: editDraft.status,
        fitnessGoal: editDraft.fitnessGoal,
        address: editDraft.address,
        expiryDate: editDraft.expiryDate,
        newNote: editDraft.newNote,
      });
      setEditDraft({ ...editDraft, newNote: '' });
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Unable to save member changes.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, ID, phone, email..."
              className="w-full h-10 pl-9 pr-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            aria-label="Filter by membership status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'ALL' | DemoMemberStatus);
              setPage(1);
            }}
            className="h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white text-slate-700"
          >
            <option value="ALL">All Statuses ({filterByBranch(state.members, branchFilter).length})</option>
            <option value="Active">Active</option>
            <option value="Expiring Soon">Expiring Soon</option>
            <option value="Expired">Expired</option>
            <option value="Frozen">Frozen</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <select
            aria-label="Filter by joining month"
            value={joinMonthFilter}
            onChange={(e) => {
              setJoinMonthFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white text-slate-700"
          >
            <option value="ALL">All Joining Dates</option>
            <option value="2026-12">Joined Dec 2026</option>
            <option value="2026-09">Joined Sep 2026</option>
            <option value="2026-08">Joined Aug 2026</option>
            <option value="2026-07">Joined Jul 2026</option>
            <option value="2026-06">Joined Jun 2026</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowImportPreview(true)}
            className="h-10 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-slate-500" />
            <span>CSV Import Sandbox</span>
          </button>
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="h-10 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Demo Member</span>
          </button>
        </div>
      </div>

      {/* Directory Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => {
                  setRosterView('active');
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                  rosterView === 'active' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Active Directory ({filterByBranch(state.members, branchFilter).length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setRosterView('archived');
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                  rosterView === 'archived' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Archived ({filterByBranch(state.archivedMembers ?? [], branchFilter).length})
              </button>
            </div>
            <span>
              Showing <strong className="text-slate-800">{filtered.length}</strong> records
            </span>
          </div>
          <span className="font-mono">Archive preserves invoices & ledgers</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">
                  <button type="button" onClick={() => toggleSort('fullName')} className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer">
                    <span>Member</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Plan & Branch</th>
                <th className="py-3 px-4">
                  <button type="button" onClick={() => toggleSort('joiningDate')} className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer">
                    <span>Joined</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button type="button" onClick={() => toggleSort('expiryDate')} className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer">
                    <span>Expiry</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">
                  <button type="button" onClick={() => toggleSort('pendingDueInr')} className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer">
                    <span>Dues</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.map((m) => (
                <tr
                  key={m.id}
                  onClick={() => openMemberDrawer(m)}
                  className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                        {m.initials}
                      </div>
                      <div>
                        <div className="font-medium text-slate-900">{m.fullName}</div>
                        <div className="text-xs font-mono text-slate-500">{m.memberCode}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-mono-tabular text-xs text-slate-700">{m.mobile}</div>
                    <div className="text-xs text-slate-500 truncate max-w-[180px]">{m.email}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-slate-800">{m.planName}</div>
                    <div className="text-xs text-slate-500">{m.branchName}</div>
                  </td>
                  <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600">{m.joiningDate}</td>
                  <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600">{m.expiryDate}</td>
                  <td className={`py-3 px-4 text-xs font-semibold ${statusColor(m.status)}`}>
                    {m.status}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-slate-900">
                    {m.pendingDueInr > 0 ? `₹${m.pendingDueInr.toLocaleString('en-IN')}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span className="font-mono-tabular">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 px-2.5 rounded-md border border-slate-200 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 px-2.5 rounded-md border border-slate-200 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Add Demo Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 overflow-y-auto">
          <form
            onSubmit={handleCreateSubmit}
            className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 space-y-4 my-8"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Add Demo Member (Sandbox Only)
                </h3>
                <p className="text-xs text-slate-500">
                  Creates member + simulated GST invoice locally in browser storage.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Kabir Malhotra"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={newMobile}
                  onChange={(e) => setNewMobile(e.target.value)}
                  placeholder="+91 98450 99881"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="member@demo.gymos.local"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Gender & DOB</label>
                <div className="flex gap-2">
                  <select
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value as 'Male' | 'Female')}
                    className="h-9 px-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                  <input
                    type="date"
                    value={newDob}
                    onChange={(e) => setNewDob(e.target.value)}
                    className="flex-1 h-9 px-2 border border-slate-300 rounded-lg font-mono-tabular"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Branch</label>
                <select
                  value={newBranchId}
                  onChange={(e) => setNewBranchId(e.target.value)}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {state.branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.shortName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Membership Plan</label>
                <select
                  value={newPlanId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    setNewPlanId(pid);
                    const p = state.plans.find((pl) => pl.id === pid);
                    if (p) setNewPaidAmount(String(p.priceInr));
                  }}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {activePlans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (₹{p.priceInr.toLocaleString('en-IN')})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Start Date</label>
                <input
                  type="date"
                  value={newStartDate}
                  onChange={(e) => setNewStartDate(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Simulated Amount Paid (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={newPaidAmount}
                  onChange={(e) => setNewPaidAmount(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Fitness Goal</label>
                <input
                  type="text"
                  value={newGoal}
                  onChange={(e) => setNewGoal(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Emergency Contact</label>
                <input
                  type="text"
                  value={newEmergencyName}
                  onChange={(e) => setNewEmergencyName(e.target.value)}
                  placeholder="Contact Name"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-medium text-slate-700 mb-1">Address / Notes</label>
              <input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Optional trainer or reception note..."
                className="w-full h-9 px-3 border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                Create Demo Member
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 360-Degree Member Profile Drawer Modal with Live Edit & Delete */}
      {selectedMember && editDraft && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/55">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white w-full max-w-2xl h-full flex flex-col border-l border-slate-200 overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-slate-900 text-white font-semibold flex items-center justify-center shrink-0">
                  {selectedMember.initials}
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-slate-900 truncate">
                    {selectedMember.fullName}
                  </h2>
                  <p className="text-xs text-slate-500 font-mono">
                    {selectedMember.memberCode} · {selectedMember.branchName} · DEMO SANDBOX
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMemberId(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 pt-3 border-b border-slate-200 flex items-center gap-4 text-xs font-medium overflow-x-auto">
              {(['overview', 'payments', 'attendance', 'documents'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setProfileTab(tab)}
                  className={`pb-2.5 border-b-2 capitalize whitespace-nowrap cursor-pointer ${
                    profileTab === tab
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'overview' ? 'Edit Profile & Membership' : tab}
                </button>
              ))}
            </div>

            <div className="flex-1 p-6 overflow-y-auto space-y-5 text-sm">
              {profileTab === 'overview' && (
                <>
                  {editError && (
                    <div
                      role="alert"
                      className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
                    >
                      {editError}
                    </div>
                  )}
                  <fieldset disabled={Boolean(selectedMember.isArchived)} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={editDraft.fullName}
                        onChange={(e) => setEditDraft({ ...editDraft, fullName: e.target.value })}
                        className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Mobile</label>
                      <input
                        type="text"
                        required
                        value={editDraft.mobile}
                        onChange={(e) => setEditDraft({ ...editDraft, mobile: e.target.value })}
                        className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Email</label>
                      <input
                        type="email"
                        value={editDraft.email}
                        onChange={(e) => setEditDraft({ ...editDraft, email: e.target.value })}
                        className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Home Branch</label>
                      <select
                        value={editDraft.branchId}
                        onChange={(e) => setEditDraft({ ...editDraft, branchId: e.target.value })}
                        className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                      >
                        {state.branches.map((b) => (
                          <option key={b.id} value={b.id}>{b.shortName}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Status</label>
                      <select
                        value={editDraft.status}
                        onChange={(e) => setEditDraft({ ...editDraft, status: e.target.value as DemoMemberStatus })}
                        className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Active">Active</option>
                        <option value="Expiring Soon">Expiring Soon</option>
                        <option value="Expired">Expired</option>
                        <option value="Frozen">Frozen</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Expiry Date</label>
                      <input
                        type="date"
                        value={editDraft.expiryDate}
                        onChange={(e) => setEditDraft({ ...editDraft, expiryDate: e.target.value })}
                        className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Fitness Goal</label>
                      <input
                        type="text"
                        value={editDraft.fitnessGoal}
                        onChange={(e) => setEditDraft({ ...editDraft, fitnessGoal: e.target.value })}
                        className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Address</label>
                      <input
                        type="text"
                        value={editDraft.address}
                        onChange={(e) => setEditDraft({ ...editDraft, address: e.target.value })}
                        className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="text-xs">
                    <label className="block font-medium text-slate-700 mb-1">Append New Timeline Note</label>
                    <input
                      type="text"
                      value={editDraft.newNote}
                      onChange={(e) => setEditDraft({ ...editDraft, newNote: e.target.value })}
                      placeholder="Type a coaching or reception note to append on save..."
                      className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                    />
                  </div>
                  </fieldset>

                  <div className="border border-slate-200 rounded-lg p-4 space-y-2">
                    <div className="text-xs font-semibold text-slate-900">Notes & Activity Timeline</div>
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {selectedMember.notes.map((n, i) => (
                        <li key={i}>• {n}</li>
                      ))}
                      <li>• Last Check-In: {selectedMember.lastCheckIn} ({selectedMember.totalVisits30d} visits in last 30 days)</li>
                    </ul>
                  </div>
                </>
              )}

              {profileTab === 'payments' && (
                <div className="space-y-3">
                  <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                    <span>Net Paid: <strong className="font-mono-tabular text-slate-900">₹{selectedMember.paidAmountInr.toLocaleString('en-IN')}</strong></span>
                    <span>Pending Due: <strong className="font-mono-tabular text-red-700">₹{selectedMember.pendingDueInr.toLocaleString('en-IN')}</strong></span>
                  </div>
                  {state.invoices.filter((i) => i.memberId === selectedMember.id).length > 0 ? (
                    state.invoices
                      .filter((i) => i.memberId === selectedMember.id)
                      .map((inv) => (
                        <div key={inv.id} className="p-4 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                          <div>
                            <div className="font-mono font-semibold text-slate-900">{inv.invoiceNumber}</div>
                            <div className="text-slate-500">{inv.issueDate} · {inv.paymentMethod}</div>
                          </div>
                          <div className="text-right font-mono-tabular">
                            <div className="font-semibold text-slate-900">₹{inv.totalAmountInr.toLocaleString('en-IN')}</div>
                            <div className="text-slate-500">{inv.status}</div>
                          </div>
                        </div>
                      ))
                  ) : (
                    <div className="p-4 rounded-lg border border-slate-200 text-xs text-slate-600">
                      Initial joining payment of ₹{selectedMember.paidAmountInr.toLocaleString('en-IN')} settled on {selectedMember.joiningDate}.
                    </div>
                  )}

                  {(() => {
                    const txList = collectMemberPaymentTransactions(state.invoices, selectedMember.id);
                    if (txList.length === 0) return null;
                    return (
                      <div className="space-y-2 pt-2">
                        <div className="text-xs font-semibold text-slate-800">Payment & Refund Ledger ({txList.length})</div>
                        {txList.map((tx) => (
                          <div key={tx.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                            <div>
                              <div className="font-mono font-medium text-slate-900">{tx.type} · {tx.referenceNo}</div>
                              <div className="text-slate-500">{tx.date} · {tx.method} · {tx.note}</div>
                            </div>
                            <span className={`font-mono-tabular font-semibold ${tx.type === 'REFUND' ? 'text-red-700' : 'text-emerald-700'}`}>
                              {tx.type === 'REFUND' ? '-' : '+'}₹{tx.amountInr.toLocaleString('en-IN')}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}

              {profileTab === 'attendance' && (
                <div className="space-y-2">
                  {state.attendance.filter((a) => a.memberId === selectedMember.id).length > 0 ? (
                    state.attendance
                      .filter((a) => a.memberId === selectedMember.id)
                      .map((a) => (
                        <div key={a.id} className="p-3.5 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                          <div>
                            <div className="font-medium text-slate-900">{a.date} · {a.entryTime} – {a.exitTime}</div>
                            <div className="text-slate-500">{a.method} · {a.deviceName} ({a.dataLabel})</div>
                          </div>
                          <span className="font-mono font-semibold text-slate-800">{a.status}</span>
                        </div>
                      ))
                  ) : (
                    <div className="p-4 rounded-lg border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-slate-400" />
                      <span>Last recorded check-in: {selectedMember.lastCheckIn} ({selectedMember.totalVisits30d} visits in 30 days).</span>
                    </div>
                  )}
                </div>
              )}

              {profileTab === 'documents' && (
                <div className="space-y-2">
                  {selectedMember.documents.map((doc) => (
                    <div key={doc.name} className="p-3.5 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-medium text-slate-900">{doc.name}</div>
                        <div className="text-slate-500">{doc.type} · Uploaded {doc.uploadedAt}</div>
                      </div>
                      <span className="text-slate-500 font-mono">Sandbox File</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              {selectedMember.isArchived ? (
                <span className="text-xs font-mono text-slate-600">
                  Archived on {selectedMember.archivedAt} (invoices & ledgers preserved)
                </span>
              ) : confirmDeleteId === selectedMember.id ? (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-red-700 font-medium">Archive member (keep invoices)?</span>
                  <button
                    type="button"
                    onClick={() => {
                      removeMember(selectedMember.id);
                      setSelectedMemberId(null);
                    }}
                    className="h-8 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold cursor-pointer"
                  >
                    Confirm Archive
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="h-8 px-2.5 rounded-lg border border-slate-300 text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(selectedMember.id)}
                  className="h-9 px-3 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Archive / Remove Member</span>
                </button>
              )}

              {!selectedMember.isArchived && (
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Save Changes
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* CSV Import & Duplicate Detection Sandbox Modal */}
      {showImportPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Excel / CSV Migration Assistant (Demo Sandbox)
              </h3>
              <button type="button" onClick={() => setShowImportPreview(false)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Test bulk CSV ingestion with automatic duplicate phone detection directly inside your Demo Sandbox. Production Firestore remains completely isolated.
            </p>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5 font-mono-tabular">
              <div>Sample File: apex_members_sample_batch.csv (3 new rows)</div>
              <div>Duplicate Phone Guard: Enabled</div>
              <div>Target Branch: {branchFilter === 'ALL' ? state.branches[0]?.shortName : state.branches.find((b) => b.id === branchFilter)?.shortName}</div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImportPreview(false)}
                className="h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  runSampleCsvImport(branchFilter === 'ALL' ? state.branches[0]?.id || 'branch_indiranagar' : branchFilter);
                  setShowImportPreview(false);
                }}
                className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                Import 3 Sample Rows to Sandbox
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
