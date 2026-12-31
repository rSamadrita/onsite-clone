# Reviewer walkthrough (synthetic data only)

Use a newly created account or local emulator. Do not use an existing private workspace or share login credentials. The public URL is https://rsamadrita.github.io/onsite-clone/.

1. Create a project called **Demo Home — Tiling** with a project budget of ₹250,000. Create a demo supplier if desired.
2. Enter a Material Purchase transaction of ₹60,000 on 2026-12-01 and Other Expense of ₹40,000 on 2026-12-02. Add an Invoice Issued for ₹90,000 to demonstrate that it does not count as a cash outflow. Dates are synthetic.
3. Open Analyse with agent → select the project → set Dec 1–10. Recorded outflows should be ₹100,000 with material purchases ₹60,000.
4. Open Plan next-phase costs. Enter square metres as comparable unit; 100 completed; 150 planned; 10% contingency; ₹160,000 target. Confirm comparability only for this synthetic scenario.
5. Expected result: ₹1,000/unit, base ₹150,000, reserve ₹15,000, estimate ₹165,000, ₹5,000 above target; materials ₹90,000 before reserve. Review material purchases (60% of baseline) first; do not interpret this as proven overpayment.
6. Open quote comparison and enter like-for-like units, prices and extra costs. Explain that market prices and supplier quality must be verified separately.
7. Switch to another project to show the scope resets and no previous estimate is carried over.
8. Sign in on a second device with the same authorized demo account, create a task, and confirm it appears on both; check data isolation with a different synthetic account. This last step is a manual production check, not claimed by unit tests.

## Demo narrative
Problem: small projects often record expenses and inventory but lack a transparent way to turn previous-phase costs into a plan for the next phase. BuildGrid makes the decision explicit and reviewable. The human confirms comparable grade, quantity and scope; the software calculates the scenario and prioritizes cost drivers.
