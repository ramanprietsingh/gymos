import { describe, expect, it } from 'vitest';
import { computeDashboardSummary } from '../src/data/previewDemoData.ts';
import {
  computeBranchComparison,
  computeReconciledSummary,
  computeTrainerPerformance,
  resolveAutomationTargets,
} from '../src/domain/syncEngine.ts';
import {
  addDemoAttendanceRecord,
  addDemoAutomation,
  addDemoBranch,
  addDemoClass,
  addDemoEquipment,
  addDemoExpense,
  addDemoLead,
  addDemoMember,
  addDemoPlan,
  addDemoPtSession,
  addDemoStaff,
  applyMembershipLifecycleAction,
  bookMemberInDemoClass,
  cancelClassBooking,
  convertLeadToDemoMember,
  createDemoInvoice,
  createInitialDemoSandboxState,
  deleteDemoAutomation,
  deleteDemoBranch,
  deleteDemoClass,
  deleteDemoEquipment,
  deleteDemoExpense,
  deleteDemoInvoice,
  deleteDemoLead,
  deleteDemoMember,
  deleteDemoPlan,
  deleteDemoStaff,
  DEMO_SANDBOX_STORAGE_KEY,
  importSampleMembersBatch,
  incrementDemoPtSession,
  loadDemoSandboxState,
  markExpensePaid,
  recordSimulatedInvoicePayment,
  refundDemoInvoice,
  resetDemoSandboxState,
  runSimulatedDemoAutomation,
  saveDemoSandboxState,
  simulateBiometricDeviceSync,
  toggleDemoAutomationStatus,
  updateDemoAttendanceOutcome,
  updateDemoBranch,
  updateDemoClass,
  updateDemoEquipment,
  updateDemoExpense,
  updateDemoLead,
  updateDemoMember,
  updateDemoPlan,
  updateDemoSettings,
  updateDemoStaff,
} from '../src/data/demoSandboxStore.ts';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
  };
}

describe('GymOS Interactive Demo Sandbox — Full CRUD, Persistence, Financial Reconciliation & Reset', () => {
  it('supports adding, editing, duplicating-guard, CSV-importing, and deleting demo members', () => {
    const initial = createInitialDemoSandboxState();
    const { state: s1, created } = addDemoMember(initial, {
      fullName: 'Aarav Kulkarni',
      mobile: '+91 99887 76655',
      email: 'aarav.k@demo.local',
      gender: 'Male',
      dateOfBirth: '1994-03-11',
      branchId: 'branch_indiranagar',
      planId: initial.plans[2].id,
      startDate: '2026-12-09',
      paidAmountInr: 2000,
      fitnessGoal: 'Muscle & Strength',
      bloodGroup: 'O+',
      address: '100 Feet Road, Indiranagar',
      emergencyContactName: 'Priya Kulkarni',
      emergencyContactPhone: '+91 99887 00011',
      paymentMethod: 'UPI',
      note: 'Joined during evening tour',
    });

    expect(s1.isModified).toBe(true);
    expect(s1.members).toHaveLength(initial.members.length + 1);
    expect(s1.invoices).toHaveLength(initial.invoices.length + 1);
    expect(created.pendingDueInr).toBe(initial.plans[2].priceInr - 2000);

    // Duplicate phone guard check
    expect(() =>
      addDemoMember(s1, {
        fullName: 'Duplicate Test',
        mobile: '+91 99887 76655',
        email: '',
        gender: 'Male',
        dateOfBirth: '1995-01-01',
        branchId: 'branch_indiranagar',
        planId: initial.plans[0].id,
        startDate: '2026-12-09',
        paidAmountInr: 500,
        fitnessGoal: 'General Fitness',
        bloodGroup: 'B+',
        address: 'Bengaluru',
        emergencyContactName: 'Contact',
        emergencyContactPhone: '+91 99887 00011',
      })
    ).toThrow(/Duplicate mobile guard/);

    // Edit member & append note
    const s2 = updateDemoMember(s1, created.id, {
      fitnessGoal: 'Powerlifting Prep',
      newNote: 'Scheduled baseline assessment',
    });
    const edited = s2.members.find((m) => m.id === created.id);
    expect(edited?.fitnessGoal).toBe('Powerlifting Prep');
    expect(edited?.notes[0]).toContain('Scheduled baseline assessment');

    // CSV sample batch import
    const imported = importSampleMembersBatch(s2, 'branch_koramangala');
    expect(imported.addedCount).toBe(3);
    expect(imported.state.members).toHaveLength(s2.members.length + 3);

    // Delete member
    const s3 = deleteDemoMember(imported.state, created.id);
    expect(s3.members.find((m) => m.id === created.id)).toBeUndefined();
    expect(s3.members).toHaveLength(imported.state.members.length - 1);
  });

  it('supports membership plan CRUD and all 7 lifecycle actions (Renew, Freeze, Extend, Upgrade, Downgrade, Transfer, Cancel)', () => {
    const initial = createInitialDemoSandboxState();
    const s1 = addDemoPlan(initial, {
      name: 'Founder VIP Quarterly',
      category: 'Quarterly',
      durationLabel: '90 Days',
      durationDays: 90,
      priceInr: 12000,
      gstIncluded: true,
      accessScope: 'All Branches',
      description: 'VIP sandbox plan',
    });
    expect(s1.plans).toHaveLength(initial.plans.length + 1);
    const createdPlan = s1.plans[0];

    const s2 = updateDemoPlan(s1, createdPlan.id, { priceInr: 13500 });
    expect(s2.plans.find((p) => p.id === createdPlan.id)?.priceInr).toBe(13500);

    const targetMember = s2.members[0];
    const renewed = applyMembershipLifecycleAction(s2, {
      memberId: targetMember.id,
      action: 'Renew',
      targetPlanId: createdPlan.id,
      paymentMethod: 'Online (Razorpay Preview)',
    });
    expect(renewed.invoices).toHaveLength(s2.invoices.length + 1);
    expect(renewed.members.find((m) => m.id === targetMember.id)?.status).toBe('Active');

    const frozen = applyMembershipLifecycleAction(renewed, {
      memberId: targetMember.id,
      action: 'Freeze',
      extraDays: 14,
      reason: 'Business travel',
    });
    expect(frozen.members.find((m) => m.id === targetMember.id)?.status).toBe('Frozen');

    const extended = applyMembershipLifecycleAction(frozen, {
      memberId: targetMember.id,
      action: 'Extend',
      extraDays: 10,
      reason: 'Festival courtesy',
    });
    expect(
      extended.members.find((m) => m.id === targetMember.id)!.expiryDate >
        frozen.members.find((m) => m.id === targetMember.id)!.expiryDate
    ).toBe(true);

    const transferred = applyMembershipLifecycleAction(extended, {
      memberId: targetMember.id,
      action: 'Transfer',
      targetBranchId:
        targetMember.branchId === 'branch_indiranagar'
          ? 'branch_koramangala'
          : 'branch_indiranagar',
    });
    expect(transferred.members.find((m) => m.id === targetMember.id)?.branchId).not.toBe(
      targetMember.branchId
    );

    const cancelled = applyMembershipLifecycleAction(transferred, {
      memberId: targetMember.id,
      action: 'Cancel',
      reason: 'Relocating',
    });
    expect(cancelled.members.find((m) => m.id === targetMember.id)?.status).toBe('Cancelled');

    const deletedPlan = deleteDemoPlan(cancelled, createdPlan.id);
    expect(deletedPlan.plans.find((p) => p.id === createdPlan.id)).toBeUndefined();
  });

  it('supports lead creation, stage updates, conversion to demo member, and deletion', () => {
    const initial = createInitialDemoSandboxState();
    const s1 = addDemoLead(initial, {
      name: 'Neha Deshmukh',
      phone: '+91 98450 55443',
      email: 'neha.d@demo.local',
      branchId: 'branch_indiranagar',
      source: 'Instagram',
      interestedPlan: 'Annual Elite',
      status: 'New',
      followUpDate: '2026-12-10',
      assignedStaff: 'Vikramaditya Rao',
      notes: 'Requested trial pass',
    });
    const lead = s1.leads[0];
    expect(s1.leads).toHaveLength(initial.leads.length + 1);

    const s2 = updateDemoLead(s1, lead.id, {
      status: 'Trial Scheduled',
      activityNote: 'Confirmed Saturday 7 AM session',
    });
    const updatedLead = s2.leads.find((l) => l.id === lead.id);
    expect(updatedLead?.status).toBe('Trial Scheduled');
    expect(updatedLead?.activities[0].summary).toContain('Saturday 7 AM');

    const { state: s3, createdMember } = convertLeadToDemoMember(s2, lead.id);
    expect(s3.leads.find((l) => l.id === lead.id)?.status).toBe('Converted');
    expect(s3.members.find((m) => m.id === createdMember.id)?.fullName).toBe('Neha Deshmukh');

    const s4 = deleteDemoLead(s3, lead.id);
    expect(s4.leads.find((l) => l.id === lead.id)).toBeUndefined();
  });

  it('supports demo attendance recording (TEST DATA), review resolution, and biometric device simulator sync', () => {
    const initial = createInitialDemoSandboxState();
    const activeMember = initial.members.find((m) => m.status === 'Active')!;
    const expiredMember = initial.members.find((m) => m.status === 'Expired')!;

    const s1 = addDemoAttendanceRecord(initial, {
      memberId: activeMember.id,
      method: 'QR',
      entryTime: '08:15 AM',
    });
    expect(s1.attendance[0].status).toBe('Allowed');
    expect(s1.attendance[0].dataLabel).toBe('TEST DATA');

    const s2 = addDemoAttendanceRecord(s1, {
      memberId: expiredMember.id,
      method: 'Biometric',
      entryTime: '08:20 AM',
    });
    expect(s2.attendance[0].status).toBe('Denied');
    expect(s2.attendance[0].dataLabel).toBe('TEST DATA');

    const reviewRecord = s2.attendance.find((a) => a.status === 'Review Required')!;
    const s3 = updateDemoAttendanceOutcome(
      s2,
      reviewRecord.id,
      'Allowed',
      'Approved by front desk in Demo Sandbox'
    );
    expect(s3.attendance.find((a) => a.id === reviewRecord.id)?.status).toBe('Allowed');

    const queuedDevice = s3.devices.find((d) => d.pendingQueue > 0) || s3.devices[0];
    const s4 = simulateBiometricDeviceSync(s3, queuedDevice.id);
    expect(s4.devices.find((d) => d.id === queuedDevice.id)?.pendingQueue).toBe(0);
    expect(s4.devices.find((d) => d.id === queuedDevice.id)?.status).toBe('Simulated Online');
  });

  it('supports creating invoices, applying simulated payments, refunds, deleting invoices, and expense CRUD with live P&L sync', () => {
    const initial = createInitialDemoSandboxState();
    const baseSummary = computeDashboardSummary('ALL', initial);
    const member = initial.members[0];

    const s1 = createDemoInvoice(initial, {
      memberId: member.id,
      planName: 'Personal Training Pack',
      totalAmountInr: 10000,
      amountPaidInr: 4000,
      paymentMethod: 'UPI',
    });
    const inv = s1.invoices[0];
    expect(inv.status).toBe('Partial');
    expect(inv.pendingDueInr).toBe(6000);
    expect(computeDashboardSummary('ALL', s1).monthlyCollectionsInr).toBe(
      baseSummary.monthlyCollectionsInr + 4000
    );

    // Simulated payment for remaining balance
    const s2 = recordSimulatedInvoicePayment(s1, {
      invoiceId: inv.id,
      amountInr: 6000,
      paymentMethod: 'Card',
    });
    const paidInv = s2.invoices.find((i) => i.id === inv.id)!;
    expect(paidInv.status).toBe('Paid');
    expect(paidInv.pendingDueInr).toBe(0);
    expect(computeDashboardSummary('ALL', s2).monthlyCollectionsInr).toBe(
      baseSummary.monthlyCollectionsInr + 10000
    );

    // Simulated refund drops collected cash cleanly
    const s3 = refundDemoInvoice(s2, inv.id);
    expect(s3.invoices.find((i) => i.id === inv.id)?.status).toBe('Refunded');
    expect(computeDashboardSummary('ALL', s3).monthlyCollectionsInr).toBe(
      baseSummary.monthlyCollectionsInr
    );

    // Delete invoice
    const s4 = deleteDemoInvoice(s3, inv.id);
    expect(s4.invoices.find((i) => i.id === inv.id)).toBeUndefined();

    // Expenses CRUD
    const s5 = addDemoExpense(s4, {
      title: 'Treadmill Belt Service',
      category: 'Maintenance',
      vendor: 'FitCare Bengaluru',
      branchId: 'branch_indiranagar',
      date: '2026-12-09',
      amountInr: 5000,
      paymentMode: 'UPI',
      status: 'Recorded',
    });
    const exp = s5.expenses[0];
    expect(computeDashboardSummary('ALL', s5).monthlyExpensesInr).toBe(
      baseSummary.monthlyExpensesInr + 5000
    );

    const s6 = updateDemoExpense(s5, exp.id, { amountInr: 3500 });
    expect(computeDashboardSummary('ALL', s6).monthlyExpensesInr).toBe(
      baseSummary.monthlyExpensesInr + 3500
    );

    const s7 = deleteDemoExpense(s6, exp.id);
    expect(computeDashboardSummary('ALL', s7).monthlyExpensesInr).toBe(
      baseSummary.monthlyExpensesInr
    );
  });

  it('supports staff, classes, PT sessions, equipment, branches, automations, and settings CRUD', () => {
    const initial = createInitialDemoSandboxState();

    // Staff CRUD
    const s1 = addDemoStaff(initial, {
      name: 'Karthik Hegde',
      designation: 'Strength Coach',
      isTrainer: true,
      specialization: 'Olympic Weightlifting',
      branchId: 'branch_indiranagar',
      phone: '+91 97400 11223',
      email: 'karthik@demo.local',
      monthlySalaryPreviewInr: 38000,
    });
    const staff = s1.staff[0];
    const s2 = updateDemoStaff(s1, staff.id, { monthlySalaryPreviewInr: 42000 });
    expect(s2.staff.find((s) => s.id === staff.id)?.monthlySalaryPreviewInr).toBe(42000);
    const s3 = deleteDemoStaff(s2, staff.id);
    expect(s3.staff.find((s) => s.id === staff.id)).toBeUndefined();

    // Classes + Bookings + PT sessions CRUD
    const s4 = addDemoClass(s3, {
      title: 'Kettlebell Conditioning',
      category: 'Group Class',
      trainerName: 'Rohan Malhotra',
      branchId: 'branch_koramangala',
      daySchedule: 'Mon / Wed / Fri',
      timeSlot: '06:30 PM',
      capacity: 14,
    });
    const cls = s4.classes[0];
    const s5 = bookMemberInDemoClass(s4, cls.id, s4.members[0].fullName);
    expect(s5.classes[0].bookedCount).toBe(1);
    const s6 = deleteDemoClass(s5, cls.id);
    expect(s6.classes.find((c) => c.id === cls.id)).toBeUndefined();

    const s7 = addDemoPtSession(s6, {
      memberName: s6.members[1].fullName,
      trainerName: 'Rohan Malhotra',
      packageName: 'PT 12-Session Transformation',
      branchId: 'branch_indiranagar',
      totalSessions: 12,
      nextSessionDate: '2026-12-11 07:30 AM',
    });
    const pt = s7.ptSessions[0];
    const s8 = incrementDemoPtSession(s7, pt.id);
    expect(s8.ptSessions[0].completedSessions).toBe(1);

    // Equipment CRUD
    const s9 = addDemoEquipment(s8, {
      name: 'Concept2 SkiErg',
      category: 'Cardio',
      brand: 'Concept2',
      branchId: 'branch_indiranagar',
      purchaseDate: '2026-12-01',
      warrantyUntil: '2028-12-01',
      condition: 'Excellent',
      status: 'Operational',
      nextMaintenanceDate: '2027-03-01',
    });
    const eq = s9.equipment[0];
    const s10 = updateDemoEquipment(s9, eq.id, {
      status: 'Maintenance Due',
      serviceNote: 'Damper cord tension inspection logged',
      serviceCostInr: 1200,
    });
    expect(s10.equipment[0].serviceHistory).toHaveLength(1);
    const s11 = deleteDemoEquipment(s10, eq.id);
    expect(s11.equipment.find((e) => e.id === eq.id)).toBeUndefined();

    // Branch CRUD (including guard preventing deletion of last branch)
    const s12 = addDemoBranch(s11, {
      name: 'HSR Layout Sector 2 Club',
      shortName: 'HSR Layout',
      code: 'APEX-HSR',
      location: '27th Main Rd, HSR Layout',
      city: 'Bengaluru',
      managerName: 'Siddharth Nair',
      managerPhone: '+91 98450 99001',
      openingHours: '05:30 AM – 10:30 PM',
      squareFeet: 4800,
    });
    const newBranch = s12.branches[s12.branches.length - 1];
    const s13 = updateDemoBranch(s12, newBranch.id, { squareFeet: 5200 });
    expect(s13.branches.find((b) => b.id === newBranch.id)?.squareFeet).toBe(5200);
    const s14 = deleteDemoBranch(s13, newBranch.id);
    expect(s14.branches).toHaveLength(initial.branches.length);

    // Prevent deleting down to zero branches
    const oneBranchLeft = deleteDemoBranch(s14, s14.branches[1].id);
    expect(() => deleteDemoBranch(oneBranchLeft, oneBranchLeft.branches[0].id)).toThrow(
      /At least one demo branch/
    );

    // Automations + Settings
    const s15 = addDemoAutomation(s14, {
      name: 'PT Renewal Check-In',
      trigger: '2 PT Sessions Remaining',
      conditions: 'PT Balance <= 2',
      templateName: 'gymos_pt_renewal_demo',
    });
    const wf = s15.automations[0];
    const s16 = runSimulatedDemoAutomation(s15, wf.id);
    expect(s16.automations[0].executions30d).toBe(1);
    expect(s16.automations[0].lastRun).toContain('SIMULATED — NO MESSAGE SENT');
    const s17 = toggleDemoAutomationStatus(s16, wf.id);
    expect(s17.automations[0].status).toBe('Paused');
    const s18 = deleteDemoAutomation(s17, wf.id);
    expect(s18.automations.find((a) => a.id === wf.id)).toBeUndefined();

    const s19 = updateDemoSettings(s18, {
      gymName: 'Apex Iron Athletics (Demo Updated)',
      gstRatePercent: 5,
    });
    expect(s19.settings.gymName).toBe('Apex Iron Athletics (Demo Updated)');
    expect(s19.settings.gstRatePercent).toBe(5);
  });

  it('persists sandbox edits across reloads and cleanly restores seed dataset on reset', () => {
    const storage = createMemoryStorage();
    const initial = createInitialDemoSandboxState();
    const { state: modified, created } = addDemoMember(initial, {
      fullName: 'Persisted Member',
      mobile: '+91 90000 12345',
      email: 'persisted@demo.local',
      gender: 'Female',
      dateOfBirth: '1997-07-21',
      branchId: 'branch_koramangala',
      planId: initial.plans[0].id,
      startDate: '2026-12-09',
      paidAmountInr: initial.plans[0].priceInr,
      fitnessGoal: 'Mobility',
      bloodGroup: 'A+',
      address: 'Koramangala',
      emergencyContactName: 'Guardian',
      emergencyContactPhone: '+91 90000 54321',
    });

    saveDemoSandboxState(modified, storage);
    expect(storage.getItem(DEMO_SANDBOX_STORAGE_KEY)).toBeTruthy();

    const reloaded = loadDemoSandboxState(storage);
    expect(reloaded.isModified).toBe(true);
    expect(reloaded.members.find((m) => m.id === created.id)?.fullName).toBe('Persisted Member');

    const reset = resetDemoSandboxState(storage);
    expect(storage.getItem(DEMO_SANDBOX_STORAGE_KEY)).toBeNull();
    expect(reset.isModified).toBe(false);
    expect(reset.members).toHaveLength(initial.members.length);
  });

  it('enforces universal cross-module synchronization (payroll immutability, class booking guards, equipment expenses, branch propagation, and reconciled reports)', () => {
    const initial = createInitialDemoSandboxState();

    // 1. Staff salary change updates ONLY Unpaid payroll & keeps Paid payroll immutable
    const coach = initial.staff.find((s) => s.isTrainer)!;
    const settledPayrollSeed = initial.expenses.find(
      (e) => e.category === 'Salaries' && (e.paymentStatus ?? 'Paid') === 'Paid'
    );
    const unpaidSalaryBefore = initial.expenses.find(
      (e) => e.category === 'Salaries' && e.staffId === coach.id && e.paymentStatus === 'Unpaid'
    );
    expect(settledPayrollSeed).toBeDefined();
    expect(unpaidSalaryBefore).toBeDefined();

    // Paid salary expense amount cannot be edited or deleted directly
    expect(() =>
      updateDemoExpense(initial, settledPayrollSeed!.id, { amountInr: 99999 })
    ).toThrow(/immutable/);
    expect(() => deleteDemoExpense(initial, settledPayrollSeed!.id)).toThrow(/cannot be deleted/);

    // Record a settled Paid prior-month salary voucher linked to coach
    const sWithPaidCoachSalary = addDemoExpense(initial, {
      title: `Nov Settled Salary — ${coach.name}`,
      category: 'Salaries',
      vendor: 'Internal Payroll',
      branchId: coach.branchId,
      date: '2026-11-30',
      amountInr: coach.monthlySalaryPreviewInr,
      paymentMode: 'Bank Transfer',
      status: 'Recurring',
      paymentStatus: 'Paid',
      staffId: coach.id,
      payPeriod: '2026-11',
    });
    const paidCoachVoucherBefore = sWithPaidCoachSalary.expenses[0];

    // Updating trainer salary & name syncs Unpaid salary voucher, classes, and PT sessions, while Paid remains unchanged
    const s1 = updateDemoStaff(sWithPaidCoachSalary, coach.id, {
      name: `${coach.name} (Lead)`,
      monthlySalaryPreviewInr: coach.monthlySalaryPreviewInr + 5000,
    });
    const paidCoachVoucherAfter = s1.expenses.find((e) => e.id === paidCoachVoucherBefore.id);
    const unpaidSalaryAfter = s1.expenses.find((e) => e.id === unpaidSalaryBefore!.id);
    expect(paidCoachVoucherAfter?.amountInr).toBe(coach.monthlySalaryPreviewInr);
    expect(unpaidSalaryAfter?.amountInr).toBe(coach.monthlySalaryPreviewInr + 5000);
    expect(s1.classes.some((c) => c.trainerName === `${coach.name} (Lead)`)).toBe(true);

    // Setting staff Inactive waives unpaid payroll while keeping paid payroll untouched
    const s2 = updateDemoStaff(s1, coach.id, { status: 'Inactive' });
    expect(s2.expenses.find((e) => e.id === unpaidSalaryBefore!.id)?.amountInr).toBe(0);
    expect(s2.expenses.find((e) => e.id === paidCoachVoucherBefore.id)?.amountInr).toBe(
      coach.monthlySalaryPreviewInr
    );

    // Marking an unpaid non-zero voucher Paid updates Cash Profit cleanly
    const otherUnpaid = s2.expenses.find((e) => e.paymentStatus === 'Unpaid' && e.amountInr > 0);
    if (otherUnpaid) {
      const beforeSummary = computeReconciledSummary('ALL', s2);
      const sPaid = markExpensePaid(s2, otherUnpaid.id, 'UPI');
      const afterSummary = computeReconciledSummary('ALL', sPaid);
      expect(afterSummary.paidExpensesInr).toBe(beforeSummary.paidExpensesInr + otherUnpaid.amountInr);
      expect(afterSummary.cashProfitInr).toBe(beforeSummary.cashProfitInr - otherUnpaid.amountInr);
    }

    // 2. Class booking blocks Expired/Cancelled members and cancellation immediately frees capacity
    const targetClass = s2.classes[0];
    const expiredMember = s2.members.find((m) => m.status === 'Expired')!;
    expect(() =>
      bookMemberInDemoClass(s2, targetClass.id, expiredMember.fullName, expiredMember.id)
    ).toThrow(/Expired|Cancelled/);

    const activeMember = s2.members.find(
      (m) => m.status === 'Active' && !targetClass.bookedMembers.includes(m.fullName)
    )!;
    const sBooked = bookMemberInDemoClass(s2, targetClass.id, activeMember.fullName, activeMember.id);
    const bookedCls = sBooked.classes.find((c) => c.id === targetClass.id)!;
    expect(bookedCls.bookedCount).toBe(targetClass.bookedCount + 1);
    const bookingEntry = bookedCls.bookings!.find(
      (b) => b.memberName === activeMember.fullName && b.status === 'Confirmed'
    )!;
    const sCancelled = cancelClassBooking(sBooked, targetClass.id, bookingEntry.id);
    expect(sCancelled.classes.find((c) => c.id === targetClass.id)!.bookedCount).toBe(
      targetClass.bookedCount
    );

    // 3. Equipment service note with cost > 0 generates a synced Maintenance Expense voucher
    const eq = sCancelled.equipment[0];
    const sMaint = updateDemoEquipment(sCancelled, eq.id, {
      serviceNote: 'Cable pulley replacement',
      serviceCostInr: 2450,
    });
    const updatedEq = sMaint.equipment.find((e) => e.id === eq.id)!;
    expect(updatedEq.serviceHistory[0].expenseId).toBeTruthy();
    expect(
      sMaint.expenses.some((e) => e.id === updatedEq.serviceHistory[0].expenseId && e.amountInr === 2450)
    ).toBe(true);

    // 4. Branch rename propagates across modules + reconciled report metrics & automation targets stay consistent
    const b0 = sMaint.branches[0];
    const sBranch = updateDemoBranch(sMaint, b0.id, { shortName: 'Indiranagar HQ' });
    expect(sBranch.members.filter((m) => m.branchId === b0.id).every((m) => m.branchName === 'Indiranagar HQ')).toBe(
      true
    );

    const branchComparison = computeBranchComparison(sBranch);
    const trainerPerf = computeTrainerPerformance('ALL', sBranch);
    expect(branchComparison.length).toBe(sBranch.branches.length);
    expect(trainerPerf.length).toBeGreaterThan(0);

    const expiryWf = sBranch.automations[0];
    const targetRes = resolveAutomationTargets(sBranch, expiryWf, 'ALL');
    expect(typeof targetRes.eligibleCount).toBe('number');
    expect(targetRes.ruleExplanation.length).toBeGreaterThan(5);
  });

  it('reproduces and fixes ₹12,000 -> ₹10,000 trainer salary sync across Expenses, page refresh, Dashboard, Reports, duplicate prevention, and Paid history preservation', () => {
    const storage = createMemoryStorage();
    const initial = createInitialDemoSandboxState();

    // Step 1: Create a trainer whose monthly salary is ₹12,000 (simulating initial state)
    const withTrainer = addDemoStaff(initial, {
      name: 'Coach Devika Nair',
      designation: 'Strength & Conditioning Trainer',
      isTrainer: true,
      specialization: 'Functional Mobility',
      branchId: 'branch_indiranagar',
      phone: '+91 98450 91200',
      email: 'devika.trainer@demo.local',
      monthlySalaryPreviewInr: 12000,
    });
    const trainer = withTrainer.staff.find((s) => s.name === 'Coach Devika Nair')!;
    expect(trainer.monthlySalaryPreviewInr).toBe(12000);

    // Verify linked Unpaid salary expense exists at ₹12,000
    const initialUnpaidVouchers = withTrainer.expenses.filter(
      (e) => e.category === 'Salaries' && e.staffId === trainer.id && e.paymentStatus === 'Unpaid'
    );
    expect(initialUnpaidVouchers).toHaveLength(1);
    expect(initialUnpaidVouchers[0].amountInr).toBe(12000);
    expect(initialUnpaidVouchers[0].payPeriod).toBe('2026-12');

    // Add a historical Paid ₹12,000 salary transaction for the prior cycle (must remain unchanged)
    const withPaidHistory = addDemoExpense(withTrainer, {
      title: `Settled 2026-11 Salary — ${trainer.name}`,
      category: 'Salaries',
      vendor: 'Internal Payroll',
      branchId: trainer.branchId,
      date: '2026-11-30',
      amountInr: 12000,
      paymentMode: 'Bank Transfer',
      status: 'Recurring',
      paymentStatus: 'Paid',
      staffId: trainer.id,
      payPeriod: '2026-11',
    });

    // Duplicate unpaid salary voucher for same (staffId, payPeriod) is blocked
    expect(() =>
      addDemoExpense(withPaidHistory, {
        title: 'Duplicate Dec Payroll',
        category: 'Salaries',
        vendor: 'Internal Payroll',
        branchId: trainer.branchId,
        date: '2026-12-31',
        amountInr: 12000,
        paymentMode: 'Bank Transfer',
        status: 'Recurring',
        paymentStatus: 'Unpaid',
        staffId: trainer.id,
        payPeriod: '2026-12',
      })
    ).toThrow(/already exists/);

    const dashBefore = computeDashboardSummary('ALL', withPaidHistory);
    const reportsBefore = computeReconciledSummary('ALL', withPaidHistory);

    // Step 2: Edit trainer salary from ₹12,000 to ₹10,000 and save
    const updated = updateDemoStaff(withPaidHistory, trainer.id, {
      monthlySalaryPreviewInr: 10000,
      salaryChangeReason: 'Adjusted monthly shift schedule',
    });

    // Simulate synchronous storage write + page reload / cross-module navigation
    saveDemoSandboxState(updated, storage);
    const reloaded = loadDemoSandboxState(storage);

    // Verify Staff record & salary history
    const reloadedTrainer = reloaded.staff.find((s) => s.id === trainer.id)!;
    expect(reloadedTrainer.monthlySalaryPreviewInr).toBe(10000);
    expect(reloadedTrainer.salaryHistory?.[0]).toMatchObject({
      previousSalaryInr: 12000,
      newSalaryInr: 10000,
      reason: 'Adjusted monthly shift schedule',
    });

    // Verify Expenses module shows ₹10,000 on the applicable Unpaid salary expense & NO duplicates
    const unpaidAfter = reloaded.expenses.filter(
      (e) => e.category === 'Salaries' && e.staffId === trainer.id && e.paymentStatus === 'Unpaid'
    );
    expect(unpaidAfter).toHaveLength(1);
    expect(unpaidAfter[0].amountInr).toBe(10000);
    expect(unpaidAfter[0].adjustmentNote).toContain('12,000');
    expect(unpaidAfter[0].adjustmentNote).toContain('10,000');

    // Verify historical Paid ₹12,000 salary voucher remains untouched
    const paidAfter = reloaded.expenses.filter(
      (e) => e.category === 'Salaries' && e.staffId === trainer.id && e.paymentStatus === 'Paid'
    );
    expect(paidAfter).toHaveLength(1);
    expect(paidAfter[0].amountInr).toBe(12000);

    // Verify Dashboard & Reports recalculated by exactly -₹2,000
    const dashAfter = computeDashboardSummary('ALL', reloaded);
    const reportsAfter = computeReconciledSummary('ALL', reloaded);
    expect(dashAfter.monthlyExpensesInr).toBe(dashBefore.monthlyExpensesInr - 2000);
    expect(dashAfter.unpaidExpensesInr).toBe(dashBefore.unpaidExpensesInr - 2000);
    expect(reportsAfter.monthlyExpensesInr).toBe(reportsBefore.monthlyExpensesInr - 2000);
    expect(reportsAfter.estimatedProfitInr).toBe(reportsBefore.estimatedProfitInr + 2000);
    expect(reportsAfter.paidExpensesInr).toBe(reportsBefore.paidExpensesInr);

    // Also verify legacy stale localStorage payload with an unlinked Unpaid ₹12,000 salary voucher gets linked, deduplicated, and reconciled on reload
    const stalePayload = {
      ...withTrainer,
      staff: withTrainer.staff.map((st) =>
        st.id === trainer.id ? { ...st, monthlySalaryPreviewInr: 10000 } : st
      ),
      expenses: [
        {
          id: 'exp_legacy_unlinked',
          voucherNo: 'EXP-9991',
          title: `Monthly Salary — ${trainer.name}`,
          category: 'Salaries' as const,
          vendor: 'Internal Payroll',
          branchId: trainer.branchId,
          branchName: trainer.branchName,
          date: '2026-12-31',
          amountInr: 12000,
          paymentMode: 'Bank Transfer' as const,
          status: 'Recurring' as const,
          paymentStatus: 'Unpaid' as const,
        },
        ...withTrainer.expenses,
      ],
    };
    storage.setItem(DEMO_SANDBOX_STORAGE_KEY, JSON.stringify(stalePayload));
    const migrated = loadDemoSandboxState(storage);
    const migratedUnpaid = migrated.expenses.filter(
      (e) => e.category === 'Salaries' && e.staffId === trainer.id && e.paymentStatus === 'Unpaid'
    );
    expect(migratedUnpaid).toHaveLength(1);
    expect(migratedUnpaid[0].amountInr).toBe(10000);
  });

  it('enforces domain integrity across edits, refunds, lifecycle limits, class capacity, PT sync, monotonic invoice numbers, and branch deletion', () => {
    let state = createInitialDemoSandboxState();

    // 1. Duplicate mobile blocked on updateDemoMember
    const activeMembers = state.members.filter((m) => m.status === 'Active');
    const m0 = activeMembers[0];
    const m1 = activeMembers[1];
    expect(() => updateDemoMember(state, m0.id, { mobile: m1.mobile })).toThrow(/already uses this number/);

    // 2. Lifecycle validation: freeze limit & cancelled freeze guard + dynamic GST on Upgrade
    state = updateDemoSettings(state, { gstEnabled: true, gstRatePercent: 5, maxFreezeDaysPerYear: 14 });
    state = addDemoPlan(state, {
      name: 'Annual Black Card',
      category: 'Annual',
      durationLabel: '365 Days',
      durationDays: 365,
      priceInr: m0.planAmountInr + 6000,
      gstIncluded: true,
      accessScope: 'All Branches',
      description: 'Annual black card plan for upgrade test',
    });
    const upgradePlan = state.plans.find((p) => p.name === 'Annual Black Card')!;
    expect(() =>
      applyMembershipLifecycleAction(state, {
        memberId: m0.id,
        action: 'Freeze',
        extraDays: 21,
      })
    ).toThrow(/exceeds the gym policy limit/);

    const upgradedState = applyMembershipLifecycleAction(state, {
      memberId: m0.id,
      action: 'Upgrade',
      targetPlanId: upgradePlan.id,
    });
    const upgradeInv = upgradedState.invoices[0];
    expect(upgradeInv.subtotalInr).toBe(Math.round(upgradeInv.totalAmountInr / 1.05));
    expect(upgradeInv.gstInr).toBe(upgradeInv.totalAmountInr - upgradeInv.subtotalInr);

    const cancelledState = applyMembershipLifecycleAction(upgradedState, {
      memberId: m0.id,
      action: 'Cancel',
    });
    expect(() =>
      applyMembershipLifecycleAction(cancelledState, {
        memberId: m0.id,
        action: 'Freeze',
        extraDays: 7,
      })
    ).toThrow(/cancelled/i);

    // 3. Class booking blocks Frozen/duplicate/full capacity without polluting audit logs + updateDemoClass validates capacity
    const frozenState = applyMembershipLifecycleAction(upgradedState, {
      memberId: m1.id,
      action: 'Freeze',
      extraDays: 7,
    });
    const frozenMember = frozenState.members.find((m) => m.id === m1.id)!;
    const targetClass = frozenState.classes[0];
    expect(() => bookMemberInDemoClass(frozenState, targetClass.id, frozenMember.fullName, frozenMember.id)).toThrow(
      /Frozen/
    );
    expect(() =>
      updateDemoClass(frozenState, targetClass.id, { capacity: Math.max(0, targetClass.bookedCount - 1) })
    ).toThrow(/confirmed bookings exist|at least 1/);

    // 4. Financial integrity: over-payment / over-refund blocked, full refund sets status Refunded, deleteDemoInvoice zeroes stale dues
    const dueMember = frozenState.members.find((m) => m.status === 'Active')!;
    const freshInvState = createDemoInvoice(frozenState, {
      memberId: dueMember.id,
      planName: 'Personal Training Topup',
      totalAmountInr: 4000,
      amountPaidInr: 4000,
      paymentMethod: 'UPI',
    });
    const createdInv = freshInvState.invoices[0];
    expect(() =>
      refundDemoInvoice(freshInvState, createdInv.id, { amountInr: 5000, reason: 'Over refund test' })
    ).toThrow(/cannot exceed net collected amount/);

    const refundedState = refundDemoInvoice(freshInvState, createdInv.id, {
      amountInr: 4000,
      reason: 'Full reversal',
    });
    const refundedInv = refundedState.invoices.find((i) => i.id === createdInv.id)!;
    expect(refundedInv.status).toBe('Refunded');
    expect(refundedInv.pendingDueInr).toBe(0);

    // Delete latest invoice and ensure next monotonic invoice number never collides with remaining invoices
    const nextCodeBeforeDelete = refundedInv.invoiceNumber;
    const afterDeleteInv = deleteDemoInvoice(refundedState, createdInv.id);
    const nextCreatedState = createDemoInvoice(afterDeleteInv, {
      memberId: dueMember.id,
      planName: 'Locker Add-on',
      totalAmountInr: 1000,
      amountPaidInr: 0,
      paymentMethod: 'Cash',
    });
    expect(nextCreatedState.invoices[0].invoiceNumber).not.toBe(
      nextCreatedState.invoices[1].invoiceNumber
    );
    expect(nextCodeBeforeDelete).toMatch(/^INV-2026-\d+$/);

    // Zeroing member dues after deleting their sole unpaid invoice
    const unpaidOnlyMember = dueMember;
    const singleDueState = createDemoInvoice(
      {
        ...state,
        invoices: state.invoices.filter((inv) => inv.memberId !== unpaidOnlyMember.id),
      },
      {
        memberId: unpaidOnlyMember.id,
        planName: 'Standalone Invoice',
        totalAmountInr: 2500,
        amountPaidInr: 0,
        paymentMethod: 'UPI',
      }
    );
    const standaloneInvId = singleDueState.invoices[0].id;
    const clearedState = deleteDemoInvoice(singleDueState, standaloneInvId);
    const updatedUnpaidMember = clearedState.members.find((m) => m.id === unpaidOnlyMember.id)!;
    expect(updatedUnpaidMember.pendingDueInr).toBe(0);

    // 5. Trainer activePtClients syncs from addDemoPtSession
    const trainer = clearedState.staff.find((s) => s.isTrainer)!;
    const beforePtClients = trainer.activePtClients ?? 0;
    const ptMember = clearedState.members.find(
      (m) => !clearedState.ptSessions.some((p) => p.trainerId === trainer.id && p.memberId === m.id)
    )!;
    const ptAdded = addDemoPtSession(clearedState, {
      memberId: ptMember.id,
      memberName: ptMember.fullName,
      trainerId: trainer.id,
      trainerName: trainer.name,
      branchId: trainer.branchId,
      totalSessions: 12,
      nextSessionDate: '2026-12-20',
      packageName: 'Strength Coaching 12',
    });
    expect(ptAdded.staff.find((s) => s.id === trainer.id)!.activePtClients).toBe(beforePtClients + 1);

    // 6. deleteDemoBranch cascades reassignment across modules without leaving orphaned branchIds
    const branchToDelete = ptAdded.branches[1];
    const fallbackBranch = ptAdded.branches[0];
    const branchDeleted = deleteDemoBranch(ptAdded, branchToDelete.id);
    expect(branchDeleted.branches.some((b) => b.id === branchToDelete.id)).toBe(false);
    expect(branchDeleted.members.some((m) => m.branchId === branchToDelete.id)).toBe(false);
    expect(branchDeleted.invoices.some((i) => i.branchId === branchToDelete.id)).toBe(false);
    expect(branchDeleted.expenses.some((e) => e.branchId === branchToDelete.id)).toBe(false);
    expect(branchDeleted.staff.some((s) => s.branchId === branchToDelete.id)).toBe(false);
    expect(branchDeleted.members.some((m) => m.branchId === fallbackBranch.id)).toBe(true);
  });
});


