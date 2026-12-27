# Site Workspace — GitHub Pages demo

This branch is the browser-only preview maintained separately from the Express/MongoDB application on `main`. It does not provide server authentication or cross-device synchronization. Published at https://rsamadrita.github.io/onsite-clone/. No external paid service is required.

An independent, frontend-only construction project management prototype. Built with React, Redux Toolkit, React Router and CSS (Create React App). This update keeps the existing GitHub Pages deployment path and project data model while completing reachable workflows.

## Getting started

Use a supported Node.js version (Node 22 recommended).

```bash
npm ci
npm start
```

Visit http://localhost:3000. Choose **Open demo workspace**, or create a local test account. The legacy demo login (`admin@onsite.com` / `admin123`) still works. Do not use a real password.

```bash
CI=true npm test -- --watchAll=false --runInBand
npm run build
```

The production build is configured for `/onsite-clone/` on GitHub Pages. Deployment is separate from committing changes: to publish GitHub Pages after review, use the repository's existing `npm run deploy` workflow.

## Features

- Dashboard with calculations from recorded transactions, attendance, task progress, budget and project status; project search and filtering.
- Project creation, editing and deletion; site overview, daily site logs, and explicit completion/hold status.
- Party/contact management linked to transaction history.
- Tasks with editable assignments, dates, status, search and filters.
- Transactions with positive value validation, party linkage, date and type filters, cash and expense totals and CSV export. Invoice entries are non-cash records.
- Attendance with per-day status and CSV export.
- Material requests, receipts, purchases, consumption, subcontractor issues and transfers between projects, with stock validation and movement history.
- Minutes of meeting and action items; design revision and document registers with HTTP(S) links (no file upload).
- Reports with project/date filtering, CSV and printing; business card vCard export, team role planning, invitation drafts and local feedback records.

## Data and limitations

This is a **local frontend prototype, not a production ERP**. It does not contact an authentication or data server. Use only fictional data; never type real credentials, government identifiers, confidential files or sensitive company information.

- Local test passwords are represented by salted PBKDF2-SHA256 hashes, not plaintext. Browser-stored account and session information is editable by a device user and is not a real access-control boundary.
- Workspaces are stored by local profile ID. Old `onsite_app_state` and `onsite_projects` data is restored only for the demo profile, without deleting the legacy storage keys. Newly registered profiles begin empty. Browser storage is not backed up or synced.
- The roles screen is a planning directory and permission matrix, not enforced authorization. Invitations open a draft or copy a public URL; they do not grant access. Feedback is stored locally, not submitted to a server.
- Design and document files are represented by metadata and external links; no file contents are uploaded or hosted.
- Expense-category totals and cash-out totals are different measures. Record each cash outflow once. Use the invoice category for non-cash invoices; this is not a full accounting ledger.
- Project deletion removes project-specific data. Transferred stock already recorded at another project is not reversed.
- Date ranges apply to dated transaction and attendance records, not current budget/task/inventory snapshots.
- Existing unused legacy modules are retained for reference. New UI uses an independent Site Workspace identity.
- A production version needs server-side authentication, authorization/RBAC, secure data storage, backups, validation, audit logs, real file management, multiuser concurrency and deployment security review. CRA's older build dependency tree also needs a separately tested migration plan.

## Review workflow

The CI workflow runs the unit tests and production build on main pushes and pull requests to main. It does not deploy the application automatically.
