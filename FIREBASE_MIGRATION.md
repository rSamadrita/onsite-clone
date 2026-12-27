# Firebase Spark migration (draft)

Target: existing Firebase project `onsite-7b00d`, Standard Firestore in `asia-south1`, GitHub Pages `/onsite-clone/`. No Cloud Functions, paid billing, Admin SDK credentials, or client-stored passwords are required.

## Implemented foundation

- `src/firebase/client.js`: public web SDK initialization.
- `src/firebase/account.js`: real email/password registration, verification, sign-in, per-device persistence, password reset/change and sign-out; private profile keyed by Firebase Authentication UID.
- `src/firebase/projects.js`: isolated personal workspace creation, project create/update, and real-time project listener with cleanup returned to the caller.
- `firestore.rules`: deny-by-default prototype with owner-only profile and personal workspace/project access; verified email required for project access; strict field, range, timestamp and ownership validation. The owner can register a profile before verification but cannot read or update it until verified. No role fields are writable. All other paths, workspace/project deletion and sharing are deliberately denied.
- `tests/firestore.rules.test.mjs`: emulator scenarios for unauthenticated reads, UID forgery, invalid field types/ranges, permission escalation, cross-user isolation, immutable fields and missing parent document.

## Verification

`npm test -- --watchAll=false --runInBand` and `npm run build` verify existing React code. `npm run test:rules` runs Firestore rules tests against the local emulator (latest Firebase CLI requires Java 25+). `npx -y firebase-tools@latest deploy --only firestore:rules --dry-run --project onsite-7b00d` compiles rules without publishing.

## Release gates (not implemented)

This branch intentionally does not replace `src/utils/api.js` or the existing login routes. The current client and Express API remain unchanged. Do not deploy as a Firebase production migration yet. The remaining work is to move all workspace domains to validated records and atomic operations, integrate the auth/profile SDK with Redux session restoration and UI, implement secure invitation and membership authorization, cross-device session invalidation, migration of any legacy data, and configure and test the GitHub Pages build base. Firestore security rules cannot enforce arbitrary nested Redux snapshot business invariants; avoid a single unrestricted JSON document. Keep personal profile data separate from shared workspace member records. Device-level remote revocation and automated invitation e-mail require a separately designed solution; do not claim they work with plain Firebase client SDK. Do not publish prototype rules or frontend until this is reviewed, emulator tests pass, and the production release gate is satisfied.
