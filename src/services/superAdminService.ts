import {
  Timestamp,
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase.ts';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors.ts';
import type {
  ActivationRequestRecord,
  ActivationRequestStatus,
  FeatureFlagRecord,
  OrgStatus,
  OrganizationRecord,
  OrganizationSubscriptionRecord,
  PlatformAdminRecord,
  PlatformAuditLogRecord,
  PlatformInvoiceRecord,
  PlatformPaymentRecord,
  PlatformSettingRecord,
  SubscriptionPlanRecord,
  SupportTicketRecord,
} from '../types/gymos.ts';

export interface SuperAdminPlatformSnapshot {
  activationRequests: ActivationRequestRecord[];
  organizations: OrganizationRecord[];
  plans: SubscriptionPlanRecord[];
  subscriptions: OrganizationSubscriptionRecord[];
  invoices: PlatformInvoiceRecord[];
  payments: PlatformPaymentRecord[];
  featureFlags: FeatureFlagRecord[];
  supportTickets: SupportTicketRecord[];
  settings: PlatformSettingRecord | null;
  auditLogs: PlatformAuditLogRecord[];
  platformAdmins: PlatformAdminRecord[];
}

function toIso(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function sortByDateDesc<T extends { createdAt?: string; updatedAt?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const da = Date.parse(a.updatedAt || a.createdAt || '') || 0;
    const dbDate = Date.parse(b.updatedAt || b.createdAt || '') || 0;
    return dbDate - da;
  });
}

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const clean = raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 100);
  if (clean.length >= 1) return clean;
  return `${fallbackPrefix}_${Date.now().toString(36)}`;
}

function makeSlug(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
  const safeBase = base.length >= 2 ? base : 'gym-org';
  return `${safeBase}-${Date.now().toString(36).slice(-4)}`;
}

function requireCurrentSuperAdminUser() {
  const user = auth.currentUser;
  if (!user || !user.uid) {
    throw new Error('Verified Super Admin session is required.');
  }
  return user;
}

export function computeSubscriptionRevenue(
  priceInr: number,
  billingCycle: 'MONTHLY' | 'ANNUAL'
): { mrrInr: number; arrInr: number } {
  const safePrice = Math.max(0, Number.isFinite(priceInr) ? priceInr : 0);
  if (billingCycle === 'ANNUAL') {
    const arrInr = Math.round(safePrice * 100) / 100;
    const mrrInr = Math.round((arrInr / 12) * 100) / 100;
    return { mrrInr, arrInr };
  }
  const mrrInr = Math.round(safePrice * 100) / 100;
  const arrInr = Math.round(mrrInr * 12 * 100) / 100;
  return { mrrInr, arrInr };
}

export function computeInvoiceAmounts(
  subtotalInr: number,
  gstPercentage: number
): { subtotalInr: number; gstInr: number; totalInr: number } {
  const subtotal = Math.round(Math.max(0, Number.isFinite(subtotalInr) ? subtotalInr : 0) * 100) / 100;
  const pct = Math.min(28, Math.max(0, Number.isFinite(gstPercentage) ? gstPercentage : 0));
  const gstInr = Math.round(((subtotal * pct) / 100) * 100) / 100;
  const totalInr = Math.round((subtotal + gstInr) * 100) / 100;
  return { subtotalInr: subtotal, gstInr, totalInr };
}

async function writePlatformAuditLog(params: {
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
}): Promise<void> {
  const user = requireCurrentSuperAdminUser();
  const id = `log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  await setDoc(doc(db, 'platform_audit_logs', id), {
    id,
    actorUid: user.uid,
    actorRole: 'SUPER_ADMIN',
    action: params.action.slice(0, 100),
    targetType: params.targetType.slice(0, 60),
    targetId: params.targetId.slice(0, 128),
    summary: params.summary.slice(0, 300),
    createdAt: serverTimestamp(),
  });
}

async function listCollectionDocs(collectionName: string, maxDocs = 200) {
  try {
    return await getDocs(query(collection(db, collectionName), limit(maxDocs)));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, collectionName);
  }
}

export async function fetchSuperAdminSnapshot(): Promise<SuperAdminPlatformSnapshot> {
  const [
    requestsSnap,
    orgsSnap,
    plansSnap,
    subsSnap,
    invoicesSnap,
    paymentsSnap,
    flagsSnap,
    ticketsSnap,
    settingsSnap,
    logsSnap,
    adminsSnap,
  ] = await Promise.all([
    listCollectionDocs('activation_requests', 200),
    listCollectionDocs('organizations', 200),
    listCollectionDocs('subscription_plans', 100),
    listCollectionDocs('organization_subscriptions', 200),
    listCollectionDocs('platform_invoices', 200),
    listCollectionDocs('platform_payments', 200),
    listCollectionDocs('feature_flags', 100),
    listCollectionDocs('support_tickets', 200),
    listCollectionDocs('platform_settings', 20),
    listCollectionDocs('platform_audit_logs', 200),
    listCollectionDocs('platform_admins', 100),
  ]);

    const activationRequests: ActivationRequestRecord[] = requestsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        ownerUid: String(data.ownerUid ?? d.id),
        ownerEmail: String(data.ownerEmail ?? ''),
        displayName: String(data.displayName ?? ''),
        gymName: String(data.gymName ?? ''),
        branchName: String(data.branchName ?? ''),
        branchCode: String(data.branchCode ?? ''),
        city: String(data.city ?? ''),
        state: String(data.state ?? ''),
        phone: String(data.phone ?? ''),
        requestedPlanId: String(data.requestedPlanId ?? 'plan_trial_14d'),
        requestedPlanName: String(data.requestedPlanName ?? '14-Day Free Trial'),
        status: (data.status as ActivationRequestStatus) ?? 'PENDING',
        activatedPlanId: data.activatedPlanId ? String(data.activatedPlanId) : undefined,
        organizationId: data.organizationId ? String(data.organizationId) : undefined,
        reviewedByUid: data.reviewedByUid ? String(data.reviewedByUid) : undefined,
        rejectionReason: data.rejectionReason ? String(data.rejectionReason) : undefined,
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });

    const organizations: OrganizationRecord[] = orgsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        name: String(data.name ?? ''),
        slug: String(data.slug ?? ''),
        ownerUid: String(data.ownerUid ?? ''),
        ownerEmail: String(data.ownerEmail ?? ''),
        city: String(data.city ?? ''),
        state: String(data.state ?? ''),
        status: (data.status as OrgStatus) ?? 'TRIAL',
        planId: String(data.planId ?? ''),
        branchLimit: Number(data.branchLimit ?? 1),
        memberLimit: Number(data.memberLimit ?? 250),
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });

    const plans: SubscriptionPlanRecord[] = plansSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        name: String(data.name ?? ''),
        billingCycle: data.billingCycle === 'ANNUAL' ? 'ANNUAL' : 'MONTHLY',
        priceInr: Number(data.priceInr ?? 0),
        maxBranches: Number(data.maxBranches ?? 1),
        maxMembers: Number(data.maxMembers ?? 250),
        trialDays: Number(data.trialDays ?? 14),
        entitlements: Array.isArray(data.entitlements)
          ? data.entitlements.map((x) => String(x))
          : [],
        status: data.status === 'ARCHIVED' ? 'ARCHIVED' : 'ACTIVE',
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });

    const subscriptions: OrganizationSubscriptionRecord[] = subsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        organizationId: String(data.organizationId ?? ''),
        planId: String(data.planId ?? ''),
        billingCycle: data.billingCycle === 'ANNUAL' ? 'ANNUAL' : 'MONTHLY',
        status: (data.status as OrganizationSubscriptionRecord['status']) ?? 'TRIALING',
        mrrInr: Number(data.mrrInr ?? 0),
        arrInr: Number(data.arrInr ?? 0),
        currentPeriodStart: toIso(data.currentPeriodStart),
        currentPeriodEnd: toIso(data.currentPeriodEnd),
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });

    const invoices: PlatformInvoiceRecord[] = invoicesSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        organizationId: String(data.organizationId ?? ''),
        subscriptionId: String(data.subscriptionId ?? ''),
        invoiceNumber: String(data.invoiceNumber ?? ''),
        subtotalInr: Number(data.subtotalInr ?? 0),
        gstInr: Number(data.gstInr ?? 0),
        totalInr: Number(data.totalInr ?? 0),
        status: (data.status as PlatformInvoiceRecord['status']) ?? 'ISSUED',
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });

    const payments: PlatformPaymentRecord[] = paymentsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        organizationId: String(data.organizationId ?? ''),
        invoiceId: String(data.invoiceId ?? ''),
        amountInr: Number(data.amountInr ?? 0),
        status: (data.status as PlatformPaymentRecord['status']) ?? 'CAPTURED',
        gatewayReference: String(data.gatewayReference ?? ''),
        reconciliationStatus:
          (data.reconciliationStatus as PlatformPaymentRecord['reconciliationStatus']) ??
          'PENDING',
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });

    const featureFlags: FeatureFlagRecord[] = flagsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        key: String(data.key ?? ''),
        description: String(data.description ?? ''),
        enabled: Boolean(data.enabled),
        updatedByUid: String(data.updatedByUid ?? ''),
        updatedAt: toIso(data.updatedAt),
      };
    });

    const supportTickets: SupportTicketRecord[] = ticketsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        organizationId: String(data.organizationId ?? ''),
        createdByUid: String(data.createdByUid ?? ''),
        subject: String(data.subject ?? ''),
        description: String(data.description ?? ''),
        priority: (data.priority as SupportTicketRecord['priority']) ?? 'MEDIUM',
        status: (data.status as SupportTicketRecord['status']) ?? 'OPEN',
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });

    const settingsDoc = settingsSnap.docs[0];
    const settings: PlatformSettingRecord | null = settingsDoc
      ? {
          id: String(settingsDoc.data().id ?? settingsDoc.id),
          defaultTrialDays: Number(settingsDoc.data().defaultTrialDays ?? 14),
          gstPercentage: Number(settingsDoc.data().gstPercentage ?? 18),
          supportEmail: String(settingsDoc.data().supportEmail ?? 'support@akaalinnovations.in'),
          updatedByUid: String(settingsDoc.data().updatedByUid ?? ''),
          updatedAt: toIso(settingsDoc.data().updatedAt),
        }
      : null;

    const auditLogs: PlatformAuditLogRecord[] = logsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        actorUid: String(data.actorUid ?? ''),
        actorRole: (data.actorRole as PlatformAuditLogRecord['actorRole']) ?? 'SUPER_ADMIN',
        action: String(data.action ?? ''),
        targetType: String(data.targetType ?? ''),
        targetId: String(data.targetId ?? ''),
        summary: String(data.summary ?? ''),
        createdAt: toIso(data.createdAt),
      };
    });

    const platformAdmins: PlatformAdminRecord[] = adminsSnap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid ?? d.id),
        email: String(data.email ?? ''),
        displayName: String(data.displayName ?? ''),
        role: data.role === 'PLATFORM_OPS' ? 'PLATFORM_OPS' : 'SUPER_ADMIN',
        status: data.status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE',
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });

  return {
    activationRequests: sortByDateDesc(activationRequests),
    organizations: sortByDateDesc(organizations),
    plans: sortByDateDesc(plans),
    subscriptions: sortByDateDesc(subscriptions),
    invoices: sortByDateDesc(invoices),
    payments: sortByDateDesc(payments),
    featureFlags: [...featureFlags].sort((a, b) => a.key.localeCompare(b.key)),
    supportTickets: sortByDateDesc(supportTickets),
    settings,
    auditLogs: sortByDateDesc(auditLogs),
    platformAdmins: sortByDateDesc(platformAdmins),
  };
}

// ============================================================================
// ACTIVATION REQUESTS (APPROVAL GATE)
// ============================================================================

export async function approveActivationRequest(
  request: ActivationRequestRecord,
  config: {
    planId: string;
    status: 'ACTIVE' | 'TRIAL';
    billingCycle: 'MONTHLY' | 'ANNUAL';
    priceInr: number;
    branchLimit: number;
    memberLimit: number;
    periodDays: number;
  }
): Promise<string> {
  const admin = requireCurrentSuperAdminUser();
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  const orgId = `org_${request.ownerUid.slice(0, 8)}_${ts}`;
  const branchId = `branch_${ts}_${rand}`;
  const subId = `sub_${ts}_${rand}`;
  const logId = `log_${ts}_${rand}`;
  const planId = sanitizeId(config.planId || request.requestedPlanId || 'plan_trial_14d', 'plan');
  const slug = makeSlug(request.gymName);
  const branchLimit = Math.min(500, Math.max(1, Math.round(config.branchLimit)));
  const memberLimit = Math.min(1000000, Math.max(10, Math.round(config.memberLimit)));
  const periodDays = Math.min(3650, Math.max(1, Math.round(config.periodDays)));
  const { mrrInr, arrInr } = computeSubscriptionRevenue(config.priceInr, config.billingCycle);
  const now = new Date();
  const periodEnd = new Date(now.getTime() + periodDays * 24 * 60 * 60 * 1000);
  const cleanBranchCode = request.branchCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24) || 'MAIN-01';

  const batch = writeBatch(db);

  batch.set(doc(db, 'organizations', orgId), {
    id: orgId,
    name: request.gymName.trim().slice(0, 120),
    slug,
    ownerUid: request.ownerUid,
    ownerEmail: request.ownerEmail.trim().toLowerCase().slice(0, 160),
    city: request.city.trim().slice(0, 80),
    state: request.state.trim().slice(0, 80),
    status: config.status,
    planId,
    branchLimit,
    memberLimit,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'organizations', orgId, 'organization_users', request.ownerUid), {
    uid: request.ownerUid,
    organizationId: orgId,
    email: request.ownerEmail.trim().toLowerCase().slice(0, 160),
    displayName: (request.displayName || request.ownerEmail.split('@')[0] || 'Gym Owner').slice(0, 100),
    role: 'GYM_ADMIN',
    branchScope: 'ALL',
    authorizedBranchIds: [],
    status: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'user_memberships', request.ownerUid), {
    uid: request.ownerUid,
    email: request.ownerEmail.trim().toLowerCase().slice(0, 160),
    portalRole: 'GYM_ADMIN',
    organizationId: orgId,
    branchScope: 'ALL',
    authorizedBranchIds: [],
    status: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'organizations', orgId, 'branches', branchId), {
    id: branchId,
    organizationId: orgId,
    name: request.branchName.trim().slice(0, 100),
    code: cleanBranchCode,
    city: request.city.trim().slice(0, 80),
    phone: request.phone.trim().slice(0, 20),
    status: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'organizations', orgId, 'organization_settings', 'default'), {
    id: 'default',
    organizationId: orgId,
    businessName: request.gymName.trim().slice(0, 120),
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    defaultLocale: 'en',
    gstEnabled: true,
    gstPercentage: 18,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'organization_subscriptions', subId), {
    id: subId,
    organizationId: orgId,
    planId,
    billingCycle: config.billingCycle,
    status: config.status === 'TRIAL' ? 'TRIALING' : 'ACTIVE',
    mrrInr,
    arrInr,
    currentPeriodStart: Timestamp.fromDate(now),
    currentPeriodEnd: Timestamp.fromDate(periodEnd),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'activation_requests', request.id), {
    status: 'APPROVED',
    activatedPlanId: planId,
    organizationId: orgId,
    reviewedByUid: admin.uid,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'platform_audit_logs', logId), {
    id: logId,
    actorUid: admin.uid,
    actorRole: 'SUPER_ADMIN',
    action: 'APPROVE_ACTIVATION_REQUEST',
    targetType: 'ACTIVATION_REQUEST',
    targetId: request.id,
    summary: `Activated ${request.gymName} (${request.ownerEmail}) on ${planId} as ${config.status}`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return orgId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `activation_requests/${request.id}`);
  }
}

export async function rejectActivationRequest(
  request: ActivationRequestRecord,
  reason: string
): Promise<void> {
  const admin = requireCurrentSuperAdminUser();
  const cleanReason = reason.trim().slice(0, 300);
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  const logId = `log_${ts}_${rand}`;

  const batch = writeBatch(db);
  batch.update(doc(db, 'activation_requests', request.id), {
    status: 'REJECTED',
    reviewedByUid: admin.uid,
    rejectionReason: cleanReason,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'platform_audit_logs', logId), {
    id: logId,
    actorUid: admin.uid,
    actorRole: 'SUPER_ADMIN',
    action: 'REJECT_ACTIVATION_REQUEST',
    targetType: 'ACTIVATION_REQUEST',
    targetId: request.id,
    summary: `Rejected activation request for ${request.gymName} (${request.ownerEmail})${cleanReason ? `: ${cleanReason}` : ''}`.slice(0, 300),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `activation_requests/${request.id}`);
  }
}

export async function activateGymUserDirectly(input: {
  ownerUid: string;
  ownerEmail: string;
  displayName?: string;
  gymName: string;
  branchName: string;
  branchCode: string;
  city: string;
  state: string;
  phone: string;
  planId: string;
  status: 'ACTIVE' | 'TRIAL';
  billingCycle: 'MONTHLY' | 'ANNUAL';
  priceInr: number;
  branchLimit: number;
  memberLimit: number;
  periodDays: number;
}): Promise<string> {
  const admin = requireCurrentSuperAdminUser();
  const cleanUid = input.ownerUid.trim();
  if (!/^[a-zA-Z0-9_-]{4,128}$/.test(cleanUid)) {
    throw new Error('Please enter a valid Firebase User UID.');
  }
  const cleanEmail = input.ownerEmail.trim().toLowerCase().slice(0, 160);
  if (!cleanEmail.includes('@')) {
    throw new Error('Please enter a valid Google account email.');
  }

  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  const orgId = `org_${cleanUid.slice(0, 8)}_${ts}`;
  const branchId = `branch_${ts}_${rand}`;
  const subId = `sub_${ts}_${rand}`;
  const logId = `log_${ts}_${rand}`;
  const planId = sanitizeId(input.planId || 'plan_trial_14d', 'plan');
  const slug = makeSlug(input.gymName);
  const branchLimit = Math.min(500, Math.max(1, Math.round(input.branchLimit)));
  const memberLimit = Math.min(1000000, Math.max(10, Math.round(input.memberLimit)));
  const periodDays = Math.min(3650, Math.max(1, Math.round(input.periodDays)));
  const { mrrInr, arrInr } = computeSubscriptionRevenue(input.priceInr, input.billingCycle);
  const now = new Date();
  const periodEnd = new Date(now.getTime() + periodDays * 24 * 60 * 60 * 1000);
  const cleanBranchCode =
    input.branchCode
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 24) || 'MAIN-01';
  const cleanDisplayName = (
    input.displayName?.trim() ||
    cleanEmail.split('@')[0] ||
    'Gym Owner'
  ).slice(0, 100);

  const batch = writeBatch(db);

  batch.set(doc(db, 'organizations', orgId), {
    id: orgId,
    name: input.gymName.trim().slice(0, 120),
    slug,
    ownerUid: cleanUid,
    ownerEmail: cleanEmail,
    city: input.city.trim().slice(0, 80),
    state: input.state.trim().slice(0, 80),
    status: input.status,
    planId,
    branchLimit,
    memberLimit,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'organizations', orgId, 'organization_users', cleanUid), {
    uid: cleanUid,
    organizationId: orgId,
    email: cleanEmail,
    displayName: cleanDisplayName,
    role: 'GYM_ADMIN',
    branchScope: 'ALL',
    authorizedBranchIds: [],
    status: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'user_memberships', cleanUid), {
    uid: cleanUid,
    email: cleanEmail,
    portalRole: 'GYM_ADMIN',
    organizationId: orgId,
    branchScope: 'ALL',
    authorizedBranchIds: [],
    status: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'organizations', orgId, 'branches', branchId), {
    id: branchId,
    organizationId: orgId,
    name: input.branchName.trim().slice(0, 100),
    code: cleanBranchCode,
    city: input.city.trim().slice(0, 80),
    phone: input.phone.trim().slice(0, 20),
    status: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'organizations', orgId, 'organization_settings', 'default'), {
    id: 'default',
    organizationId: orgId,
    businessName: input.gymName.trim().slice(0, 120),
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    defaultLocale: 'en',
    gstEnabled: true,
    gstPercentage: 18,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'organization_subscriptions', subId), {
    id: subId,
    organizationId: orgId,
    planId,
    billingCycle: input.billingCycle,
    status: input.status === 'TRIAL' ? 'TRIALING' : 'ACTIVE',
    mrrInr,
    arrInr,
    currentPeriodStart: Timestamp.fromDate(now),
    currentPeriodEnd: Timestamp.fromDate(periodEnd),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'platform_audit_logs', logId), {
    id: logId,
    actorUid: admin.uid,
    actorRole: 'SUPER_ADMIN',
    action: 'DIRECT_ACTIVATE_GYM_USER',
    targetType: 'ORGANIZATION',
    targetId: orgId,
    summary: `Directly activated ${input.gymName.trim()} (${cleanEmail}) on ${planId} as ${input.status}`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return orgId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `organizations/${orgId}`);
  }
}

// ============================================================================
// ORGANIZATIONS & COMMERCIAL ONBOARDING
// ============================================================================

export async function provisionOrganizationAsSuperAdmin(input: {
  name: string;
  city: string;
  state: string;
  ownerEmail: string;
  ownerUid?: string;
  planId: string;
  status: OrgStatus;
  branchLimit: number;
  memberLimit: number;
  trialDays?: number;
  planPriceInr?: number;
  billingCycle?: 'MONTHLY' | 'ANNUAL';
  createSubscription?: boolean;
}): Promise<string> {
  const orgId = `org_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const ownerUid = sanitizeId(input.ownerUid || `pending_${Date.now().toString(36)}`, 'owner');
  const slug = makeSlug(input.name);
  const planId = sanitizeId(input.planId || 'plan_trial_14d', 'plan');

  try {
    await setDoc(doc(db, 'organizations', orgId), {
      id: orgId,
      name: input.name.trim().slice(0, 120),
      slug,
      ownerUid,
      ownerEmail: input.ownerEmail.trim().toLowerCase().slice(0, 160),
      city: input.city.trim().slice(0, 80),
      state: input.state.trim().slice(0, 80),
      status: input.status,
      planId,
      branchLimit: Math.min(500, Math.max(1, Math.round(input.branchLimit))),
      memberLimit: Math.min(1000000, Math.max(10, Math.round(input.memberLimit))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (input.createSubscription !== false) {
      const subId = `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const billingCycle = input.billingCycle === 'ANNUAL' ? 'ANNUAL' : 'MONTHLY';
      const { mrrInr, arrInr } = computeSubscriptionRevenue(input.planPriceInr ?? 0, billingCycle);
      const now = new Date();
      const periodDays =
        input.status === 'TRIAL'
          ? Math.max(1, input.trialDays ?? 14)
          : billingCycle === 'ANNUAL'
          ? 365
          : 30;
      const periodEnd = new Date(now.getTime() + periodDays * 24 * 60 * 60 * 1000);

      await setDoc(doc(db, 'organization_subscriptions', subId), {
        id: subId,
        organizationId: orgId,
        planId,
        billingCycle,
        status: input.status === 'TRIAL' ? 'TRIALING' : input.status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE',
        mrrInr,
        arrInr,
        currentPeriodStart: Timestamp.fromDate(now),
        currentPeriodEnd: Timestamp.fromDate(periodEnd),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await writePlatformAuditLog({
      action: 'PROVISION_ORGANIZATION',
      targetType: 'ORGANIZATION',
      targetId: orgId,
      summary: `Provisioned ${input.name.trim()} (${input.status}) on plan ${planId}`,
    });

    return orgId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `organizations/${orgId}`);
  }
}

export async function updateOrganizationAsSuperAdmin(
  orgId: string,
  updates: {
    name: string;
    city: string;
    state: string;
    status: OrgStatus;
    planId: string;
    branchLimit: number;
    memberLimit: number;
  }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'organizations', orgId), {
      name: updates.name.trim().slice(0, 120),
      city: updates.city.trim().slice(0, 80),
      state: updates.state.trim().slice(0, 80),
      status: updates.status,
      planId: sanitizeId(updates.planId, 'plan'),
      branchLimit: Math.min(500, Math.max(1, Math.round(updates.branchLimit))),
      memberLimit: Math.min(1000000, Math.max(10, Math.round(updates.memberLimit))),
      updatedAt: serverTimestamp(),
    });

    await writePlatformAuditLog({
      action: 'UPDATE_ORGANIZATION',
      targetType: 'ORGANIZATION',
      targetId: orgId,
      summary: `Updated organization ${updates.name.trim()} (${updates.status}, branches: ${updates.branchLimit}, members: ${updates.memberLimit})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `organizations/${orgId}`);
  }
}

// ============================================================================
// SUBSCRIPTION PLANS
// ============================================================================

export async function createSubscriptionPlan(input: {
  id?: string;
  name: string;
  billingCycle: 'MONTHLY' | 'ANNUAL';
  priceInr: number;
  maxBranches: number;
  maxMembers: number;
  trialDays: number;
  entitlements: string[];
  status?: 'ACTIVE' | 'ARCHIVED';
}): Promise<string> {
  const planId = sanitizeId(
    input.id || `plan_${input.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 32)}_${Date.now().toString(36).slice(-4)}`,
    'plan'
  );
  const entitlements = input.entitlements
    .map((e) => e.trim().slice(0, 128))
    .filter(Boolean)
    .slice(0, 30);

  try {
    await setDoc(doc(db, 'subscription_plans', planId), {
      id: planId,
      name: input.name.trim().slice(0, 80),
      billingCycle: input.billingCycle,
      priceInr: Math.max(0, Number(input.priceInr)),
      maxBranches: Math.min(500, Math.max(1, Math.round(input.maxBranches))),
      maxMembers: Math.min(1000000, Math.max(10, Math.round(input.maxMembers))),
      trialDays: Math.min(90, Math.max(0, Math.round(input.trialDays))),
      entitlements,
      status: input.status === 'ARCHIVED' ? 'ARCHIVED' : 'ACTIVE',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await writePlatformAuditLog({
      action: 'CREATE_SUBSCRIPTION_PLAN',
      targetType: 'SUBSCRIPTION_PLAN',
      targetId: planId,
      summary: `Created SaaS plan ${input.name.trim()} (₹${input.priceInr}/${input.billingCycle})`,
    });

    return planId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `subscription_plans/${planId}`);
  }
}

export async function updateSubscriptionPlan(
  planId: string,
  updates: {
    name: string;
    priceInr: number;
    maxBranches: number;
    maxMembers: number;
    trialDays: number;
    entitlements: string[];
    status: 'ACTIVE' | 'ARCHIVED';
  }
): Promise<void> {
  const entitlements = updates.entitlements
    .map((e) => e.trim().slice(0, 128))
    .filter(Boolean)
    .slice(0, 30);

  try {
    await updateDoc(doc(db, 'subscription_plans', planId), {
      name: updates.name.trim().slice(0, 80),
      priceInr: Math.max(0, Number(updates.priceInr)),
      maxBranches: Math.min(500, Math.max(1, Math.round(updates.maxBranches))),
      maxMembers: Math.min(1000000, Math.max(10, Math.round(updates.maxMembers))),
      trialDays: Math.min(90, Math.max(0, Math.round(updates.trialDays))),
      entitlements,
      status: updates.status,
      updatedAt: serverTimestamp(),
    });

    await writePlatformAuditLog({
      action: 'UPDATE_SUBSCRIPTION_PLAN',
      targetType: 'SUBSCRIPTION_PLAN',
      targetId: planId,
      summary: `Updated SaaS plan ${updates.name.trim()} (₹${updates.priceInr}, status: ${updates.status})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `subscription_plans/${planId}`);
  }
}

export async function seedDefaultSubscriptionPlans(existingPlanIds: string[]): Promise<number> {
  const defaults: Array<{
    id: string;
    name: string;
    billingCycle: 'MONTHLY' | 'ANNUAL';
    priceInr: number;
    maxBranches: number;
    maxMembers: number;
    trialDays: number;
    entitlements: string[];
  }> = [
    {
      id: 'plan_trial_14d',
      name: '14-Day Free Trial',
      billingCycle: 'MONTHLY',
      priceInr: 0,
      maxBranches: 1,
      maxMembers: 250,
      trialDays: 14,
      entitlements: ['Members & Plans CRM', 'Attendance Check-In', 'Lead Pipeline'],
    },
    {
      id: 'plan_starter_monthly',
      name: 'Starter Gym',
      billingCycle: 'MONTHLY',
      priceInr: 1499,
      maxBranches: 1,
      maxMembers: 500,
      trialDays: 14,
      entitlements: ['Single Branch', 'GST Billing & Invoices', 'WhatsApp Reminders', 'Staff Payroll'],
    },
    {
      id: 'plan_growth_monthly',
      name: 'Growth Multi-Branch',
      billingCycle: 'MONTHLY',
      priceInr: 2999,
      maxBranches: 5,
      maxMembers: 2500,
      trialDays: 14,
      entitlements: ['Up to 5 Branches', 'Biometric Turnstile Sync', 'PT & Classes', 'Expense Ledger'],
    },
    {
      id: 'plan_enterprise_annual',
      name: 'Enterprise Chain Annual',
      billingCycle: 'ANNUAL',
      priceInr: 49990,
      maxBranches: 50,
      maxMembers: 25000,
      trialDays: 30,
      entitlements: ['Up to 50 Branches', 'Cross-Branch Analytics', 'Priority Support SLA', 'Custom API'],
    },
  ];

  const missing = defaults.filter((d) => !existingPlanIds.includes(d.id));
  if (missing.length === 0) return 0;

  try {
    const batch = writeBatch(db);
    for (const plan of missing) {
      batch.set(doc(db, 'subscription_plans', plan.id), {
        ...plan,
        status: 'ACTIVE',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();

    await writePlatformAuditLog({
      action: 'SEED_DEFAULT_PLANS',
      targetType: 'SUBSCRIPTION_PLAN',
      targetId: 'default_catalog',
      summary: `Seeded ${missing.length} starter GymOS SaaS plans`,
    });

    return missing.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'subscription_plans');
  }
}

// ============================================================================
// ORGANIZATION SUBSCRIPTIONS & TRIALS
// ============================================================================

export async function createOrganizationSubscription(input: {
  organizationId: string;
  planId: string;
  billingCycle: 'MONTHLY' | 'ANNUAL';
  status: OrganizationSubscriptionRecord['status'];
  priceInr: number;
  periodDays: number;
  syncOrganization?: OrganizationRecord & { branchLimit: number; memberLimit: number };
}): Promise<string> {
  const subId = `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const { mrrInr, arrInr } = computeSubscriptionRevenue(input.priceInr, input.billingCycle);
  const start = new Date();
  const end = new Date(start.getTime() + Math.max(1, input.periodDays) * 24 * 60 * 60 * 1000);

  try {
    await setDoc(doc(db, 'organization_subscriptions', subId), {
      id: subId,
      organizationId: input.organizationId,
      planId: input.planId,
      billingCycle: input.billingCycle,
      status: input.status,
      mrrInr,
      arrInr,
      currentPeriodStart: Timestamp.fromDate(start),
      currentPeriodEnd: Timestamp.fromDate(end),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (input.syncOrganization) {
      const nextOrgStatus: OrgStatus =
        input.status === 'TRIALING'
          ? 'TRIAL'
          : input.status === 'SUSPENDED'
          ? 'SUSPENDED'
          : input.status === 'CANCELLED'
          ? 'CANCELLED'
          : 'ACTIVE';
      await updateDoc(doc(db, 'organizations', input.organizationId), {
        name: input.syncOrganization.name,
        city: input.syncOrganization.city,
        state: input.syncOrganization.state,
        status: nextOrgStatus,
        planId: input.planId,
        branchLimit: input.syncOrganization.branchLimit,
        memberLimit: input.syncOrganization.memberLimit,
        updatedAt: serverTimestamp(),
      });
    }

    await writePlatformAuditLog({
      action: 'CREATE_ORG_SUBSCRIPTION',
      targetType: 'ORGANIZATION_SUBSCRIPTION',
      targetId: subId,
      summary: `Assigned subscription ${input.planId} (${input.status}) to ${input.organizationId}`,
    });

    return subId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `organization_subscriptions/${subId}`);
  }
}

export async function updateOrganizationSubscription(
  subId: string,
  updates: {
    organizationId: string;
    planId: string;
    billingCycle: 'MONTHLY' | 'ANNUAL';
    status: OrganizationSubscriptionRecord['status'];
    mrrInr: number;
    arrInr: number;
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
    syncOrgUpdates?: {
      name: string;
      city: string;
      state: string;
      status: OrgStatus;
      planId: string;
      branchLimit: number;
      memberLimit: number;
    };
  }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'organization_subscriptions', subId), {
      planId: updates.planId,
      billingCycle: updates.billingCycle,
      status: updates.status,
      mrrInr: Math.max(0, updates.mrrInr),
      arrInr: Math.max(0, updates.arrInr),
      currentPeriodStart: Timestamp.fromDate(updates.currentPeriodStart),
      currentPeriodEnd: Timestamp.fromDate(updates.currentPeriodEnd),
      updatedAt: serverTimestamp(),
    });

    if (updates.syncOrgUpdates) {
      await updateDoc(doc(db, 'organizations', updates.organizationId), {
        ...updates.syncOrgUpdates,
        updatedAt: serverTimestamp(),
      });
    }

    await writePlatformAuditLog({
      action: 'UPDATE_ORG_SUBSCRIPTION',
      targetType: 'ORGANIZATION_SUBSCRIPTION',
      targetId: subId,
      summary: `Updated subscription ${subId} (${updates.status}, MRR ₹${updates.mrrInr})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `organization_subscriptions/${subId}`);
  }
}

// ============================================================================
// PLATFORM BILLING & PAYMENTS
// ============================================================================

export async function createPlatformInvoice(input: {
  organizationId: string;
  subscriptionId: string;
  invoiceNumber?: string;
  subtotalInr: number;
  gstPercentage: number;
  status: PlatformInvoiceRecord['status'];
}): Promise<string> {
  const invoiceId = `inv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const invoiceNumber =
    (input.invoiceNumber?.trim() || `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`).slice(0, 40);
  const { subtotalInr, gstInr, totalInr } = computeInvoiceAmounts(input.subtotalInr, input.gstPercentage);

  try {
    await setDoc(doc(db, 'platform_invoices', invoiceId), {
      id: invoiceId,
      organizationId: input.organizationId,
      subscriptionId: sanitizeId(input.subscriptionId || 'sub_manual', 'sub'),
      invoiceNumber,
      subtotalInr,
      gstInr,
      totalInr,
      status: input.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await writePlatformAuditLog({
      action: 'ISSUE_PLATFORM_INVOICE',
      targetType: 'PLATFORM_INVOICE',
      targetId: invoiceId,
      summary: `Issued invoice ${invoiceNumber} for ₹${totalInr.toLocaleString('en-IN')} (${input.status})`,
    });

    return invoiceId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `platform_invoices/${invoiceId}`);
  }
}

export async function updatePlatformInvoiceStatus(
  invoiceId: string,
  status: PlatformInvoiceRecord['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'platform_invoices', invoiceId), {
      status,
      updatedAt: serverTimestamp(),
    });

    await writePlatformAuditLog({
      action: 'UPDATE_PLATFORM_INVOICE',
      targetType: 'PLATFORM_INVOICE',
      targetId: invoiceId,
      summary: `Updated invoice ${invoiceId} status to ${status}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `platform_invoices/${invoiceId}`);
  }
}

export async function createPlatformPayment(input: {
  organizationId: string;
  invoiceId: string;
  amountInr: number;
  status: PlatformPaymentRecord['status'];
  gatewayReference: string;
  reconciliationStatus: PlatformPaymentRecord['reconciliationStatus'];
  markInvoicePaid?: boolean;
}): Promise<string> {
  const paymentId = `pay_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  try {
    await setDoc(doc(db, 'platform_payments', paymentId), {
      id: paymentId,
      organizationId: input.organizationId,
      invoiceId: sanitizeId(input.invoiceId, 'inv'),
      amountInr: Math.max(0, Number(input.amountInr)),
      status: input.status,
      gatewayReference: (input.gatewayReference.trim() || `REF-${Date.now().toString(36).toUpperCase()}`).slice(0, 128),
      reconciliationStatus: input.reconciliationStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (input.markInvoicePaid && input.status === 'CAPTURED' && input.invoiceId) {
      await updateDoc(doc(db, 'platform_invoices', input.invoiceId), {
        status: 'PAID',
        updatedAt: serverTimestamp(),
      });
    }

    await writePlatformAuditLog({
      action: 'RECORD_PLATFORM_PAYMENT',
      targetType: 'PLATFORM_PAYMENT',
      targetId: paymentId,
      summary: `Recorded payment ₹${input.amountInr.toLocaleString('en-IN')} (${input.status} / ${input.reconciliationStatus})`,
    });

    return paymentId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `platform_payments/${paymentId}`);
  }
}

export async function updatePlatformPaymentStatus(
  paymentId: string,
  status: PlatformPaymentRecord['status'],
  reconciliationStatus: PlatformPaymentRecord['reconciliationStatus']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'platform_payments', paymentId), {
      status,
      reconciliationStatus,
      updatedAt: serverTimestamp(),
    });

    await writePlatformAuditLog({
      action: 'RECONCILE_PLATFORM_PAYMENT',
      targetType: 'PLATFORM_PAYMENT',
      targetId: paymentId,
      summary: `Updated payment ${paymentId} (${status} · ${reconciliationStatus})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `platform_payments/${paymentId}`);
  }
}

// ============================================================================
// FEATURE FLAGS, SUPPORT TICKETS, SETTINGS & PLATFORM ADMINS
// ============================================================================

export async function createFeatureFlag(input: {
  key: string;
  description: string;
  enabled: boolean;
}): Promise<string> {
  const user = requireCurrentSuperAdminUser();
  const cleanKey = input.key
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
  if (cleanKey.length < 2) {
    throw new Error('Feature flag key must be at least 2 lowercase letters/numbers/underscores.');
  }
  const flagId = cleanKey;

  try {
    await setDoc(doc(db, 'feature_flags', flagId), {
      id: flagId,
      key: cleanKey,
      description: input.description.trim().slice(0, 240),
      enabled: Boolean(input.enabled),
      updatedByUid: user.uid,
      updatedAt: serverTimestamp(),
    });

    await writePlatformAuditLog({
      action: 'CREATE_FEATURE_FLAG',
      targetType: 'FEATURE_FLAG',
      targetId: flagId,
      summary: `Created feature flag ${cleanKey} (${input.enabled ? 'ENABLED' : 'DISABLED'})`,
    });

    return flagId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `feature_flags/${flagId}`);
  }
}

export async function updateFeatureFlag(
  flagId: string,
  updates: { description: string; enabled: boolean }
): Promise<void> {
  const user = requireCurrentSuperAdminUser();
  try {
    await updateDoc(doc(db, 'feature_flags', flagId), {
      description: updates.description.trim().slice(0, 240),
      enabled: Boolean(updates.enabled),
      updatedByUid: user.uid,
      updatedAt: serverTimestamp(),
    });

    await writePlatformAuditLog({
      action: 'TOGGLE_FEATURE_FLAG',
      targetType: 'FEATURE_FLAG',
      targetId: flagId,
      summary: `Set feature flag ${flagId} to ${updates.enabled ? 'ENABLED' : 'DISABLED'}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `feature_flags/${flagId}`);
  }
}

export async function seedDefaultFeatureFlags(existingKeys: string[]): Promise<number> {
  const user = requireCurrentSuperAdminUser();
  const defaults = [
    {
      key: 'biometric_cloud_sync',
      description: 'Real-time turnstile & biometric device attendance bridge across gym branches',
      enabled: true,
    },
    {
      key: 'whatsapp_auto_reminders',
      description: 'Automated WhatsApp renewal, payment due, and birthday notifications',
      enabled: true,
    },
    {
      key: 'gst_einvoicing',
      description: 'HSN/SAC compliant 18% GST tax invoice generation for gym memberships',
      enabled: true,
    },
    {
      key: 'multi_branch_roaming',
      description: 'Allow multi-branch gym members to check in across sister branches',
      enabled: false,
    },
    {
      key: 'razorpay_autopay_mandates',
      description: 'Enable Razorpay recurring subscription e-mandates for gyms',
      enabled: false,
    },
  ];

  const missing = defaults.filter((d) => !existingKeys.includes(d.key));
  if (missing.length === 0) return 0;

  try {
    const batch = writeBatch(db);
    for (const flag of missing) {
      batch.set(doc(db, 'feature_flags', flag.key), {
        id: flag.key,
        key: flag.key,
        description: flag.description,
        enabled: flag.enabled,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();

    await writePlatformAuditLog({
      action: 'SEED_FEATURE_FLAGS',
      targetType: 'FEATURE_FLAG',
      targetId: 'default_flags',
      summary: `Seeded ${missing.length} default GymOS feature flags`,
    });

    return missing.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'feature_flags');
  }
}

export async function updateSupportTicketAsAdmin(
  ticketId: string,
  priority: SupportTicketRecord['priority'],
  status: SupportTicketRecord['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'support_tickets', ticketId), {
      priority,
      status,
      updatedAt: serverTimestamp(),
    });

    await writePlatformAuditLog({
      action: 'UPDATE_SUPPORT_TICKET',
      targetType: 'SUPPORT_TICKET',
      targetId: ticketId,
      summary: `Updated ticket ${ticketId} -> ${status} (${priority} priority)`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `support_tickets/${ticketId}`);
  }
}

export async function savePlatformSettings(
  existingId: string | null,
  input: {
    defaultTrialDays: number;
    gstPercentage: number;
    supportEmail: string;
  }
): Promise<void> {
  const user = requireCurrentSuperAdminUser();
  const settingId = existingId || 'global';
  const payload = {
    id: settingId,
    defaultTrialDays: Math.min(90, Math.max(0, Math.round(input.defaultTrialDays))),
    gstPercentage: Math.min(28, Math.max(0, Number(input.gstPercentage))),
    supportEmail: input.supportEmail.trim().toLowerCase().slice(0, 160),
    updatedByUid: user.uid,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'platform_settings', settingId), {
        defaultTrialDays: payload.defaultTrialDays,
        gstPercentage: payload.gstPercentage,
        supportEmail: payload.supportEmail,
        updatedByUid: payload.updatedByUid,
        updatedAt: payload.updatedAt,
      });
    } else {
      await setDoc(doc(db, 'platform_settings', settingId), payload);
    }

    await writePlatformAuditLog({
      action: 'UPDATE_PLATFORM_SETTINGS',
      targetType: 'PLATFORM_SETTING',
      targetId: settingId,
      summary: `Saved platform settings (Trial: ${payload.defaultTrialDays}d, GST: ${payload.gstPercentage}%, Support: ${payload.supportEmail})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `platform_settings/${settingId}`);
  }
}

export async function upsertPlatformAdmin(
  input: {
    uid: string;
    email: string;
    displayName: string;
    role: 'SUPER_ADMIN' | 'PLATFORM_OPS';
    status: 'ACTIVE' | 'SUSPENDED';
  },
  isExisting: boolean
): Promise<void> {
  const uid = sanitizeId(input.uid, 'admin');
  try {
    if (isExisting) {
      await updateDoc(doc(db, 'platform_admins', uid), {
        displayName: input.displayName.trim().slice(0, 100),
        role: input.role,
        status: input.status,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'platform_admins', uid), {
        uid,
        email: input.email.trim().toLowerCase().slice(0, 160),
        displayName: input.displayName.trim().slice(0, 100),
        role: input.role,
        status: input.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await writePlatformAuditLog({
      action: isExisting ? 'UPDATE_PLATFORM_ADMIN' : 'ADD_PLATFORM_ADMIN',
      targetType: 'PLATFORM_ADMIN',
      targetId: uid,
      summary: `${isExisting ? 'Updated' : 'Added'} ${input.email.trim()} (${input.role} · ${input.status})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `platform_admins/${uid}`);
  }
}
