import express from "express";
import helmet from "helmet";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { emptyData, reduce } from "./dist/reducers.mjs";
import { ROLES, operation, personal } from "./operations.js";
import {
  hashPassword,
  checkPassword,
  token,
  digest,
  email,
  password,
  secret,
  uuid,
  parse,
  requireThat,
  HttpError,
  readCookie,
  limit,
} from "./security.js";

const hour = 3600000;
const day = 24 * hour;
const object = (fields) => z.object(fields);
const name = z.string().trim().min(2).max(120);
const role = z.enum(ROLES);
const freshToken = (hours) => {
  const value = token();
  return {
    value,
    hash: digest(value),
    expiresAt: new Date(Date.now() + hours * hour),
  };
};
const id = (value) => parse(uuid, value);

export async function initDatabase(db) {
  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db
      .collection("users")
      .createIndex({ "verification.hash": 1 }, { sparse: true }),
    db.collection("users").createIndex({ "reset.hash": 1 }, { sparse: true }),
    db
      .collection("sessions")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("sessions").createIndex({ userId: 1 }),
    db.collection("workspaces").createIndex({ "members.id": 1 }),
    db
      .collection("rateLimits")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);
}

export function createApp({
  db,
  origin,
  sendMail,
  secure = true,
  trustProxy = false,
  staticDir,
}) {
  const app = express();
  const users = db.collection("users"),
    sessions = db.collection("sessions"),
    workspaces = db.collection("workspaces");
  const cookieName = secure ? "__Host-site_session" : "site_session";
  const cookieOptions = { httpOnly: true, secure, sameSite: "lax", path: "/" };
  app.disable("x-powered-by");
  app.set("trust proxy", trustProxy);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          upgradeInsecureRequests: secure ? [] : null,
        },
      },
      strictTransportSecurity: secure ? undefined : false,
      referrerPolicy: { policy: "no-referrer" },
    }),
  );
  app.get("/healthz", async (_req, res) => {
    await db.command({ ping: 1 });
    res.json({ ok: true });
  });
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (!["GET", "HEAD"].includes(req.method)) {
      // Session cookies are never accepted for a cross-origin write.
      requireThat(
        req.get("origin") === origin && req.get("x-workspace-request") === "1",
        403,
        "Request origin rejected.",
      );
      requireThat(
        req.is("application/json"),
        415,
        "Expected application/json.",
      );
    }
    next();
  });
  app.use("/api", express.json({ limit: "64kb", strict: true }));

  const authLimit =
    (kind, max = 20) =>
    async (req, _res, next) => {
      await limit(db, kind + ":ip:" + req.ip, max);
      next();
    };
  const emailLimit = (kind, value, max = 5) =>
    limit(db, kind + ":email:" + value, max);
  const publicUser = (u) => ({
    id: u._id,
    name: u.name,
    email: u.email,
    company: u.company,
  });
  const deliver = async (to, kind, value) => {
    const path = kind === "verify" ? "verify" : "reset-password";
    const link = origin + "/" + path + "#token=" + encodeURIComponent(value);
    await sendMail({
      to,
      subject:
        kind === "verify"
          ? "Verify your Site Workspace email"
          : "Reset your Site Workspace password",
      text:
        (kind === "verify"
          ? "Verify your email address"
          : "Reset your password") +
        " using this one-time link:\n" +
        link +
        "\n\nIf you did not request this, ignore this email.",
    });
  };
  const issueEmail = async (u, kind) => {
    const t = freshToken(kind === "verify" ? 24 : 1);
    const field = kind === "verify" ? "verification" : "reset";
    await users.updateOne(
      { _id: u._id, authVersion: u.authVersion },
      { $set: { [field]: { hash: t.hash, expiresAt: t.expiresAt } } },
    );
    try {
      await deliver(u.email, kind, t.value);
    } catch (error) {
      console.error("Account email delivery failed:", error.name);
    }
  };
  const generic = {
    message:
      "If this address can receive the requested message, check your email.",
  };
  async function ensureHome(u) {
    // Idempotent: a parallel verification/login cannot create a second home.
    await workspaces
      .updateOne(
        { _id: u._id },
        {
          $setOnInsert: {
            name: u.company,
            ownerId: u._id,
            version: 0,
            data: emptyData(),
            members: [{ ...publicUser(u), role: "Admin" }],
            invites: [],
            createdAt: new Date(),
          },
        },
        { upsert: true },
      )
      .catch((e) => {
        if (e.code !== 11000) throw e;
      });
  }
  async function workspaceFor(req, workspaceId) {
    const workspace = await workspaces.findOne({
      _id: id(workspaceId),
      "members.id": req.user._id,
    });
    requireThat(workspace, 403, "Workspace access is not available.");
    return workspace;
  }
  const memberRole = (w, u) => w.members.find((m) => m.id === u._id)?.role;
  const admin = (w, u) =>
    requireThat(
      memberRole(w, u) === "Admin",
      403,
      "Only administrators can manage team access.",
    );
  const summary = (w, u) => ({
    id: w._id,
    name: w.name,
    role: memberRole(w, u),
    ownerId: w.ownerId,
    version: w.version,
  });
  function snapshot(w, u) {
    const data = {
      ...w.data,
      workspace: {
        ...w.data.workspace,
        team: w.members.map((m) => ({
          id: m.id,
          name: m.name,
          email: m.email,
          role: m.role,
        })),
        card: u.personal?.card || null,
        feedback: u.personal?.feedback || [],
      },
    };
    return {
      workspace: summary(w, u),
      data,
      personalVersion: u.personalVersion,
    };
  }
  async function context(u, chosen) {
    const list = await workspaces
      .find(
        { "members.id": u._id },
        { projection: { name: 1, members: 1, ownerId: 1, version: 1 } },
      )
      .toArray();
    const selected =
      list.find((w) => w._id === chosen) ||
      list.find((w) => w._id === u._id) ||
      list[0];
    requireThat(selected, 403, "No available workspace.");
    const w = await workspaces.findOne({
      _id: selected._id,
      "members.id": u._id,
    });
    requireThat(w, 403, "Workspace access changed. Sign in again.");
    return {
      user: publicUser(u),
      workspaces: list.map((w) => summary(w, u)),
      ...snapshot(w, u),
    };
  }
  async function createSession(req, res, u, remember) {
    const current = readCookie(req, cookieName);
    if (secret.safeParse(current).success)
      await sessions.deleteOne({ _id: digest(current) });
    const raw = token(),
      expiresAt = new Date(Date.now() + (remember ? 30 * day : 12 * hour));
    const doc = {
      _id: digest(raw),
      id: randomUUID(),
      userId: u._id,
      authVersion: u.authVersion,
      remember,
      expiresAt,
      lastSeen: new Date(),
      createdAt: new Date(),
      device: (req.get("user-agent") || "Unknown device").slice(0, 250),
    };
    await sessions.insertOne(doc);
    res.cookie(cookieName, raw, {
      ...cookieOptions,
      ...(remember ? { expires: expiresAt } : {}),
    });
  }
  async function authenticated(req, res, next) {
    const raw = readCookie(req, cookieName);
    requireThat(secret.safeParse(raw).success, 401, "Please sign in.");
    const session = await sessions.findOne({
      _id: digest(raw),
      expiresAt: { $gt: new Date() },
    });
    const expired =
      !session ||
      Date.now() - session.lastSeen.getTime() >
        (session.remember ? 7 * day : 30 * 60000);
    const user =
      !expired &&
      (await users.findOne({
        _id: session.userId,
        verified: true,
        authVersion: session.authVersion,
      }));
    if (!user) {
      if (session) await sessions.deleteOne({ _id: session._id });
      throw new HttpError(401, "Your session expired. Please sign in again.");
    }
    if (!["GET", "HEAD"].includes(req.method))
      requireThat(
        req.get("x-workspace-actor") === user._id,
        409,
        "Your signed-in account changed. Refresh before continuing.",
      );
    // Idle timeout is based on user activity, not the background session heartbeat.
    if (
      req.get("x-workspace-activity") === "1" &&
      Date.now() - session.lastSeen.getTime() > 60000
    )
      await sessions.updateOne(
        { _id: session._id },
        { $set: { lastSeen: new Date() } },
      );
    req.session = session;
    req.user = user;
    next();
  }

  app.post(
    "/api/auth/register",
    authLimit("register", 12),
    async (req, res) => {
      const data = parse(object({ name, company: name, email }), req.body);
      await emailLimit("register", data.email, 3);
      const u = {
        _id: randomUUID(),
        name: data.name,
        company: data.company,
        email: data.email,
        verified: false,
        authVersion: 0,
        personal: { card: null, feedback: [] },
        personalVersion: 0,
        createdAt: new Date(),
      };
      try {
        await users.insertOne(u);
      } catch (e) {
        if (e.code !== 11000) throw e;
        // No identity disclosure or password overwrite for existing accounts.
        return res.status(202).json(generic);
      }
      await issueEmail(u, "verify");
      res.status(202).json(generic);
    },
  );
  app.post("/api/auth/resend", authLimit("resend", 15), async (req, res) => {
    const data = parse(object({ email }), req.body);
    await emailLimit("resend", data.email, 3);
    const u = await users.findOne({ email: data.email, verified: false });
    if (u) await issueEmail(u, "verify");
    res.status(202).json(generic);
  });
  app.post("/api/auth/verify", authLimit("verify", 20), async (req, res) => {
    const data = parse(object({ token: secret, password }), req.body);
    const filter = {
      "verification.hash": digest(data.token),
      "verification.expiresAt": { $gt: new Date() },
      verified: false,
    };
    const u = await users.findOne(filter);
    requireThat(u, 400, "Invalid or expired verification link.");
    const credential = await hashPassword(data.password);
    const result = await users.updateOne(
      { _id: u._id, ...filter },
      { $set: { verified: true, credential }, $unset: { verification: "" } },
    );
    requireThat(
      result.modifiedCount === 1,
      400,
      "Verification link has already been used.",
    );
    await ensureHome(u);
    res.json({ message: "Email verified. You can now sign in." });
  });
  app.post("/api/auth/login", authLimit("login", 30), async (req, res) => {
    const data = parse(
      object({
        email,
        password: z.string().min(1).max(128),
        remember: z.boolean().default(false),
      }),
      req.body,
    );
    await emailLimit("login", data.email, 10);
    const u = await users.findOne({ email: data.email });
    requireThat(
      await checkPassword(data.password, u?.credential),
      401,
      "Invalid email or password.",
    );
    requireThat(
      u.verified,
      403,
      "Verify your email before signing in. You can request a new verification email.",
    );
    await ensureHome(u);
    const result = await context(u, u._id);
    await createSession(req, res, u, data.remember);
    res.json(result);
  });
  app.post("/api/auth/forgot", authLimit("forgot", 15), async (req, res) => {
    const data = parse(object({ email }), req.body);
    await emailLimit("forgot", data.email, 3);
    const u = await users.findOne({ email: data.email, verified: true });
    if (u) await issueEmail(u, "reset");
    res.status(202).json(generic);
  });
  app.post("/api/auth/reset", authLimit("reset", 15), async (req, res) => {
    const data = parse(object({ token: secret, password }), req.body);
    const filter = {
      "reset.hash": digest(data.token),
      "reset.expiresAt": { $gt: new Date() },
      verified: true,
    };
    const u = await users.findOne(filter);
    requireThat(u, 400, "Invalid or expired reset link.");
    const credential = await hashPassword(data.password);
    const result = await users.updateOne(
      { _id: u._id, authVersion: u.authVersion, ...filter },
      { $set: { credential }, $inc: { authVersion: 1 }, $unset: { reset: "" } },
    );
    requireThat(
      result.modifiedCount === 1,
      400,
      "Reset link has already been used.",
    );
    await sessions.deleteMany({ userId: u._id, authVersion: u.authVersion });
    res.clearCookie(cookieName, cookieOptions);
    res.json({ message: "Password changed. Sign in again on your devices." });
  });
  // Logout is idempotent so a stale cookie can always be removed.
  app.post("/api/auth/logout", async (req, res) => {
    const raw = readCookie(req, cookieName);
    if (secret.safeParse(raw).success)
      await sessions.deleteOne({ _id: digest(raw) });
    res.clearCookie(cookieName, cookieOptions);
    res.json({ ok: true });
  });
  app.use("/api", authenticated);
  app.get("/api/auth/session", async (req, res) =>
    res.json(await context(req.user, req.query.workspace)),
  );
  app.get("/api/auth/devices", async (req, res) => {
    const list = await sessions
      .find({
        userId: req.user._id,
        authVersion: req.user.authVersion,
        expiresAt: { $gt: new Date() },
      })
      .sort({ lastSeen: -1 })
      .limit(100)
      .toArray();
    res.json(
      list
        .filter(
          (s) =>
            Date.now() - s.lastSeen.getTime() <=
            (s.remember ? 7 * day : 30 * 60000),
        )
        .map((s) => ({
          id: s.id,
          device: s.device,
          lastSeen: s.lastSeen,
          createdAt: s.createdAt,
          current: s._id === req.session._id,
        })),
    );
  });
  app.delete("/api/auth/devices/:id", async (req, res) => {
    const target = id(req.params.id);
    await sessions.deleteOne({ id: target, userId: req.user._id });
    if (target === req.session.id) res.clearCookie(cookieName, cookieOptions);
    res.json({ ok: true });
  });
  app.post("/api/auth/logout-all", async (req, res) => {
    await users.updateOne(
      { _id: req.user._id, authVersion: req.user.authVersion },
      { $inc: { authVersion: 1 } },
    );
    await sessions.deleteMany({
      userId: req.user._id,
      authVersion: req.user.authVersion,
    });
    res.clearCookie(cookieName, cookieOptions);
    res.json({ ok: true });
  });
  app.post(
    "/api/auth/change-password",
    authLimit("change", 15),
    async (req, res) => {
      const data = parse(
        object({ currentPassword: z.string().min(1).max(128), password }),
        req.body,
      );
      await emailLimit("change", req.user.email);
      requireThat(
        await checkPassword(data.currentPassword, req.user.credential),
        400,
        "Current password is incorrect.",
      );
      const result = await users.updateOne(
        { _id: req.user._id, authVersion: req.user.authVersion },
        {
          $set: { credential: await hashPassword(data.password) },
          $inc: { authVersion: 1 },
          $unset: { reset: "" },
        },
      );
      requireThat(
        result.modifiedCount === 1,
        409,
        "Account changed. Sign in again.",
      );
      await sessions.deleteMany({
        userId: req.user._id,
        authVersion: req.user.authVersion,
      });
      res.clearCookie(cookieName, cookieOptions);
      res.json({ ok: true });
    },
  );

  app.post("/api/workspaces/:id/action", async (req, res) => {
    const { version, personalVersion, action } = parse(
      object({
        version: z.number().int().nonnegative(),
        personalVersion: z.number().int().nonnegative(),
        action: z.unknown(),
      }),
      req.body,
    );
    const w = await workspaceFor(req, req.params.id);
    const op = operation(action, memberRole(w, req.user), w.data);
    if (personal.has(op.type)) {
      requireThat(
        personalVersion === req.user.personalVersion,
        409,
        "Your personal records changed on another device. Refresh and try again.",
      );
      const base = emptyData();
      const initial = {
        ...base,
        workspace: { ...base.workspace, ...req.user.personal },
      };
      const next = reduce(initial, op).workspace;
      requireThat(next !== initial.workspace, 400, "Nothing changed.");
      requireThat(
        JSON.stringify(next).length < 250000,
        413,
        "Personal record limit reached.",
      );
      const result = await users.findOneAndUpdate(
        {
          _id: req.user._id,
          personalVersion: req.user.personalVersion,
          authVersion: req.user.authVersion,
        },
        {
          $set: { personal: { card: next.card, feedback: next.feedback } },
          $inc: { personalVersion: 1 },
        },
        { returnDocument: "after" },
      );
      requireThat(
        result,
        409,
        "Your personal records changed on another device. Refresh and try again.",
      );
      return res.json(snapshot(w, result));
    }
    requireThat(
      w.version === version,
      409,
      "Workspace changed on another device. Latest data loaded; review and try again.",
    );
    const next = reduce(w.data, op);
    requireThat(
      next !== w.data,
      400,
      "No change was saved. Check the record and current values.",
    );
    requireThat(
      JSON.stringify(next).length < 5_000_000,
      413,
      "Workspace storage limit reached.",
    );
    // Membership/role changes increment the same revision, so a removed or
    // downgraded member cannot race a stale authorized write.
    const updated = await workspaces.findOneAndUpdate(
      {
        _id: w._id,
        version,
        members: {
          $elemMatch: { id: req.user._id, role: memberRole(w, req.user) },
        },
      },
      { $set: { data: next, updatedAt: new Date() }, $inc: { version: 1 } },
      { returnDocument: "after" },
    );
    requireThat(
      updated,
      409,
      "Workspace access or data changed. Refresh and try again.",
    );
    res.json(snapshot(updated, req.user));
  });
  app.get("/api/workspaces/:id/team", async (req, res) => {
    const w = await workspaceFor(req, req.params.id);
    res.json({
      members: w.members,
      ownerId: w.ownerId,
      invites:
        memberRole(w, req.user) === "Admin"
          ? w.invites
              .filter((i) => i.expiresAt > new Date())
              .map(({ hash, ...i }) => i)
          : [],
    });
  });
  app.post("/api/workspaces/:id/invite", async (req, res) => {
    const data = parse(object({ email, role }), req.body);
    const w = await workspaceFor(req, req.params.id);
    admin(w, req.user);
    await limit(db, "invite:" + req.user._id, 20, 60);
    requireThat(
      !w.members.some((m) => m.email === data.email),
      409,
      "That person is already a member.",
    );
    const t = freshToken(72);
    const invites = w.invites.filter(
      (i) => i.expiresAt > new Date() && i.email !== data.email,
    );
    requireThat(
      invites.length < 100 && w.members.length < 200,
      400,
      "Workspace member limit reached.",
    );
    invites.push({
      id: randomUUID(),
      email: data.email,
      role: data.role,
      hash: t.hash,
      expiresAt: t.expiresAt,
    });
    const result = await workspaces.updateOne(
      { _id: w._id, version: w.version },
      { $set: { invites }, $inc: { version: 1 } },
    );
    requireThat(result.modifiedCount, 409, "Workspace changed. Retry.");
    await sendMail({
      to: data.email,
      subject: "Join a Site Workspace team",
      text:
        "You have been invited to " +
        w.name +
        ". Sign in with the invited email address, or create and verify an account first. Open the invitation link again to accept:\n" +
        origin +
        "/join#token=" +
        t.value,
    });
    res.json({ message: "Invitation sent." });
  });
  app.delete("/api/workspaces/:id/invite/:inviteId", async (req, res) => {
    const w = await workspaceFor(req, req.params.id);
    admin(w, req.user);
    const result = await workspaces.updateOne(
      { _id: w._id, version: w.version },
      {
        $pull: { invites: { id: id(req.params.inviteId) } },
        $inc: { version: 1 },
      },
    );
    requireThat(result.modifiedCount, 409, "Workspace changed. Retry.");
    res.json({ ok: true });
  });
  app.post("/api/workspaces/join", async (req, res) => {
    const data = parse(object({ token: secret }), req.body);
    const hash = digest(data.token);
    const criteria = {
      hash,
      email: req.user.email,
      expiresAt: { $gt: new Date() },
    };
    const w = await workspaces.findOne({ invites: { $elemMatch: criteria } });
    requireThat(
      w,
      400,
      "Invitation invalid, expired or sent to a different email address.",
    );
    const invite = w.invites.find((i) => i.hash === hash);
    requireThat(
      !w.members.some((m) => m.id === req.user._id),
      409,
      "You are already a member.",
    );
    requireThat(w.members.length < 200, 400, "Workspace member limit reached.");
    const result = await workspaces.updateOne(
      { _id: w._id, version: w.version, invites: { $elemMatch: criteria } },
      {
        $push: { members: { ...publicUser(req.user), role: invite.role } },
        $pull: { invites: { hash } },
        $inc: { version: 1 },
      },
    );
    requireThat(result.modifiedCount, 409, "Invitation changed. Try again.");
    res.json(await context(req.user, w._id));
  });
  app.patch("/api/workspaces/:id/members/:memberId", async (req, res) => {
    const data = parse(object({ role }), req.body);
    const w = await workspaceFor(req, req.params.id);
    admin(w, req.user);
    const target = id(req.params.memberId);
    requireThat(
      target !== w.ownerId && target !== req.user._id,
      403,
      "Cannot change the owner or your own role.",
    );
    requireThat(
      w.members.some((m) => m.id === target),
      404,
      "Member not found.",
    );
    const result = await workspaces.updateOne(
      { _id: w._id, version: w.version, "members.id": target },
      { $set: { "members.$.role": data.role }, $inc: { version: 1 } },
    );
    requireThat(result.modifiedCount, 409, "Workspace changed. Retry.");
    res.json({ ok: true });
  });
  app.delete("/api/workspaces/:id/members/:memberId", async (req, res) => {
    const w = await workspaceFor(req, req.params.id);
    admin(w, req.user);
    const target = id(req.params.memberId);
    requireThat(
      target !== w.ownerId && target !== req.user._id,
      403,
      "Cannot remove the owner or yourself.",
    );
    const result = await workspaces.updateOne(
      { _id: w._id, version: w.version },
      { $pull: { members: { id: target } }, $inc: { version: 1 } },
    );
    requireThat(result.modifiedCount, 409, "Workspace changed. Retry.");
    res.json({ ok: true });
  });
  app.use("/api", (_req, res) =>
    res.status(404).json({ message: "API endpoint not found." }),
  );
  if (staticDir) {
    app.use(express.static(staticDir, { index: false }));
    app.get("/{*path}", (_req, res) =>
      res.sendFile("index.html", {
        root: staticDir,
        headers: { "Cache-Control": "no-cache" },
      }),
    );
  }
  app.use((error, _req, res, _next) => {
    if (error instanceof HttpError)
      return res.status(error.status).json({ message: error.message });
    if (error.status === 400 || error.status === 413)
      return res
        .status(error.status)
        .json({ message: "Invalid or oversized request." });
    // Avoid logging bodies, credentials, cookies, token links or database URLs.
    console.error("Request failed:", error.name, error.code || "");
    res
      .status(500)
      .json({
        message: "Server could not complete the request. Please try again.",
      });
  });
  return app;
}
