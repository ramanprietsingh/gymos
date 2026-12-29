import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase.ts';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors.ts';
import {
  BLUEPRINT_LIMITS,
  type ActivationRequestRecord,
  type ActivationRequestStatus,
} from '../types/gymos.ts';
import { isValidTenDigitPhone, PHONE_VALIDATION_MESSAGE } from '../utils/phone.ts';

export interface ActivationPlanOption {
  id: string;
  name: string;
  billingCycle: 'MONTHLY' | 'ANNUAL';
  priceInr: number;
  maxBranches: number;
  maxMembers: number;
}

export const DEFAULT_ACTIVATION_PLAN_OPTIONS: ActivationPlanOption[] = [
  {
    id: 'plan_trial_14d',
    name: '14-Day Free Trial',
    billingCycle: 'MONTHLY',
    priceInr: 0,
    maxBranches: 1,
    maxMembers: 250,
  },
  {
    id: 'plan_starter_monthly',
    name: 'Starter Gym',
    billingCycle: 'MONTHLY',
    priceInr: 1499,
    maxBranches: 1,
    maxMembers: 500,
  },
  {
    id: 'plan_growth_monthly',
    name: 'Growth Multi-Branch',
    billingCycle: 'MONTHLY',
    priceInr: 2999,
    maxBranches: 5,
    maxMembers: 2500,
  },
  {
    id: 'plan_enterprise_annual',
    name: 'Enterprise Chain Annual',
    billingCycle: 'ANNUAL',
    priceInr: 49990,
    maxBranches: 50,
    maxMembers: 25000,
  },
];

export interface OnboardingInput {
  gymName: string;
  branchName: string;
  branchCode: string;
  city: string;
  state: string;
  phone: string;
  requestedPlanId: string;
  requestedPlanName: string;
}

function toIso(value: unknown): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function mapActivationRequest(id: string, data: Record<string, unknown>): ActivationRequestRecord {
  return {
    id: String(data.id ?? id),
    ownerUid: String(data.ownerUid ?? id),
    ownerEmail: String(data.ownerEmail ?? ''),
    displayName: String(data.displayName ?? ''),
    gymName: String(data.gymName ?? ''),
    branchName: String(data.branchName ?? ''),
    branchCode: String(data.branchCode ?? ''),
    city: String(data.city ?? ''),
    state: String(data.state ?? ''),
    phone: String(data.phone ?? ''),
    requestedPlanId: String(data.requestedPlanId ?? 'plan_trial_14d'),
    requestedPlanName: String(data.requestedPlanName ?? '14-Day Free Trial'),
    status: (data.status as ActivationRequestStatus) ?? 'PENDING',
    activatedPlanId: data.activatedPlanId ? String(data.activatedPlanId) : undefined,
    organizationId: data.organizationId ? String(data.organizationId) : undefined,
    reviewedByUid: data.reviewedByUid ? String(data.reviewedByUid) : undefined,
    rejectionReason: data.rejectionReason ? String(data.rejectionReason) : undefined,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function fetchActiveSubscriptionPlans(): Promise<ActivationPlanOption[]> {
  try {
    const q = query(
      collection(db, 'subscription_plans'),
      where('status', '==', 'ACTIVE'),
      limit(50)
    );
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_ACTIVATION_PLAN_OPTIONS;
    const plans: ActivationPlanOption[] = snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: String(data.id ?? d.id),
          name: String(data.name ?? 'GymOS Plan'),
          billingCycle: data.billingCycle === 'ANNUAL' ? ('ANNUAL' as const) : ('MONTHLY' as const),
          priceInr: Number(data.priceInr ?? 0),
          maxBranches: Number(data.maxBranches ?? 1),
          maxMembers: Number(data.maxMembers ?? 250),
        };
      })
      .sort((a, b) => a.priceInr - b.priceInr);
    return plans;
  } catch {
    return DEFAULT_ACTIVATION_PLAN_OPTIONS;
  }
}

export async function fetchMyActivationRequest(
  uid: string
): Promise<ActivationRequestRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'activation_requests', uid));
    if (!snap.exists()) return null;
    return mapActivationRequest(snap.id, snap.data() as Record<string, unknown>);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `activation_requests/${uid}`);
  }
}

export async function submitActivationRequest(
  input: OnboardingInput,
  isResubmit = false
): Promise<ActivationRequestRecord> {
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) {
    throw new Error('A verified Google account is required to submit an activation request.');
  }

  const gymName = input.gymName.trim().slice(0, BLUEPRINT_LIMITS.NAME_MAX_LENGTH);
  const branchName = input.branchName.trim().slice(0, 100);
  const branchCode = input.branchCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
  const city = input.city.trim().slice(0, BLUEPRINT_LIMITS.CITY_MAX_LENGTH);
  const state = input.state.trim().slice(0, BLUEPRINT_LIMITS.CITY_MAX_LENGTH);
  const phone = input.phone.trim();
  const requestedPlanId =
    input.requestedPlanId
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, BLUEPRINT_LIMITS.ID_MAX_LENGTH) || 'plan_trial_14d';
  const requestedPlanName = input.requestedPlanName.trim().slice(0, 100) || '14-Day Free Trial';

  if (
    gymName.length < 2 ||
    branchName.length < 2 ||
    branchCode.length < 2 ||
    city.length < 1 ||
    state.length < 1
  ) {
    throw new Error('Please fill in all gym and primary branch details accurately.');
  }

  if (!isValidTenDigitPhone(phone)) {
    throw new Error(PHONE_VALIDATION_MESSAGE);
  }

  const displayName = (user.displayName || user.email.split('@')[0] || 'Gym Owner').slice(0, 100);
  const ref = doc(db, 'activation_requests', user.uid);

  try {
    if (isResubmit) {
      await updateDoc(ref, {
        displayName,
        gymName,
        branchName,
        branchCode,
        city,
        state,
        phone,
        requestedPlanId,
        requestedPlanName,
        status: 'PENDING',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: user.uid,
        ownerUid: user.uid,
        ownerEmail: user.email,
        displayName,
        gymName,
        branchName,
        branchCode,
        city,
        state,
        phone,
        requestedPlanId,
        requestedPlanName,
        status: 'PENDING',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const saved = await fetchMyActivationRequest(user.uid);
    if (saved) return saved;
    const nowIso = new Date().toISOString();
    return {
      id: user.uid,
      ownerUid: user.uid,
      ownerEmail: user.email,
      displayName,
      gymName,
      branchName,
      branchCode,
      city,
      state,
      phone,
      requestedPlanId,
      requestedPlanName,
      status: 'PENDING',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `activation_requests/${user.uid}`);
  }
}
