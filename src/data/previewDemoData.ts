/**
 * Isolated Fictional Demo Dataset for Safe Preview Mode:
 * "Apex Iron Athletics" (DEMO DATA / TEST DATA ONLY)
 * Never connected to production Firestore tenant records.
 */

import {
  computeReconciledSummary,
  type FullReconcilableDataset,
  type ReconciledFinancialSummary,
} from '../domain/syncEngine.ts';

export type DemoBranchId = 'ALL' | string;

export interface DemoBranch {
  id: string;
  name: string;
  shortName: string;
  code: string;
  location: string;
  city: string;
  managerName: string;
  managerPhone: string;
  openingHours: string;
  squareFeet: number;
}

export interface DemoMembershipPlan {
  id: string;
  name: string;
  category:
    | 'Daily'
    | 'Weekly'
    | 'Monthly'
    | 'Quarterly'
    | 'Half-Yearly'
    | 'Annual'
    | 'Custom'
    | 'Session-Based'
    | 'Family'
    | 'Corporate'
    | 'Personal Training';
  durationLabel: string;
  durationDays: number;
  priceInr: number;
  gstIncluded: boolean;
  accessScope: string;
  activeSubscribers: number;
  description: string;
  status?: 'Active' | 'Archived';
  isArchived?: boolean;
}

export type DemoMemberStatus = 'Active' | 'Expiring Soon' | 'Expired' | 'Frozen' | 'Cancelled';

export interface DemoMember {
  id: string;
  memberCode: string;
  fullName: string;
  initials: string;
  mobile: string;
  email: string;
  gender: 'Male' | 'Female';
  dateOfBirth: string;
  branchId: string;
  branchName: string;
  planId: string;
  planName: string;
  planAmountInr: number;
  joiningDate: string;
  startDate: string;
  expiryDate: string;
  status: DemoMemberStatus;
  emergencyContactName: string;
  emergencyContactPhone: string;
  address: string;
  bloodGroup: string;
  fitnessGoal: string;
  paidAmountInr: number;
  pendingDueInr: number;
  lastCheckIn: string;
  totalVisits30d: number;
  notes: string[];
  documents: Array<{ name: string; type: string; uploadedAt: string }>;
  isArchived?: boolean;
  archivedAt?: string;
  convertedFromLeadId?: string;
  assignedTrainerId?: string;
}

export type DemoLeadStage =
  | 'New'
  | 'Contacted'
  | 'Interested'
  | 'Trial Scheduled'
  | 'Trial Completed'
  | 'Negotiation'
  | 'Converted'
  | 'Lost';

export interface DemoLead {
  id: string;
  name: string;
  phone: string;
  email: string;
  branchId: string;
  branchName: string;
  source: 'Walk-in' | 'Instagram' | 'Google Maps' | 'Member Referral' | 'Website';
  interestedPlan: string;
  interestedPlanId?: string;
  status: DemoLeadStage;
  followUpDate: string;
  assignedStaff: string;
  assignedStaffId?: string;
  trialBookingDate?: string;
  trialStatus?: 'None' | 'Scheduled' | 'Completed';
  convertedMemberId?: string;
  convertedAt?: string;
  notes: string;
  activities: Array<{ date: string; summary: string; actor: string }>;
}

export interface DemoAttendanceRecord {
  id: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  branchId: string;
  branchName: string;
  date: string;
  entryTime: string;
  exitTime: string;
  method: 'Biometric' | 'Face Recognition' | 'RFID' | 'QR' | 'Manual';
  status: 'Allowed' | 'Denied' | 'Review Required';
  reason: string;
  deviceName: string;
  dataLabel: 'TEST DATA';
}

export interface DemoBiometricDevice {
  id: string;
  name: string;
  vendor: 'ZKTeco' | 'eSSL' | 'Matrix COSEC';
  model: string;
  firmware: string;
  protocol: string;
  branchId: string;
  branchName: string;
  mode: 'SIMULATOR (TEST DATA)';
  lastSync: string;
  pendingQueue: number;
  status: 'Simulated Online' | 'Simulated Attention';
}

export interface DemoPaymentTransaction {
  id: string;
  invoiceId: string;
  memberId: string;
  branchId: string;
  type: 'PAYMENT' | 'REFUND' | 'ADJUSTMENT';
  amountInr: number;
  method: DemoInvoice['paymentMethod'];
  date: string;
  referenceNo: string;
  status: 'Settled' | 'Reversed';
  note: string;
}

export interface DemoInvoice {
  id: string;
  invoiceNumber: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  branchId: string;
  branchName: string;
  planName: string;
  issueDate: string;
  subtotalInr: number;
  gstInr: number;
  totalAmountInr: number;
  amountPaidInr: number;
  pendingDueInr: number;
  refundedInr: number;
  paymentMethod: 'UPI' | 'Card' | 'Cash' | 'Online (Razorpay Preview)' | 'Mixed';
  status: 'Paid' | 'Partial' | 'Pending' | 'Refunded';
  isVoid?: boolean;
  transactions?: DemoPaymentTransaction[];
}

export interface DemoVendor {
  id: string;
  name: string;
  category:
    | 'Rent'
    | 'Electricity'
    | 'Equipment'
    | 'Maintenance'
    | 'Marketing'
    | 'Vendor Payments'
    | 'Salaries';
  phone: string;
  email: string;
  gstin?: string;
  branchId: string;
  paymentTerms: string;
  status: 'Active' | 'Inactive';
}

export interface DemoExpense {
  id: string;
  voucherNo: string;
  title: string;
  category:
    | 'Rent'
    | 'Electricity'
    | 'Salaries'
    | 'Equipment'
    | 'Maintenance'
    | 'Marketing'
    | 'Vendor Payments';
  vendor: string;
  vendorId?: string;
  branchId: string;
  branchName: string;
  date: string;
  amountInr: number;
  paymentMode: 'Bank Transfer' | 'UPI' | 'Card' | 'Cash';
  status: 'Recorded' | 'Recurring';
  paymentStatus?: 'Paid' | 'Unpaid';
  staffId?: string;
  equipmentId?: string;
  serviceRecordId?: string;
  payPeriod?: string;
  adjustmentNote?: string;
}

export interface DemoSalaryChangeEntry {
  id: string;
  date: string;
  previousSalaryInr: number;
  newSalaryInr: number;
  reason: string;
  actor: string;
}

export interface DemoStaff {
  id: string;
  empCode: string;
  name: string;
  designation: string;
  isTrainer: boolean;
  specialization?: string;
  branchId: string;
  branchName: string;
  joiningDate: string;
  phone: string;
  email: string;
  monthlySalaryPreviewInr: number;
  attendanceDaysThisMonth: number;
  leavesTaken: number;
  activePtClients?: number;
  rating?: number;
  status?: 'Active' | 'On Leave' | 'Inactive';
  salaryHistory?: DemoSalaryChangeEntry[];
}

export interface DemoClassBooking {
  id: string;
  memberId: string;
  memberName: string;
  status: 'Confirmed' | 'Cancelled';
  bookedAt: string;
}

export interface DemoGymClass {
  id: string;
  title: string;
  category: 'Yoga' | 'Zumba' | 'Strength Training' | 'Cardio' | 'Group Class';
  trainerId?: string;
  trainerName: string;
  branchId: string;
  branchName: string;
  daySchedule: string;
  timeSlot: string;
  capacity: number;
  bookedCount: number;
  bookedMembers: string[];
  bookings?: DemoClassBooking[];
}

export interface DemoPtSession {
  id: string;
  memberId?: string;
  memberName: string;
  trainerId?: string;
  trainerName: string;
  packageName: string;
  branchId: string;
  completedSessions: number;
  totalSessions: number;
  lastSessionDate: string;
  nextSessionDate: string;
}

export interface DemoEquipmentServiceEntry {
  id?: string;
  date: string;
  note: string;
  costInr: number;
  vendorId?: string;
  expenseId?: string;
}

export interface DemoEquipment {
  id: string;
  assetTag: string;
  name: string;
  category: 'Strength' | 'Cardio' | 'Free Weights' | 'Functional' | 'Recovery';
  brand: string;
  branchId: string;
  branchName: string;
  purchaseDate: string;
  warrantyUntil: string;
  condition: 'Excellent' | 'Good' | 'Fair';
  status: 'Operational' | 'Maintenance Due' | 'Under Service';
  nextMaintenanceDate: string;
  serviceHistory: DemoEquipmentServiceEntry[];
  isArchived?: boolean;
}

export interface DemoAutomationWorkflow {
  id: string;
  name: string;
  trigger: string;
  conditions: string;
  channel: 'WhatsApp Business (Preview)' | 'SMS / Email';
  templateName: string;
  templateStatus: 'Approved (Demo)' | 'Pending Review';
  status: 'Active (Simulated)' | 'Paused';
  optInMembers: number;
  optedOutCount: number;
  lastRun: string;
  executions30d: number;
}

// =============================================================================
// 1. TWO BRANCHES
// =============================================================================

export const DEMO_BRANCHES: DemoBranch[] = [
  {
    id: 'branch_indiranagar',
    name: 'Apex Iron Athletics — Indiranagar Flagship',
    shortName: 'Indiranagar',
    code: 'BLR-IND',
    location: '100 Feet Road, HAL 2nd Stage, Indiranagar',
    city: 'Bengaluru',
    managerName: 'Vikramaditya Rao',
    managerPhone: '+91 98450 11201',
    openingHours: '05:30 AM – 10:30 PM',
    squareFeet: 8400,
  },
  {
    id: 'branch_koramangala',
    name: 'Apex Iron Athletics — Koramangala Studio',
    shortName: 'Koramangala',
    code: 'BLR-KOR',
    location: '80 Feet Road, 4th Block, Koramangala',
    city: 'Bengaluru',
    managerName: 'Neha Kulkarni',
    managerPhone: '+91 98450 22408',
    openingHours: '06:00 AM – 10:00 PM',
    squareFeet: 5200,
  },
];

// =============================================================================
// 2. TWELVE MEMBERSHIP PLANS
// =============================================================================

export const DEMO_MEMBERSHIP_PLANS: DemoMembershipPlan[] = [
  { id: 'plan_01', name: 'Day Pass Trial', category: 'Daily', durationLabel: '1 Day', durationDays: 1, priceInr: 499, gstIncluded: true, accessScope: 'Single Branch', activeSubscribers: 1, description: 'Single-day floor, cardio, and locker access.' },
  { id: 'plan_02', name: 'Weekly Visitor Pass', category: 'Weekly', durationLabel: '7 Days', durationDays: 7, priceInr: 1499, gstIncluded: true, accessScope: 'Single Branch', activeSubscribers: 1, description: 'Ideal for travelers staying in Bengaluru for a week.' },
  { id: 'plan_03', name: 'Monthly All-Access', category: 'Monthly', durationLabel: '30 Days', durationDays: 30, priceInr: 3200, gstIncluded: true, accessScope: 'Single Branch', activeSubscribers: 9, description: 'Full gym floor, cardio deck, and locker access.' },
  { id: 'plan_04', name: 'Quarterly Strength', category: 'Quarterly', durationLabel: '90 Days', durationDays: 90, priceInr: 8400, gstIncluded: true, accessScope: 'Single Branch', activeSubscribers: 10, description: '3-month strength & conditioning membership with 1 assessment.' },
  { id: 'plan_05', name: 'Half-Yearly Transformation', category: 'Half-Yearly', durationLabel: '180 Days', durationDays: 180, priceInr: 14800, gstIncluded: true, accessScope: 'All Branches', activeSubscribers: 8, description: '6-month multi-branch access + monthly InBody scan.' },
  { id: 'plan_06', name: 'Annual Iron Elite', category: 'Annual', durationLabel: '365 Days', durationDays: 365, priceInr: 24500, gstIncluded: true, accessScope: 'All Branches', activeSubscribers: 11, description: '12-month flagship access, group classes & 2 freeze credits.' },
  { id: 'plan_07', name: 'Custom 45-Day Prep', category: 'Custom', durationLabel: '45 Days', durationDays: 45, priceInr: 4500, gstIncluded: true, accessScope: 'Single Branch', activeSubscribers: 2, description: 'Short-term customized conditioning block.' },
  { id: 'plan_08', name: '20-Session Flex Pack', category: 'Session-Based', durationLabel: '20 Sessions / 90d', durationDays: 90, priceInr: 6800, gstIncluded: true, accessScope: 'All Branches', activeSubscribers: 2, description: 'Deducts 1 credit per biometric check-in.' },
  { id: 'plan_09', name: 'Family Duo Annual', category: 'Family', durationLabel: '365 Days', durationDays: 365, priceInr: 42000, gstIncluded: true, accessScope: 'All Branches', activeSubscribers: 2, description: 'Annual dual membership for spouses or family members.' },
  { id: 'plan_10', name: 'Corporate Wellness Pack', category: 'Corporate', durationLabel: '180 Days', durationDays: 180, priceInr: 12500, gstIncluded: true, accessScope: 'All Branches', activeSubscribers: 2, description: 'Subsidized corporate partner tier with GST invoice.' },
  { id: 'plan_11', name: 'PT 12-Session Starter', category: 'Personal Training', durationLabel: '60 Days · 12 PT', durationDays: 60, priceInr: 14400, gstIncluded: true, accessScope: 'Assigned Trainer', activeSubscribers: 1, description: '1-on-1 coaching package with dedicated certified trainer.' },
  { id: 'plan_12', name: 'PT 24-Session Pro', category: 'Personal Training', durationLabel: '90 Days · 24 PT', durationDays: 90, priceInr: 26400, gstIncluded: true, accessScope: 'Assigned Trainer', activeSubscribers: 1, description: 'Comprehensive 24-session strength & nutrition coaching.' },
];

// =============================================================================
// 3. FIFTY DEMO MEMBERS (Deterministic, Realistic Indian Roster)
// =============================================================================

const MEMBER_NAMES: Array<[string, 'Male' | 'Female']> = [
  ['Aarav Mehta', 'Male'],
  ['Priya Nair', 'Female'],
  ['Rohan Deshmukh', 'Male'],
  ['Kavya Sharma', 'Female'],
  ['Siddharth Iyer', 'Male'],
  ['Ananya Reddy', 'Female'],
  ['Karan Malhotra', 'Male'],
  ['Meera Krishnan', 'Female'],
  ['Arjun Chatterjee', 'Male'],
  ['Divya Menon', 'Female'],
  ['Nikhil Joshi', 'Male'],
  ['Sneha Kulkarni', 'Female'],
  ['Rahul Verma', 'Male'],
  ['Ishita Bansal', 'Female'],
  ['Aditya Rao', 'Male'],
  ['Pooja Hegde', 'Female'],
  ['Varun Kapoor', 'Male'],
  ['Shreya Bhat', 'Female'],
  ['Pranav Gokhale', 'Male'],
  ['Tanvi Patil', 'Female'],
  ['Manish Tiwari', 'Male'],
  ['Ritu Agarwal', 'Female'],
  ['Deepak Choudhary', 'Male'],
  ['Nandini Subramanian', 'Female'],
  ['Harshvardhan Singh', 'Male'],
  ['Aditi Kulkarni', 'Female'],
  ['Gaurav Saxena', 'Male'],
  ['Sanya Mirza-Khan', 'Female'],
  ['Vivek Shetty', 'Male'],
  ['Bhavna Gowda', 'Female'],
  ['Kunal Parekh', 'Male'],
  ['Niharika Sen', 'Female'],
  ['Saurabh Mishra', 'Male'],
  ['Swati Deshpande', 'Female'],
  ['Abhishek Jain', 'Male'],
  ['Kritika Arora', 'Female'],
  ['Tarun Bhatia', 'Male'],
  ['Madhuri Kamath', 'Female'],
  ['Yashwant Kulkarni', 'Male'],
  ['Pallavi Venkatesh', 'Female'],
  ['Sameer Shaikh', 'Male'],
  ['Zoya Merchant', 'Female'],
  ['Rajeshwar Pillai', 'Male'],
  ['Anjali Nambiar', 'Female'],
  ['Devansh Trivedi', 'Male'],
  ['Lavanya Sundaram', 'Female'],
  ['Tejas Kulkarni', 'Male'],
  ['Rashmi Pai', 'Female'],
  ['Omkar Pawar', 'Male'],
  ['Simran Gill', 'Female'],
];

const BLOOD_GROUPS = ['O+', 'A+', 'B+', 'AB+', 'O-', 'A-'];
const FITNESS_GOALS = ['Strength & Hypertrophy', 'Fat Loss & Conditioning', 'Athletic Mobility', 'General Wellness', 'Marathon Prep'];

// Assign realistic statuses across 50 members: 34 Active, 6 Expiring Soon, 5 Expired, 3 Frozen, 2 Cancelled
function statusForIndex(idx: number): DemoMemberStatus {
  if (idx < 34) return 'Active';
  if (idx < 40) return 'Expiring Soon';
  if (idx < 45) return 'Expired';
  if (idx < 48) return 'Frozen';
  return 'Cancelled';
}

const PLAN_DISTRIBUTION = [
  'plan_06', 'plan_04', 'plan_03', 'plan_05', 'plan_06',
  'plan_04', 'plan_03', 'plan_05', 'plan_06', 'plan_04',
  'plan_03', 'plan_06', 'plan_05', 'plan_04', 'plan_09',
  'plan_03', 'plan_06', 'plan_04', 'plan_05', 'plan_10',
  'plan_06', 'plan_04', 'plan_03', 'plan_05', 'plan_06',
  'plan_07', 'plan_04', 'plan_03', 'plan_05', 'plan_06',
  'plan_08', 'plan_04', 'plan_03', 'plan_06', 'plan_12',
  'plan_05', 'plan_04', 'plan_06', 'plan_03', 'plan_11',
  'plan_05', 'plan_04', 'plan_03', 'plan_07', 'plan_08',
  'plan_06', 'plan_09', 'plan_10', 'plan_01', 'plan_02',
];

export const DEMO_MEMBERS: DemoMember[] = MEMBER_NAMES.map(([fullName, gender], idx) => {
  const num = 1001 + idx;
  const branch = idx % 5 === 1 || idx % 5 === 3 ? DEMO_BRANCHES[1] : DEMO_BRANCHES[0];
  const planId = PLAN_DISTRIBUTION[idx];
  const plan = DEMO_MEMBERSHIP_PLANS.find((p) => p.id === planId) || DEMO_MEMBERSHIP_PLANS[2];
  const status = statusForIndex(idx);
  const parts = fullName.split(' ');
  const initials = `${parts[0][0]}${parts[1]?.[0] || ''}`.toUpperCase();

  const joinMonth = String(((idx % 9) + 1)).padStart(2, '0');
  const joinDay = String(((idx * 3) % 26) + 1).padStart(2, '0');
  const joiningDate = `2026-${joinMonth}-${joinDay}`;

  let expiryDate = '2027-03-18';
  if (status === 'Expiring Soon') expiryDate = `2026-12-${String(12 + (idx % 12)).padStart(2, '0')}`;
  else if (status === 'Expired') expiryDate = `2026-11-${String(10 + (idx % 15)).padStart(2, '0')}`;
  else if (status === 'Frozen') expiryDate = '2027-02-05';
  else if (status === 'Cancelled') expiryDate = '2026-10-28';

  const hasDue = idx % 7 === 1 || idx % 11 === 2;
  const pendingDueInr = hasDue ? (idx % 2 === 0 ? 3200 : 4500) : 0;
  const paidAmountInr = Math.max(0, plan.priceInr - pendingDueInr);

  return {
    id: `demo_member_${num}`,
    memberCode: `GYM-${num}`,
    fullName,
    initials,
    mobile: `+91 98${String(100 + idx).padStart(3, '0')} ${String(41000 + idx * 17).slice(0, 5)}`,
    email: `${parts[0].toLowerCase()}.${parts[1]?.toLowerCase() || 'member'}@demo.gymos.local`,
    gender,
    dateOfBirth: `199${idx % 9}-${String(((idx % 11) + 1)).padStart(2, '0')}-${String(((idx % 25) + 1)).padStart(2, '0')}`,
    branchId: branch.id,
    branchName: branch.shortName,
    planId: plan.id,
    planName: plan.name,
    planAmountInr: plan.priceInr,
    joiningDate,
    startDate: joiningDate,
    expiryDate,
    status,
    emergencyContactName: `${parts[1] || 'Family'} Contact`,
    emergencyContactPhone: `+91 97${String(200 + idx).padStart(3, '0')} ${String(52000 + idx * 13).slice(0, 5)}`,
    address: `${12 + idx}, ${branch.shortName} Residency Layout, Bengaluru`,
    bloodGroup: BLOOD_GROUPS[idx % BLOOD_GROUPS.length],
    fitnessGoal: FITNESS_GOALS[idx % FITNESS_GOALS.length],
    paidAmountInr,
    pendingDueInr,
    lastCheckIn: status === 'Expired' || status === 'Cancelled' ? '2026-11-18 07:12 AM' : `2026-12-09 0${6 + (idx % 3)}:${String((idx * 7) % 50 + 10)} AM`,
    totalVisits30d: status === 'Active' ? 14 + (idx % 12) : status === 'Expiring Soon' ? 11 : 2,
    notes: [
      `Onboarded on ${plan.name} (${branch.shortName}).`,
      hasDue ? `Pending balance of ₹${pendingDueInr.toLocaleString('en-IN')} flagged for reminder.` : 'Account settled in full.',
    ],
    documents: [
      { name: 'PAR-Q_Health_Waiver.pdf', type: 'Health Consent', uploadedAt: joiningDate },
      { name: 'ID_Verification_Mask.pdf', type: 'KYC Summary', uploadedAt: joiningDate },
    ],
  };
});

// =============================================================================
// 4. TWENTY LEADS
// =============================================================================

const LEAD_CONFIGS: Array<[string, DemoLeadStage, DemoLead['source'], string]> = [
  ['Raghavendra Rao', 'New', 'Instagram', 'Monthly All-Access'],
  ['Meenakshi Sundaram', 'New', 'Walk-in', 'Quarterly Strength'],
  ['Kabir Bedi-Nair', 'New', 'Google Maps', 'Annual Iron Elite'],
  ['Sonalika Sen', 'Contacted', 'Website', 'Half-Yearly Transformation'],
  ['Prateek Bansal', 'Contacted', 'Member Referral', 'PT 12-Session Starter'],
  ['Nidhi Chawla', 'Contacted', 'Instagram', 'Monthly All-Access'],
  ['Akhil Varghese', 'Interested', 'Walk-in', 'Quarterly Strength'],
  ['Tanya Srivastava', 'Interested', 'Google Maps', 'Annual Iron Elite'],
  ['Vikrant Salvi', 'Interested', 'Member Referral', 'Corporate Wellness Pack'],
  ['Ishaan Malhotra', 'Trial Scheduled', 'Instagram', 'PT 24-Session Pro'],
  ['Drishti Kapoor', 'Trial Scheduled', 'Walk-in', 'Half-Yearly Transformation'],
  ['Chaitanya Hegde', 'Trial Scheduled', 'Website', 'Monthly All-Access'],
  ['Shraddha Joshi', 'Trial Completed', 'Google Maps', 'Annual Iron Elite'],
  ['Suhas Kamath', 'Trial Completed', 'Member Referral', 'Quarterly Strength'],
  ['Mitali Deshpande', 'Negotiation', 'Walk-in', 'Family Duo Annual'],
  ['Kshitij Verma', 'Negotiation', 'Instagram', 'Half-Yearly Transformation'],
  ['Roshni Shetty', 'Converted', 'Member Referral', 'Annual Iron Elite'],
  ['Manav Kulkarni', 'Converted', 'Walk-in', 'Quarterly Strength'],
  ['Devika Nair', 'Converted', 'Google Maps', 'Monthly All-Access'],
  ['Sameer Malhotra', 'Lost', 'Instagram', 'Monthly All-Access'],
];

export const DEMO_LEADS: DemoLead[] = LEAD_CONFIGS.map(([name, status, source, interestedPlan], idx) => {
  const branch = idx % 3 === 1 ? DEMO_BRANCHES[1] : DEMO_BRANCHES[0];
  const staffList = [
    { id: 'st_01', name: 'Vikramaditya Rao' },
    { id: 'st_02', name: 'Neha Kulkarni' },
    { id: 'st_03', name: 'Coach Arjun Nair' },
    { id: 'st_04', name: 'Coach Diya Menon' },
  ];
  const assigned = staffList[idx % staffList.length];
  const planMatch = DEMO_MEMBERSHIP_PLANS.find((p) => p.name === interestedPlan);
  return {
    id: `lead_${idx + 1}`,
    name,
    phone: `+91 99${String(310 + idx).padStart(3, '0')} ${String(61000 + idx * 23).slice(0, 5)}`,
    email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@demo.lead.local`,
    branchId: branch.id,
    branchName: branch.shortName,
    source,
    interestedPlan,
    interestedPlanId: planMatch?.id,
    status,
    followUpDate: `2026-12-${String(9 + (idx % 6)).padStart(2, '0')}`,
    assignedStaff: assigned.name,
    assignedStaffId: assigned.id,
    trialBookingDate:
      status === 'Trial Scheduled' || status === 'Trial Completed'
        ? `2026-12-${String(8 + (idx % 4)).padStart(2, '0')} 07:00 AM`
        : undefined,
    trialStatus:
      status === 'Trial Completed'
        ? 'Completed'
        : status === 'Trial Scheduled'
        ? 'Scheduled'
        : 'None',
    notes:
      status === 'Lost'
        ? 'Preferred morning slot at 6 AM was full; keep for January batch follow-up.'
        : `Interested in ${interestedPlan} at ${branch.shortName}.`,
    activities: [
      { date: '2026-12-07', summary: `Inquiry received via ${source}.`, actor: 'System' },
      { date: '2026-12-08', summary: `Follow-up call logged by ${assigned.name}.`, actor: assigned.name },
    ],
  };
});

// =============================================================================
// 5. THIRTY ATTENDANCE RECORDS + BIOMETRIC DEVICES (LABELLED TEST DATA)
// =============================================================================

export const DEMO_BIOMETRIC_DEVICES: DemoBiometricDevice[] = [
  {
    id: 'dev_01',
    name: 'Indiranagar Turnstile Bio-01',
    vendor: 'ZKTeco',
    model: 'SpeedFace-V5L[P]',
    firmware: 'ZAM170-NF-2.4.1',
    protocol: 'ADMS / HTTP Push (Simulated)',
    branchId: 'branch_indiranagar',
    branchName: 'Indiranagar',
    mode: 'SIMULATOR (TEST DATA)',
    lastSync: '2026-12-09 08:42:10 IST',
    pendingQueue: 0,
    status: 'Simulated Online',
  },
  {
    id: 'dev_02',
    name: 'Indiranagar Reception Bio-02',
    vendor: 'eSSL',
    model: 'X990 Bio-ID',
    firmware: 'Ver 6.60',
    protocol: 'LAN Device Bridge TCP Pull (Simulated)',
    branchId: 'branch_indiranagar',
    branchName: 'Indiranagar',
    mode: 'SIMULATOR (TEST DATA)',
    lastSync: '2026-12-09 08:40:02 IST',
    pendingQueue: 0,
    status: 'Simulated Online',
  },
  {
    id: 'dev_03',
    name: 'Koramangala Entry Door-01',
    vendor: 'Matrix COSEC',
    model: 'COSEC ARGO FACE',
    firmware: 'V2R3.02',
    protocol: 'Middleware API (Simulated)',
    branchId: 'branch_koramangala',
    branchName: 'Koramangala',
    mode: 'SIMULATOR (TEST DATA)',
    lastSync: '2026-12-09 08:35:45 IST',
    pendingQueue: 1,
    status: 'Simulated Attention',
  },
];

const ATTENDANCE_METHODS: DemoAttendanceRecord['method'][] = [
  'Biometric',
  'Face Recognition',
  'QR',
  'RFID',
  'Manual',
];

export const DEMO_ATTENDANCE_RECORDS: DemoAttendanceRecord[] = Array.from({ length: 30 }, (_, idx) => {
  const member = DEMO_MEMBERS[idx < 25 ? idx : idx + 15]; // Includes Active, Expired, Frozen members
  const method = ATTENDANCE_METHODS[idx % ATTENDANCE_METHODS.length];
  let status: DemoAttendanceRecord['status'] = 'Allowed';
  let reason = 'Active membership verified';
  if (member.status === 'Expired') {
    status = 'Denied';
    reason = 'Membership expired — renewal required (event preserved)';
  } else if (member.status === 'Frozen') {
    status = 'Denied';
    reason = 'Membership currently frozen (event preserved)';
  } else if (idx === 17) {
    status = 'Review Required';
    reason = 'Duplicate punch within 3 minutes — held for reception review';
  }
  const hour = 6 + (idx % 4);
  const min = String((idx * 9) % 55).padStart(2, '0');
  const exitHour = hour + 1;
  const device =
    member.branchId === 'branch_koramangala'
      ? DEMO_BIOMETRIC_DEVICES[2]
      : DEMO_BIOMETRIC_DEVICES[idx % 2];

  return {
    id: `att_${idx + 1}`,
    memberId: member.id,
    memberCode: member.memberCode,
    memberName: member.fullName,
    branchId: member.branchId,
    branchName: member.branchName,
    date: '2026-12-09',
    entryTime: `0${hour}:${min} AM`,
    exitTime: status === 'Allowed' ? `0${exitHour}:${min} AM` : '—',
    method,
    status,
    reason,
    deviceName: method === 'QR' || method === 'Manual' ? 'Front Desk / App QR' : device.name,
    dataLabel: 'TEST DATA',
  };
});

// =============================================================================
// 6. TWENTY INVOICES (Reconciled Financial Data)
// =============================================================================

export const DEMO_INVOICES: DemoInvoice[] = DEMO_MEMBERS.slice(0, 20).map((m, idx) => {
  const totalAmountInr = m.planAmountInr;
  const subtotalInr = Math.round(totalAmountInr / 1.18);
  const gstInr = totalAmountInr - subtotalInr;
  let status: DemoInvoice['status'] = 'Paid';
  let amountPaidInr = totalAmountInr;
  let pendingDueInr = 0;
  let refundedInr = 0;

  if (m.pendingDueInr > 0) {
    status = 'Partial';
    pendingDueInr = m.pendingDueInr;
    amountPaidInr = Math.max(0, totalAmountInr - pendingDueInr);
  } else if (idx === 14) {
    status = 'Pending';
    amountPaidInr = 0;
    pendingDueInr = totalAmountInr;
  } else if (idx === 19) {
    status = 'Refunded';
    amountPaidInr = 0;
    pendingDueInr = 0;
    refundedInr = totalAmountInr;
  }

  const methods: DemoInvoice['paymentMethod'][] = [
    'UPI',
    'Card',
    'Online (Razorpay Preview)',
    'Cash',
    'Mixed',
  ];
  const method = methods[idx % methods.length];
  const invId = `inv_${idx + 1}`;
  const invNum = `INV-2026-${String(201 + idx)}`;
  const issueDate = `2026-12-${String((idx % 9) + 1).padStart(2, '0')}`;
  const transactions: DemoPaymentTransaction[] = [];
  if (amountPaidInr > 0) {
    transactions.push({
      id: `tx_${invId}_pay`,
      invoiceId: invId,
      memberId: m.id,
      branchId: m.branchId,
      type: 'PAYMENT',
      amountInr: amountPaidInr,
      method,
      date: issueDate,
      referenceNo: `${invNum}-P1`,
      status: 'Settled',
      note: `${m.planName} initial settlement`,
    });
  } else if (refundedInr > 0) {
    transactions.push(
      {
        id: `tx_${invId}_pay`,
        invoiceId: invId,
        memberId: m.id,
        branchId: m.branchId,
        type: 'PAYMENT',
        amountInr: refundedInr,
        method,
        date: issueDate,
        referenceNo: `${invNum}-P1`,
        status: 'Settled',
        note: `${m.planName} payment`,
      },
      {
        id: `tx_${invId}_ref`,
        invoiceId: invId,
        memberId: m.id,
        branchId: m.branchId,
        type: 'REFUND',
        amountInr: refundedInr,
        method,
        date: issueDate,
        referenceNo: `${invNum}-R1`,
        status: 'Settled',
        note: 'Full simulated refund issued',
      }
    );
  }

  return {
    id: invId,
    invoiceNumber: invNum,
    memberId: m.id,
    memberCode: m.memberCode,
    memberName: m.fullName,
    branchId: m.branchId,
    branchName: m.branchName,
    planName: m.planName,
    issueDate,
    subtotalInr,
    gstInr,
    totalAmountInr,
    amountPaidInr,
    pendingDueInr,
    refundedInr,
    paymentMethod: method,
    status,
    transactions,
  };
});

// =============================================================================
// 7. VENDOR DIRECTORY & FIFTEEN EXPENSE RECORDS
// =============================================================================

export const DEMO_VENDORS: DemoVendor[] = [
  { id: 'ven_01', name: 'Prestige Commercial Estates', category: 'Rent', phone: '+91 80 2500 1100', email: 'billing@prestige-demo.local', gstin: '29AABCP1234A1Z1', branchId: 'branch_indiranagar', paymentTerms: 'Monthly 1st', status: 'Active' },
  { id: 'ven_02', name: 'Brigade Arcade Trust', category: 'Rent', phone: '+91 80 2600 2200', email: 'lease@brigade-demo.local', gstin: '29AABCB2345B1Z2', branchId: 'branch_koramangala', paymentTerms: 'Monthly 1st', status: 'Active' },
  { id: 'ven_03', name: 'BESCOM Bengaluru', category: 'Electricity', phone: '1912', email: 'ebill@bescom-demo.local', branchId: 'branch_indiranagar', paymentTerms: 'Net 15', status: 'Active' },
  { id: 'ven_04', name: 'FitServe India Pvt Ltd', category: 'Maintenance', phone: '+91 98450 77881', email: 'service@fitserve-demo.local', gstin: '29AABCF5678C1Z3', branchId: 'branch_indiranagar', paymentTerms: 'On Service', status: 'Active' },
  { id: 'ven_05', name: 'Jerai Fitness Supply', category: 'Equipment', phone: '+91 22 4000 3311', email: 'orders@jerai-demo.local', gstin: '27AABCJ6789D1Z4', branchId: 'branch_indiranagar', paymentTerms: 'Net 30', status: 'Active' },
  { id: 'ven_06', name: 'CleanPro Facility Services', category: 'Vendor Payments', phone: '+91 98451 66552', email: 'accounts@cleanpro-demo.local', branchId: 'branch_koramangala', paymentTerms: 'Monthly 5th', status: 'Active' },
];

export const DEMO_EXPENSES: DemoExpense[] = [
  { id: 'exp_01', voucherNo: 'EXP-1201', title: 'Indiranagar Floor Lease Rent', category: 'Rent', vendor: 'Prestige Commercial Estates', vendorId: 'ven_01', branchId: 'branch_indiranagar', branchName: 'Indiranagar', date: '2026-12-01', amountInr: 145000, paymentMode: 'Bank Transfer', status: 'Recurring', paymentStatus: 'Paid' },
  { id: 'exp_02', voucherNo: 'EXP-1202', title: 'Koramangala Studio Lease Rent', category: 'Rent', vendor: 'Brigade Arcade Trust', vendorId: 'ven_02', branchId: 'branch_koramangala', branchName: 'Koramangala', date: '2026-12-01', amountInr: 92000, paymentMode: 'Bank Transfer', status: 'Recurring', paymentStatus: 'Paid' },
  { id: 'exp_03', voucherNo: 'EXP-1203', title: 'Trainer & Front Desk Payroll (Indiranagar — Settled)', category: 'Salaries', vendor: 'Internal Payroll', branchId: 'branch_indiranagar', branchName: 'Indiranagar', date: '2026-12-02', amountInr: 168000, paymentMode: 'Bank Transfer', status: 'Recurring', paymentStatus: 'Paid', payPeriod: '2026-11' },
  { id: 'exp_04', voucherNo: 'EXP-1204', title: 'Trainer & Front Desk Payroll (Koramangala — Settled)', category: 'Salaries', vendor: 'Internal Payroll', branchId: 'branch_koramangala', branchName: 'Koramangala', date: '2026-12-02', amountInr: 112000, paymentMode: 'Bank Transfer', status: 'Recurring', paymentStatus: 'Paid', payPeriod: '2026-11' },
  { id: 'exp_05', voucherNo: 'EXP-1205', title: 'BESCOM Commercial Power Bill', category: 'Electricity', vendor: 'BESCOM Bengaluru', vendorId: 'ven_03', branchId: 'branch_indiranagar', branchName: 'Indiranagar', date: '2026-12-03', amountInr: 28400, paymentMode: 'UPI', status: 'Recurring', paymentStatus: 'Paid' },
  { id: 'exp_06', voucherNo: 'EXP-1206', title: 'BESCOM Studio Power Bill', category: 'Electricity', vendor: 'BESCOM Bengaluru', vendorId: 'ven_03', branchId: 'branch_koramangala', branchName: 'Koramangala', date: '2026-12-03', amountInr: 19600, paymentMode: 'UPI', status: 'Recurring', paymentStatus: 'Paid' },
  { id: 'exp_07', voucherNo: 'EXP-1207', title: 'Treadmill Belt & Roller Servicing', category: 'Maintenance', vendor: 'FitServe India Pvt Ltd', vendorId: 'ven_04', branchId: 'branch_indiranagar', branchName: 'Indiranagar', date: '2026-12-04', amountInr: 11500, paymentMode: 'UPI', status: 'Recorded', paymentStatus: 'Paid', equipmentId: 'eq_03' },
  { id: 'exp_08', voucherNo: 'EXP-1208', title: 'Olympic Bumper Plate Pair (20kg x 4)', category: 'Equipment', vendor: 'Jerai Fitness Supply', vendorId: 'ven_05', branchId: 'branch_indiranagar', branchName: 'Indiranagar', date: '2026-12-05', amountInr: 24800, paymentMode: 'Bank Transfer', status: 'Recorded', paymentStatus: 'Paid' },
  { id: 'exp_09', voucherNo: 'EXP-1209', title: 'Meta / Instagram Local Lead Ads', category: 'Marketing', vendor: 'Meta Ads India', branchId: 'branch_indiranagar', branchName: 'Indiranagar', date: '2026-12-05', amountInr: 16500, paymentMode: 'Card', status: 'Recorded', paymentStatus: 'Paid' },
  { id: 'exp_10', voucherNo: 'EXP-1210', title: 'Studio Housekeeping & Sanitization', category: 'Vendor Payments', vendor: 'CleanPro Facility Services', vendorId: 'ven_06', branchId: 'branch_koramangala', branchName: 'Koramangala', date: '2026-12-06', amountInr: 14200, paymentMode: 'UPI', status: 'Recurring', paymentStatus: 'Paid' },
  { id: 'exp_11', voucherNo: 'EXP-1211', title: 'AC HVAC Filter & Duct Service', category: 'Maintenance', vendor: 'CoolAir Services', branchId: 'branch_koramangala', branchName: 'Koramangala', date: '2026-12-06', amountInr: 7800, paymentMode: 'Cash', status: 'Recorded', paymentStatus: 'Paid' },
  { id: 'exp_12', voucherNo: 'EXP-1212', title: 'Drinking Water & Locker Consumables', category: 'Vendor Payments', vendor: 'Bisleri Commercial', branchId: 'branch_indiranagar', branchName: 'Indiranagar', date: '2026-12-07', amountInr: 6400, paymentMode: 'UPI', status: 'Recorded', paymentStatus: 'Paid' },
  { id: 'exp_13', voucherNo: 'EXP-1213', title: 'Local Flyer & Banner Print Run', category: 'Marketing', vendor: 'PrintHub Bengaluru', branchId: 'branch_koramangala', branchName: 'Koramangala', date: '2026-12-07', amountInr: 5200, paymentMode: 'UPI', status: 'Recorded', paymentStatus: 'Paid' },
  { id: 'exp_14', voucherNo: 'EXP-1214', title: 'Kettlebell Rack Anchor Repair', category: 'Maintenance', vendor: 'IronFix Welders', branchId: 'branch_indiranagar', branchName: 'Indiranagar', date: '2026-12-08', amountInr: 3900, paymentMode: 'Cash', status: 'Recorded', paymentStatus: 'Paid' },
  { id: 'exp_15', voucherNo: 'EXP-1215', title: 'Foam Rollers & Mobility Bands Restock', category: 'Equipment', vendor: 'Decathlon B2B', branchId: 'branch_koramangala', branchName: 'Koramangala', date: '2026-12-08', amountInr: 8700, paymentMode: 'Card', status: 'Recorded', paymentStatus: 'Paid' },
];

// =============================================================================
// 8. EIGHT STAFF MEMBERS (INCLUDING 6 TRAINERS)
// =============================================================================

export const DEMO_STAFF: DemoStaff[] = [
  { id: 'st_01', empCode: 'EMP-101', name: 'Vikramaditya Rao', designation: 'Branch Manager', isTrainer: false, branchId: 'branch_indiranagar', branchName: 'Indiranagar', joiningDate: '2024-04-10', phone: '+91 98450 11201', email: 'vikram@demo.apexiron.local', monthlySalaryPreviewInr: 52000, attendanceDaysThisMonth: 9, leavesTaken: 0, status: 'Active' },
  { id: 'st_02', empCode: 'EMP-102', name: 'Neha Kulkarni', designation: 'Studio Manager', isTrainer: false, branchId: 'branch_koramangala', branchName: 'Koramangala', joiningDate: '2024-06-15', phone: '+91 98450 22408', email: 'neha@demo.apexiron.local', monthlySalaryPreviewInr: 46000, attendanceDaysThisMonth: 9, leavesTaken: 0, status: 'Active' },
  { id: 'st_03', empCode: 'EMP-103', name: 'Coach Arjun Nair', designation: 'Head Strength Coach', isTrainer: true, specialization: 'Powerlifting & Hypertrophy', branchId: 'branch_indiranagar', branchName: 'Indiranagar', joiningDate: '2024-05-01', phone: '+91 98450 33109', email: 'arjun.coach@demo.apexiron.local', monthlySalaryPreviewInr: 44000, attendanceDaysThisMonth: 8, leavesTaken: 1, activePtClients: 14, rating: 4.9, status: 'Active' },
  { id: 'st_04', empCode: 'EMP-104', name: 'Coach Diya Menon', designation: 'Senior Mobility & Yoga Coach', isTrainer: true, specialization: 'Vinyasa Yoga & Rehab', branchId: 'branch_koramangala', branchName: 'Koramangala', joiningDate: '2024-07-12', phone: '+91 98450 44210', email: 'diya.coach@demo.apexiron.local', monthlySalaryPreviewInr: 38000, attendanceDaysThisMonth: 9, leavesTaken: 0, activePtClients: 11, rating: 4.8, status: 'Active' },
  { id: 'st_05', empCode: 'EMP-105', name: 'Coach Rohan Shetty', designation: 'Functional & HIIT Trainer', isTrainer: true, specialization: 'Metabolic Conditioning', branchId: 'branch_indiranagar', branchName: 'Indiranagar', joiningDate: '2025-01-18', phone: '+91 98450 55312', email: 'rohan.coach@demo.apexiron.local', monthlySalaryPreviewInr: 34000, attendanceDaysThisMonth: 8, leavesTaken: 1, activePtClients: 9, rating: 4.7, status: 'Active' },
  { id: 'st_06', empCode: 'EMP-106', name: 'Coach Sana Khan', designation: 'Zumba & Group Fitness Lead', isTrainer: true, specialization: 'Zumba & Dance Cardio', branchId: 'branch_koramangala', branchName: 'Koramangala', joiningDate: '2025-02-05', phone: '+91 98450 66418', email: 'sana.coach@demo.apexiron.local', monthlySalaryPreviewInr: 32000, attendanceDaysThisMonth: 9, leavesTaken: 0, activePtClients: 7, rating: 4.9, status: 'Active' },
  { id: 'st_07', empCode: 'EMP-107', name: 'Coach Karthik Gowda', designation: 'Personal Trainer', isTrainer: true, specialization: 'Body Recomposition', branchId: 'branch_indiranagar', branchName: 'Indiranagar', joiningDate: '2025-04-20', phone: '+91 98450 77521', email: 'karthik.coach@demo.apexiron.local', monthlySalaryPreviewInr: 30000, attendanceDaysThisMonth: 9, leavesTaken: 0, activePtClients: 8, rating: 4.6, status: 'Active' },
  { id: 'st_08', empCode: 'EMP-108', name: 'Coach Rhea Verma', designation: 'Cardio & Endurance Coach', isTrainer: true, specialization: 'Endurance & Kettlebells', branchId: 'branch_koramangala', branchName: 'Koramangala', joiningDate: '2025-06-01', phone: '+91 98450 88630', email: 'rhea.coach@demo.apexiron.local', monthlySalaryPreviewInr: 28000, attendanceDaysThisMonth: 8, leavesTaken: 1, activePtClients: 6, rating: 4.8, status: 'Active' },
];

// =============================================================================
// 9. EIGHT CLASSES & PERSONAL TRAINING SESSIONS
// =============================================================================

function buildSeedBookings(classId: string, names: string[]): DemoClassBooking[] {
  return names.map((name, i) => {
    const member = DEMO_MEMBERS.find((m) => m.fullName === name);
    return {
      id: `bk_${classId}_${i + 1}`,
      memberId: member?.id ?? `demo_member_guest_${classId}_${i + 1}`,
      memberName: name,
      status: 'Confirmed',
      bookedAt: '2026-12-08',
    };
  });
}

export const DEMO_CLASSES: DemoGymClass[] = [
  { id: 'cls_01', title: 'Morning Vinyasa Yoga', category: 'Yoga', trainerId: 'st_04', trainerName: 'Coach Diya Menon', branchId: 'branch_koramangala', branchName: 'Koramangala', daySchedule: 'Mon · Wed · Fri', timeSlot: '07:00 AM – 08:00 AM', capacity: 18, bookedCount: 4, bookedMembers: ['Priya Nair', 'Kavya Sharma', 'Meera Krishnan', 'Divya Menon'], bookings: buildSeedBookings('cls_01', ['Priya Nair', 'Kavya Sharma', 'Meera Krishnan', 'Divya Menon']) },
  { id: 'cls_02', title: 'Barbell Strength Foundations', category: 'Strength Training', trainerId: 'st_03', trainerName: 'Coach Arjun Nair', branchId: 'branch_indiranagar', branchName: 'Indiranagar', daySchedule: 'Tue · Thu · Sat', timeSlot: '06:30 AM – 07:30 AM', capacity: 14, bookedCount: 3, bookedMembers: ['Aarav Mehta', 'Siddharth Iyer', 'Karan Malhotra'], bookings: buildSeedBookings('cls_02', ['Aarav Mehta', 'Siddharth Iyer', 'Karan Malhotra']) },
  { id: 'cls_03', title: 'Evening Zumba Burn', category: 'Zumba', trainerId: 'st_06', trainerName: 'Coach Sana Khan', branchId: 'branch_koramangala', branchName: 'Koramangala', daySchedule: 'Mon · Wed · Fri', timeSlot: '06:30 PM – 07:30 PM', capacity: 25, bookedCount: 3, bookedMembers: ['Sneha Kulkarni', 'Ishita Bansal', 'Pooja Hegde'], bookings: buildSeedBookings('cls_03', ['Sneha Kulkarni', 'Ishita Bansal', 'Pooja Hegde']) },
  { id: 'cls_04', title: 'Metabolic HIIT Engine', category: 'Cardio', trainerId: 'st_05', trainerName: 'Coach Rohan Shetty', branchId: 'branch_indiranagar', branchName: 'Indiranagar', daySchedule: 'Daily (Mon–Sat)', timeSlot: '07:30 AM – 08:15 AM', capacity: 20, bookedCount: 3, bookedMembers: ['Rohan Deshmukh', 'Arjun Chatterjee', 'Nikhil Joshi'], bookings: buildSeedBookings('cls_04', ['Rohan Deshmukh', 'Arjun Chatterjee', 'Nikhil Joshi']) },
  { id: 'cls_05', title: 'Kettlebell Conditioning', category: 'Group Class', trainerId: 'st_08', trainerName: 'Coach Rhea Verma', branchId: 'branch_koramangala', branchName: 'Koramangala', daySchedule: 'Tue · Thu', timeSlot: '07:00 PM – 08:00 PM', capacity: 16, bookedCount: 2, bookedMembers: ['Varun Kapoor', 'Tanvi Patil'], bookings: buildSeedBookings('cls_05', ['Varun Kapoor', 'Tanvi Patil']) },
  { id: 'cls_06', title: 'Hypertrophy & Core Lab', category: 'Strength Training', trainerId: 'st_07', trainerName: 'Coach Karthik Gowda', branchId: 'branch_indiranagar', branchName: 'Indiranagar', daySchedule: 'Mon · Wed · Fri', timeSlot: '07:00 PM – 08:00 PM', capacity: 14, bookedCount: 2, bookedMembers: ['Rahul Verma', 'Aditya Rao'], bookings: buildSeedBookings('cls_06', ['Rahul Verma', 'Aditya Rao']) },
  { id: 'cls_07', title: 'Sunday Mobility & Breathwork', category: 'Yoga', trainerId: 'st_04', trainerName: 'Coach Diya Menon', branchId: 'branch_indiranagar', branchName: 'Indiranagar', daySchedule: 'Sunday', timeSlot: '08:30 AM – 09:30 AM', capacity: 24, bookedCount: 2, bookedMembers: ['Shreya Bhat', 'Ritu Agarwal'], bookings: buildSeedBookings('cls_07', ['Shreya Bhat', 'Ritu Agarwal']) },
  { id: 'cls_08', title: 'Endurance Row & Assault Circuit', category: 'Cardio', trainerId: 'st_05', trainerName: 'Coach Rohan Shetty', branchId: 'branch_koramangala', branchName: 'Koramangala', daySchedule: 'Saturday', timeSlot: '08:00 AM – 09:00 AM', capacity: 16, bookedCount: 2, bookedMembers: ['Pranav Gokhale', 'Manish Tiwari'], bookings: buildSeedBookings('cls_08', ['Pranav Gokhale', 'Manish Tiwari']) },
];

export const DEMO_PT_SESSIONS: DemoPtSession[] = [
  { id: 'pt_01', memberId: 'demo_member_1035', memberName: 'Abhishek Jain', trainerId: 'st_03', trainerName: 'Coach Arjun Nair', packageName: 'PT 24-Session Pro', branchId: 'branch_indiranagar', completedSessions: 14, totalSessions: 24, lastSessionDate: '2026-12-08', nextSessionDate: '2026-12-10 07:00 AM' },
  { id: 'pt_02', memberId: 'demo_member_1040', memberName: 'Pallavi Venkatesh', trainerId: 'st_04', trainerName: 'Coach Diya Menon', packageName: 'PT 12-Session Starter', branchId: 'branch_koramangala', completedSessions: 7, totalSessions: 12, lastSessionDate: '2026-12-07', nextSessionDate: '2026-12-09 06:00 PM' },
  { id: 'pt_03', memberId: 'demo_member_1001', memberName: 'Aarav Mehta', trainerId: 'st_07', trainerName: 'Coach Karthik Gowda', packageName: 'PT 12-Session Starter', branchId: 'branch_indiranagar', completedSessions: 10, totalSessions: 12, lastSessionDate: '2026-12-08', nextSessionDate: '2026-12-10 06:30 AM' },
  { id: 'pt_04', memberId: 'demo_member_1002', memberName: 'Priya Nair', trainerId: 'st_08', trainerName: 'Coach Rhea Verma', packageName: 'PT 24-Session Pro', branchId: 'branch_koramangala', completedSessions: 18, totalSessions: 24, lastSessionDate: '2026-12-08', nextSessionDate: '2026-12-11 07:30 AM' },
];

// =============================================================================
// 10. FIFTEEN EQUIPMENT RECORDS
// =============================================================================

export const DEMO_EQUIPMENT: DemoEquipment[] = [
  { id: 'eq_01', assetTag: 'EQ-IND-001', name: 'Eleiko Competition Squat Rack #1', category: 'Strength', brand: 'Eleiko', branchId: 'branch_indiranagar', branchName: 'Indiranagar', purchaseDate: '2024-03-15', warrantyUntil: '2029-03-15', condition: 'Excellent', status: 'Operational', nextMaintenanceDate: '2027-01-15', serviceHistory: [{ date: '2026-09-10', note: 'Bolt torque & J-cup inspection passed.', costInr: 1200 }] },
  { id: 'eq_02', assetTag: 'EQ-IND-002', name: 'Eleiko Competition Squat Rack #2', category: 'Strength', brand: 'Eleiko', branchId: 'branch_indiranagar', branchName: 'Indiranagar', purchaseDate: '2024-03-15', warrantyUntil: '2029-03-15', condition: 'Excellent', status: 'Operational', nextMaintenanceDate: '2027-01-15', serviceHistory: [{ date: '2026-09-10', note: 'Safety spotter arm calibration.', costInr: 1200 }] },
  { id: 'eq_03', assetTag: 'EQ-IND-003', name: 'Technogym Excite Run 1000 #1', category: 'Cardio', brand: 'Technogym', branchId: 'branch_indiranagar', branchName: 'Indiranagar', purchaseDate: '2024-04-01', warrantyUntil: '2027-04-01', condition: 'Good', status: 'Operational', nextMaintenanceDate: '2026-12-28', serviceHistory: [{ date: '2026-12-04', note: 'Belt tensioning & deck lubrication.', costInr: 4500 }] },
  { id: 'eq_04', assetTag: 'EQ-IND-004', name: 'Technogym Excite Run 1000 #2', category: 'Cardio', brand: 'Technogym', branchId: 'branch_indiranagar', branchName: 'Indiranagar', purchaseDate: '2024-04-01', warrantyUntil: '2027-04-01', condition: 'Fair', status: 'Maintenance Due', nextMaintenanceDate: '2026-12-10', serviceHistory: [{ date: '2026-08-22', note: 'Motor brush check; elevation sensor flagged.', costInr: 3200 }] },
  { id: 'eq_05', assetTag: 'EQ-IND-005', name: 'Hammer Strength Dual Pulley', category: 'Strength', brand: 'Life Fitness', branchId: 'branch_indiranagar', branchName: 'Indiranagar', purchaseDate: '2024-05-12', warrantyUntil: '2028-05-12', condition: 'Excellent', status: 'Operational', nextMaintenanceDate: '2027-02-01', serviceHistory: [{ date: '2026-10-14', note: 'Cable sheath & pulley bearing greased.', costInr: 1800 }] },
  { id: 'eq_06', assetTag: 'EQ-IND-006', name: 'Concept2 RowErg Model D #1', category: 'Cardio', brand: 'Concept2', branchId: 'branch_indiranagar', branchName: 'Indiranagar', purchaseDate: '2024-06-18', warrantyUntil: '2027-06-18', condition: 'Excellent', status: 'Operational', nextMaintenanceDate: '2027-01-20', serviceHistory: [{ date: '2026-10-01', note: 'Chain oiled & PM5 firmware updated.', costInr: 800 }] },
  { id: 'eq_07', assetTag: 'EQ-IND-007', name: 'Rogue Rubber Dumbbell Set (2.5–50kg)', category: 'Free Weights', brand: 'Rogue', branchId: 'branch_indiranagar', branchName: 'Indiranagar', purchaseDate: '2024-03-20', warrantyUntil: '2029-03-20', condition: 'Excellent', status: 'Operational', nextMaintenanceDate: '2027-03-01', serviceHistory: [] },
  { id: 'eq_08', assetTag: 'EQ-IND-008', name: 'Assault AirBike Pro', category: 'Cardio', brand: 'Assault Fitness', branchId: 'branch_indiranagar', branchName: 'Indiranagar', purchaseDate: '2025-01-10', warrantyUntil: '2028-01-10', condition: 'Fair', status: 'Under Service', nextMaintenanceDate: '2026-12-11', serviceHistory: [{ date: '2026-12-08', note: 'Crank bearing replacement in progress.', costInr: 5400 }] },
  { id: 'eq_09', assetTag: 'EQ-KOR-001', name: 'Jerai Functional Rig 4-Bay', category: 'Functional', brand: 'Jerai Fitness', branchId: 'branch_koramangala', branchName: 'Koramangala', purchaseDate: '2024-06-05', warrantyUntil: '2029-06-05', condition: 'Excellent', status: 'Operational', nextMaintenanceDate: '2027-02-15', serviceHistory: [] },
  { id: 'eq_10', assetTag: 'EQ-KOR-002', name: 'Precor TRM 835 Treadmill #1', category: 'Cardio', brand: 'Precor', branchId: 'branch_koramangala', branchName: 'Koramangala', purchaseDate: '2024-06-10', warrantyUntil: '2027-06-10', condition: 'Good', status: 'Operational', nextMaintenanceDate: '2027-01-05', serviceHistory: [{ date: '2026-11-02', note: 'Deck waxed and belt centered.', costInr: 2900 }] },
  { id: 'eq_11', assetTag: 'EQ-KOR-003', name: 'Precor TRM 835 Treadmill #2', category: 'Cardio', brand: 'Precor', branchId: 'branch_koramangala', branchName: 'Koramangala', purchaseDate: '2024-06-10', warrantyUntil: '2027-06-10', condition: 'Good', status: 'Maintenance Due', nextMaintenanceDate: '2026-12-12', serviceHistory: [{ date: '2026-09-05', note: 'Routine console & belt inspection.', costInr: 2200 }] },
  { id: 'eq_12', assetTag: 'EQ-KOR-004', name: 'Matrix Smith Machine G7', category: 'Strength', brand: 'Matrix', branchId: 'branch_koramangala', branchName: 'Koramangala', purchaseDate: '2024-07-01', warrantyUntil: '2028-07-01', condition: 'Excellent', status: 'Operational', nextMaintenanceDate: '2027-02-10', serviceHistory: [] },
  { id: 'eq_13', assetTag: 'EQ-KOR-005', name: 'Cast Iron Kettlebell Rack (8–32kg)', category: 'Free Weights', brand: 'Bullrock', branchId: 'branch_koramangala', branchName: 'Koramangala', purchaseDate: '2024-07-15', warrantyUntil: '2028-07-15', condition: 'Good', status: 'Operational', nextMaintenanceDate: '2027-01-30', serviceHistory: [] },
  { id: 'eq_14', assetTag: 'EQ-KOR-006', name: 'Normatec Recovery Boots Pair', category: 'Recovery', brand: 'Hyperice', branchId: 'branch_koramangala', branchName: 'Koramangala', purchaseDate: '2025-03-01', warrantyUntil: '2027-03-01', condition: 'Excellent', status: 'Operational', nextMaintenanceDate: '2027-01-25', serviceHistory: [] },
  { id: 'eq_15', assetTag: 'EQ-IND-009', name: 'InBody 270 Body Composition Analyzer', category: 'Recovery', brand: 'InBody', branchId: 'branch_indiranagar', branchName: 'Indiranagar', purchaseDate: '2024-08-12', warrantyUntil: '2027-08-12', condition: 'Excellent', status: 'Operational', nextMaintenanceDate: '2027-02-20', serviceHistory: [{ date: '2026-10-18', note: 'Calibration check verified.', costInr: 3500 }] },
];

// =============================================================================
// 11. AUTOMATION WORKFLOWS (7 WORKFLOWS — SIMULATED ONLY)
// =============================================================================

export const DEMO_AUTOMATIONS: DemoAutomationWorkflow[] = [
  { id: 'wf_01', name: 'Membership Expiry Reminder (7-Day & 2-Day)', trigger: '7 days and 2 days before membership.expiryDate', conditions: 'Status = Active or Expiring Soon; Opt-in = Yes', channel: 'WhatsApp Business (Preview)', templateName: 'gymos_renewal_reminder_v2', templateStatus: 'Approved (Demo)', status: 'Active (Simulated)', optInMembers: 46, optedOutCount: 4, lastRun: '2026-12-09 08:00 AM', executions30d: 38 },
  { id: 'wf_02', name: 'Auto Renewal Confirmation Receipt', trigger: 'On verified membership renewal invoice', conditions: 'Invoice Status = Paid', channel: 'WhatsApp Business (Preview)', templateName: 'gymos_payment_receipt_in', templateStatus: 'Approved (Demo)', status: 'Active (Simulated)', optInMembers: 46, optedOutCount: 4, lastRun: '2026-12-08 06:45 PM', executions30d: 29 },
  { id: 'wf_03', name: 'Pending Dues Gentle Follow-Up', trigger: 'Every 5 days while invoice.pendingDueInr > 0', conditions: 'Invoice Status in [Partial, Pending]; Opt-in = Yes', channel: 'WhatsApp Business (Preview)', templateName: 'gymos_due_balance_notice', templateStatus: 'Approved (Demo)', status: 'Active (Simulated)', optInMembers: 46, optedOutCount: 4, lastRun: '2026-12-09 09:00 AM', executions30d: 14 },
  { id: 'wf_04', name: 'Member Birthday Greeting + Guest Pass', trigger: 'Daily 08:30 AM matching member.dateOfBirth', conditions: 'Status = Active', channel: 'WhatsApp Business (Preview)', templateName: 'gymos_birthday_guest_pass', templateStatus: 'Approved (Demo)', status: 'Active (Simulated)', optInMembers: 46, optedOutCount: 4, lastRun: '2026-12-09 08:30 AM', executions30d: 6 },
  { id: 'wf_05', name: 'Lead Follow-Up & Trial Reminder', trigger: '24 hours before trialBookingDate', conditions: 'Lead Stage = Trial Scheduled', channel: 'WhatsApp Business (Preview)', templateName: 'gymos_trial_slot_reminder', templateStatus: 'Approved (Demo)', status: 'Active (Simulated)', optInMembers: 18, optedOutCount: 2, lastRun: '2026-12-09 07:30 AM', executions30d: 21 },
  { id: 'wf_06', name: 'Inactive Member Check-In (10 Days Absent)', trigger: 'No attendance event in last 10 days', conditions: 'Status = Active; Not Frozen', channel: 'WhatsApp Business (Preview)', templateName: 'gymos_miss_you_check_in', templateStatus: 'Approved (Demo)', status: 'Active (Simulated)', optInMembers: 46, optedOutCount: 4, lastRun: '2026-12-08 05:00 PM', executions30d: 19 },
  { id: 'wf_07', name: 'Win-Back Offer for Expired Members', trigger: '15 days post membership expiry', conditions: 'Status = Expired; No active renewal', channel: 'SMS / Email', templateName: 'gymos_winback_quarterly', templateStatus: 'Pending Review', status: 'Paused', optInMembers: 41, optedOutCount: 9, lastRun: '2026-11-30 10:00 AM', executions30d: 0 },
];

// =============================================================================
// 12. RECONCILED METRIC COMPUTATION HELPERS
// =============================================================================

export function filterByBranch<T extends { branchId: string }>(
  items: T[],
  branchFilter: DemoBranchId
): T[] {
  if (branchFilter === 'ALL') return items;
  return items.filter((item) => item.branchId === branchFilter);
}

export interface DemoGymSettings {
  gymName: string;
  entityName: string;
  tagline: string;
  city: string;
  state: string;
  phone: string;
  currency: string;
  timezone: string;
  gstEnabled: boolean;
  gstRatePercent: number;
  gstin: string;
  sacCode: string;
  graceDays: number;
  maxFreezeDaysPerYear: number;
  duplicatePhoneGuard: boolean;
  attendanceDedupeSeconds: number;
  whatsappRemindersEnabled: boolean;
  emailReceiptsEnabled: boolean;
  brandAccentHex: string;
  sectionsNotes: Record<string, string>;
}

export const DEFAULT_DEMO_SETTINGS: DemoGymSettings = {
  gymName: 'Apex Iron Athletics',
  entityName: 'Apex Iron Athletics LLP (Demo Sandbox)',
  tagline: 'Strength · Conditioning · Mobility',
  city: 'Bengaluru',
  state: 'Karnataka',
  phone: '+91 80 4123 9000',
  currency: 'INR (₹)',
  timezone: 'Asia/Kolkata (IST)',
  gstEnabled: true,
  gstRatePercent: 18,
  gstin: '29DEMO0000A1Z5',
  sacCode: '999723',
  graceDays: 2,
  maxFreezeDaysPerYear: 30,
  duplicatePhoneGuard: true,
  attendanceDedupeSeconds: 180,
  whatsappRemindersEnabled: true,
  emailReceiptsEnabled: true,
  brandAccentHex: '#1D4ED8',
  sectionsNotes: {
    branding: 'Invoice Header Logo, Brand Accent (#1D4ED8), and Digital Receipt Footer configured for Apex Iron Athletics.',
    usersRoles: 'Demo Sandbox Permission Mode enabled for safe client-side CRUD testing. Live Firestore staff RBAC remains isolated.',
    integrations: 'Razorpay: SIMULATOR (NO REAL CHARGE) · WhatsApp Business: SIMULATOR (NO MESSAGE SENT) · Biometrics: SIMULATOR (TEST DATA)',
    security: 'All Demo Sandbox mutations stay isolated in browser storage. Real production tenant Firestore paths remain untouched.',
  },
};

export interface DemoDashboardDataset {
  branches?: DemoBranch[];
  plans?: DemoMembershipPlan[];
  members?: DemoMember[];
  archivedMembers?: DemoMember[];
  leads?: DemoLead[];
  attendance?: DemoAttendanceRecord[];
  invoices?: DemoInvoice[];
  expenses?: DemoExpense[];
  staff?: DemoStaff[];
  classes?: DemoGymClass[];
  ptSessions?: DemoPtSession[];
  equipment?: DemoEquipment[];
  vendors?: DemoVendor[];
}

export function computeDashboardSummary(
  branchFilter: DemoBranchId,
  dataset?: DemoDashboardDataset
): ReconciledFinancialSummary {
  const fullDataset: FullReconcilableDataset = {
    branches: dataset?.branches ?? DEMO_BRANCHES,
    plans: dataset?.plans ?? DEMO_MEMBERSHIP_PLANS,
    members: dataset?.members ?? DEMO_MEMBERS,
    archivedMembers: dataset?.archivedMembers ?? [],
    leads: dataset?.leads ?? DEMO_LEADS,
    attendance: dataset?.attendance ?? DEMO_ATTENDANCE_RECORDS,
    invoices: dataset?.invoices ?? DEMO_INVOICES,
    expenses: dataset?.expenses ?? DEMO_EXPENSES,
    staff: dataset?.staff ?? DEMO_STAFF,
    classes: dataset?.classes ?? DEMO_CLASSES,
    ptSessions: dataset?.ptSessions ?? DEMO_PT_SESSIONS,
    equipment: dataset?.equipment ?? DEMO_EQUIPMENT,
    vendors: dataset?.vendors ?? DEMO_VENDORS,
  };
  return computeReconciledSummary(branchFilter, fullDataset);
}
