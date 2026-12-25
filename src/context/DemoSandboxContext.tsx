import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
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
  addDemoVendor,
  applyMembershipLifecycleAction,
  archiveDemoMember,
  bookMemberInDemoClass,
  cancelClassBooking,
  convertLeadToDemoMember,
  createDemoInvoice,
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
  updateDemoVendor,
  type BranchInput,
  type ClassInput,
  type DemoSandboxState,
  type EquipmentInput,
  type ExpenseInput,
  type LeadInput,
  type MembershipLifecycleAction,
  type NewDemoMemberInput,
  type PlanInput,
  type StaffInput,
} from '../data/demoSandboxStore.ts';
import type {
  DemoAttendanceRecord,
  DemoExpense,
  DemoGymSettings,
  DemoInvoice,
  DemoMember,
  DemoVendor,
} from '../data/previewDemoData.ts';

interface DemoSandboxContextValue {
  state: DemoSandboxState;
  notice: string | null;
  clearNotice: () => void;
  resetDemoData: () => void;

  // Members
  createMember: (input: NewDemoMemberInput) => DemoMember;
  editMember: (
    memberId: string,
    updates: Parameters<typeof updateDemoMember>[2]
  ) => void;
  archiveMember: (memberId: string, reason?: string) => void;
  removeMember: (memberId: string) => void;
  runSampleCsvImport: (branchId: string) => number;

  // Plans & Membership Lifecycle
  createPlan: (input: PlanInput) => void;
  editPlan: (planId: string, updates: Partial<PlanInput>) => void;
  removePlan: (planId: string) => void;
  executeLifecycle: (params: {
    memberId: string;
    action: MembershipLifecycleAction;
    targetPlanId?: string;
    targetBranchId?: string;
    extraDays?: number;
    reason?: string;
    paymentMethod?: DemoInvoice['paymentMethod'];
  }) => void;

  // Leads
  createLead: (input: LeadInput) => void;
  editLead: (leadId: string, updates: Parameters<typeof updateDemoLead>[2]) => void;
  convertLead: (leadId: string) => DemoMember;
  removeLead: (leadId: string) => void;

  // Attendance & Biometric Simulator
  recordAttendance: (input: {
    memberId: string;
    method: DemoAttendanceRecord['method'];
    branchId?: string;
    entryTime?: string;
  }) => void;
  resolveAttendance: (
    recordId: string,
    status: DemoAttendanceRecord['status'],
    reason: string
  ) => void;
  syncDeviceSimulator: (deviceId: string) => void;

  // Billing & Simulated Payments
  createInvoice: (input: Parameters<typeof createDemoInvoice>[1]) => void;
  recordPayment: (params: Parameters<typeof recordSimulatedInvoicePayment>[1]) => void;
  refundInvoice: (
    invoiceId: string,
    options?: { amountInr?: number; reason?: string; idempotencyKey?: string }
  ) => void;
  removeInvoice: (invoiceId: string) => void;

  // Expenses & Vendors
  createExpense: (input: ExpenseInput) => void;
  editExpense: (expenseId: string, updates: Partial<ExpenseInput>) => void;
  markVoucherPaid: (expenseId: string, paymentMode?: DemoExpense['paymentMode']) => void;
  removeExpense: (expenseId: string) => void;
  createVendor: (input: Omit<DemoVendor, 'id'>) => void;
  editVendor: (vendorId: string, updates: Partial<Omit<DemoVendor, 'id'>>) => void;

  // Staff, Classes, PT & Equipment
  createStaff: (input: StaffInput) => void;
  editStaff: (
    staffId: string,
    updates: Parameters<typeof updateDemoStaff>[2]
  ) => void;
  removeStaff: (staffId: string) => void;

  createClass: (input: ClassInput) => void;
  editClass: (classId: string, updates: Partial<ClassInput>) => void;
  bookClassMember: (classId: string, memberName: string, memberId?: string) => void;
  cancelClassBookingMember: (classId: string, bookingIdOrMemberName: string) => void;
  removeClass: (classId: string) => void;

  createPtSession: (input: Parameters<typeof addDemoPtSession>[1]) => void;
  completePtSession: (ptId: string) => void;

  createEquipment: (input: EquipmentInput) => void;
  editEquipment: (
    equipmentId: string,
    updates: Parameters<typeof updateDemoEquipment>[2]
  ) => void;
  removeEquipment: (equipmentId: string) => void;

  // Branches, Automations & Settings
  createBranch: (input: BranchInput) => void;
  editBranch: (branchId: string, updates: Partial<BranchInput>) => void;
  removeBranch: (branchId: string) => void;

  createAutomation: (input: {
    name: string;
    trigger: string;
    conditions: string;
    templateName: string;
  }) => void;
  toggleAutomation: (workflowId: string) => void;
  simulateAutomationRun: (workflowId: string) => void;
  removeAutomation: (workflowId: string) => void;

  saveSettings: (updates: Partial<DemoGymSettings>) => void;
}

const DemoSandboxContext = createContext<DemoSandboxContextValue | undefined>(undefined);

export function DemoSandboxProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoSandboxState>(() => loadDemoSandboxState());
  const stateRef = useRef<DemoSandboxState>(state);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    stateRef.current = state;
    saveDemoSandboxState(state);
  }, [state]);

  const applyMutation = useCallback(
    <R,>(fn: (prev: DemoSandboxState) => { nextState: DemoSandboxState; result?: R }): R => {
      const { nextState, result } = fn(stateRef.current);
      stateRef.current = nextState;
      saveDemoSandboxState(nextState);
      setState(nextState);
      return result as R;
    },
    []
  );

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
  }, []);

  const clearNotice = useCallback(() => setNotice(null), []);

  const resetDemoData = useCallback(() => {
    const fresh = resetDemoSandboxState();
    stateRef.current = fresh;
    setState(fresh);
    showNotice('Demo Sandbox reset to initial Apex Iron Athletics dataset.');
  }, [showNotice]);

  const createMember = useCallback(
    (input: NewDemoMemberInput) => {
      const createdMember = applyMutation((prev) => {
        const res = addDemoMember(prev, input);
        return { nextState: res.state, result: res.created };
      });
      showNotice(`Added demo member ${input.fullName.trim()} and synced GST invoice & subscriber counts.`);
      return createdMember;
    },
    [applyMutation, showNotice]
  );

  const editMember = useCallback(
    (memberId: string, updates: Parameters<typeof updateDemoMember>[2]) => {
      applyMutation((prev) => ({ nextState: updateDemoMember(prev, memberId, updates) }));
      showNotice('Updated demo member profile & synced cross-module records.');
    },
    [applyMutation, showNotice]
  );

  const archiveMember = useCallback(
    (memberId: string, reason?: string) => {
      applyMutation((prev) => ({ nextState: archiveDemoMember(prev, memberId, reason) }));
      showNotice('Archived member cleanly; historical invoices & payment ledgers preserved.');
    },
    [applyMutation, showNotice]
  );

  const removeMember = useCallback(
    (memberId: string) => {
      applyMutation((prev) => ({ nextState: deleteDemoMember(prev, memberId) }));
      showNotice('Archived demo member from active roster (financial history preserved).');
    },
    [applyMutation, showNotice]
  );

  const runSampleCsvImport = useCallback(
    (branchId: string) => {
      const added = applyMutation((prev) => {
        const res = importSampleMembersBatch(prev, branchId);
        return { nextState: res.state, result: res.addedCount };
      });
      showNotice(`Imported ${added} sample CSV members into Demo Sandbox.`);
      return added;
    },
    [applyMutation, showNotice]
  );

  const createPlan = useCallback(
    (input: PlanInput) => {
      applyMutation((prev) => ({ nextState: addDemoPlan(prev, input) }));
      showNotice(`Created membership plan "${input.name}" in Demo Sandbox.`);
    },
    [applyMutation, showNotice]
  );

  const editPlan = useCallback(
    (planId: string, updates: Partial<PlanInput>) => {
      applyMutation((prev) => ({ nextState: updateDemoPlan(prev, planId, updates) }));
      showNotice('Updated demo membership plan & synced member labels.');
    },
    [applyMutation, showNotice]
  );

  const removePlan = useCallback(
    (planId: string) => {
      applyMutation((prev) => ({ nextState: deleteDemoPlan(prev, planId) }));
      showNotice('Updated plan status (archived if subscribed, removed if unused).');
    },
    [applyMutation, showNotice]
  );

  const executeLifecycle = useCallback(
    (params: Parameters<typeof applyMembershipLifecycleAction>[1]) => {
      applyMutation((prev) => ({ nextState: applyMembershipLifecycleAction(prev, params) }));
      showNotice(`Executed ${params.action} workflow & synchronized billing, status, and plan counts.`);
    },
    [applyMutation, showNotice]
  );

  const createLead = useCallback(
    (input: LeadInput) => {
      applyMutation((prev) => ({ nextState: addDemoLead(prev, input) }));
      showNotice(`Added demo lead "${input.name}".`);
    },
    [applyMutation, showNotice]
  );

  const editLead = useCallback(
    (leadId: string, updates: Parameters<typeof updateDemoLead>[2]) => {
      applyMutation((prev) => ({ nextState: updateDemoLead(prev, leadId, updates) }));
      showNotice('Updated demo lead pipeline stage & activity log.');
    },
    [applyMutation, showNotice]
  );

  const convertLead = useCallback(
    (leadId: string) => {
      const converted = applyMutation((prev) => {
        const res = convertLeadToDemoMember(prev, leadId);
        return { nextState: res.state, result: res.createdMember };
      });
      showNotice('Converted lead to active member with linked invoice & subscriber count update.');
      return converted;
    },
    [applyMutation, showNotice]
  );

  const removeLead = useCallback(
    (leadId: string) => {
      applyMutation((prev) => ({ nextState: deleteDemoLead(prev, leadId) }));
      showNotice('Deleted lead from Demo Sandbox.');
    },
    [applyMutation, showNotice]
  );

  const recordAttendance = useCallback(
    (input: Parameters<typeof addDemoAttendanceRecord>[1]) => {
      applyMutation((prev) => ({ nextState: addDemoAttendanceRecord(prev, input) }));
      showNotice(`Logged ${input.method} attendance event (TEST DATA) & updated visit stats.`);
    },
    [applyMutation, showNotice]
  );

  const resolveAttendance = useCallback(
    (recordId: string, status: DemoAttendanceRecord['status'], reason: string) => {
      applyMutation((prev) => ({
        nextState: updateDemoAttendanceOutcome(prev, recordId, status, reason),
      }));
      showNotice(`Updated attendance review status to ${status}.`);
    },
    [applyMutation, showNotice]
  );

  const syncDeviceSimulator = useCallback(
    (deviceId: string) => {
      applyMutation((prev) => ({ nextState: simulateBiometricDeviceSync(prev, deviceId) }));
      showNotice('Simulated biometric device bridge sync (no real hardware commands sent).');
    },
    [applyMutation, showNotice]
  );

  const createInvoice = useCallback(
    (input: Parameters<typeof createDemoInvoice>[1]) => {
      applyMutation((prev) => ({ nextState: createDemoInvoice(prev, input) }));
      showNotice('Created GST demo invoice & synchronized member balance + financial reports.');
    },
    [applyMutation, showNotice]
  );

  const recordPayment = useCallback(
    (params: Parameters<typeof recordSimulatedInvoicePayment>[1]) => {
      applyMutation((prev) => ({ nextState: recordSimulatedInvoicePayment(prev, params) }));
      showNotice(
        `Recorded simulated ₹${params.amountInr.toLocaleString('en-IN')} payment (${params.paymentMethod}); dues & revenue updated.`
      );
    },
    [applyMutation, showNotice]
  );

  const refundInvoice = useCallback(
    (
      invoiceId: string,
      options?: { amountInr?: number; reason?: string; idempotencyKey?: string }
    ) => {
      applyMutation((prev) => ({ nextState: refundDemoInvoice(prev, invoiceId, options) }));
      showNotice('Processed simulated refund & updated Net Collections ledger.');
    },
    [applyMutation, showNotice]
  );

  const removeInvoice = useCallback(
    (invoiceId: string) => {
      applyMutation((prev) => ({ nextState: deleteDemoInvoice(prev, invoiceId) }));
      showNotice('Removed demo invoice & reconciled member balance.');
    },
    [applyMutation, showNotice]
  );

  const createExpense = useCallback(
    (input: ExpenseInput) => {
      applyMutation((prev) => ({ nextState: addDemoExpense(prev, input) }));
      showNotice(`Recorded expense "${input.title}" & updated financial reports.`);
    },
    [applyMutation, showNotice]
  );

  const editExpense = useCallback(
    (expenseId: string, updates: Partial<ExpenseInput>) => {
      applyMutation((prev) => ({ nextState: updateDemoExpense(prev, expenseId, updates) }));
      showNotice('Updated demo expense voucher & P&L totals.');
    },
    [applyMutation, showNotice]
  );

  const markVoucherPaid = useCallback(
    (expenseId: string, paymentMode?: DemoExpense['paymentMode']) => {
      applyMutation((prev) => ({ nextState: markExpensePaid(prev, expenseId, paymentMode) }));
      showNotice('Marked expense Paid; cash profit & historical ledger updated.');
    },
    [applyMutation, showNotice]
  );

  const removeExpense = useCallback(
    (expenseId: string) => {
      applyMutation((prev) => ({ nextState: deleteDemoExpense(prev, expenseId) }));
      showNotice('Deleted demo expense voucher.');
    },
    [applyMutation, showNotice]
  );

  const createVendor = useCallback(
    (input: Omit<DemoVendor, 'id'>) => {
      applyMutation((prev) => ({ nextState: addDemoVendor(prev, input) }));
      showNotice(`Added vendor "${input.name}" to Vendor Directory.`);
    },
    [applyMutation, showNotice]
  );

  const editVendor = useCallback(
    (vendorId: string, updates: Partial<Omit<DemoVendor, 'id'>>) => {
      applyMutation((prev) => ({ nextState: updateDemoVendor(prev, vendorId, updates) }));
      showNotice('Updated vendor details & synced linked expenses.');
    },
    [applyMutation, showNotice]
  );

  const createStaff = useCallback(
    (input: StaffInput) => {
      applyMutation((prev) => ({ nextState: addDemoStaff(prev, input) }));
      showNotice(`Added ${input.isTrainer ? 'trainer' : 'staff member'} "${input.name}" with synced unpaid payroll.`);
    },
    [applyMutation, showNotice]
  );

  const editStaff = useCallback(
    (staffId: string, updates: Parameters<typeof updateDemoStaff>[2]) => {
      applyMutation((prev) => ({ nextState: updateDemoStaff(prev, staffId, updates) }));
      showNotice('Updated staff record; unpaid payroll, classes & trainers automatically synced (paid history untouched).');
    },
    [applyMutation, showNotice]
  );

  const removeStaff = useCallback(
    (staffId: string) => {
      applyMutation((prev) => ({ nextState: deleteDemoStaff(prev, staffId) }));
      showNotice('Removed staff record & waived unpaid draft payroll.');
    },
    [applyMutation, showNotice]
  );

  const createClass = useCallback(
    (input: ClassInput) => {
      applyMutation((prev) => ({ nextState: addDemoClass(prev, input) }));
      showNotice(`Scheduled class "${input.title}" in Demo Sandbox.`);
    },
    [applyMutation, showNotice]
  );

  const editClass = useCallback(
    (classId: string, updates: Partial<ClassInput>) => {
      applyMutation((prev) => ({ nextState: updateDemoClass(prev, classId, updates) }));
      showNotice('Updated class schedule & trainer assignment.');
    },
    [applyMutation, showNotice]
  );

  const bookClassMember = useCallback(
    (classId: string, memberName: string, memberId?: string) => {
      applyMutation((prev) => ({
        nextState: bookMemberInDemoClass(prev, classId, memberName, memberId),
      }));
      showNotice(`Booked ${memberName} into class (capacity synced).`);
    },
    [applyMutation, showNotice]
  );

  const cancelClassBookingMember = useCallback(
    (classId: string, bookingIdOrMemberName: string) => {
      applyMutation((prev) => ({
        nextState: cancelClassBooking(prev, classId, bookingIdOrMemberName),
      }));
      showNotice('Cancelled class booking & freed capacity slot immediately.');
    },
    [applyMutation, showNotice]
  );

  const removeClass = useCallback(
    (classId: string) => {
      applyMutation((prev) => ({ nextState: deleteDemoClass(prev, classId) }));
      showNotice('Deleted class from Demo Sandbox.');
    },
    [applyMutation, showNotice]
  );

  const createPtSession = useCallback(
    (input: Parameters<typeof addDemoPtSession>[1]) => {
      applyMutation((prev) => ({ nextState: addDemoPtSession(prev, input) }));
      showNotice(`Added PT package tracker for ${input.memberName}.`);
    },
    [applyMutation, showNotice]
  );

  const completePtSession = useCallback(
    (ptId: string) => {
      applyMutation((prev) => ({ nextState: incrementDemoPtSession(prev, ptId) }));
      showNotice('Logged +1 completed PT session & updated trainer analytics.');
    },
    [applyMutation, showNotice]
  );

  const createEquipment = useCallback(
    (input: EquipmentInput) => {
      applyMutation((prev) => ({ nextState: addDemoEquipment(prev, input) }));
      showNotice(`Added equipment asset "${input.name}".`);
    },
    [applyMutation, showNotice]
  );

  const editEquipment = useCallback(
    (equipmentId: string, updates: Parameters<typeof updateDemoEquipment>[2]) => {
      applyMutation((prev) => ({ nextState: updateDemoEquipment(prev, equipmentId, updates) }));
      showNotice(
        updates.serviceNote?.trim() && updates.serviceCostInr && updates.serviceCostInr > 0
          ? 'Logged maintenance & automatically generated linked Expense voucher.'
          : 'Updated equipment asset & maintenance log.'
      );
    },
    [applyMutation, showNotice]
  );

  const removeEquipment = useCallback(
    (equipmentId: string) => {
      applyMutation((prev) => ({ nextState: deleteDemoEquipment(prev, equipmentId) }));
      showNotice('Removed equipment asset from Demo Sandbox.');
    },
    [applyMutation, showNotice]
  );

  const createBranch = useCallback(
    (input: BranchInput) => {
      applyMutation((prev) => ({ nextState: addDemoBranch(prev, input) }));
      showNotice(`Created demo branch "${input.shortName}" (${input.code.toUpperCase()}).`);
    },
    [applyMutation, showNotice]
  );

  const editBranch = useCallback(
    (branchId: string, updates: Partial<BranchInput>) => {
      applyMutation((prev) => ({ nextState: updateDemoBranch(prev, branchId, updates) }));
      showNotice('Updated demo branch details & propagated labels across all modules.');
    },
    [applyMutation, showNotice]
  );

  const removeBranch = useCallback(
    (branchId: string) => {
      applyMutation((prev) => ({ nextState: deleteDemoBranch(prev, branchId) }));
      showNotice('Deleted demo branch.');
    },
    [applyMutation, showNotice]
  );

  const createAutomation = useCallback(
    (input: Parameters<typeof addDemoAutomation>[1]) => {
      applyMutation((prev) => ({ nextState: addDemoAutomation(prev, input) }));
      showNotice(`Created simulated automation "${input.name}".`);
    },
    [applyMutation, showNotice]
  );

  const toggleAutomation = useCallback(
    (workflowId: string) => {
      applyMutation((prev) => ({ nextState: toggleDemoAutomationStatus(prev, workflowId) }));
      showNotice('Toggled automation workflow status in Demo Sandbox.');
    },
    [applyMutation, showNotice]
  );

  const simulateAutomationRun = useCallback(
    (workflowId: string) => {
      applyMutation((prev) => ({ nextState: runSimulatedDemoAutomation(prev, workflowId) }));
      showNotice('Simulated WhatsApp automation run logged (NO real message sent).');
    },
    [applyMutation, showNotice]
  );

  const removeAutomation = useCallback(
    (workflowId: string) => {
      applyMutation((prev) => ({ nextState: deleteDemoAutomation(prev, workflowId) }));
      showNotice('Removed automation workflow from Demo Sandbox.');
    },
    [applyMutation, showNotice]
  );

  const saveSettings = useCallback(
    (updates: Partial<DemoGymSettings>) => {
      applyMutation((prev) => ({ nextState: updateDemoSettings(prev, updates) }));
      showNotice('Saved Demo Sandbox settings locally (production tenant settings unaffected).');
    },
    [applyMutation, showNotice]
  );

  return (
    <DemoSandboxContext.Provider
      value={{
        state,
        notice,
        clearNotice,
        resetDemoData,
        createMember,
        editMember,
        archiveMember,
        removeMember,
        runSampleCsvImport,
        createPlan,
        editPlan,
        removePlan,
        executeLifecycle,
        createLead,
        editLead,
        convertLead,
        removeLead,
        recordAttendance,
        resolveAttendance,
        syncDeviceSimulator,
        createInvoice,
        recordPayment,
        refundInvoice,
        removeInvoice,
        createExpense,
        editExpense,
        markVoucherPaid,
        removeExpense,
        createVendor,
        editVendor,
        createStaff,
        editStaff,
        removeStaff,
        createClass,
        editClass,
        bookClassMember,
        cancelClassBookingMember,
        removeClass,
        createPtSession,
        completePtSession,
        createEquipment,
        editEquipment,
        removeEquipment,
        createBranch,
        editBranch,
        removeBranch,
        createAutomation,
        toggleAutomation,
        simulateAutomationRun,
        removeAutomation,
        saveSettings,
      }}
    >
      {children}
    </DemoSandboxContext.Provider>
  );
}

export function useDemoSandbox(): DemoSandboxContextValue {
  const ctx = useContext(DemoSandboxContext);
  if (!ctx) {
    throw new Error('useDemoSandbox must be used inside DemoSandboxProvider.');
  }
  return ctx;
}
