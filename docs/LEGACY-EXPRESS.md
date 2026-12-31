# Site Workspace

A React / Redux Toolkit construction management application with an Express and MongoDB backend. The server runs the application domain reducers after validating operations and checking workspace membership and role permissions. The earlier browser-only demo is not used for authentication or persistence.

## Run locally

Use Node.js 22, a running MongoDB database (local or hosted), and an SMTP account able to send verification, invitation and reset emails. Copy .env.example to .env and set your own values; do not commit the file or paste credentials into chat.

```bash
npm ci
npm ci --prefix server
npm --prefix server run build
# Terminal 1 (from repository root)
node --env-file=.env server/index.js
# Terminal 2
npm start
```

Open http://localhost:3000. The development proxy preserves the original browser Origin for CSRF validation. For a production-like local run, use `npm run build:fullstack`, set `APP_ORIGIN=http://localhost:4000` and `NODE_ENV=development`, then start the server and open port 4000.

Create an account with an email address and company. Follow the email verification link and choose a password of at least 12 characters. Sign in on another browser or device with the same email and password to access the same database-backed workspace. Existing local demo data and passwords are not imported or deleted; they are untrusted and remain in the original browser storage. Re-create an account in the real system.

## Authentication and authorization

- Email confirmation establishes ownership before a password can be set. Reset and invitation links are random, hashed at rest, single-use and time-limited. Registration, resend and reset email responses avoid disclosing whether an address is registered.
- Server-side password hashing uses salted PBKDF2-SHA256 (600,000 iterations). Passwords and session tokens are never saved to browser storage. Session cookies are HttpOnly, SameSite=Lax, Secure and host-only in production. Origin and request header checks reject cross-origin mutation requests.
- Sessions are stored in MongoDB. Normal sessions expire after 12 hours absolute or 30 minutes inactive; remembered sessions after 30 days absolute or 7 days inactive. Network activity that is not a user interaction does not extend idle timeout. Device list and revoke controls are available in Account Security. Password change/reset and sign-out-all invalidate all existing sessions.
- Rate limits are database-backed by IP and normalized email. Production must be configured with correct trusted-proxy settings. Use HTTPS.
- Every account owns its own workspace. Owners/admins can send email-bound, expiring team invitations. After registering or signing in, the invited user reopens the invitation and accepts. Members can switch workspaces, and admins can revoke memberships or edit roles. Owners cannot be removed or downgraded. Members may view all data within a workspace; write roles are specified on Roles and Access and enforced on the server (not just in React).
- Projects, contacts, tasks, attendance, transactions, materials, site logs, meeting records, design/document links, personal business cards, and private feedback persist in MongoDB. Server-validated commands update the workspace with an atomic revision check, so two devices cannot silently overwrite concurrent edits. Client polls every 30 seconds while visible and refreshes on focus/reconnect; not real-time push. Conflicts load fresh data and require retry. Each user has separate personal card and feedback data.
- User-supplied documents are metadata and links, not uploaded files. Workspace data uses a bounded embedded document (5 MB serialized limit) and is appropriate for small workspaces. For larger deployments plan collections per record, audit logs, backups, MFA/passkeys, email-provider deliverability, monitoring and an independent security review. This implementation does not guarantee perfect security.

## Deployment

The previous GitHub Pages URL (https://rsamadrita.github.io/onsite-clone/) serves an older static frontend. GitHub Pages cannot host the Express API or run the database. Do not publish the new build there directly: it needs the same origin as the API for reliable HttpOnly cookies on mobile and desktop browsers.

Deploy the Dockerfile from the repository to a Node/container host (e.g. Railway) with a persistent, access-controlled MongoDB service. The Docker image serves the React build and API from one public HTTPS origin, including direct SPA routes. Configure runtime secrets in the host's environment settings, not build arguments or GitHub:

- `NODE_ENV=production`
- `APP_ORIGIN=https://<your-public-host>` (exact origin, no path)
- `MONGODB_URI` and `MONGODB_DATABASE` (dedicated DB user with limited privileges; TLS/private network)
- `SMTP_URL` and `MAIL_FROM` (verified sender; URL-encode special characters in SMTP credentials)
- `TRUST_PROXY=1` only if one trusted reverse proxy terminates HTTPS; otherwise leave off or configure for your network.
- The platform's `PORT` or default 4000. Health check: `/healthz`.

Startup fails if required database/email configuration is missing or SMTP authentication fails. Before launch, verify email delivery, sign in with two separate browser profiles/devices, verify data sync, inspect cookie flags, create and revoke a team member, test password reset and revoke a device. The GitHub workflow verifies source; it does not automatically deploy infrastructure or overwrite the historical GitHub Pages site.

## Tests

```bash
CI=true npm test -- --watchAll=false --runInBand
npm run test:server
TEST_MONGODB_URI=mongodb://127.0.0.1:27017 npm run test:server
npm run build:fullstack
```

The integration suite creates and drops a **random dedicated test database** using TEST_MONGODB_URI, so use a disposable test MongoDB server only. Without TEST_MONGODB_URI, the DB integration test is skipped; GitHub Actions supplies a dedicated MongoDB service. Email integration uses an in-test synthetic inbox; configure a verified sender for actual delivery.
