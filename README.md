# BuildGrid

**Construction cost intelligence for homeowners and small contractors.**

BuildGrid brings budgets, parties, inventory, transactions, attendance, tasks, procurement and project operations into one synchronized workspace. BuildGrid Insight helps compare recorded expenses and estimate the next comparable construction phase, without treating unverified prices or quality claims as facts.

- [Live application](https://rsamadrita.github.io/onsite-clone/)
- [Competition evidence pack](CODEX-EVIDENCE.md) · [Agent instructions](AGENTS.md)
- [Synthetic demo walkthrough](docs/DEMO.md) · [Architecture and security](docs/ARCHITECTURE.md)
- [GitHub Actions checks](https://github.com/rSamadrita/onsite-clone/actions)

## Run locally

Use Node 24 (the CI version). The app defaults to Firebase. To develop with isolated test data, start the local Auth/Firestore emulators; Java 25+ is required by the current emulator toolchain.

```sh
npm ci
npx -y firebase-tools@latest emulators:start --only auth,firestore --project demo-onsite
# In a separate terminal:
REACT_APP_BACKEND=firebase REACT_APP_FIREBASE_EMULATOR=true npm start
```

For the deployed Firebase configuration, see [FIREBASE_MIGRATION.md](FIREBASE_MIGRATION.md) and [AUTH_SETUP.md](AUTH_SETUP.md). Avoid using real credentials or personal records in development and screenshots.

## Features

- Private workspaces with Firebase authentication (Google, email/password, or username/password) and role-based membership.
- Firestore synchronization of project data across signed-in devices, validated documents and revision checking.
- Projects, party records, transactions, inventory movements, attendance and task tracking.
- Project operations including BOQ, approvals, procurement, billing and reconciliation. See [OPERATIONS.md](OPERATIONS.md) for scope and limits.
- BuildGrid Insight: filtered cost summaries, duplicate-payment review, party comparisons, phase budget variance, comparable quote arithmetic and quantity-normalized next-phase scenarios, and quality-first procurement review using existing approved quotes and orders.
- Responsive dashboard, accessible controls, reports and CSV exports.

The local cost assistant is deterministic and does not require a paid AI service. Optional Gemini is disabled unless explicitly configured with App Check; automatic web research is not enabled. See [AI-ASSISTANT.md](AI-ASSISTANT.md).

## Verify and build

```sh
CI=true npm test -- --watchAll=false --runInBand --testTimeout=30000
npm run test:firebase
CI=true REACT_APP_BACKEND=firebase REACT_APP_FIREBASE_EMULATOR=false npm run build
node scripts/verify-submission.mjs
```

GitHub Actions runs the unit/UI suite (including selected axe accessibility checks), isolated Firebase emulator tests, production build, and asset/size-budget checks. See [engineering review](docs/ENGINEERING-REVIEW.md) and [session log](docs/CODEX-SESSION-LOG.md). GitHub Pages serves the gh-pages branch. Release only a tested build; retain prior assets and verify the live stylesheet and application after publication. No billing upgrade or paid hosting is required for current local-analysis functionality, subject to free-tier quotas.

The historical Express/MongoDB implementation remains available only as an explicit alternative: [legacy instructions](docs/LEGACY-EXPRESS.md).

## Competition provenance

This project existed before the workshop. The repository preserves the pre-workshop commits and the subsequent assisted enhancements. Eligibility of an existing project and exact lifecycle terminology must be confirmed with the organizer. No claim is made that all code originated during the competition.
