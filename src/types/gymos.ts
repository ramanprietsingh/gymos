/**
 * GymOS Core Domain Types & Blueprint Validation Constants
 * Synchronized with firebase-blueprint.json
 */

export type PortalRole = 'SUPER_ADMIN' | 'GYM_ADMIN' | 'UNBOARDED';
export type PlatformAdminRole = 'SUPER_ADMIN' | 'PLATFORM_OPS';
export type OrgRole = 'GYM_ADMIN' | 'BRANCH_MANAGER';
export type BranchScope = 'ALL' | 'RESTRICTED';
export type OrgStatus = 'TRIAL' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';
export type LocaleCode = 'en' | 'hi';

// Verbatim constants synchronized with firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  SLUG_PATTERN: /^[a-z0-9-]+$/,
  BRANCH_CODE_PATTERN: /^[A-Z0-9_-]+$/,
  FLAG_KEY_PATTERN: /^[a-z0-9_]+$/,
  ID_MAX_LENGTH: 128,
  NAME_MIN_LENGTH: 2,
  NAME_MAX_LENGTH: 120,
  CITY_MAX_LENGTH: 80,
  EMAIL_MAX_LENGTH: 160,
  PHONE_MIN_LENGTH: 6,
  PHONE_MAX_LENGTH: 20,
  SUBJECT_MAX_LENGTH: 140,
  DESCRIPTION_MAX_LENGTH: 2000,
} as const;

export interface TrustedAuthContext {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  portalRole: PortalRole;
  platformRole?: PlatformAdminRole;
  organizationId?: string;
  organizationName?: string;
  orgStatus?: OrgStatus;
  orgRole?: OrgRole;
  branchScope?: BranchScope;
  authorizedBranchIds: string[];
}

export interface OrganizationRecord {
  id: string;
  name: string;
  slug: string;
  ownerUid: string;
  ownerEmail: string;
  city: string;
  state: string;
  status: OrgStatus;
  planId: string;
  branchLimit: number;
  memberLimit: number;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionPlanRecord {
  id: string;
  name: string;
  billingCycle: 'MONTHLY' | 'ANNUAL';
  priceInr: number;
  maxBranches: number;
  maxMembers: number;
  trialDays: number;
  entitlements: string[];
  status: 'ACTIVE' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
}

export interface BranchRecord {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  city: string;
  phone: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface PreviewSandboxPayload {
  isPreviewData: true;
  label: 'PREVIEW MODE — ISOLATED SANDBOX DATA';
  organization: {
    id: string;
    name: string;
    city: string;
    state: string;
    status: OrgStatus;
    planName: string;
  };
  branches: Array<{
    id: string;
    name: string;
    code: string;
    city: string;
    activeMembers: number;
    todayCollectionsInr: number;
  }>;
  kpis: {
    activeMembers: number;
    newMembersThisMonth: number;
    expiringSoon: number;
    todayAttendance: number;
    todayCollectionsInr: number;
    outstandingDuesInr: number;
    monthlyRevenueInr: number;
    monthlyExpensesInr: number;
    estimatedProfitInr: number;
    openLeads: number;
  };
  sampleMembers: Array<{
    id: string;
    memberCode: string;
    fullName: string;
    branchName: string;
    planName: string;
    status: 'ACTIVE' | 'EXPIRED' | 'FROZEN';
    dueInr: number;
  }>;
}

export interface OrganizationSubscriptionRecord {
  id: string;
  organizationId: string;
  planId: string;
  billingCycle: 'MONTHLY' | 'ANNUAL';
  status: 'TRIALING' | 'ACTIVE' | 'PAST_DUE' | 'SUSPENDED' | 'CANCELLED';
  mrrInr: number;
  arrInr: number;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformInvoiceRecord {
  id: string;
  organizationId: string;
  subscriptionId: string;
  invoiceNumber: string;
  subtotalInr: number;
  gstInr: number;
  totalInr: number;
  status: 'ISSUED' | 'PAID' | 'FAILED' | 'VOID';
  createdAt: string;
  updatedAt: string;
}

export interface PlatformPaymentRecord {
  id: string;
  organizationId: string;
  invoiceId: string;
  amountInr: number;
  status: 'CAPTURED' | 'FAILED' | 'REFUNDED';
  gatewayReference: string;
  reconciliationStatus: 'PENDING' | 'RECONCILED' | 'MISMATCH';
  createdAt: string;
  updatedAt: string;
}

export interface PlatformSettingRecord {
  id: string;
  defaultTrialDays: number;
  gstPercentage: number;
  supportEmail: string;
  updatedByUid: string;
  updatedAt: string;
}

export interface FeatureFlagRecord {
  id: string;
  key: string;
  description: string;
  enabled: boolean;
  updatedByUid: string;
  updatedAt: string;
}

export interface SupportTicketRecord {
  id: string;
  organizationId: string;
  createdByUid: string;
  subject: string;
  description: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  createdAt: string;
  updatedAt: string;
}

export interface PlatformAuditLogRecord {
  id: string;
  actorUid: string;
  actorRole: 'SUPER_ADMIN' | 'GYM_ADMIN' | 'SYSTEM';
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface PlatformAdminRecord {
  uid: string;
  email: string;
  displayName: string;
  role: 'SUPER_ADMIN' | 'PLATFORM_OPS';
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
  updatedAt: string;
}

