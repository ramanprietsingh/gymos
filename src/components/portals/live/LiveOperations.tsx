import React, { useState } from 'react';
import {
  Calendar,
  ClipboardCheck,
  Dumbbell,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type { EquipmentCondition, GymWorkspaceSnapshot } from '../../../types/gymos.ts';
import {
  createEquipment,
  createGymClass,
  createStaff,
  deleteEquipment,
  deleteGymClass,
  deleteStaff,
  updateEquipment,
  type BulkImportCollection,
} from '../../../services/gymAdminService.ts';
import {
  isValidTenDigitPhone,
  PHONE_VALIDATION_MESSAGE,
  sanitizePhoneInput,
} from '../../../utils/phone.ts';
import { EmptyStateCard, formatInr, LiveModal, StatusBadge } from './liveUi.tsx';

export function LiveStaffTab({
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
  const [showAdd, setShowAdd] = useState(false);
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('Trainer');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [salaryInr, setSalaryInr] = useState('20000');
  const [isTrainer, setIsTrainer] = useState(true);
  const [branchId, setBranchId] = useState(snapshot.branches[0]?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const staff = snapshot.staff.filter(
    (s) => branchFilter === 'ALL' || s.branchId === branchFilter
  );

  const handleAdd = async (e: React.FormEvent) => {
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
      await createStaff(organizationId, {
        branchId,
        fullName,
        role,
        phone,
        email,
        salaryInr: Number(salaryInr) || 0,
        isTrainer,
      });
      onNotify(`Added staff member "${fullName.trim()}".`);
      setShowAdd(false);
      setFullName('');
      setPhone('');
      setEmail('');
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save staff member.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => onOpenImport('staff')}
          className="h-9 px-3 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          Import Excel
        </button>
        {isOrgOwner && (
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
            Add Staff
          </button>
        )}
      </div>

      {staff.length === 0 ? (
        <EmptyStateCard
          icon={ClipboardCheck}
          title="No staff or trainers added yet"
          description="Keep track of your trainers, front-desk executives, and monthly payroll."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Salary</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staff.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{s.fullName}</div>
                      {s.isTrainer && (
                        <span className="text-[11px] font-medium text-blue-700">Trainer / Coach</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{s.role}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">{s.phone}</td>
                    <td className="py-3 px-4 tabular-nums font-medium">{formatInr(s.salaryInr)}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {isOrgOwner && (
                        <button
                          type="button"
                          onClick={() =>
                            void deleteStaff(organizationId, s.id).then(() => {
                              onNotify(`Removed "${s.fullName}".`);
                              return onRefresh();
                            })
                          }
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                          aria-label={`Remove ${s.fullName}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {showAdd && (
        <LiveModal title="Add Staff / Trainer" onClose={() => setShowAdd(false)}>
          <form onSubmit={(e) => void handleAdd(e)} className="space-y-3.5">
            {formError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Role *</label>
                <input
                  required
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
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
                <label className="block text-xs font-medium text-slate-700 mb-1">Salary (INR)</label>
                <input
                  type="number"
                  min={0}
                  value={salaryInr}
                  onChange={(e) => setSalaryInr(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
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
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Email (optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <label className="col-span-2 inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isTrainer}
                  onChange={(e) => setIsTrainer(e.target.checked)}
                />
                This person is a fitness trainer / coach
              </label>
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
                {saving ? 'Saving...' : 'Add Staff'}
              </button>
            </div>
          </form>
        </LiveModal>
      )}
    </div>
  );
}

export function LiveClassesTab({
  organizationId,
  isOrgOwner,
  snapshot,
  branchFilter,
  onRefresh,
  onNotify,
}: {
  organizationId: string;
  isOrgOwner: boolean;
  snapshot: GymWorkspaceSnapshot;
  branchFilter: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [instructorName, setInstructorName] = useState('');
  const [scheduleText, setScheduleText] = useState('Mon / Wed / Fri · 7:00 AM');
  const [capacity, setCapacity] = useState('20');
  const [branchId, setBranchId] = useState(snapshot.branches[0]?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const classes = snapshot.classes.filter(
    (c) => branchFilter === 'ALL' || c.branchId === branchFilter
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!branchId) {
      setFormError('Create a branch first.');
      return;
    }
    setSaving(true);
    try {
      await createGymClass(organizationId, {
        branchId,
        title,
        instructorName,
        scheduleText,
        capacity: Number(capacity) || 20,
      });
      onNotify(`Scheduled class "${title.trim()}".`);
      setShowAdd(false);
      setTitle('');
      setInstructorName('');
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save class.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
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
          Add Class
        </button>
      </div>

      {classes.length === 0 ? (
        <EmptyStateCard
          icon={Calendar}
          title="No group classes scheduled yet"
          description="Schedule Zumba, CrossFit, HIIT, Yoga, or Mobility batches for your members."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {classes.map((c) => (
            <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-display text-sm font-semibold text-slate-900">{c.title}</h4>
                <StatusBadge status={c.status} />
              </div>
              <div className="text-xs text-slate-600">{c.scheduleText}</div>
              <div className="text-xs text-slate-500">
                Instructor: <strong className="text-slate-700">{c.instructorName}</strong> · Cap{' '}
                {c.capacity}
              </div>
              {isOrgOwner && (
                <div className="pt-2 border-t border-slate-100 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      void deleteGymClass(organizationId, c.id).then(() => {
                        onNotify(`Deleted class "${c.title}".`);
                        return onRefresh();
                      })
                    }
                    className="text-xs text-rose-700 hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <LiveModal title="Schedule Group Class" onClose={() => setShowAdd(false)}>
          <form onSubmit={(e) => void handleAdd(e)} className="space-y-3.5">
            {formError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Class Name *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                placeholder="e.g. Morning HIIT"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Instructor *</label>
                <input
                  required
                  value={instructorName}
                  onChange={(e) => setInstructorName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Capacity</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Schedule *</label>
              <input
                required
                value={scheduleText}
                onChange={(e) => setScheduleText(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
              />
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
                {saving ? 'Saving...' : 'Save Class'}
              </button>
            </div>
          </form>
        </LiveModal>
      )}
    </div>
  );
}

export function LiveEquipmentTab({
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
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Cardio');
  const [quantity, setQuantity] = useState('1');
  const [condition, setCondition] = useState<EquipmentCondition>('GOOD');
  const [purchaseCostInr, setPurchaseCostInr] = useState('0');
  const [branchId, setBranchId] = useState(snapshot.branches[0]?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const items = snapshot.equipment.filter(
    (eq) => branchFilter === 'ALL' || eq.branchId === branchFilter
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!branchId) {
      setFormError('Create a branch first.');
      return;
    }
    setSaving(true);
    try {
      await createEquipment(organizationId, {
        branchId,
        name,
        category,
        quantity: Number(quantity) || 1,
        condition,
        purchaseCostInr: Number(purchaseCostInr) || 0,
      });
      onNotify(`Added equipment "${name.trim()}".`);
      setShowAdd(false);
      setName('');
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save equipment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => onOpenImport('equipment')}
          className="h-9 px-3 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          Import Excel
        </button>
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
          Add Equipment
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyStateCard
          icon={Dumbbell}
          title="No equipment tracked yet"
          description="Catalog machines, racks, and dumbbells with condition and purchase value."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Equipment</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Qty</th>
                  <th className="py-3 px-4">Cost</th>
                  <th className="py-3 px-4">Condition</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((eq) => (
                  <tr key={eq.id}>
                    <td className="py-3 px-4 font-medium text-slate-900">{eq.name}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{eq.category}</td>
                    <td className="py-3 px-4 tabular-nums">{eq.quantity}</td>
                    <td className="py-3 px-4 tabular-nums">{formatInr(eq.purchaseCostInr)}</td>
                    <td className="py-3 px-4">
                      <select
                        value={eq.condition}
                        onChange={(e) =>
                          void updateEquipment(organizationId, eq.id, {
                            name: eq.name,
                            category: eq.category,
                            quantity: eq.quantity,
                            condition: e.target.value as EquipmentCondition,
                            purchaseCostInr: eq.purchaseCostInr,
                          }).then(() => {
                            onNotify(`Updated condition for ${eq.name}.`);
                            return onRefresh();
                          })
                        }
                        className="h-8 px-2 rounded-md border border-slate-200 bg-white text-xs font-medium"
                      >
                        <option value="GOOD">GOOD</option>
                        <option value="NEEDS_SERVICE">NEEDS SERVICE</option>
                        <option value="OUT_OF_ORDER">OUT OF ORDER</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {isOrgOwner && (
                        <button
                          type="button"
                          onClick={() =>
                            void deleteEquipment(organizationId, eq.id).then(() => {
                              onNotify(`Deleted "${eq.name}".`);
                              return onRefresh();
                            })
                          }
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                          aria-label={`Delete ${eq.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {showAdd && (
        <LiveModal title="Add Equipment" onClose={() => setShowAdd(false)}>
          <form onSubmit={(e) => void handleAdd(e)} className="space-y-3.5">
            {formError && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Equipment Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                placeholder="e.g. Commercial Treadmill"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                <input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Quantity</label>
                <input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Purchase Cost (INR)</label>
                <input
                  type="number"
                  min={0}
                  value={purchaseCostInr}
                  onChange={(e) => setPurchaseCostInr(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Condition</label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as EquipmentCondition)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                >
                  <option value="GOOD">GOOD</option>
                  <option value="NEEDS_SERVICE">NEEDS SERVICE</option>
                  <option value="OUT_OF_ORDER">OUT OF ORDER</option>
                </select>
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
                {saving ? 'Saving...' : 'Add Equipment'}
              </button>
            </div>
          </form>
        </LiveModal>
      )}
    </div>
  );
}
