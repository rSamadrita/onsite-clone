import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { MdApartment, MdAccountBalanceWallet, MdCurrencyRupee, MdGroups, MdPersonAdd, MdFactCheck, MdInventory2, MdTaskAlt, MdReceiptLong, MdCalendarToday, MdArrowForward, MdChevronLeft, MdChevronRight } from "react-icons/md";
import BudgetTrend from "./BudgetTrend";
import Dialog from "../../components/Workspace/Dialog";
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
import ProjectStatusDonut, { PROJECT_STATUSES } from "../../components/ProjectStatusDonut/ProjectStatusDonut";

export default function Dashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [params,setParams] = useSearchParams();
  const module = ["Party","Attendance","Inventory","Task","Transaction"].includes(params.get("module")) ? params.get("module") : "";
  const [selectedProject,setSelectedProject] = useState("");
  const [slide,setSlide] = useState(0);
  useEffect(() => {
    if (location.hash === "#projects") document.getElementById("projects")?.scrollIntoView?.({block:"start"});
  }, [location.hash]);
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
  const statuses = PROJECT_STATUSES;
  const upcoming = projects
    .flatMap((project) =>
      (tasks[project.id] || [])
        .filter((task) => task.status !== "completed" && task.dueDate)
        .map((task) => ({ ...task, project })),
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  const slides = [
    ["Build Today. Better Tomorrow.", "Plan, track and manage your construction projects in one place.", "sunset"],
    ["Keep every site on track.", "Stay on top of tasks, materials and daily attendance.", "highrise"],
    ["Know your project costs.", "Review budgets, expenses and progress as your projects grow.", "planning"],
  ];
  const previousSlide = (slide + slides.length - 1) % slides.length;
  const nextSlide = (slide + 1) % slides.length;
  const quickActions = [
    ["Add project", "Site", MdApartment],
    ["Parties", "Party", MdPersonAdd],
    ["Attendance", "Attendance", MdFactCheck],
    ["Materials", "Inventory", MdInventory2],
    ["Tasks", "Task", MdTaskAlt],
    ["Transactions", "Transaction", MdReceiptLong],
  ];
  const todaysActivity = projects.flatMap(project => {
    const present = Object.values(attendance[project.id]?.records?.[today] || {}).filter(v => v === "present").length;
    const todaysTransactions = (transactions[project.id] || []).filter(t => dateKey(t.date || t.createdAt || "") === today);
    const due = (tasks[project.id] || []).filter(t => t.dueDate === today && t.status !== "completed");
    return [
      ...(present ? [{project,tab:"Attendance",title:`${present} workers marked present`}] : []),
      ...(todaysTransactions.length ? [{project,tab:"Transaction",title:`${todaysTransactions.length} transactions recorded`}] : []),
      ...(due.length ? [{project,tab:"Task",title:`${due.length} tasks due today`}] : []),
    ];
  }).slice(0,5);
  const closePicker = () => { setSelectedProject(""); setParams({}); };
  const openModule = tab => {
    if (projects.length === 1) navigate(`/project/${projects[0].id}?tab=${tab}`);
    else {setSelectedProject("");setParams({module:tab});}
  };

  return (
    <div className="ws-page ws-dashboard-page">
      <header className="ws-heading dash-heading">
        <div>
          <h1>{new Date().getHours()<12?"Good morning":new Date().getHours()<17?"Good afternoon":"Good evening"}, {user?.name?.split(" ")[0] || "there"} <span aria-hidden="true">👋</span></h1>
          <p>Here's what's happening with your projects today.</p>
        </div>
        <div className="dash-heading-actions"><span className="dash-date"><MdCalendarToday aria-hidden="true"/>{new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</span>
        {canManage && <button className="ws-button" onClick={() => setShowModal(true)}>+ Create project</button>}</div>
      </header>
      <section className="dash-hero" aria-label="Construction workspace highlights">
        <div className="dash-hero-side dash-hero-side--left" data-slide={slides[previousSlide][2]}><button aria-label="Previous highlight" onClick={()=>setSlide(previousSlide)}><MdChevronLeft/></button></div>
        <div className="dash-hero-main" data-slide={slides[slide][2]}><div className="dash-hero-copy" aria-live="polite"><h2>{slides[slide][0]}</h2><p>{slides[slide][1]}</p><a className="ws-button" href="#projects">Explore projects <MdArrowForward aria-hidden="true"/></a></div><div className="dash-hero-dots">{slides.map((_,i)=><button key={i} aria-label={`Show highlight ${i+1}`} aria-pressed={i===slide} onClick={()=>setSlide(i)}/>)}</div></div>
        <div className="dash-hero-side dash-hero-side--right" data-slide={slides[nextSlide][2]}><button aria-label="Next highlight" onClick={()=>setSlide(nextSlide)}><MdChevronRight/></button></div>
      </section>
      <div className="dash-metrics">
        {[
          [projects.length, "Total projects", MdApartment, "Site", `${projects.filter(p=>projectStatus(p,today)==="Active").length} active projects`],
          [money(budget), "Total budget", MdAccountBalanceWallet, "Party", "Across all projects"],
          [money(totals.expenses), "Total expenses", MdCurrencyRupee, "Attendance", "Recorded expense entries"],
          [workers, "Workers present today", MdGroups, "Inventory", "Today's attendance records"],
        ].map(([value,label,Icon,tone,detail])=><article className="dash-metric ws-panel" key={label} data-tone={tone}><div className="tone-icon"><Icon aria-hidden="true"/></div><div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div></article>)}
      </div>
      <div className="dash-chart-grid">
        <BudgetTrend projects={projects} transactions={transactions} today={today}/>
        <ProjectStatusDonut projects={projects} today={today} selectedStatus={status} onFilter={value=>{setStatus(value);document.getElementById("projects")?.scrollIntoView?.({block:"start"});}}/>
      </div>
      <div className="dash-chart-grid">
        <section className="ws-panel"><h2>Quick actions</h2><div className="dash-quick-actions">{quickActions.map(([label,tab,Icon])=><button key={tab} className="dash-quick" data-tone={tab} disabled={tab==="Site"&&!canManage} onClick={()=>tab==="Site"?setShowModal(true):openModule(tab)}><span className="tone-icon"><Icon aria-hidden="true"/></span><span>{label}</span></button>)}</div></section>
        <section className="ws-panel"><h2>Today's activity</h2>{todaysActivity.length?<div className="dash-activity">{todaysActivity.map(({project,tab,title})=><Link data-tone={tab} to={`/project/${project.id}?tab=${tab}`} key={`${project.id}-${tab}`}><i/><div><strong>{title}</strong><small>{project.name}</small></div><MdArrowForward aria-hidden="true"/></Link>)}</div>:<p className="ws-empty">No site activity recorded today.</p>}</section>
      </div>
      <section className="ws-panel" id="projects">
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
              <article key={project.id} className="ws-record dash-project-card">
                <div className="ws-heading">
                  <h3>{project.name}</h3>
                  <span
                    data-status={projectStatus(project)}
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
      {module && <Dialog title={`Choose a project · ${module}`} onClose={closePicker}>
        {projects.length ? <form className="ws-form" onSubmit={event=>{event.preventDefault();if(selectedProject)navigate(`/project/${selectedProject}?tab=${module}`);}}><label>Project<select required value={selectedProject} onChange={event=>setSelectedProject(event.target.value)}><option value="">Select project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><button className="ws-button" type="submit">Open module</button></form>:<p className="ws-empty">Create a project first to use this module.</p>}
      </Dialog>}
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
