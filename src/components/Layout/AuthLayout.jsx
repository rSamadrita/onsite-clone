import React from "react";

export default function AuthLayout({ children }) {
  return (
    <main className="ws-auth">
      <aside className="ws-auth__intro">
        <div className="ws-brand">
          <span className="ws-brand-mark" aria-hidden="true">
            SW
          </span>{" "}
          Site Workspace
        </div>
        <h1>Keep every construction project on track.</h1>
        <p>
          Track sites, people, materials, tasks and project costs in one
          workspace.
        </p>
        <p>
          <strong>GitHub Pages demo:</strong> no backend is connected. Accounts and
          project information stay in this browser and do not sync across devices.
          Use fictional data and test passwords only.
        </p>
      </aside>
      <div className="ws-auth__content">
        <section className="ws-panel">{children}</section>
      </div>
    </main>
  );
}
