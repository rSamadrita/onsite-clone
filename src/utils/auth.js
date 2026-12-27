// Local prototype only. Authentication and access controls must be enforced
// by a server before this application can hold real company data.
const ACCOUNTS = "onsite_local_accounts_v2";
const SESSION = "onsite_local_session_v2";
const DEMO = {
  id: "demo",
  name: "Demo User",
  email: "admin@onsite.com",
  company: "Demo construction",
  role: "Admin",
};

export const normalizeEmail = (email) => email.trim().toLowerCase();
const readAccounts = () => {
  try {
    const accounts = JSON.parse(localStorage.getItem(ACCOUNTS) || "[]");
    return Array.isArray(accounts) ? accounts : [];
  } catch {
    return [];
  }
};
const hex = (bytes) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
const fromHex = (text) =>
  Uint8Array.from(text.match(/../g) || [], (byte) => parseInt(byte, 16));
async function derive(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    key,
    256,
  );
  return hex(new Uint8Array(bits));
}
const publicProfile = ({ hash, salt, ...profile }) => profile;

export async function registerLocalAccount({ name, email, password, company }) {
  email = normalizeEmail(email);
  if (
    !name.trim() ||
    !company.trim() ||
    !/^\S+@\S+\.\S+$/.test(email) ||
    password.length < 8
  ) {
    throw new Error(
      "Enter valid account details and a password of at least 8 characters.",
    );
  }
  if (
    email === DEMO.email ||
    readAccounts().some((account) => account.email === email)
  ) {
    throw new Error("This email is already registered.");
  }
  if (typeof crypto === "undefined" || !crypto.subtle)
    throw new Error("Local accounts require HTTPS or localhost.");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt);
  // Read again after the asynchronous hash, to avoid overwriting another account.
  const accounts = readAccounts();
  if (accounts.some((account) => account.email === email))
    throw new Error("This email is already registered.");
  const account = {
    id: crypto.randomUUID(),
    name: name.trim(),
    company: company.trim(),
    email,
    role: "Admin",
    salt: hex(salt),
    hash,
  };
  localStorage.setItem(ACCOUNTS, JSON.stringify([...accounts, account]));
  return publicProfile(account);
}
export async function authenticateLocal(email, password) {
  email = normalizeEmail(email);
  if (email === DEMO.email && password === "admin123") return { ...DEMO };
  const account = readAccounts().find((item) => item.email === email);
  if (
    !account ||
    (await derive(password, fromHex(account.salt))) !== account.hash
  )
    throw new Error("Invalid email or password.");
  return publicProfile(account);
}
export function restoreSession() {
  try {
    const id = sessionStorage.getItem(SESSION) || localStorage.getItem(SESSION);
    if (id === "demo") return { ...DEMO };
    const account = readAccounts().find((item) => item.id === id);
    return account ? publicProfile(account) : null;
  } catch {
    return null;
  }
}
export function rememberSession(profile, remember = false) {
  clearSession();
  (remember ? localStorage : sessionStorage).setItem(SESSION, profile.id);
}
export function clearSession() {
  try {
    localStorage.removeItem(SESSION);
    sessionStorage.removeItem(SESSION);
  } catch {
    /* unavailable storage */
  }
}
