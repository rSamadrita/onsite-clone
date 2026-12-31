# Codex work log — genuine session records

Use this log during the build challenge, not a reconstructed transcript. No personal workspace data, credentials or private screenshots should be added.

## 31 Dec 2026 — quality-first procurement
- Owner brief (verbatim): "can you improve score by implementing the improvements, but with no cost alright"
- Model: GPT-6.2 coding assistant; exact user-selected reasoning effort is not exposed in this session. Do not claim a particular effort value or other model was used.
- Why the approach: the goal involves multiple files, approval/data scope, arithmetic, tests and deployment. It needs careful reasoning and verification, not just cosmetic changes. No new cloud service or AI calls.
- Understand/plan: identified existing procurement records and the gap between unit price and compliant landed cost.
- Design: reuse approved request, quotes and orders; rank comparable quantities only, require quality/validity/delivery/charge checks, export a local review.
- Implement: pure procurementReview calculation, accessible React panel, project-scoped selection and invalidation; skip closed assistant calculations.
- Test: synthetic fixtures for cheaper but unverified quotes, partial/expired quotes, malformed amounts/dates, ties, commitments, CSV safety, keyboard and axe checks; expanded emulator client/role coverage.
- Review: preserve Firebase rules and existing data, avoid quality claims, reset stale confirmations, no new database writes. See ENGINEERING-REVIEW.md.
- Deploy/automate: production build and existing GitHub workflows; manifest and gzipped-size budget check; release verification appended to CODEX-EVIDENCE.md.
- Human decision: owner requested no cost and previously restored existing theme. Human review of results and actual purchasing evidence is still pending.
- Historical exact model/effort from earlier sessions: unknown; owner should supply original session metadata rather than backfill guesses.

## Template for future sessions
Record date, actual user prompt, model and reasoning effort exactly as displayed, why that configuration was chosen, lifecycle stage, commands/test outputs, source commit/PR, owner review and limitations. Use sanitised original screenshots if the competition requires them. Claims should be reproducible from the repository and Actions logs.
