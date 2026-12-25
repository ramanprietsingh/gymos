import type { Request, Response, NextFunction } from 'express';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };
import { fetchFirestoreDocWithUserToken } from './firestoreRest.ts';
import {
  BLUEPRINT_LIMITS,
  type BranchScope,
  type OrgRole,
  type OrgStatus,
  type PlatformAdminRole,
  type TrustedAuthContext,
} from '../src/types/gymos.ts';

// Initialize Admin SDK strictly for stateless ID token verification (requires no IAM).
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });

export interface TokenVerifier {
  verifyIdToken(token: string): Promise<DecodedIdToken>;
}

export type DocFetcher = <T = Record<string, unknown>>(
  docPath: string,
  idToken: string
) => Promise<T | null>;

export interface AuthDependencies {
  verifier: TokenVerifier;
  fetchDoc: DocFetcher;
  ownerEmail: string;
}

export const defaultAuthDependencies: AuthDependencies = {
  verifier: {
    verifyIdToken: (token: string) => getAuth(adminApp).verifyIdToken(token),
  },
  fetchDoc: fetchFirestoreDocWithUserToken,
  ownerEmail: (process.env.PLATFORM_OWNER_EMAIL || 'ramanprietsingh@gmail.com').toLowerCase(),
};

export interface AuthenticatedRequest extends Request {
  authContext?: TrustedAuthContext;
  idToken?: string;
}

interface PlatformAdminDoc {
  uid: string;
  email: string;
  displayName: string;
  role: PlatformAdminRole;
  status: 'ACTIVE' | 'SUSPENDED';
}

interface UserMembershipDoc {
  uid: string;
  email: string;
  portalRole: 'SUPER_ADMIN' | 'GYM_ADMIN';
  organizationId?: string;
  branchScope?: BranchScope;
  authorizedBranchIds?: string[];
  status: 'ACTIVE' | 'SUSPENDED';
}

interface OrganizationDoc {
  id: string;
  name: string;
  status: OrgStatus;
}

interface OrganizationUserDoc {
  uid: string;
  organizationId: string;
  role: OrgRole;
  branchScope: BranchScope;
  authorizedBranchIds: string[];
  status: 'ACTIVE' | 'SUSPENDED';
}

export async function resolveTrustedAuthContext(
  idToken: string,
  deps: AuthDependencies = defaultAuthDependencies
): Promise<TrustedAuthContext> {
  const decoded = await deps.verifier.verifyIdToken(idToken);
  const uid = decoded.uid;
  const email = (decoded.email || '').toLowerCase();
  const emailVerified = decoded.email_verified === true;
  const displayName = typeof decoded.name === 'string' && decoded.name.trim()
    ? decoded.name.trim()
    : email.split('@')[0] || 'User';

  if (!emailVerified) {
    throw Object.assign(new Error('Email verification is required.'), { statusCode: 403 });
  }

  // 1. Check trusted Platform Owner (from runtime env) or /platform_admins/{uid}
  if (email && email === deps.ownerEmail) {
    return {
      uid,
      email,
      emailVerified,
      displayName,
      portalRole: 'SUPER_ADMIN',
      platformRole: 'SUPER_ADMIN',
      authorizedBranchIds: [],
    };
  }

  const platformAdmin = await deps.fetchDoc<PlatformAdminDoc>(
    `platform_admins/${uid}`,
    idToken
  );
  if (platformAdmin && platformAdmin.status === 'ACTIVE') {
    return {
      uid,
      email,
      emailVerified,
      displayName: platformAdmin.displayName || displayName,
      portalRole: 'SUPER_ADMIN',
      platformRole: platformAdmin.role,
      authorizedBranchIds: [],
    };
  }

  // 2. Check trusted Gym Admin membership in /user_memberships/{uid} and verify org + orgUser
  const membership = await deps.fetchDoc<UserMembershipDoc>(
    `user_memberships/${uid}`,
    idToken
  );

  if (
    membership &&
    membership.status === 'ACTIVE' &&
    membership.portalRole === 'GYM_ADMIN' &&
    membership.organizationId &&
    BLUEPRINT_LIMITS.ID_PATTERN.test(membership.organizationId)
  ) {
    const orgId = membership.organizationId;
    const [org, orgUser] = await Promise.all([
      deps.fetchDoc<OrganizationDoc>(`organizations/${orgId}`, idToken),
      deps.fetchDoc<OrganizationUserDoc>(`organizations/${orgId}/organization_users/${uid}`, idToken),
    ]);

    if (!org || !orgUser || orgUser.status !== 'ACTIVE') {
      throw Object.assign(new Error('Organization membership is inactive or missing.'), {
        statusCode: 403,
      });
    }

    if (org.status === 'SUSPENDED' || org.status === 'CANCELLED') {
      throw Object.assign(new Error(`Organization account is ${org.status.toLowerCase()}.`), {
        statusCode: 403,
      });
    }

    return {
      uid,
      email,
      emailVerified,
      displayName,
      portalRole: 'GYM_ADMIN',
      organizationId: org.id,
      organizationName: org.name,
      orgStatus: org.status,
      orgRole: orgUser.role,
      branchScope: orgUser.branchScope,
      authorizedBranchIds: Array.isArray(orgUser.authorizedBranchIds)
        ? orgUser.authorizedBranchIds
        : [],
    };
  }

  return {
    uid,
    email,
    emailVerified,
    displayName,
    portalRole: 'UNBOARDED',
    authorizedBranchIds: [],
  };
}

export function createAuthMiddleware(deps: AuthDependencies = defaultAuthDependencies) {
  return async function requireAuth(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing or invalid Authorization Bearer token.' });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token || token.length > 8192) {
      res.status(401).json({ error: 'Invalid Bearer token format.' });
      return;
    }

    try {
      const ctx = await resolveTrustedAuthContext(token, deps);
      req.authContext = ctx;
      req.idToken = token;
      next();
    } catch (err) {
      const status =
        typeof err === 'object' && err !== null && 'statusCode' in err
          ? Number((err as { statusCode: number }).statusCode)
          : 401;
      const message = err instanceof Error ? err.message : 'Authentication failed.';
      res.status(status).json({ error: message });
    }
  };
}

export function requireSuperAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.authContext) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.authContext.portalRole !== 'SUPER_ADMIN') {
    res.status(403).json({
      error: 'Access denied. Super Admin authorization required.',
      code: 'FORBIDDEN_SUPER_ADMIN_ONLY',
    });
    return;
  }
  next();
}

export function requireGymAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.authContext) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.authContext.portalRole !== 'GYM_ADMIN' || !req.authContext.organizationId) {
    res.status(403).json({
      error: 'Access denied. Active Gym Admin organization membership required.',
      code: 'FORBIDDEN_GYM_ADMIN_ONLY',
    });
    return;
  }
  next();
}

function extractStrictStringField(
  source: Record<string, unknown> | undefined,
  key: string
): { present: boolean; valid: boolean; value?: string } {
  if (!source || !(key in source) || source[key] === undefined) {
    return { present: false, valid: true };
  }
  const raw = source[key];
  if (typeof raw !== 'string') {
    return { present: true, valid: false };
  }
  return { present: true, valid: true, value: raw };
}

/**
 * Enforces strict multi-tenant & branch isolation.
 * Never trusts organizationId or branchId supplied by client query/params/body.
 */
export function enforceTenantAndBranchAccess(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const ctx = req.authContext;
  if (!ctx || ctx.portalRole !== 'GYM_ADMIN' || !ctx.organizationId) {
    res.status(403).json({ error: 'Tenant context unavailable.' });
    return;
  }

  const orgSources = [
    extractStrictStringField(req.params as Record<string, unknown>, 'orgId'),
    extractStrictStringField(req.query as Record<string, unknown>, 'organizationId'),
    extractStrictStringField(req.body as Record<string, unknown> | undefined, 'organizationId'),
  ];

  for (const field of orgSources) {
    if (!field.present) continue;
    if (!field.valid || (field.value && field.value !== ctx.organizationId)) {
      res.status(403).json({
        error: 'Cross-tenant access denied. Organization mismatch.',
        code: 'TENANT_ISOLATION_VIOLATION',
      });
      return;
    }
  }

  const branchSources = [
    extractStrictStringField(req.params as Record<string, unknown>, 'branchId'),
    extractStrictStringField(req.query as Record<string, unknown>, 'branchId'),
    extractStrictStringField(req.body as Record<string, unknown> | undefined, 'branchId'),
  ];

  for (const field of branchSources) {
    if (!field.present) continue;
    if (!field.valid) {
      res.status(403).json({
        error: 'Branch access denied. Invalid branch parameter.',
        code: 'BRANCH_ISOLATION_VIOLATION',
      });
      return;
    }
    if (
      field.value &&
      ctx.orgRole !== 'GYM_ADMIN' &&
      ctx.branchScope === 'RESTRICTED' &&
      !ctx.authorizedBranchIds.includes(field.value)
    ) {
      res.status(403).json({
        error: 'Branch access denied. You are not authorized for this branch.',
        code: 'BRANCH_ISOLATION_VIOLATION',
      });
      return;
    }
  }

  next();
}

/**
 * Blocks all mutating / financial / destructive requests while in Safe Preview Mode.
 */
export function rejectInPreviewMode(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const previewHeader = req.headers['x-gymos-preview-mode'];
  const headerValues = Array.isArray(previewHeader) ? previewHeader : [previewHeader];
  const headerPreview = headerValues.some(
    (v) => typeof v === 'string' && v.trim().toLowerCase() === 'true'
  );

  const previewQuery = req.query?.preview;
  const queryValues = Array.isArray(previewQuery) ? previewQuery : [previewQuery];
  const queryPreview = queryValues.some(
    (v) => typeof v === 'string' && (v.trim() === '1' || v.trim().toLowerCase() === 'true')
  );

  if (headerPreview || queryPreview) {
    res.status(403).json({
      error: 'Destructive and financial actions are disabled in Preview Mode.',
      code: 'PREVIEW_MODE_READ_ONLY',
    });
    return;
  }
  next();
}
