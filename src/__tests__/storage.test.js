import { loadState, saveState } from "../utils/storage";
import {
  authenticateLocal,
  registerLocalAccount,
  rememberSession,
  restoreSession,
  clearSession,
} from "../utils/auth";
import { webcrypto, randomUUID } from "crypto";
import { TextEncoder } from "util";

beforeAll(() => {
  Object.defineProperty(window, "crypto", {
    configurable: true,
    value: {
      subtle: webcrypto.subtle,
      randomUUID,
      getRandomValues: webcrypto.getRandomValues.bind(webcrypto),
    },
  });
  Object.defineProperty(window, "TextEncoder", {
    configurable: true,
    value: TextEncoder,
  });
});
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

test("legacy workspace is preserved for demo; local profiles have isolated storage", () => {
  localStorage.setItem(
    "onsite_app_state",
    JSON.stringify({
      projects: { projects: [{ id: "old", name: "Original" }] },
    }),
  );
  expect(loadState("demo").projects.projects[0].id).toBe("old");
  expect(loadState("new").projects).toBeUndefined();
  saveState({ projects: { projects: [{ id: "new-one" }] } }, "new");
  expect(loadState("new").projects.projects[0].id).toBe("new-one");
  expect(loadState("demo").projects.projects[0].id).toBe("old");
});

test("demo session persists across reload but is cleared on logout", async () => {
  const profile = await authenticateLocal("ADMIN@ONSITE.COM", "admin123");
  expect(profile.id).toBe("demo");
  rememberSession(profile);
  expect(restoreSession().id).toBe("demo");
  clearSession();
  expect(restoreSession()).toBeNull();
});

test("local signup hashes test passwords, rejects duplicates and verifies login", async () => {
  const profile = await registerLocalAccount({
    name: "Test person",
    company: "Test company",
    email: "TEST@example.com",
    password: "only-test-password",
  });
  expect(profile.password).toBeUndefined();
  const stored = localStorage.getItem("onsite_local_accounts_v2");
  expect(stored).not.toContain("only-test-password");
  expect(JSON.parse(stored)[0].hash).toHaveLength(64);
  await expect(
    authenticateLocal("test@example.com", "incorrect"),
  ).rejects.toThrow("Invalid");
  expect(
    (await authenticateLocal("test@example.com", "only-test-password")).id,
  ).toBe(profile.id);
  await expect(
    registerLocalAccount({
      name: "Duplicate",
      company: "Test",
      email: "test@example.com",
      password: "duplicate-test",
    }),
  ).rejects.toThrow("registered");
});
