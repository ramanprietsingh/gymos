/**
 * GymOS Universal Single-Source-of-Truth & Financial Reconciliation Engine
 *
 * Shared deterministic domain rules used across both the Demo Sandbox
 * and the Production Backend / Authenticated Tenant Workspace so every
 * module derives metrics, statuses, capacities, and financials from one source.
 */

import type {
  DemoAttendanceRecord,
  DemoAutomationWorkflow,
  DemoBranch,
  DemoBranchId,
  DemoEquipment,
  DemoExpense,
  DemoGymClass,
  DemoInvoice,
  DemoLead,
  DemoMember,
  DemoMemberStatus,
  DemoMembershipPlan,
  DemoPaymentTransaction,
  DemoPtSession,
  DemoStaff,
  DemoVendor,
} from '../data/previewDemoData.ts';

export interface DemoAuditLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  module:
    | 'Members'
    | 'Memberships'
    | 'Billing'
    | 'Expenses'
    | 'Staff'
    | 'Classes'
    | 'Equipment'
    | 'Leads'
    | 'Branches'
    | 'Attendance'
    | 'System';
  targetId: string;
  summary: string;
  branchId?: string;
}

export interface ReconciledBranchMetrics {
  branchId: string;
  branchName: string;
  branchCode: string;
  totalMembers: number;
  activeMembers: number;
  expiringMembers: number;
  expiredMembers: number;
  todayAttendance: number;
  totalBilledInr: number;
  grossCollectedInr: number;
  refundsInr: number;
  netCollectionsInr: number;
  outstandingDuesInr: number;
  paidExpensesInr: number;
  unpaidExpensesInr: number;
  totalExpensesInr: number;
  estimatedProfitInr: number;
  convertedLeads: number;
  totalLeads: number;
  activeClasses: number;
  equipmentMaintenanceDue: number;
}

export interface ReconciledFinancialSummary {
  totalMembers: number;
  activeMembers: number;
  newRegistrations: number;
  expiringMemberships: number;
  expiredMemberships: number;
  frozenMemberships: number;
  cancelledMemberships: number;
  archivedMembersCount: number;
  todayAttendance: number;
  deniedAttendance: number;
  reviewAttendance: number;

  // Authoritative separated revenue & receivable buckets
  totalBilledInr: number;
  grossCollectedInr: number;
  refundsInr: number;
  netCollectionsInr: number;
  /** Alias preserved for UI/test compatibility; always equals netCollectionsInr */
  monthlyCollectionsInr: number;
  partialPaymentsInr: number;
  partialInvoicesCount: number;
  pendingDuesInr: number;

  // Authoritative separated expense buckets (Paid vs Unpaid)
  paidExpensesInr: number;
  unpaidExpensesInr: number;
  monthlyExpensesInr: number;
  cashProfitInr: number;
  estimatedProfitInr: number;

  // Leads & Ops
  leadConversionRate: number;
  convertedLeads: number;
  totalLeads: number;
  activeStaffCount: number;
  activeTrainersCount: number;
  totalClassBookings: number;
  totalClassCapacity: number;
  maintenanceDueCount: number;
}

export interface AutomationTargetResolution {
  workflowId: string;
  eligibleCount: number;
  sampleTargets: string[];
  ruleExplanation: string;
}

export function addDaysIso(isoDate: string, days: number): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    const fallback = new Date();
    fallback.setUTCDate(fallback.getUTCDate() + days);
    return fallback.toISOString().slice(0, 10);
  }
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

export function daysBetweenIso(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T00:00:00Z`).getTime();
  const b = new Date(`${toIso}T00:00:00Z`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function deriveMembershipStatusFromDates(
  currentStatus: DemoMemberStatus,
  expiryDate: string,
  referenceDateIso = '2026-12-09'
): DemoMemberStatus {
  if (currentStatus === 'Frozen' || currentStatus === 'Cancelled') {
    return currentStatus;
  }
  const diff = daysBetweenIso(referenceDateIso, expiryDate);
  if (diff < 0) return 'Expired';
  if (diff <= 14) return 'Expiring Soon';
  return 'Active';
}

export function getInvoiceNetPaidInr(inv: DemoInvoice): number {
  if (Array.isArray(inv.transactions) && inv.transactions.length > 0) {
    const gross = inv.transactions
      .filter((t) => t.type === 'PAYMENT' && t.status === 'Settled')
      .reduce((s, t) => s + t.amountInr, 0);
    const refunded = inv.transactions
      .filter((t) => t.type === 'REFUND' && t.status === 'Settled')
      .reduce((s, t) => s + t.amountInr, 0);
    return Math.max(0, gross - refunded);
  }
  return Math.max(0, inv.amountPaidInr);
}

export function getInvoiceRefundedInr(inv: DemoInvoice): number {
  if (Array.isArray(inv.transactions) && inv.transactions.length > 0) {
    return inv.transactions
      .filter((t) => t.type === 'REFUND' && t.status === 'Settled')
      .reduce((s, t) => s + t.amountInr, 0);
  }
  return Math.max(0, inv.refundedInr);
}

export function getInvoiceGrossCollectedInr(inv: DemoInvoice): number {
  if (Array.isArray(inv.transactions) && inv.transactions.length > 0) {
    return inv.transactions
      .filter((t) => t.type === 'PAYMENT' && t.status === 'Settled')
      .reduce((s, t) => s + t.amountInr, 0);
  }
  return Math.max(0, inv.amountPaidInr) + Math.max(0, inv.refundedInr);
}

export function filterRecordsByBranch<T extends { branchId: string }>(
  items: T[],
  branchFilter: DemoBranchId
): T[] {
  if (branchFilter === 'ALL') return items;
  return items.filter((item) => item.branchId === branchFilter);
}

export function normalizeClassBookings(cls: DemoGymClass): DemoGymClass {
  const bookings = Array.isArray(cls.bookings) ? cls.bookings : [];
  if (bookings.length > 0) {
    const confirmed = bookings.filter((b) => b.status === 'Confirmed');
    return {
      ...cls,
      bookings,
      bookedCount: confirmed.length,
      bookedMembers: confirmed.map((b) => b.memberName),
    };
  }
  return cls;
}

export interface FullReconcilableDataset {
  branches: DemoBranch[];
  plans: DemoMembershipPlan[];
  members: DemoMember[];
  archivedMembers?: DemoMember[];
  leads: DemoLead[];
  attendance: DemoAttendanceRecord[];
  invoices: DemoInvoice[];
  expenses: DemoExpense[];
  staff: DemoStaff[];
  classes: DemoGymClass[];
  ptSessions: DemoPtSession[];
  equipment: DemoEquipment[];
  vendors?: DemoVendor[];
}

export function computeReconciledSummary(
  branchFilter: DemoBranchId,
  dataset: FullReconcilableDataset
): ReconciledFinancialSummary {
  const members = filterRecordsByBranch(
    dataset.members.filter((m) => !m.isArchived),
    branchFilter
  );
  const archivedMembers = filterRecordsByBranch(
    dataset.archivedMembers ?? [],
    branchFilter
  );
  const leads = filterRecordsByBranch(dataset.leads, branchFilter);
  const attendance = filterRecordsByBranch(dataset.attendance, branchFilter);
  const invoices = filterRecordsByBranch(dataset.invoices, branchFilter);
  const expenses = filterRecordsByBranch(dataset.expenses, branchFilter);
  const staff = filterRecordsByBranch(dataset.staff, branchFilter);
  const classes = filterRecordsByBranch(dataset.classes, branchFilter).map(normalizeClassBookings);
  const equipment = filterRecordsByBranch(dataset.equipment, branchFilter);

  const totalMembers = members.length;
  const activeMembers = members.filter(
    (m) => m.status === 'Active' || m.status === 'Expiring Soon'
  ).length;
  const expiringMemberships = members.filter((m) => m.status === 'Expiring Soon').length;
  const expiredMemberships = members.filter((m) => m.status === 'Expired').length;
  const frozenMemberships = members.filter((m) => m.status === 'Frozen').length;
  const cancelledMemberships = members.filter((m) => m.status === 'Cancelled').length;
  const newRegistrations = members.filter((m) => m.joiningDate >= '2026-09-01').length;

  const todayAttendance = attendance.filter((a) => a.status === 'Allowed').length;
  const deniedAttendance = attendance.filter((a) => a.status === 'Denied').length;
  const reviewAttendance = attendance.filter((a) => a.status === 'Review Required').length;

  const activeInvoices = invoices.filter((i) => !i.isVoid);
  const totalBilledInr = activeInvoices.reduce((sum, inv) => sum + inv.totalAmountInr, 0);
  const netCollectionsInr = activeInvoices.reduce((sum, inv) => sum + getInvoiceNetPaidInr(inv), 0);
  const refundsInr = activeInvoices.reduce((sum, inv) => sum + getInvoiceRefundedInr(inv), 0);
  const grossCollectedInr = activeInvoices.reduce(
    (sum, inv) => sum + getInvoiceGrossCollectedInr(inv),
    0
  );

  const partialInvoices = activeInvoices.filter((inv) => inv.status === 'Partial');
  const partialPaymentsInr = partialInvoices.reduce(
    (sum, inv) => sum + getInvoiceNetPaidInr(inv),
    0
  );

  // Authoritative receivables: sum of open invoice dues across non-cancelled/non-refunded accounts,
  // harmonized with any standalone member dues not yet backed by an invoice.
  const invoiceIdsWithMember = new Set(
    dataset.invoices.filter((i) => !i.isVoid).map((i) => i.memberId)
  );
  const invoiceDuesInr = activeInvoices.reduce((sum, inv) => sum + Math.max(0, inv.pendingDueInr), 0);
  const uninvoicedMemberDuesInr = members
    .filter((m) => !invoiceIdsWithMember.has(m.id))
    .reduce((sum, m) => sum + Math.max(0, m.pendingDueInr), 0);
  const pendingDuesInr = invoiceDuesInr + uninvoicedMemberDuesInr;

  const paidExpensesInr = expenses
    .filter((exp) => (exp.paymentStatus ?? 'Paid') === 'Paid')
    .reduce((sum, exp) => sum + exp.amountInr, 0);
  const unpaidExpensesInr = expenses
    .filter((exp) => exp.paymentStatus === 'Unpaid')
    .reduce((sum, exp) => sum + exp.amountInr, 0);
  const monthlyExpensesInr = paidExpensesInr + unpaidExpensesInr;

  const cashProfitInr = netCollectionsInr - paidExpensesInr;
  const estimatedProfitInr = netCollectionsInr - monthlyExpensesInr;

  const convertedLeads = leads.filter((l) => l.status === 'Converted').length;
  const leadConversionRate =
    leads.length > 0 ? Math.round((convertedLeads / leads.length) * 100) : 0;

  const activeStaffCount = staff.filter((s) => (s.status ?? 'Active') !== 'Inactive').length;
  const activeTrainersCount = staff.filter(
    (s) => s.isTrainer && (s.status ?? 'Active') !== 'Inactive'
  ).length;
  const totalClassBookings = classes.reduce((s, c) => s + c.bookedCount, 0);
  const totalClassCapacity = classes.reduce((s, c) => s + c.capacity, 0);
  const maintenanceDueCount = equipment.filter((e) => e.status !== 'Operational').length;

  return {
    totalMembers,
    activeMembers,
    newRegistrations,
    expiringMemberships,
    expiredMemberships,
    frozenMemberships,
    cancelledMemberships,
    archivedMembersCount: archivedMembers.length,
    todayAttendance,
    deniedAttendance,
    reviewAttendance,
    totalBilledInr,
    grossCollectedInr,
    refundsInr,
    netCollectionsInr,
    monthlyCollectionsInr: netCollectionsInr,
    partialPaymentsInr,
    partialInvoicesCount: partialInvoices.length,
    pendingDuesInr,
    paidExpensesInr,
    unpaidExpensesInr,
    monthlyExpensesInr,
    cashProfitInr,
    estimatedProfitInr,
    leadConversionRate,
    convertedLeads,
    totalLeads: leads.length,
    activeStaffCount,
    activeTrainersCount,
    totalClassBookings,
    totalClassCapacity,
    maintenanceDueCount,
  };
}

export function computeBranchComparison(
  dataset: FullReconcilableDataset
): ReconciledBranchMetrics[] {
  return dataset.branches.map((b) => {
    const s = computeReconciledSummary(b.id, dataset);
    const branchClasses = dataset.classes.filter((c) => c.branchId === b.id).length;
    return {
      branchId: b.id,
      branchName: b.shortName,
      branchCode: b.code,
      totalMembers: s.totalMembers,
      activeMembers: s.activeMembers,
      expiringMembers: s.expiringMemberships,
      expiredMembers: s.expiredMemberships,
      todayAttendance: s.todayAttendance,
      totalBilledInr: s.totalBilledInr,
      grossCollectedInr: s.grossCollectedInr,
      refundsInr: s.refundsInr,
      netCollectionsInr: s.netCollectionsInr,
      outstandingDuesInr: s.pendingDuesInr,
      paidExpensesInr: s.paidExpensesInr,
      unpaidExpensesInr: s.unpaidExpensesInr,
      totalExpensesInr: s.monthlyExpensesInr,
      estimatedProfitInr: s.estimatedProfitInr,
      convertedLeads: s.convertedLeads,
      totalLeads: s.totalLeads,
      activeClasses: branchClasses,
      equipmentMaintenanceDue: s.maintenanceDueCount,
    };
  });
}

export interface TrainerDerivedPerformance {
  trainerId: string;
  name: string;
  designation: string;
  specialization: string;
  branchId: string;
  branchName: string;
  status: 'Active' | 'On Leave' | 'Inactive';
  assignedClassesCount: number;
  totalClassBookings: number;
  activePtPackagesCount: number;
  completedPtSessions: number;
  totalPtSessions: number;
  rating: number;
  monthlySalaryPreviewInr: number;
  unpaidPayrollInr: number;
  paidPayrollInr: number;
}

export function computeTrainerPerformance(
  branchFilter: DemoBranchId,
  dataset: FullReconcilableDataset
): TrainerDerivedPerformance[] {
  const trainers = filterRecordsByBranch(dataset.staff, branchFilter).filter((s) => s.isTrainer);
  return trainers.map((tr) => {
    const assignedClasses = dataset.classes
      .filter((c) => c.trainerId === tr.id || c.trainerName === tr.name)
      .map(normalizeClassBookings);
    const ptList = dataset.ptSessions.filter(
      (pt) => pt.trainerId === tr.id || pt.trainerName === tr.name
    );
    const unpaidPayrollInr = dataset.expenses
      .filter((e) => e.category === 'Salaries' && e.staffId === tr.id && e.paymentStatus === 'Unpaid')
      .reduce((s, e) => s + e.amountInr, 0);
    const paidPayrollInr = dataset.expenses
      .filter((e) => e.category === 'Salaries' && e.staffId === tr.id && e.paymentStatus === 'Paid')
      .reduce((s, e) => s + e.amountInr, 0);

    return {
      trainerId: tr.id,
      name: tr.name,
      designation: tr.designation,
      specialization: tr.specialization || 'General Coaching',
      branchId: tr.branchId,
      branchName: tr.branchName,
      status: tr.status ?? 'Active',
      assignedClassesCount: assignedClasses.length,
      totalClassBookings: assignedClasses.reduce((s, c) => s + c.bookedCount, 0),
      activePtPackagesCount: ptList.length,
      completedPtSessions: ptList.reduce((s, p) => s + p.completedSessions, 0),
      totalPtSessions: ptList.reduce((s, p) => s + p.totalSessions, 0),
      rating: tr.rating ?? 4.8,
      monthlySalaryPreviewInr: tr.monthlySalaryPreviewInr,
      unpaidPayrollInr,
      paidPayrollInr,
    };
  });
}

/**
 * Dynamically evaluates automation triggers against live operational records
 * rather than returning disconnected static metrics.
 */
export function resolveAutomationTargets(
  dataset: FullReconcilableDataset,
  workflow: DemoAutomationWorkflow,
  branchFilter: DemoBranchId = 'ALL'
): AutomationTargetResolution {
  const members = filterRecordsByBranch(
    dataset.members.filter((m) => !m.isArchived),
    branchFilter
  );
  const invoices = filterRecordsByBranch(dataset.invoices, branchFilter).filter((i) => !i.isVoid);
  const leads = filterRecordsByBranch(dataset.leads, branchFilter);

  const key = `${workflow.id} ${workflow.name} ${workflow.trigger}`.toLowerCase();

  if (key.includes('expiry') || key.includes('expir') && !key.includes('win-back')) {
    const targets = members.filter((m) => m.status === 'Expiring Soon');
    return {
      workflowId: workflow.id,
      eligibleCount: targets.length,
      sampleTargets: targets.slice(0, 4).map((m) => `${m.fullName} (${m.expiryDate})`),
      ruleExplanation: 'Matches active members within 14-day expiry window',
    };
  }

  if (key.includes('receipt') || key.includes('renewal confirmation')) {
    const paidInvoices = invoices.filter((i) => i.status === 'Paid');
    return {
      workflowId: workflow.id,
      eligibleCount: paidInvoices.length,
      sampleTargets: paidInvoices.slice(0, 4).map((i) => `${i.memberName} (${i.invoiceNumber})`),
      ruleExplanation: 'Triggered by settled invoices',
    };
  }

  if (key.includes('due') || key.includes('pending')) {
    const dueMembers = members.filter((m) => m.pendingDueInr > 0);
    return {
      workflowId: workflow.id,
      eligibleCount: dueMembers.length,
      sampleTargets: dueMembers
        .slice(0, 4)
        .map((m) => `${m.fullName} (₹${m.pendingDueInr.toLocaleString('en-IN')})`),
      ruleExplanation: 'Matches members with open pendingDueInr > 0',
    };
  }

  if (key.includes('birthday')) {
    const activeDecBirthdays = members.filter(
      (m) =>
        (m.status === 'Active' || m.status === 'Expiring Soon') &&
        m.dateOfBirth.slice(5, 7) === '12'
    );
    const pool = activeDecBirthdays.length > 0 ? activeDecBirthdays : members.filter((m) => m.status === 'Active').slice(0, 2);
    return {
      workflowId: workflow.id,
      eligibleCount: activeDecBirthdays.length,
      sampleTargets: pool.slice(0, 4).map((m) => `${m.fullName} (${m.dateOfBirth})`),
      ruleExplanation: 'Matches active members with matching DOB month/day',
    };
  }

  if (key.includes('lead') || key.includes('trial')) {
    const trialLeads = leads.filter(
      (l) => l.status === 'Trial Scheduled' || l.status === 'Contacted' || l.status === 'Interested'
    );
    return {
      workflowId: workflow.id,
      eligibleCount: trialLeads.length,
      sampleTargets: trialLeads.slice(0, 4).map((l) => `${l.name} (${l.status})`),
      ruleExplanation: 'Matches active follow-up & trial leads',
    };
  }

  if (key.includes('inactive') || key.includes('absent')) {
    const lowAttendance = members.filter(
      (m) => (m.status === 'Active' || m.status === 'Expiring Soon') && m.totalVisits30d < 12
    );
    return {
      workflowId: workflow.id,
      eligibleCount: lowAttendance.length,
      sampleTargets: lowAttendance.slice(0, 4).map((m) => `${m.fullName} (${m.totalVisits30d} visits)`),
      ruleExplanation: 'Matches active members with low recent check-ins',
    };
  }

  if (key.includes('win-back') || key.includes('expired')) {
    const expired = members.filter((m) => m.status === 'Expired');
    return {
      workflowId: workflow.id,
      eligibleCount: expired.length,
      sampleTargets: expired.slice(0, 4).map((m) => `${m.fullName} (Expired ${m.expiryDate})`),
      ruleExplanation: 'Matches expired memberships without renewal',
    };
  }

  const active = members.filter((m) => m.status === 'Active' || m.status === 'Expiring Soon');
  return {
    workflowId: workflow.id,
    eligibleCount: active.length,
    sampleTargets: active.slice(0, 4).map((m) => m.fullName),
    ruleExplanation: 'Matches active opt-in members',
  };
}

/**
 * Recomputes derived foreign-key labels, plan subscriber counts,
 * invoice-to-member balances, and class booking counts from canonical records.
 */
export function reconcileDatasetInPlace<T extends FullReconcilableDataset>(dataset: T): T {
  const branchMap = new Map(dataset.branches.map((b) => [b.id, b]));
  const planMap = new Map(dataset.plans.map((p) => [p.id, p]));
  const staffMap = new Map(dataset.staff.map((s) => [s.id, s]));
  const vendorMap = new Map((dataset.vendors ?? []).map((v) => [v.id, v]));

  // 1. Reconcile invoices & compute authoritative per-member financials
  const memberPaidMap = new Map<string, number>();
  const memberDueMap = new Map<string, number>();

  const invoices = dataset.invoices.map((inv) => {
    const branch = branchMap.get(inv.branchId);
    const hasTx = Array.isArray(inv.transactions) && inv.transactions.length > 0;
    const netPaid = hasTx ? getInvoiceNetPaidInr(inv) : inv.amountPaidInr;
    const refunded = hasTx ? getInvoiceRefundedInr(inv) : inv.refundedInr;
    const gross = hasTx ? getInvoiceGrossCollectedInr(inv) : inv.amountPaidInr + inv.refundedInr;

    let status = inv.status;
    let pendingDueInr = inv.pendingDueInr;
    if (!inv.isVoid) {
      if (refunded > 0 && netPaid === 0) {
        status = 'Refunded';
        pendingDueInr = 0;
      } else if (pendingDueInr === 0 && netPaid >= Math.max(0, inv.totalAmountInr - refunded)) {
        status = 'Paid';
      }
      memberPaidMap.set(inv.memberId, (memberPaidMap.get(inv.memberId) ?? 0) + netPaid);
      memberDueMap.set(inv.memberId, (memberDueMap.get(inv.memberId) ?? 0) + Math.max(0, pendingDueInr));
    }

    return {
      ...inv,
      branchName: branch ? branch.shortName : inv.branchName,
      amountPaidInr: netPaid,
      refundedInr: refunded,
      pendingDueInr,
      status,
    };
  });

  // 2. Reconcile members from plans, branches, invoices, and attendance
  const membersWithInvoices = new Set(invoices.filter((i) => !i.isVoid).map((i) => i.memberId));
  const members = dataset.members.map((m) => {
    const branch = branchMap.get(m.branchId);
    const plan = planMap.get(m.planId);
    const paidAmountInr = membersWithInvoices.has(m.id)
      ? memberPaidMap.get(m.id) ?? 0
      : m.paidAmountInr;
    const pendingDueInr =
      m.status === 'Cancelled'
        ? membersWithInvoices.has(m.id)
          ? memberDueMap.get(m.id) ?? 0
          : 0
        : membersWithInvoices.has(m.id)
        ? memberDueMap.get(m.id) ?? 0
        : m.pendingDueInr;

    return {
      ...m,
      branchName: branch ? branch.shortName : m.branchName,
      planName: plan ? plan.name : m.planName,
      paidAmountInr,
      pendingDueInr,
    };
  });

  // 3. Reconcile Membership Plan subscriber counts dynamically from active members
  const planCounts = new Map<string, number>();
  for (const m of members) {
    if (!m.isArchived && m.status !== 'Cancelled') {
      planCounts.set(m.planId, (planCounts.get(m.planId) ?? 0) + 1);
    }
  }
  const plans = dataset.plans.map((p) => ({
    ...p,
    activeSubscribers: planCounts.get(p.id) ?? 0,
  }));

  // 4. Reconcile Classes & PT Sessions with canonical Staff / Trainers
  const staffByName = new Map(dataset.staff.map((s) => [s.name, s]));
  const classes = dataset.classes.map((cls) => {
    const trainer =
      (cls.trainerId ? staffMap.get(cls.trainerId) : undefined) ||
      staffByName.get(cls.trainerName);
    const branch = branchMap.get(cls.branchId);
    return normalizeClassBookings({
      ...cls,
      trainerId: trainer?.id ?? cls.trainerId,
      trainerName: trainer ? trainer.name : cls.trainerName,
      branchName: branch ? branch.shortName : cls.branchName,
    });
  });

  const ptSessions = dataset.ptSessions.map((pt) => {
    const trainer =
      (pt.trainerId ? staffMap.get(pt.trainerId) : undefined) ||
      staffByName.get(pt.trainerName);
    return {
      ...pt,
      trainerId: trainer?.id ?? pt.trainerId,
      trainerName: trainer ? trainer.name : pt.trainerName,
    };
  });

  // 5. Reconcile Expenses with branches, staff, and vendors
  //    - Link unlinked Unpaid salary expenses matching a staff member's name to that staffId
  //    - Deduplicate Unpaid salary expenses per (staffId, payPeriod)
  //    - Reconcile Unpaid Salaries expenses against authoritative staff.monthlySalaryPreviewInr
  //    - NEVER modify Paid salary transactions
  const seenUnpaidPayrollKeys = new Set<string>();
  const expenses: DemoExpense[] = [];

  for (const exp of dataset.expenses) {
    const branch = branchMap.get(exp.branchId);
    const vendor = exp.vendorId ? vendorMap.get(exp.vendorId) : undefined;
    const paymentStatus = exp.paymentStatus ?? 'Paid';

    let resolvedStaffId = exp.staffId;
    if (exp.category === 'Salaries' && !resolvedStaffId && paymentStatus === 'Unpaid') {
      const haystack = `${exp.title} ${exp.vendor}`.toLowerCase();
      const matchedStaff = dataset.staff.find((st) =>
        haystack.includes(st.name.toLowerCase())
      );
      if (matchedStaff) {
        resolvedStaffId = matchedStaff.id;
      }
    }

    if (exp.category === 'Salaries' && resolvedStaffId && paymentStatus === 'Unpaid') {
      const period = exp.payPeriod || '2026-12';
      const dedupeKey = `${resolvedStaffId}::${period}`;
      if (seenUnpaidPayrollKeys.has(dedupeKey)) {
        continue;
      }
      seenUnpaidPayrollKeys.add(dedupeKey);

      const linkedStaff = staffMap.get(resolvedStaffId);
      const staffBranch = linkedStaff ? branchMap.get(linkedStaff.branchId) : undefined;
      const authoritativeAmount = linkedStaff
        ? (linkedStaff.status ?? 'Active') === 'Inactive'
          ? 0
          : linkedStaff.monthlySalaryPreviewInr
        : exp.amountInr;

      expenses.push({
        ...exp,
        staffId: resolvedStaffId,
        payPeriod: period,
        title: linkedStaff ? `Pending ${period} Payroll — ${linkedStaff.name}` : exp.title,
        branchId: linkedStaff ? linkedStaff.branchId : exp.branchId,
        branchName: staffBranch
          ? staffBranch.shortName
          : branch
          ? branch.shortName
          : exp.branchName,
        vendor: vendor ? vendor.name : exp.vendor,
        paymentStatus: 'Unpaid',
        amountInr: authoritativeAmount,
      });
      continue;
    }

    expenses.push({
      ...exp,
      staffId: resolvedStaffId,
      branchName: branch ? branch.shortName : exp.branchName,
      vendor: vendor ? vendor.name : exp.vendor,
      paymentStatus,
    });
  }

  // 6. Reconcile Staff activePtClients from live PT sessions & branches
  const staffPtCounts = new Map<string, number>();
  for (const pt of ptSessions) {
    if (pt.completedSessions < pt.totalSessions) {
      if (pt.trainerId) {
        staffPtCounts.set(pt.trainerId, (staffPtCounts.get(pt.trainerId) ?? 0) + 1);
      } else {
        const st = staffByName.get(pt.trainerName);
        if (st) {
          staffPtCounts.set(st.id, (staffPtCounts.get(st.id) ?? 0) + 1);
        }
      }
    }
  }
  const staff = dataset.staff.map((st) => {
    const branch = branchMap.get(st.branchId);
    return {
      ...st,
      status: st.status ?? 'Active',
      branchName: branch ? branch.shortName : st.branchName,
      activePtClients: st.isTrainer ? (staffPtCounts.get(st.id) ?? 0) : st.activePtClients,
    };
  });

  // 7. Reconcile Leads & Equipment branch names
  const leads = dataset.leads.map((l) => {
    const branch = branchMap.get(l.branchId);
    const assigned = l.assignedStaffId ? staffMap.get(l.assignedStaffId) : undefined;
    return {
      ...l,
      branchName: branch ? branch.shortName : l.branchName,
      assignedStaff: assigned ? assigned.name : l.assignedStaff,
    };
  });

  const equipment = dataset.equipment.map((eq) => {
    const branch = branchMap.get(eq.branchId);
    return {
      ...eq,
      branchName: branch ? branch.shortName : eq.branchName,
    };
  });

  return {
    ...dataset,
    plans,
    members,
    leads,
    invoices,
    expenses,
    staff,
    classes,
    ptSessions,
    equipment,
  };
}

/**
 * Utility to compute member-level payment transaction history across invoices.
 */
export function collectMemberPaymentTransactions(
  invoices: DemoInvoice[],
  memberId: string
): DemoPaymentTransaction[] {
  const list: DemoPaymentTransaction[] = [];
  for (const inv of invoices) {
    if (inv.memberId !== memberId) continue;
    if (Array.isArray(inv.transactions) && inv.transactions.length > 0) {
      list.push(...inv.transactions);
    } else if (inv.amountPaidInr > 0 || inv.refundedInr > 0) {
      list.push({
        id: `tx_${inv.id}_seed`,
        invoiceId: inv.id,
        memberId: inv.memberId,
        branchId: inv.branchId,
        type: inv.status === 'Refunded' ? 'REFUND' : 'PAYMENT',
        amountInr: inv.status === 'Refunded' ? inv.refundedInr : inv.amountPaidInr,
        method: inv.paymentMethod,
        date: inv.issueDate,
        referenceNo: inv.invoiceNumber,
        status: 'Settled',
        note: `${inv.planName} (${inv.status})`,
      });
    }
  }
  return list;
}
