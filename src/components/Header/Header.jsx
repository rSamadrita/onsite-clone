import "./Header.css";
import { HiOutlineMenu } from "react-icons/hi";
import { useDispatch, useSelector } from "react-redux";
import { toggleSidebar } from "../../redux/slices/uiSlice";

export default function Header() {
  const dispatch = useDispatch();
  const open = useSelector((state) => state.ui.sidebarOpen);
  return (
    <header className="header">
      <div className="left">
        <button
          type="button"
          className="menu"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => dispatch(toggleSidebar())}
        >
          <HiOutlineMenu />
        </button>
        <h2 className="header-title">Site Workspace</h2>
      </div>
    </header>
  );
}
