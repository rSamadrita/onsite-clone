import {
  csvCell,
  dateKey,
  filterByDate,
  projectStatus,
  transactionTotals,
  taskProgress,
  safeHttpUrl,
  positiveAmount,
} from "../utils/domain.mjs";

test("transaction categories agree across screens; invoices do not affect cash", () => {
  expect(
    transactionTotals([
      { type: "Payment In", amount: 1000 },
      { type: "Material Purchase", amount: 300 },
      { type: "Other Expense", amount: 100 },
      { type: "Payment Out", amount: 50 },
      { type: "Invoice Issued", amount: 600 },
      { type: "Equipment Expense", amount: -1 },
    ]),
  ).toEqual({
    income: 1000,
    outflow: 450,
    expenses: 400,
    invoices: 600,
    balance: 550,
  });
});

test("date-only values do not shift, and missing end dates remain active", () => {
  expect(dateKey("2026-07-17")).toBe("2026-07-17");
  expect(dateKey(new Date(2026, 6, 17, 0, 30))).toBe("2026-07-17");
  expect(projectStatus({ startDate: "2026-07-17" }, "2026-07-17")).toBe(
    "Active",
  );
  expect(projectStatus({ startDate: "2026-07-18" }, "2026-07-17")).toBe(
    "Upcoming",
  );
  expect(projectStatus({ endDate: "2026-07-16" }, "2026-07-17")).toBe(
    "Overdue",
  );
  expect(
    projectStatus({ status: "completed", endDate: "2026-07-16" }, "2026-07-17"),
  ).toBe("Completed");
});

test("date filters include endpoints, reject missing dates for bounded range", () => {
  const items = [
    { date: "2026-07-17" },
    { date: "2026-07-18" },
    { date: "2026-07-19" },
    {},
  ];
  expect(filterByDate(items, "2026-07-17", "2026-07-18")).toEqual(
    items.slice(0, 2),
  );
  expect(filterByDate(items, "", "")).toEqual(items);
});

test("CSV quotes user content and mitigates spreadsheet formula injection", () => {
  expect(csvCell('A,"B"')).toBe('"A,""B"""');
  expect(csvCell("=1+1")).toBe('"\'=1+1"');
  expect(csvCell("  @SUM(A1)")).toBe('"\'  @SUM(A1)"');
  expect(csvCell(-4)).toBe('"-4"');
});

test("safe links and numeric input rules", () => {
  expect(safeHttpUrl("javascript:alert(1)")).toBe("");
  expect(safeHttpUrl("https://example.com/design")).toBe(
    "https://example.com/design",
  );
  expect(positiveAmount(0)).toBe(false);
  expect(positiveAmount(-1)).toBe(false);
  expect(positiveAmount(Infinity)).toBe(false);
  expect(taskProgress([{ status: "completed" }, { status: "ongoing" }])).toBe(
    50,
  );
});
