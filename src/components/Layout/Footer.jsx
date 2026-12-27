import { Link } from "react-router-dom";
import { MdArrowForward } from "react-icons/md";
import { BRAND } from "./Brand";

export default function Footer({ publicPage=false }) {
  return <footer className={`cv-footer${publicPage?" cv-footer--public":""}`}>
    <div className="cv-footer__identity"><strong>{BRAND}</strong><span>© {new Date().getFullYear()} {BRAND}</span></div>
    {!publicPage && <nav aria-label="Footer navigation">
      <Link to="/#projects">Projects</Link>
      <Link to="/reports">Reports</Link>
      <Link to="/security">Account security</Link>
      <Link to="/give-feedback">Feedback <MdArrowForward aria-hidden="true"/></Link>
    </nav>}
  </footer>;
}
