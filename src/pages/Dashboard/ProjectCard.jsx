import { Link } from "react-router-dom";
import { MdApartment, MdPlace, MdCalendarToday, MdArrowForward, MdDeleteOutline, MdAccountBalanceWallet, MdCurrencyRupee } from "react-icons/md";
import { displayDate, money, projectStatus, taskProgress, transactionTotals, EMPTY_LIST } from "../../utils/domain.mjs";

export default function ProjectCard({ project, tasks = EMPTY_LIST, transactions = EMPTY_LIST, today, canDelete, onDelete }) {
  const status = projectStatus(project, today);
  const completed = tasks.filter(task => task.status === "completed").length;
  const progress = taskProgress(tasks);
  const expenses = transactionTotals(transactions).expenses;
  return (
    <article className="dash-project-card" data-project-status={status}>
      <div className="project-card__cover">
      <div className="project-card__header">
        <span className="project-card__icon" aria-hidden="true"><MdApartment /></span>
        <span className="ws-chip project-card__status" data-status={status}><i aria-hidden="true"/>{status}</span>
      </div>
      <div className="project-card__identity">
        <h3>{project.name}</h3>
        <p><MdPlace aria-hidden="true"/><span>{project.address || "Address not set"}</span></p>
      </div>
      </div>
      <div className="project-card__body">
      <dl className="project-card__finance">
        <div className="project-card__budget"><span className="project-card__metric-icon" aria-hidden="true"><MdAccountBalanceWallet/></span><div><dt>Project budget</dt><dd>{money(project.value)}</dd></div></div>
        <div className="project-card__expense"><span className="project-card__metric-icon" aria-hidden="true"><MdCurrencyRupee/></span><div><dt>Recorded expenses</dt><dd>{money(expenses)}</dd></div></div>
      </dl>
      <dl className="project-card__schedule">
        <div><MdCalendarToday aria-hidden="true"/><div><dt>Start date</dt><dd>{displayDate(project.startDate)}</dd></div></div>
        <div><MdCalendarToday aria-hidden="true"/><div><dt>End date</dt><dd>{displayDate(project.endDate)}</dd></div></div>
      </dl>
      <div className="project-card__progress">
        <div><span>Task completion</span><strong>{progress}%</strong></div>
        <progress max="100" value={progress} aria-label="Task completion"/>
        <small>{completed} of {tasks.length} tasks completed</small>
      </div>
      <div className="project-card__actions">
        <Link className="ws-button project-card__open" to={`/project/${project.id}`}>Open project <MdArrowForward aria-hidden="true"/></Link>
        {canDelete && <button type="button" className="ws-button ws-button--danger project-card__delete" aria-label={`Delete project ${project.name}`} title="Delete project" onClick={()=>onDelete(project)}><MdDeleteOutline aria-hidden="true"/></button>}
      </div>
      </div>
    </article>
  );
}
