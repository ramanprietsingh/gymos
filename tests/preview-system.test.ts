import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  computeDashboardSummary,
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
  filterByBranch,
} from '../src/data/previewDemoData.ts';

describe('GymOS Safe Preview System — Apex Iron Athletics Dataset & Reconciliation', () => {
  it('contains exact required dataset counts across all 14 Gym Admin preview modules', () => {
    expect(DEMO_BRANCHES).toHaveLength(2);
    expect(DEMO_MEMBERSHIP_PLANS).toHaveLength(12);
    expect(DEMO_MEMBERS).toHaveLength(50);
    expect(DEMO_LEADS).toHaveLength(20);
    expect(DEMO_ATTENDANCE_RECORDS).toHaveLength(30);
    expect(DEMO_BIOMETRIC_DEVICES).toHaveLength(3);
    expect(DEMO_INVOICES).toHaveLength(20);
    expect(DEMO_EXPENSES).toHaveLength(15);
    expect(DEMO_STAFF).toHaveLength(8);
    expect(DEMO_STAFF.filter((s) => s.isTrainer)).toHaveLength(6);
    expect(DEMO_CLASSES).toHaveLength(8);
    expect(DEMO_PT_SESSIONS).toHaveLength(4);
    expect(DEMO_EQUIPMENT).toHaveLength(15);
    expect(DEMO_AUTOMATIONS).toHaveLength(7);
  });

  it('covers all membership plan categories and all lead pipeline stages', () => {
    const planCategories = new Set(DEMO_MEMBERSHIP_PLANS.map((p) => p.category));
    expect(planCategories).toEqual(
      new Set([
        'Daily',
        'Weekly',
        'Monthly',
        'Quarterly',
        'Half-Yearly',
        'Annual',
        'Custom',
        'Session-Based',
        'Family',
        'Corporate',
        'Personal Training',
      ])
    );

    const leadStages = new Set(DEMO_LEADS.map((l) => l.status));
    expect(leadStages).toEqual(
      new Set([
        'New',
        'Contacted',
        'Interested',
        'Trial Scheduled',
        'Trial Completed',
        'Negotiation',
        'Converted',
        'Lost',
      ])
    );
  });

  it('marks all attendance and biometric simulator records as TEST DATA and preserves Denied/Review events', () => {
    expect(DEMO_ATTENDANCE_RECORDS.every((r) => r.dataLabel === 'TEST DATA')).toBe(true);
    expect(DEMO_BIOMETRIC_DEVICES.every((d) => d.mode === 'SIMULATOR (TEST DATA)')).toBe(true);

    const statuses = new Set(DEMO_ATTENDANCE_RECORDS.map((r) => r.status));
    expect(statuses.has('Allowed')).toBe(true);
    expect(statuses.has('Denied')).toBe(true);
    expect(statuses.has('Review Required')).toBe(true);
  });

  it('reconciles dashboard financials accurately without counting pending or refunded invoices as collected cash', () => {
    const all = computeDashboardSummary('ALL');
    const ind = computeDashboardSummary('branch_indiranagar');
    const kor = computeDashboardSummary('branch_koramangala');

    expect(ind.totalMembers + kor.totalMembers).toBe(all.totalMembers);
    expect(ind.activeMembers + kor.activeMembers).toBe(all.activeMembers);
    expect(ind.todayAttendance + kor.todayAttendance).toBe(all.todayAttendance);
    expect(ind.monthlyCollectionsInr + kor.monthlyCollectionsInr).toBe(all.monthlyCollectionsInr);
    expect(ind.monthlyExpensesInr + kor.monthlyExpensesInr).toBe(all.monthlyExpensesInr);
    expect(ind.estimatedProfitInr + kor.estimatedProfitInr).toBe(all.estimatedProfitInr);

    const expectedCollections = DEMO_INVOICES.reduce((sum, inv) => sum + inv.amountPaidInr, 0);
    const expectedExpenses = DEMO_EXPENSES.reduce((sum, exp) => sum + exp.amountInr, 0);
    const pendingInvoice = DEMO_INVOICES.find((inv) => inv.status === 'Pending');
    const refundedInvoice = DEMO_INVOICES.find((inv) => inv.status === 'Refunded');

    expect(pendingInvoice).toBeDefined();
    expect(pendingInvoice?.amountPaidInr).toBe(0);
    expect(refundedInvoice).toBeDefined();
    expect(refundedInvoice?.amountPaidInr).toBe(0);

    expect(all.monthlyCollectionsInr).toBe(expectedCollections);
    expect(all.monthlyExpensesInr).toBe(expectedExpenses);
    expect(all.estimatedProfitInr).toBe(expectedCollections - expectedExpenses);
    expect(all.monthlyCollectionsInr).toBeLessThan(all.totalBilledInr);

    expect(filterByBranch(DEMO_MEMBERS, 'ALL')).toHaveLength(50);
  });

  it('ships all Safe Preview UI modules, Akaal Innovations branding, and keeps live Super Admin protected', () => {
    const rootDir = process.cwd();
    const requiredFiles = [
      'src/components/portals/preview/PreviewDashboard.tsx',
      'src/components/portals/preview/PreviewMembers.tsx',
      'src/components/portals/preview/PreviewMemberships.tsx',
      'src/components/portals/preview/PreviewLeads.tsx',
      'src/components/portals/preview/PreviewAttendance.tsx',
      'src/components/portals/preview/PreviewBillingExpenses.tsx',
      'src/components/portals/preview/PreviewOperations.tsx',
      'src/components/portals/preview/PreviewReportsBranchesAutoSettings.tsx',
      'src/components/LegalModal.tsx',
      'public/assets/aistudio/logo_635a9338.png',
    ];

    for (const rel of requiredFiles) {
      expect(fs.existsSync(path.join(rootDir, rel))).toBe(true);
    }

    const appSource = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
    expect(appSource).toContain('isPreviewMode={true}');
    expect(appSource).toContain("route.path === '/superadmin'");
    expect(appSource).toContain('AccessDeniedView');
  });
});
