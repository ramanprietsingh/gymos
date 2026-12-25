// server.ts
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import express2 from "express";
import dotenv from "dotenv";

// server/app.ts
import express from "express";

// server/authMiddleware.ts
import { initializeApp, getApps, getApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

// firebase-applet-config.json
var firebase_applet_config_default = {
  projectId: "gen-lang-client-0092816644",
  appId: "1:607931643379:web:983833031d0d258c000e86",
  apiKey: "AIzaSyAb25c_Wok2g6hcAfAWU5EaYYM__TjQXQs",
  authDomain: "gen-lang-client-0092816644.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-90ba7dde-0afb-4eee-99df-ba5e997b0907",
  storageBucket: "gen-lang-client-0092816644.firebasestorage.app",
  messagingSenderId: "607931643379",
  measurementId: "",
  oAuthClientId: "607931643379-duerscg84nsiffdh0355nter6gdu9mdu.apps.googleusercontent.com",
  recaptchaSiteKey: ""
};

// server/firestoreRest.ts
var FIRESTORE_BASE_URL = `https://firestore.googleapis.com/v1/projects/${firebase_applet_config_default.projectId}/databases/${firebase_applet_config_default.firestoreDatabaseId}/documents`;
function decodeFirestoreValue(val) {
  if (!val) return void 0;
  if ("stringValue" in val) return val.stringValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return val.doubleValue;
  if ("booleanValue" in val) return val.booleanValue;
  if ("timestampValue" in val) return val.timestampValue;
  if ("nullValue" in val) return null;
  if ("arrayValue" in val) {
    return (val.arrayValue.values ?? []).map((v) => decodeFirestoreValue(v));
  }
  if ("mapValue" in val) {
    const out = {};
    const fields = val.mapValue.fields ?? {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return void 0;
}
function decodeFirestoreDoc(doc) {
  if (!doc || !doc.fields) return null;
  const result = {};
  for (const [key, value] of Object.entries(doc.fields)) {
    result[key] = decodeFirestoreValue(value);
  }
  return result;
}
async function fetchFirestoreDocWithUserToken(docPath, idToken) {
  const cleanPath = docPath.replace(/^\/+/, "");
  const url = `${FIRESTORE_BASE_URL}/${cleanPath}`;
  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${idToken}`,
      Accept: "application/json"
    }
  });
  if (res.status === 404 || res.status === 403) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`Firestore REST GET failed (${res.status})`);
  }
  const data = await res.json();
  return decodeFirestoreDoc(data);
}
async function listFirestoreCollectionWithUserToken(collectionPath, idToken, pageSize = 50) {
  const cleanPath = collectionPath.replace(/^\/+/, "");
  const url = `${FIRESTORE_BASE_URL}/${cleanPath}?pageSize=${Math.min(Math.max(pageSize, 1), 100)}`;
  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${idToken}`,
      Accept: "application/json"
    }
  });
  if (res.status === 403 || res.status === 404) {
    return [];
  }
  if (!res.ok) {
    throw new Error(`Firestore REST LIST failed (${res.status})`);
  }
  const data = await res.json();
  return (data.documents ?? []).map((doc) => decodeFirestoreDoc(doc)).filter((d) => d !== null);
}

// src/types/gymos.ts
var BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  SLUG_PATTERN: /^[a-z0-9-]+$/,
  BRANCH_CODE_PATTERN: /^[A-Z0-9_-]+$/,
  FLAG_KEY_PATTERN: /^[a-z0-9_]+$/,
  ID_MAX_LENGTH: 128,
  NAME_MIN_LENGTH: 2,
  NAME_MAX_LENGTH: 120,
  CITY_MAX_LENGTH: 80,
  EMAIL_MAX_LENGTH: 160,
  PHONE_MIN_LENGTH: 6,
  PHONE_MAX_LENGTH: 20,
  SUBJECT_MAX_LENGTH: 140,
  DESCRIPTION_MAX_LENGTH: 2e3
};

// server/authMiddleware.ts
var adminApp = getApps().length ? getApp() : initializeApp({ projectId: firebase_applet_config_default.projectId });
var defaultAuthDependencies = {
  verifier: {
    verifyIdToken: (token) => getAuth(adminApp).verifyIdToken(token)
  },
  fetchDoc: fetchFirestoreDocWithUserToken,
  ownerEmail: (process.env.PLATFORM_OWNER_EMAIL || "ramanprietsingh@gmail.com").toLowerCase()
};
async function resolveTrustedAuthContext(idToken, deps = defaultAuthDependencies) {
  const decoded = await deps.verifier.verifyIdToken(idToken);
  const uid = decoded.uid;
  const email = (decoded.email || "").toLowerCase();
  const emailVerified = decoded.email_verified === true;
  const displayName = typeof decoded.name === "string" && decoded.name.trim() ? decoded.name.trim() : email.split("@")[0] || "User";
  if (!emailVerified) {
    throw Object.assign(new Error("Email verification is required."), { statusCode: 403 });
  }
  if (email && email === deps.ownerEmail) {
    return {
      uid,
      email,
      emailVerified,
      displayName,
      portalRole: "SUPER_ADMIN",
      platformRole: "SUPER_ADMIN",
      authorizedBranchIds: []
    };
  }
  const platformAdmin = await deps.fetchDoc(
    `platform_admins/${uid}`,
    idToken
  );
  if (platformAdmin && platformAdmin.status === "ACTIVE") {
    return {
      uid,
      email,
      emailVerified,
      displayName: platformAdmin.displayName || displayName,
      portalRole: "SUPER_ADMIN",
      platformRole: platformAdmin.role,
      authorizedBranchIds: []
    };
  }
  const membership = await deps.fetchDoc(
    `user_memberships/${uid}`,
    idToken
  );
  if (membership && membership.status === "ACTIVE" && membership.portalRole === "GYM_ADMIN" && membership.organizationId && BLUEPRINT_LIMITS.ID_PATTERN.test(membership.organizationId)) {
    const orgId = membership.organizationId;
    const [org, orgUser] = await Promise.all([
      deps.fetchDoc(`organizations/${orgId}`, idToken),
      deps.fetchDoc(`organizations/${orgId}/organization_users/${uid}`, idToken)
    ]);
    if (!org || !orgUser || orgUser.status !== "ACTIVE") {
      throw Object.assign(new Error("Organization membership is inactive or missing."), {
        statusCode: 403
      });
    }
    if (org.status === "SUSPENDED" || org.status === "CANCELLED") {
      throw Object.assign(new Error(`Organization account is ${org.status.toLowerCase()}.`), {
        statusCode: 403
      });
    }
    return {
      uid,
      email,
      emailVerified,
      displayName,
      portalRole: "GYM_ADMIN",
      organizationId: org.id,
      organizationName: org.name,
      orgStatus: org.status,
      orgRole: orgUser.role,
      branchScope: orgUser.branchScope,
      authorizedBranchIds: Array.isArray(orgUser.authorizedBranchIds) ? orgUser.authorizedBranchIds : []
    };
  }
  return {
    uid,
    email,
    emailVerified,
    displayName,
    portalRole: "UNBOARDED",
    authorizedBranchIds: []
  };
}
function createAuthMiddleware(deps = defaultAuthDependencies) {
  return async function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ error: "Missing or invalid Authorization Bearer token." });
      return;
    }
    const token = authHeader.slice("Bearer ".length).trim();
    if (!token || token.length > 8192) {
      res.status(401).json({ error: "Invalid Bearer token format." });
      return;
    }
    try {
      const ctx = await resolveTrustedAuthContext(token, deps);
      req.authContext = ctx;
      req.idToken = token;
      next();
    } catch (err) {
      const status = typeof err === "object" && err !== null && "statusCode" in err ? Number(err.statusCode) : 401;
      const message = err instanceof Error ? err.message : "Authentication failed.";
      res.status(status).json({ error: message });
    }
  };
}
function requireSuperAdmin(req, res, next) {
  if (!req.authContext) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  if (req.authContext.portalRole !== "SUPER_ADMIN") {
    res.status(403).json({
      error: "Access denied. Super Admin authorization required.",
      code: "FORBIDDEN_SUPER_ADMIN_ONLY"
    });
    return;
  }
  next();
}
function requireGymAdmin(req, res, next) {
  if (!req.authContext) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  if (req.authContext.portalRole !== "GYM_ADMIN" || !req.authContext.organizationId) {
    res.status(403).json({
      error: "Access denied. Active Gym Admin organization membership required.",
      code: "FORBIDDEN_GYM_ADMIN_ONLY"
    });
    return;
  }
  next();
}
function extractStrictStringField(source, key) {
  if (!source || !(key in source) || source[key] === void 0) {
    return { present: false, valid: true };
  }
  const raw = source[key];
  if (typeof raw !== "string") {
    return { present: true, valid: false };
  }
  return { present: true, valid: true, value: raw };
}
function enforceTenantAndBranchAccess(req, res, next) {
  const ctx = req.authContext;
  if (!ctx || ctx.portalRole !== "GYM_ADMIN" || !ctx.organizationId) {
    res.status(403).json({ error: "Tenant context unavailable." });
    return;
  }
  const orgSources = [
    extractStrictStringField(req.params, "orgId"),
    extractStrictStringField(req.query, "organizationId"),
    extractStrictStringField(req.body, "organizationId")
  ];
  for (const field of orgSources) {
    if (!field.present) continue;
    if (!field.valid || field.value && field.value !== ctx.organizationId) {
      res.status(403).json({
        error: "Cross-tenant access denied. Organization mismatch.",
        code: "TENANT_ISOLATION_VIOLATION"
      });
      return;
    }
  }
  const branchSources = [
    extractStrictStringField(req.params, "branchId"),
    extractStrictStringField(req.query, "branchId"),
    extractStrictStringField(req.body, "branchId")
  ];
  for (const field of branchSources) {
    if (!field.present) continue;
    if (!field.valid) {
      res.status(403).json({
        error: "Branch access denied. Invalid branch parameter.",
        code: "BRANCH_ISOLATION_VIOLATION"
      });
      return;
    }
    if (field.value && ctx.orgRole !== "GYM_ADMIN" && ctx.branchScope === "RESTRICTED" && !ctx.authorizedBranchIds.includes(field.value)) {
      res.status(403).json({
        error: "Branch access denied. You are not authorized for this branch.",
        code: "BRANCH_ISOLATION_VIOLATION"
      });
      return;
    }
  }
  next();
}
function rejectInPreviewMode(req, res, next) {
  const previewHeader = req.headers["x-gymos-preview-mode"];
  const headerValues = Array.isArray(previewHeader) ? previewHeader : [previewHeader];
  const headerPreview = headerValues.some(
    (v) => typeof v === "string" && v.trim().toLowerCase() === "true"
  );
  const previewQuery = req.query?.preview;
  const queryValues = Array.isArray(previewQuery) ? previewQuery : [previewQuery];
  const queryPreview = queryValues.some(
    (v) => typeof v === "string" && (v.trim() === "1" || v.trim().toLowerCase() === "true")
  );
  if (headerPreview || queryPreview) {
    res.status(403).json({
      error: "Destructive and financial actions are disabled in Preview Mode.",
      code: "PREVIEW_MODE_READ_ONLY"
    });
    return;
  }
  next();
}

// server/previewSandbox.ts
function getIsolatedPreviewSandboxData() {
  return {
    isPreviewData: true,
    label: "PREVIEW MODE \u2014 ISOLATED SANDBOX DATA",
    organization: {
      id: "preview_sandbox_org",
      name: "Apex Iron Athletics (Preview Sandbox)",
      city: "Bengaluru",
      state: "Karnataka",
      status: "ACTIVE",
      planName: "Growth Multi-Branch (Sandbox)"
    },
    branches: [
      {
        id: "preview_branch_indiranagar",
        name: "Indiranagar Flagship (Sandbox)",
        code: "BLR-IND",
        city: "Bengaluru",
        activeMembers: 412,
        todayCollectionsInr: 48500
      },
      {
        id: "preview_branch_koramangala",
        name: "Koramangala Studio (Sandbox)",
        code: "BLR-KOR",
        city: "Bengaluru",
        activeMembers: 278,
        todayCollectionsInr: 31200
      }
    ],
    kpis: {
      activeMembers: 690,
      newMembersThisMonth: 48,
      expiringSoon: 27,
      todayAttendance: 318,
      todayCollectionsInr: 79700,
      outstandingDuesInr: 64500,
      monthlyRevenueInr: 1145e3,
      monthlyExpensesInr: 582e3,
      estimatedProfitInr: 563e3,
      openLeads: 39
    },
    sampleMembers: [
      {
        id: "preview_m_01",
        memberCode: "GYM-1042",
        fullName: "Aarav Mehta (Sample)",
        branchName: "Indiranagar Flagship (Sandbox)",
        planName: "Annual Transformation",
        status: "ACTIVE",
        dueInr: 0
      },
      {
        id: "preview_m_02",
        memberCode: "GYM-1043",
        fullName: "Priya Nair (Sample)",
        branchName: "Koramangala Studio (Sandbox)",
        planName: "Quarterly Strength",
        status: "ACTIVE",
        dueInr: 4500
      },
      {
        id: "preview_m_03",
        memberCode: "GYM-1044",
        fullName: "Rohan Deshmukh (Sample)",
        branchName: "Indiranagar Flagship (Sandbox)",
        planName: "Monthly All-Access",
        status: "EXPIRED",
        dueInr: 3200
      },
      {
        id: "preview_m_04",
        memberCode: "GYM-1045",
        fullName: "Kavya Sharma (Sample)",
        branchName: "Koramangala Studio (Sandbox)",
        planName: "Personal Training 24",
        status: "FROZEN",
        dueInr: 0
      }
    ]
  };
}

// server/app.ts
function createApiApp(deps = defaultAuthDependencies) {
  const app = express();
  const requireAuth = createAuthMiddleware(deps);
  app.disable("x-powered-by");
  app.use(express.json({ limit: "256kb" }));
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      service: "gymos-platform",
      phase: "PHASE_0_FOUNDATION",
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  app.get("/api/auth/session", requireAuth, (req, res) => {
    res.json({
      user: req.authContext
    });
  });
  app.get("/api/super-admin/overview", requireAuth, requireSuperAdmin, async (req, res) => {
    try {
      const idToken = req.idToken;
      const [orgs, plans] = await Promise.all([
        listFirestoreCollectionWithUserToken("organizations", idToken, 100),
        listFirestoreCollectionWithUserToken("subscription_plans", idToken, 50)
      ]);
      const activeGyms = orgs.filter((o) => o.status === "ACTIVE").length;
      const trialAccounts = orgs.filter((o) => o.status === "TRIAL").length;
      const suspendedGyms = orgs.filter((o) => o.status === "SUSPENDED").length;
      res.json({
        phase: "PHASE_0_FOUNDATION",
        metrics: {
          totalRegisteredGyms: orgs.length,
          activeGyms,
          trialAccounts,
          suspendedGyms,
          activeSubscriptions: activeGyms,
          expiringSubscriptions: 0,
          mrrInr: 0,
          arrInr: 0,
          totalPlans: plans.length
        },
        organizations: orgs,
        plans,
        integrations: {
          firebaseAuth: "CONNECTED",
          cloudFirestore: "CONNECTED",
          razorpay: "PENDING_PHASE_3",
          whatsappBusiness: "PENDING_PHASE_3",
          biometricBridge: "PENDING_PHASE_3"
        }
      });
    } catch (err) {
      console.error("Failed to load super-admin platform overview:", err);
      res.status(500).json({ error: "Failed to load platform overview." });
    }
  });
  app.get("/api/super-admin/preview-sandbox", requireAuth, requireSuperAdmin, (_req, res) => {
    res.json(getIsolatedPreviewSandboxData());
  });
  app.get(
    "/api/gym/context",
    requireAuth,
    requireGymAdmin,
    enforceTenantAndBranchAccess,
    (req, res) => {
      res.json({
        organizationId: req.authContext.organizationId,
        organizationName: req.authContext.organizationName,
        orgStatus: req.authContext.orgStatus,
        orgRole: req.authContext.orgRole,
        branchScope: req.authContext.branchScope,
        authorizedBranchIds: req.authContext.authorizedBranchIds
      });
    }
  );
  app.post(
    "/api/gym/members",
    requireAuth,
    rejectInPreviewMode,
    requireGymAdmin,
    enforceTenantAndBranchAccess,
    (_req, res) => {
      res.status(501).json({
        error: "Member write workflows unlock in Phase 1 after Phase 0 sign-off.",
        code: "PHASE_1_PENDING"
      });
    }
  );
  app.post(
    "/api/gym/payments",
    requireAuth,
    rejectInPreviewMode,
    requireGymAdmin,
    enforceTenantAndBranchAccess,
    (_req, res) => {
      res.status(501).json({
        error: "Financial payment workflows unlock in Phase 1/3 after Phase 0 sign-off.",
        code: "PHASE_1_PENDING"
      });
    }
  );
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API route not found." });
  });
  app.use((err, _req, res, _next) => {
    const isSyntaxErr = typeof err === "object" && err !== null && "type" in err && err.type === "entity.parse.failed";
    if (isSyntaxErr) {
      res.status(400).json({ error: "Invalid JSON request payload." });
      return;
    }
    console.error("Unhandled API middleware error:", err);
    res.status(500).json({ error: "Internal server error." });
  });
  return app;
}

// server.ts
dotenv.config();
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var PORT = Number(process.env.PORT) || 3e3;
var isProduction = process.env.NODE_ENV === "production" || process.argv.includes("--prod");
async function startServer() {
  const app = createApiApp();
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true"
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    const indexHtml = path.join(distDir, "index.html");
    app.use(express2.static(distDir));
    app.get("*", (_req, res) => {
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(503).send("Build output missing. Run npm run build first.");
      }
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`GymOS server listening on http://0.0.0.0:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start GymOS server:", err);
  process.exit(1);
});
