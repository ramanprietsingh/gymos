import {
  DEFAULT_DEMO_SETTINGS,
  DEMO_ATTENDANCE_RECORDS,
  DEMO_AUTOMATIONS,
  DEMO_BIOMETRIC_DEVICES,
  DEMO_BRANCHES,
  DEMO_CLASSES,
  DEMO_EQUIPMENT,
  DEMO_EXPENSES,
  DEMO_INVOICES,
  DEMO_LEADS,
  DEMO_MEMBERS,
  DEMO_MEMBERSHIP_PLANS,
  DEMO_PT_SESSIONS,
  DEMO_STAFF,
  DEMO_VENDORS,
  type DemoAttendanceRecord,
  type DemoAutomationWorkflow,
  type DemoBiometricDevice,
  type DemoBranch,
  type DemoClassBooking,
  type DemoEquipment,
  type DemoExpense,
  type DemoGymClass,
  type DemoGymSettings,
  type DemoInvoice,
  type DemoLead,
  type DemoLeadStage,
  type DemoMember,
  type DemoMemberStatus,
  type DemoMembershipPlan,
  type DemoPaymentTransaction,
  type DemoPtSession,
  type DemoStaff,
  type DemoVendor,
} from './previewDemoData.ts';
import {
  reconcileDatasetInPlace,
  type DemoAuditLog,
} from '../domain/syncEngine.ts';

export const DEMO_SANDBOX_STORAGE_KEY = 'gymos_demo_sandbox_v1';

export interface DemoSandboxState {
  version: 1;
  entityVersion: number;
  isModified: boolean;
  lastUpdatedAt: string;
  branches: DemoBranch[];
  plans: DemoMembershipPlan[];
  members: DemoMember[];
  archivedMembers: DemoMember[];
  leads: DemoLead[];
  attendance: DemoAttendanceRecord[];
  devices: DemoBiometricDevice[];
  invoices: DemoInvoice[];
  expenses: DemoExpense[];
  vendors: DemoVendor[];
  staff: DemoStaff[];
  classes: DemoGymClass[];
  ptSessions: DemoPtSession[];
  equipment: DemoEquipment[];
  automations: DemoAutomationWorkflow[];
  settings: DemoGymSettings;
  auditLogs: DemoAuditLog[];
  processedKeys: string[];
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function computeInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function addDaysToIsoDate(isoDate: string, days: number): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    const fallback = new Date();
    fallback.setUTCDate(fallback.getUTCDate() + days);
    return fallback.toISOString().slice(0, 10);
  }
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

function todayIso(): string {
  return '2026-12-09';
}

function nowTimeLabel(): string {
  const d = new Date();
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = String(h % 12 || 12).padStart(2, '0');
  return `${h12}:${m} ${ampm}`;
}

const CURRENT_PAY_PERIOD = '2026-12';

function buildSeedUnpaidPayrollExpenses(staffList: DemoStaff[]): DemoExpense[] {
  return staffList.map((st, idx) => ({
    id: `exp_payroll_unpaid_${st.id}`,
    voucherNo: `PAY-12-${String(idx + 1).padStart(2, '0')}`,
    title: `Pending ${CURRENT_PAY_PERIOD} Payroll — ${st.name}`,
    category: 'Salaries',
    vendor: 'Internal Payroll',
    branchId: st.branchId,
    branchName: st.branchName,
    date: '2026-12-31',
    amountInr: st.status === 'Inactive' ? 0 : st.monthlySalaryPreviewInr,
    paymentMode: 'Bank Transfer',
    status: 'Recurring',
    paymentStatus: 'Unpaid',
    staffId: st.id,
    payPeriod: CURRENT_PAY_PERIOD,
    adjustmentNote: 'Auto-synced with Staff Roster salary rate',
  }));
}

function ensureCurrentCycleUnpaidPayroll(
  staffList: DemoStaff[],
  expenses: DemoExpense[]
): DemoExpense[] {
  const next = [...expenses];
  staffList.forEach((st, idx) => {
    if ((st.status ?? 'Active') === 'Inactive') return;
    const hasCurrentRecord = next.some(
      (e) =>
        e.category === 'Salaries' &&
        e.staffId === st.id &&
        (e.payPeriod || CURRENT_PAY_PERIOD) === CURRENT_PAY_PERIOD
    );
    if (!hasCurrentRecord) {
      next.push({
        id: `exp_payroll_unpaid_${st.id}`,
        voucherNo: `PAY-12-${String(idx + 1).padStart(2, '0')}`,
        title: `Pending ${CURRENT_PAY_PERIOD} Payroll — ${st.name}`,
        category: 'Salaries',
        vendor: 'Internal Payroll',
        branchId: st.branchId,
        branchName: st.branchName,
        date: '2026-12-31',
        amountInr: st.monthlySalaryPreviewInr,
        paymentMode: 'Bank Transfer',
        status: 'Recurring',
        paymentStatus: 'Unpaid',
        staffId: st.id,
        payPeriod: CURRENT_PAY_PERIOD,
        adjustmentNote: 'Auto-synced with Staff Roster salary rate',
      });
    }
  });
  return next;
}

export function createInitialDemoSandboxState(): DemoSandboxState {
  const base: DemoSandboxState = deepClone({
    version: 1,
    entityVersion: 1,
    isModified: false,
    lastUpdatedAt: new Date().toISOString(),
    branches: DEMO_BRANCHES,
    plans: DEMO_MEMBERSHIP_PLANS,
    members: DEMO_MEMBERS,
    archivedMembers: [],
    leads: DEMO_LEADS,
    attendance: DEMO_ATTENDANCE_RECORDS,
    devices: DEMO_BIOMETRIC_DEVICES,
    invoices: DEMO_INVOICES,
    expenses: [...DEMO_EXPENSES, ...buildSeedUnpaidPayrollExpenses(DEMO_STAFF)],
    vendors: DEMO_VENDORS,
    staff: DEMO_STAFF,
    classes: DEMO_CLASSES,
    ptSessions: DEMO_PT_SESSIONS,
    equipment: DEMO_EQUIPMENT,
    automations: DEMO_AUTOMATIONS,
    settings: DEFAULT_DEMO_SETTINGS,
    auditLogs: [
      {
        id: 'audit_seed_01',
        timestamp: '2026-12-09T06:00:00.000Z',
        actor: 'System Sync Engine',
        action: 'RECONCILE_INIT',
        module: 'System',
        targetId: 'sandbox_v1',
        summary: 'Initialized Apex Iron Athletics Demo Sandbox with single-source relational integrity.',
      },
    ],
    processedKeys: [],
  });
  return reconcileDatasetInPlace(base);
}

export function loadDemoSandboxState(storage?: Pick<Storage, 'getItem'>): DemoSandboxState {
  const targetStorage =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!targetStorage) return createInitialDemoSandboxState();

  try {
    const raw = targetStorage.getItem(DEMO_SANDBOX_STORAGE_KEY);
    if (!raw) return createInitialDemoSandboxState();
    const parsed = JSON.parse(raw) as Partial<DemoSandboxState>;
    if (
      parsed &&
      parsed.version === 1 &&
      Array.isArray(parsed.branches) &&
      Array.isArray(parsed.plans) &&
      Array.isArray(parsed.members) &&
      Array.isArray(parsed.leads) &&
      Array.isArray(parsed.attendance) &&
      Array.isArray(parsed.invoices) &&
      Array.isArray(parsed.expenses) &&
      Array.isArray(parsed.staff) &&
      Array.isArray(parsed.classes) &&
      Array.isArray(parsed.equipment) &&
      parsed.settings
    ) {
      const rawExpenses = Array.isArray(parsed.expenses) ? parsed.expenses : [];
      const rawStaff = Array.isArray(parsed.staff) ? parsed.staff : [];
      const migrated: DemoSandboxState = {
        ...createInitialDemoSandboxState(),
        ...(parsed as DemoSandboxState),
        expenses: ensureCurrentCycleUnpaidPayroll(rawStaff, rawExpenses),
        archivedMembers: Array.isArray(parsed.archivedMembers) ? parsed.archivedMembers : [],
        vendors: Array.isArray(parsed.vendors) ? parsed.vendors : deepClone(DEMO_VENDORS),
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
        processedKeys: Array.isArray(parsed.processedKeys) ? parsed.processedKeys : [],
        entityVersion: typeof parsed.entityVersion === 'number' ? parsed.entityVersion : 1,
      };
      return reconcileDatasetInPlace(migrated);
    }
  } catch {
    // Corrupted local storage falls back cleanly to initial Apex Iron Athletics seed
  }
  return createInitialDemoSandboxState();
}

export function saveDemoSandboxState(
  state: DemoSandboxState,
  storage?: Pick<Storage, 'setItem'>
): void {
  const targetStorage =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!targetStorage) return;
  try {
    targetStorage.setItem(DEMO_SANDBOX_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly in browser preview
  }
}

export function resetDemoSandboxState(
  storage?: Pick<Storage, 'removeItem'>
): DemoSandboxState {
  const targetStorage =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (targetStorage) {
    try {
      targetStorage.removeItem(DEMO_SANDBOX_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  return createInitialDemoSandboxState();
}

function appendAudit(
  prevLogs: DemoAuditLog[],
  entry?: Omit<DemoAuditLog, 'id' | 'timestamp'>
): DemoAuditLog[] {
  if (!entry) return prevLogs;
  const log: DemoAuditLog = {
    ...entry,
    id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  return [log, ...prevLogs].slice(0, 250);
}

function touch(
  state: DemoSandboxState,
  next: Partial<DemoSandboxState>,
  audit?: Omit<DemoAuditLog, 'id' | 'timestamp'>,
  idempotencyKey?: string
): DemoSandboxState {
  const processedKeys =
    idempotencyKey && !state.processedKeys.includes(idempotencyKey)
      ? [idempotencyKey, ...state.processedKeys].slice(0, 200)
      : state.processedKeys;

  const merged: DemoSandboxState = {
    ...state,
    ...next,
    entityVersion: (state.entityVersion ?? 1) + 1,
    isModified: true,
    lastUpdatedAt: new Date().toISOString(),
    auditLogs: appendAudit(state.auditLogs ?? [], audit),
    processedKeys,
  };
  return reconcileDatasetInPlace(merged);
}

let monotonicIdSeq = 0;
function uniqueId(prefix: string): string {
  monotonicIdSeq += 1;
  return `${prefix}_${Date.now()}_${monotonicIdSeq}_${Math.random().toString(36).slice(2, 6)}`;
}

function nextCodeNumber(
  items: Array<{
    memberCode?: string;
    invoiceNumber?: string;
    voucherNo?: string;
    empCode?: string;
    assetTag?: string;
  }>,
  prefix: string,
  base: number,
  padLength = 0
): string {
  let maxNum = base - 1;
  for (const item of items) {
    for (const candidate of [
      item.invoiceNumber,
      item.memberCode,
      item.voucherNo,
      item.empCode,
      item.assetTag,
    ]) {
      if (typeof candidate === 'string' && candidate.startsWith(prefix)) {
        const parsed = Number.parseInt(candidate.slice(prefix.length), 10);
        if (Number.isFinite(parsed) && parsed > maxNum) {
          maxNum = parsed;
        }
      }
    }
  }
  const nextVal = String(maxNum + 1);
  return `${prefix}${padLength > 0 ? nextVal.padStart(padLength, '0') : nextVal}`;
}

// =============================================================================
// MEMBER CRUD + ARCHIVAL + CSV SANDBOX IMPORT
// =============================================================================

export interface NewDemoMemberInput {
  fullName: string;
  mobile: string;
  email: string;
  gender: 'Male' | 'Female';
  dateOfBirth: string;
  branchId: string;
  planId: string;
  startDate: string;
  paidAmountInr: number;
  fitnessGoal: string;
  bloodGroup: string;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  paymentMethod?: DemoInvoice['paymentMethod'];
  note?: string;
  convertedFromLeadId?: string;
  assignedTrainerId?: string;
  idempotencyKey?: string;
}

export function addDemoMember(
  state: DemoSandboxState,
  input: NewDemoMemberInput
): { state: DemoSandboxState; created: DemoMember } {
  if (input.idempotencyKey && state.processedKeys.includes(input.idempotencyKey)) {
    const existing = state.members[0];
    return { state, created: existing };
  }

  const normalizedPhone = input.mobile.replace(/\D/g, '').slice(-10);
  if (state.settings.duplicatePhoneGuard && normalizedPhone.length >= 8) {
    const duplicate = state.members.find(
      (m) => m.mobile.replace(/\D/g, '').slice(-10) === normalizedPhone
    );
    if (duplicate) {
      throw new Error(
        `Duplicate mobile guard: ${duplicate.fullName} (${duplicate.memberCode}) already uses this number in Demo Sandbox.`
      );
    }
  }

  const branch = state.branches.find((b) => b.id === input.branchId) || state.branches[0];
  const plan = state.plans.find((p) => p.id === input.planId) || state.plans[0];
  const memberId = uniqueId('demo_member');
  const memberCode = nextCodeNumber(
    [...state.members, ...(state.archivedMembers ?? [])],
    'GYM-',
    1001
  );
  const startDate = input.startDate || todayIso();
  const expiryDate = addDaysToIsoDate(startDate, plan.durationDays);
  const paid = Math.max(0, Math.min(plan.priceInr, Number(input.paidAmountInr) || 0));
  const pending = Math.max(0, plan.priceInr - paid);

  const created: DemoMember = {
    id: memberId,
    memberCode,
    fullName: input.fullName.trim(),
    initials: computeInitials(input.fullName),
    mobile: input.mobile.trim(),
    email:
      input.email.trim() ||
      `${input.fullName.toLowerCase().replace(/[^a-z]+/g, '.')}@demo.gymos.local`,
    gender: input.gender,
    dateOfBirth: input.dateOfBirth || '1995-05-15',
    branchId: branch.id,
    branchName: branch.shortName,
    planId: plan.id,
    planName: plan.name,
    planAmountInr: plan.priceInr,
    joiningDate: startDate,
    startDate,
    expiryDate,
    status: 'Active',
    emergencyContactName: input.emergencyContactName.trim() || 'Emergency Contact',
    emergencyContactPhone: input.emergencyContactPhone.trim() || input.mobile.trim(),
    address: input.address.trim() || `${branch.shortName}, ${branch.city}`,
    bloodGroup: input.bloodGroup || 'O+',
    fitnessGoal: input.fitnessGoal || 'Strength & Hypertrophy',
    paidAmountInr: paid,
    pendingDueInr: pending,
    lastCheckIn: 'Not checked in yet',
    totalVisits30d: 0,
    notes: [
      `Onboarded in Demo Sandbox on ${plan.name} (${branch.shortName}).`,
      ...(input.note?.trim() ? [input.note.trim()] : []),
    ],
    documents: [
      { name: 'PAR-Q_Health_Waiver.pdf', type: 'Health Consent', uploadedAt: startDate },
    ],
    convertedFromLeadId: input.convertedFromLeadId,
    assignedTrainerId: input.assignedTrainerId,
  };

  // Linked GST Invoice + immutable Payment Transaction Ledger
  const gstDivisor = state.settings.gstEnabled ? 1 + state.settings.gstRatePercent / 100 : 1;
  const subtotalInr = Math.round(plan.priceInr / gstDivisor);
  const gstInr = plan.priceInr - subtotalInr;
  const invStatus: DemoInvoice['status'] =
    pending === 0 ? 'Paid' : paid === 0 ? 'Pending' : 'Partial';
  const invId = uniqueId('inv');
  const invNumber = nextCodeNumber(state.invoices, 'INV-2026-', 201);
  const method = input.paymentMethod || 'UPI';

  const transactions: DemoPaymentTransaction[] =
    paid > 0
      ? [
          {
            id: `tx_${invId}_p1`,
            invoiceId: invId,
            memberId: created.id,
            branchId: branch.id,
            type: 'PAYMENT',
            amountInr: paid,
            method,
            date: startDate,
            referenceNo: `${invNumber}-P1`,
            status: 'Settled',
            note: `Initial membership collection for ${plan.name}`,
          },
        ]
      : [];

  const newInvoice: DemoInvoice = {
    id: invId,
    invoiceNumber: invNumber,
    memberId: created.id,
    memberCode: created.memberCode,
    memberName: created.fullName,
    branchId: branch.id,
    branchName: branch.shortName,
    planName: plan.name,
    issueDate: startDate,
    subtotalInr,
    gstInr,
    totalAmountInr: plan.priceInr,
    amountPaidInr: paid,
    pendingDueInr: pending,
    refundedInr: 0,
    paymentMethod: method,
    status: invStatus,
    transactions,
  };

  const nextState = touch(
    state,
    {
      members: [created, ...state.members],
      invoices: [newInvoice, ...state.invoices],
    },
    {
      actor: 'Gym Admin',
      action: 'MEMBER_REGISTERED',
      module: 'Members',
      targetId: created.id,
      branchId: branch.id,
      summary: `Registered ${created.fullName} (${created.memberCode}) on ${plan.name} with invoice ${invNumber}.`,
    },
    input.idempotencyKey
  );

  return {
    created: nextState.members.find((m) => m.id === created.id) ?? created,
    state: nextState,
  };
}

export function updateDemoMember(
  state: DemoSandboxState,
  memberId: string,
  updates: Partial<
    Pick<
      DemoMember,
      | 'fullName'
      | 'mobile'
      | 'email'
      | 'branchId'
      | 'status'
      | 'fitnessGoal'
      | 'bloodGroup'
      | 'address'
      | 'emergencyContactName'
      | 'emergencyContactPhone'
      | 'expiryDate'
      | 'assignedTrainerId'
    >
  > & { newNote?: string }
): DemoSandboxState {
  const existing = state.members.find((m) => m.id === memberId);
  if (!existing) return state;

  if (updates.mobile !== undefined) {
    const trimmedMobile = updates.mobile.trim();
    if (!trimmedMobile) {
      throw new Error('Member mobile number cannot be empty.');
    }
    const normalizedPhone = trimmedMobile.replace(/\D/g, '').slice(-10);
    if (state.settings.duplicatePhoneGuard && normalizedPhone.length >= 8) {
      const duplicate = state.members.find(
        (m) => m.id !== memberId && m.mobile.replace(/\D/g, '').slice(-10) === normalizedPhone
      );
      if (duplicate) {
        throw new Error(
          `Duplicate mobile guard: ${duplicate.fullName} (${duplicate.memberCode}) already uses this number in Demo Sandbox.`
        );
      }
    }
  }

  const branch = updates.branchId
    ? state.branches.find((b) => b.id === updates.branchId)
    : undefined;
  const fullName = updates.fullName?.trim() || existing.fullName;

  const nextMembers = state.members.map((m) => {
    if (m.id !== memberId) return m;
    const notes = updates.newNote?.trim()
      ? [`[${todayIso()}] ${updates.newNote.trim()}`, ...m.notes]
      : m.notes;

    return {
      ...m,
      ...updates,
      mobile: updates.mobile !== undefined ? updates.mobile.trim() : m.mobile,
      fullName,
      initials: computeInitials(fullName),
      branchId: branch ? branch.id : m.branchId,
      branchName: branch ? branch.shortName : m.branchName,
      notes,
    };
  });

  // Propagate name update across open class bookings & PT sessions
  const nextClasses =
    fullName !== existing.fullName
      ? state.classes.map((cls) => ({
          ...cls,
          bookings: cls.bookings?.map((b) =>
            b.memberId === memberId ? { ...b, memberName: fullName } : b
          ),
        }))
      : state.classes;

  const nextPt =
    fullName !== existing.fullName
      ? state.ptSessions.map((pt) =>
          pt.memberId === memberId ? { ...pt, memberName: fullName } : pt
        )
      : state.ptSessions;

  return touch(
    state,
    { members: nextMembers, classes: nextClasses, ptSessions: nextPt },
    {
      actor: 'Gym Admin',
      action: 'MEMBER_UPDATED',
      module: 'Members',
      targetId: memberId,
      branchId: branch?.id ?? existing.branchId,
      summary: `Updated profile for ${fullName}${branch ? ` (Branch: ${branch.shortName})` : ''}.`,
    }
  );
}

/**
 * Soft-archives a member so historical invoices, payment ledgers, and audit trails
 * are NEVER destroyed, while removing them from active member directory & freeing class slots.
 */
export function archiveDemoMember(
  state: DemoSandboxState,
  memberId: string,
  reason = 'Archived via Member Directory'
): DemoSandboxState {
  const target = state.members.find((m) => m.id === memberId);
  if (!target) return state;

  const archivedRecord: DemoMember = {
    ...target,
    isArchived: true,
    archivedAt: todayIso(),
    status: 'Cancelled',
    notes: [`[${todayIso()}] Archived: ${reason} (financial history preserved).`, ...target.notes],
  };

  const nextMembers = state.members.filter((m) => m.id !== memberId);
  const nextArchived = [archivedRecord, ...(state.archivedMembers ?? [])];

  // Automatically release confirmed class bookings held by this archived member
  const nextClasses = state.classes.map((cls) => {
    if (!cls.bookings?.some((b) => b.memberId === memberId || b.memberName === target.fullName)) {
      return cls;
    }
    return {
      ...cls,
      bookings: cls.bookings.map((b) =>
        b.memberId === memberId || b.memberName === target.fullName
          ? { ...b, status: 'Cancelled' as const }
          : b
      ),
    };
  });

  return touch(
    state,
    {
      members: nextMembers,
      archivedMembers: nextArchived,
      classes: nextClasses,
    },
    {
      actor: 'Gym Admin',
      action: 'MEMBER_ARCHIVED',
      module: 'Members',
      targetId: memberId,
      branchId: target.branchId,
      summary: `Archived ${target.fullName} (${target.memberCode}); invoices & payment history preserved.`,
    }
  );
}

export function deleteDemoMember(state: DemoSandboxState, memberId: string): DemoSandboxState {
  return archiveDemoMember(state, memberId, 'Removed from active roster');
}

export function importSampleMembersBatch(
  state: DemoSandboxState,
  branchId: string
): { state: DemoSandboxState; addedCount: number } {
  const branch = state.branches.find((b) => b.id === branchId) || state.branches[0];
  const plan = state.plans[2] || state.plans[0];
  const batchSamples = [
    {
      fullName: 'Reyansh Deshpande',
      mobile: `+91 98111 ${String(10000 + state.members.length).slice(0, 5)}`,
      goal: 'Strength & Hypertrophy',
    },
    {
      fullName: 'Anvi Krishnan',
      mobile: `+91 98222 ${String(20000 + state.members.length).slice(0, 5)}`,
      goal: 'Athletic Mobility',
    },
    {
      fullName: 'Vihaan Saxena',
      mobile: `+91 98333 ${String(30000 + state.members.length).slice(0, 5)}`,
      goal: 'Fat Loss & Conditioning',
    },
  ];

  let nextState = state;
  let addedCount = 0;
  for (const s of batchSamples) {
    try {
      const res = addDemoMember(nextState, {
        fullName: s.fullName,
        mobile: s.mobile,
        email: '',
        gender: addedCount % 2 === 0 ? 'Male' : 'Female',
        dateOfBirth: '1994-08-12',
        branchId: branch.id,
        planId: plan.id,
        startDate: todayIso(),
        paidAmountInr: plan.priceInr,
        fitnessGoal: s.goal,
        bloodGroup: 'B+',
        address: `${branch.shortName}, ${branch.city}`,
        emergencyContactName: 'Family Contact',
        emergencyContactPhone: s.mobile,
        paymentMethod: 'UPI',
        note: 'Imported via Demo CSV Migration Sandbox',
      });
      nextState = res.state;
      addedCount += 1;
    } catch {
      // Skip duplicate
    }
  }
  return { state: nextState, addedCount };
}

// =============================================================================
// MEMBERSHIP PLANS & LIFECYCLE CRUD
// =============================================================================

export interface PlanInput {
  name: string;
  category: DemoMembershipPlan['category'];
  durationLabel: string;
  durationDays: number;
  priceInr: number;
  gstIncluded: boolean;
  accessScope: string;
  description: string;
}

export function addDemoPlan(state: DemoSandboxState, input: PlanInput): DemoSandboxState {
  const cleanName = input.name.trim();
  if (cleanName.length < 2) {
    throw new Error('Plan name must be at least 2 characters.');
  }
  const created: DemoMembershipPlan = {
    id: uniqueId('plan'),
    name: cleanName,
    category: input.category,
    durationLabel: input.durationLabel.trim() || `${input.durationDays} Days`,
    durationDays: Math.max(1, Number(input.durationDays) || 30),
    priceInr: Math.max(0, Number(input.priceInr) || 0),
    gstIncluded: input.gstIncluded,
    accessScope: input.accessScope.trim() || 'Single Branch',
    activeSubscribers: 0,
    description: input.description.trim() || 'Custom Demo Sandbox membership plan.',
    status: 'Active',
  };
  return touch(
    state,
    { plans: [created, ...state.plans] },
    {
      actor: 'Gym Admin',
      action: 'PLAN_CREATED',
      module: 'Memberships',
      targetId: created.id,
      summary: `Created plan "${created.name}" (₹${created.priceInr.toLocaleString('en-IN')}).`,
    }
  );
}

export function updateDemoPlan(
  state: DemoSandboxState,
  planId: string,
  updates: Partial<PlanInput>
): DemoSandboxState {
  if (updates.name !== undefined && updates.name.trim().length < 2) {
    throw new Error('Plan name must be at least 2 characters.');
  }
  const nextPlans = state.plans.map((p) => {
    if (p.id !== planId) return p;
    const nextDuration =
      updates.durationDays !== undefined
        ? Math.max(1, Number(updates.durationDays) || p.durationDays)
        : p.durationDays;
    const parsedPrice =
      updates.priceInr !== undefined ? Number(updates.priceInr) : p.priceInr;
    const nextPrice = Number.isFinite(parsedPrice) ? Math.max(0, parsedPrice) : p.priceInr;
    return {
      ...p,
      ...updates,
      name: updates.name !== undefined ? updates.name.trim() : p.name,
      durationDays: nextDuration,
      priceInr: nextPrice,
    };
  });
  return touch(
    state,
    { plans: nextPlans },
    {
      actor: 'Gym Admin',
      action: 'PLAN_UPDATED',
      module: 'Memberships',
      targetId: planId,
      summary: `Updated membership plan ${updates.name ?? planId}.`,
    }
  );
}

export function deleteDemoPlan(state: DemoSandboxState, planId: string): DemoSandboxState {
  const activeSubs = state.members.filter(
    (m) => !m.isArchived && m.status !== 'Cancelled' && m.planId === planId
  ).length;
  if (activeSubs > 0) {
    // Archive plan instead of hard-deleting while active members are subscribed
    return touch(
      state,
      {
        plans: state.plans.map((p) =>
          p.id === planId ? { ...p, status: 'Archived' as const, isArchived: true } : p
        ),
      },
      {
        actor: 'Gym Admin',
        action: 'PLAN_ARCHIVED',
        module: 'Memberships',
        targetId: planId,
        summary: `Archived plan (${activeSubs} active subscriber(s) preserved).`,
      }
    );
  }
  return touch(
    state,
    {
      plans: state.plans.filter((p) => p.id !== planId),
    },
    {
      actor: 'Gym Admin',
      action: 'PLAN_DELETED',
      module: 'Memberships',
      targetId: planId,
      summary: `Removed unused membership plan ${planId}.`,
    }
  );
}

export type MembershipLifecycleAction =
  | 'Renew'
  | 'Freeze'
  | 'Extend'
  | 'Upgrade'
  | 'Downgrade'
  | 'Transfer'
  | 'Cancel';

export function applyMembershipLifecycleAction(
  state: DemoSandboxState,
  params: {
    memberId: string;
    action: MembershipLifecycleAction;
    targetPlanId?: string;
    targetBranchId?: string;
    extraDays?: number;
    reason?: string;
    paymentMethod?: DemoInvoice['paymentMethod'];
  }
): DemoSandboxState {
  const member = state.members.find((m) => m.id === params.memberId);
  if (!member) return state;

  let nextStatus: DemoMemberStatus = member.status;
  let nextExpiry = member.expiryDate;
  let nextPlanId = member.planId;
  let nextPlanName = member.planName;
  let nextPlanAmount = member.planAmountInr;
  let nextBranchId = member.branchId;
  let nextBranchName = member.branchName;
  let nextPending = member.pendingDueInr;
  let newInvoice: DemoInvoice | null = null;
  let nextInvoices = state.invoices;
  let logNote = '';

  const currentPlan = state.plans.find((p) => p.id === member.planId);
  const targetPlan = params.targetPlanId
    ? state.plans.find((p) => p.id === params.targetPlanId)
    : currentPlan;

  if (params.action === 'Renew') {
    const plan = targetPlan || currentPlan;
    if (params.targetPlanId && targetPlan?.isArchived && params.targetPlanId !== member.planId) {
      throw new Error(`Cannot renew onto archived plan "${targetPlan.name}". Select an active plan.`);
    }
    const days = plan?.durationDays ?? 30;
    const baseDate = member.expiryDate > todayIso() ? member.expiryDate : todayIso();
    nextExpiry = addDaysToIsoDate(baseDate, days);
    nextStatus = 'Active';
    if (plan) {
      nextPlanId = plan.id;
      nextPlanName = plan.name;
      nextPlanAmount = plan.priceInr;
      const gstDivisor = state.settings.gstEnabled ? 1 + state.settings.gstRatePercent / 100 : 1;
      const subtotal = Math.round(plan.priceInr / gstDivisor);
      const invId = uniqueId('inv_ren');
      const invNumber = nextCodeNumber(state.invoices, 'INV-2026-', 201);
      const method = params.paymentMethod || 'Online (Razorpay Preview)';
      newInvoice = {
        id: invId,
        invoiceNumber: invNumber,
        memberId: member.id,
        memberCode: member.memberCode,
        memberName: member.fullName,
        branchId: member.branchId,
        branchName: member.branchName,
        planName: `${plan.name} (Renewal)`,
        issueDate: todayIso(),
        subtotalInr: subtotal,
        gstInr: plan.priceInr - subtotal,
        totalAmountInr: plan.priceInr,
        amountPaidInr: plan.priceInr,
        pendingDueInr: 0,
        refundedInr: 0,
        paymentMethod: method,
        status: 'Paid',
        transactions: [
          {
            id: `tx_${invId}_p1`,
            invoiceId: invId,
            memberId: member.id,
            branchId: member.branchId,
            type: 'PAYMENT',
            amountInr: plan.priceInr,
            method,
            date: todayIso(),
            referenceNo: `${invNumber}-P1`,
            status: 'Settled',
            note: `Renewal collection for ${plan.name}`,
          },
        ],
      };
    }
    logNote = `[${todayIso()}] Renewed on ${nextPlanName} until ${nextExpiry} (Simulated payment).`;
  } else if (params.action === 'Freeze') {
    if (member.status === 'Cancelled' || member.status === 'Expired') {
      throw new Error(`Cannot freeze a ${member.status.toLowerCase()} membership.`);
    }
    const maxFreeze = Math.max(7, state.settings.maxFreezeDaysPerYear || 30);
    const requestedDays = params.extraDays ?? 14;
    if (!Number.isFinite(requestedDays) || requestedDays < 1) {
      throw new Error('Freeze duration must be at least 1 day.');
    }
    if (requestedDays > maxFreeze) {
      throw new Error(
        `Freeze duration (${requestedDays}d) exceeds the gym policy limit of ${maxFreeze} days per year.`
      );
    }
    const days = Math.round(requestedDays);
    nextStatus = 'Frozen';
    nextExpiry = addDaysToIsoDate(member.expiryDate, days);
    logNote = `[${todayIso()}] Membership frozen (+${days}d shifted expiry to ${nextExpiry}). Reason: ${params.reason || 'Travel / Medical'}`;
  } else if (params.action === 'Extend') {
    if (member.status === 'Cancelled') {
      throw new Error('Cannot extend a cancelled membership. Use Renew to reactivate.');
    }
    const requestedDays = params.extraDays ?? 15;
    if (!Number.isFinite(requestedDays) || requestedDays < 1) {
      throw new Error('Extension days must be at least 1.');
    }
    const days = Math.round(requestedDays);
    nextExpiry = addDaysToIsoDate(member.expiryDate, days);
    if (nextStatus === 'Expired' || nextStatus === 'Expiring Soon') {
      nextStatus = 'Active';
    }
    logNote = `[${todayIso()}] Extended by +${days} grace days until ${nextExpiry}. Reason: ${params.reason || 'Retention courtesy'}`;
  } else if (params.action === 'Upgrade' || params.action === 'Downgrade') {
    if (member.status === 'Cancelled') {
      throw new Error(`Cannot ${params.action.toLowerCase()} a cancelled membership. Use Renew first.`);
    }
    if (!targetPlan) {
      throw new Error('Select a valid target membership plan.');
    }
    if (targetPlan.isArchived && targetPlan.id !== member.planId) {
      throw new Error(`Cannot move member onto archived plan "${targetPlan.name}".`);
    }
    const diff = Math.max(0, targetPlan.priceInr - member.planAmountInr);
    nextPlanId = targetPlan.id;
    nextPlanName = targetPlan.name;
    nextPlanAmount = targetPlan.priceInr;
    nextExpiry = addDaysToIsoDate(todayIso(), targetPlan.durationDays);
    nextStatus = 'Active';
    if (diff > 0) {
      const gstDivisor = state.settings.gstEnabled ? 1 + state.settings.gstRatePercent / 100 : 1;
      const subtotal = Math.round(diff / gstDivisor);
      const invId = uniqueId('inv_upg');
      const invNumber = nextCodeNumber(state.invoices, 'INV-2026-', 201);
      const method = params.paymentMethod || 'UPI';
      newInvoice = {
        id: invId,
        invoiceNumber: invNumber,
        memberId: member.id,
        memberCode: member.memberCode,
        memberName: member.fullName,
        branchId: member.branchId,
        branchName: member.branchName,
        planName: `${targetPlan.name} (Upgrade Adjustment)`,
        issueDate: todayIso(),
        subtotalInr: subtotal,
        gstInr: diff - subtotal,
        totalAmountInr: diff,
        amountPaidInr: diff,
        pendingDueInr: 0,
        refundedInr: 0,
        paymentMethod: method,
        status: 'Paid',
        transactions: [
          {
            id: `tx_${invId}_p1`,
            invoiceId: invId,
            memberId: member.id,
            branchId: member.branchId,
            type: 'PAYMENT',
            amountInr: diff,
            method,
            date: todayIso(),
            referenceNo: `${invNumber}-P1`,
            status: 'Settled',
            note: `Plan upgrade differential for ${targetPlan.name}`,
          },
        ],
      };
    }
    logNote = `[${todayIso()}] ${params.action}d plan to ${targetPlan.name} (until ${nextExpiry}).`;
  } else if (params.action === 'Transfer') {
    const destBranch = state.branches.find((b) => b.id === params.targetBranchId);
    if (!destBranch) {
      throw new Error('Select a valid destination branch.');
    }
    if (destBranch.id === member.branchId) {
      throw new Error(`${member.fullName} is already assigned to ${destBranch.shortName}.`);
    }
    nextBranchId = destBranch.id;
    nextBranchName = destBranch.shortName;
    logNote = `[${todayIso()}] Transferred home branch from ${member.branchName} to ${destBranch.shortName}.`;
  } else if (params.action === 'Cancel') {
    nextStatus = 'Cancelled';
    nextPending = 0;
    // Waive open uncollected pending drafts on cancellation without touching historical settled Paid invoices
    nextInvoices = state.invoices.map((inv) => {
      if (inv.memberId !== member.id) return inv;
      if (inv.status === 'Pending' && inv.amountPaidInr === 0) {
        return { ...inv, isVoid: true, pendingDueInr: 0 };
      }
      return inv;
    });
    logNote = `[${todayIso()}] Membership cancelled in Demo Sandbox. Reason: ${params.reason || 'Member request'}`;
  }

  const nextMembers = state.members.map((m) =>
    m.id === member.id
      ? {
          ...m,
          status: nextStatus,
          expiryDate: nextExpiry,
          planId: nextPlanId,
          planName: nextPlanName,
          planAmountInr: nextPlanAmount,
          branchId: nextBranchId,
          branchName: nextBranchName,
          pendingDueInr: nextPending,
          notes: logNote ? [logNote, ...m.notes] : m.notes,
        }
      : m
  );

  return touch(
    state,
    {
      members: nextMembers,
      invoices: newInvoice ? [newInvoice, ...nextInvoices] : nextInvoices,
    },
    {
      actor: 'Gym Admin',
      action: `MEMBERSHIP_${params.action.toUpperCase()}`,
      module: 'Memberships',
      targetId: member.id,
      branchId: nextBranchId,
      summary: logNote || `Executed ${params.action} for ${member.fullName}.`,
    }
  );
}

// =============================================================================
// LEAD CRM CRUD & CONVERSION
// =============================================================================

export interface LeadInput {
  name: string;
  phone: string;
  email: string;
  branchId: string;
  source: DemoLead['source'];
  interestedPlan: string;
  interestedPlanId?: string;
  status: DemoLeadStage;
  followUpDate: string;
  assignedStaff: string;
  assignedStaffId?: string;
  trialBookingDate?: string;
  notes: string;
}

export function addDemoLead(state: DemoSandboxState, input: LeadInput): DemoSandboxState {
  const branch = state.branches.find((b) => b.id === input.branchId) || state.branches[0];
  const staffMatch =
    state.staff.find((s) => s.id === input.assignedStaffId || s.name === input.assignedStaff) ??
    state.staff[0];
  const planMatch = state.plans.find(
    (p) => p.id === input.interestedPlanId || p.name === input.interestedPlan
  );

  const created: DemoLead = {
    id: uniqueId('lead'),
    name: input.name.trim(),
    phone: input.phone.trim(),
    email:
      input.email.trim() ||
      `${input.name.toLowerCase().replace(/[^a-z]+/g, '.')}@demo.lead.local`,
    branchId: branch.id,
    branchName: branch.shortName,
    source: input.source,
    interestedPlan: planMatch?.name ?? input.interestedPlan,
    interestedPlanId: planMatch?.id,
    status: input.status,
    followUpDate: input.followUpDate || todayIso(),
    assignedStaff: staffMatch?.name || input.assignedStaff || 'Vikramaditya Rao',
    assignedStaffId: staffMatch?.id,
    trialBookingDate: input.trialBookingDate?.trim() || undefined,
    trialStatus:
      input.status === 'Trial Completed'
        ? 'Completed'
        : input.status === 'Trial Scheduled'
        ? 'Scheduled'
        : 'None',
    notes: input.notes.trim() || `Interested in ${input.interestedPlan} at ${branch.shortName}.`,
    activities: [
      {
        date: todayIso(),
        summary: `Lead created in Demo Sandbox (${input.source}).`,
        actor: staffMatch?.name || input.assignedStaff || 'Demo Admin',
      },
    ],
  };
  return touch(
    state,
    { leads: [created, ...state.leads] },
    {
      actor: 'Front Desk',
      action: 'LEAD_CREATED',
      module: 'Leads',
      targetId: created.id,
      branchId: branch.id,
      summary: `Added lead ${created.name} (${created.source} · ${created.interestedPlan}).`,
    }
  );
}

export function updateDemoLead(
  state: DemoSandboxState,
  leadId: string,
  updates: Partial<LeadInput> & {
    activityNote?: string;
    convertedMemberId?: string;
    convertedAt?: string;
  }
): DemoSandboxState {
  const targetLead = state.leads.find((l) => l.id === leadId);
  if (!targetLead) return state;

  if (
    updates.status === 'Converted' &&
    !updates.convertedMemberId &&
    targetLead.status !== 'Converted'
  ) {
    throw new Error(
      'Use "Convert to Member" to mark a lead as Converted so their member profile and invoice are created in sync.'
    );
  }

  const nextLeads = state.leads.map((l) => {
    if (l.id !== leadId) return l;
    const branch = updates.branchId
      ? state.branches.find((b) => b.id === updates.branchId)
      : undefined;
    const staffMatch = updates.assignedStaffId
      ? state.staff.find((s) => s.id === updates.assignedStaffId)
      : updates.assignedStaff
      ? state.staff.find((s) => s.name === updates.assignedStaff)
      : undefined;

    const newActivities = [...l.activities];
    if (updates.status && updates.status !== l.status) {
      newActivities.unshift({
        date: todayIso(),
        summary: `Stage updated from ${l.status} to ${updates.status}.`,
        actor: staffMatch?.name || updates.assignedStaff || l.assignedStaff,
      });
    }
    if (updates.activityNote?.trim()) {
      newActivities.unshift({
        date: todayIso(),
        summary: updates.activityNote.trim(),
        actor: staffMatch?.name || updates.assignedStaff || l.assignedStaff,
      });
    }

    const nextStatus = updates.status ?? l.status;
    let nextTrialStatus = l.trialStatus ?? 'None';
    if (nextStatus === 'Trial Scheduled') nextTrialStatus = 'Scheduled';
    else if (nextStatus === 'Trial Completed') nextTrialStatus = 'Completed';

    return {
      ...l,
      ...updates,
      branchId: branch ? branch.id : l.branchId,
      branchName: branch ? branch.shortName : l.branchName,
      assignedStaff: staffMatch ? staffMatch.name : updates.assignedStaff ?? l.assignedStaff,
      assignedStaffId: staffMatch ? staffMatch.id : updates.assignedStaffId ?? l.assignedStaffId,
      trialStatus: nextTrialStatus,
      activities: newActivities,
    };
  });

  return touch(
    state,
    { leads: nextLeads },
    {
      actor: 'Front Desk',
      action: 'LEAD_UPDATED',
      module: 'Leads',
      targetId: leadId,
      summary: `Updated lead ${leadId}${updates.status ? ` -> ${updates.status}` : ''}.`,
    }
  );
}

export function convertLeadToDemoMember(
  state: DemoSandboxState,
  leadId: string,
  options?: { planId?: string; idempotencyKey?: string }
): { state: DemoSandboxState; createdMember: DemoMember } {
  const lead = state.leads.find((l) => l.id === leadId);
  if (!lead) throw new Error('Lead not found.');

  if (lead.convertedMemberId) {
    const existingMember = state.members.find((m) => m.id === lead.convertedMemberId);
    if (options?.idempotencyKey && state.processedKeys.includes(options.idempotencyKey) && existingMember) {
      return { state, createdMember: existingMember };
    }
    throw new Error(
      `Lead "${lead.name}" is already converted to member ${existingMember?.memberCode ?? lead.convertedMemberId}.`
    );
  }
  if (lead.status === 'Converted') {
    throw new Error(`Lead "${lead.name}" is already marked Converted.`);
  }

  const matchingPlan =
    (options?.planId ? state.plans.find((p) => p.id === options.planId) : undefined) ||
    (lead.interestedPlanId ? state.plans.find((p) => p.id === lead.interestedPlanId) : undefined) ||
    state.plans.find((p) => p.name === lead.interestedPlan) ||
    state.plans[2] ||
    state.plans[0];

  const { state: withMember, created } = addDemoMember(state, {
    fullName: lead.name,
    mobile: lead.phone,
    email: lead.email,
    gender: 'Male',
    dateOfBirth: '1995-01-01',
    branchId: lead.branchId,
    planId: matchingPlan.id,
    startDate: todayIso(),
    paidAmountInr: matchingPlan.priceInr,
    fitnessGoal: 'General Wellness',
    bloodGroup: 'O+',
    address: `${lead.branchName}, Bengaluru`,
    emergencyContactName: 'Emergency Contact',
    emergencyContactPhone: lead.phone,
    paymentMethod: 'UPI',
    note: `Converted from Lead CRM (${lead.source}).`,
    convertedFromLeadId: lead.id,
    idempotencyKey: options?.idempotencyKey,
  });

  const finalState = updateDemoLead(withMember, leadId, {
    status: 'Converted',
    convertedMemberId: created.id,
    convertedAt: todayIso(),
    activityNote: `Converted to member ${created.memberCode} in Demo Sandbox.`,
  });

  return {
    state: finalState,
    createdMember: finalState.members.find((m) => m.id === created.id) ?? created,
  };
}

export function deleteDemoLead(state: DemoSandboxState, leadId: string): DemoSandboxState {
  return touch(
    state,
    { leads: state.leads.filter((l) => l.id !== leadId) },
    {
      actor: 'Front Desk',
      action: 'LEAD_DELETED',
      module: 'Leads',
      targetId: leadId,
      summary: `Removed lead ${leadId} from Demo Sandbox.`,
    }
  );
}

// =============================================================================
// ATTENDANCE & BIOMETRIC SIMULATOR CRUD
// =============================================================================

export function addDemoAttendanceRecord(
  state: DemoSandboxState,
  input: {
    memberId: string;
    method: DemoAttendanceRecord['method'];
    branchId?: string;
    entryTime?: string;
  }
): DemoSandboxState {
  const member = state.members.find((m) => m.id === input.memberId);
  if (!member) throw new Error('Select a valid demo member for check-in.');
  const branch =
    state.branches.find((b) => b.id === (input.branchId || member.branchId)) || state.branches[0];
  const branchDevice =
    state.devices.find((d) => d.branchId === branch.id) || state.devices[0];

  let status: DemoAttendanceRecord['status'] = 'Allowed';
  let reason = 'Active membership verified (Demo Sandbox)';
  if (member.status === 'Expired') {
    status = 'Denied';
    reason = 'Membership expired — renewal required (raw event preserved)';
  } else if (member.status === 'Frozen') {
    status = 'Denied';
    reason = 'Membership currently frozen (raw event preserved)';
  } else if (member.status === 'Cancelled') {
    status = 'Denied';
    reason = 'Membership cancelled (raw event preserved)';
  }

  const entryTime = input.entryTime?.trim() || nowTimeLabel();
  const created: DemoAttendanceRecord = {
    id: uniqueId('att'),
    memberId: member.id,
    memberCode: member.memberCode,
    memberName: member.fullName,
    branchId: branch.id,
    branchName: branch.shortName,
    date: todayIso(),
    entryTime,
    exitTime: '—',
    method: input.method,
    status,
    reason,
    deviceName:
      input.method === 'QR' || input.method === 'Manual'
        ? 'Front Desk / App QR (Demo)'
        : branchDevice?.name || 'Simulated Turnstile',
    dataLabel: 'TEST DATA',
  };

  const nextMembers = state.members.map((m) =>
    m.id === member.id
      ? {
          ...m,
          lastCheckIn: `${todayIso()} ${entryTime}`,
          totalVisits30d: status === 'Allowed' ? m.totalVisits30d + 1 : m.totalVisits30d,
        }
      : m
  );

  return touch(
    state,
    {
      attendance: [created, ...state.attendance],
      members: nextMembers,
    },
    {
      actor: 'Access Control',
      action: 'ATTENDANCE_RECORDED',
      module: 'Attendance',
      targetId: created.id,
      branchId: branch.id,
      summary: `${member.fullName} check-in (${input.method}): ${status}.`,
    }
  );
}

export function updateDemoAttendanceOutcome(
  state: DemoSandboxState,
  recordId: string,
  status: DemoAttendanceRecord['status'],
  reason: string
): DemoSandboxState {
  const existing = state.attendance.find((a) => a.id === recordId);
  const incrementVisit =
    existing && existing.status !== 'Allowed' && status === 'Allowed' ? 1 : 0;

  const nextMembers =
    incrementVisit && existing
      ? state.members.map((m) =>
          m.id === existing.memberId ? { ...m, totalVisits30d: m.totalVisits30d + 1 } : m
        )
      : state.members;

  return touch(
    state,
    {
      attendance: state.attendance.map((a) =>
        a.id === recordId ? { ...a, status, reason } : a
      ),
      members: nextMembers,
    },
    {
      actor: 'Front Desk',
      action: 'ATTENDANCE_RESOLVED',
      module: 'Attendance',
      targetId: recordId,
      summary: `Resolved attendance event ${recordId} -> ${status}.`,
    }
  );
}

export function simulateBiometricDeviceSync(
  state: DemoSandboxState,
  deviceId: string
): DemoSandboxState {
  return touch(state, {
    devices: state.devices.map((d) =>
      d.id === deviceId
        ? {
            ...d,
            pendingQueue: 0,
            status: 'Simulated Online',
            lastSync: `${todayIso()} ${nowTimeLabel()} IST`,
          }
        : d
    ),
  });
}

// =============================================================================
// BILLING, INVOICES, PAYMENT LEDGERS & REFUNDS
// =============================================================================

export function createDemoInvoice(
  state: DemoSandboxState,
  input: {
    memberId: string;
    planName?: string;
    totalAmountInr: number;
    amountPaidInr: number;
    paymentMethod: DemoInvoice['paymentMethod'];
    idempotencyKey?: string;
  }
): DemoSandboxState {
  if (input.idempotencyKey && state.processedKeys.includes(input.idempotencyKey)) {
    return state;
  }

  const member = state.members.find((m) => m.id === input.memberId);
  if (!member) throw new Error('Member is required to create an invoice.');

  const rawTotal = Number(input.totalAmountInr);
  const rawPaid = Number(input.amountPaidInr);
  if (!Number.isFinite(rawTotal) || rawTotal <= 0) {
    throw new Error('Invoice total amount must be greater than ₹0.');
  }
  if (!Number.isFinite(rawPaid) || rawPaid < 0) {
    throw new Error('Paid amount cannot be negative.');
  }
  const total = Math.round(rawTotal);
  const paid = Math.round(rawPaid);
  if (paid > total) {
    throw new Error(`Paid amount (₹${paid.toLocaleString('en-IN')}) cannot exceed invoice total (₹${total.toLocaleString('en-IN')}).`);
  }
  const pending = Math.max(0, total - paid);
  const gstDivisor = state.settings.gstEnabled ? 1 + state.settings.gstRatePercent / 100 : 1;
  const subtotalInr = Math.round(total / gstDivisor);
  const gstInr = total - subtotalInr;

  const status: DemoInvoice['status'] =
    pending === 0 ? 'Paid' : paid === 0 ? 'Pending' : 'Partial';
  const invId = uniqueId('inv');
  const invNumber = nextCodeNumber(state.invoices, 'INV-2026-', 201);

  const transactions: DemoPaymentTransaction[] =
    paid > 0
      ? [
          {
            id: `tx_${invId}_p1`,
            invoiceId: invId,
            memberId: member.id,
            branchId: member.branchId,
            type: 'PAYMENT',
            amountInr: paid,
            method: input.paymentMethod,
            date: todayIso(),
            referenceNo: `${invNumber}-P1`,
            status: 'Settled',
            note: `Invoice settlement (${input.planName?.trim() || member.planName})`,
          },
        ]
      : [];

  const created: DemoInvoice = {
    id: invId,
    invoiceNumber: invNumber,
    memberId: member.id,
    memberCode: member.memberCode,
    memberName: member.fullName,
    branchId: member.branchId,
    branchName: member.branchName,
    planName: input.planName?.trim() || member.planName,
    issueDate: todayIso(),
    subtotalInr,
    gstInr,
    totalAmountInr: total,
    amountPaidInr: paid,
    pendingDueInr: pending,
    refundedInr: 0,
    paymentMethod: input.paymentMethod,
    status,
    transactions,
  };

  return touch(
    state,
    {
      invoices: [created, ...state.invoices],
    },
    {
      actor: 'Billing Desk',
      action: 'INVOICE_CREATED',
      module: 'Billing',
      targetId: created.id,
      branchId: member.branchId,
      summary: `Issued ${invNumber} for ${member.fullName} (₹${total.toLocaleString('en-IN')}, paid ₹${paid.toLocaleString('en-IN')}).`,
    },
    input.idempotencyKey
  );
}

export function recordSimulatedInvoicePayment(
  state: DemoSandboxState,
  params: {
    invoiceId: string;
    amountInr: number;
    paymentMethod: DemoInvoice['paymentMethod'];
    idempotencyKey?: string;
  }
): DemoSandboxState {
  if (params.idempotencyKey && state.processedKeys.includes(params.idempotencyKey)) {
    return state;
  }

  const inv = state.invoices.find((i) => i.id === params.invoiceId);
  if (!inv) throw new Error('Invoice not found.');
  if (inv.isVoid || inv.status === 'Refunded') {
    throw new Error('Payments cannot be recorded on a void or refunded invoice.');
  }
  if (inv.pendingDueInr <= 0) {
    throw new Error(`Invoice ${inv.invoiceNumber} has no pending due.`);
  }
  const rawPay = Number(params.amountInr);
  if (!Number.isFinite(rawPay) || rawPay <= 0) {
    throw new Error('Payment amount must be greater than ₹0.');
  }
  const applied = Math.round(rawPay);
  if (applied > inv.pendingDueInr) {
    throw new Error(
      `Payment amount (₹${applied.toLocaleString('en-IN')}) exceeds pending due (₹${inv.pendingDueInr.toLocaleString('en-IN')}).`
    );
  }
  const newPaid = inv.amountPaidInr + applied;
  const newPending = Math.max(0, inv.pendingDueInr - applied);
  const newStatus: DemoInvoice['status'] = newPending === 0 ? 'Paid' : 'Partial';

  const existingTx = Array.isArray(inv.transactions) ? inv.transactions : [];
  const nextTx: DemoPaymentTransaction = {
    id: uniqueId(`tx_${inv.id}`),
    invoiceId: inv.id,
    memberId: inv.memberId,
    branchId: inv.branchId,
    type: 'PAYMENT',
    amountInr: applied,
    method: params.paymentMethod,
    date: todayIso(),
    referenceNo: `${inv.invoiceNumber}-P${existingTx.length + 1}`,
    status: 'Settled',
    note: `Simulated balance collection (${params.paymentMethod})`,
  };

  const nextInvoices = state.invoices.map((i) =>
    i.id === inv.id
      ? {
          ...i,
          amountPaidInr: newPaid,
          pendingDueInr: newPending,
          paymentMethod: params.paymentMethod,
          status: newStatus,
          transactions: [...existingTx, nextTx],
        }
      : i
  );

  const nextMembers = state.members.map((m) =>
    m.id === inv.memberId
      ? {
          ...m,
          notes: [
            `[${todayIso()}] Simulated payment ₹${applied.toLocaleString('en-IN')} via ${params.paymentMethod} (${inv.invoiceNumber}).`,
            ...m.notes,
          ],
        }
      : m
  );

  return touch(
    state,
    { invoices: nextInvoices, members: nextMembers },
    {
      actor: 'Billing Desk',
      action: 'PAYMENT_RECORDED',
      module: 'Billing',
      targetId: inv.id,
      branchId: inv.branchId,
      summary: `Collected ₹${applied.toLocaleString('en-IN')} on ${inv.invoiceNumber} (${params.paymentMethod}).`,
    },
    params.idempotencyKey
  );
}

export function refundDemoInvoice(
  state: DemoSandboxState,
  invoiceId: string,
  options?: { amountInr?: number; reason?: string; idempotencyKey?: string }
): DemoSandboxState {
  if (options?.idempotencyKey && state.processedKeys.includes(options.idempotencyKey)) {
    return state;
  }

  const inv = state.invoices.find((i) => i.id === invoiceId);
  if (!inv) throw new Error('Invoice not found.');
  if (inv.isVoid || inv.status === 'Refunded' || inv.amountPaidInr <= 0) {
    throw new Error('Only settled non-void invoices with net collected amount can be refunded.');
  }

  let refundAmt = inv.amountPaidInr;
  if (options?.amountInr !== undefined) {
    const rawRefund = Number(options.amountInr);
    if (!Number.isFinite(rawRefund) || rawRefund <= 0) {
      throw new Error('Refund amount must be greater than ₹0.');
    }
    refundAmt = Math.round(rawRefund);
    if (refundAmt > inv.amountPaidInr) {
      throw new Error(
        `Refund amount (₹${refundAmt.toLocaleString('en-IN')}) cannot exceed net collected amount (₹${inv.amountPaidInr.toLocaleString('en-IN')}).`
      );
    }
  }

  const existingTx: DemoPaymentTransaction[] =
    Array.isArray(inv.transactions) && inv.transactions.length > 0
      ? inv.transactions
      : [
          {
            id: `tx_${inv.id}_p1`,
            invoiceId: inv.id,
            memberId: inv.memberId,
            branchId: inv.branchId,
            type: 'PAYMENT',
            amountInr: inv.amountPaidInr,
            method: inv.paymentMethod,
            date: inv.issueDate,
            referenceNo: `${inv.invoiceNumber}-P1`,
            status: 'Settled',
            note: 'Historical settled collection',
          },
        ];

  const refundTx: DemoPaymentTransaction = {
    id: uniqueId(`tx_${inv.id}_ref`),
    invoiceId: inv.id,
    memberId: inv.memberId,
    branchId: inv.branchId,
    type: 'REFUND',
    amountInr: refundAmt,
    method: inv.paymentMethod,
    date: todayIso(),
    referenceNo: `${inv.invoiceNumber}-R${existingTx.length + 1}`,
    status: 'Settled',
    note: options?.reason?.trim() || 'Simulated refund processed',
  };

  const remainingNet = Math.max(0, inv.amountPaidInr - refundAmt);
  const newTotalRefunded = inv.refundedInr + refundAmt;
  const newPending = remainingNet === 0 ? 0 : inv.pendingDueInr;
  const nextStatus: DemoInvoice['status'] =
    remainingNet === 0 ? 'Refunded' : newPending > 0 ? 'Partial' : 'Paid';

  const nextInvoices = state.invoices.map((i) =>
    i.id === invoiceId
      ? {
          ...i,
          amountPaidInr: remainingNet,
          pendingDueInr: newPending,
          refundedInr: newTotalRefunded,
          status: nextStatus,
          transactions: [...existingTx, refundTx],
        }
      : i
  );

  const nextMembers = state.members.map((m) =>
    m.id === inv.memberId
      ? {
          ...m,
          notes: [
            `[${todayIso()}] Simulated refund ₹${refundAmt.toLocaleString('en-IN')} on ${inv.invoiceNumber}.`,
            ...m.notes,
          ],
        }
      : m
  );

  return touch(
    state,
    { invoices: nextInvoices, members: nextMembers },
    {
      actor: 'Billing Desk',
      action: 'INVOICE_REFUNDED',
      module: 'Billing',
      targetId: invoiceId,
      branchId: inv.branchId,
      summary: `Refunded ₹${refundAmt.toLocaleString('en-IN')} on ${inv.invoiceNumber}.`,
    },
    options?.idempotencyKey
  );
}

export function deleteDemoInvoice(state: DemoSandboxState, invoiceId: string): DemoSandboxState {
  const inv = state.invoices.find((i) => i.id === invoiceId);
  if (!inv) return state;
  const remainingInvoices = state.invoices.filter((i) => i.id !== invoiceId);
  const memberHasOtherInvoices = remainingInvoices.some(
    (i) => !i.isVoid && i.memberId === inv.memberId
  );
  const nextMembers = memberHasOtherInvoices
    ? state.members
    : state.members.map((m) =>
        m.id === inv.memberId ? { ...m, paidAmountInr: 0, pendingDueInr: 0 } : m
      );

  return touch(
    state,
    {
      invoices: remainingInvoices,
      members: nextMembers,
    },
    {
      actor: 'Billing Desk',
      action: 'INVOICE_DELETED',
      module: 'Billing',
      targetId: invoiceId,
      branchId: inv.branchId,
      summary: `Removed demo invoice ${inv.invoiceNumber}.`,
    }
  );
}

// =============================================================================
// EXPENSES & VENDOR DIRECTORY CRUD
// =============================================================================

export interface ExpenseInput {
  title: string;
  category: DemoExpense['category'];
  vendor: string;
  vendorId?: string;
  branchId: string;
  date: string;
  amountInr: number;
  paymentMode: DemoExpense['paymentMode'];
  status: DemoExpense['status'];
  paymentStatus?: 'Paid' | 'Unpaid';
  staffId?: string;
  equipmentId?: string;
  serviceRecordId?: string;
  payPeriod?: string;
  adjustmentNote?: string;
}

export function addDemoExpense(state: DemoSandboxState, input: ExpenseInput): DemoSandboxState {
  const branch = state.branches.find((b) => b.id === input.branchId) || state.branches[0];
  const vendorMatch =
    (input.vendorId ? state.vendors.find((v) => v.id === input.vendorId) : undefined) ||
    state.vendors.find((v) => v.name.toLowerCase() === input.vendor.trim().toLowerCase());
  const paymentStatus = input.paymentStatus ?? 'Paid';
  const payPeriod =
    input.category === 'Salaries' ? input.payPeriod?.trim() || CURRENT_PAY_PERIOD : input.payPeriod;

  if (input.category === 'Salaries' && input.staffId && paymentStatus === 'Unpaid') {
    const duplicate = state.expenses.find(
      (e) =>
        e.category === 'Salaries' &&
        e.staffId === input.staffId &&
        (e.paymentStatus ?? 'Paid') === 'Unpaid' &&
        (e.payPeriod || CURRENT_PAY_PERIOD) === payPeriod
    );
    if (duplicate) {
      throw new Error(
        `An unpaid salary voucher (${duplicate.voucherNo}) already exists for this staff member for ${payPeriod}. Edit the Staff salary or update the existing voucher instead.`
      );
    }
  }

  const created: DemoExpense = {
    id: `exp_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    voucherNo: nextCodeNumber(state.expenses, 'EXP-', 1201),
    title: input.title.trim(),
    category: input.category,
    vendor: vendorMatch?.name ?? input.vendor.trim(),
    vendorId: vendorMatch?.id,
    branchId: branch.id,
    branchName: branch.shortName,
    date: input.date || todayIso(),
    amountInr: Math.max(0, Math.round(Number(input.amountInr) || 0)),
    paymentMode: input.paymentMode,
    status: input.status,
    paymentStatus,
    staffId: input.staffId,
    equipmentId: input.equipmentId,
    serviceRecordId: input.serviceRecordId,
    payPeriod,
    adjustmentNote: input.adjustmentNote,
  };
  return touch(
    state,
    { expenses: [created, ...state.expenses] },
    {
      actor: 'Accounts Desk',
      action: 'EXPENSE_CREATED',
      module: 'Expenses',
      targetId: created.id,
      branchId: branch.id,
      summary: `Logged ${created.paymentStatus} ${created.category} expense "${created.title}" (₹${created.amountInr.toLocaleString('en-IN')}).`,
    }
  );
}

export function updateDemoExpense(
  state: DemoSandboxState,
  expenseId: string,
  updates: Partial<ExpenseInput>
): DemoSandboxState {
  const target = state.expenses.find((e) => e.id === expenseId);
  if (
    target &&
    target.category === 'Salaries' &&
    (target.paymentStatus ?? 'Paid') === 'Paid' &&
    ((updates.amountInr !== undefined && updates.amountInr !== target.amountInr) ||
      (updates.paymentStatus !== undefined && updates.paymentStatus !== 'Paid'))
  ) {
    throw new Error(
      'Settled Paid salary transactions are immutable and cannot have their amount altered.'
    );
  }

  const nextCategory = updates.category ?? target?.category;
  const nextPaymentStatus = updates.paymentStatus ?? target?.paymentStatus ?? 'Paid';
  const nextStaffId = updates.staffId ?? target?.staffId;
  const nextPayPeriod = updates.payPeriod ?? target?.payPeriod ?? CURRENT_PAY_PERIOD;
  if (nextCategory === 'Salaries' && nextStaffId && nextPaymentStatus === 'Unpaid') {
    const duplicate = state.expenses.find(
      (e) =>
        e.id !== expenseId &&
        e.category === 'Salaries' &&
        e.staffId === nextStaffId &&
        (e.paymentStatus ?? 'Paid') === 'Unpaid' &&
        (e.payPeriod || CURRENT_PAY_PERIOD) === nextPayPeriod
    );
    if (duplicate) {
      throw new Error(
        `An unpaid salary voucher (${duplicate.voucherNo}) already exists for this staff member for ${nextPayPeriod}.`
      );
    }
  }

  const nextExpenses = state.expenses.map((e) => {
    if (e.id !== expenseId) return e;
    const branch = updates.branchId
      ? state.branches.find((b) => b.id === updates.branchId)
      : undefined;
    const vendorMatch = updates.vendorId
      ? state.vendors.find((v) => v.id === updates.vendorId)
      : undefined;
    return {
      ...e,
      ...updates,
      vendor: vendorMatch ? vendorMatch.name : updates.vendor ?? e.vendor,
      vendorId: vendorMatch ? vendorMatch.id : updates.vendorId ?? e.vendorId,
      amountInr:
        updates.amountInr !== undefined
          ? Math.max(0, Math.round(Number(updates.amountInr)))
          : e.amountInr,
      branchId: branch ? branch.id : e.branchId,
      branchName: branch ? branch.shortName : e.branchName,
    };
  });

  // If an Unpaid staff-linked salary voucher amount was directly edited, update the authoritative staff salary & history
  let nextStaff = state.staff;
  const resolvedStaffId = updates.staffId ?? target?.staffId;
  const effectiveStatus = updates.paymentStatus ?? target?.paymentStatus ?? 'Paid';
  if (
    target &&
    target.category === 'Salaries' &&
    resolvedStaffId &&
    effectiveStatus === 'Unpaid' &&
    updates.amountInr !== undefined
  ) {
    const revisedAmt = Math.max(0, Math.round(Number(updates.amountInr)));
    nextStaff = state.staff.map((st) => {
      if (st.id !== resolvedStaffId || st.monthlySalaryPreviewInr === revisedAmt) return st;
      return {
        ...st,
        monthlySalaryPreviewInr: revisedAmt,
        salaryHistory: [
          {
            id: `sal_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            date: todayIso(),
            previousSalaryInr: st.monthlySalaryPreviewInr,
            newSalaryInr: revisedAmt,
            reason: `Synced from unpaid payroll voucher ${target.voucherNo}`,
            actor: 'Accounts Desk',
          },
          ...(st.salaryHistory ?? []),
        ],
      };
    });
  }

  return touch(
    state,
    { expenses: nextExpenses, staff: nextStaff },
    {
      actor: 'Accounts Desk',
      action: 'EXPENSE_UPDATED',
      module: 'Expenses',
      targetId: expenseId,
      summary: `Updated expense voucher ${target?.voucherNo ?? expenseId}.`,
    }
  );
}

export function markExpensePaid(
  state: DemoSandboxState,
  expenseId: string,
  paymentMode?: DemoExpense['paymentMode']
): DemoSandboxState {
  const target = state.expenses.find((e) => e.id === expenseId);
  if (!target || target.paymentStatus === 'Paid') return state;

  const nextExpenses = state.expenses.map((e) =>
    e.id === expenseId
      ? {
          ...e,
          paymentStatus: 'Paid' as const,
          date: todayIso(),
          paymentMode: paymentMode ?? e.paymentMode,
          adjustmentNote: `${e.adjustmentNote ? `${e.adjustmentNote} · ` : ''}Marked Paid on ${todayIso()}`,
        }
      : e
  );

  return touch(
    state,
    { expenses: nextExpenses },
    {
      actor: 'Accounts Desk',
      action: 'EXPENSE_PAID',
      module: 'Expenses',
      targetId: expenseId,
      branchId: target.branchId,
      summary: `Settled unpaid voucher ${target.voucherNo} (${target.title}, ₹${target.amountInr.toLocaleString('en-IN')}).`,
    }
  );
}

export function deleteDemoExpense(state: DemoSandboxState, expenseId: string): DemoSandboxState {
  const target = state.expenses.find((e) => e.id === expenseId);
  if (target && target.category === 'Salaries' && (target.paymentStatus ?? 'Paid') === 'Paid') {
    throw new Error('Historical Paid salary transactions cannot be deleted.');
  }
  return touch(
    state,
    { expenses: state.expenses.filter((e) => e.id !== expenseId) },
    {
      actor: 'Accounts Desk',
      action: 'EXPENSE_DELETED',
      module: 'Expenses',
      targetId: expenseId,
      branchId: target?.branchId,
      summary: `Deleted expense ${target?.voucherNo ?? expenseId}.`,
    }
  );
}

export function addDemoVendor(
  state: DemoSandboxState,
  input: Omit<DemoVendor, 'id'>
): DemoSandboxState {
  const created: DemoVendor = {
    ...input,
    id: `ven_${Date.now()}`,
  };
  return touch(
    state,
    { vendors: [created, ...state.vendors] },
    {
      actor: 'Accounts Desk',
      action: 'VENDOR_CREATED',
      module: 'Expenses',
      targetId: created.id,
      branchId: created.branchId,
      summary: `Added vendor "${created.name}" (${created.category}).`,
    }
  );
}

export function updateDemoVendor(
  state: DemoSandboxState,
  vendorId: string,
  updates: Partial<Omit<DemoVendor, 'id'>>
): DemoSandboxState {
  return touch(
    state,
    {
      vendors: state.vendors.map((v) => (v.id === vendorId ? { ...v, ...updates } : v)),
    },
    {
      actor: 'Accounts Desk',
      action: 'VENDOR_UPDATED',
      module: 'Expenses',
      targetId: vendorId,
      summary: `Updated vendor ${updates.name ?? vendorId}; linked expenses synchronized.`,
    }
  );
}

// =============================================================================
// STAFF, TRAINERS, CLASSES, PT SESSIONS & EQUIPMENT CRUD
// =============================================================================

export interface StaffInput {
  name: string;
  designation: string;
  isTrainer: boolean;
  specialization?: string;
  branchId: string;
  phone: string;
  email: string;
  monthlySalaryPreviewInr: number;
  status?: DemoStaff['status'];
  salaryChangeReason?: string;
}

export function addDemoStaff(state: DemoSandboxState, input: StaffInput): DemoSandboxState {
  const branch = state.branches.find((b) => b.id === input.branchId) || state.branches[0];
  const salary = Math.max(0, Math.round(Number(input.monthlySalaryPreviewInr) || 0));
  const status: DemoStaff['status'] = input.status ?? 'Active';
  const created: DemoStaff = {
    id: uniqueId('st'),
    empCode: nextCodeNumber(state.staff, 'EMP-', 101),
    name: input.name.trim(),
    designation: input.designation.trim(),
    isTrainer: input.isTrainer,
    specialization: input.isTrainer
      ? input.specialization?.trim() || 'Strength & Conditioning'
      : undefined,
    branchId: branch.id,
    branchName: branch.shortName,
    joiningDate: todayIso(),
    phone: input.phone.trim(),
    email:
      input.email.trim() ||
      `${input.name.toLowerCase().replace(/[^a-z]+/g, '.')}@demo.apexiron.local`,
    monthlySalaryPreviewInr: salary,
    attendanceDaysThisMonth: 1,
    leavesTaken: 0,
    activePtClients: input.isTrainer ? 0 : undefined,
    rating: input.isTrainer ? 4.8 : undefined,
    status,
    salaryHistory: [
      {
        id: `sal_${Date.now()}_init`,
        date: todayIso(),
        previousSalaryInr: 0,
        newSalaryInr: salary,
        reason: 'Initial onboarding salary rate',
        actor: 'Gym Admin',
      },
    ],
  };

  // Create linked Unpaid payroll voucher for current salary cycle
  const unpaidPayroll: DemoExpense = {
    id: `exp_payroll_unpaid_${created.id}`,
    voucherNo: `PAY-${created.empCode}`,
    title: `Pending ${CURRENT_PAY_PERIOD} Payroll — ${created.name}`,
    category: 'Salaries',
    vendor: 'Internal Payroll',
    branchId: branch.id,
    branchName: branch.shortName,
    date: '2026-12-31',
    amountInr: status === 'Inactive' ? 0 : salary,
    paymentMode: 'Bank Transfer',
    status: 'Recurring',
    paymentStatus: 'Unpaid',
    staffId: created.id,
    payPeriod: CURRENT_PAY_PERIOD,
    adjustmentNote: 'Auto-created from Staff onboarding',
  };

  return touch(
    state,
    {
      staff: [created, ...state.staff],
      expenses: [unpaidPayroll, ...state.expenses],
    },
    {
      actor: 'Gym Admin',
      action: 'STAFF_CREATED',
      module: 'Staff',
      targetId: created.id,
      branchId: branch.id,
      summary: `Onboarded ${created.name} (${created.designation}) with synced unpaid payroll ₹${salary.toLocaleString('en-IN')}.`,
    }
  );
}

/**
 * Updates staff details and automatically syncs:
 * 1) Authoritative salary rate + salaryHistory on Staff
 * 2) Future / Unpaid salary expenses (Salaries + staffId + Unpaid) — single voucher per (staffId, payPeriod)
 * 3) Staff status = Inactive zeroes/waives future unpaid salary without altering Paid salary transactions
 * 4) Trainer name / branch across Classes, PT Sessions, and Leads
 * Historical Paid salary vouchers remain 100% immutable!
 */
export function updateDemoStaff(
  state: DemoSandboxState,
  staffId: string,
  updates: Partial<StaffInput> & { attendanceDaysThisMonth?: number; leavesTaken?: number }
): DemoSandboxState {
  const existing = state.staff.find((s) => s.id === staffId);
  if (!existing) return state;

  const branch = updates.branchId
    ? state.branches.find((b) => b.id === updates.branchId)
    : undefined;
  const revisedName = updates.name?.trim() || existing.name;
  const revisedSalary =
    updates.monthlySalaryPreviewInr !== undefined
      ? Math.max(0, Math.round(Number(updates.monthlySalaryPreviewInr)))
      : existing.monthlySalaryPreviewInr;
  const revisedStatus: DemoStaff['status'] = updates.status ?? existing.status ?? 'Active';
  const nextBranchId = branch ? branch.id : existing.branchId;
  const nextBranchName = branch ? branch.shortName : existing.branchName;
  const salaryChanged = revisedSalary !== existing.monthlySalaryPreviewInr;

  const nextHistory = salaryChanged
    ? [
        {
          id: `sal_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          date: todayIso(),
          previousSalaryInr: existing.monthlySalaryPreviewInr,
          newSalaryInr: revisedSalary,
          reason:
            updates.salaryChangeReason?.trim() ||
            `Salary revised from ₹${existing.monthlySalaryPreviewInr.toLocaleString('en-IN')} to ₹${revisedSalary.toLocaleString('en-IN')}`,
          actor: 'Gym Admin',
        },
        ...(existing.salaryHistory ?? []),
      ]
    : existing.salaryHistory;

  const nextStaff = state.staff.map((st) => {
    if (st.id !== staffId) return st;
    const { salaryChangeReason: _omitReason, ...cleanUpdates } = updates;
    void _omitReason;
    return {
      ...st,
      ...cleanUpdates,
      name: revisedName,
      monthlySalaryPreviewInr: revisedSalary,
      status: revisedStatus,
      branchId: nextBranchId,
      branchName: nextBranchName,
      salaryHistory: nextHistory,
    };
  });

  // Sync ONLY Unpaid salary expenses for this staff member (deduplicated per payPeriod); NEVER mutate Paid transactions
  let hasUnpaidCurrentCycle = false;
  const nextExpenses: DemoExpense[] = [];

  for (const exp of state.expenses) {
    const isLinkedByStaffId = exp.staffId === staffId;
    const isUnlinkedNameMatch =
      !exp.staffId &&
      exp.category === 'Salaries' &&
      (exp.paymentStatus ?? 'Paid') === 'Unpaid' &&
      `${exp.title} ${exp.vendor}`.toLowerCase().includes(existing.name.toLowerCase());

    if (
      exp.category === 'Salaries' &&
      (exp.paymentStatus ?? 'Paid') === 'Unpaid' &&
      (isLinkedByStaffId || isUnlinkedNameMatch)
    ) {
      const period = exp.payPeriod || CURRENT_PAY_PERIOD;
      if (period === CURRENT_PAY_PERIOD) {
        if (hasUnpaidCurrentCycle) {
          // Deduplicate extra unpaid payroll vouchers for the same staff & pay period
          continue;
        }
        hasUnpaidCurrentCycle = true;
      }

      const effectiveAmount = revisedStatus === 'Inactive' ? 0 : revisedSalary;
      const note =
        revisedStatus === 'Inactive'
          ? `Waived (₹0) — staff marked Inactive on ${todayIso()}`
          : salaryChanged
          ? `Adjusted from ₹${existing.monthlySalaryPreviewInr.toLocaleString('en-IN')} to ₹${revisedSalary.toLocaleString('en-IN')} on ${todayIso()}`
          : exp.adjustmentNote;

      nextExpenses.push({
        ...exp,
        staffId,
        payPeriod: period,
        title: `Pending ${period} Payroll — ${revisedName}`,
        branchId: nextBranchId,
        branchName: nextBranchName,
        amountInr: effectiveAmount,
        adjustmentNote: note,
      });
      continue;
    }

    nextExpenses.push(exp);
  }

  const hasPaidCurrentCycle = nextExpenses.some(
    (e) =>
      e.category === 'Salaries' &&
      e.staffId === staffId &&
      (e.paymentStatus ?? 'Paid') === 'Paid' &&
      (e.payPeriod || CURRENT_PAY_PERIOD) === CURRENT_PAY_PERIOD
  );

  if (!hasUnpaidCurrentCycle && !hasPaidCurrentCycle && revisedStatus !== 'Inactive') {
    nextExpenses.unshift({
      id: `exp_payroll_unpaid_${staffId}`,
      voucherNo: `PAY-${existing.empCode}`,
      title: `Pending ${CURRENT_PAY_PERIOD} Payroll — ${revisedName}`,
      category: 'Salaries',
      vendor: 'Internal Payroll',
      branchId: nextBranchId,
      branchName: nextBranchName,
      date: '2026-12-31',
      amountInr: revisedSalary,
      paymentMode: 'Bank Transfer',
      status: 'Recurring',
      paymentStatus: 'Unpaid',
      staffId,
      payPeriod: CURRENT_PAY_PERIOD,
      adjustmentNote: salaryChanged
        ? `Adjusted from ₹${existing.monthlySalaryPreviewInr.toLocaleString('en-IN')} to ₹${revisedSalary.toLocaleString('en-IN')} on ${todayIso()}`
        : 'Auto-synced with Staff salary revision',
    });
  }

  return touch(
    state,
    {
      staff: nextStaff,
      expenses: nextExpenses,
    },
    {
      actor: 'Gym Admin',
      action: 'STAFF_UPDATED',
      module: 'Staff',
      targetId: staffId,
      branchId: nextBranchId,
      summary: `Updated ${revisedName} (Status: ${revisedStatus}, Salary: ₹${revisedSalary.toLocaleString('en-IN')}); unpaid payroll synced, paid history preserved.`,
    }
  );
}

export function deleteDemoStaff(state: DemoSandboxState, staffId: string): DemoSandboxState {
  // Remove draft unpaid payroll voucher for this staff while NEVER removing historical Paid salary records
  const nextExpenses = state.expenses.filter(
    (e) => !(e.category === 'Salaries' && e.staffId === staffId && e.paymentStatus === 'Unpaid')
  );
  return touch(
    state,
    {
      staff: state.staff.filter((s) => s.id !== staffId),
      expenses: nextExpenses,
    },
    {
      actor: 'Gym Admin',
      action: 'STAFF_DELETED',
      module: 'Staff',
      targetId: staffId,
      summary: `Removed staff ${staffId} and waived pending unpaid payroll (settled Paid history kept).`,
    }
  );
}

export interface ClassInput {
  title: string;
  category: DemoGymClass['category'];
  trainerName: string;
  trainerId?: string;
  branchId: string;
  daySchedule: string;
  timeSlot: string;
  capacity: number;
}

export function addDemoClass(state: DemoSandboxState, input: ClassInput): DemoSandboxState {
  const branch = state.branches.find((b) => b.id === input.branchId) || state.branches[0];
  const trainer =
    (input.trainerId ? state.staff.find((s) => s.id === input.trainerId) : undefined) ||
    state.staff.find((s) => s.name === input.trainerName.trim());

  const created: DemoGymClass = {
    id: uniqueId('cls'),
    title: input.title.trim(),
    category: input.category,
    trainerId: trainer?.id,
    trainerName: trainer?.name ?? input.trainerName.trim(),
    branchId: branch.id,
    branchName: branch.shortName,
    daySchedule: input.daySchedule.trim(),
    timeSlot: input.timeSlot.trim(),
    capacity: Math.max(1, Number(input.capacity) || 15),
    bookedCount: 0,
    bookedMembers: [],
    bookings: [],
  };
  return touch(
    state,
    { classes: [created, ...state.classes] },
    {
      actor: 'Operations',
      action: 'CLASS_CREATED',
      module: 'Classes',
      targetId: created.id,
      branchId: branch.id,
      summary: `Scheduled class "${created.title}" with ${created.trainerName}.`,
    }
  );
}

export function updateDemoClass(
  state: DemoSandboxState,
  classId: string,
  updates: Partial<ClassInput>
): DemoSandboxState {
  const existingClass = state.classes.find((c) => c.id === classId);
  if (!existingClass) return state;

  if (updates.capacity !== undefined) {
    const parsedCap = Math.round(Number(updates.capacity));
    if (!Number.isFinite(parsedCap) || parsedCap < 1) {
      throw new Error('Class capacity must be at least 1.');
    }
    const confirmedCount = Array.isArray(existingClass.bookings)
      ? existingClass.bookings.filter((b) => b.status === 'Confirmed').length
      : existingClass.bookedCount;
    if (parsedCap < confirmedCount) {
      throw new Error(
        `Cannot reduce capacity to ${parsedCap} while ${confirmedCount} confirmed bookings exist.`
      );
    }
  }

  const nextClasses = state.classes.map((c) => {
    if (c.id !== classId) return c;
    const branch = updates.branchId
      ? state.branches.find((b) => b.id === updates.branchId)
      : undefined;
    const trainer = updates.trainerId
      ? state.staff.find((s) => s.id === updates.trainerId)
      : updates.trainerName
      ? state.staff.find((s) => s.name === updates.trainerName)
      : undefined;

    return {
      ...c,
      ...updates,
      capacity: updates.capacity !== undefined ? Math.round(Number(updates.capacity)) : c.capacity,
      trainerId: trainer?.id ?? updates.trainerId ?? c.trainerId,
      trainerName: trainer?.name ?? updates.trainerName ?? c.trainerName,
      branchId: branch ? branch.id : c.branchId,
      branchName: branch ? branch.shortName : c.branchName,
    };
  });
  return touch(
    state,
    { classes: nextClasses },
    {
      actor: 'Operations',
      action: 'CLASS_UPDATED',
      module: 'Classes',
      targetId: classId,
      summary: `Updated class ${updates.title ?? classId}.`,
    }
  );
}

export function bookMemberInDemoClass(
  state: DemoSandboxState,
  classId: string,
  memberName: string,
  memberId?: string,
  idempotencyKey?: string
): DemoSandboxState {
  if (idempotencyKey && state.processedKeys.includes(idempotencyKey)) {
    return state;
  }

  const targetClass = state.classes.find((c) => c.id === classId);
  if (!targetClass) {
    throw new Error('Selected class was not found.');
  }

  const cleanName = memberName.trim();
  if (!cleanName) {
    throw new Error('Select a member before booking a class slot.');
  }

  const memberMatch =
    (memberId ? state.members.find((m) => m.id === memberId) : undefined) ||
    state.members.find((m) => m.fullName.toLowerCase() === cleanName.toLowerCase());

  if (
    memberMatch &&
    (memberMatch.status === 'Expired' ||
      memberMatch.status === 'Cancelled' ||
      memberMatch.status === 'Frozen')
  ) {
    throw new Error(
      `Cannot book ${memberMatch.fullName}: membership status is ${memberMatch.status}.`
    );
  }

  const resolvedId = memberMatch?.id ?? memberId ?? uniqueId('guest');
  const resolvedName = memberMatch?.fullName ?? cleanName;

  const existingBookings = Array.isArray(targetClass.bookings) ? targetClass.bookings : [];
  const confirmedBookings = existingBookings.filter((b) => b.status === 'Confirmed');
  const alreadyBooked =
    confirmedBookings.some(
      (b) => b.memberId === resolvedId || b.memberName.toLowerCase() === resolvedName.toLowerCase()
    ) || targetClass.bookedMembers.some((n) => n.toLowerCase() === resolvedName.toLowerCase());

  if (alreadyBooked) {
    throw new Error(`${resolvedName} is already booked in "${targetClass.title}".`);
  }
  if (confirmedBookings.length >= targetClass.capacity || targetClass.bookedCount >= targetClass.capacity) {
    throw new Error(
      `Class "${targetClass.title}" is at full capacity (${targetClass.capacity}/${targetClass.capacity}).`
    );
  }

  const nextClasses = state.classes.map((c) => {
    if (c.id !== classId) return c;
    const newBooking: DemoClassBooking = {
      id: uniqueId(`bk_${classId}`),
      memberId: resolvedId,
      memberName: resolvedName,
      status: 'Confirmed',
      bookedAt: todayIso(),
    };
    const nextBookings = [...existingBookings, newBooking];
    return {
      ...c,
      bookings: nextBookings,
      bookedCount: confirmedBookings.length + 1,
      bookedMembers: [...confirmedBookings.map((b) => b.memberName), resolvedName],
    };
  });

  return touch(
    state,
    { classes: nextClasses },
    {
      actor: 'Operations',
      action: 'CLASS_BOOKED',
      module: 'Classes',
      targetId: classId,
      summary: `Booked ${resolvedName} into class ${targetClass.title}.`,
    },
    idempotencyKey
  );
}

export function cancelClassBooking(
  state: DemoSandboxState,
  classId: string,
  bookingIdOrMemberName: string
): DemoSandboxState {
  const nextClasses = state.classes.map((c) => {
    if (c.id !== classId) return c;
    const existing = Array.isArray(c.bookings) ? c.bookings : [];
    const updatedBookings = existing.map((b) =>
      b.id === bookingIdOrMemberName || b.memberName === bookingIdOrMemberName
        ? { ...b, status: 'Cancelled' as const }
        : b
    );
    const confirmed = updatedBookings.filter((b) => b.status === 'Confirmed');
    return {
      ...c,
      bookings: updatedBookings,
      bookedCount: confirmed.length,
      bookedMembers: confirmed.map((b) => b.memberName),
    };
  });

  return touch(
    state,
    { classes: nextClasses },
    {
      actor: 'Operations',
      action: 'CLASS_BOOKING_CANCELLED',
      module: 'Classes',
      targetId: classId,
      summary: `Cancelled booking (${bookingIdOrMemberName}) in class ${classId}; capacity freed.`,
    }
  );
}

export function deleteDemoClass(state: DemoSandboxState, classId: string): DemoSandboxState {
  return touch(
    state,
    { classes: state.classes.filter((c) => c.id !== classId) },
    {
      actor: 'Operations',
      action: 'CLASS_DELETED',
      module: 'Classes',
      targetId: classId,
      summary: `Removed class ${classId}.`,
    }
  );
}

export function addDemoPtSession(
  state: DemoSandboxState,
  input: {
    memberName: string;
    memberId?: string;
    trainerName: string;
    trainerId?: string;
    packageName: string;
    branchId: string;
    totalSessions: number;
    nextSessionDate: string;
  }
): DemoSandboxState {
  const trainer =
    (input.trainerId ? state.staff.find((s) => s.id === input.trainerId) : undefined) ||
    state.staff.find((s) => s.name === input.trainerName.trim());
  const member =
    (input.memberId ? state.members.find((m) => m.id === input.memberId) : undefined) ||
    state.members.find((m) => m.fullName === input.memberName.trim());

  const created: DemoPtSession = {
    id: `pt_${Date.now()}`,
    memberId: member?.id,
    memberName: member?.fullName ?? input.memberName.trim(),
    trainerId: trainer?.id,
    trainerName: trainer?.name ?? input.trainerName.trim(),
    packageName: input.packageName.trim() || 'PT 12-Session Starter',
    branchId: input.branchId,
    completedSessions: 0,
    totalSessions: Math.max(1, Number(input.totalSessions) || 12),
    lastSessionDate: '—',
    nextSessionDate: input.nextSessionDate.trim() || `${todayIso()} 07:00 AM`,
  };
  return touch(
    state,
    { ptSessions: [created, ...state.ptSessions] },
    {
      actor: 'Operations',
      action: 'PT_SESSION_CREATED',
      module: 'Staff',
      targetId: created.id,
      branchId: input.branchId,
      summary: `Created PT package for ${created.memberName} with ${created.trainerName}.`,
    }
  );
}

export function incrementDemoPtSession(state: DemoSandboxState, ptId: string): DemoSandboxState {
  return touch(state, {
    ptSessions: state.ptSessions.map((pt) =>
      pt.id === ptId && pt.completedSessions < pt.totalSessions
        ? {
            ...pt,
            completedSessions: pt.completedSessions + 1,
            lastSessionDate: todayIso(),
          }
        : pt
    ),
  });
}

export interface EquipmentInput {
  name: string;
  category: DemoEquipment['category'];
  brand: string;
  branchId: string;
  purchaseDate: string;
  warrantyUntil: string;
  condition: DemoEquipment['condition'];
  status: DemoEquipment['status'];
  nextMaintenanceDate: string;
}

export function addDemoEquipment(state: DemoSandboxState, input: EquipmentInput): DemoSandboxState {
  const branch = state.branches.find((b) => b.id === input.branchId) || state.branches[0];
  const created: DemoEquipment = {
    id: `eq_${Date.now()}`,
    assetTag: `EQ-${branch.code.split('-')[1] || 'DM'}-${String(state.equipment.length + 1).padStart(3, '0')}`,
    name: input.name.trim(),
    category: input.category,
    brand: input.brand.trim(),
    branchId: branch.id,
    branchName: branch.shortName,
    purchaseDate: input.purchaseDate || todayIso(),
    warrantyUntil: input.warrantyUntil || addDaysToIsoDate(todayIso(), 730),
    condition: input.condition,
    status: input.status,
    nextMaintenanceDate: input.nextMaintenanceDate || addDaysToIsoDate(todayIso(), 90),
    serviceHistory: [],
  };
  return touch(
    state,
    { equipment: [created, ...state.equipment] },
    {
      actor: 'Operations',
      action: 'EQUIPMENT_CREATED',
      module: 'Equipment',
      targetId: created.id,
      branchId: branch.id,
      summary: `Added equipment "${created.name}" (${created.assetTag}).`,
    }
  );
}

export function updateDemoEquipment(
  state: DemoSandboxState,
  equipmentId: string,
  updates: Partial<EquipmentInput> & {
    serviceNote?: string;
    serviceCostInr?: number;
    vendorName?: string;
    vendorId?: string;
    paymentMode?: DemoExpense['paymentMode'];
  }
): DemoSandboxState {
  const target = state.equipment.find((eq) => eq.id === equipmentId);
  if (!target) return state;

  const serviceCost = Math.max(0, Number(updates.serviceCostInr) || 0);
  const serviceRecordId = updates.serviceNote?.trim() ? `srv_${Date.now()}` : undefined;
  let linkedExpense: DemoExpense | null = null;

  if (serviceRecordId && serviceCost > 0) {
    const branch =
      state.branches.find((b) => b.id === (updates.branchId ?? target.branchId)) ||
      state.branches[0];
    const vendorMatch =
      (updates.vendorId ? state.vendors.find((v) => v.id === updates.vendorId) : undefined) ||
      state.vendors.find((v) => v.category === 'Maintenance');

    linkedExpense = {
      id: `exp_mnt_${Date.now()}`,
      voucherNo: nextCodeNumber(state.expenses, 'EXP-', 1201),
      title: `Equipment Maintenance — ${updates.name ?? target.name}: ${updates.serviceNote?.trim()}`,
      category: 'Maintenance',
      vendor: vendorMatch?.name ?? updates.vendorName ?? 'FitServe India Pvt Ltd',
      vendorId: vendorMatch?.id,
      branchId: branch.id,
      branchName: branch.shortName,
      date: todayIso(),
      amountInr: serviceCost,
      paymentMode: updates.paymentMode ?? 'UPI',
      status: 'Recorded',
      paymentStatus: 'Paid',
      equipmentId: target.id,
      serviceRecordId,
      adjustmentNote: `Auto-generated from Equipment ${target.assetTag} maintenance log`,
    };
  }

  const nextEquipment = state.equipment.map((eq) => {
    if (eq.id !== equipmentId) return eq;
    const branch = updates.branchId
      ? state.branches.find((b) => b.id === updates.branchId)
      : undefined;
    const serviceHistory = updates.serviceNote?.trim()
      ? [
          {
            id: serviceRecordId,
            date: todayIso(),
            note: updates.serviceNote.trim(),
            costInr: serviceCost,
            vendorId: linkedExpense?.vendorId,
            expenseId: linkedExpense?.id,
          },
          ...eq.serviceHistory,
        ]
      : eq.serviceHistory;
    return {
      ...eq,
      ...updates,
      branchId: branch ? branch.id : eq.branchId,
      branchName: branch ? branch.shortName : eq.branchName,
      serviceHistory,
    };
  });

  return touch(
    state,
    {
      equipment: nextEquipment,
      expenses: linkedExpense ? [linkedExpense, ...state.expenses] : state.expenses,
    },
    {
      actor: 'Operations',
      action: linkedExpense ? 'EQUIPMENT_MAINTENANCE_BILLED' : 'EQUIPMENT_UPDATED',
      module: 'Equipment',
      targetId: equipmentId,
      branchId: updates.branchId ?? target.branchId,
      summary: linkedExpense
        ? `Logged maintenance on ${target.name} (₹${serviceCost.toLocaleString('en-IN')} auto-posted to Expenses).`
        : `Updated equipment ${target.name}.`,
    }
  );
}

export function deleteDemoEquipment(state: DemoSandboxState, equipmentId: string): DemoSandboxState {
  return touch(
    state,
    { equipment: state.equipment.filter((e) => e.id !== equipmentId) },
    {
      actor: 'Operations',
      action: 'EQUIPMENT_DELETED',
      module: 'Equipment',
      targetId: equipmentId,
      summary: `Removed equipment asset ${equipmentId}.`,
    }
  );
}

// =============================================================================
// BRANCHES, AUTOMATIONS & SETTINGS CRUD
// =============================================================================

export interface BranchInput {
  name: string;
  shortName: string;
  code: string;
  location: string;
  city: string;
  managerName: string;
  managerPhone: string;
  openingHours: string;
  squareFeet: number;
}

export function addDemoBranch(state: DemoSandboxState, input: BranchInput): DemoSandboxState {
  const normalizedCode = input.code.trim().toUpperCase();
  if (!normalizedCode) {
    throw new Error('Branch code is required.');
  }
  if (state.branches.some((b) => b.code.toUpperCase() === normalizedCode)) {
    throw new Error(`Branch code "${normalizedCode}" already exists.`);
  }

  const created: DemoBranch = {
    id: uniqueId('branch'),
    name: input.name.trim(),
    shortName: input.shortName.trim(),
    code: normalizedCode,
    location: input.location.trim(),
    city: input.city.trim(),
    managerName: input.managerName.trim(),
    managerPhone: input.managerPhone.trim(),
    openingHours: input.openingHours.trim() || '06:00 AM – 10:00 PM',
    squareFeet: Math.max(500, Number(input.squareFeet) || 3500),
  };
  return touch(
    state,
    { branches: [...state.branches, created] },
    {
      actor: 'Gym Admin',
      action: 'BRANCH_CREATED',
      module: 'Branches',
      targetId: created.id,
      branchId: created.id,
      summary: `Added branch "${created.shortName}" (${created.code}).`,
    }
  );
}

export function updateDemoBranch(
  state: DemoSandboxState,
  branchId: string,
  updates: Partial<BranchInput>
): DemoSandboxState {
  if (updates.code !== undefined) {
    const normalizedCode = updates.code.trim().toUpperCase();
    if (!normalizedCode) {
      throw new Error('Branch code cannot be empty.');
    }
    if (state.branches.some((b) => b.id !== branchId && b.code.toUpperCase() === normalizedCode)) {
      throw new Error(`Branch code "${normalizedCode}" is already assigned to another branch.`);
    }
  }
  const nextBranches = state.branches.map((b) =>
    b.id === branchId
      ? {
          ...b,
          ...updates,
          code: updates.code ? updates.code.trim().toUpperCase() : b.code,
        }
      : b
  );
  // reconcileDatasetInPlace propagates branch shortName to members, invoices, expenses, staff, classes, leads, equipment
  return touch(
    state,
    { branches: nextBranches },
    {
      actor: 'Gym Admin',
      action: 'BRANCH_UPDATED',
      module: 'Branches',
      targetId: branchId,
      branchId,
      summary: `Updated branch ${updates.shortName ?? branchId}; linked records synchronized.`,
    }
  );
}

export function deleteDemoBranch(state: DemoSandboxState, branchId: string): DemoSandboxState {
  if (state.branches.length <= 1) {
    throw new Error('At least one demo branch must remain active in the workspace.');
  }
  const fallbackBranch = state.branches.find((b) => b.id !== branchId);
  if (!fallbackBranch) return state;

  const reassign = <T extends { branchId: string; branchName?: string }>(items: T[]): T[] =>
    items.map((item) =>
      item.branchId === branchId
        ? {
            ...item,
            branchId: fallbackBranch.id,
            ...(item.branchName !== undefined ? { branchName: fallbackBranch.shortName } : {}),
          }
        : item
    );

  return touch(
    state,
    {
      branches: state.branches.filter((b) => b.id !== branchId),
      members: reassign(state.members),
      archivedMembers: reassign(state.archivedMembers ?? []),
      leads: reassign(state.leads),
      attendance: reassign(state.attendance),
      devices: reassign(state.devices),
      invoices: reassign(state.invoices),
      expenses: reassign(state.expenses),
      vendors: reassign(state.vendors),
      staff: reassign(state.staff),
      classes: reassign(state.classes),
      ptSessions: state.ptSessions.map((pt) =>
        pt.branchId === branchId ? { ...pt, branchId: fallbackBranch.id } : pt
      ),
      equipment: reassign(state.equipment),
    },
    {
      actor: 'Gym Admin',
      action: 'BRANCH_DELETED',
      module: 'Branches',
      targetId: branchId,
      summary: `Deleted demo branch ${branchId} and reassigned linked records to ${fallbackBranch.shortName}.`,
    }
  );
}

export function addDemoAutomation(
  state: DemoSandboxState,
  input: { name: string; trigger: string; conditions: string; templateName: string }
): DemoSandboxState {
  const created: DemoAutomationWorkflow = {
    id: `wf_${Date.now()}`,
    name: input.name.trim(),
    trigger: input.trigger.trim(),
    conditions: input.conditions.trim() || 'Status = Active; Opt-in = Yes',
    channel: 'WhatsApp Business (Preview)',
    templateName: input.templateName.trim() || 'gymos_custom_demo_template',
    templateStatus: 'Approved (Demo)',
    status: 'Active (Simulated)',
    optInMembers: state.members.length,
    optedOutCount: 0,
    lastRun: 'Not run yet',
    executions30d: 0,
  };
  return touch(state, { automations: [created, ...state.automations] });
}

export function toggleDemoAutomationStatus(
  state: DemoSandboxState,
  workflowId: string
): DemoSandboxState {
  return touch(state, {
    automations: state.automations.map((w) =>
      w.id === workflowId
        ? {
            ...w,
            status: w.status === 'Active (Simulated)' ? 'Paused' : 'Active (Simulated)',
          }
        : w
    ),
  });
}

export function runSimulatedDemoAutomation(
  state: DemoSandboxState,
  workflowId: string
): DemoSandboxState {
  return touch(state, {
    automations: state.automations.map((w) =>
      w.id === workflowId
        ? {
            ...w,
            lastRun: `${todayIso()} ${nowTimeLabel()} (SIMULATED — NO MESSAGE SENT)`,
            executions30d: w.executions30d + 1,
          }
        : w
    ),
  });
}

export function deleteDemoAutomation(
  state: DemoSandboxState,
  workflowId: string
): DemoSandboxState {
  return touch(state, { automations: state.automations.filter((w) => w.id !== workflowId) });
}

export function updateDemoSettings(
  state: DemoSandboxState,
  updates: Partial<DemoGymSettings>
): DemoSandboxState {
  return touch(state, {
    settings: {
      ...state.settings,
      ...updates,
      sectionsNotes: {
        ...state.settings.sectionsNotes,
        ...(updates.sectionsNotes ?? {}),
      },
    },
  });
}
