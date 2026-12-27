import { useSelector } from "react-redux";
import { MdAccountBalanceWallet, MdReceiptLong, MdCurrencyRupee, MdGroups, MdInventory2, MdTaskAlt } from "react-icons/md";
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
      <section className="ws-panel cv-site-overview">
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
        <div className="ws-grid cv-site-metrics">
          {[
            [money(project.value), "Project budget", MdAccountBalanceWallet],
            [money(totals.expenses), "Recorded expenses", MdReceiptLong],
            [money(totals.balance), "Cash balance", MdCurrencyRupee],
            [
              Object.values(attendance.records[dateKey()] || {}).filter(
                (status) => status === "present",
              ).length,
              "Present today", MdGroups,
            ],
            [materials.length, "Material types", MdInventory2],
            [`${taskProgress(tasks)}%`, "Task completion", MdTaskAlt],
          ].map(([value, label, Icon]) => (
            <div className="ws-stat cv-site-metric" key={label}>
              <span className="tone-icon"><Icon aria-hidden="true"/></span>
              <div className="cv-site-metric__value"><span>{label}</span><strong>{value}</strong></div>
            </div>
          ))}
        </div>
        <p className="ws-muted cv-site-headroom">
          Budget headroom:{" "}
          {money((Number(project.value) || 0) - totals.expenses)}. Task progress
          is measured by completed tasks, not elapsed dates.
        </p>
      </section>
      <RecordRegister key={id} projectId={id} group="site" />
    </>
  );
}
