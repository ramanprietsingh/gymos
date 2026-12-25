# GymOS Phase 0 — Security Specification (Payload-First Security TDD)

## 1. Core Data & Multi-Tenant Invariants

1. **Zero Public Super Admin Escalation**: No client can create or elevate a document in `/platform_admins/{adminUid}` or set `portalRole: 'SUPER_ADMIN'` in `/user_memberships/{uid}` unless they are the verified platform owner (`request.auth.token.email == 'ramanprietsingh@gmail.com' && request.auth.token.email_verified == true`) or an existing active `SUPER_ADMIN`.
2. **Strict Organization Isolation (Master Gate)**: A Gym Admin belonging to Organization A (`org_alpha`) can never `get`, `list`, `create`, `update`, or `delete` any document under `/organizations/org_beta/...` or top-level organization records where `resource.data.organizationId != org_alpha`.
3. **Branch Restriction Enforcement**: A `BRANCH_MANAGER` with `branchScope == 'RESTRICTED'` and `authorizedBranchIds == ['branch_1']` cannot read or mutate records carrying `branchId == 'branch_2'`, even within their own organization.
4. **No Automatic Super Admin Access to Private Gym Data**: Platform Admins manage `/organizations/{orgId}` metadata, subscriptions, platform billing, support tickets, and audit logs, but `firestore.rules` explicitly denies Super Admin reads/writes on `/organizations/{orgId}/members/*`, `/payments/*`, `/leads/*`, `/attendance_events/*` unless explicitly authorized as an `organization_user`.
5. **Email Verification Gate**: All authenticated read/write operations require `request.auth != null && request.auth.token.email_verified == true`.
6. **Immutable Financial & Audit Logs**: `platform_audit_logs`, `organizations/{orgId}/audit_logs`, and `organizations/{orgId}/attendance_events` are append-only (`allow update, delete: if false;`).
7. **Server-Time Integrity**: All `createdAt` and `updatedAt` timestamps on Firestore writes must equal `request.time`.
8. **Strict Key Allowlisting & Type/Size Guards**: Every collection write uses `isValid[Entity](incoming())` with `keys().hasAll(...)`, `keys().hasOnly(...)`, `isValidId()` regex validation (`^[a-zA-Z0-9_\\-]+$`), and bounded `.size()` checks on every string and array.

---

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Path / Endpoint | Malicious Payload / Request | Expected Result |
|---|---------------|------------------------|-----------------------------|-----------------|
| 1 | Self-Promotion to Super Admin | `/platform_admins/attackerUid` (create) | `{ uid: "attackerUid", email: "attacker@evil.com", role: "SUPER_ADMIN", status: "ACTIVE" }` as Gym Admin | `PERMISSION_DENIED` |
| 2 | Spoofed Unverified Owner Email | `/platform_admins/spoofUid` (create) | `email: "ramanprietsingh@gmail.com"`, `email_verified: false` | `PERMISSION_DENIED` |
| 3 | Cross-Tenant Organization Read | `/organizations/org_beta` (get) | Authenticated as Gym Admin of `org_alpha` | `PERMISSION_DENIED` / `403` |
| 4 | Cross-Tenant Subcollection List | `/organizations/org_beta/members` (list) | Authenticated as Gym Admin of `org_alpha` | `PERMISSION_DENIED` / `403` |
| 5 | Branch Scope Bypass | `/organizations/org_alpha/members/m2` (get/create) | `branchId: "branch_2"` when user has `authorizedBranchIds: ["branch_1"]` | `PERMISSION_DENIED` |
| 6 | Frontend Role Spoofing on API | `GET /api/super-admin/overview` with header `x-spoof-role: SUPER_ADMIN` | Authenticated as Gym Admin or unauthenticated | `401` / `403 Forbidden` |
| 7 | Shadow / Ghost Field Injection | `/organizations/org_alpha/members/m1` (create) | Valid member fields + `{ isVerified: true, shadowAdmin: true }` | `PERMISSION_DENIED` |
| 8 | Path Variable ID Poisoning | `/organizations/org_alpha/members/bad$id..1500chars` (create) | Invalid ID failing `^[a-zA-Z0-9_\\-]+$` and `<= 128` chars | `PERMISSION_DENIED` |
| 9 | Client Timestamp Backdating | `/organizations/org_alpha/leads/l1` (create) | `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` | `PERMISSION_DENIED` |
| 10 | Immutable Audit Log Tampering | `/platform_audit_logs/log_1` (update/delete) | Even as `SUPER_ADMIN`, attempt to modify or delete audit trail | `PERMISSION_DENIED` |
| 11 | Suspended Organization Access | `/organizations/org_suspended/members/m1` (create) | Org `status == 'SUSPENDED'` | `PERMISSION_DENIED` |
| 12 | Destructive / Financial Action in Preview Mode | `POST /api/gym/members` or billing mutation with `previewMode: true` | Super Admin in Preview Mode attempting write | `403 Preview Mode Read-Only` |
