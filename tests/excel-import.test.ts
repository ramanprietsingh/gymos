import { describe, expect, it } from 'vitest';
import {
  autoMapHeaders,
  normalizePhone,
  parseExcelDate,
  parseNumberValue,
  validateAndNormalizeImportRows,
} from '../src/utils/excelImport.ts';
import type { BranchRecord } from '../src/types/gymos.ts';

const MOCK_BRANCHES: BranchRecord[] = [
  {
    id: 'br_main',
    organizationId: 'org_1',
    name: 'Main Branch',
    code: 'MAIN-01',
    city: 'Panipat',
    phone: '9876543210',
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'br_south',
    organizationId: 'org_1',
    name: 'Model Town',
    code: 'MT-02',
    city: 'Panipat',
    phone: '9876543211',
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
];

describe('Excel / CSV Bulk Import Utilities', () => {
  it('auto-maps common Indian gym Excel headers for members', () => {
    const headers = ['Client Name', 'Mobile Number', 'Email Address', 'Reg No', 'Branch Code'];
    const map = autoMapHeaders(headers, 'members');
    expect(map.fullName).toBe('Client Name');
    expect(map.phone).toBe('Mobile Number');
    expect(map.email).toBe('Email Address');
    expect(map.memberCode).toBe('Reg No');
    expect(map.branchCode).toBe('Branch Code');
  });

  it('normalizes phone numbers, currency strings, and dates', () => {
    expect(normalizePhone(9876543210)).toBe('9876543210');
    expect(normalizePhone('+91 98765-43210')).toBe('9876543210');
    expect(normalizePhone('98129999888888')).toBe('98129999888888');
    expect(parseNumberValue('₹ 4,500 INR')).toBe(4500);
    const d = parseExcelDate('15/08/2026');
    expect(d?.getFullYear()).toBe(2026);
    expect(d?.getMonth()).toBe(7);
    expect(d?.getDate()).toBe(15);
  });

  it('validates members, skips duplicates and bad rows (including >10 digit phones), and resolves branch codes', () => {
    const rows = [
      { Name: 'Rahul Sharma', Phone: '9876543210', Email: 'rahul@example.com', Branch: 'MT-02' },
      { Name: 'Duplicate Rahul', Phone: '9876543210', Email: '', Branch: 'MAIN-01' },
      { Name: 'Bad Phone', Phone: '123', Email: 'not-an-email', Branch: 'MAIN-01' },
      { Name: 'Too Long Phone', Phone: '98129999888888', Email: '', Branch: 'MAIN-01' },
      { Name: 'Priya Verma', Phone: '9811122233', Email: '', Branch: '' },
    ];
    const mapping = autoMapHeaders(['Name', 'Phone', 'Email', 'Branch'], 'members');
    const result = validateAndNormalizeImportRows({
      entityType: 'members',
      rows,
      mapping,
      defaultBranchId: 'br_main',
      branches: MOCK_BRANCHES,
      skipDuplicates: true,
    });

    expect(result.validRows).toHaveLength(2);
    expect(result.validRows[0].data.branchId).toBe('br_south');
    expect(result.validRows[1].data.branchId).toBe('br_main');
    expect(result.validRows[1].data).not.toHaveProperty('email');
    expect(result.duplicateCount).toBe(1);
    expect(result.errorRows).toHaveLength(3);
  });
});
