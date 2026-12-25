# GymOS — Build Status

**Current Phase:** PHASE 0 — FOUNDATION  
**Phase 0 Acceptance Status:** READY FOR USER REVIEW & SIGN-OFF  
**Next Phase:** PHASE 1 — CORE MVP (Waiting for explicit user approval)

---

## Completed in Phase 0
1. **Project Architecture & Folder Structure**:
   - Full-stack Express + Vite + React + TypeScript + Tailwind CSS architecture (`server.ts`, `server/`, `src/`).
   - Shared domain types & blueprint-synchronized validation constants (`src/types/gymos.ts`).
2. **Database Schema & Security Rules**:
   - `firebase-blueprint.json` defining 21 Platform and Organization-scoped collections.
   - `security_spec.md` defining Data Invariants & Dirty Dozen adversarial payloads.
   - `DRAFT_firestore.rules` & deployed `firestore.rules` implementing all Eight Pillars (default-deny catch-all, email verification gate, bootstrapped owner check, `isValid[Entity]` strict key/size validation, `isValidId` path hardening, `existsAfter`/`getAfter` atomic onboarding, `affectedKeys().hasOnly` update locking, immutable audit/attendance logs, zero blanket reads, and zero automatic Super Admin access to private gym subcollections).
   - ESLint security rules check (`@firebase/eslint-plugin-security-rules`) passed with 0 errors.
3. **Authentication & Trusted Role Routing**:
   - `server/authMiddleware.ts` verifying Firebase ID tokens (`verifyIdToken`) and resolving trusted role/organization/branch context via caller-authenticated Firestore REST (`server/firestoreRest.ts`), ignoring client-supplied roles or tenant IDs.
   - `src/context/AuthContext.tsx` & `src/App.tsx` implementing protected SPA routes (`/super-admin`, `/admin`, `/gym-admin`, `/onboarding`, `/login`), defaulting `/` to the **Gym Admin Safe Preview System** for instant evaluation while keeping authenticated routes strictly guarded via `AccessDeniedView` (403).
4. **Two Separate Portals & Complete Interactive Gym Admin Demo Sandbox Mode**:
   - **Super Admin Portal (`/super-admin`)**: 14 navigation modules (`Platform Dashboard`, `Organization Management`, `Gym Onboarding`, `Subscription Plans`, `Subscription Management`, `Trials Management`, `Platform Billing`, `Platform Payments`, `Feature Flags`, `Usage & Limits`, `Support Tickets`, `Integrations Monitoring`, `Platform Settings`, `Audit Logs`) + **Switch to Gym Admin View** button and honest integration states (`CONNECTED`, `NOT CONFIGURED`, `SIMULATOR (TEST DATA)`).
   - **Gym Admin Portal (`/admin`, `/gym-admin`)**: 14 navigation modules (`Dashboard`, `Members`, `Memberships`, `Leads`, `Attendance`, `Billing`, `Expenses`, `Staff`, `Classes`, `Equipment`, `Reports`, `Branches`, `Automations`, `Settings`) with strict tenant/branch isolation and zero Super Admin controls.
   - **Interactive Demo Sandbox Mode (`/` & `/admin?preview=1`)**: Unmistakable `DEMO SANDBOX` banner, isolated fictional **Apex Iron Athletics** seed dataset (`src/data/previewDemoData.ts`: 50 members, 12 plans, 20 leads, 30 attendance records marked `TEST DATA`, 20 invoices, 15 expenses, 8 staff / 6 trainers, 8 classes + 4 PT trackers, 15 equipment assets, 2 branches, 7 automations), browser-persisted sandbox CRUD engine (`src/data/demoSandboxStore.ts`, `src/context/DemoSandboxContext.tsx`) enabling Add/Edit/Delete & lifecycle actions across all 14 modules with **Reset Demo Data** confirmation, while keeping all real backend API mutation routes strictly blocked (`403 PREVIEW_MODE_READ_ONLY`) and external Razorpay/WhatsApp/biometric calls strictly simulated.
5. **Akaal Innovations Branding, Legal Modals & Responsive Design System**:
   - **GymOS by Akaal Innovations** (`Akaal Innovations India Pvt. Ltd.`) logo (`/assets/aistudio/logo_635a9338.png`), `BrandFooter`, and interactive `LegalModal` (`About GymOS`, `Contact Support`, `Terms of Service`, `Privacy Policy`) across portals, login, onboarding, and access-denied views.
   - Clean light SaaS theme (`#F8FAFC` canvas, `#FFFFFF` surfaces, `#0F172A` navy, `#1D4ED8` blue accents), tabular numerals (`JetBrains Mono`), `Plus Jakarta Sans` + `DM Sans` typography, and English/Hindi (`en` / `hi`) switcher (`src/i18n/translations.ts`).

## Pending Work (Phases 1–5 — Intentionally Not Built Yet)
- **Phase 1 (Core MVP)**: Full Member CRM CRUD, Membership Plans & Lifecycle (Create/Renew/Freeze/Extend/Upgrade/Cancel), Lead CRM stages, Manual/QR Attendance check-in, Billing/Partial Payments/GST Invoices.
- **Phase 2 (Operations)**: Expenses & Profitability ledger, Staff/HR records, Classes & PT sessions, Equipment Maintenance, PDF/Excel/CSV Exports.
- **Phase 3 (Integrations)**: Server-side Razorpay orders/webhooks, Official WhatsApp Business Platform templates & logs, Biometric Device Bridge & hardware validation.
- **Phase 4 (Intelligence)**: Daily Business Briefing, Churn Risk Indicators, Revenue Leakage Detector, Peak-Hour Intelligence, Migration Assistant.
- **Phase 5 (Scale)**: Advanced multi-branch analytics, Android companion app, Member Portal, Reception Kiosk.

## Blocked / External Prerequisites
- **Email/Password Login**: Currently using provisioned Google Sign-In (`signInWithPopup`). Email/Password requires Firebase Console enablement if needed in Phase 1.
- **Razorpay / WhatsApp / Biometric Hardware**: No credentials configured yet (`BLOCKED` until Phase 3).
- **Separate Staging & Production Firebase Projects**: Pending environment provisioning before production launch.
