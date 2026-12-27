import { MongoClient } from "mongodb";
import nodemailer from "nodemailer";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createApp, initDatabase } from "./app.js";
const env = process.env;
const origin = new URL(env.APP_ORIGIN || "http://localhost:3000").origin;
const secure = env.NODE_ENV === "production";
if (
  !env.MONGODB_URI ||
  !env.SMTP_URL ||
  !env.MAIL_FROM ||
  (secure && (!env.APP_ORIGIN || !origin.startsWith("https://")))
) {
  console.error(
    "Set MONGODB_URI, SMTP_URL, MAIL_FROM and a valid HTTPS APP_ORIGIN for production.",
  );
  process.exit(1);
}
const client = new MongoClient(env.MONGODB_URI, {
  serverSelectionTimeoutMS: 10000,
});
try {
  await client.connect();
  const db = client.db(env.MONGODB_DATABASE || "site_workspace");
  await initDatabase(db);
  const smtp = new URL(env.SMTP_URL);
  if (!["smtp:", "smtps:"].includes(smtp.protocol)) throw new Error("Invalid SMTP protocol");
  const mailer = nodemailer.createTransport({
    host: smtp.hostname,
    port: Number(smtp.port || (smtp.protocol === "smtps:" ? 465 : 587)),
    secure: smtp.protocol === "smtps:",
    requireTLS: secure && smtp.protocol !== "smtps:",
    ...(smtp.username ? { auth: {
      user: decodeURIComponent(smtp.username),
      pass: decodeURIComponent(smtp.password),
    } } : {}),
    tls: { rejectUnauthorized: true },
    disableFileAccess: true,
    disableUrlAccess: true,
    connectionTimeout: 15000,
    socketTimeout: 20000,
  });
  await mailer.verify();
  const app = createApp({
    db,
    origin,
    secure,
    trustProxy: env.TRUST_PROXY === "1" ? 1 : false,
    sendMail: (message) => mailer.sendMail({ ...message, from: env.MAIL_FROM }),
    staticDir: resolve(fileURLToPath(new URL("../build", import.meta.url))),
  });
  const server = app.listen(Number(env.PORT || 4000), "0.0.0.0", () =>
    console.log("Site Workspace server listening"),
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.on(signal, () =>
      server.close(async () => {
        await client.close();
        process.exit(0);
      }),
    );
} catch (error) {
  console.error("Startup failed:", error.name, error.code || "");
  await client.close();
  process.exit(1);
}
