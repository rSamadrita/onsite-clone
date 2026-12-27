import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { api, setApiActor } from "../utils/api";
import authReducer, { loginSuccess, logout } from "./slices/authSlice";
import dashboardReducer from "./slices/dashboardSlice";
import partyReducer from "./slices/partySlice";
import transactionReducer from "./slices/transactionSlice";
import attendanceReducer from "./slices/attendanceSlice";
import taskReducer from "./slices/taskSlice";
import materialReducer from "./slices/materialSlice";
import uiReducer from "./slices/uiSlice";
import projectReducer from "./slices/projectSlice";
import workspaceReducer from "./slices/workspaceSlice";

const reducer = combineReducers({
  auth: authReducer,
  ui: uiReducer,
  dashboard: dashboardReducer,
  parties: partyReducer,
  projects: projectReducer,
  transactions: transactionReducer,
  attendance: attendanceReducer,
  tasks: taskReducer,
  materials: materialReducer,
  workspace: workspaceReducer,
});
const serverSlices = [
  "projects",
  "parties",
  "transactions",
  "attendance",
  "tasks",
  "materials",
  "workspace",
];
const defaults = () => reducer(undefined, { type: "workspace/init" });
function rootReducer(state, action) {
  if (loginSuccess.match(action)) {
    const next = defaults();
    const result = action.payload;
    for (const key of serverSlices)
      next[key] = { ...next[key], ...result.data[key] };
    return {
      ...next,
      auth: authReducer(
        next.auth,
        loginSuccess({ ...result.user, role: result.workspace.role }),
      ),
      connection: {
        status: "ready",
        workspace: result.workspace,
        workspaces: result.workspaces,
        personalVersion: result.personalVersion,
        busy: false,
        error: "",
      },
    };
  }
  if (logout.match(action))
    return {
      ...defaults(),
      connection: { status: "anonymous", busy: false, error: "" },
    };
  if (action.type === "connection/status")
    return {
      ...(state || defaults()),
      connection: { ...state?.connection, ...action.payload },
    };
  if (action.type === "connection/snapshot") {
    if (state.connection.workspace?.id !== action.payload.workspace.id)
      return state;
    const updated = {
      ...state,
      connection: {
        ...state.connection,
        workspace: action.payload.workspace,
        personalVersion: action.payload.personalVersion,
      },
      auth: {
        ...state.auth,
        user: { ...state.auth.user, role: action.payload.workspace.role },
      },
    };
    for (const key of serverSlices)
      updated[key] = { ...state[key], ...action.payload.data[key] };
    return updated;
  }
  const { connection, ...domain } = state || {};
  return {
    ...reducer(state ? domain : undefined, action),
    connection: connection || { status: "checking", busy: false, error: "" },
  };
}
const localActions = new Set([
  "projects/selectProject",
  "projects/clearCurrentProject",
]);
let generation = 0;
let writeQueue = Promise.resolve();
let refreshInFlight = null;
const status = (payload) => ({ type: "connection/status", payload });
const snapshot = (payload) => ({ type: "connection/snapshot", payload });
const showError = (dispatch, error) =>
  dispatch(status({ error: error.message || "Request failed." }));

// Domain mutations are sent to the server before applying the authoritative result.
// Existing screen actions keep their interface; forms await a boolean on failure.
const remote =
  ({ getState, dispatch }) =>
  (next) =>
  (action) => {
    if (loginSuccess.match(action) || logout.match(action)) {
      generation += 1;
      setApiActor(loginSuccess.match(action) ? action.payload.user.id : null);
      try {
        if (loginSuccess.match(action))
          sessionStorage.setItem(
            "workspace-selected-id",
            action.payload.workspace.id,
          );
        else sessionStorage.removeItem("workspace-selected-id");
      } catch {}
    }
    if (
      !serverSlices.includes(action.type?.split("/")[0]) ||
      localActions.has(action.type)
    )
      return next(action);
    const auth = getState().auth;
    const workspace = getState().connection.workspace;
    if (!auth.isAuthenticated || !workspace) return Promise.resolve(false);
    const stamp = generation;
    const execute = async () => {
      if (stamp !== generation) return false;
      dispatch(status({ busy: true, error: "" }));
      try {
        const current = getState().connection.workspace;
        const result = await api("/workspaces/" + current.id + "/action", {
          method: "POST",
          body: {
            version: current.version,
            personalVersion: getState().connection.personalVersion,
            action,
          },
        });
        if (stamp !== generation) return false;
        dispatch(snapshot(result));
        return true;
      } catch (error) {
        if (stamp !== generation) return false;
        if (error.status === 401) dispatch(logout());
        else {
          if (error.status === 409 || error.status === 403)
            await refreshSession({ force: true, activity: false });
          if (stamp === generation) showError(dispatch, error);
        }
        return false;
      } finally {
        if (stamp === generation) dispatch(status({ busy: false }));
      }
    };
    const result = writeQueue.then(execute, execute);
    writeQueue = result;
    return result;
  };
export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefault) => getDefault().concat(remote),
});

export async function refreshSession({ force = false, activity = false } = {}) {
  if (refreshInFlight && !force) return refreshInFlight;
  const current = store.getState();
  if (current.connection.busy && !force) return;
  const stamp = generation;
  let chosen = current.connection.workspace?.id;
  if (!chosen)
    try {
      chosen = sessionStorage.getItem("workspace-selected-id");
    } catch {}
  const promise = (async () => {
    try {
      const data = await api(
        "/auth/session" +
          (chosen ? "?workspace=" + encodeURIComponent(chosen) : ""),
        { activity },
      );
      if (stamp !== generation || (store.getState().connection.busy && !force))
        return;
      if (
        current.auth.isAuthenticated &&
        data.workspace.id === chosen &&
        data.user.id === current.auth.user.id
      ) {
        const latest = store.getState().connection.workspace;
        if (
          latest &&
          data.workspace.version >= latest.version &&
          data.personalVersion >= store.getState().connection.personalVersion
        )
          store.dispatch(snapshot(data));
        store.dispatch(
          status({ workspaces: data.workspaces, status: "ready" }),
        );
      } else store.dispatch(loginSuccess(data));
    } catch (error) {
      if (stamp !== generation) return;
      if (error.status === 401 || error.status === 403) store.dispatch(logout());
      else if (!current.auth.isAuthenticated)
        store.dispatch(status({ status: "unavailable", error: error.message }));
      else {
        // If the server cannot be reached, do not claim the session is invalid.
        showError(store.dispatch, error);
      }
    }
  })();
  refreshInFlight = promise;
  try {
    await promise;
  } finally {
    if (refreshInFlight === promise) refreshInFlight = null;
  }
}
export async function switchWorkspace(id) {
  if (store.getState().connection.busy) return false;
  const stamp = generation;
  store.dispatch(status({ busy: true, error: "" }));
  try {
    const data = await api("/auth/session?workspace=" + encodeURIComponent(id));
    if (stamp !== generation) return false;
    store.dispatch(loginSuccess(data));
    return true;
  } catch (error) {
    if (stamp === generation) {
      if (error.status === 401 || error.status === 403) store.dispatch(logout());
      else showError(store.dispatch, error);
    }
    return false;
  } finally {
    if (stamp === generation) store.dispatch(status({ busy: false }));
  }
}
export async function signOut(all = false) {
  if (store.getState().connection.busy) return false;
  try {
    await api("/auth/" + (all ? "logout-all" : "logout"), { method: "POST" });
    store.dispatch(logout());
    // Other tabs restore from the server, never from this message.
    try {
      localStorage.setItem("workspace-session-changed", String(Date.now()));
    } catch {}
    return true;
  } catch (error) {
    if (error.status === 401) {
      store.dispatch(logout());
      return true;
    }
    showError(store.dispatch, error);
    return false;
  }
}
export function sessionChanged() {
  try {
    localStorage.setItem("workspace-session-changed", String(Date.now()));
  } catch {}
}
