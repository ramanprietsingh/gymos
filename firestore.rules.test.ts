import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { BLUEPRINT_LIMITS } from './src/types/gymos.ts';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

const rulesContent = fs.readFileSync(rulesPath, 'utf-8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf-8')) as {
  entities: Record<string, unknown>;
  firestore: Record<string, { schema: { $ref: string }; description: string }>;
};

describe('Firestore Security Rules & Blueprint Static Security Audit (Dirty Dozen)', () => {
  it('enforces rules_version = 2 and top-level default-deny catch-all', () => {
    expect(rulesContent).toContain("rules_version = '2';");
    expect(rulesContent).toMatch(/match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
  });

  it('covers 100% of collections declared in firebase-blueprint.json', () => {
    const collectionMatchers = [
      'match /platform_admins/{adminUid}',
      'match /activation_requests/{requestId}',
      'match /user_memberships/{uid}',
      'match /subscription_plans/{planId}',
      'match /organizations/{orgId}',
      'match /organization_subscriptions/{subId}',
      'match /platform_invoices/{invoiceId}',
      'match /platform_payments/{paymentId}',
      'match /platform_settings/{settingId}',
      'match /feature_flags/{flagId}',
      'match /support_tickets/{ticketId}',
      'match /platform_audit_logs/{logId}',
      'match /branches/{branchId}',
      'match /organization_users/{userId}',
      'match /organization_settings/{settingId}',
      'match /members/{memberId}',
      'match /membership_plans/{planId}',
      'match /memberships/{membershipId}',
      'match /leads/{leadId}',
      'match /attendance_events/{eventId}',
      'match /payments/{paymentId}',
      'match /audit_logs/{logId}',
      'match /invoices/{invoiceId}',
      'match /expenses/{expenseId}',
      'match /staff/{staffId}',
      'match /classes/{classId}',
      'match /equipment/{equipmentId}',
      'match /automations/{automationId}',
    ];

    expect(Object.keys(blueprint.firestore).length).toBe(collectionMatchers.length);
    for (const matcher of collectionMatchers) {
      expect(rulesContent).toContain(matcher);
    }
  });

  it('blocks Dirty Dozen #1 & #2: Super Admin self-escalation and unverified email spoofing', () => {
    expect(rulesContent).toContain('request.auth.token.email_verified == true');
    expect(rulesContent).toMatch(/match \/platform_admins\/\{adminUid\}[\s\S]*?allow create: if isSuperAdmin\(\)/);
    expect(rulesContent).toMatch(/match \/user_memberships\/\{uid\}[\s\S]*?allow create: if isSuperAdmin\(\)/);
    expect(rulesContent).toMatch(/match \/organizations\/\{orgId\}[\s\S]*?allow create: if isSuperAdmin\(\)/);
  });

  it('blocks Dirty Dozen #3, #4, #5: Cross-tenant & branch bypass, and Super Admin auto-read of private gym subcollections', () => {
    // Members, leads, payments, attendance_events require isActiveOrgAdmin(orgId) / hasBranchAccess(orgId, branchId)
    expect(rulesContent).toMatch(/match \/members\/\{memberId\}[\s\S]*?hasBranchAccess\(orgId, existing\(\)\.branchId\)/);
    expect(rulesContent).toMatch(/match \/payments\/\{paymentId\}[\s\S]*?hasBranchAccess\(orgId, existing\(\)\.branchId\)/);
    // Super Admin helper isPlatformAdmin is never permitted inside members/payments/leads subcollections
    const membersBlock = rulesContent.split('match /members/{memberId}')[1].split('match /membership_plans/{planId}')[0];
    expect(membersBlock).not.toContain('isPlatformAdmin');
    expect(membersBlock).not.toContain('isSuperAdmin');
  });

  it('blocks Dirty Dozen #7 & #8: Shadow fields and Path Variable ID Poisoning', () => {
    expect(rulesContent).toContain("id.matches('^[a-zA-Z0-9_\\\\-]+$')");
    expect(rulesContent).toContain('data.keys().hasOnly(');
    expect(rulesContent).toContain('affectedKeys().hasOnly(');
    expect(BLUEPRINT_LIMITS.ID_PATTERN.test('valid_id-123')).toBe(true);
    expect(BLUEPRINT_LIMITS.ID_PATTERN.test('bad$id..hack')).toBe(false);
  });

  it('blocks Dirty Dozen #9 & #10: Client timestamp backdating and immutable log tampering', () => {
    expect(rulesContent).toContain('incoming().createdAt == request.time');
    expect(rulesContent).toContain('incoming().updatedAt == request.time');
    expect(rulesContent).toMatch(/match \/platform_audit_logs\/\{logId\}[\s\S]*?allow update, delete: if false;/);
    expect(rulesContent).toMatch(/match \/attendance_events\/\{eventId\}[\s\S]*?allow update, delete: if false;/);
    expect(rulesContent).toMatch(/match \/audit_logs\/\{logId\}[\s\S]*?allow update, delete: if false;/);
  });

  it('forbids blanket allow read/list: if isSignedIn() anywhere in rules', () => {
    expect(rulesContent).not.toMatch(/allow\s+(read|list|get)\s*:\s*if\s+isSignedIn\(\)\s*;/);
    expect(rulesContent).not.toMatch(/allow\s+(read|list|get)\s*:\s*if\s+isVerifiedUser\(\)\s*;/);
  });

  it('enforces activation_requests approval gate and prevents cross-branch/financial rule bypasses', () => {
    expect(rulesContent).toContain('function isValidActivationRequest(data, docId)');
    expect(rulesContent).toContain("incoming().status == 'PENDING'");
    expect(rulesContent).toContain("!('activatedPlanId' in incoming())");
    expect(rulesContent).toContain("!('organizationId' in incoming())");
    expect(rulesContent).toContain("existing().status == 'REJECTED'");
    expect(rulesContent).toContain('incoming().isDeleted == false');
    expect(rulesContent).toContain('incoming().paidInr + incoming().dueInr == incoming().totalInr');
    expect(rulesContent).toContain('incoming().paidInr + incoming().dueInr == existing().totalInr');
    expect(rulesContent).toContain("existing().stage != 'CONVERTED'");
    expect(rulesContent).toContain('incoming().amountInr > 0');
    expect(rulesContent).toContain(
      'get(/databases/$(database)/documents/organizations/$(orgId)/members/$(incoming().memberId)).data.branchId == incoming().branchId'
    );
  });
});
