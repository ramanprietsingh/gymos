import express, { type NextFunction, type Request, type Response } from 'express';
import {
  createAuthMiddleware,
  defaultAuthDependencies,
  enforceTenantAndBranchAccess,
  rejectInPreviewMode,
  requireGymAdmin,
  requireSuperAdmin,
  type AuthDependencies,
  type AuthenticatedRequest,
} from './authMiddleware.ts';
import { listFirestoreCollectionWithUserToken } from './firestoreRest.ts';
import { getIsolatedPreviewSandboxData } from './previewSandbox.ts';
import type { OrganizationRecord, SubscriptionPlanRecord } from '../src/types/gymos.ts';

export function createApiApp(deps: AuthDependencies = defaultAuthDependencies) {
  const app = express();
  const requireAuth = createAuthMiddleware(deps);

  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));

  // Baseline security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Public health check (no secrets or tenant data)
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'gymos-platform',
      phase: 'PHASE_0_FOUNDATION',
      timestamp: new Date().toISOString(),
    });
  });

  // Trusted Session & Role Resolution
  app.get('/api/auth/session', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({
      user: req.authContext,
    });
  });

  // =========================================================================
  // SUPER ADMIN PORTAL APIs (/super-admin)
  // =========================================================================

  app.get('/api/super-admin/overview', requireAuth, requireSuperAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const idToken = req.idToken!;
      const [orgs, plans] = await Promise.all([
        listFirestoreCollectionWithUserToken<OrganizationRecord>('organizations', idToken, 100),
        listFirestoreCollectionWithUserToken<SubscriptionPlanRecord>('subscription_plans', idToken, 50),
      ]);

      const activeGyms = orgs.filter((o) => o.status === 'ACTIVE').length;
      const trialAccounts = orgs.filter((o) => o.status === 'TRIAL').length;
      const suspendedGyms = orgs.filter((o) => o.status === 'SUSPENDED').length;

      res.json({
        phase: 'PHASE_0_FOUNDATION',
        metrics: {
          totalRegisteredGyms: orgs.length,
          activeGyms,
          trialAccounts,
          suspendedGyms,
          activeSubscriptions: activeGyms,
          expiringSubscriptions: 0,
          mrrInr: 0,
          arrInr: 0,
          totalPlans: plans.length,
        },
        organizations: orgs,
        plans,
        integrations: {
          firebaseAuth: 'CONNECTED',
          cloudFirestore: 'CONNECTED',
          razorpay: 'PENDING_PHASE_3',
          whatsappBusiness: 'PENDING_PHASE_3',
          biometricBridge: 'PENDING_PHASE_3',
        },
      });
    } catch (err) {
      console.error('Failed to load super-admin platform overview:', err);
      res.status(500).json({ error: 'Failed to load platform overview.' });
    }
  });

  app.get('/api/super-admin/preview-sandbox', requireAuth, requireSuperAdmin, (_req, res) => {
    res.json(getIsolatedPreviewSandboxData());
  });

  // =========================================================================
  // GYM ADMIN PORTAL APIs (/admin)
  // =========================================================================

  app.get(
    '/api/gym/context',
    requireAuth,
    requireGymAdmin,
    enforceTenantAndBranchAccess,
    (req: AuthenticatedRequest, res) => {
      res.json({
        organizationId: req.authContext!.organizationId,
        organizationName: req.authContext!.organizationName,
        orgStatus: req.authContext!.orgStatus,
        orgRole: req.authContext!.orgRole,
        branchScope: req.authContext!.branchScope,
        authorizedBranchIds: req.authContext!.authorizedBranchIds,
      });
    }
  );

  // Example guarded mutation endpoint verifying preview-mode block + tenant isolation
  app.post(
    '/api/gym/members',
    requireAuth,
    rejectInPreviewMode,
    requireGymAdmin,
    enforceTenantAndBranchAccess,
    (_req, res) => {
      res.status(501).json({
        error: 'Member write workflows unlock in Phase 1 after Phase 0 sign-off.',
        code: 'PHASE_1_PENDING',
      });
    }
  );

  app.post(
    '/api/gym/payments',
    requireAuth,
    rejectInPreviewMode,
    requireGymAdmin,
    enforceTenantAndBranchAccess,
    (_req, res) => {
      res.status(501).json({
        error: 'Financial payment workflows unlock in Phase 1/3 after Phase 0 sign-off.',
        code: 'PHASE_1_PENDING',
      });
    }
  );

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const isSyntaxErr =
      typeof err === 'object' &&
      err !== null &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.parse.failed';
    if (isSyntaxErr) {
      res.status(400).json({ error: 'Invalid JSON request payload.' });
      return;
    }
    console.error('Unhandled API middleware error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
