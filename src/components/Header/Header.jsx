import "./Header.css";
import { HiOutlineMenu } from "react-icons/hi";
import { MdChevronRight, MdCloudOff, MdSync, MdPerson } from "react-icons/md";
import { Link, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toggleSidebar } from "../../redux/slices/uiSlice";
import Brand from "../Layout/Brand";
import GlobalSearch from "./GlobalSearch";

const ROUTES = {"/":"Dashboard","/reports":"Reports","/roles-access":"Roles and access","/business-card":"Business card","/invite-friends":"Invite friends","/give-feedback":"Feedback","/security":"Account security"};
export default function Header() {
  const dispatch = useDispatch();
  const open = useSelector(state => state.ui.sidebarOpen);
  const connection = useSelector(state=>state.connection);
  const user = useSelector(state=>state.auth.user);
  const location = useLocation();
  const id = location.pathname.startsWith("/project/")?location.pathname.split("/")[2]:"";
  const project = useSelector(state=>state.projects.projects.find(p=>String(p.id)===id));
  const label = project?.name || ROUTES[location.pathname] || "Workspace";
  const sync = connection.error ? ["Sync issue",MdCloudOff,"error"] : connection.busy ? ["Saving",MdSync,"busy"] : null;
  const SyncIcon=sync?.[1];
  return <header className="header cv-header">
    <div className="cv-header__left">
      <button type="button" className="menu" aria-label="Toggle navigation" aria-expanded={open} onClick={()=>dispatch(toggleSidebar())}><HiOutlineMenu/></button>
      <Link to="/" className="cv-header__brand" aria-label="BuildGrid dashboard"><Brand compact/></Link>
      <nav className="cv-breadcrumb" aria-label="Breadcrumb"><Link to={project?"/#projects":"/"}>{project?"Projects":"Workspace"}</Link><MdChevronRight aria-hidden="true"/><span aria-current="page">{label}</span></nav>
    </div>
    <GlobalSearch/>
    <div className="cv-header__right">
      {sync && <span className="cv-sync-status" data-state={sync[2]} role="status"><SyncIcon aria-hidden="true"/><span>{sync[0]}</span></span>}
      <Link className="cv-header__account" to="/security" aria-label="Account settings"><span className="cv-header__avatar">{user?.name?.slice(0,2).toUpperCase() || <MdPerson/>}</span><span className="cv-header__account-text"><strong>{user?.name || "Account"}</strong><small>{user?.role}</small></span></Link>
    </div>
  </header>;
}
