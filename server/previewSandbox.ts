import type { PreviewSandboxPayload } from '../src/types/gymos.ts';

/**
 * Strictly isolated synthetic demo data used ONLY when Super Admin clicks
 * "Switch to Gym Admin View" (Safe Preview Mode).
 * Never queries or exposes any real customer tenant records.
 */
export function getIsolatedPreviewSandboxData(): PreviewSandboxPayload {
  return {
    isPreviewData: true,
    label: 'PREVIEW MODE — ISOLATED SANDBOX DATA',
    organization: {
      id: 'preview_sandbox_org',
      name: 'Apex Iron Athletics (Preview Sandbox)',
      city: 'Bengaluru',
      state: 'Karnataka',
      status: 'ACTIVE',
      planName: 'Growth Multi-Branch (Sandbox)',
    },
    branches: [
      {
        id: 'preview_branch_indiranagar',
        name: 'Indiranagar Flagship (Sandbox)',
        code: 'BLR-IND',
        city: 'Bengaluru',
        activeMembers: 412,
        todayCollectionsInr: 48500,
      },
      {
        id: 'preview_branch_koramangala',
        name: 'Koramangala Studio (Sandbox)',
        code: 'BLR-KOR',
        city: 'Bengaluru',
        activeMembers: 278,
        todayCollectionsInr: 31200,
      },
    ],
    kpis: {
      activeMembers: 690,
      newMembersThisMonth: 48,
      expiringSoon: 27,
      todayAttendance: 318,
      todayCollectionsInr: 79700,
      outstandingDuesInr: 64500,
      monthlyRevenueInr: 1145000,
      monthlyExpensesInr: 582000,
      estimatedProfitInr: 563000,
      openLeads: 39,
    },
    sampleMembers: [
      {
        id: 'preview_m_01',
        memberCode: 'GYM-1042',
        fullName: 'Aarav Mehta (Sample)',
        branchName: 'Indiranagar Flagship (Sandbox)',
        planName: 'Annual Transformation',
        status: 'ACTIVE',
        dueInr: 0,
      },
      {
        id: 'preview_m_02',
        memberCode: 'GYM-1043',
        fullName: 'Priya Nair (Sample)',
        branchName: 'Koramangala Studio (Sandbox)',
        planName: 'Quarterly Strength',
        status: 'ACTIVE',
        dueInr: 4500,
      },
      {
        id: 'preview_m_03',
        memberCode: 'GYM-1044',
        fullName: 'Rohan Deshmukh (Sample)',
        branchName: 'Indiranagar Flagship (Sandbox)',
        planName: 'Monthly All-Access',
        status: 'EXPIRED',
        dueInr: 3200,
      },
      {
        id: 'preview_m_04',
        memberCode: 'GYM-1045',
        fullName: 'Kavya Sharma (Sample)',
        branchName: 'Koramangala Studio (Sandbox)',
        planName: 'Personal Training 24',
        status: 'FROZEN',
        dueInr: 0,
      },
    ],
  };
}
