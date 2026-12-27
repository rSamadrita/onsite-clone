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
  "Settings",
];
export default function ProjectOverview() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const project = useSelector((state) =>
    state.projects.projects.find((item) => String(item.id) === id),
  );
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
      <div key={`${id}:${active}`}>{tabs[active]}</div>
    </div>
  );
}
