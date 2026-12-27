import { useState } from "react";
const URL = "https://rSamadrita.github.io/onsite-clone/";
export default function InviteFriends() {
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const shareText = `Hi${name.trim() ? " " + name.trim() : ""}, try the Site Workspace construction project demo: ${URL}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setMessage("Invitation copied.");
    } catch {
      setMessage(
        "Clipboard unavailable. Select and copy the invitation text below.",
      );
    }
  };
  return (
    <div className="ws-page">
      <h1>Invite friends</h1>
      <p className="ws-muted">
        Share the public demo link. Invited people receive their own local
        workspace, not access to your project data.
      </p>
      <section className="ws-panel">
        <div className="ws-form">
          <label>
            Recipient name (optional)
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            Recipient email (optional)
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Invitation
            <textarea readOnly rows={3} value={shareText} />
          </label>
          <div className="ws-actions">
            <button className="ws-button" onClick={copy}>
              Copy invitation
            </button>
            <a
              className="ws-button ws-button--secondary"
              href={`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent("Try Site Workspace")}&body=${encodeURIComponent(shareText)}`}
            >
              Open email draft
            </a>
          </div>
          {message && (
            <p className="ws-notice" role="status">
              {message}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
