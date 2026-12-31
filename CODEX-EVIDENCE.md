# BuildGrid — Codex Evidence Pack (working submission)

- Owner: Samadrita Roy
- Public repository: https://github.com/rSamadrita/onsite-clone
- Live release: https://rsamadrita.github.io/onsite-clone/
- Official challenge: https://www.geeksforgeeks.org/build-with-codex-access-code
- Workshop: owner reported last Saturday on 31 Dec 2026, interpreted as 26 Dec 2026. Provisional deadline: 26 Jan 2027. Confirm invite and form cutoff.
- Status: evidence assembled from repository history and current coding work. This is not an official score, and not a submission yet.

## Provenance and eligibility

The codebase predates the workshop: [17 July baseline](https://github.com/rSamadrita/onsite-clone/commit/b178255c1b289f8d57565645ffabbdffa090a956). Enhancements began on 27 December after the reported workshop. Do not represent the entire repository as a new build. Confirm that enhancements to a pre-existing solo project qualify. The owner directs decisions and reviews the result; the coding assistant implements authorized changes.

## Lifecycle coverage matrix

The public challenge page specifies eight stages beginning with Understand and ending with Automate but does not enumerate the middle six. The following is a provisional mapping, pending the official workshop rubric; do not present these labels as organizer-defined.

| Stage | Work and evidence | Status |
|---|---|---|
| 1 Understand | Homeowner's problem: fragmented records and difficult phase-cost comparisons. See README and demo scenario. | Documented retrospectively; owner to validate |
| 2 Plan | Free-tier, synchronized workspace; prioritize engineering and meaningful cost insights over cosmetic churn. See architecture and AGENTS.md. | Documented |
| 3 Design | React/Redux, Firestore boundaries, scoped records and calculation assumptions. See architecture and [Firebase migration](https://github.com/rSamadrita/onsite-clone/commit/793e04600cb30be078770ba311d8f480dd9c4c4b). | Implemented |
| 4 Implement | [Construction operations](https://github.com/rSamadrita/onsite-clone/commit/260029961b24e4a57170cdcbef036cf3c0178d32), [username and Google auth](https://github.com/rSamadrita/onsite-clone/commit/cf3f40c7e3a54959e68b712bbb432eada5deb768), [cost assistant](https://github.com/rSamadrita/onsite-clone/commit/eff648f36d569ad74dbb47845fe33fb9e7c66c9d), next-phase planner in src/utils/phaseForecast.mjs. | Implemented |
| 5 Test | UI regression, calculation fixtures, Firestore rules/integration emulators, token contrast. | CI and local evidence; production manual checks pending |
| 6 Review / Debug | [Party synchronization schema fix](https://github.com/rSamadrita/onsite-clone/commit/0481804a460024d229be7a500f2d725ae2c953ad), [theme rollback after owner review](https://github.com/rSamadrita/onsite-clone/commit/fe69b196772f9b2d465f03e8fa81c22112d406e1). Review limitations in architecture. | Evidence present; independent audit pending |
| 7 Deploy | GitHub Pages, verified previous theme rollout, release builds and rollback history. | New release deployed and live assets verified |
| 8 Automate | Firebase and full-stack CI, release evidence script and automated build manifest checks. [Actions](https://github.com/rSamadrita/onsite-clone/actions). | Configured |

## Actual agent usage and model/effort discipline

| Task/date | Capability used | Model / reasoning effort | Evidence |
|---|---|---|---|
| 27–29 Dec | Repository inspection, implementation, bug fixing, regression testing, Firebase and GitHub deployment | Historical exact session model/effort not verified | Commit links above; original chat / Codex session history to be supplied by owner |
| 31 Dec | Codebase audit, rollback verification, evidence authoring, cost-forecast design, implementation, tests and release verification | GPT-6.2 coding assistant for current work; exact selected reasoning-effort setting not exposed in this session | Current work in repo; actual commands/results below |

Model strategy for future work (not a claim of models already used):
- Fast/low-effort for straightforward documentation or narrow mechanical edits.
- Higher reasoning for authorization, concurrency, safety-sensitive data handling and nontrivial calculations; request a focused test plan and independent human review.
- Record model and effort as displayed in each session, task prompt, chosen approach, tool/test results, commit and owner decision in the log below. Retain genuine sanitized screenshots or exported session evidence if required.
- Do not invent historical transcripts, model switches, screenshots or timings. The model-selection log is still incomplete.

## Quality gates and limitations

- Firebase default, free Spark constraint, no paid AI or production service expansion.
- Test source: src/__tests__/, tests/firestore.rules.test.mjs, tests/firebase.integration.test.cjs. CI runs both Firebase and legacy full-stack workflows.
- Manual production acceptance still requires owner-controlled sign-ins across devices and verification of current console configuration. No claim of full WCAG AA certification, external security audit, or verified vendor market prices.
- [Demo guide](docs/DEMO.md) uses synthetic inputs; forecast is a deterministic scenario, not verified purchasing advice.
- Live web grounding and optional Gemini provisioning are distinct future work; no false claims about AI availability.

## Remaining submission checks
- Confirm workshop date, exact eight stage names and eligibility of prior project.
- Supply sanitized original session evidence (models, reasoning setting, prompts and outputs). Record new work as it happens.
- Run synthetic demo, capture genuine screenshots/video and production manual acceptance checks.
- Review the official submission form and submit only after owner approval.

## 31 December verification log
- Local command: CI=true npm test -- --watchAll=false --runInBand --testTimeout=30000 — 14 suites, 60 tests passed.
- Targeted assistant and forecast tests repeated after adding UI comparison/reset assertions: 2 suites, 10 tests passed.
- Production Firebase build compiled successfully, with existing dependency/Browserslist warnings. Build evidence checker succeeded; release builds omit source maps.
- Previous rollback commit fe69b196: both GitHub Actions verification workflows completed successfully. The new commit CI reran the Firebase emulator checks successfully; local environment Java 21 cannot run the current Java-25-dependent emulator suite.
- No production sign-in or security rule change was performed.

### Published release evidence
- [Source commit 81aa642](https://github.com/rSamadrita/onsite-clone/commit/81aa64246d56f105b9fb5d1c4dab3900f0138f9a).
- [Firebase CI run 29](https://github.com/rSamadrita/onsite-clone/actions/runs/52973181607): completed successfully, including emulator tests, production build and build evidence step.
- [Full-stack CI run 36](https://github.com/rSamadrita/onsite-clone/actions/runs/52973181548): completed successfully.
- [Pages deployment run 44](https://github.com/rSamadrita/onsite-clone/actions/runs/52973353042): completed successfully, [release commit d294ec0](https://github.com/rSamadrita/onsite-clone/commit/d294ec0b053ef8ccd9c7b9aab320a77b62eac53b).
- Live public login page served main.7ed8c4e3.js and main.5b1db3ba.css; cream card token #fff8e8 confirmed. Authenticated planner interactions were tested with synthetic UI fixtures, not a production sign-in.

## Further enhancement — quality-first procurement
- [Engineering review and acceptance matrix](docs/ENGINEERING-REVIEW.md) maps the problem, verification and residual risks to actual source and tests.
- [Codex session log](docs/CODEX-SESSION-LOG.md) records this session's actual owner brief, model identity and unknown reasoning setting, technical decisions and evidence. No historical model selection is invented.
- Originality: link approved request, quotation and order records to quantity-aware landed-cost and user-confirmed quality review; identify cheapest eligible alternative without treating unverified supplier quality as fact. Export a dated decision report locally.
- Engineering: reset stale project/commitment assessments; memoize cost analysis and skip while closed; selected axe rules and keyboard tests; extend cross-device Firebase emulator scenario to approved procurement records; enforce size budgets and linked-asset verification. No new paid services, production changes to Auth/Firestore rules, or cloud usage.

### Local verification of further enhancement
- Full frontend regression with final contrast check: 16 suites, 74 tests passed (CI=true npm test -- --watchAll=false --runInBand --testTimeout=30000).
- Targeted procurement, UI/axe and project assistant run: 3 suites, 14 tests passed before the additional contrast and scope assertions.
- Lockfile offline npm ci dry run completed; axe-core 4.12.1 already present in locked dependencies, now explicit developer dependency (no runtime service).
- Initial enhanced Firebase no-source-map build and manifest/gzip budget gate passed. Final contrast-adjusted no-source-map release build passed: linked assets verified; compressed JS/CSS total 368,656 bytes, entry JS 137,448 bytes, CSS 15,618 bytes, all below configured budgets. Both actual source CI runs passed, including the expanded emulator scenario.
- No live production account was accessed and no billing, auth, rules or database configuration was changed.

### Further enhancement release evidence
- [Source commit e633e4f](https://github.com/rSamadrita/onsite-clone/commit/e633e4fc2e22477ab62015549c758bc749c75866).
- [Firebase CI](https://github.com/rSamadrita/onsite-clone/actions/runs/52976706969): completed successfully, including role denial and independent emulator client procurement synchronization, production build and evidence gates.
- [Full-stack CI](https://github.com/rSamadrita/onsite-clone/actions/runs/52976707025): completed successfully.
- [Pages release commit 97a5f52](https://github.com/rSamadrita/onsite-clone/commit/97a5f5274f04b10475c9208f10aa0fd183b232cf) pushed; expected assets main.305043cb.js and main.8ccb322b.css. Public login page reachable but still served prior assets at last browser check; publication propagation not yet confirmed. Authenticated production acceptance remains pending.
