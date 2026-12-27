import "./Sidebar.css";
import { NavLink, useNavigate } from "react-router-dom";
import {
  MdDashboard,
  MdPeople,
  MdTask,
  MdFactCheck,
  MdAssessment,
  MdLogout,
  MdPersonAdd,
} from "react-icons/md";
import { useSelector, useDispatch } from "react-redux";
import { closeSidebar } from "../../redux/slices/uiSlice";
import { signOut, switchWorkspace } from "../../redux/store";

const LINKS = [
  ["/", "Dashboard", MdDashboard],
  ["/reports", "Reports", MdAssessment],
  ["/roles-access", "Roles and Access", MdPeople],
  ["/business-card", "Business Card", MdFactCheck],
  ["/invite-friends", "Invite Friends", MdPersonAdd],
  ["/give-feedback", "Give Feedback", MdTask],
  ["/security", "Account Security", MdPeople],
];

export default function Sidebar() {
  const open = useSelector((state) => state.ui.sidebarOpen);
  const user = useSelector((state) => state.auth.user);
  const connection = useSelector((state) => state.connection);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <div className="sidebar-header">
        <div className="ws-brand">
          <span className="ws-brand-mark" aria-hidden="true">
            SW
          </span>
          <span>Site Workspace</span>
        </div>
      </div>
      <div className="sidebar-workspace">
        <label>
          Workspace
          <select
            value={connection.workspace?.id || ""}
            disabled={connection.busy}
            onChange={async (e) => {
              if (await switchWorkspace(e.target.value))
                navigate("/", { replace: true });
            }}
          >
            {connection.workspaces?.map((w) => (
              <option value={w.id} key={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        {LINKS.map(([path, label, Icon]) => (
          <NavLink
            key={path}
            to={path}
            end={path === "/"}
            onClick={() => dispatch(closeSidebar())}
          >
            <Icon aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-profile">
          <span className="ws-brand-mark" aria-hidden="true">
            {(user?.name || "U").slice(0, 2).toUpperCase()}
          </span>
          <div className="profile-info">
            <h4>{user?.name || "User"}</h4>
            <p>{user?.role}</p>
          </div>
          <button
            className="ws-button ws-button--secondary"
            aria-label="Sign out"
            disabled={connection.busy}
            onClick={async () => {
              if (await signOut()) navigate("/login", { replace: true });
            }}
          >
            <MdLogout />
          </button>
        </div>
      </div>
    </aside>
  );
}
