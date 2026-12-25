import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { auth, db } from '../lib/firebase.ts';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors.ts';
import { BLUEPRINT_LIMITS } from '../types/gymos.ts';

export interface OnboardingInput {
  gymName: string;
  branchName: string;
  branchCode: string;
  city: string;
  state: string;
  phone: string;
}

function slugify(value: string): string {
  const clean = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
  return clean.length >= 2 ? clean : 'gym-workspace';
}

export async function onboardGymOrganization(input: OnboardingInput): Promise<string> {
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) {
    throw new Error('A verified Google account is required to register a gym workspace.');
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
  const phone = input.phone.trim().slice(0, BLUEPRINT_LIMITS.PHONE_MAX_LENGTH);

  if (gymName.length < 2 || branchName.length < 2 || branchCode.length < 2 || city.length < 1 || state.length < 1 || phone.length < 6) {
    throw new Error('Please fill in all gym and primary branch details accurately.');
  }

  const orgId = `org_${user.uid.slice(0, 10)}_${Date.now().toString(36)}`;
  const branchId = `branch_${Date.now().toString(36)}`;
  const slug = `${slugify(gymName)}-${Date.now().toString(36).slice(-4)}`;
  const displayName = (user.displayName || user.email.split('@')[0] || 'Gym Owner').slice(0, 100);

  // Batch 1: Atomically create organization + organization_users/{uid} + user_memberships/{uid}
  const batch1 = writeBatch(db);

  batch1.set(doc(db, 'organizations', orgId), {
    id: orgId,
    name: gymName,
    slug,
    ownerUid: user.uid,
    ownerEmail: user.email,
    city,
    state,
    status: 'TRIAL',
    planId: 'plan_trial_14d',
    branchLimit: 1,
    memberLimit: 250,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch1.set(doc(db, 'organizations', orgId, 'organization_users', user.uid), {
    uid: user.uid,
    organizationId: orgId,
    email: user.email,
    displayName,
    role: 'GYM_ADMIN',
    branchScope: 'ALL',
    authorizedBranchIds: [],
    status: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch1.set(doc(db, 'user_memberships', user.uid), {
    uid: user.uid,
    email: user.email,
    portalRole: 'GYM_ADMIN',
    organizationId: orgId,
    branchScope: 'ALL',
    authorizedBranchIds: [],
    status: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch1.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `organizations/${orgId}`);
  }

  // Batch 2: Create initial Branch and Organization Settings after org + org_user exist
  const batch2 = writeBatch(db);

  batch2.set(doc(db, 'organizations', orgId, 'branches', branchId), {
    id: branchId,
    organizationId: orgId,
    name: branchName,
    code: branchCode,
    city,
    phone,
    status: 'ACTIVE',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch2.set(doc(db, 'organizations', orgId, 'organization_settings', 'default'), {
    id: 'default',
    organizationId: orgId,
    businessName: gymName,
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    defaultLocale: 'en',
    gstEnabled: true,
    gstPercentage: 18,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch2.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `organizations/${orgId}/branches/${branchId}`);
  }

  return orgId;
}
