export const useFirebase = process.env.NODE_ENV !== "test" && process.env.REACT_APP_BACKEND !== "express";
// All authenticated requests use same-origin, HttpOnly session cookies.
// No access or refresh token is ever available to client-side JavaScript.
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}
let actor = null;
export const setApiActor = (value) => {
  actor = value;
};
export async function api(
  path,
  { method = "GET", body, activity = true, signal } = {},
) {
  if (useFirebase) {
    const { firebaseApi } = await import("../firebase/api");
    return firebaseApi(path, { method, body, activity, signal, actor });
  }
  let response;
  try {
    response = await fetch("/api" + path, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      signal,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(actor ? { "X-Workspace-Actor": actor } : {}),
        "X-Workspace-Request": "1",
        ...(activity ? { "X-Workspace-Activity": "1" } : {}),
      },
      ...(method !== "GET" ? { body: JSON.stringify(body ?? {}) } : {}),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(
      "Cannot connect to the server. Check your internet connection and try again.",
      0,
    );
  }
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json"))
    throw new ApiError(
      "The authentication server is not available at this address.",
      503,
    );
  const data = await response.json();
  if (!response.ok)
    throw new ApiError(data.message || "Request failed.", response.status);
  return data;
}
