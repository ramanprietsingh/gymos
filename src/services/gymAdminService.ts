import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type QueryConstraint,
} from 'firebase/firestore';
import { db } from '../lib/firebase.ts';
import type {
  AttendanceEventRecord,
  AttendanceMethod,
  AttendanceOutcome,
  AutomationRuleRecord,
  BranchRecord,
  BranchScope,
  EquipmentCondition,
  EquipmentRecord,
  ExpensePaymentMode,
  ExpenseRecord,
  GymClassRecord,
  GymInvoiceRecord,
  GymWorkspaceSnapshot,
  InvoiceStatus,
  LeadRecord,
  LeadStage,
  LocaleCode,
  MemberRecord,
  MemberStatus,
  MembershipPlanRecord,
  MembershipRecord,
  MembershipStatus,
  OrgPaymentRecord,
  OrgRole,
  OrganizationRecord,
  OrganizationSettingRecord,
  PaymentMode,
  PlanDurationType,
  StaffRecord,
} from '../types/gymos.ts';

export const DEFAULT_AUTOMATION_TEMPLATES: Array<
  Omit<AutomationRuleRecord, 'id' | 'organizationId' | 'updatedAt'>
> = [
  {
    key: 'welcome_member',
    name: 'Welcome New Member',
    channel: 'WHATSAPP',
    triggerLabel: 'On member registration',
    enabled: true,
    templateText:
      'Welcome to {{gymName}}, {{memberName}}! Your membership code is {{memberCode}}. See you on the floor!',
  },
  {
    key: 'renewal_reminder_7d',
    name: 'Renewal Reminder (7 Days Before)',
    channel: 'WHATSAPP',
    triggerLabel: '7 days before plan expiry',
    enabled: true,
    templateText:
      'Hi {{memberName}}, your {{gymName}} plan expires in 7 days. Renew early to keep your streak unbroken!',
  },
  {
    key: 'payment_receipt',
    name: 'Payment Receipt Confirmation',
    channel: 'EMAIL',
    triggerLabel: 'When invoice payment is recorded',
    enabled: true,
    templateText:
      'Thank you {{memberName}}! We received INR {{amount}} against invoice {{invoiceNumber}} at {{gymName}}.',
  },
  {
    key: 'trial_followup',
    name: 'Lead Trial Follow-Up',
    channel: 'SMS',
    triggerLabel: '24 hours after trial inquiry',
    enabled: false,
    templateText:
      'Hi {{leadName}}, ready for your free trial session at {{gymName}}? Reply or call us to confirm your slot.',
  },
];

export function makeEntityId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4);
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase() || 'rec';
  return `${safePrefix}_${rand}`;
}

export function tsToIso(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (typeof value === 'string') return value;
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function isValidEmailFormat(email: string): boolean {
  return email.length >= 3 && email.length <= 160 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}

function cleanOptionalString(val: string | undefined, maxLen: number): string | undefined {
  if (!val) return undefined;
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : undefined;
}

function roundInr(val: number): number {
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.round(val);
}

function buildBranchQuery(
  orgId: string,
  collectionName: string,
  isRestricted: boolean,
  allowedBranchIds: string[],
  maxItems: number,
  branchIdField = 'branchId'
) {
  const constraints: QueryConstraint[] = [where('organizationId', '==', orgId)];
  if (isRestricted) {
    constraints.push(where(branchIdField, 'in', allowedBranchIds.slice(0, 30)));
  }
  constraints.push(limit(maxItems));
  return query(collection(db, 'organizations', orgId, collectionName), ...constraints);
}

export async function fetchGymWorkspaceSnapshot(params: {
  organizationId: string;
  orgRole?: OrgRole;
  branchScope?: BranchScope;
  authorizedBranchIds?: string[];
}): Promise<{ snapshot: GymWorkspaceSnapshot; warnings: string[] }> {
  const { organizationId: orgId, orgRole, branchScope, authorizedBranchIds = [] } = params;
  const isRestricted = orgRole !== 'GYM_ADMIN' && branchScope === 'RESTRICTED';
  const warnings: string[] = [];

  if (isRestricted && authorizedBranchIds.length === 0) {
    return {
      snapshot: {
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
      },
      warnings: ['No branches are currently assigned to your account.'],
    };
  }

  async function safeList<T>(
    label: string,
    q: ReturnType<typeof query>,
    mapper: (raw: Record<string, unknown>) => T
  ): Promise<T[]> {
    try {
      const snap = await getDocs(q);
      return snap.docs.map((d) => mapper(d.data() as Record<string, unknown>));
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      const msg = err instanceof Error ? err.message : String(err);
      warnings.push(`Could not load ${label} (${code || msg}).`);
      return [];
    }
  }

  const [
    orgSnap,
    settingsSnap,
    branches,
    members,
    plans,
    memberships,
    leads,
    attendance,
    invoices,
    payments,
    expenses,
    staff,
    classes,
    equipment,
    automations,
  ] = await Promise.all([
    getDoc(doc(db, 'organizations', orgId)).catch(() => null),
    getDoc(doc(db, 'organizations', orgId, 'organization_settings', 'default')).catch(() => null),
    safeList<BranchRecord>(
      'branches',
      buildBranchQuery(orgId, 'branches', isRestricted, authorizedBranchIds, 50, 'id'),
      (raw) => ({
        id: String(raw.id ?? ''),
        organizationId: String(raw.organizationId ?? orgId),
        name: String(raw.name ?? ''),
        code: String(raw.code ?? ''),
        city: String(raw.city ?? ''),
        phone: String(raw.phone ?? ''),
        status: raw.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
        createdAt: tsToIso(raw.createdAt),
        updatedAt: tsToIso(raw.updatedAt),
      })
    ),
    safeList<MemberRecord>(
      'members',
      buildBranchQuery(orgId, 'members', isRestricted, authorizedBranchIds, 500),
      (raw) => ({
        id: String(raw.id ?? ''),
        organizationId: String(raw.organizationId ?? orgId),
        branchId: String(raw.branchId ?? ''),
        memberCode: String(raw.memberCode ?? ''),
        fullName: String(raw.fullName ?? ''),
        phone: String(raw.phone ?? ''),
        ...(typeof raw.email === 'string' && raw.email ? { email: raw.email } : {}),
        status: (raw.status as MemberStatus) ?? 'ACTIVE',
        isDeleted: Boolean(raw.isDeleted),
        createdByUid: String(raw.createdByUid ?? ''),
        createdAt: tsToIso(raw.createdAt),
        updatedAt: tsToIso(raw.updatedAt),
      })
    ),
    safeList<MembershipPlanRecord>(
      'plans',
      buildBranchQuery(orgId, 'membership_plans', isRestricted, authorizedBranchIds, 200),
      (raw) => ({
        id: String(raw.id ?? ''),
        organizationId: String(raw.organizationId ?? orgId),
        branchId: String(raw.branchId ?? ''),
        name: String(raw.name ?? ''),
        durationType: (raw.durationType as PlanDurationType) ?? 'MONTHLY',
        durationDays: Number(raw.durationDays ?? 30),
        priceInr: Number(raw.priceInr ?? 0),
        status: raw.status === 'ARCHIVED' ? 'ARCHIVED' : 'ACTIVE',
        createdAt: tsToIso(raw.createdAt),
        updatedAt: tsToIso(raw.updatedAt),
      })
    ),
    safeList<MembershipRecord>(
      'memberships',
      buildBranchQuery(orgId, 'memberships', isRestricted, authorizedBranchIds, 500),
      (raw) => ({
        id: String(raw.id ?? ''),
        organizationId: String(raw.organizationId ?? orgId),
        branchId: String(raw.branchId ?? ''),
        memberId: String(raw.memberId ?? ''),
        planId: String(raw.planId ?? ''),
        status: (raw.status as MembershipStatus) ?? 'ACTIVE',
        startDate: tsToIso(raw.startDate),
        endDate: tsToIso(raw.endDate),
        totalInr: Number(raw.totalInr ?? 0),
        paidInr: Number(raw.paidInr ?? 0),
        dueInr: Number(raw.dueInr ?? 0),
        createdAt: tsToIso(raw.createdAt),
        updatedAt: tsToIso(raw.updatedAt),
      })
    ),
    safeList<LeadRecord>(
      'leads',
      buildBranchQuery(orgId, 'leads', isRestricted, authorizedBranchIds, 500),
      (raw) => ({
        id: String(raw.id ?? ''),
        organizationId: String(raw.organizationId ?? orgId),
        branchId: String(raw.branchId ?? ''),
        fullName: String(raw.fullName ?? ''),
        phone: String(raw.phone ?? ''),
        source: String(raw.source ?? 'Walk-in'),
        stage: (raw.stage as LeadStage) ?? 'NEW',
        createdAt: tsToIso(raw.createdAt),
        updatedAt: tsToIso(raw.updatedAt),
      })
    ),
    safeList<AttendanceEventRecord>(
      'attendance',
      buildBranchQuery(orgId, 'attendance_events', isRestricted, authorizedBranchIds, 500),
      (raw) => ({
        id: String(raw.id ?? ''),
        organizationId: String(raw.organizationId ?? orgId),
        branchId: String(raw.branchId ?? ''),
        ...(typeof raw.memberId === 'string' && raw.memberId ? { memberId: raw.memberId } : {}),
        method: (raw.method as AttendanceMethod) ?? 'MANUAL',
        outcome: (raw.outcome as AttendanceOutcome) ?? 'ALLOWED',
        isTestData: Boolean(raw.isTestData),
        eventTime: tsToIso(raw.eventTime),
        createdAt: tsToIso(raw.createdAt),
      })
    ),
    safeList<GymInvoiceRecord>(
      'invoices',
      buildBranchQuery(orgId, 'invoices', isRestricted, authorizedBranchIds, 500),
      (raw) => ({
        id: String(raw.id ?? ''),
        organizationId: String(raw.organizationId ?? orgId),
        branchId: String(raw.branchId ?? ''),
        memberId: String(raw.memberId ?? ''),
        memberName: String(raw.memberName ?? ''),
        invoiceNumber: String(raw.invoiceNumber ?? ''),
        ...(typeof raw.planName === 'string' && raw.planName ? { planName: raw.planName } : {}),
        amountInr: Number(raw.amountInr ?? 0),
        paidInr: Number(raw.paidInr ?? 0),
        dueInr: Number(raw.dueInr ?? 0),
        status: (raw.status as InvoiceStatus) ?? 'PENDING',
        dueDate: tsToIso(raw.dueDate),
        createdAt: tsToIso(raw.createdAt),
        updatedAt: tsToIso(raw.updatedAt),
      })
    ),
    safeList<OrgPaymentRecord>(
      'payments',
      buildBranchQuery(orgId, 'payments', isRestricted, authorizedBranchIds, 500),
      (raw) => ({
        id: String(raw.id ?? ''),
        organizationId: String(raw.organizationId ?? orgId),
        branchId: String(raw.branchId ?? ''),
        memberId: String(raw.memberId ?? ''),
        invoiceId: String(raw.invoiceId ?? ''),
        amountInr: Number(raw.amountInr ?? 0),
        mode: (raw.mode as PaymentMode) ?? 'UPI',
        status: (raw.status as OrgPaymentRecord['status']) ?? 'VERIFIED',
        createdAt: tsToIso(raw.createdAt),
        updatedAt: tsToIso(raw.updatedAt),
      })
    ),
    safeList<ExpenseRecord>(
      'expenses',
      buildBranchQuery(orgId, 'expenses', isRestricted, authorizedBranchIds, 500),
      (raw) => ({
        id: String(raw.id ?? ''),
        organizationId: String(raw.organizationId ?? orgId),
        branchId: String(raw.branchId ?? ''),
        title: String(raw.title ?? ''),
        category: String(raw.category ?? 'General'),
        amountInr: Number(raw.amountInr ?? 0),
        paymentMode: (raw.paymentMode as ExpensePaymentMode) ?? 'UPI',
        ...(typeof raw.vendor === 'string' && raw.vendor ? { vendor: raw.vendor } : {}),
        expenseDate: tsToIso(raw.expenseDate),
        createdByUid: String(raw.createdByUid ?? ''),
        createdAt: tsToIso(raw.createdAt),
        updatedAt: tsToIso(raw.updatedAt),
      })
    ),
    safeList<StaffRecord>(
      'staff',
      buildBranchQuery(orgId, 'staff', isRestricted, authorizedBranchIds, 200),
      (raw) => ({
        id: String(raw.id ?? ''),
        organizationId: String(raw.organizationId ?? orgId),
        branchId: String(raw.branchId ?? ''),
        fullName: String(raw.fullName ?? ''),
        role: String(raw.role ?? ''),
        phone: String(raw.phone ?? ''),
        ...(typeof raw.email === 'string' && raw.email ? { email: raw.email } : {}),
        salaryInr: Number(raw.salaryInr ?? 0),
        isTrainer: Boolean(raw.isTrainer),
        status: raw.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
        createdAt: tsToIso(raw.createdAt),
        updatedAt: tsToIso(raw.updatedAt),
      })
    ),
    safeList<GymClassRecord>(
      'classes',
      buildBranchQuery(orgId, 'classes', isRestricted, authorizedBranchIds, 200),
      (raw) => ({
        id: String(raw.id ?? ''),
        organizationId: String(raw.organizationId ?? orgId),
        branchId: String(raw.branchId ?? ''),
        title: String(raw.title ?? ''),
        instructorName: String(raw.instructorName ?? ''),
        scheduleText: String(raw.scheduleText ?? ''),
        capacity: Number(raw.capacity ?? 20),
        status: raw.status === 'CANCELLED' ? 'CANCELLED' : 'ACTIVE',
        createdAt: tsToIso(raw.createdAt),
        updatedAt: tsToIso(raw.updatedAt),
      })
    ),
    safeList<EquipmentRecord>(
      'equipment',
      buildBranchQuery(orgId, 'equipment', isRestricted, authorizedBranchIds, 300),
      (raw) => ({
        id: String(raw.id ?? ''),
        organizationId: String(raw.organizationId ?? orgId),
        branchId: String(raw.branchId ?? ''),
        name: String(raw.name ?? ''),
        category: String(raw.category ?? 'General'),
        quantity: Number(raw.quantity ?? 1),
        condition: (raw.condition as EquipmentCondition) ?? 'GOOD',
        purchaseCostInr: Number(raw.purchaseCostInr ?? 0),
        createdAt: tsToIso(raw.createdAt),
        updatedAt: tsToIso(raw.updatedAt),
      })
    ),
    safeList<AutomationRuleRecord>(
      'automations',
      query(
        collection(db, 'organizations', orgId, 'automations'),
        where('organizationId', '==', orgId),
        limit(50)
      ),
      (raw) => ({
        id: String(raw.id ?? ''),
        organizationId: String(raw.organizationId ?? orgId),
        key: String(raw.key ?? ''),
        name: String(raw.name ?? ''),
        channel: (raw.channel as AutomationRuleRecord['channel']) ?? 'WHATSAPP',
        triggerLabel: String(raw.triggerLabel ?? ''),
        enabled: Boolean(raw.enabled),
        templateText: String(raw.templateText ?? ''),
        updatedAt: tsToIso(raw.updatedAt),
      })
    ),
  ]);

  let organization: OrganizationRecord | undefined;
  if (orgSnap?.exists()) {
    const raw = orgSnap.data() as Record<string, unknown>;
    organization = {
      id: String(raw.id ?? orgId),
      name: String(raw.name ?? ''),
      slug: String(raw.slug ?? ''),
      ownerUid: String(raw.ownerUid ?? ''),
      ownerEmail: String(raw.ownerEmail ?? ''),
      city: String(raw.city ?? ''),
      state: String(raw.state ?? ''),
      status: (raw.status as OrganizationRecord['status']) ?? 'TRIAL',
      planId: String(raw.planId ?? ''),
      branchLimit: Number(raw.branchLimit ?? 1),
      memberLimit: Number(raw.memberLimit ?? 250),
      createdAt: tsToIso(raw.createdAt),
      updatedAt: tsToIso(raw.updatedAt),
    };
  }

  let settings: OrganizationSettingRecord | undefined;
  if (settingsSnap?.exists()) {
    const raw = settingsSnap.data() as Record<string, unknown>;
    settings = {
      id: String(raw.id ?? 'default'),
      organizationId: String(raw.organizationId ?? orgId),
      businessName: String(raw.businessName ?? organization?.name ?? 'Gym Workspace'),
      currency: 'INR',
      timezone: String(raw.timezone ?? 'Asia/Kolkata'),
      defaultLocale: raw.defaultLocale === 'hi' ? 'hi' : 'en',
      gstEnabled: Boolean(raw.gstEnabled),
      gstPercentage: Number(raw.gstPercentage ?? 18),
      updatedAt: tsToIso(raw.updatedAt),
    };
  }

  const sortDesc = <T extends { createdAt: string }>(arr: T[]) =>
    [...arr].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    snapshot: {
      organization,
      settings,
      branches,
      members: sortDesc(members.filter((m) => !m.isDeleted)),
      plans: sortDesc(plans),
      memberships: sortDesc(memberships),
      leads: sortDesc(leads),
      attendance: [...attendance].sort((a, b) => b.eventTime.localeCompare(a.eventTime)),
      invoices: sortDesc(invoices),
      payments: sortDesc(payments),
      expenses: [...expenses].sort((a, b) => b.expenseDate.localeCompare(a.expenseDate)),
      staff: sortDesc(staff),
      classes: sortDesc(classes),
      equipment: sortDesc(equipment),
      automations,
    },
    warnings,
  };
}

// ---------- Branches ----------

export async function createBranch(
  orgId: string,
  input: { name: string; code: string; city: string; phone: string }
): Promise<string> {
  const id = makeEntityId('br');
  const code = input.code
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '-')
    .slice(0, 24);
  await setDoc(doc(db, 'organizations', orgId, 'branches', id), {
    id,
    organizationId: orgId,
    name: input.name.trim().slice(0, 100),
    code: code.length >= 2 ? code : 'BR-01',
    city: input.city.trim().slice(0, 80),
    phone: input.phone.trim().slice(0, 20),
    status: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function updateBranch(
  orgId: string,
  branchId: string,
  patch: { name: string; city: string; phone: string; status: 'ACTIVE' | 'INACTIVE' }
): Promise<void> {
  await updateDoc(doc(db, 'organizations', orgId, 'branches', branchId), {
    name: patch.name.trim().slice(0, 100),
    city: patch.city.trim().slice(0, 80),
    phone: patch.phone.trim().slice(0, 20),
    status: patch.status,
    updatedAt: serverTimestamp(),
  });
}

// ---------- Members ----------

export async function createMember(
  orgId: string,
  uid: string,
  input: {
    branchId: string;
    memberCode?: string;
    fullName: string;
    phone: string;
    email?: string;
    status?: MemberStatus;
  }
): Promise<string> {
  const id = makeEntityId('mem');
  const email = cleanOptionalString(input.email, 160);
  const code =
    cleanOptionalString(input.memberCode, 40) ??
    `GM-${Math.floor(1000 + Math.random() * 9000)}`;
  await setDoc(doc(db, 'organizations', orgId, 'members', id), {
    id,
    organizationId: orgId,
    branchId: input.branchId,
    memberCode: code,
    fullName: input.fullName.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 20),
    ...(email && isValidEmailFormat(email) ? { email } : {}),
    status: input.status ?? 'ACTIVE',
    isDeleted: false,
    createdByUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function updateMember(
  orgId: string,
  memberId: string,
  patch: {
    branchId: string;
    fullName: string;
    phone: string;
    email?: string;
    status: MemberStatus;
    isOrgOwner: boolean;
  }
): Promise<void> {
  const email = cleanOptionalString(patch.email, 160);
  const payload: Record<string, unknown> = {
    fullName: patch.fullName.trim().slice(0, 120),
    phone: patch.phone.trim().slice(0, 20),
    status: patch.status,
    updatedAt: serverTimestamp(),
  };
  if (patch.isOrgOwner) {
    payload.branchId = patch.branchId;
  }
  if (email && isValidEmailFormat(email)) {
    payload.email = email;
  }
  await updateDoc(doc(db, 'organizations', orgId, 'members', memberId), payload);
}

export async function softDeleteMember(orgId: string, memberId: string): Promise<void> {
  await updateDoc(doc(db, 'organizations', orgId, 'members', memberId), {
    isDeleted: true,
    updatedAt: serverTimestamp(),
  });
}

// ---------- Membership Plans ----------

export async function createPlan(
  orgId: string,
  input: {
    branchId: string;
    name: string;
    durationType: PlanDurationType;
    durationDays: number;
    priceInr: number;
  }
): Promise<string> {
  const id = makeEntityId('pln');
  await setDoc(doc(db, 'organizations', orgId, 'membership_plans', id), {
    id,
    organizationId: orgId,
    branchId: input.branchId,
    name: input.name.trim().slice(0, 100),
    durationType: input.durationType,
    durationDays: Math.max(1, Math.min(3650, Math.round(input.durationDays))),
    priceInr: roundInr(input.priceInr),
    status: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function updatePlan(
  orgId: string,
  planId: string,
  patch: {
    name: string;
    durationDays: number;
    priceInr: number;
    status: 'ACTIVE' | 'ARCHIVED';
  }
): Promise<void> {
  await updateDoc(doc(db, 'organizations', orgId, 'membership_plans', planId), {
    name: patch.name.trim().slice(0, 100),
    durationDays: Math.max(1, Math.min(3650, Math.round(patch.durationDays))),
    priceInr: roundInr(patch.priceInr),
    status: patch.status,
    updatedAt: serverTimestamp(),
  });
}

// ---------- Memberships ----------

export async function assignMembership(
  orgId: string,
  input: {
    branchId: string;
    memberId: string;
    memberName: string;
    planId: string;
    planName: string;
    durationDays: number;
    startDate: Date;
    totalInr: number;
    paidInr: number;
    paymentMode: PaymentMode;
    createInvoice: boolean;
  }
): Promise<string> {
  const membershipId = makeEntityId('msh');
  const totalInr = roundInr(input.totalInr);
  const paidInr = Math.min(totalInr, roundInr(input.paidInr));
  const dueInr = totalInr - paidInr;
  const endDate = new Date(input.startDate.getTime() + input.durationDays * 86400000);
  const status: MembershipStatus = dueInr === 0 ? 'ACTIVE' : paidInr > 0 ? 'ACTIVE' : 'PENDING_PAYMENT';

  const batch = writeBatch(db);
  batch.set(doc(db, 'organizations', orgId, 'memberships', membershipId), {
    id: membershipId,
    organizationId: orgId,
    branchId: input.branchId,
    memberId: input.memberId,
    planId: input.planId,
    status,
    startDate: Timestamp.fromDate(input.startDate),
    endDate: Timestamp.fromDate(endDate),
    totalInr,
    paidInr,
    dueInr,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (input.createInvoice && totalInr > 0) {
    const invoiceId = makeEntityId('inv');
    const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const invStatus: InvoiceStatus =
      dueInr === 0 ? 'PAID' : paidInr > 0 ? 'PARTIAL' : 'PENDING';
    batch.set(doc(db, 'organizations', orgId, 'invoices', invoiceId), {
      id: invoiceId,
      organizationId: orgId,
      branchId: input.branchId,
      memberId: input.memberId,
      memberName: input.memberName.trim().slice(0, 120),
      invoiceNumber,
      planName: input.planName.trim().slice(0, 120),
      amountInr: totalInr,
      paidInr,
      dueInr,
      status: invStatus,
      dueDate: Timestamp.fromDate(endDate),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (paidInr > 0) {
      const paymentId = makeEntityId('pay');
      batch.set(doc(db, 'organizations', orgId, 'payments', paymentId), {
        id: paymentId,
        organizationId: orgId,
        branchId: input.branchId,
        memberId: input.memberId,
        invoiceId,
        amountInr: paidInr,
        mode: input.paymentMode,
        status: 'VERIFIED',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  await batch.commit();
  return membershipId;
}

export async function updateMembershipStatus(
  orgId: string,
  membershipId: string,
  patch: { status: MembershipStatus; paidInr: number; totalInr: number; endDate?: Date }
): Promise<void> {
  const totalInr = roundInr(patch.totalInr);
  const paidInr = Math.min(totalInr, roundInr(patch.paidInr));
  const dueInr = totalInr - paidInr;
  const payload: Record<string, unknown> = {
    status: patch.status,
    paidInr,
    dueInr,
    updatedAt: serverTimestamp(),
  };
  if (patch.endDate) {
    payload.endDate = Timestamp.fromDate(patch.endDate);
  }
  await updateDoc(doc(db, 'organizations', orgId, 'memberships', membershipId), payload);
}

// ---------- Leads ----------

export async function createLead(
  orgId: string,
  input: { branchId: string; fullName: string; phone: string; source: string; stage?: LeadStage }
): Promise<string> {
  const id = makeEntityId('lead');
  await setDoc(doc(db, 'organizations', orgId, 'leads', id), {
    id,
    organizationId: orgId,
    branchId: input.branchId,
    fullName: input.fullName.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 20),
    source: input.source.trim().slice(0, 60) || 'Walk-in',
    stage: input.stage ?? 'NEW',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function updateLead(
  orgId: string,
  leadId: string,
  patch: { fullName: string; phone: string; source: string; stage: LeadStage }
): Promise<void> {
  await updateDoc(doc(db, 'organizations', orgId, 'leads', leadId), {
    fullName: patch.fullName.trim().slice(0, 120),
    phone: patch.phone.trim().slice(0, 20),
    source: patch.source.trim().slice(0, 60) || 'Walk-in',
    stage: patch.stage,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteLead(orgId: string, leadId: string): Promise<void> {
  await deleteDoc(doc(db, 'organizations', orgId, 'leads', leadId));
}

export async function convertLeadToMember(
  orgId: string,
  uid: string,
  lead: LeadRecord
): Promise<string> {
  const memberId = makeEntityId('mem');
  const code = `GM-${Math.floor(1000 + Math.random() * 9000)}`;
  const batch = writeBatch(db);
  batch.set(doc(db, 'organizations', orgId, 'members', memberId), {
    id: memberId,
    organizationId: orgId,
    branchId: lead.branchId,
    memberCode: code,
    fullName: lead.fullName.trim().slice(0, 120),
    phone: lead.phone.trim().slice(0, 20),
    status: 'ACTIVE',
    isDeleted: false,
    createdByUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'organizations', orgId, 'leads', lead.id), {
    stage: 'CONVERTED',
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
  return memberId;
}

// ---------- Attendance ----------

export async function recordAttendanceEvent(
  orgId: string,
  input: {
    branchId: string;
    memberId?: string;
    method: AttendanceMethod;
    outcome: AttendanceOutcome;
    eventTime?: Date;
  }
): Promise<string> {
  const id = makeEntityId('att');
  const payload: Record<string, unknown> = {
    id,
    organizationId: orgId,
    branchId: input.branchId,
    method: input.method,
    outcome: input.outcome,
    isTestData: false,
    eventTime: Timestamp.fromDate(input.eventTime ?? new Date()),
    createdAt: serverTimestamp(),
  };
  if (input.memberId && input.memberId.trim()) {
    payload.memberId = input.memberId.trim().slice(0, 128);
  }
  await setDoc(doc(db, 'organizations', orgId, 'attendance_events', id), payload);
  return id;
}

// ---------- Invoices & Payments ----------

export async function createInvoiceWithOptionalPayment(
  orgId: string,
  input: {
    branchId: string;
    memberId: string;
    memberName: string;
    planName?: string;
    amountInr: number;
    paidInr: number;
    dueDate: Date;
    paymentMode: PaymentMode;
  }
): Promise<string> {
  const invoiceId = makeEntityId('inv');
  const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const amountInr = roundInr(input.amountInr);
  const paidInr = Math.min(amountInr, roundInr(input.paidInr));
  const dueInr = amountInr - paidInr;
  const status: InvoiceStatus = dueInr === 0 ? 'PAID' : paidInr > 0 ? 'PARTIAL' : 'PENDING';
  const planName = cleanOptionalString(input.planName, 120);

  const batch = writeBatch(db);
  batch.set(doc(db, 'organizations', orgId, 'invoices', invoiceId), {
    id: invoiceId,
    organizationId: orgId,
    branchId: input.branchId,
    memberId: input.memberId,
    memberName: input.memberName.trim().slice(0, 120),
    invoiceNumber,
    ...(planName ? { planName } : {}),
    amountInr,
    paidInr,
    dueInr,
    status,
    dueDate: Timestamp.fromDate(input.dueDate),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (paidInr > 0) {
    const paymentId = makeEntityId('pay');
    batch.set(doc(db, 'organizations', orgId, 'payments', paymentId), {
      id: paymentId,
      organizationId: orgId,
      branchId: input.branchId,
      memberId: input.memberId,
      invoiceId,
      amountInr: paidInr,
      mode: input.paymentMode,
      status: 'VERIFIED',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();
  return invoiceId;
}

export async function recordInvoicePayment(
  orgId: string,
  invoice: GymInvoiceRecord,
  amountInr: number,
  mode: PaymentMode
): Promise<void> {
  const payAmount = Math.min(invoice.dueInr, roundInr(amountInr));
  if (payAmount <= 0) {
    throw new Error('Payment amount must be greater than zero.');
  }
  const newPaid = roundInr(invoice.paidInr + payAmount);
  const newDue = Math.max(0, roundInr(invoice.amountInr - newPaid));
  const status: InvoiceStatus = newDue === 0 ? 'PAID' : 'PARTIAL';

  const batch = writeBatch(db);
  batch.update(doc(db, 'organizations', orgId, 'invoices', invoice.id), {
    paidInr: newPaid,
    dueInr: newDue,
    status,
    updatedAt: serverTimestamp(),
  });
  const paymentId = makeEntityId('pay');
  batch.set(doc(db, 'organizations', orgId, 'payments', paymentId), {
    id: paymentId,
    organizationId: orgId,
    branchId: invoice.branchId,
    memberId: invoice.memberId,
    invoiceId: invoice.id,
    amountInr: payAmount,
    mode,
    status: 'VERIFIED',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

// ---------- Expenses ----------

export async function createExpense(
  orgId: string,
  uid: string,
  input: {
    branchId: string;
    title: string;
    category: string;
    amountInr: number;
    paymentMode: ExpensePaymentMode;
    vendor?: string;
    expenseDate: Date;
  }
): Promise<string> {
  const id = makeEntityId('exp');
  const vendor = cleanOptionalString(input.vendor, 120);
  await setDoc(doc(db, 'organizations', orgId, 'expenses', id), {
    id,
    organizationId: orgId,
    branchId: input.branchId,
    title: input.title.trim().slice(0, 120),
    category: input.category.trim().slice(0, 60) || 'General',
    amountInr: roundInr(input.amountInr),
    paymentMode: input.paymentMode,
    ...(vendor ? { vendor } : {}),
    expenseDate: Timestamp.fromDate(input.expenseDate),
    createdByUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function updateExpense(
  orgId: string,
  expenseId: string,
  patch: {
    title: string;
    category: string;
    amountInr: number;
    paymentMode: ExpensePaymentMode;
    vendor?: string;
    expenseDate: Date;
  }
): Promise<void> {
  const vendor = cleanOptionalString(patch.vendor, 120);
  await updateDoc(doc(db, 'organizations', orgId, 'expenses', expenseId), {
    title: patch.title.trim().slice(0, 120),
    category: patch.category.trim().slice(0, 60) || 'General',
    amountInr: roundInr(patch.amountInr),
    paymentMode: patch.paymentMode,
    ...(vendor ? { vendor } : {}),
    expenseDate: Timestamp.fromDate(patch.expenseDate),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteExpense(orgId: string, expenseId: string): Promise<void> {
  await deleteDoc(doc(db, 'organizations', orgId, 'expenses', expenseId));
}

// ---------- Staff ----------

export async function createStaff(
  orgId: string,
  input: {
    branchId: string;
    fullName: string;
    role: string;
    phone: string;
    email?: string;
    salaryInr: number;
    isTrainer: boolean;
  }
): Promise<string> {
  const id = makeEntityId('stf');
  const email = cleanOptionalString(input.email, 160);
  await setDoc(doc(db, 'organizations', orgId, 'staff', id), {
    id,
    organizationId: orgId,
    branchId: input.branchId,
    fullName: input.fullName.trim().slice(0, 120),
    role: input.role.trim().slice(0, 80),
    phone: input.phone.trim().slice(0, 20),
    ...(email && isValidEmailFormat(email) ? { email } : {}),
    salaryInr: roundInr(input.salaryInr),
    isTrainer: Boolean(input.isTrainer),
    status: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function updateStaff(
  orgId: string,
  staffId: string,
  patch: {
    branchId: string;
    fullName: string;
    role: string;
    phone: string;
    email?: string;
    salaryInr: number;
    isTrainer: boolean;
    status: 'ACTIVE' | 'INACTIVE';
  }
): Promise<void> {
  const email = cleanOptionalString(patch.email, 160);
  const payload: Record<string, unknown> = {
    branchId: patch.branchId,
    fullName: patch.fullName.trim().slice(0, 120),
    role: patch.role.trim().slice(0, 80),
    phone: patch.phone.trim().slice(0, 20),
    salaryInr: roundInr(patch.salaryInr),
    isTrainer: Boolean(patch.isTrainer),
    status: patch.status,
    updatedAt: serverTimestamp(),
  };
  if (email && isValidEmailFormat(email)) {
    payload.email = email;
  }
  await updateDoc(doc(db, 'organizations', orgId, 'staff', staffId), payload);
}

export async function deleteStaff(orgId: string, staffId: string): Promise<void> {
  await deleteDoc(doc(db, 'organizations', orgId, 'staff', staffId));
}

// ---------- Classes ----------

export async function createGymClass(
  orgId: string,
  input: {
    branchId: string;
    title: string;
    instructorName: string;
    scheduleText: string;
    capacity: number;
  }
): Promise<string> {
  const id = makeEntityId('cls');
  await setDoc(doc(db, 'organizations', orgId, 'classes', id), {
    id,
    organizationId: orgId,
    branchId: input.branchId,
    title: input.title.trim().slice(0, 120),
    instructorName: input.instructorName.trim().slice(0, 100),
    scheduleText: input.scheduleText.trim().slice(0, 120),
    capacity: Math.max(1, Math.min(500, Math.round(input.capacity))),
    status: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function updateGymClass(
  orgId: string,
  classId: string,
  patch: {
    title: string;
    instructorName: string;
    scheduleText: string;
    capacity: number;
    status: 'ACTIVE' | 'CANCELLED';
  }
): Promise<void> {
  await updateDoc(doc(db, 'organizations', orgId, 'classes', classId), {
    title: patch.title.trim().slice(0, 120),
    instructorName: patch.instructorName.trim().slice(0, 100),
    scheduleText: patch.scheduleText.trim().slice(0, 120),
    capacity: Math.max(1, Math.min(500, Math.round(patch.capacity))),
    status: patch.status,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteGymClass(orgId: string, classId: string): Promise<void> {
  await deleteDoc(doc(db, 'organizations', orgId, 'classes', classId));
}

// ---------- Equipment ----------

export async function createEquipment(
  orgId: string,
  input: {
    branchId: string;
    name: string;
    category: string;
    quantity: number;
    condition: EquipmentCondition;
    purchaseCostInr: number;
  }
): Promise<string> {
  const id = makeEntityId('eqp');
  await setDoc(doc(db, 'organizations', orgId, 'equipment', id), {
    id,
    organizationId: orgId,
    branchId: input.branchId,
    name: input.name.trim().slice(0, 120),
    category: input.category.trim().slice(0, 60) || 'General',
    quantity: Math.max(1, Math.min(10000, Math.round(input.quantity))),
    condition: input.condition,
    purchaseCostInr: roundInr(input.purchaseCostInr),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function updateEquipment(
  orgId: string,
  equipmentId: string,
  patch: {
    name: string;
    category: string;
    quantity: number;
    condition: EquipmentCondition;
    purchaseCostInr: number;
  }
): Promise<void> {
  await updateDoc(doc(db, 'organizations', orgId, 'equipment', equipmentId), {
    name: patch.name.trim().slice(0, 120),
    category: patch.category.trim().slice(0, 60) || 'General',
    quantity: Math.max(1, Math.min(10000, Math.round(patch.quantity))),
    condition: patch.condition,
    purchaseCostInr: roundInr(patch.purchaseCostInr),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteEquipment(orgId: string, equipmentId: string): Promise<void> {
  await deleteDoc(doc(db, 'organizations', orgId, 'equipment', equipmentId));
}

// ---------- Automations ----------

export async function saveAutomationRule(
  orgId: string,
  rule: {
    key: string;
    name: string;
    channel: 'WHATSAPP' | 'EMAIL' | 'SMS';
    triggerLabel: string;
    enabled: boolean;
    templateText: string;
  },
  existingId?: string
): Promise<void> {
  const id = existingId || rule.key;
  await setDoc(doc(db, 'organizations', orgId, 'automations', id), {
    id,
    organizationId: orgId,
    key: rule.key,
    name: rule.name.trim().slice(0, 120),
    channel: rule.channel,
    triggerLabel: rule.triggerLabel.trim().slice(0, 120),
    enabled: Boolean(rule.enabled),
    templateText: rule.templateText.trim().slice(0, 1000),
    updatedAt: serverTimestamp(),
  });
}

// ---------- Organization Settings ----------

export async function saveOrganizationSettings(
  orgId: string,
  patch: {
    businessName: string;
    timezone: string;
    defaultLocale: LocaleCode;
    gstEnabled: boolean;
    gstPercentage: number;
  }
): Promise<void> {
  await setDoc(doc(db, 'organizations', orgId, 'organization_settings', 'default'), {
    id: 'default',
    organizationId: orgId,
    businessName: patch.businessName.trim().slice(0, 120),
    currency: 'INR',
    timezone: patch.timezone.trim().slice(0, 60) || 'Asia/Kolkata',
    defaultLocale: patch.defaultLocale,
    gstEnabled: Boolean(patch.gstEnabled),
    gstPercentage: Math.max(0, Math.min(28, Number(patch.gstPercentage) || 0)),
    updatedAt: serverTimestamp(),
  });
}

// ---------- Chunked Bulk Import (Excel / CSV) ----------

export type BulkImportCollection =
  | 'members'
  | 'leads'
  | 'membership_plans'
  | 'expenses'
  | 'staff'
  | 'equipment';

export async function bulkImportDocuments(params: {
  organizationId: string;
  collectionName: BulkImportCollection;
  records: Array<Record<string, unknown>>;
  createdByUid: string;
  onProgress?: (committed: number, total: number) => void;
}): Promise<{ committed: number }> {
  const { organizationId: orgId, collectionName, records, createdByUid, onProgress } = params;
  const CHUNK_SIZE = 400;
  let committed = 0;

  for (let i = 0; i < records.length; i += CHUNK_SIZE) {
    const slice = records.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);

    for (const raw of slice) {
      const id = makeEntityId(collectionName.slice(0, 3));
      const payload: Record<string, unknown> = {
        ...raw,
        id,
        organizationId: orgId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (collectionName === 'members') {
        payload.isDeleted = false;
        payload.createdByUid = createdByUid;
      } else if (collectionName === 'expenses') {
        payload.createdByUid = createdByUid;
        if (raw.expenseDate instanceof Date) {
          payload.expenseDate = Timestamp.fromDate(raw.expenseDate);
        } else {
          payload.expenseDate = Timestamp.fromDate(new Date());
        }
      }
      batch.set(doc(db, 'organizations', orgId, collectionName, id), payload);
    }

    await batch.commit();
    committed += slice.length;
    onProgress?.(committed, records.length);
  }

  return { committed };
}
