import { useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { deleteProject } from "../../redux/slices/projectSlice";
import {
  dateKey,
  displayDate,
  money,
  projectStatus,
  taskProgress,
  transactionTotals,
  EMPTY_LIST,
} from "../../utils/domain.mjs";
import CreateProjectModal from "../../components/CreateProjectModal/CreateProjectModal";
import DeleteProjectModal from "../../components/DeleteProjectModal/DeleteProjectModal";

export default function Dashboard() {
  const dispatch = useDispatch();
  const projects = useSelector((state) => state.projects.projects);
  const transactions = useSelector((state) => state.transactions.byProject);
  const attendance = useSelector((state) => state.attendance.byProject);
  const tasks = useSelector((state) => state.tasks.byProject);
  const user = useSelector((state) => state.auth.user);
  const canManage = ["Admin", "Project manager"].includes(user?.role);
  const canDelete = user?.role === "Admin";
  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const today = dateKey();
  const budget = projects.reduce(
    (sum, project) => sum + (Number(project.value) || 0),
    0,
  );
  const totals = transactionTotals(
    projects.flatMap((project) => transactions[project.id] || EMPTY_LIST),
  );
  const workers = projects.reduce((sum, project) => {
    const records = attendance[project.id]?.records?.[today] || {};
    return (
      sum + Object.values(records).filter((value) => value === "present").length
    );
  }, 0);
  const matching = projects.filter(
    (project) =>
      [project.name, project.address].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
      ) &&
      (status === "All" || projectStatus(project, today) === status),
  );
  const summaries = projects.map((project) => ({
    ...project,
    spend: transactionTotals(transactions[project.id]).expenses,
  }));
  const chartMax = Math.max(
    1,
    ...summaries.flatMap((project) => [
      Number(project.value) || 0,
      project.spend,
    ]),
  );
  const statuses = ["Active", "Upcoming", "Overdue", "On hold", "Completed"];
  const upcoming = projects
    .flatMap((project) =>
      (tasks[project.id] || [])
        .filter((task) => task.status !== "completed" && task.dueDate)
        .map((task) => ({ ...task, project })),
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  return (
    <div className="ws-page">
      <header className="ws-heading">
        <div>
          <h1>Hello, {user?.name || "there"}</h1>
          <p>{displayDate(today)} · Your project workspace</p>
        </div>
        {canManage && (
          <button className="ws-button" onClick={() => setShowModal(true)}>
            + Create project
          </button>
        )}
      </header>
      <div className="ws-grid">
        {[
          [projects.length, "Total projects"],
          [money(budget), "Allocated budget"],
          [money(totals.expenses), "Recorded expenses"],
          [workers, "Workers present today"],
        ].map(([value, label]) => (
          <div className="ws-stat" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="ws-split">
        <section className="ws-panel ws-status-panel">
          <h2>Project status</h2>
          {statuses.map((label) => {
            const count = projects.filter(
              (project) => projectStatus(project, today) === label,
            ).length;
            return (
              <div className="ws-chart-row" key={label}>
                <span>{label}</span>
                <div className="ws-chart-track">
                  <div
                    className="ws-chart-bar"
                    style={{
                      "--bar-width": `${projects.length ? (count / projects.length) * 100 : 0}%`,
                    }}
                  />
                </div>
                <strong>{count}</strong>
              </div>
            );
          })}
        </section>
        <section className="ws-panel ws-financial-chart">
          <h2>Budget vs recorded expenses</h2>
          <p className="ws-muted">Teal: budget · Amber: expense entries</p>
          {summaries.length ? (
            summaries.map((project) => (
              <div key={project.id} className="ws-record">
                <strong>{project.name}</strong>
                {[
                  [project.value, "Budget", ""],
                  [project.spend, "Expenses", " ws-chart-bar--orange"],
                ].map(([value, label, modifier]) => (
                  <div key={label} className="ws-chart-row">
                    <span>{label}</span>
                    <div className="ws-chart-track">
                      <div
                        className={`ws-chart-bar${modifier}`}
                        style={{
                          "--bar-width": `${(Math.max(0, Number(value) || 0) / chartMax) * 100}%`,
                        }}
                      />
                    </div>
                    <strong>{money(value)}</strong>
                  </div>
                ))}
              </div>
            ))
          ) : (
            <p className="ws-empty">No project financials yet.</p>
          )}
        </section>
      </div>
      <section className="ws-panel">
        <div className="ws-heading">
          <h2>Projects</h2>
          <Link className="ws-button ws-button--secondary" to="/reports">
            View reports
          </Link>
        </div>
        <div className="ws-toolbar">
          <label className="ws-field">
            Search
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Project or address"
            />
          </label>
          <label className="ws-field">
            Status
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              {["All", ...statuses].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        </div>
        {matching.length ? (
          <div className="ws-grid">
            {matching.map((project) => (
              <article key={project.id} className="ws-record">
                <div className="ws-heading">
                  <h3>{project.name}</h3>
                  <span
                    className={`ws-chip${projectStatus(project) === "Overdue" ? " ws-chip--warning" : ""}`}
                  >
                    {projectStatus(project)}
                  </span>
                </div>
                <p>{project.address}</p>
                <p className="ws-muted">
                  {displayDate(project.startDate)} –{" "}
                  {displayDate(project.endDate)}
                </p>
                <strong>{money(project.value)}</strong>
                <p>Task completion: {taskProgress(tasks[project.id])}%</p>
                <progress
                  className="ws-progress"
                  max="100"
                  value={taskProgress(tasks[project.id])}
                  aria-label="Task completion"
                />
                <div className="ws-actions">
                  <Link className="ws-button" to={`/project/${project.id}`}>
                    Open project
                  </Link>
                  {canDelete && (
                    <button
                      className="ws-button ws-button--danger"
                      onClick={() => setDeleteTarget(project)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="ws-empty">
            {projects.length
              ? "No matching projects."
              : "Create your first project to start tracking site activity."}
          </p>
        )}
      </section>
      <section className="ws-panel">
        <h2>Pending tasks</h2>
        {upcoming.length ? (
          <div className="ws-list">
            {upcoming.map((task) => (
              <Link
                key={`${task.project.id}-${task.id}`}
                className="ws-record"
                to={`/project/${task.project.id}?tab=Task`}
              >
                <strong>{task.title}</strong>
                <span className="ws-muted">
                  {task.project.name} · Due {displayDate(task.dueDate)}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="ws-empty">No pending scheduled tasks.</p>
        )}
      </section>
      {showModal && <CreateProjectModal onClose={() => setShowModal(false)} />}
      {deleteTarget && (
        <DeleteProjectModal
          projectName={deleteTarget.name}
          onCancel={() => setDeleteTarget(null)}
          onDelete={async () => {
            if (await dispatch(deleteProject(deleteTarget.id)))
              setDeleteTarget(null);
          }}
        />
      )}
    </div>
  );
}
