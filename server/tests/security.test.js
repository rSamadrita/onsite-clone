import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { hashPassword, checkPassword, token, digest } from "../security.js";
import { operation } from "../operations.js";
import { emptyData, reduce } from "../dist/reducers.mjs";
test("salted password verifier and opaque session secrets", async () => {
  const a = await hashPassword("long-test-password"),
    b = await hashPassword("long-test-password");
  assert.notEqual(a.salt, b.salt);
  assert.notEqual(a.hash, b.hash);
  assert.equal(await checkPassword("long-test-password", a), true);
  assert.equal(await checkPassword("wrong-password", a), false);
  assert.equal(await checkPassword("wrong-password", null), false);
  const t = token();
  assert.equal(t.length, 43);
  assert.notEqual(digest(t), t);
});
test("server allowlist validates payloads and rejects viewer, finance and cross-project mutations", () => {
  const input = {
    type: "projects/addProject",
    payload: {
      name: "Project",
      address: "Test",
      startDate: "2026-12-27",
      value: 10,
      role: "Admin",
      ownerId: "fake",
    },
  };
  assert.throws(
    () => operation(input, "Viewer", emptyData()),
    (e) => e.status === 403,
  );
  const sanitized = operation(input, "Admin", emptyData());
  assert.equal(sanitized.payload.role, undefined);
  assert.equal(sanitized.payload.ownerId, undefined);
  const state = reduce(emptyData(), sanitized),
    projectId = state.projects.projects[0].id;
  assert.throws(
    () =>
      operation(
        { type: "projects/deleteProject", payload: projectId },
        "Project manager",
        state,
      ),
    (e) => e.status === 403,
  );
  assert.throws(
    () =>
      operation(
        { type: "workspace/saveMember", payload: { role: "Admin" } },
        "Admin",
        state,
      ),
    (e) => e.status === 403,
  );
  const txn = {
    type: "transactions/addTransaction",
    payload: { projectId, type: "Payment In", date: "2026-12-27", amount: 20 },
  };
  assert.throws(
    () => operation(txn, "Site supervisor", state),
    (e) => e.status === 403,
  );
  assert.throws(
    () =>
      operation(
        { ...txn, payload: { ...txn.payload, amount: -1 } },
        "Finance",
        state,
      ),
    (e) => e.status === 400,
  );
  assert.throws(
    () =>
      operation(
        { ...txn, payload: { ...txn.payload, projectId: randomUUID() } },
        "Finance",
        state,
      ),
    (e) => e.status === 404,
  );
  assert.equal(
    reduce(state, operation(txn, "Finance", state)).transactions.byProject[
      projectId
    ][0].amount,
    20,
  );
});
