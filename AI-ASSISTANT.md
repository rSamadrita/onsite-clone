# BuildGrid Insight
Local cost analysis runs on the signed-in workspace's existing Redux/Firestore data, with no new writes or cloud service. Date ranges represent phases; the comparison baseline and conversation are session-only. Totals use the existing transaction classifications, not inventory valuations. Cash outflows and expenses can differ; material purchases are included in outflows. Inventory movements have no party or cost linkage. Quote calculations are estimates from user-entered prices, not live quotes.

## Optional Gemini configuration (disabled by default)
1. Keep Firebase project onsite-7b00d on Spark. Sign in to the Firebase CLI, check projects:list and apps:list, then run `npx -y firebase-tools@latest init ailogic` and choose Gemini Developer API (do not upgrade billing).
2. Register the web app with Firebase App Check (reCAPTCHA Enterprise) for the deployed domain. Configure the reCAPTCHA Enterprise public site key and enforce App Check for Firebase AI Logic. Verify quota and billing eligibility before enabling.
3. Supply the public reCAPTCHA site key as `REACT_APP_AI_APPCHECK_SITE_KEY` at build time (never publish private keys/debug tokens). Rebuild and deploy. The optional Gemini button will then appear. Each request requires explicit consent; only numeric summaries plus the user's own question are sent; names, contacts, addresses, raw project records and notes are excluded. Do not submit confidential data on the free tier.
4. Test signed-in requests with App Check. The app uses Gemini Developer API with no Google Search grounding. A quota or configuration error leaves the local assistant usable.

Automatic Google Search grounding is not enabled because it requires billing for current models. Manual research links use only the user's generic material and market query. Do not treat results as verified pricing or engineering approval.

## Next-phase planner
With both dates selected, enter a completed measured quantity and comparable planned quantity, same measurement unit, contingency rate (0–100%), and optional target. Confirm scope and quality comparability. The local estimate uses recorded outflow per unit times planned quantity, plus contingency; material outflow is a subset, and top categories indicate review priority rather than waste. Party filtering limits the monetary estimate to that party. Changing scope clears the inputs. No new Firestore writes or external calls are made. A synthetic example is in docs/DEMO.md.
