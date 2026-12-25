import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Server } from 'http';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { createApiApp } from '../server/app.ts';
import type { AuthDependencies } from '../server/authMiddleware.ts';

function makeToken(overrides: Partial<DecodedIdToken>): DecodedIdToken {
  return {
    aud: 'gen-lang-client-0092816644',
    auth_time: 1700000000,
    exp: 1900000000,
    firebase: { identities: {}, sign_in_provider: 'google.com' },
    iat: 1700000000,
    iss: 'https://securetoken.google.com/gen-lang-client-0092816644',
    sub: 'uid_default',
    uid: 'uid_default',
    email: 'user@example.com',
    email_verified: true,
    ...overrides,
  } as DecodedIdToken;
}

const TOKEN_MAP: Record<string, DecodedIdToken> = {
  token_super_owner: makeToken({
    uid: 'uid_owner_01',
    email: 'ramanprietsingh@gmail.com',
    email_verified: true,
    name: 'Platform Owner',
  }),
  token_unverified: makeToken({
    uid: 'uid_spoof_01',
    email: 'ramanprietsingh@gmail.com',
    email_verified: false,
  }),
  token_gym_alpha: makeToken({
    uid: 'uid_gym_alpha',
    email: 'owner@alphagym.in',
    email_verified: true,
    name: 'Alpha Gym Owner',
  }),
  token_branch_mgr_alpha: makeToken({
    uid: 'uid_mgr_alpha',
    email: 'mgr1@alphagym.in',
    email_verified: true,
    name: 'Branch 1 Manager',
  }),
  token_gym_suspended: makeToken({
    uid: 'uid_gym_susp',
    email: 'owner@suspendedgym.in',
    email_verified: true,
  }),
  token_unboarded: makeToken({
    uid: 'uid_new_user',
    email: 'newowner@gym.in',
    email_verified: true,
  }),
};

const MOCK_DOCS: Record<string, Record<string, unknown>> = {
  'user_memberships/uid_gym_alpha': {
    uid: 'uid_gym_alpha',
    email: 'owner@alphagym.in',
    portalRole: 'GYM_ADMIN',
    organizationId: 'org_alpha',
    branchScope: 'ALL',
    authorizedBranchIds: [],
    status: 'ACTIVE',
  },
  'organizations/org_alpha': {
    id: 'org_alpha',
    name: 'Alpha Athletics',
    status: 'ACTIVE',
  },
  'organizations/org_alpha/organization_users/uid_gym_alpha': {
    uid: 'uid_gym_alpha',
    organizationId: 'org_alpha',
    role: 'GYM_ADMIN',
    branchScope: 'ALL',
    authorizedBranchIds: [],
    status: 'ACTIVE',
  },
  'user_memberships/uid_mgr_alpha': {
    uid: 'uid_mgr_alpha',
    email: 'mgr1@alphagym.in',
    portalRole: 'GYM_ADMIN',
    organizationId: 'org_alpha',
    branchScope: 'RESTRICTED',
    authorizedBranchIds: ['branch_1'],
    status: 'ACTIVE',
  },
  'organizations/org_alpha/organization_users/uid_mgr_alpha': {
    uid: 'uid_mgr_alpha',
    organizationId: 'org_alpha',
    role: 'BRANCH_MANAGER',
    branchScope: 'RESTRICTED',
    authorizedBranchIds: ['branch_1'],
    status: 'ACTIVE',
  },
  'user_memberships/uid_gym_susp': {
    uid: 'uid_gym_susp',
    email: 'owner@suspendedgym.in',
    portalRole: 'GYM_ADMIN',
    organizationId: 'org_suspended',
    branchScope: 'ALL',
    authorizedBranchIds: [],
    status: 'ACTIVE',
  },
  'organizations/org_suspended': {
    id: 'org_suspended',
    name: 'Suspended Fitness',
    status: 'SUSPENDED',
  },
  'organizations/org_suspended/organization_users/uid_gym_susp': {
    uid: 'uid_gym_susp',
    organizationId: 'org_suspended',
    role: 'GYM_ADMIN',
    branchScope: 'ALL',
    authorizedBranchIds: [],
    status: 'ACTIVE',
  },
};

describe('Phase 0 Authentication, Portal Authorization & Multi-Tenant Isolation', () => {
  let server: Server;
  let baseUrl = '';

  beforeAll(async () => {
    const testDeps: AuthDependencies = {
      verifier: {
        async verifyIdToken(token: string) {
          const decoded = TOKEN_MAP[token];
          if (!decoded) throw new Error('Invalid Firebase ID token');
          return decoded;
        },
      },
      async fetchDoc<T>(docPath: string): Promise<T | null> {
        return (MOCK_DOCS[docPath] as T | undefined) ?? null;
      },
      ownerEmail: 'ramanprietsingh@gmail.com',
    };

    const app = createApiApp(testDeps);
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('rejects unauthenticated requests across protected portal endpoints', async () => {
    const r1 = await fetch(`${baseUrl}/api/auth/session`);
    const r2 = await fetch(`${baseUrl}/api/super-admin/overview`);
    const r3 = await fetch(`${baseUrl}/api/gym/context`);

    expect(r1.status).toBe(401);
    expect(r2.status).toBe(401);
    expect(r3.status).toBe(401);
  });

  it('rejects spoofed owner email when email_verified is false', async () => {
    const res = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Authorization: 'Bearer token_unverified' },
    });
    expect(res.status).toBe(403);
  });

  it('resolves SUPER_ADMIN role for verified platform owner and isolates sandbox preview', async () => {
    const sessionRes = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Authorization: 'Bearer token_super_owner' },
    });
    expect(sessionRes.status).toBe(200);
    const sessionBody = (await sessionRes.json()) as { user: { portalRole: string } };
    expect(sessionBody.user.portalRole).toBe('SUPER_ADMIN');

    const previewRes = await fetch(`${baseUrl}/api/super-admin/preview-sandbox`, {
      headers: { Authorization: 'Bearer token_super_owner' },
    });
    expect(previewRes.status).toBe(200);
    const previewBody = (await previewRes.json()) as { isPreviewData: boolean; organization: { id: string } };
    expect(previewBody.isPreviewData).toBe(true);
    expect(previewBody.organization.id).toBe('preview_sandbox_org');
  });

  it('blocks Gym Admin from accessing Super Admin APIs even with spoofed headers', async () => {
    const res = await fetch(`${baseUrl}/api/super-admin/overview`, {
      headers: {
        Authorization: 'Bearer token_gym_alpha',
        'x-role': 'SUPER_ADMIN',
        'x-portal-role': 'SUPER_ADMIN',
      },
    });
    expect(res.status).toBe(403);

    const previewAttempt = await fetch(`${baseUrl}/api/super-admin/preview-sandbox`, {
      headers: { Authorization: 'Bearer token_gym_alpha' },
    });
    expect(previewAttempt.status).toBe(403);
  });

  it('blocks cross-tenant organizationId manipulation (Gym A cannot query Gym B)', async () => {
    const okRes = await fetch(`${baseUrl}/api/gym/context?organizationId=org_alpha`, {
      headers: { Authorization: 'Bearer token_gym_alpha' },
    });
    expect(okRes.status).toBe(200);

    const crossTenantRes = await fetch(`${baseUrl}/api/gym/context?organizationId=org_beta`, {
      headers: { Authorization: 'Bearer token_gym_alpha' },
    });
    expect(crossTenantRes.status).toBe(403);
    const body = (await crossTenantRes.json()) as { code: string };
    expect(body.code).toBe('TENANT_ISOLATION_VIOLATION');
  });

  it('enforces branch-level RBAC restrictions for branch managers', async () => {
    const allowedBranch = await fetch(`${baseUrl}/api/gym/context?branchId=branch_1`, {
      headers: { Authorization: 'Bearer token_branch_mgr_alpha' },
    });
    expect(allowedBranch.status).toBe(200);

    const deniedBranch = await fetch(`${baseUrl}/api/gym/context?branchId=branch_2`, {
      headers: { Authorization: 'Bearer token_branch_mgr_alpha' },
    });
    expect(deniedBranch.status).toBe(403);
    const body = (await deniedBranch.json()) as { code: string };
    expect(body.code).toBe('BRANCH_ISOLATION_VIOLATION');
  });

  it('blocks suspended organizations from accessing Gym Admin context', async () => {
    const res = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Authorization: 'Bearer token_gym_suspended' },
    });
    expect(res.status).toBe(403);
  });

  it('resolves UNBOARDED users safely without granting portal access', async () => {
    const sessionRes = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Authorization: 'Bearer token_unboarded' },
    });
    expect(sessionRes.status).toBe(200);
    const body = (await sessionRes.json()) as { user: { portalRole: string } };
    expect(body.user.portalRole).toBe('UNBOARDED');

    const gymAttempt = await fetch(`${baseUrl}/api/gym/context`, {
      headers: { Authorization: 'Bearer token_unboarded' },
    });
    expect(gymAttempt.status).toBe(403);
  });

  it('blocks destructive and financial mutations in Safe Preview Mode', async () => {
    const memberMutation = await fetch(`${baseUrl}/api/gym/members`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer token_gym_alpha',
        'x-gymos-preview-mode': 'true',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fullName: 'Test Member' }),
    });
    expect(memberMutation.status).toBe(403);
    const body1 = (await memberMutation.json()) as { code: string };
    expect(body1.code).toBe('PREVIEW_MODE_READ_ONLY');

    const paymentMutation = await fetch(`${baseUrl}/api/gym/payments?preview=1`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer token_gym_alpha',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ amountInr: 2500 }),
    });
    expect(paymentMutation.status).toBe(403);
    const body2 = (await paymentMutation.json()) as { code: string };
    expect(body2.code).toBe('PREVIEW_MODE_READ_ONLY');
  });

  it('blocks HTTP parameter pollution arrays and conflicting multi-source tenant parameters', async () => {
    const dupOrgQuery = await fetch(
      `${baseUrl}/api/gym/context?organizationId=org_alpha&organizationId=org_beta`,
      {
        headers: { Authorization: 'Bearer token_gym_alpha' },
      }
    );
    expect(dupOrgQuery.status).toBe(403);
    const dupOrgBody = (await dupOrgQuery.json()) as { code: string };
    expect(dupOrgBody.code).toBe('TENANT_ISOLATION_VIOLATION');

    const dupBranchQuery = await fetch(
      `${baseUrl}/api/gym/context?branchId=branch_1&branchId=branch_2`,
      {
        headers: { Authorization: 'Bearer token_branch_mgr_alpha' },
      }
    );
    expect(dupBranchQuery.status).toBe(403);
    const dupBranchBody = (await dupBranchQuery.json()) as { code: string };
    expect(dupBranchBody.code).toBe('BRANCH_ISOLATION_VIOLATION');

    const previewPolluted = await fetch(`${baseUrl}/api/gym/members?preview=1&preview=0`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer token_gym_alpha',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fullName: 'Polluted Preview Attempt' }),
    });
    expect(previewPolluted.status).toBe(403);
    const previewBody = (await previewPolluted.json()) as { code: string };
    expect(previewBody.code).toBe('PREVIEW_MODE_READ_ONLY');

    const crossSourceConflict = await fetch(`${baseUrl}/api/gym/members?organizationId=org_alpha`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer token_gym_alpha',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ organizationId: 'org_beta', fullName: 'Cross Tenant Body' }),
    });
    expect(crossSourceConflict.status).toBe(403);
    const conflictBody = (await crossSourceConflict.json()) as { code: string };
    expect(conflictBody.code).toBe('TENANT_ISOLATION_VIOLATION');
  });

  it('returns structured JSON errors for malformed JSON payloads and unknown /api routes', async () => {
    const malformedJson = await fetch(`${baseUrl}/api/gym/members`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer token_gym_alpha',
        'Content-Type': 'application/json',
      },
      body: '{"fullName": broken-json',
    });
    expect(malformedJson.status).toBe(400);
    const jsonErr = (await malformedJson.json()) as { error: string };
    expect(jsonErr.error).toBe('Invalid JSON request payload.');

    const notFoundApi = await fetch(`${baseUrl}/api/unknown/endpoint`, {
      headers: { Authorization: 'Bearer token_gym_alpha' },
    });
    expect(notFoundApi.status).toBe(404);
    const notFoundBody = (await notFoundApi.json()) as { error: string };
    expect(notFoundBody.error).toBe('API route not found.');
  });
});
