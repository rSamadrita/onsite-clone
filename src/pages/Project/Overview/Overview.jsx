import { useSelector } from "react-redux";
import {
  money,
  taskProgress,
  transactionTotals,
  projectStatus,
  displayDate,
  dateKey,
  EMPTY_LIST,
  EMPTY_ATTENDANCE,
} from "../../../utils/domain.mjs";
import RecordRegister from "../../../components/Workspace/RecordRegister";

export default function Overview({ project }) {
  const id = project.id;
  const tasks = useSelector((state) => state.tasks.byProject[id] || EMPTY_LIST);
  const transactions = useSelector(
    (state) => state.transactions.byProject[id] || EMPTY_LIST,
  );
  const attendance = useSelector(
    (state) => state.attendance.byProject[id] || EMPTY_ATTENDANCE,
  );
  const materials = useSelector(
    (state) => state.materials.byProject[id] || EMPTY_LIST,
  );
  const totals = transactionTotals(transactions);
  return (
    <>
      <section className="ws-panel">
        <div className="ws-heading">
          <div>
            <h2>Site overview</h2>
            <p>{project.address}</p>
            <p>
              {displayDate(project.startDate)} – {displayDate(project.endDate)}
            </p>
          </div>
          <span className="ws-chip" data-status={projectStatus(project)}>{projectStatus(project)}</span>
        </div>
        <div className="ws-grid">
          {[
            [money(project.value), "Project budget"],
            [money(totals.expenses), "Recorded expenses"],
            [money(totals.balance), "Cash balance"],
            [
              Object.values(attendance.records[dateKey()] || {}).filter(
                (status) => status === "present",
              ).length,
              "Present today",
            ],
            [materials.length, "Material types"],
            [`${taskProgress(tasks)}%`, "Task completion"],
          ].map(([value, label]) => (
            <div className="ws-stat" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
        <p className="ws-muted">
          Budget headroom:{" "}
          {money((Number(project.value) || 0) - totals.expenses)}. Task progress
          is measured by completed tasks, not elapsed dates.
        </p>
      </section>
      <RecordRegister key={id} projectId={id} group="site" />
    </>
  );
}
