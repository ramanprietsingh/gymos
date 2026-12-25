import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2, UserPlus, X } from 'lucide-react';
import {
  filterByBranch,
  type DemoBranchId,
  type DemoLead,
  type DemoLeadStage,
} from '../../../data/previewDemoData.ts';
import { useDemoSandbox } from '../../../context/DemoSandboxContext.tsx';

interface PreviewLeadsProps {
  branchFilter: DemoBranchId;
}

const STAGES: DemoLeadStage[] = [
  'New',
  'Contacted',
  'Interested',
  'Trial Scheduled',
  'Trial Completed',
  'Negotiation',
  'Converted',
  'Lost',
];

const SOURCES: DemoLead['source'][] = [
  'Walk-in',
  'Instagram',
  'Google Maps',
  'Member Referral',
  'Website',
];

export function PreviewLeads({ branchFilter }: PreviewLeadsProps) {
  const { state, createLead, editLead, convertLead, removeLead } = useDemoSandbox();

  const [viewMode, setViewMode] = useState<'pipeline' | 'table'>('pipeline');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'ALL' | DemoLeadStage>('ALL');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Add lead form state
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newBranchId, setNewBranchId] = useState(state.branches[0]?.id || 'branch_indiranagar');
  const [newSource, setNewSource] = useState<DemoLead['source']>('Walk-in');
  const [newPlan, setNewPlan] = useState(state.plans[2]?.name || 'Monthly All-Access');
  const [newStatus, setNewStatus] = useState<DemoLeadStage>('New');
  const [newFollowUp, setNewFollowUp] = useState('2026-12-10');
  const [newNotes, setNewNotes] = useState('');

  // Edit lead modal state
  const selectedLead = useMemo(
    () => state.leads.find((l) => l.id === selectedLeadId) || null,
    [state.leads, selectedLeadId]
  );
  const [editStage, setEditStage] = useState<DemoLeadStage>('New');
  const [editFollowUp, setEditFollowUp] = useState('');
  const [editStaff, setEditStaff] = useState('');
  const [editActivityNote, setEditActivityNote] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [leadError, setLeadError] = useState<string | null>(null);

  const openLeadModal = (l: DemoLead) => {
    setLeadError(null);
    setSelectedLeadId(l.id);
    setEditStage(l.status);
    setEditFollowUp(l.followUpDate);
    setEditStaff(l.assignedStaff);
    setEditActivityNote('');
    setConfirmDeleteId(null);
  };

  const leads = filterByBranch(state.leads, branchFilter).filter((l) => {
    if (stageFilter !== 'ALL' && l.status !== stageFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      l.name.toLowerCase().includes(q) ||
      l.phone.toLowerCase().includes(q) ||
      l.source.toLowerCase().includes(q) ||
      l.interestedPlan.toLowerCase().includes(q)
    );
  });

  const convertedCount = leads.filter((l) => l.status === 'Converted').length;

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;
    setLeadError(null);
    try {
      createLead({
        name: newName,
        phone: newPhone,
        email: newEmail,
        branchId: newBranchId,
        source: newSource,
        interestedPlan: newPlan,
        status: newStatus,
        followUpDate: newFollowUp,
        assignedStaff: state.staff[0]?.name || 'Vikramaditya Rao',
        notes: newNotes,
      });
      setShowAddModal(false);
      setNewName('');
      setNewPhone('');
      setNewEmail('');
      setNewNotes('');
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : 'Unable to create lead.');
    }
  };

  const handleSaveLeadUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    setLeadError(null);
    try {
      editLead(selectedLead.id, {
        status: editStage,
        followUpDate: editFollowUp,
        assignedStaff: editStaff,
        activityNote: editActivityNote,
      });
      setEditActivityNote('');
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : 'Unable to update lead.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Summary & Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lead, phone, source..."
              className="w-full h-10 pl-9 pr-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <select
            aria-label="Filter by lead stage"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as 'ALL' | DemoLeadStage)}
            className="h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white text-slate-700"
          >
            <option value="ALL">All Stages ({leads.length})</option>
            {STAGES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('pipeline')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'pipeline' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Pipeline View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Table View
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="font-mono-tabular text-slate-600">
            {convertedCount} Converted · {leads.length > 0 ? Math.round((convertedCount / leads.length) * 100) : 0}% Rate
          </span>
          <button
            type="button"
            onClick={() => {
              setLeadError(null);
              setNewBranchId(branchFilter !== 'ALL' ? branchFilter : state.branches[0]?.id || 'branch_indiranagar');
              setShowAddModal(true);
            }}
            className="h-10 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Demo Lead</span>
          </button>
        </div>
      </div>

      {viewMode === 'pipeline' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {STAGES.map((stage) => {
            const stageLeads = leads.filter((l) => l.status === stage);
            return (
              <div key={stage} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-xs font-semibold text-slate-900">{stage}</span>
                  <span className="text-xs font-mono-tabular text-slate-500">{stageLeads.length}</span>
                </div>
                {stageLeads.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No leads in stage</p>
                ) : (
                  <div className="space-y-2.5">
                    {stageLeads.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => openLeadModal(l)}
                        className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 transition-colors cursor-pointer"
                      >
                        <div className="text-sm font-medium text-slate-900">{l.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{l.interestedPlan}</div>
                        <div className="text-[11px] font-mono-tabular text-slate-500 mt-1.5">
                          {l.source} · {l.branchName} · Due {l.followUpDate}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Lead</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Interested Plan</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Assigned Staff</th>
                  <th className="py-3 px-4">Follow-Up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leads.map((l) => (
                  <tr
                    key={l.id}
                    onClick={() => openLeadModal(l)}
                    className="hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{l.name}</div>
                      <div className="text-xs font-mono-tabular text-slate-500">{l.phone}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{l.source}</td>
                    <td className="py-3 px-4 text-xs text-slate-700">{l.interestedPlan}</td>
                    <td className="py-3 px-4 text-xs font-semibold text-blue-700">{l.status}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{l.assignedStaff}</td>
                    <td className="py-3 px-4 text-xs font-mono-tabular text-slate-600">{l.followUpDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Lead Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form
            onSubmit={handleAddSubmit}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">Add Demo Lead</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Name *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Arjun Dev"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Phone *</label>
                <input
                  type="tel"
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="+91 99123 45678"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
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
                <label className="block font-medium text-slate-700 mb-1">Lead Source</label>
                <select
                  value={newSource}
                  onChange={(e) => setNewSource(e.target.value as DemoLead['source'])}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {SOURCES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Interested Plan</label>
                <select
                  value={newPlan}
                  onChange={(e) => setNewPlan(e.target.value)}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {state.plans.map((p) => (
                    <option key={p.id} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Initial Stage</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as DemoLeadStage)}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {STAGES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Follow-Up Date</label>
                <input
                  type="date"
                  value={newFollowUp}
                  onChange={(e) => setNewFollowUp(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="lead@demo.local"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Goal, preferred workout slot..."
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddModal(false)} className="h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                Create Lead
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lead Detail & Status Update Modal */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 overflow-y-auto">
          <form
            onSubmit={handleSaveLeadUpdate}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4 my-8"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">{selectedLead.name}</h3>
                <p className="text-xs text-slate-500">
                  {selectedLead.source} · {selectedLead.branchName} · {selectedLead.phone}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedLeadId(null)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {leadError && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {leadError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Pipeline Stage</label>
                <select
                  value={editStage}
                  onChange={(e) => setEditStage(e.target.value as DemoLeadStage)}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {STAGES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Next Follow-Up Date</label>
                <input
                  type="date"
                  value={editFollowUp}
                  onChange={(e) => setEditFollowUp(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Assigned Staff</label>
                <select
                  value={editStaff}
                  onChange={(e) => setEditStaff(e.target.value)}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {state.staff.map((s) => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Log Follow-Up Activity Note</label>
                <input
                  type="text"
                  value={editActivityNote}
                  onChange={(e) => setEditActivityNote(e.target.value)}
                  placeholder="Call outcome, trial feedback..."
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="space-y-2 max-h-40 overflow-y-auto">
              <div className="text-xs font-semibold text-slate-900">Follow-Up Activity History</div>
              {selectedLead.activities.map((a, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex justify-between gap-2">
                  <span>{a.summary}</span>
                  <span className="font-mono text-slate-500 shrink-0">{a.date}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
              {confirmDeleteId === selectedLead.id ? (
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      removeLead(selectedLead.id);
                      setSelectedLeadId(null);
                    }}
                    className="h-8 px-3 rounded-lg bg-red-600 text-white font-semibold cursor-pointer"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="h-8 px-2.5 rounded-lg border border-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(selectedLead.id)}
                  className="h-9 px-3 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}

              <div className="flex items-center gap-2">
                {selectedLead.status !== 'Converted' && !selectedLead.convertedMemberId ? (
                  <button
                    type="button"
                    onClick={() => {
                      setLeadError(null);
                      try {
                        convertLead(selectedLead.id);
                        setSelectedLeadId(null);
                      } catch (err) {
                        setLeadError(err instanceof Error ? err.message : 'Unable to convert lead.');
                      }
                    }}
                    className="h-9 px-3 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Convert to Member
                  </button>
                ) : (
                  <span className="text-xs font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg">
                    Linked Member: {state.members.find((m) => m.id === selectedLead.convertedMemberId)?.memberCode || 'Converted'}
                  </span>
                )}
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Update Lead
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
