import React, { useMemo, useState } from 'react';
import { AlertCircle, Calendar, CheckCircle2, Pencil, Plus, Receipt, Trash2, UserPlus, Wrench, X } from 'lucide-react';
import {
  filterByBranch,
  type DemoBranchId,
  type DemoEquipment,
  type DemoGymClass,
  type DemoStaff,
} from '../../../data/previewDemoData.ts';
import { useDemoSandbox } from '../../../context/DemoSandboxContext.tsx';

export function PreviewStaff({ branchFilter }: { branchFilter: DemoBranchId }) {
  const { state, createStaff, editStaff, removeStaff } = useDemoSandbox();

  const [roleTab, setRoleTab] = useState<'all' | 'trainers'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('Personal Trainer');
  const [isTrainer, setIsTrainer] = useState(true);
  const [specialization, setSpecialization] = useState('Strength & Conditioning');
  const [branchId, setBranchId] = useState(state.branches[0]?.id || 'branch_indiranagar');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [salary, setSalary] = useState('32000');
  const [salaryChangeReason, setSalaryChangeReason] = useState('');
  const [staffStatus, setStaffStatus] = useState<'Active' | 'On Leave' | 'Inactive'>('Active');
  const [staffError, setStaffError] = useState<string | null>(null);

  const staff = filterByBranch(state.staff, branchFilter).filter((s) =>
    roleTab === 'trainers' ? s.isTrainer : true
  );
  const editingStaff = editingId ? state.staff.find((s) => s.id === editingId) : undefined;

  const openAdd = () => {
    setStaffError(null);
    setEditingId(null);
    setName('');
    setDesignation('Personal Trainer');
    setIsTrainer(true);
    setSpecialization('Strength & Conditioning');
    setBranchId(branchFilter !== 'ALL' ? branchFilter : state.branches[0]?.id || '');
    setPhone('');
    setEmail('');
    setSalary('32000');
    setSalaryChangeReason('');
    setStaffStatus('Active');
    setModalOpen(true);
  };

  const openEdit = (st: DemoStaff) => {
    setStaffError(null);
    setEditingId(st.id);
    setName(st.name);
    setDesignation(st.designation);
    setIsTrainer(st.isTrainer);
    setSpecialization(st.specialization || '');
    setBranchId(st.branchId);
    setPhone(st.phone);
    setEmail(st.email);
    setSalary(String(st.monthlySalaryPreviewInr));
    setSalaryChangeReason('');
    setStaffStatus(st.status ?? 'Active');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !designation.trim()) return;
    setStaffError(null);
    const payload = {
      name,
      designation,
      isTrainer,
      specialization,
      branchId,
      phone,
      email,
      monthlySalaryPreviewInr: Number(salary) || 0,
      status: staffStatus,
      ...(editingId && salaryChangeReason.trim()
        ? { salaryChangeReason: salaryChangeReason.trim() }
        : {}),
    };
    try {
      if (editingId) {
        editStaff(editingId, payload);
      } else {
        createStaff(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setStaffError(err instanceof Error ? err.message : 'Unable to save staff record.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setRoleTab('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              roleTab === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            All Staff ({filterByBranch(state.staff, branchFilter).length})
          </button>
          <button
            type="button"
            onClick={() => setRoleTab('trainers')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              roleTab === 'trainers' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Trainers ({filterByBranch(state.staff, branchFilter).filter((s) => s.isTrainer).length})
          </button>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Staff / Trainer</span>
        </button>
      </div>

      <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900">
        Payroll &amp; Roster Sync: Salary or status changes automatically update pending <strong>Unpaid</strong> payroll vouchers (marking staff <strong>Inactive</strong> waives future unpaid payroll), while settled <strong>Paid</strong> salary transactions remain untouched. Trainer edits sync across Classes, PT Sessions, and Leads.
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Staff Member</th>
                <th className="py-3 px-4">Designation & Specialization</th>
                <th className="py-3 px-4">Branch</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Attendance / Leaves</th>
                <th className="py-3 px-4 text-right">Salary Preview</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staff.map((st) => {
                const currentStatus = st.status ?? 'Active';
                return (
                <tr key={st.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{st.name}</div>
                    <div className="text-xs font-mono text-slate-500">{st.empCode} · {st.phone}</div>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <div className="font-medium text-slate-800">{st.designation}</div>
                    <div className="text-slate-500">
                      {st.isTrainer ? `${st.specialization} · ${st.activePtClients ?? 0} PT clients` : `Joined ${st.joiningDate}`}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">{st.branchName}</td>
                  <td className="py-3 px-4 text-xs">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-md font-medium ${
                        currentStatus === 'Active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : currentStatus === 'On Leave'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {currentStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs font-mono-tabular text-slate-600">
                    {st.attendanceDaysThisMonth}d present · {st.leavesTaken} leave
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-slate-900">
                    ₹{st.monthlySalaryPreviewInr.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => openEdit(st)}
                        className="px-2 py-1 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        Edit
                      </button>
                      {confirmDeleteId === st.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            removeStaff(st.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-1 rounded-md bg-red-600 text-white font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(st.id)}
                          className="px-2 py-1 rounded-md border border-red-200 text-red-700 hover:bg-red-50 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                {editingId ? 'Edit Demo Staff / Trainer' : 'Add Demo Staff / Trainer'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Coach Tanya Rao"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Designation *</label>
                <input
                  type="text"
                  required
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Role Type</label>
                <select
                  value={isTrainer ? 'trainer' : 'staff'}
                  onChange={(e) => setIsTrainer(e.target.value === 'trainer')}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="trainer">Coach / Personal Trainer</option>
                  <option value="staff">Operations / Front Desk Staff</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Branch</label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {state.branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.shortName}</option>
                  ))}
                </select>
              </div>
              {isTrainer && (
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Specialization</label>
                  <input
                    type="text"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                  />
                </div>
              )}
              <div>
                <label className="block font-medium text-slate-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98450 00000"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Monthly Salary Preview (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={salary}
                  onChange={(e) => setSalary(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Staff Status</label>
                <select
                  value={staffStatus}
                  onChange={(e) => setStaffStatus(e.target.value as 'Active' | 'On Leave' | 'Inactive')}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Inactive">Inactive (Waives future unpaid payroll)</option>
                </select>
              </div>
              {editingId && (
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">
                    Salary Revision Reason (Optional)
                  </label>
                  <input
                    type="text"
                    value={salaryChangeReason}
                    onChange={(e) => setSalaryChangeReason(e.target.value)}
                    placeholder="e.g., Role restructure or monthly cycle revision"
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                  />
                </div>
              )}
            </div>
            {staffError && (
              <div role="alert" className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {staffError}
              </div>
            )}
            {editingStaff?.salaryHistory && editingStaff.salaryHistory.length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                  Salary Change History ({editingStaff.salaryHistory.length})
                </div>
                <div className="max-h-28 overflow-y-auto space-y-1 text-[11px] text-slate-700">
                  {editingStaff.salaryHistory.map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between gap-2 border-b border-slate-200/70 last:border-b-0 pb-1 last:pb-0">
                      <span className="truncate">{entry.reason}</span>
                      <span className="font-mono-tabular shrink-0 text-slate-900 font-medium">
                        ₹{entry.previousSalaryInr.toLocaleString('en-IN')} → ₹{entry.newSalaryInr.toLocaleString('en-IN')} ({entry.date})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                {editingId ? 'Save Changes' : 'Add Staff'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

const CLASS_CATEGORIES: DemoGymClass['category'][] = [
  'Yoga',
  'Zumba',
  'Strength Training',
  'Cardio',
  'Group Class',
];

export function PreviewClasses({ branchFilter }: { branchFilter: DemoBranchId }) {
  const {
    state,
    createClass,
    editClass,
    bookClassMember,
    cancelClassBookingMember,
    removeClass,
    createPtSession,
    completePtSession,
  } = useDemoSandbox();

  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [ptModalOpen, setPtModalOpen] = useState(false);
  const [bookingClassId, setBookingClassId] = useState<string | null>(null);
  const [bookingMemberId, setBookingMemberId] = useState(state.members[0]?.id || '');
  const [classError, setClassError] = useState<string | null>(null);

  const firstTrainer = state.staff.find((s) => s.isTrainer);

  // Class form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DemoGymClass['category']>('Strength Training');
  const [trainerId, setTrainerId] = useState(firstTrainer?.id || '');
  const [trainerName, setTrainerName] = useState(firstTrainer?.name || 'Coach Arjun Nair');
  const [branchId, setBranchId] = useState(state.branches[0]?.id || 'branch_indiranagar');
  const [daySchedule, setDaySchedule] = useState('Mon · Wed · Fri');
  const [timeSlot, setTimeSlot] = useState('06:30 PM – 07:30 PM');
  const [capacity, setCapacity] = useState('16');

  // PT form
  const [ptMember, setPtMember] = useState(state.members[0]?.fullName || '');
  const [ptTrainer, setPtTrainer] = useState(firstTrainer?.name || 'Coach Arjun Nair');
  const [ptPackage, setPtPackage] = useState('PT 12-Session Starter');
  const [ptTotal, setPtTotal] = useState('12');

  const classes = filterByBranch(state.classes, branchFilter);
  const ptSessions = filterByBranch(state.ptSessions, branchFilter);
  const trainers = state.staff.filter((s) => s.isTrainer);

  const openAddClass = () => {
    setEditingClassId(null);
    setTitle('');
    setCategory('Strength Training');
    const tr = trainers[0];
    setTrainerId(tr?.id || '');
    setTrainerName(tr?.name || 'Coach Arjun Nair');
    setBranchId(branchFilter !== 'ALL' ? branchFilter : state.branches[0]?.id || '');
    setDaySchedule('Mon · Wed · Fri');
    setTimeSlot('06:30 PM – 07:30 PM');
    setCapacity('16');
    setClassError(null);
    setClassModalOpen(true);
  };

  const openEditClass = (cls: DemoGymClass) => {
    const matchedTrainer =
      trainers.find((t) => t.id === cls.trainerId || t.name === cls.trainerName) || trainers[0];
    setEditingClassId(cls.id);
    setTitle(cls.title);
    setCategory(cls.category);
    setTrainerId(matchedTrainer?.id || cls.trainerId || '');
    setTrainerName(matchedTrainer?.name || cls.trainerName);
    setBranchId(cls.branchId);
    setDaySchedule(cls.daySchedule);
    setTimeSlot(cls.timeSlot);
    setCapacity(String(cls.capacity));
    setClassError(null);
    setClassModalOpen(true);
  };

  const handleClassSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setClassError(null);
    const payload = {
      title,
      category,
      trainerId: trainerId || undefined,
      trainerName,
      branchId,
      daySchedule,
      timeSlot,
      capacity: Number(capacity) || 15,
    };
    try {
      if (editingClassId) {
        editClass(editingClassId, payload);
      } else {
        createClass(payload);
      }
      setClassModalOpen(false);
      setEditingClassId(null);
      setTitle('');
    } catch (err) {
      setClassError(err instanceof Error ? err.message : 'Unable to save class.');
    }
  };

  const handlePtSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ptMember.trim()) return;
    createPtSession({
      memberName: ptMember,
      trainerName: ptTrainer,
      packageName: ptPackage,
      branchId: branchFilter !== 'ALL' ? branchFilter : state.branches[0]?.id || 'branch_indiranagar',
      totalSessions: Number(ptTotal) || 12,
      nextSessionDate: '2026-12-10 07:00 AM',
    });
    setPtModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setView('list')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              view === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Class Directory ({classes.length})
          </button>
          <button
            type="button"
            onClick={() => setView('calendar')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              view === 'calendar' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Weekly Timetable View
          </button>
        </div>

        <button
          type="button"
          onClick={openAddClass}
          className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Schedule Demo Class</span>
        </button>
      </div>

      {classError && (
        <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{classError}</span>
          </div>
          <button type="button" onClick={() => setClassError(null)} className="text-red-700 font-semibold cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {view === 'list' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {classes.map((cls) => {
            const confirmedBookings =
              Array.isArray(cls.bookings) && cls.bookings.length > 0
                ? cls.bookings.filter((b) => b.status === 'Confirmed')
                : [];
            return (
            <div key={cls.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-blue-700">{cls.category} · {cls.branchName}</div>
                  <h3 className="font-display text-base font-semibold text-slate-900">{cls.title}</h3>
                </div>
                <div className="text-right font-mono-tabular text-xs text-slate-700">
                  {cls.bookedCount} / {cls.capacity} booked
                </div>
              </div>
              <div className="text-xs text-slate-600 flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>{cls.daySchedule} · {cls.timeSlot} · {cls.trainerName}</span>
              </div>
              <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1.5">
                <div className="text-slate-500">Confirmed Bookings:</div>
                {confirmedBookings.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {confirmedBookings.map((b) => (
                      <span
                        key={b.id}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-800"
                      >
                        <span>{b.memberName}</span>
                        <button
                          type="button"
                          title={`Cancel ${b.memberName} booking`}
                          onClick={() => cancelClassBookingMember(cls.id, b.id)}
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : cls.bookedMembers.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {cls.bookedMembers.map((name) => (
                      <span
                        key={name}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-800"
                      >
                        <span>{name}</span>
                        <button
                          type="button"
                          title={`Cancel ${name} booking`}
                          onClick={() => cancelClassBookingMember(cls.id, name)}
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-slate-400">No bookings yet</div>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                {bookingClassId === cls.id ? (
                  <div className="flex items-center gap-1.5 flex-1">
                    <select
                      value={bookingMemberId}
                      onChange={(e) => setBookingMemberId(e.target.value)}
                      className="h-8 px-2 border border-slate-300 rounded-md bg-white flex-1"
                    >
                      {state.members.filter((m) => !m.isArchived).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.fullName} ({m.status})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setClassError(null);
                        const member = state.members.find((m) => m.id === bookingMemberId);
                        if (!member) return;
                        try {
                          bookClassMember(cls.id, member.fullName, member.id);
                          setBookingClassId(null);
                        } catch (err) {
                          setClassError(err instanceof Error ? err.message : 'Unable to book class.');
                        }
                      }}
                      className="h-8 px-2.5 rounded-md bg-blue-700 text-white font-semibold cursor-pointer"
                    >
                      Book
                    </button>
                    <button
                      type="button"
                      onClick={() => setBookingClassId(null)}
                      className="h-8 px-2 rounded-md border border-slate-200 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={cls.bookedCount >= cls.capacity}
                    onClick={() => {
                      setClassError(null);
                      setBookingClassId(cls.id);
                      setBookingMemberId(state.members.find((m) => !m.isArchived)?.id || '');
                    }}
                    className="h-8 px-2.5 rounded-md border border-blue-200 text-blue-700 hover:bg-blue-50 disabled:opacity-40 font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <UserPlus className="w-3 h-3" />
                    Book Member
                  </button>
                )}

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditClass(cls)}
                    className="h-8 px-2.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => removeClass(cls.id)}
                    className="h-8 px-2.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </button>
                </div>
              </div>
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
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4">Time Slot</th>
                  <th className="py-3 px-4">Class & Category</th>
                  <th className="py-3 px-4">Trainer</th>
                  <th className="py-3 px-4 text-right">Occupancy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classes.map((cls) => (
                  <tr key={cls.id}>
                    <td className="py-3 px-4 text-xs font-medium text-slate-800">{cls.daySchedule}</td>
                    <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600">{cls.timeSlot}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{cls.title}</div>
                      <div className="text-xs text-slate-500">{cls.category} · {cls.branchName}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{cls.trainerName}</td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-xs text-slate-900">
                      {cls.bookedCount} / {cls.capacity}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Personal Training Packages & Session Tracker */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Personal Training Session History
          </h3>
          <button
            type="button"
            onClick={() => {
              setPtMember(state.members[0]?.fullName || '');
              setPtModalOpen(true);
            }}
            className="h-8 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add PT Package
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Trainer</th>
                <th className="py-3 px-4">Package</th>
                <th className="py-3 px-4 text-right">Sessions Used</th>
                <th className="py-3 px-4">Next Scheduled</th>
                <th className="py-3 px-4 text-right">Track</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ptSessions.map((pt) => (
                <tr key={pt.id}>
                  <td className="py-3 px-4 font-medium text-slate-900">{pt.memberName}</td>
                  <td className="py-3 px-4 text-xs text-slate-700">{pt.trainerName}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{pt.packageName}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-xs text-slate-900">
                    {pt.completedSessions} / {pt.totalSessions}
                  </td>
                  <td className="py-3 px-4 font-mono-tabular text-xs text-blue-700">{pt.nextSessionDate}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      disabled={pt.completedSessions >= pt.totalSessions}
                      onClick={() => completePtSession(pt.id)}
                      className="h-7 px-2.5 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 disabled:opacity-40 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      +1 Done
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Class Modal */}
      {classModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form onSubmit={handleClassSubmit} className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                {editingClassId ? 'Edit Demo Class' : 'Schedule Demo Class'}
              </h3>
              <button type="button" onClick={() => setClassModalOpen(false)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {classError && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {classError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Class Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Core & Olympic Lifting"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as DemoGymClass['category'])}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {CLASS_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Trainer</label>
                <select
                  value={trainerId}
                  onChange={(e) => {
                    const chosen = trainers.find((t) => t.id === e.target.value);
                    setTrainerId(e.target.value);
                    if (chosen) setTrainerName(chosen.name);
                  }}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {trainers.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Branch</label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {state.branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.shortName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Capacity</label>
                <input
                  type="number"
                  min={1}
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Days</label>
                <input
                  type="text"
                  value={daySchedule}
                  onChange={(e) => setDaySchedule(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Time Slot</label>
                <input
                  type="text"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setClassModalOpen(false)} className="h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                {editingClassId ? 'Save Changes' : 'Schedule Class'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add PT Modal */}
      {ptModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form onSubmit={handlePtSubmit} className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">Assign PT Session Package</h3>
              <button type="button" onClick={() => setPtModalOpen(false)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Member</label>
                <select
                  value={ptMember}
                  onChange={(e) => setPtMember(e.target.value)}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {state.members.map((m) => (
                    <option key={m.id} value={m.fullName}>{m.fullName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Trainer</label>
                <select
                  value={ptTrainer}
                  onChange={(e) => setPtTrainer(e.target.value)}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {trainers.map((t) => (
                    <option key={t.id} value={t.name}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Package</label>
                  <input
                    type="text"
                    value={ptPackage}
                    onChange={(e) => setPtPackage(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Total Sessions</label>
                  <input
                    type="number"
                    min={1}
                    value={ptTotal}
                    onChange={(e) => setPtTotal(e.target.value)}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPtModalOpen(false)} className="h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                Add PT Package
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

const EQ_CATEGORIES: DemoEquipment['category'][] = [
  'Strength',
  'Cardio',
  'Free Weights',
  'Functional',
  'Recovery',
];

export function PreviewEquipment({ branchFilter }: { branchFilter: DemoBranchId }) {
  const { state, createEquipment, editEquipment, removeEquipment } = useDemoSandbox();

  const [statusFilter, setStatusFilter] = useState<'ALL' | DemoEquipment['status']>('ALL');
  const [selectedEqId, setSelectedEqId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  // Add equipment form
  const [name, setName] = useState('');
  const [category, setCategory] = useState<DemoEquipment['category']>('Strength');
  const [brand, setBrand] = useState('');
  const [branchId, setBranchId] = useState(state.branches[0]?.id || 'branch_indiranagar');
  const [condition, setCondition] = useState<DemoEquipment['condition']>('Excellent');
  const [eqStatus, setEqStatus] = useState<DemoEquipment['status']>('Operational');

  // Maintenance log form
  const [serviceNote, setServiceNote] = useState('');
  const [serviceCost, setServiceCost] = useState('0');
  const [serviceVendorId, setServiceVendorId] = useState('');
  const [editEqStatus, setEditEqStatus] = useState<DemoEquipment['status']>('Operational');
  const [editNextMaint, setEditNextMaint] = useState('2027-02-01');

  const selectedEq = useMemo(
    () => state.equipment.find((eq) => eq.id === selectedEqId) || null,
    [state.equipment, selectedEqId]
  );

  const equipment = filterByBranch(state.equipment, branchFilter).filter((eq) =>
    statusFilter === 'ALL' ? true : eq.status === statusFilter
  );

  const openEqModal = (eq: DemoEquipment) => {
    const defaultVendor =
      state.vendors.find((v) => v.category === 'Maintenance') || state.vendors[0];
    setSelectedEqId(eq.id);
    setEditEqStatus(eq.status);
    setEditNextMaint(eq.nextMaintenanceDate);
    setServiceNote('');
    setServiceCost('0');
    setServiceVendorId(defaultVendor?.id || '');
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !brand.trim()) return;
    createEquipment({
      name,
      category,
      brand,
      branchId,
      purchaseDate: '2026-12-09',
      warrantyUntil: '2028-12-09',
      condition,
      status: eqStatus,
      nextMaintenanceDate: '2027-03-09',
    });
    setAddOpen(false);
    setName('');
    setBrand('');
  };

  const handleUpdateEq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEq) return;
    const hasServiceNote = Boolean(serviceNote.trim());
    editEquipment(selectedEq.id, {
      status: editEqStatus,
      nextMaintenanceDate: editNextMaint,
      serviceNote: hasServiceNote ? serviceNote : undefined,
      serviceCostInr: hasServiceNote ? Math.max(0, Number(serviceCost) || 0) : 0,
      vendorId: serviceVendorId || undefined,
    });
    setServiceNote('');
    setServiceCost('0');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'Operational', 'Maintenance Due', 'Under Service'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                statusFilter === st ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st === 'ALL' ? `All Assets (${filterByBranch(state.equipment, branchFilter).length})` : st}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setBranchId(branchFilter !== 'ALL' ? branchFilter : state.branches[0]?.id || '');
            setAddOpen(true);
          }}
          className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Demo Equipment</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Asset</th>
                <th className="py-3 px-4">Category & Brand</th>
                <th className="py-3 px-4">Branch</th>
                <th className="py-3 px-4">Warranty Until</th>
                <th className="py-3 px-4">Next Service</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {equipment.map((eq) => (
                <tr
                  key={eq.id}
                  onClick={() => openEqModal(eq)}
                  className="hover:bg-blue-50/40 cursor-pointer"
                >
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{eq.name}</div>
                    <div className="text-xs font-mono text-slate-500">{eq.assetTag} · {eq.condition}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700">{eq.category} · {eq.brand}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{eq.branchName}</td>
                  <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600">{eq.warrantyUntil}</td>
                  <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600">{eq.nextMaintenanceDate}</td>
                  <td className={`py-3 px-4 text-xs font-semibold ${
                    eq.status === 'Operational'
                      ? 'text-emerald-700'
                      : eq.status === 'Maintenance Due'
                      ? 'text-amber-700'
                      : 'text-red-700'
                  }`}>
                    {eq.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Equipment Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form onSubmit={handleAddSubmit} className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">Add Demo Equipment Asset</h3>
              <button type="button" onClick={() => setAddOpen(false)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Equipment Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Watson Pro Leg Press"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Brand *</label>
                <input
                  type="text"
                  required
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g., Watson / Eleiko"
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as DemoEquipment['category'])}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {EQ_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Branch</label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  {state.branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.shortName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Condition & Status</label>
                <div className="flex gap-2">
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as DemoEquipment['condition'])}
                    className="flex-1 h-9 px-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Excellent">Excellent</option>
                    <option value="Good">Good</option>
                    <option value="Fair">Fair</option>
                  </select>
                  <select
                    value={eqStatus}
                    onChange={(e) => setEqStatus(e.target.value as DemoEquipment['status'])}
                    className="flex-1 h-9 px-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Operational">Operational</option>
                    <option value="Maintenance Due">Maintenance Due</option>
                    <option value="Under Service">Under Service</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddOpen(false)} className="h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                Add Equipment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Equipment Detail & Service Log Modal */}
      {selectedEq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <form onSubmit={handleUpdateEq} className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-blue-700" />
                <h3 className="font-display text-base font-bold text-slate-900">{selectedEq.name}</h3>
              </div>
              <button type="button" onClick={() => setSelectedEqId(null)} className="p-1.5 text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div>Asset Tag: <span className="font-mono">{selectedEq.assetTag}</span> · {selectedEq.branchName}</div>
              <div>Purchased: {selectedEq.purchaseDate} · Warranty Until: {selectedEq.warrantyUntil}</div>
              <div className="text-blue-800 pt-1">
                Logging a repair note with cost &gt; ₹0 automatically creates a synced Maintenance expense voucher.
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Operational Status</label>
                <select
                  value={editEqStatus}
                  onChange={(e) => setEditEqStatus(e.target.value as DemoEquipment['status'])}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Operational">Operational</option>
                  <option value="Maintenance Due">Maintenance Due</option>
                  <option value="Under Service">Under Service</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Next Maintenance Date</label>
                <input
                  type="date"
                  value={editNextMaint}
                  onChange={(e) => setEditNextMaint(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Log Service / Repair Note</label>
                <input
                  type="text"
                  value={serviceNote}
                  onChange={(e) => setServiceNote(e.target.value)}
                  placeholder="Optional service summary..."
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Service Cost (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={serviceCost}
                  onChange={(e) => setServiceCost(e.target.value)}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono-tabular"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Service Vendor (for Expense Voucher)</label>
                <select
                  value={serviceVendorId}
                  onChange={(e) => setServiceVendorId(e.target.value)}
                  className="w-full h-9 px-2.5 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Equipment Maintenance Service (Default)</option>
                  {state.vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.category})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2 max-h-36 overflow-y-auto">
              <div className="text-xs font-semibold text-slate-900">Service & Repair History</div>
              {selectedEq.serviceHistory.length === 0 ? (
                <p className="text-xs text-slate-500">No repair incidents recorded since installation.</p>
              ) : (
                selectedEq.serviceHistory.map((h, i) => (
                  <div key={h.id || i} className="p-2.5 rounded-lg border border-slate-200 text-xs flex items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div>{h.date}: {h.note}</div>
                      {h.expenseId && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-medium">
                          <Receipt className="w-3 h-3" />
                          Linked Expense
                        </span>
                      )}
                    </div>
                    <span className="font-mono-tabular font-medium shrink-0">₹{h.costInr.toLocaleString('en-IN')}</span>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  removeEquipment(selectedEq.id);
                  setSelectedEqId(null);
                }}
                className="h-9 px-3 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Asset
              </button>
              <button type="submit" className="h-9 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                Save Asset & Service
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
