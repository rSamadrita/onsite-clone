// Shared domain rules, used by dashboard, reports and project modules.
export const EMPTY_LIST = Object.freeze([]);
export const EMPTY_ATTENDANCE = Object.freeze({
  staff: EMPTY_LIST,
  records: Object.freeze({}),
});
export const newId = () => crypto.randomUUID();

export function dateKey(value = new Date()) {
  if (value === null || value === "") return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value))
    return value;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function displayDate(value) {
  const key = value ? dateKey(value) : "";
  if (!key) return "Not set";
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-IN");
}

export const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
export const positiveAmount = (value) =>
  Number.isFinite(Number(value)) && Number(value) > 0;
export const INCOME_TYPES = ["Payment In", "I Received", "income"];
export const EXPENSE_TYPES = [
  "Material Purchase",
  "Material Transfer",
  "Other Expense",
  "Equipment Expense",
  "expense",
];
export const OUTFLOW_TYPES = ["Payment Out", "I Paid", ...EXPENSE_TYPES];
export const TRANSACTION_TYPES = [
  "Payment In",
  "Payment Out",
  "Material Purchase",
  "Material Transfer",
  "Other Expense",
  "Equipment Expense",
  "I Paid",
  "I Received",
  "Invoice Issued",
];
export const transactionTotals = (transactions = []) => {
  const totals = {
    income: 0,
    outflow: 0,
    expenses: 0,
    invoices: 0,
    balance: 0,
  };
  for (const transaction of transactions) {
    const amount = Number(transaction.amount);
    if (!positiveAmount(amount)) continue;
    if (INCOME_TYPES.includes(transaction.type)) totals.income += amount;
    if (OUTFLOW_TYPES.includes(transaction.type)) totals.outflow += amount;
    if (EXPENSE_TYPES.includes(transaction.type)) totals.expenses += amount;
    if (transaction.type === "Invoice Issued") totals.invoices += amount;
  }
  totals.balance = totals.income - totals.outflow;
  return totals;
};

export function projectStatus(project, today = dateKey()) {
  if (project.status === "completed") return "Completed";
  if (project.status === "on_hold") return "On hold";
  if (project.startDate && dateKey(project.startDate) > today)
    return "Upcoming";
  if (project.endDate && dateKey(project.endDate) < today) return "Overdue";
  return "Active";
}

export function taskProgress(tasks = []) {
  return tasks.length
    ? Math.round(
        (tasks.filter((task) => task.status === "completed").length /
          tasks.length) *
          100,
      )
    : 0;
}

// Spreadsheet-safe CSV, including quoted commas/newlines and formula mitigation.
export function csvCell(value) {
  let text = String(value ?? "");
  if (typeof value === "string" && /^[\s]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
export const toCsv = (rows) =>
  rows.map((row) => row.map(csvCell).join(",")).join("\r\n");

export function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

export const filterByDate = (records, from, to, field = "date") =>
  records.filter((record) => {
    const raw = record[field] || record.createdAt;
    const day = raw ? dateKey(raw) : "";
    return (
      (!from && !to) ||
      Boolean(day && (!from || day >= from) && (!to || day <= to))
    );
  });
