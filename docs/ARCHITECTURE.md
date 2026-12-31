# Architecture and engineering trade-offs

Browser (React components and Redux state) → Firebase Authentication → Firestore SDK → Firestore security rules → workspace records. Snapshot listeners and revision-checked writes synchronize active clients. Firebase handles credential verification; Firestore rules authorize each request. GitHub Pages serves static application assets only.

BuildGrid Insight reads the currently selected project's existing Redux records. Pure functions aggregate date-scoped outflows and party totals, and calculate comparable next-phase estimates. Material purchases are a subset of outflows. There is no direct inventory-unit-to-transaction price mapping. The estimate multiplies recorded cash cost per measured work unit by planned units, then adds the user-selected reserve. It is not a bill of quantities, a structural design, or a reliable predictive model for dissimilar phases. Changing scope resets the estimate inputs and comparison confirmation. Nothing is automatically purchased or posted to the ledger.

## Decisions

| Decision | Rationale | Trade-off |
|---|---|---|
| Firestore + Spark | Multi-device synchronization without paid custom server | Free quotas and vendor model constraints |
| React + Redux Toolkit | Preserve original code and reusable UI | Legacy CRA build chain retained |
| Rules + isolated emulator | Enforce workspace and role boundaries on the server | Production configuration needs separate checks |
| Local deterministic cost engine | Repeatable arithmetic, privacy, zero AI token usage | Not open-ended AI or live market research |
| Optional Gemini via App Check | Future natural-language extension, explicit consent | Disabled in shipped configuration; no automatic grounding |
| Quantity-normalized comparison | More meaningful than comparing unequal phase totals | Requires measured quantities and comparable scope |
| Synthetic test fixtures | No personal or production data in evidence | Not proof of customer adoption |

## Security and operations checklist
- Auth and Firestore are the production source of truth. Review rules and emulator assertions for membership, role permissions and cross-workspace isolation.
- Verify Google sign-in and username/password across two real browsers; username-only accounts cannot receive reset emails.
- Confirm deployed rules match the repository and Firebase remains Spark in the Console. Check quotas and usage; do not click Upgrade.
- Acknowledge that finance reads follow current workspace membership and user-supplied role configuration; no external security certification.
- Never commit actual credentials, API tokens, private screenshots or workspace exports. Public Firebase web config is not a secret; Firestore rules and Auth enforce access.
- Keep release rollback available from GitHub history. The theme rollback on 31 December is a concrete example.
