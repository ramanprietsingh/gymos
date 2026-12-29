import * as XLSX from 'xlsx';
import type {
  BranchRecord,
  EquipmentCondition,
  ExpensePaymentMode,
  LeadStage,
  MemberStatus,
  PlanDurationType,
} from '../types/gymos.ts';
import type { BulkImportCollection } from '../services/gymAdminService.ts';

export interface ImportFieldSpec {
  key: string;
  label: string;
  required: boolean;
  synonyms: string[];
  hint?: string;
}

export interface ImportEntitySchema {
  type: BulkImportCollection;
  label: string;
  shortLabel: string;
  description: string;
  fields: ImportFieldSpec[];
  sampleRows: Array<Record<string, string | number>>;
}

export const IMPORT_SCHEMAS: Record<BulkImportCollection, ImportEntitySchema> = {
  members: {
    type: 'members',
    label: 'Members',
    shortLabel: 'Members',
    description: 'Bulk import gym members with phone, code, email, and status.',
    fields: [
      {
        key: 'fullName',
        label: 'Full Name',
        required: true,
        synonyms: ['full name', 'name', 'member name', 'fullname', 'client name', 'customer name'],
      },
      {
        key: 'phone',
        label: 'Phone',
        required: true,
        synonyms: ['phone', 'mobile', 'contact', 'phone number', 'mobile number', 'whatsapp', 'number'],
      },
      {
        key: 'memberCode',
        label: 'Member Code',
        required: false,
        synonyms: ['member code', 'code', 'id', 'member id', 'reg no', 'roll no', 'membership no'],
      },
      {
        key: 'email',
        label: 'Email',
        required: false,
        synonyms: ['email', 'email address', 'e-mail', 'mail'],
      },
      {
        key: 'status',
        label: 'Status',
        required: false,
        synonyms: ['status', 'state', 'active'],
        hint: 'ACTIVE, EXPIRED, FROZEN, or CANCELLED',
      },
      {
        key: 'branchCode',
        label: 'Branch Code',
        required: false,
        synonyms: ['branch', 'branch code', 'location', 'center'],
      },
    ],
    sampleRows: [
      {
        'Full Name': 'Rahul Sharma',
        Phone: '9876543210',
        'Member Code': 'GM-1001',
        Email: 'rahul.sharma@example.com',
        Status: 'ACTIVE',
        'Branch Code': 'MAIN-01',
      },
      {
        'Full Name': 'Priya Verma',
        Phone: '9812345678',
        'Member Code': 'GM-1002',
        Email: '',
        Status: 'ACTIVE',
        'Branch Code': 'MAIN-01',
      },
    ],
  },
  leads: {
    type: 'leads',
    label: 'Leads & Inquiries',
    shortLabel: 'Leads',
    description: 'Import walk-in, Instagram, Google, or referral leads into your pipeline.',
    fields: [
      {
        key: 'fullName',
        label: 'Full Name',
        required: true,
        synonyms: ['full name', 'name', 'lead name', 'prospect', 'fullname', 'customer'],
      },
      {
        key: 'phone',
        label: 'Phone',
        required: true,
        synonyms: ['phone', 'mobile', 'contact', 'whatsapp', 'phone number', 'mobile number'],
      },
      {
        key: 'source',
        label: 'Source',
        required: false,
        synonyms: ['source', 'lead source', 'channel', 'platform', 'referred by'],
      },
      {
        key: 'stage',
        label: 'Stage',
        required: false,
        synonyms: ['stage', 'status', 'pipeline stage'],
      },
      {
        key: 'branchCode',
        label: 'Branch Code',
        required: false,
        synonyms: ['branch', 'branch code', 'location'],
      },
    ],
    sampleRows: [
      {
        'Full Name': 'Amit Kumar',
        Phone: '9988776655',
        Source: 'Instagram',
        Stage: 'NEW',
        'Branch Code': 'MAIN-01',
      },
      {
        'Full Name': 'Neha Singh',
        Phone: '9765432109',
        Source: 'Walk-in',
        Stage: 'CONTACTED',
        'Branch Code': 'MAIN-01',
      },
    ],
  },
  membership_plans: {
    type: 'membership_plans',
    label: 'Membership Plans',
    shortLabel: 'Plans',
    description: 'Import monthly, quarterly, annual, or personal training plan packages.',
    fields: [
      {
        key: 'name',
        label: 'Plan Name',
        required: true,
        synonyms: ['name', 'plan name', 'plan', 'package', 'title'],
      },
      {
        key: 'durationType',
        label: 'Duration Type',
        required: false,
        synonyms: ['duration type', 'type', 'billing cycle', 'cycle', 'frequency'],
      },
      {
        key: 'durationDays',
        label: 'Duration (Days)',
        required: true,
        synonyms: ['duration days', 'days', 'duration', 'validity', 'validity days'],
      },
      {
        key: 'priceInr',
        label: 'Price (INR)',
        required: true,
        synonyms: ['price', 'price inr', 'fee', 'fees', 'amount', 'cost', 'rate'],
      },
      {
        key: 'branchCode',
        label: 'Branch Code',
        required: false,
        synonyms: ['branch', 'branch code', 'location'],
      },
    ],
    sampleRows: [
      {
        'Plan Name': 'Monthly Strength',
        'Duration Type': 'MONTHLY',
        'Duration (Days)': 30,
        'Price (INR)': 1500,
        'Branch Code': 'MAIN-01',
      },
      {
        'Plan Name': 'Quarterly Transformation',
        'Duration Type': 'QUARTERLY',
        'Duration (Days)': 90,
        'Price (INR)': 4000,
        'Branch Code': 'MAIN-01',
      },
    ],
  },
  expenses: {
    type: 'expenses',
    label: 'Expenses',
    shortLabel: 'Expenses',
    description: 'Import rent, electricity, salaries, maintenance, and vendor expenses.',
    fields: [
      {
        key: 'title',
        label: 'Expense Title',
        required: true,
        synonyms: ['title', 'expense', 'description', 'item', 'particulars', 'name'],
      },
      {
        key: 'category',
        label: 'Category',
        required: false,
        synonyms: ['category', 'type', 'head', 'group'],
      },
      {
        key: 'amountInr',
        label: 'Amount (INR)',
        required: true,
        synonyms: ['amount', 'amount inr', 'cost', 'price', 'total', 'rs', 'inr'],
      },
      {
        key: 'paymentMode',
        label: 'Payment Mode',
        required: false,
        synonyms: ['payment mode', 'mode', 'method', 'paid via', 'payment'],
      },
      {
        key: 'vendor',
        label: 'Vendor',
        required: false,
        synonyms: ['vendor', 'supplier', 'party', 'payee', 'paid to'],
      },
      {
        key: 'expenseDate',
        label: 'Date',
        required: false,
        synonyms: ['date', 'expense date', 'bill date', 'paid date'],
      },
      {
        key: 'branchCode',
        label: 'Branch Code',
        required: false,
        synonyms: ['branch', 'branch code', 'location'],
      },
    ],
    sampleRows: [
      {
        'Expense Title': 'Electricity Bill - December',
        Category: 'Utilities',
        'Amount (INR)': 18500,
        'Payment Mode': 'UPI',
        Vendor: 'State Electricity Board',
        Date: '2026-12-05',
        'Branch Code': 'MAIN-01',
      },
      {
        'Expense Title': 'Gym Cleaning Supplies',
        Category: 'Maintenance',
        'Amount (INR)': 2400,
        'Payment Mode': 'CASH',
        Vendor: 'Local Store',
        Date: '2026-12-10',
        'Branch Code': 'MAIN-01',
      },
    ],
  },
  staff: {
    type: 'staff',
    label: 'Staff & Trainers',
    shortLabel: 'Staff',
    description: 'Import trainers, front-desk staff, and managers with salaries.',
    fields: [
      {
        key: 'fullName',
        label: 'Full Name',
        required: true,
        synonyms: ['full name', 'name', 'staff name', 'employee', 'trainer'],
      },
      {
        key: 'role',
        label: 'Role',
        required: true,
        synonyms: ['role', 'designation', 'position', 'job title'],
      },
      {
        key: 'phone',
        label: 'Phone',
        required: true,
        synonyms: ['phone', 'mobile', 'contact', 'number'],
      },
      {
        key: 'email',
        label: 'Email',
        required: false,
        synonyms: ['email', 'email address', 'mail'],
      },
      {
        key: 'salaryInr',
        label: 'Salary (INR)',
        required: false,
        synonyms: ['salary', 'salary inr', 'pay', 'ctc', 'wage', 'stipend'],
      },
      {
        key: 'isTrainer',
        label: 'Is Trainer',
        required: false,
        synonyms: ['is trainer', 'trainer', 'pt'],
      },
      {
        key: 'branchCode',
        label: 'Branch Code',
        required: false,
        synonyms: ['branch', 'branch code', 'location'],
      },
    ],
    sampleRows: [
      {
        'Full Name': 'Vikram Malik',
        Role: 'Head Trainer',
        Phone: '9871122334',
        Email: 'vikram@example.com',
        'Salary (INR)': 32000,
        'Is Trainer': 'YES',
        'Branch Code': 'MAIN-01',
      },
    ],
  },
  equipment: {
    type: 'equipment',
    label: 'Equipment Inventory',
    shortLabel: 'Equipment',
    description: 'Import cardio machines, weights, racks, and condition status.',
    fields: [
      {
        key: 'name',
        label: 'Equipment Name',
        required: true,
        synonyms: ['name', 'equipment', 'equipment name', 'machine', 'item'],
      },
      {
        key: 'category',
        label: 'Category',
        required: false,
        synonyms: ['category', 'type', 'section', 'zone'],
      },
      {
        key: 'quantity',
        label: 'Quantity',
        required: false,
        synonyms: ['quantity', 'qty', 'count', 'units'],
      },
      {
        key: 'condition',
        label: 'Condition',
        required: false,
        synonyms: ['condition', 'status', 'health'],
      },
      {
        key: 'purchaseCostInr',
        label: 'Purchase Cost (INR)',
        required: false,
        synonyms: ['cost', 'price', 'purchase cost', 'amount', 'value'],
      },
      {
        key: 'branchCode',
        label: 'Branch Code',
        required: false,
        synonyms: ['branch', 'branch code', 'location'],
      },
    ],
    sampleRows: [
      {
        'Equipment Name': 'Commercial Treadmill',
        Category: 'Cardio',
        Quantity: 4,
        Condition: 'GOOD',
        'Purchase Cost (INR)': 125000,
        'Branch Code': 'MAIN-01',
      },
    ],
  },
};

function normHeader(h: string): string {
  return h
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function autoMapHeaders(
  headers: string[],
  entityType: BulkImportCollection
): Record<string, string> {
  const schema = IMPORT_SCHEMAS[entityType];
  const mapping: Record<string, string> = {};
  const usedHeaders = new Set<string>();

  for (const field of schema.fields) {
    // Exact normalized match first
    const exact = headers.find((h) => {
      if (usedHeaders.has(h)) return false;
      const n = normHeader(h);
      return n === normHeader(field.label) || field.synonyms.includes(n);
    });
    if (exact) {
      mapping[field.key] = exact;
      usedHeaders.add(exact);
      continue;
    }

    // Contains match fallback
    const partial = headers.find((h) => {
      if (usedHeaders.has(h)) return false;
      const n = normHeader(h);
      return field.synonyms.some((syn) => n.includes(syn) || syn.includes(n));
    });
    if (partial) {
      mapping[field.key] = partial;
      usedHeaders.add(partial);
    }
  }

  return mapping;
}

export function normalizePhone(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  let digits = (typeof raw === 'number' ? Math.round(raw).toString() : String(raw)).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  return digits;
}

export function parseNumberValue(raw: unknown, fallback = 0): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (raw === null || raw === undefined) return fallback;
  const cleaned = String(raw).replace(/[₹,\sA-Za-z]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function parseExcelDate(raw: unknown): Date | null {
  if (!raw) return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) return raw;
  if (typeof raw === 'number' && raw > 20000 && raw < 80000) {
    // Excel serial date epoch (1899-12-30)
    const utcMs = Math.round((raw - 25569) * 86400 * 1000);
    return new Date(utcMs);
  }
  const str = String(raw).trim();
  if (!str) return null;
  // Support DD/MM/YYYY or DD-MM-YYYY
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(str);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]) - 1;
    const year = Number(dmy[3]);
    const d = new Date(year, month, day);
    if (!Number.isNaN(d.getTime())) return d;
  }
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function isValidEmail(val: string): boolean {
  return val.length >= 3 && val.length <= 160 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val);
}

const VALID_MEMBER_STATUS = new Set<MemberStatus>(['ACTIVE', 'EXPIRED', 'FROZEN', 'CANCELLED']);
const VALID_LEAD_STAGE = new Set<LeadStage>([
  'NEW',
  'CONTACTED',
  'INTERESTED',
  'TRIAL_SCHEDULED',
  'TRIAL_COMPLETED',
  'NEGOTIATION',
  'CONVERTED',
  'LOST',
]);
const VALID_DURATION_TYPES = new Set<PlanDurationType>([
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
]);
const VALID_EXPENSE_MODES = new Set<ExpensePaymentMode>(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER']);
const VALID_EQUIPMENT_COND = new Set<EquipmentCondition>([
  'GOOD',
  'NEEDS_SERVICE',
  'OUT_OF_ORDER',
]);

export interface ValidatedImportRow {
  rowIndex: number; // 1-based Excel row (header = row 1, data starts at 2)
  data: Record<string, unknown>;
  displaySummary: string;
}

export interface ErrorImportRow {
  rowIndex: number;
  reason: string;
  preview: string;
}

export function validateAndNormalizeImportRows(params: {
  entityType: BulkImportCollection;
  rows: Array<Record<string, unknown>>;
  mapping: Record<string, string>;
  defaultBranchId: string;
  branches: BranchRecord[];
  existingPhones?: Set<string>;
  existingCodes?: Set<string>;
  skipDuplicates?: boolean;
}): {
  validRows: ValidatedImportRow[];
  errorRows: ErrorImportRow[];
  duplicateCount: number;
} {
  const {
    entityType,
    rows,
    mapping,
    defaultBranchId,
    branches,
    existingPhones = new Set(),
    existingCodes = new Set(),
    skipDuplicates = true,
  } = params;

  const branchByCode = new Map<string, string>();
  for (const b of branches) {
    branchByCode.set(b.code.trim().toLowerCase(), b.id);
    branchByCode.set(b.name.trim().toLowerCase(), b.id);
  }

  const seenPhones = new Set(existingPhones);
  const seenCodes = new Set(existingCodes);
  const validRows: ValidatedImportRow[] = [];
  const errorRows: ErrorImportRow[] = [];
  let duplicateCount = 0;

  const pick = (row: Record<string, unknown>, fieldKey: string): unknown => {
    const col = mapping[fieldKey];
    if (!col) return undefined;
    return row[col];
  };

  const resolveBranch = (raw: unknown): string => {
    const str = String(raw ?? '').trim().toLowerCase();
    if (!str) return defaultBranchId;
    return branchByCode.get(str) ?? defaultBranchId;
  };

  rows.forEach((row, idx) => {
    const rowNumber = idx + 2;
    // Skip completely blank rows
    const hasAnyValue = Object.values(row).some(
      (v) => v !== null && v !== undefined && String(v).trim() !== ''
    );
    if (!hasAnyValue) return;

    const branchId = resolveBranch(pick(row, 'branchCode'));

    if (entityType === 'members') {
      const fullName = String(pick(row, 'fullName') ?? '').trim().slice(0, 120);
      const phone = normalizePhone(pick(row, 'phone'));
      const rawCode = String(pick(row, 'memberCode') ?? '').trim().slice(0, 40);
      const memberCode = rawCode.length >= 2 ? rawCode : `GM-${1000 + idx}`;
      const rawEmail = String(pick(row, 'email') ?? '').trim().slice(0, 160);
      const rawStatus = String(pick(row, 'status') ?? 'ACTIVE').trim().toUpperCase() as MemberStatus;
      const status: MemberStatus = VALID_MEMBER_STATUS.has(rawStatus) ? rawStatus : 'ACTIVE';

      if (fullName.length < 2) {
        errorRows.push({ rowIndex: rowNumber, reason: 'Missing or short full name', preview: phone });
        return;
      }
      if (!/^\d{10}$/.test(phone)) {
        errorRows.push({
          rowIndex: rowNumber,
          reason: 'Invalid phone number (must be exactly 10 digits)',
          preview: fullName,
        });
        return;
      }
      const normPhoneKey = phone.replace(/\D/g, '').slice(-10);
      const normCodeKey = memberCode.toLowerCase();
      if (skipDuplicates && (seenPhones.has(normPhoneKey) || (rawCode && seenCodes.has(normCodeKey)))) {
        duplicateCount++;
        errorRows.push({
          rowIndex: rowNumber,
          reason: 'Duplicate phone or member code (skipped)',
          preview: `${fullName} · ${phone}`,
        });
        return;
      }
      if (normPhoneKey) seenPhones.add(normPhoneKey);
      if (rawCode) seenCodes.add(normCodeKey);

      const docData: Record<string, unknown> = {
        branchId,
        memberCode,
        fullName,
        phone,
        status,
      };
      if (rawEmail && isValidEmail(rawEmail)) {
        docData.email = rawEmail;
      }
      validRows.push({
        rowIndex: rowNumber,
        data: docData,
        displaySummary: `${fullName} · ${phone} · ${memberCode}`,
      });
      return;
    }

    if (entityType === 'leads') {
      const fullName = String(pick(row, 'fullName') ?? '').trim().slice(0, 120);
      const phone = normalizePhone(pick(row, 'phone'));
      const source = String(pick(row, 'source') ?? '').trim().slice(0, 60) || 'Excel Import';
      const rawStage = String(pick(row, 'stage') ?? 'NEW').trim().toUpperCase().replace(/\s+/g, '_') as LeadStage;
      const stage: LeadStage = VALID_LEAD_STAGE.has(rawStage) ? rawStage : 'NEW';

      if (fullName.length < 2) {
        errorRows.push({ rowIndex: rowNumber, reason: 'Missing or short name', preview: phone });
        return;
      }
      if (!/^\d{10}$/.test(phone)) {
        errorRows.push({
          rowIndex: rowNumber,
          reason: 'Invalid phone number (must be exactly 10 digits)',
          preview: fullName,
        });
        return;
      }
      const normPhoneKey = phone.replace(/\D/g, '').slice(-10);
      if (skipDuplicates && seenPhones.has(normPhoneKey)) {
        duplicateCount++;
        errorRows.push({
          rowIndex: rowNumber,
          reason: 'Duplicate lead phone (skipped)',
          preview: `${fullName} · ${phone}`,
        });
        return;
      }
      if (normPhoneKey) seenPhones.add(normPhoneKey);

      validRows.push({
        rowIndex: rowNumber,
        data: { branchId, fullName, phone, source, stage },
        displaySummary: `${fullName} · ${phone} · ${source}`,
      });
      return;
    }

    if (entityType === 'membership_plans') {
      const name = String(pick(row, 'name') ?? '').trim().slice(0, 100);
      const durationDays = Math.round(parseNumberValue(pick(row, 'durationDays'), 0));
      const priceInr = Math.round(Math.max(0, parseNumberValue(pick(row, 'priceInr'), -1)));
      const rawType = String(pick(row, 'durationType') ?? 'MONTHLY')
        .trim()
        .toUpperCase()
        .replace(/[\s-]+/g, '_') as PlanDurationType;
      const durationType: PlanDurationType = VALID_DURATION_TYPES.has(rawType)
        ? rawType
        : durationDays <= 1
        ? 'DAILY'
        : durationDays <= 7
        ? 'WEEKLY'
        : durationDays <= 35
        ? 'MONTHLY'
        : durationDays <= 100
        ? 'QUARTERLY'
        : durationDays <= 200
        ? 'HALF_YEARLY'
        : durationDays >= 350
        ? 'YEARLY'
        : 'CUSTOM';

      if (name.length < 2) {
        errorRows.push({ rowIndex: rowNumber, reason: 'Missing plan name', preview: String(priceInr) });
        return;
      }
      if (durationDays < 1 || durationDays > 3650) {
        errorRows.push({
          rowIndex: rowNumber,
          reason: 'Duration days must be between 1 and 3650',
          preview: name,
        });
        return;
      }
      validRows.push({
        rowIndex: rowNumber,
        data: { branchId, name, durationType, durationDays, priceInr, status: 'ACTIVE' },
        displaySummary: `${name} · ${durationDays} days · ₹${priceInr}`,
      });
      return;
    }

    if (entityType === 'expenses') {
      const title = String(pick(row, 'title') ?? '').trim().slice(0, 120);
      const category = String(pick(row, 'category') ?? '').trim().slice(0, 60) || 'General';
      const amountInr = Math.round(parseNumberValue(pick(row, 'amountInr'), -1));
      const rawMode = String(pick(row, 'paymentMode') ?? 'UPI')
        .trim()
        .toUpperCase()
        .replace(/\s+/g, '_') as ExpensePaymentMode;
      const paymentMode: ExpensePaymentMode = VALID_EXPENSE_MODES.has(rawMode) ? rawMode : 'UPI';
      const vendor = String(pick(row, 'vendor') ?? '').trim().slice(0, 120);
      const expenseDate = parseExcelDate(pick(row, 'expenseDate')) ?? new Date();

      if (title.length < 2) {
        errorRows.push({ rowIndex: rowNumber, reason: 'Missing expense title', preview: String(amountInr) });
        return;
      }
      if (amountInr < 0) {
        errorRows.push({ rowIndex: rowNumber, reason: 'Invalid amount', preview: title });
        return;
      }
      const docData: Record<string, unknown> = {
        branchId,
        title,
        category,
        amountInr,
        paymentMode,
        expenseDate,
      };
      if (vendor) docData.vendor = vendor;

      validRows.push({
        rowIndex: rowNumber,
        data: docData,
        displaySummary: `${title} · ${category} · ₹${amountInr}`,
      });
      return;
    }

    if (entityType === 'staff') {
      const fullName = String(pick(row, 'fullName') ?? '').trim().slice(0, 120);
      const role = String(pick(row, 'role') ?? 'Trainer').trim().slice(0, 80);
      const phone = normalizePhone(pick(row, 'phone'));
      const rawEmail = String(pick(row, 'email') ?? '').trim().slice(0, 160);
      const salaryInr = Math.round(Math.max(0, parseNumberValue(pick(row, 'salaryInr'), 0)));
      const rawTrainer = String(pick(row, 'isTrainer') ?? '')
        .trim()
        .toLowerCase();
      const isTrainer =
        rawTrainer === 'yes' ||
        rawTrainer === 'true' ||
        rawTrainer === '1' ||
        role.toLowerCase().includes('trainer') ||
        role.toLowerCase().includes('coach');

      if (fullName.length < 2) {
        errorRows.push({ rowIndex: rowNumber, reason: 'Missing staff name', preview: role });
        return;
      }
      if (!/^\d{10}$/.test(phone)) {
        errorRows.push({
          rowIndex: rowNumber,
          reason: 'Invalid phone number (must be exactly 10 digits)',
          preview: fullName,
        });
        return;
      }
      const docData: Record<string, unknown> = {
        branchId,
        fullName,
        role: role.length >= 2 ? role : 'Staff',
        phone,
        salaryInr,
        isTrainer,
        status: 'ACTIVE',
      };
      if (rawEmail && isValidEmail(rawEmail)) docData.email = rawEmail;

      validRows.push({
        rowIndex: rowNumber,
        data: docData,
        displaySummary: `${fullName} · ${role} · ₹${salaryInr}`,
      });
      return;
    }

    if (entityType === 'equipment') {
      const name = String(pick(row, 'name') ?? '').trim().slice(0, 120);
      const category = String(pick(row, 'category') ?? '').trim().slice(0, 60) || 'Strength';
      const quantity = Math.max(1, Math.min(10000, Math.round(parseNumberValue(pick(row, 'quantity'), 1))));
      const purchaseCostInr = Math.round(Math.max(0, parseNumberValue(pick(row, 'purchaseCostInr'), 0)));
      const rawCond = String(pick(row, 'condition') ?? 'GOOD')
        .trim()
        .toUpperCase()
        .replace(/\s+/g, '_') as EquipmentCondition;
      const condition: EquipmentCondition = VALID_EQUIPMENT_COND.has(rawCond) ? rawCond : 'GOOD';

      if (name.length < 2) {
        errorRows.push({ rowIndex: rowNumber, reason: 'Missing equipment name', preview: category });
        return;
      }
      validRows.push({
        rowIndex: rowNumber,
        data: { branchId, name, category, quantity, condition, purchaseCostInr },
        displaySummary: `${name} · Qty ${quantity} · ${condition}`,
      });
    }
  });

  return { validRows, errorRows, duplicateCount };
}

export async function parseSpreadsheetFile(file: File): Promise<{
  headers: string[];
  rows: Array<Record<string, unknown>>;
  sheetName: string;
}> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('The uploaded file does not contain any readable sheets.');
  }
  const sheet = workbook.Sheets[sheetName];
  const rawAoA = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  if (rawAoA.length === 0) {
    throw new Error('The uploaded sheet is empty.');
  }

  // First non-empty row is header row
  const headerIdx = rawAoA.findIndex(
    (r) => Array.isArray(r) && r.some((cell) => String(cell ?? '').trim() !== '')
  );
  if (headerIdx === -1) {
    throw new Error('Could not find column headers in this spreadsheet.');
  }

  const headers = (rawAoA[headerIdx] as unknown[])
    .map((h, i) => String(h ?? '').trim() || `Column ${i + 1}`)
    .filter((h) => h.length > 0);

  const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    range: headerIdx,
  });

  return {
    headers: Object.keys(jsonRows[0] ?? {}).length > 0 ? Object.keys(jsonRows[0]) : headers,
    rows: jsonRows,
    sheetName,
  };
}

export function downloadSampleTemplate(entityType: BulkImportCollection): void {
  const schema = IMPORT_SCHEMAS[entityType];
  const ws = XLSX.utils.json_to_sheet(schema.sampleRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, schema.shortLabel);
  XLSX.writeFile(wb, `gymos-${entityType}-template.xlsx`);
}

export function exportRowsToExcel(
  filename: string,
  sheetName: string,
  rows: Array<Record<string, string | number | boolean>>
): void {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}
