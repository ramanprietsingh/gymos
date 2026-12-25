# GymOS Phase 0 — Firebase Setup Checklist

## Provisioned & Verified in Phase 0
- [x] **Firebase Project Provisioned**: `gen-lang-client-0092816644` (`firebase-applet-config.json` generated via `ProvisionFirebase` RPC)
- [x] **Cloud Firestore Database Provisioned**: `ai-studio-90ba7dde-0afb-4eee-99df-ba5e997b0907` (Enterprise edition)
- [x] **Firebase Web SDK Initialized**: `src/lib/firebase.ts` passes `firebaseConfig.firestoreDatabaseId` explicitly
- [x] **Firestore Startup Connectivity Check**: `testConnection()` via `getDocFromServer(doc(db, 'test', 'connection'))`
- [x] **Firebase Authentication (Google Sign-In)**: Configured via `ProvisionFirebase` RPC using `signInWithPopup`
- [x] **Schema Intermediate Representation**: `firebase-blueprint.json` (21 platform & organization entities/paths)
- [x] **Hardened Firestore Security Rules**: `DRAFT_firestore.rules` audited with `@firebase/eslint-plugin-security-rules`, promoted to `firestore.rules`, and deployed via `DeployRules` RPC
- [x] **Structured Firestore Error Handling**: `src/lib/firestoreErrors.ts` (`handleFirestoreError`) + `src/components/ErrorBoundary.tsx`

## Pending / Blocked for Later Phases (Honest Status)
- [ ] **BLOCKED (Phase 1+ Console Action)**: Email/Password Auth provider — only Google Sign-In is provisioned by default; Email/Password requires enabling in Firebase Console Authentication > Sign-in method if desired for Phase 1.
- [ ] **PENDING (Phase 1/3)**: Firebase Storage bucket rules (`storage.rules`) for member profile photos & documents.
- [ ] **PENDING (Phase 1/3)**: Cloud Functions deployment for Razorpay webhooks, server-side invoice generation, and scheduled renewal reminders.
- [ ] **PENDING (Phase 3)**: Firebase Cloud Messaging (FCM) push notifications & VAPID key setup.
- [ ] **BLOCKED (Production Gate)**: Separate `development`, `staging`, and `production` Firebase projects (currently running single AI Studio provisioned project).
- [ ] **PENDING (Phase 1+)**: Composite Firestore indexes (`firestore.indexes.json`) as Phase 1 queries are added.
