import { useState } from "react";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import {
  transactionTotals,
  filterByDate,
  dateKey,
  money,
  projectStatus,
  taskProgress,
} from "../../utils/domain.mjs";
import { downloadCsv } from "../../utils/download";

export default function Reports() {
  const [params, setParams] = useSearchParams();
  const projects = useSelector((state) => state.projects.projects);
  const transactions = useSelector((state) => state.transactions.byProject);
  const tasks = useSelector((state) => state.tasks.byProject);
  const attendance = useSelector((state) => state.attendance.byProject);
  const materials = useSelector((state) => state.materials.byProject);
  const selected = params.get("project") || "all";
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const valid = !from || !to || from <= to;
  const filtered = projects.filter(
    (project) => selected === "all" || String(project.id) === selected,
  );
  const summaries = valid
    ? filtered.map((project) => {
        const records = filterByDate(transactions[project.id] || [], from, to);
        const totals = transactionTotals(records);
        const attendanceData = attendance[project.id] || { records: {} };
        const workerDays = Object.entries(attendanceData.records)
          .filter(([day]) => (!from || day >= from) && (!to || day <= to))
          .reduce(
            (count, [, statuses]) =>
              count +
              Object.values(statuses).filter((status) => status === "present")
                .length,
            0,
          );
        return {
          project,
          totals,
          budget: Number(project.value) || 0,
          progress: taskProgress(tasks[project.id]),
          workerDays,
          materialTypes: (materials[project.id] || []).length,
          records,
        };
      })
    : [];
  const columns = [
    "Project",
    "Status",
    "Budget (INR)",
    "Cash in (INR)",
    "Cash out (INR)",
    "Expenses (INR)",
    "Invoices (INR)",
    "Cash balance (INR)",
    "Task completion (%)",
    "Present person-days",
    "Material types",
  ];
  const rows = summaries.map(
    ({ project, totals, budget, progress, workerDays, materialTypes }) => [
      project.name,
      projectStatus(project),
      budget,
      totals.income,
      totals.outflow,
      totals.expenses,
      totals.invoices,
      totals.balance,
      progress,
      workerDays,
      materialTypes,
    ],
  );
  const rangeTotal = transactionTotals(
    summaries.flatMap((summary) => summary.records),
  );
  return (
    <div className="ws-page">
      <div className="ws-heading">
        <div>
          <h1>Reports</h1>
          <p>
            Review project budgets, recorded financial activity and workforce
            attendance.
          </p>
        </div>
        <div className="ws-actions">
          <button
            className="ws-button ws-button--secondary"
            disabled={!rows.length}
            onClick={() =>
              downloadCsv("project-summary.csv", [columns, ...rows])
            }
          >
            Export summary CSV
          </button>
          <button className="ws-button" onClick={() => window.print()}>
            Print report
          </button>
        </div>
      </div>
      <section className="ws-panel">
        <div className="ws-toolbar">
          <label className="ws-field">
            Project
            <select
              value={selected}
              onChange={(e) =>
                setParams(
                  e.target.value === "all" ? {} : { project: e.target.value },
                )
              }
            >
              <option value="all">All projects</option>
              {projects.map((project) => (
                <option value={project.id} key={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </label>
          <label className="ws-field">
            From
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label className="ws-field">
            To
            <input
              type="date"
              min={from || undefined}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
          <button
            className="ws-button ws-button--secondary"
            onClick={() => {
              setFrom("");
              setTo("");
              setParams({});
            }}
          >
            Reset
          </button>
        </div>
        {!valid && (
          <p className="ws-error" role="alert">
            Start date must not be after end date.
          </p>
        )}
        <p className="ws-muted">
          Date range filters transactions and attendance. Budget, task
          completion and inventory are current snapshots. Expenses are expense
          categories only; payments and invoices are separately reported.
        </p>
        <p className="ws-muted">
          Period: {from || "All dates"} to {to || "No end date"}
        </p>
      </section>
      <div className="ws-grid">
        {[
          [rangeTotal.income, "Cash received"],
          [rangeTotal.outflow, "Cash paid"],
          [rangeTotal.expenses, "Recorded expenses"],
          [rangeTotal.balance, "Net cash movement"],
        ].map(([value, label]) => (
          <div className="ws-stat" key={label}>
            <span>{label}</span>
            <strong>{money(value)}</strong>
          </div>
        ))}
      </div>
      <section className="ws-panel">
        <h2>Project summary</h2>
        {rows.length ? (
          <div className="ws-table-wrap">
            <table className="ws-table">
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column}>{column}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={summaries[index].project.id}>
                    {row.map((cell, col) => (
                      <td key={col}>
                        {col >= 2 && col <= 7 ? money(cell) : cell}
                        {col === 8 ? "%" : ""}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="ws-empty">No projects to display.</p>
        )}
      </section>
      <section className="ws-panel">
        <div className="ws-heading">
          <h2>Transaction detail</h2>
          <button
            className="ws-button ws-button--secondary"
            disabled={!summaries.some((summary) => summary.records.length)}
            onClick={() =>
              downloadCsv("transaction-report.csv", [
                ["Project", "Date", "Type", "Amount (INR)", "Note"],
                ...summaries.flatMap(({ project, records }) =>
                  records.map((record) => [
                    project.name,
                    dateKey(record.date || record.createdAt),
                    record.type,
                    record.amount,
                    record.note,
                  ]),
                ),
              ])
            }
          >
            Export detail CSV
          </button>
        </div>
        {summaries.some((summary) => summary.records.length) ? (
          <div className="ws-table-wrap">
            <table className="ws-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {summaries.flatMap(({ project, records }) =>
                  records.map((record) => (
                    <tr key={`${project.id}:${record.id}`}>
                      <td>{project.name}</td>
                      <td>{dateKey(record.date || record.createdAt)}</td>
                      <td>{record.type}</td>
                      <td>{money(record.amount)}</td>
                      <td>{record.note}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="ws-empty">No transactions for this report.</p>
        )}
      </section>
    </div>
  );
}
