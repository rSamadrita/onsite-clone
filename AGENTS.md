# BuildGrid — repository instructions for coding agents

## Product and constraints
- BuildGrid is an original construction management workspace for homeowners and small contractors. Prefer useful, testable workflows over UI imitation.
- Preserve the approved crimson (#8B1221), cream cards, white canvas, shadows, and responsive layout unless the owner explicitly asks to change them.
- Production is React/Redux Toolkit on GitHub Pages with Firebase Auth and Firestore (project onsite-7b00d). Stay on Spark; do not enable billing, paid Functions, storage, or external AI services without approval.
- Express/MongoDB is a legacy alternative, not the public website backend. Keep both existing CI paths green.
- Read README.md, FIREBASE_MIGRATION.md, AUTH_SETUP.md, OPERATIONS.md, AI-ASSISTANT.md and CODEX-EVIDENCE.md before making changes; inspect impacted source and tests first.

## Engineering and safety
- Keep calculations pure in src/utils; add regression tests for scope, empty/malformed data and edge cases. Never sum material costs twice or confuse cash outflows with accounting profit.
- Treat Firestore rules as the authoritative authorization boundary; preserve UID/workspace/project membership, field validation and concurrent revision checks. Do not rely on hidden buttons for access control.
- Do not access real account records for tests. Use synthetic fixtures and the Auth/Firestore emulators with demo-onsite. Never log or commit passwords, tokens, App Check debug secrets, real addresses, supplier PII, or production exports.
- For project cost intelligence, show scope, assumptions and uncertainty. Do not manufacture internet prices or infer physical completion/quality from transactions. Structural changes require qualified engineer approval.
- Use semantic controls, keyboard focus, labels, meaningful contrast, and mobile-friendly layouts. No full WCAG conformance claim without audit.

## Verify before shipping
Use Node 24 (as in CI). From the repository root:
1. npm ci
2. CI=true npm test -- --watchAll=false --runInBand --testTimeout=30000
3. npm run test:firebase (Java 25+, local emulators; never production)
4. CI=true REACT_APP_BACKEND=firebase REACT_APP_FIREBASE_EMULATOR=false npm run build
5. node scripts/verify-submission.mjs
If legacy code changes, also run npm ci --prefix server, npm run test:server with test MongoDB, and npm run build:fullstack.
- Keep commits narrowly scoped. Never force-push or erase history. Review changed files, build and CI before deploying. Do not change Firebase Console or publish new security rules as a side effect of frontend edits.
- Update the evidence pack with actual work, model/effort if visible, relevant commit, command/results and limitations. Mark unknown evidence unknown; never invent historical prompts or results.
- Procurement review is read-only: compare approved request/quote/order records, account for commitments, require like-for-like evidence and landed extras, and reset stale checks. Do not turn an eligible estimate into a purchase order or verified quality rating.
- Preserve selected axe accessibility regressions, keyboard and contrast tests; use the production no-source-map build for the release-size gate. Document real device testing separately.
- Maintain docs/CODEX-SESSION-LOG.md and docs/ENGINEERING-REVIEW.md with actual acceptance criteria, evidence, limitations and owner decisions.
