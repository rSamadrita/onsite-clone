import { useParams, Link, useSearchParams } from "react-router-dom";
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
export default function ProjectOverview() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const project = useSelector((state) =>
    state.projects.projects.find((item) => String(item.id) === id),
  );
  const role = useSelector((state) => state.auth.user?.role);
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
    Party: <PartyTab projectId={id} />,
    Transaction: <TransactionTab projectId={id} />,
    Task: <TaskTab projectId={id} />,
    Attendance: <AttendanceTab projectId={id} />,
    Inventory: <MaterialTab projectId={id} />,
    MOM: <MOMDashboard projectId={id} />,
    Design: <DesignDashboard projectId={id} />,
    Documents: <DocumentsDashboard projectId={id} />,
    Operations: <Operations projectId={id} />,
    Settings: <Settings project={project} />,
  };
  return (
    <div className="ws-page">
      <header className="ws-heading">
        <div>
          <Link to="/" className="ws-muted">
            ← All projects
          </Link>
          <h1>{project.name}</h1>
        </div>
        <div className="ws-actions">
          <Link
            to={`/reports?project=${id}`}
            className="ws-button ws-button--secondary"
          >
            Project report
          </Link>
          <button
            className="ws-button ws-button--secondary"
            onClick={() => window.print()}
          >
            Print current view
          </button>
        </div>
      </header>
      <nav className="ws-tabs" aria-label="Project modules">
        {TABS.map((tab) => (
          <button
            key={tab}
            aria-current={active === tab ? "page" : undefined}
            className={`ws-button${active === tab ? "" : " ws-button--secondary"}`}
            onClick={() => setParams({ tab })}
          >
            {tab}
          </button>
        ))}
      </nav>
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
