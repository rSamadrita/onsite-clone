# Authentication and release setup (Firebase Spark)

Onsite supports email/password (verified email), username/password (no personal email), and Google sign-in. Username identifiers are case-insensitive, 3–30 letters, digits or underscores, starting with a letter or digit. Firebase's password provider owns the credential and unique login identifier; the reserved `@onsite-7b00d.invalid` suffix is an internal, non-deliverable identifier, not an actual email address. Passwords are never written to Firestore. User records and workspaces remain scoped to Firebase UIDs, and existing accounts keep their existing data.

Important: username-only accounts cannot receive password reset or verification emails. Save the password in a password manager. Email-bound team invitations still require a real, verified email address. Username and Google sign-ins are independent identities unless explicitly linked; account merging is not implemented.

## Firebase Console (project onsite-7b00d)

1. Authentication → Sign-in method: keep Email/Password enabled; enable Google and select the project support email.
2. Authentication → Settings → Authorized domains: confirm `rsamadrita.github.io` is authorized.
3. Firestore Database → Rules: publish the updated `firestore.rules` from this repository **before** deploying the frontend. Alternatively run `firebase login` then `firebase deploy --only firestore:rules --project onsite-7b00d` from the repository root. No billing upgrade is needed.
4. Release the tested frontend to GitHub Pages only after those settings are active.
5. Verify real Google sign-in, username signup and login in two browsers, email verification, isolation between unrelated accounts and workspace invitations. Check that the Firebase Authentication Users list contains the new accounts.

Local checks: `CI=true npm test -- --watchAll=false --runInBand`, `npm run test:firebase`, `npm run build`. Emulator tests do not prove the production OAuth configuration.
