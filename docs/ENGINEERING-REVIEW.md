# Engineering review — quality-first procurement (31 December 2026)

## Problem and acceptance criteria

The cheapest recorded supplier quote is not necessarily the cheapest compliant purchase. Delivery, tax, testing, quality requirements, validity and previously approved orders matter. BuildGrid must help identify the lowest *eligible estimated landed cost*, without inventing rates, inspecting personal data or promising engineering safety.

| ID | Acceptance criterion | Verification |
|---|---|---|
| P1 | Only selected project's approved material request and linked quotations are displayed | Assistant UI scope-switch regression; pure test for unrelated request |
| P2 | Approved orders reduce uncommitted quantity; no new order when fully covered | Pure test: partial, full, excess and corrupt commitment |
| P3 | Draft/expired/future/invalid dates, incorrect quantity and late delivery are excluded | Pure calculation tests |
| P4 | Explicit landed charges, quality confirmation and evidence required; ties are shown | Pure tests, UI interaction and keyboard checkbox |
| P5 | Supplier comparison exports a dated, formula-safe CSV, not an actual order | CSV test and UI mock of download |
| P6 | New commitments and project changes clear local assessments | UI rerender and project-switch tests |
| P7 | Real Firebase Auth/Firestore emulator clients see approved request, quote and order; viewer cannot edit | Expanded tests/firebase.integration.test.cjs |
| P8 | New controls have programmatic names and selected axe checks pass | procurementReviewUi.test.jsx; manual visual accessibility review pending |
| P9 | Frontend is built without enabling new Firebase features, automated release check verifies all referenced assets and enforces bundle-size budgets | Firebase CI and scripts/verify-submission.mjs |

## Decisions and threat model

- Use existing Operations registers (request, quote, order) already protected by Firestore rules. No additional reads/writes beyond existing workspace sync; no rules or schema deployment, no new network calls or paid APIs.
- Restrict estimates to quotations for exactly the remaining uncommitted quantity. Do not extrapolate a bulk rate to smaller orders. A user can request a new quote in Operations.
- Require the user to enter all additional landed charges (zero only when confirmed), actual delivery date and technical approval/certificate reference, and affirm like-for-like grade/unit/specification. No service verifies the reference; an eligible label is not certification.
- Approved requests, quote details and commitments are the scope invalidation key; local assessment reset on changes. Session-only inputs are not persisted or transmitted. Export only when the user clicks.
- Approval rules and viewer access are tested with synthetic emulator accounts. No changes were made to production authentication, rules, or billing; production manual tests remain separate.
- Existing assistant used to calculate even while closed. Memoized scope/filter calculations and skip analysis while closed; clear stale quote, question, phase, and research inputs on project changes. This is a code-level optimization, not a measured performance gain.
- Automated gzip budgets: entry JS <=175 KiB, entry CSS <=25 KiB, individual lazy JS/CSS <=250 KiB, total referenced JS/CSS <=450 KiB. These are regression limits, not speed measurements.
- Axe checks cover selected structural rules in the new controls, not visual contrast or all pages. Retain existing token contrast tests; keyboard, zoom, mobile and screen-reader user review remains required.

## Manual acceptance, use synthetic data only

1. Create a test workspace on an emulator or authorized demo account. Create project, request and supplier quotes in Operations, moving Draft → Submitted → Approved.
2. Use an upcoming required date and valid quote dates. Request 100 boxes. Quote A at ₹70 plus ₹3,000 extra; B at ₹90, no extras. For both, confirm matching specification with evidence and timely delivery. B should rank first: ₹9,000 vs A's ₹10,000. A third low-rate quote with unconfirmed quality must remain ineligible.
3. Approve a 40-unit order. The reviewer now shows 60 uncommitted, clears stale confirmations, and excludes 100-unit quotes. Obtain a fresh 60-unit quote instead of extrapolating a discounted rate.
4. Export CSV and verify amounts, evidence labels, and review statuses. Confirm no order or transaction was posted by review.
5. Open a second authorized browser/device, confirm same workspace records and new commitments appear; sign in to an unrelated synthetic account and confirm isolation.
6. At 200% zoom and a narrow viewport, verify keyboard navigation, visible focus, readable wrapping, labels, and no critical clipping; repeat with a screen reader. Record actual results.
7. Verify Firebase Spark billing setting and current deployed rules in Console. Do not upgrade billing.

## Residual limits

No full accounting reconciliation, market-price verification, automated web research, independent product certification, or real-device WCAG conformance claim. The test suite is not a substitute for owner review of real supplier documents and production OAuth configuration.
