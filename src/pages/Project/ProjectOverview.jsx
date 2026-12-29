import { useParams, Link, useSearchParams } from "react-router-dom";
import { MdHomeWork, MdPeople, MdPayments, MdTaskAlt, MdFactCheck, MdInventory2, MdGroups, MdArchitecture, MdFolderOpen, MdDashboardCustomize, MdSettings, MdChevronRight, MdPlace, MdCalendarToday, MdAccountBalanceWallet, MdArrowBack, MdAssessment, MdPrint } from "react-icons/md";
import { useSelector } from "react-redux";
import PartyTab from "./Parties/PartyTab";
import TransactionTab from "./Transactions/TransactionTab";
import MaterialTab from "./Materials/MaterialTab";
import AttendanceTab from "./Attendance/AttendanceTab";
import TaskTab from "./Tasks/TaskTab";
import Overview from "./Overview/Overview";
import MOMDashboard from "./MOM/MOMDashboard";
import DesignDashboard from "./Design/DesignDashboard";
import DocumentsDashboard from "./Documents/DocumentsDashboard";
import Operations from "./Operations/Operations";
import { useFirebase } from "../../utils/api";
import Settings from "./Settings/Settings";
import { dateKey, displayDate, projectStatus, money, EMPTY_LIST, EMPTY_ATTENDANCE } from "../../utils/domain.mjs";
import { GROUPS } from "../../utils/operations.mjs";

const TABS = [
  "Site",
  "Party",
  "Transaction",
  "Task",
  "Attendance",
  "Inventory",
  "MOM",
  "Design",
  "Documents",
  ...(useFirebase ? ["Operations"] : []),
  "Settings",
];
const ICONS = {Site:MdHomeWork, Party:MdPeople, Transaction:MdPayments, Task:MdTaskAlt, Attendance:MdFactCheck, Inventory:MdInventory2, MOM:MdGroups, Design:MdArchitecture, Documents:MdFolderOpen, Operations:MdDashboardCustomize, Settings:MdSettings};
export default function ProjectOverview() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const project = useSelector((state) =>
    state.projects.projects.find((item) => String(item.id) === id),
  );
  const role = useSelector((state) => state.auth.user?.role);
  const parties = useSelector(state=>state.parties.parties);
  const transactions = useSelector(state=>state.transactions.byProject[id]||EMPTY_LIST);
  const tasks = useSelector(state=>state.tasks.byProject[id]||EMPTY_LIST);
  const attendance = useSelector(state=>state.attendance.byProject[id]||EMPTY_ATTENDANCE);
  const materials = useSelector(state=>state.materials.byProject[id]||EMPTY_LIST);
  const records = useSelector(state=>state.workspace.byProject[id]);
  const counts = {
    Site: [(records?.site||EMPTY_LIST).length,"site logs"],
    Party:[parties.filter(p=>!p.projectId||String(p.projectId)===id).length,"contacts"],
    Transaction:[transactions.length,"entries"],
    Task:[tasks.filter(t=>t.status!=="completed").length,"open tasks"],
    Attendance:[attendance.staff.length,"staff"],
    Inventory:[materials.length,"materials"],
    MOM:[(records?.mom||EMPTY_LIST).length,"meetings"],
    Design:[(records?.design||EMPTY_LIST).length,"drawings"],
    Documents:[(records?.documents||EMPTY_LIST).length,"records"],
    Operations:[GROUPS.reduce((sum,key)=>sum+(records?.[key]?.length||0),0),"entries"],
    Settings:null
  };
  const active = TABS.includes(params.get("tab")) ? params.get("tab") : "Site";
  if (!project)
    return (
      <div className="ws-page">
        <p className="ws-empty">Project not found.</p>
        <Link to="/" className="ws-button">
          Return to dashboard
        </Link>
      </div>
    );
  const permitted =
    active === "Operations"
      ? ["Admin","Project manager","Finance","Site supervisor","Viewer"]
      : active === "Settings"
      ? ["Admin", "Project manager"]
      : active === "Transaction"
        ? ["Admin", "Finance"]
        : active === "Party"
          ? ["Admin", "Project manager", "Finance"]
          : ["Admin", "Project manager", "Site supervisor"];
  const readOnly = !permitted.includes(role);
  const tabs = {
    Site: <Overview project={project} />,
    Party: <PartyTab key={id} projectId={id} />,
    Transaction: <TransactionTab projectId={id} />,
    Task: <TaskTab projectId={id} />,
    Attendance: <AttendanceTab projectId={id} />,
    Inventory: <MaterialTab projectId={id} />,
    MOM: <MOMDashboard projectId={id} />,
    Design: <DesignDashboard projectId={id} />,
    Documents: <DocumentsDashboard projectId={id} />,
    Operations: <Operations projectId={id} initialGroup={params.get("group")} key={params.get("group") || "default"} />,
    Settings: <Settings project={project} />,
  };
  const status = projectStatus(project,dateKey());
  const ActiveIcon=ICONS[active];
  return (
    <div className="ws-page ws-project-page" data-tone={active}>
      <header className="ws-project-hero cv-project-hero">
        <div className="cv-project-hero__info">
          <Link to="/#projects" className="cv-project-back"><MdArrowBack aria-hidden="true"/> All projects</Link>
          <div className="cv-project-hero__title"><h1>{project.name}</h1><span className="ws-chip" data-status={status}>{status}</span></div>
          <p><MdPlace aria-hidden="true"/>{project.address || "Address not set"}</p>
          <div className="cv-project-hero__facts"><span><MdCalendarToday aria-hidden="true"/>{displayDate(project.startDate)} – {displayDate(project.endDate)}</span><span><MdAccountBalanceWallet aria-hidden="true"/>{money(project.value)} budget</span></div>
        </div>
        <div className="cv-project-hero__actions">
          <Link to={`/reports?project=${id}`} className="ws-button ws-button--secondary"><MdAssessment aria-hidden="true"/> Project report</Link>
          <button className="ws-button ws-button--secondary" onClick={()=>window.print()}><MdPrint aria-hidden="true"/> Print current view</button>
        </div>
      </header>
      <nav className="ws-tabs ws-project-tabs cv-module-grid" aria-label="Project modules">
        {TABS.map(tab => { const Icon=ICONS[tab]; return (
          <button key={tab} data-tone={tab} aria-label={tab} aria-current={active===tab?"page":undefined} className="cv-module-card" onClick={()=>setParams({tab})}>
            <span className="cv-module-card__top"><span className="tone-icon"><Icon aria-hidden="true"/></span><MdChevronRight className="cv-module-card__arrow" aria-hidden="true"/></span>
            <strong>{tab}</strong>
            <small>{counts[tab]?`${counts[tab][0]} ${counts[tab][1]}`:"Project details"}</small>
          </button>
        ); })}
      </nav>
      <div className="cv-module-heading"><span className="tone-icon"><ActiveIcon aria-hidden="true"/></span><div><h2>{active==="Party"?"Parties":active==="MOM"?"Minutes of meeting":active} workspace</h2></div></div>
      {readOnly && (
        <p className="ws-notice">You have read-only access to this module.</p>
      )}
      <fieldset
        className="ws-module-fields"
        disabled={readOnly}
        key={`${id}:${active}`}
      >
        {tabs[active]}
      </fieldset>
    </div>
  );
}
