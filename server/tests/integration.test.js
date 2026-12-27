import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";
import { createApp, initDatabase } from "../app.js";

const uri = process.env.TEST_MONGODB_URI;
test(
  "MongoDB integration: verified accounts, devices, data isolation, roles, revocation and password reset",
  { skip: !uri, timeout: 90000 },
  async (t) => {
    const mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
    await mongo.connect();
    const db = mongo.db(
      "site_workspace_test_" + randomUUID().replaceAll("-", ""),
    );
    await initDatabase(db);
    const mail = [];
    // Tests use a synthetic inbox, never a real email service or production database.
    const origin = "https://test.example";
    const server = createApp({
      db,
      origin,
      secure: true,
      sendMail: async (m) => mail.push(m),
    }).listen(0, "127.0.0.1");
    await new Promise((r) => server.once("listening", r));
    const base = "http://127.0.0.1:" + server.address().port;
    t.after(async () => {
      server.close();
      await db.dropDatabase();
      await mongo.close();
    });
    const pass = "a-secure-test-password";
    class Device {
      cookie = "";
      user = null;
      async req(path, method = "GET", body, expected = 200, extra = {}) {
        const headers = {
          origin,
          "content-type": "application/json",
          "x-workspace-request": "1",
          "x-workspace-activity": "1",
          ...(this.cookie ? { cookie: this.cookie } : {}),
          ...(this.user ? { "x-workspace-actor": this.user.id } : {}),
          ...extra,
        };
        const response = await fetch(base + "/api" + path, {
          method,
          headers,
          ...(method === "GET" ? {} : { body: JSON.stringify(body || {}) }),
        });
        const data = await response.json();
        assert.equal(response.status, expected, JSON.stringify(data));
        if (response.headers.get("set-cookie"))
          this.cookie = response.headers.get("set-cookie").split(";")[0];
        if (data.user) this.user = data.user;
        return { data, headers: response.headers };
      }
    }
    const findToken = (to, subject) =>
      /token=([\w-]+)/.exec(
        mail.filter((m) => m.to === to && m.subject.includes(subject)).at(-1)
          .text,
      )[1];
    const signup = async (dev, email) => {
      await dev.req(
        "/auth/register",
        "POST",
        { name: "Test User", company: "Company " + email, email },
        202,
      );
      await dev.req("/auth/login", "POST", { email, password: pass }, 401);
      const verification = findToken(email, "Verify");
      await dev.req("/auth/verify", "POST", {
        token: verification,
        password: pass,
      });
      await dev.req(
        "/auth/verify",
        "POST",
        { token: verification, password: pass },
        400,
      );
      return (
        await dev.req("/auth/login", "POST", {
          email,
          password: pass,
          remember: true,
        })
      ).data;
    };
    const phone = new Device(),
      laptop = new Device(),
      stranger = new Device();
    await phone.req("/auth/session", "GET", undefined, 401);
    const alpha = await signup(phone, "alpha@example.com");
    const account = await db
      .collection("users")
      .findOne({ email: "alpha@example.com" });
    assert.equal(account.verified, true);
    assert.notEqual(account.credential.hash, pass);
    assert.equal(account.credential.hash.length, 64);
    const login = await laptop.req("/auth/login", "POST", {
      email: "ALPHA@example.com",
      password: pass,
      remember: true,
    });
    const cookie = login.headers.get("set-cookie");
    assert.match(cookie, /^__Host-site_session=/);
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /Secure/i);
    assert.match(cookie, /SameSite=Lax/i);
    assert.equal(login.data.user.id, alpha.user.id);
    const storedSessions = await db
      .collection("sessions")
      .find({ userId: alpha.user.id })
      .toArray();
    assert.equal(storedSessions.length, 2);
    assert.ok(
      storedSessions.every(
        (s) => s._id.length === 64 && !phone.cookie.includes(s._id),
      ),
    );
    const actionPath = "/workspaces/" + alpha.workspace.id + "/action";
    const action = {
      type: "projects/addProject",
      payload: {
        name: "Foundation site",
        address: "Test",
        startDate: "2026-12-27",
        value: 1000,
      },
    };
    const request = {
      version: alpha.workspace.version,
      personalVersion: 0,
      action,
    };
    await phone.req(actionPath, "POST", request, 403, {
      origin: "https://attacker.example",
    });
    await phone.req(actionPath, "POST", request, 409, {
      "x-workspace-actor": randomUUID(),
    });
    const saved = (await phone.req(actionPath, "POST", request)).data;
    assert.equal(saved.data.projects.projects[0].name, "Foundation site");
    await laptop.req(actionPath, "POST", request, 409);
    const synced = (await laptop.req("/auth/session")).data;
    assert.equal(
      synced.data.projects.projects[0].id,
      saved.data.projects.projects[0].id,
    );
    const beta = await signup(stranger, "beta@example.com");
    assert.equal(beta.data.projects.projects.length, 0);
    await stranger.req(
      actionPath,
      "POST",
      { ...request, version: saved.workspace.version },
      403,
    );
    await stranger.req(
      "/workspaces/" + alpha.workspace.id + "/team",
      "GET",
      undefined,
      403,
    );
    await phone.req("/workspaces/" + alpha.workspace.id + "/invite", "POST", {
      email: "beta@example.com",
      role: "Viewer",
    });
    const invitation = findToken("beta@example.com", "Join");
    await phone.req("/workspaces/join", "POST", { token: invitation }, 400);
    const joined = (
      await stranger.req("/workspaces/join", "POST", { token: invitation })
    ).data;
    assert.equal(joined.workspace.role, "Viewer");
    assert.equal(joined.data.projects.projects.length, 1);
    await stranger.req(
      actionPath,
      "POST",
      { ...request, version: joined.workspace.version },
      403,
    );
    await stranger.req(
      "/workspaces/" + alpha.workspace.id + "/invite",
      "POST",
      { email: "fake@example.com", role: "Admin" },
      403,
    );
    await phone.req(
      "/workspaces/" + alpha.workspace.id + "/members/" + beta.user.id,
      "PATCH",
      { role: "Finance" },
    );
    const updated = (
      await stranger.req("/auth/session?workspace=" + alpha.workspace.id)
    ).data;
    assert.equal(updated.workspace.role, "Finance");
    const transaction = {
      type: "transactions/addTransaction",
      payload: {
        projectId: saved.data.projects.projects[0].id,
        type: "Payment In",
        date: "2026-12-27",
        amount: 20,
      },
    };
    const recorded = (
      await stranger.req(actionPath, "POST", {
        version: updated.workspace.version,
        personalVersion: 0,
        action: transaction,
      })
    ).data;
    assert.equal(
      recorded.data.transactions.byProject[transaction.payload.projectId][0]
        .amount,
      20,
    );
    await stranger.req(
      actionPath,
      "POST",
      {
        version: recorded.workspace.version,
        personalVersion: 0,
        action: {
          type: "projects/deleteProject",
          payload: transaction.payload.projectId,
        },
      },
      403,
    );
    await phone.req(
      "/workspaces/" + alpha.workspace.id + "/members/" + beta.user.id,
      "DELETE",
    );
    await stranger.req(
      actionPath,
      "POST",
      {
        version: recorded.workspace.version,
        personalVersion: 0,
        action: transaction,
      },
      403,
    );
    const devices = (await phone.req("/auth/devices")).data;
    assert.equal(devices.length, 2);
    const other = devices.find((d) => !d.current);
    await phone.req("/auth/devices/" + other.id, "DELETE");
    await laptop.req("/auth/session", "GET", undefined, 401);
    await laptop.req("/auth/login", "POST", {
      email: "alpha@example.com",
      password: pass,
    });
    await phone.req(
      "/auth/forgot",
      "POST",
      { email: "alpha@example.com" },
      202,
    );
    const reset = findToken("alpha@example.com", "Reset");
    await phone.req("/auth/reset", "POST", {
      token: reset,
      password: "new-secure-password",
    });
    await phone.req(
      "/auth/reset",
      "POST",
      { token: reset, password: "another-password" },
      400,
    );
    await laptop.req("/auth/session", "GET", undefined, 401);
    await phone.req(
      "/auth/login",
      "POST",
      { email: "alpha@example.com", password: pass },
      401,
    );
    await phone.req("/auth/login", "POST", {
      email: "alpha@example.com",
      password: "new-secure-password",
    });
    await laptop.req("/auth/login", "POST", {
      email: "alpha@example.com",
      password: "new-secure-password",
    });
    await phone.req("/auth/logout-all", "POST");
    await laptop.req("/auth/session", "GET", undefined, 401);
    // Simulate an idle session; background polling does not prolong it.
    await phone.req("/auth/login", "POST", {
      email: "alpha@example.com",
      password: "new-secure-password",
    });
    await db
      .collection("sessions")
      .updateMany(
        { userId: alpha.user.id },
        { $set: { lastSeen: new Date(Date.now() - 31 * 60000) } },
      );
    await phone.req("/auth/session", "GET", undefined, 401);
  },
);
