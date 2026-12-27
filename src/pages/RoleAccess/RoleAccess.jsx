import { useState, useEffect, useCallback } from "react";
import { useSelector } from "react-redux";
import { api, useFirebase } from "../../utils/api";
import { refreshSession } from "../../redux/store";
const ROLES = [
  "Admin",
  "Project manager",
  "Site supervisor",
  "Finance",
  "Viewer",
];
const ACCESS = [
  ["Create and edit projects", "Manage", "Manage", "View", "View", "View"],
  ["Delete projects", "Manage", "View", "View", "View", "View"],
  ["Parties and contacts", "Manage", "Manage", "View", "Manage", "View"],
  [
    "Tasks, logs, attendance, inventory, registers",
    "Manage",
    "Manage",
    "Manage",
    "View",
    "View",
  ],
  ["Transactions", "Manage", "View", "View", "Manage", "View"],
  ["Reports", "View", "View", "View", "View", "View"],
  ["Team access", "Manage", "View", "View", "View", "View"],
];
export default function RoleAccess() {
  const user = useSelector((s) => s.auth.user),
    workspace = useSelector((s) => s.connection.workspace);
  const [team, setTeam] = useState(null),
    [email, setEmail] = useState(""),
    [role, setRole] = useState("Viewer");
  const [inviteLink, setInviteLink] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const admin = workspace.role === "Admin",
    base = "/workspaces/" + workspace.id;
  const load = useCallback(async () => {
    try {
      setTeam(await api(base + "/team"));
    } catch (e) {
      setError(e.message);
    }
  }, [base]);
  useEffect(() => {
    setTeam(null);
    load();
  }, [load, workspace.version]);
  async function change(path, method, body, success) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await api(base + path, { method, body });
      if(result?.link) setInviteLink(result.link);
      setMessage(result?.link ? "Invitation created. Share the link privately with the invited person." : success);
      await refreshSession({ force: true });
      await load();
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function invite(event) {
    event.preventDefault();
    if (
      await change(
        "/invite",
        "POST",
        { email, role },
        "Invitation sent to the email address.",
      )
    )
      setEmail("");
  }
  return (
    <div className="ws-page">
      <header className="ws-heading">
        <div>
          <h1>Roles and access</h1>
          <p>
            Manage access to {workspace.name}. Your role: {workspace.role}.
          </p>
        </div>
      </header>
      {error && (
        <p className="ws-error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="ws-notice" role="status">
          {message}
        </p>
      )}
      <div className="ws-split">
        {admin && (
          <section className="ws-panel">
            <h2>Invite a team member</h2>
            <p>
              Invitation links expire after 72 hours and can only be accepted by
              the invited, verified email address.
            </p>
            <form className="ws-form" onSubmit={invite}>
              <label>
                Email
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label>
                Role
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                  {ROLES.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </label>
              <button className="ws-button" disabled={busy}>
                {useFirebase ? "Create invitation link" : "Send invitation"}
              </button>
            </form>
            {inviteLink && <label>Share this invitation privately<input readOnly value={inviteLink} onFocus={e=>e.target.select()}/></label>}
          </section>
        )}
        <section className="ws-panel">
          <h2>Team members</h2>
          {!team ? (
            <p>Loading team…</p>
          ) : (
            team.members.map((m) => (
              <article className="ws-record" key={m.id}>
                <strong>
                  {m.name}
                  {m.id === user.id ? " (you)" : ""}
                </strong>
                {m.email && <p>{m.email}</p>}
                <span className="ws-chip">
                  {m.id === team.ownerId ? "Owner · " + m.role : m.role}
                </span>
                {admin && m.id !== team.ownerId && m.id !== user.id && (
                  <div className="ws-actions">
                    <label>
                      Role
                      <select
                        aria-label={"Role for " + m.name}
                        disabled={busy}
                        value={m.role}
                        onChange={(e) =>
                          change(
                            "/members/" + m.id,
                            "PATCH",
                            { role: e.target.value },
                            "Role updated.",
                          )
                        }
                      >
                        {ROLES.map((r) => (
                          <option key={r}>{r}</option>
                        ))}
                      </select>
                    </label>
                    <button
                      className="ws-button ws-button--danger"
                      disabled={busy}
                      onClick={() => {
                        if (
                          window.confirm(
                            "Remove " + m.name + " from this workspace?",
                          )
                        )
                          change(
                            "/members/" + m.id,
                            "DELETE",
                            {},
                            "Member removed.",
                          );
                      }}
                    >
                      Remove
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </section>
      </div>
      {admin && team && (
        <section className="ws-panel">
          <h2>Pending invitations</h2>
          {team.invites.length ? (
            team.invites.map((i) => (
              <article className="ws-record" key={i.id}>
                <strong>{i.email}</strong>
                <p>
                  {i.role} · Expires {new Date(i.expiresAt).toLocaleString()}
                </p>
                <button
                  className="ws-button ws-button--secondary"
                  disabled={busy}
                  onClick={() =>
                    change(
                      "/invite/" + i.id,
                      "DELETE",
                      {},
                      "Invitation cancelled.",
                    )
                  }
                >
                  Cancel invitation
                </button>
              </article>
            ))
          ) : (
            <p>No pending invitations.</p>
          )}
        </section>
      )}
      <section className="ws-panel">
        <h2>Workspace permissions</h2>
        <p>
          Every member can view workspace records. The server enforces which
          roles can make changes.
        </p>
        <div className="ws-table-wrap">
          <table className="ws-table">
            <thead>
              <tr>
                <th>Module</th>
                {ROLES.map((r) => (
                  <th key={r}>{r}</th>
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
    </div>
  );
}
