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

export type ActivationRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ActivationRequestRecord {
  id: string;
  ownerUid: string;
  ownerEmail: string;
  displayName: string;
  gymName: string;
  branchName: string;
  branchCode: string;
  city: string;
  state: string;
  phone: string;
  requestedPlanId: string;
  requestedPlanName: string;
  status: ActivationRequestStatus;
  activatedPlanId?: string;
  organizationId?: string;
  reviewedByUid?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

// Live Tenant Gym Admin Records (synchronized with firebase-blueprint.json)

export type MemberStatus = 'ACTIVE' | 'EXPIRED' | 'FROZEN' | 'CANCELLED';
export type PlanDurationType =
  | 'DAILY'
  | 'WEEKLY'
  | 'MONTHLY'
  | 'QUARTERLY'
  | 'HALF_YEARLY'
  | 'YEARLY'
  | 'CUSTOM'
  | 'SESSION_BASED'
  | 'FAMILY'
  | 'CORPORATE'
  | 'PT';
export type MembershipStatus = 'PENDING_PAYMENT' | 'ACTIVE' | 'FROZEN' | 'EXPIRED' | 'CANCELLED';
export type LeadStage =
  | 'NEW'
  | 'CONTACTED'
  | 'INTERESTED'
  | 'TRIAL_SCHEDULED'
  | 'TRIAL_COMPLETED'
  | 'NEGOTIATION'
  | 'CONVERTED'
  | 'LOST';
export type AttendanceMethod = 'BIOMETRIC' | 'FACE' | 'RFID' | 'QR' | 'MANUAL';
export type AttendanceOutcome = 'ALLOWED' | 'DENIED' | 'REVIEW_REQUIRED' | 'UNKNOWN';
export type PaymentMode = 'CASH' | 'UPI' | 'CARD' | 'RAZORPAY' | 'BANK_TRANSFER';
export type ExpensePaymentMode = 'CASH' | 'UPI' | 'CARD' | 'BANK_TRANSFER';
export type InvoiceStatus = 'PAID' | 'PARTIAL' | 'PENDING' | 'REFUNDED';
export type EquipmentCondition = 'GOOD' | 'NEEDS_SERVICE' | 'OUT_OF_ORDER';

export interface OrganizationSettingRecord {
  id: string;
  organizationId: string;
  businessName: string;
  currency: 'INR';
  timezone: string;
  defaultLocale: LocaleCode;
  gstEnabled: boolean;
  gstPercentage: number;
  updatedAt: string;
}

export interface MemberRecord {
  id: string;
  organizationId: string;
  branchId: string;
  memberCode: string;
  fullName: string;
  phone: string;
  email?: string;
  status: MemberStatus;
  isDeleted: boolean;
  createdByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface MembershipPlanRecord {
  id: string;
  organizationId: string;
  branchId: string;
  name: string;
  durationType: PlanDurationType;
  durationDays: number;
  priceInr: number;
  status: 'ACTIVE' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
}

export interface MembershipRecord {
  id: string;
  organizationId: string;
  branchId: string;
  memberId: string;
  planId: string;
  status: MembershipStatus;
  startDate: string;
  endDate: string;
  totalInr: number;
  paidInr: number;
  dueInr: number;
  createdAt: string;
  updatedAt: string;
}

export interface LeadRecord {
  id: string;
  organizationId: string;
  branchId: string;
  fullName: string;
  phone: string;
  source: string;
  stage: LeadStage;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceEventRecord {
  id: string;
  organizationId: string;
  branchId: string;
  memberId?: string;
  method: AttendanceMethod;
  outcome: AttendanceOutcome;
  isTestData: boolean;
  eventTime: string;
  createdAt: string;
}

export interface GymInvoiceRecord {
  id: string;
  organizationId: string;
  branchId: string;
  memberId: string;
  memberName: string;
  invoiceNumber: string;
  planName?: string;
  amountInr: number;
  paidInr: number;
  dueInr: number;
  status: InvoiceStatus;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrgPaymentRecord {
  id: string;
  organizationId: string;
  branchId: string;
  memberId: string;
  invoiceId: string;
  amountInr: number;
  mode: PaymentMode;
  status: 'PENDING' | 'VERIFIED' | 'FAILED' | 'REFUNDED';
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseRecord {
  id: string;
  organizationId: string;
  branchId: string;
  title: string;
  category: string;
  amountInr: number;
  paymentMode: ExpensePaymentMode;
  vendor?: string;
  expenseDate: string;
  createdByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface StaffRecord {
  id: string;
  organizationId: string;
  branchId: string;
  fullName: string;
  role: string;
  phone: string;
  email?: string;
  salaryInr: number;
  isTrainer: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface GymClassRecord {
  id: string;
  organizationId: string;
  branchId: string;
  title: string;
  instructorName: string;
  scheduleText: string;
  capacity: number;
  status: 'ACTIVE' | 'CANCELLED';
  createdAt: string;
  updatedAt: string;
}

export interface EquipmentRecord {
  id: string;
  organizationId: string;
  branchId: string;
  name: string;
  category: string;
  quantity: number;
  condition: EquipmentCondition;
  purchaseCostInr: number;
  createdAt: string;
  updatedAt: string;
}

export interface AutomationRuleRecord {
  id: string;
  organizationId: string;
  key: string;
  name: string;
  channel: 'WHATSAPP' | 'EMAIL' | 'SMS';
  triggerLabel: string;
  enabled: boolean;
  templateText: string;
  updatedAt: string;
}

export interface GymWorkspaceSnapshot {
  organization?: OrganizationRecord;
  settings?: OrganizationSettingRecord;
  branches: BranchRecord[];
  members: MemberRecord[];
  plans: MembershipPlanRecord[];
  memberships: MembershipRecord[];
  leads: LeadRecord[];
  attendance: AttendanceEventRecord[];
  invoices: GymInvoiceRecord[];
  payments: OrgPaymentRecord[];
  expenses: ExpenseRecord[];
  staff: StaffRecord[];
  classes: GymClassRecord[];
  equipment: EquipmentRecord[];
  automations: AutomationRuleRecord[];
}
