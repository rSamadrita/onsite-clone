import { randomBytes, createHash, pbkdf2, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";

const derive = promisify(pbkdf2);
export const token = () => randomBytes(32).toString("base64url");
export const digest = (value) =>
  createHash("sha256").update(value).digest("hex");
export const email = z.string().trim().toLowerCase().email().max(254);
export const password = z.string().min(12).max(128);
export const secret = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const uuid = z.string().uuid();
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const requireThat = (condition, status, message) => {
  if (!condition) throw new HttpError(status, message);
};
export function parse(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success)
    throw new HttpError(
      400,
      "Invalid input: " + result.error.issues[0].message,
    );
  return result.data;
}

export async function hashPassword(value) {
  const salt = randomBytes(16).toString("hex");
  const hash = await derive(value, salt, 600000, 32, "sha256");
  return { salt, hash: hash.toString("hex") };
}
const dummy = {
  salt: "d4ef7013069c7398bf77d377d6c54419",
  hash: "00".repeat(32),
};
export async function checkPassword(value, credential) {
  const { salt, hash } = credential || dummy;
  const attempt = await derive(value, salt, 600000, 32, "sha256");
  return timingSafeEqual(attempt, Buffer.from(hash, "hex")) && !!credential;
}

export function readCookie(req, name) {
  const prefix = name + "=";
  return (req.headers.cookie || "")
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(prefix))
    ?.slice(prefix.length);
}

// Shared database-backed fixed-window limiter, so restarts and multiple instances
// do not reset the attempt count. Never store raw emails/IPs in limiter keys.
export async function limit(db, key, max, minutes = 15) {
  const period = minutes * 60000;
  const bucket = Math.floor(Date.now() / period);
  const _id = digest(key + ":" + bucket);
  let current;
  try {
    current = await db
      .collection("rateLimits")
      .findOneAndUpdate(
        { _id },
        {
          $inc: { attempts: 1 },
          $setOnInsert: { expiresAt: new Date((bucket + 1) * period) },
        },
        { upsert: true, returnDocument: "after" },
      );
  } catch (error) {
    if (error.code !== 11000) throw error;
    current = await db
      .collection("rateLimits")
      .findOneAndUpdate(
        { _id },
        { $inc: { attempts: 1 } },
        { returnDocument: "after" },
      );
  }
  requireThat(
    current && current.attempts <= max,
    429,
    "Too many attempts. Please try again later.",
  );
}
