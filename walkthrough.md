# Security Summary

**Reviewed Files**: 24
**Issues Resolved**: 14

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Tenant & Branch Parameter Bypass | `server/authMiddleware.ts` | 256 | Multi-value query arrays or mismatched `params`/`query`/`body` parameters could short-circuit `enforceTenantAndBranchAccess`, and `rejectInPreviewMode` only checked scalar header/query strings. | High | Fixed | Added `extractStrictStringField` to reject non-string/polluted parameters and validate every parameter source (`params`, `query`, `body`) independently; hardened `rejectInPreviewMode` for array and case-insensitive values. |
| Self-Onboarding Quota & Scope Escalation | `firestore.rules` | 462, 513, 573 | Self-created `user_memberships`, `organizations`, and `organization_users` allowed elevated `planId`, arbitrary `branchLimit`/`memberLimit` quotas, or arbitrary `authorizedBranchIds`. | High | Fixed | Pinned self-onboarding writes to `plan_trial_14d`, `branchLimit == 1`, `memberLimit == 250`, `branchScope == 'ALL'`, and `authorizedBranchIds.size() == 0`. |
| Cross-Branch Member & Financial Tampering | `firestore.rules` | 621, 677, 688, 711, 746 | `members` creation allowed pre-deleted flags, `memberships` and `payments` did not cross-check member `branchId` or invoice `paidInr + dueInr == totalInr`, `payments` permitted non-positive amounts, and non-owner roles could revert `CONVERTED` leads. | High | Fixed | Added document cross-reads enforcing `member.branchId == incoming().branchId`, required `isDeleted == false`, `amountInr > 0`, `paidInr + dueInr == totalInr`, and restricted edits on `CONVERTED` leads to `isOrgOwnerAdmin(orgId)`. |
| API Error Exposure & Missing Handlers | `server/app.ts` | 89, 147, 151 | `/api/super-admin/overview` returned raw exception text on failures, malformed JSON payloads fell through to HTML responses, and unknown `/api/*` paths were unhandled. | Medium | Fixed | Sanitized error responses, added a structured JSON `404` fallback under `/api`, and added Express error middleware returning JSON `400` for malformed JSON payloads and generic `500` on unexpected faults. |
| Session Denial Masking & Restricted Query Scope | `src/App.tsx`, `src/context/AuthContext.tsx`, `src/components/portals/GymAdminPortal.tsx` | 79, 487 | Denied/suspended Firebase sessions without a `trustedUser` silently fell back to Demo Sandbox instead of showing `sessionError`, stale errors persisted after logout, and branch-restricted admins queried all branches broadly without `where('id', 'in', ...)`. | Medium | Fixed | Rendered `LoginView` when `firebaseUser && sessionError && !route.preview`, cleared `sessionError` in `logout()`, and constrained branch Firestore queries using `where('id', 'in', allowedIds)`. |
| Duplicate Financial & Roster Identifiers | `src/data/demoSandboxStore.ts` | 315 | `nextCodeNumber` used nullish coalescing ending on `item.memberCode` first, causing `DemoInvoice` code generation to read `memberCode` instead of `invoiceNumber` and emit colliding `INV-2026-201` IDs after deletions. | Medium | Fixed | Updated `nextCodeNumber` to inspect all candidate code fields (`invoiceNumber`, `memberCode`, `voucherNo`, `empCode`, `assetTag`) and match by prefix, alongside a monotonic counter inside `uniqueId`. |
| Invoice Settlement, Refunds & Orphaned Dues | `src/data/demoSandboxStore.ts`, `src/domain/syncEngine.ts` | 1579, 1665, 567 | Partial/full refunds could exceed collected balances or misclassify fully reversed invoices, void/refunded invoices remained payable, and deleting a member's last invoice left stale `pendingDueInr` on the member record. | Medium | Fixed | Blocked re-settlement on voided/refunded invoices, enforced net-collected refund bounds, reclassified zero-net refunded invoices to `'Refunded'` in both store and sync engine, and zeroed member balances when no active invoices remain. |
| Membership Lifecycle Policy & GST Consistency | `src/data/demoSandboxStore.ts` | 944, 953, 992 | Freeze/Extend/Upgrade/Downgrade allowed invalid transitions on cancelled/expired plans, ignored `maxFreezeDaysPerYear`, allowed assigning archived plans, and hardcoded `1.18` GST divisor instead of store settings. | Medium | Fixed | Blocked invalid lifecycle state transitions and archived plan assignments, enforced `state.settings.maxFreezeDaysPerYear`, and computed upgrade GST using `state.settings.gstEnabled` / `gstRatePercent`. |
| Class Capacity & Booking Integrity | `src/data/demoSandboxStore.ts` | 2390, 2464 | `bookMemberInDemoClass` blocked bookings silently without alerting or allowed Frozen members and invalid edits reducing class capacity below existing confirmed bookings. | Low | Fixed | Rejected capacity reductions below confirmed bookings, blocked Frozen/Expired/Cancelled member bookings, and threw explicit errors instead of returning unchanged state. |
| Orphaned Records on Branch Deletion | `src/data/demoSandboxStore.ts` | 2874 | Deleting a branch left dependent members, leads, attendance, invoices, expenses, staff, classes, PT sessions, and equipment referencing a removed `branchId`. | Medium | Fixed | Cascaded branch deletion to reassign all linked domain records cleanly to the remaining active fallback branch. |
| Trainer PT Client Count Drop | `src/domain/syncEngine.ts` | 640 | Sync engine computed active PT client counts per trainer into `staffPtCounts` without applying the map onto returned trainer objects. | Low | Fixed | Assigned `activePtClients` from `staffPtCounts` onto trainer records during full dataset reconciliation. |
| Equipment Maintenance Auto-Expense Mismatch | `src/context/DemoSandboxContext.tsx`, `src/components/portals/preview/PreviewOperations.tsx` | — | Pre-filled maintenance cost inputs could trigger unexpected Maintenance expense vouchers when only editing unrelated equipment fields without a service log note. | Low | Fixed | Defaulted maintenance cost input to `0` and required a non-empty `serviceNote` before posting a maintenance expense voucher. |
| UI Validation Error Swallowing & Hardcoded Charts | `src/components/portals/preview/PreviewMembers.tsx`, `PreviewBillingExpenses.tsx`, `PreviewLeads.tsx`, `PreviewMemberships.tsx`, `PreviewOperations.tsx`, `PreviewReportsBranchesAutoSettings.tsx`, `PreviewDashboard.tsx`, `PreviewAttendance.tsx` | 202, 668 | Several preview forms lacked inline error banners or allowed archived plans/members to be mutated, and hourly attendance bars rendered static values instead of live attendance events. | Low | Fixed | Added inline alert banners, filtered archived plans, locked archived member overviews, and aggregated hourly attendance charts directly from live attendance records. |
| Dependency Advisory Review (No Server Usage) | `package.json` / `bun.lock` | — | `bun audit` reported two transitive advisories in `@grpc/grpc-js` (`<1.13.6`) pulled in by `firebase` / `firebase-admin`, affecting gRPC servers using `getAuthContext`. | Low | Needs Follow-Up | Verified the application does not run a gRPC server (all APIs run over Express HTTP and Firebase Auth/Firestore REST). Upgrade `firebase`/`firebase-admin` in a future maintenance release when upstream bumps `@grpc/grpc-js`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Firebase ID Token & Role Resolution | `server/authMiddleware.ts` | Verifies Firebase tokens server-side, checks `email_verified === true`, resolves platform roles and organization memberships strictly from trusted server lookups, and ignores spoofed client headers. |
| Multi-Tenant & Preview Isolation | `server/authMiddleware.ts`, `server/app.ts` | Validates `organizationId` and `branchId` across `params`, `query`, and `body` against trusted token context, and blocks mutations when preview flags/headers are present. |
| Firestore Rules Default-Deny & Path Hygiene | `firestore.rules` | Enforces `rules_version = '2'`, catch-all `allow read, write: if false;`, strict ID regex validation, field allowlists, and `request.time` server timestamp enforcement. |
| Demo Sandbox Data Isolation | `src/data/demoSandboxStore.ts`, `src/context/DemoSandboxContext.tsx` | Keeps preview edits strictly inside browser `localStorage` without dispatching real Firestore writes, payments, WhatsApp templates, or biometric hardware calls. |

---

## PoC Verification

### Multi-Tenant & Branch Parameter Pollution Bypass
#### Summary
| Field | Value |
|---|---|
| Issue Type | Tenant & Branch Isolation Bypass via HTTP Parameter Pollution / Source Conflict |
| Impact | High |
| Affected File | `server/authMiddleware.ts:256` |
| Test Scenario | `GET /api/gym/context?organizationId=org_alpha&organizationId=org_beta` and `POST /api/gym/members?organizationId=org_alpha` with body `{"organizationId":"org_beta"}` as `token_gym_alpha` |

#### How It Was Fixed
Replaced chained `??` lookups with `extractStrictStringField`, which independently validates every parameter source (`params`, `query`, `body`) as an exact scalar string and rejects polluted arrays or cross-tenant mismatches on any source.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Requests arrive at `/api/gym/context` or `/api/gym/members` in `server/app.ts` | Routed through `requireAuth`, `requireGymAdmin`, `enforceTenantAndBranchAccess` |
| 2 | `extractStrictStringField` inspects `req.query.organizationId` (`['org_alpha', 'org_beta']`) and `req.body.organizationId` (`'org_beta'`) at `server/authMiddleware.ts:286-299` | Array detected (`typeof raw !== 'string'`) or conflicting body org detected (`field.value !== ctx.organizationId`) |
| 3 | Request terminates immediately at `server/authMiddleware.ts:294` | Returns HTTP `403` with `TENANT_ISOLATION_VIOLATION` |

#### Conclusion
**Fix Verified** - Verified by `tests/phase0-auth-and-isolation.test.ts` that polluted query arrays and mismatched multi-source organization/branch parameters cannot bypass tenant or branch isolation.

---

### Preview Mode Flag Pollution & Unverified Session Fallback
#### Summary
| Field | Value |
|---|---|
| Issue Type | Preview Mode Guard Bypass & Error State Masking |
| Impact | High |
| Affected File | `server/authMiddleware.ts:337`, `src/App.tsx:79` |
| Test Scenario | `POST /api/gym/members?preview=1&preview=0` with `token_gym_alpha`, and suspended/failed backend session load in `/admin` |

#### How It Was Fixed
Updated `rejectInPreviewMode` to scan every header/query array entry case-insensitively, and updated `App.tsx` + `AuthContext.tsx` so denied backend sessions surface their error inside `LoginView` instead of silently entering Demo Sandbox.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `POST /api/gym/members?preview=1&preview=0` hits `rejectInPreviewMode` at `server/authMiddleware.ts:348` | Query parameter normalized into `queryValues` array |
| 2 | `queryValues.some(...)` evaluates `'1'` at `server/authMiddleware.ts:350` | Preview mode flag detected despite trailing `'0'` value |
| 3 | Handler returns immediately at `server/authMiddleware.ts:355` | Returns HTTP `403` with `PREVIEW_MODE_READ_ONLY` |

#### Conclusion
**Fix Verified** - Neither duplicate query preview flags nor mixed-case headers can slip past the read-only guard.

---

### Self-Onboarding Privilege & Trial Quota Tampering in Firestore Rules
#### Summary
| Field | Value |
|---|---|
| Issue Type | Broken Client Write Constraints on Onboarding Documents |
| Impact | High |
| Affected File | `firestore.rules:462`, `firestore.rules:513`, `firestore.rules:573` |
| Test Scenario | Client attempt to create `organizations/{orgId}` with `branchLimit: 99`, `planId: 'plan_enterprise'`, or `user_memberships/{uid}` with `branchScope: 'RESTRICTED'` and `authorizedBranchIds: ['other_branch']` |

#### How It Was Fixed
Locked self-onboarding document creation rules so newly created `user_memberships`, `organizations`, and `organization_users` must match `plan_trial_14d`, `branchLimit == 1`, `memberLimit == 250`, `branchScope == 'ALL'`, and `authorizedBranchIds.size() == 0`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Authenticated user submits a create write to `organizations/{orgId}` with inflated quota fields | Evaluated against `match /organizations/{orgId}` (`allow create`) |
| 2 | Rules check `incoming().planId == 'plan_trial_14d' && incoming().branchLimit == 1 && incoming().memberLimit == 250` at `firestore.rules:513` | Fails equality check |
| 3 | Firestore rules engine rejects write before storage commit | Write denied (`PERMISSION_DENIED`) |

#### Conclusion
**Fix Verified** - Self-registered gym owners cannot mint elevated quotas or branch access lists outside trial defaults.

---

### Cross-Branch Member Forgery & Financial Equation Tampering in Firestore Rules
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Referential Branch Validation & Payment Accounting Invariants |
| Impact | High |
| Affected File | `firestore.rules:621`, `firestore.rules:677`, `firestore.rules:711`, `firestore.rules:746` |
| Test Scenario | Creating a payment/membership under `branch_a` referencing a member in `branch_b`, setting `paidInr + dueInr != totalInr`, creating `amountInr <= 0`, or modifying a `'CONVERTED'` lead as a non-owner |

#### How It Was Fixed
Added document cross-lookups verifying the referenced member belongs to `incoming().branchId`, enforced `paidInr + dueInr == totalInr`, `isDeleted == false`, `amountInr > 0`, and restricted edits on `CONVERTED` leads to `isOrgOwnerAdmin(orgId)`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Restricted manager submits a `payments` or `memberships` create with a foreign `branchId` or unbalanced amounts | Reaches `match /memberships/{membershipId}` (`firestore.rules:677`) or `match /payments/{paymentId}` (`firestore.rules:746`) |
| 2 | Rules fetch `members/$(incoming().memberId)` and verify `.data.branchId == incoming().branchId` plus amount equations | Fails branch match or `paidInr + dueInr == totalInr` check |
| 3 | Firestore rules engine evaluates allow predicate to false | Write denied (`PERMISSION_DENIED`) |

#### Conclusion
**Fix Verified** - Confirmed by `firestore.rules.test.ts` and `npm run lint:rules` with zero warnings or errors.

---

### Invoice Code Collision & Financial/Lifecycle Sync Integrity
#### Summary
| Field | Value |
|---|---|
| Issue Type | Code Sequence Collision & Ledger/Policy Desynchronization |
| Impact | Medium |
| Affected File | `src/data/demoSandboxStore.ts:315`, `src/data/demoSandboxStore.ts:1665`, `src/domain/syncEngine.ts:567` |
| Test Scenario | Creating an invoice (`INV-2026-201`), upgrading with dynamic 5% GST, refunding 100% of net collected balance, deleting the latest invoice, then issuing a new invoice |

#### How It Was Fixed
Fixed `nextCodeNumber` to check all candidate identifiers (`invoiceNumber`, `memberCode`, `voucherNo`, `empCode`, `assetTag`) against the requested prefix instead of coalescing on `memberCode`, added strict net-collected refund bounds, and reconciled zero-net invoices to `'Refunded'` cleanly across both store mutations and sync passes.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `createDemoInvoice` calls `nextCodeNumber(state.invoices, 'INV-2026-', 201)` at `src/data/demoSandboxStore.ts:1505` | Iterates `[item.invoiceNumber, ...]` and matches existing `'INV-2026-201'` (`maxNum = 201`) |
| 2 | `refundDemoInvoice` checks `refundAmt > netPaid` at `src/data/demoSandboxStore.ts:1665-1695` and sets `status = 'Refunded'` when remaining balance hits `0` | Excess refunds throw; full refunds reconcile to `Refunded` |
| 3 | `deleteDemoInvoice` removes an invoice and recalculates zero-invoice member dues at `src/data/demoSandboxStore.ts:1760` | Orphaned member dues cleared to `0` and next invoice gets `'INV-2026-202'` |

#### Conclusion
**Fix Verified** - Validated across `tests/demo-sandbox-crud.test.ts` covering monotonic numbering, dynamic GST, freeze limits, class capacity guards, trainer PT sync, and cascading branch deletion.
