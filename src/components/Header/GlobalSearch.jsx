import { useId, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { MdSearch, MdClose, MdArrowOutward } from "react-icons/md";
import { selectSearchIndex, searchWorkspace } from "./workspaceSearch";

export default function GlobalSearch() {
  const index = useSelector(selectSearchIndex);
  const navigate = useNavigate();
  const id = useId();
  const input = useRef(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const results = useMemo(() => searchWorkspace(index, query), [index, query]);
  const visible = open && !!query.trim();
  const close = () => { setOpen(false); setQuery(""); };
  return <div className="cv-global-search" role="search"
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); input.current?.focus(); setOpen(false); } }}>
    <form className="cv-global-search__field" onSubmit={event => {
      event.preventDefault();
      if (results.length) { navigate(results[0].href); close(); }
    }}>
      <MdSearch aria-hidden="true"/>
      <input ref={input} type="search" aria-label="Search workspace" placeholder="Search projects, tasks, people…" autoComplete="off"
        aria-controls={visible ? id : undefined} value={query} onFocus={() => setOpen(true)}
        onChange={event => {setQuery(event.target.value);setOpen(true);}}/>
      {query && <button type="button" aria-label="Clear search" onClick={() => {close(); input.current?.focus();}}><MdClose aria-hidden="true"/></button>}
    </form>
    {visible && <div className="cv-global-search__results" id={id}>
      <p role="status" className="cv-global-search__status">{results.length ? (results.length === 12 ? "Top 12 matches" : results.length + (results.length === 1 ? " match" : " matches")) : "No matching records"}</p>
      {results.length > 0 && <ul>{results.map(result => <li key={result.key}><Link to={result.href} onClick={close}>
        <span className="cv-global-search__detail"><strong>{result.title}</strong><small>{result.type}{result.type !== "Project" ? " · " + result.project : ""}</small></span><MdArrowOutward aria-hidden="true"/>
      </Link></li>)}</ul>}
    </div>}
  </div>;
}
