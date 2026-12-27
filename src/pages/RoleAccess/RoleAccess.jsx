import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { saveMember, deleteMember } from "../../redux/slices/workspaceSlice";
import Dialog from "../../components/Workspace/Dialog";
const ROLES = [
  "Admin",
  "Project manager",
  "Site supervisor",
  "Finance",
  "Viewer",
];
const ACCESS = [
  ["Project settings", "Manage", "Manage", "View", "View", "View"],
  ["Task and site logs", "Manage", "Manage", "Manage", "View", "View"],
  ["Attendance and inventory", "Manage", "Manage", "Manage", "View", "View"],
  ["Transactions", "Manage", "View", "View", "Manage", "View"],
  ["Reports", "Manage", "View", "View", "Manage", "View"],
];
const blank = { name: "", email: "", role: "Viewer" };
export default function RoleAccess() {
  const team = useSelector((state) => state.workspace.team);
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(null);
  const change = (event) =>
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  const submit = (event) => {
    event.preventDefault();
    const email = form.email.trim().toLowerCase();
    if (
      !form.name.trim() ||
      team.some((item) => item.email === email && item.id !== form.id) ||
      email === user?.email
    )
      return setError("Enter a name and a unique team email.");
    dispatch(saveMember({ ...form, email, name: form.name.trim() }));
    setForm(blank);
    setError("");
  };
  return (
    <div className="ws-page">
      <div className="ws-heading">
        <div>
          <h1>Roles and access</h1>
          <p>Plan the roles for your project team.</p>
        </div>
      </div>
      <p className="ws-notice">
        This is a local team directory and proposed permission matrix. It does
        not invite accounts or enforce server permissions.
      </p>
      <div className="ws-split">
        <section className="ws-panel">
          <h2>{form.id ? "Edit member" : "Add team member"}</h2>
          {error && (
            <p className="ws-error" role="alert">
              {error}
            </p>
          )}
          <form className="ws-form" onSubmit={submit}>
            <label>
              Name
              <input name="name" required value={form.name} onChange={change} />
            </label>
            <label>
              Email
              <input
                name="email"
                type="email"
                required
                value={form.email}
                onChange={change}
              />
            </label>
            <label>
              Role
              <select name="role" value={form.role} onChange={change}>
                {ROLES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <div className="ws-actions">
              <button className="ws-button" type="submit">
                Save member
              </button>
              {form.id && (
                <button
                  className="ws-button ws-button--secondary"
                  type="button"
                  onClick={() => setForm(blank)}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>
        <section className="ws-panel">
          <h2>Team directory</h2>
          <article className="ws-record">
            <strong>{user?.name}</strong>
            <p>{user?.email}</p>
            <span className="ws-chip">Workspace owner</span>
          </article>
          {team.map((member) => (
            <article className="ws-record" key={member.id}>
              <strong>{member.name}</strong>
              <p>{member.email}</p>
              <span className="ws-chip">{member.role}</span>
              <div className="ws-actions">
                <button
                  className="ws-button ws-button--secondary"
                  onClick={() => setForm(member)}
                >
                  Edit
                </button>
                <button
                  className="ws-button ws-button--danger"
                  onClick={() => setDeleting(member)}
                >
                  Remove
                </button>
              </div>
            </article>
          ))}
        </section>
      </div>
      <section className="ws-panel">
        <h2>Proposed permissions</h2>
        <div className="ws-table-wrap">
          <table className="ws-table">
            <thead>
              <tr>
                <th>Module</th>
                {ROLES.map((role) => (
                  <th key={role}>{role}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ACCESS.map((row) => (
                <tr key={row[0]}>
                  {row.map((value, index) => (
                    <td key={index}>{value}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {deleting && (
        <Dialog title="Remove member?" onClose={() => setDeleting(null)}>
          <p>Remove {deleting.name} from the local directory?</p>
          <div className="ws-actions">
            <button
              className="ws-button ws-button--secondary"
              onClick={() => setDeleting(null)}
            >
              Cancel
            </button>
            <button
              className="ws-button ws-button--danger"
              onClick={() => {
                dispatch(deleteMember(deleting.id));
                setDeleting(null);
              }}
            >
              Remove
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
