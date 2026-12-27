# Firebase Spark deployment

Firebase project `onsite-7b00d`, Standard Firestore in Mumbai (`asia-south1`). The React application defaults to Firebase and builds for GitHub Pages at `/onsite-clone/`. The former Express transport is retained only for explicit `REACT_APP_BACKEND=express` or legacy UI tests. Never deploy with `REACT_APP_FIREBASE_EMULATOR=true`.

## Features
- Firebase email/password registration, email verification, login, password reset, password change and per-browser persistent or session-only authentication.
- Authenticated users get their own workspace; invite verified users using private expiring links, with Admin, Project manager, Site supervisor, Finance and Viewer roles.
- Cloud Firestore is the authoritative data store: one validated document per domain record; separate private profile, feedback and business card. Firestore's server rules enforce membership, permitted module operations, verified identity, field schema, and revision increments. Atomic transactions reject stale revisions; listeners refresh data after server-confirmed changes.
- Sign out all devices updates a Firestore revocation cutoff checked by the rules and session restoration. Firebase's SDK session is not an administrator-issued per-device credential; remote single-device revocation is not implemented. Sign-out-all removes application data access for earlier auth sessions, even if a Firebase ID token has not yet expired.
- No paid Functions, Cloud Run, MongoDB hosting, or service account keys are required. Invitations are created as manually shareable links instead of automatic email, which requires a trusted mail service.
- Existing browser-only data is not uploaded automatically. Existing demo records remain in that browser's local storage; new Firebase accounts require verified registration. Explicit migration of legacy records requires mapping the old account and validating each record.

## Checks
- `CI=true npm test -- --watchAll=false --runInBand --testTimeout=30000`
- `npm run test:firebase` uses local Auth/Firestore emulators on Java 25+. In a Java 21 environment the emulator suite was run with Firebase CLI 15.0.0; the latest CLI is used to validate/deploy the real project.
- `npm run build` and `npx -y firebase-tools@latest deploy --only firestore --project onsite-7b00d`
- Rules are a reviewed prototype, tested for access isolation, role escalation, invitations and session revocation. Additional independent security review is recommended before enrolling a large team; Firestore rules validate records and role permissions, but do not enforce every multi-record inventory/accounting invariant of the previous Express server. Large cascades are limited and financial records should be independently audited.
