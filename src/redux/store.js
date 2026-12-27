import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { loadState, saveState } from "../utils/storage";
import { restoreSession, clearSession } from "../utils/auth";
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
function hydrate(profile) {
  const defaults = reducer(undefined, { type: "workspace/init" });
  const saved = loadState(profile?.id);
  // Merge slice defaults so older versions get new fields automatically.
  const hydrated = { ...defaults };
  for (const key of Object.keys(saved || {}))
    hydrated[key] = { ...defaults[key], ...saved[key] };
  if (profile)
    hydrated.auth = authReducer(defaults.auth, loginSuccess(profile));
  return hydrated;
}
function rootReducer(state, action) {
  if (loginSuccess.match(action)) return hydrate(action.payload);
  if (logout.match(action)) return hydrate(null);
  return reducer(state, action);
}

export const store = configureStore({
  reducer: rootReducer,
  preloadedState: hydrate(restoreSession()),
});
let previousId = store.getState().auth.user?.id;
let previousState = store.getState();
store.subscribe(() => {
  const state = store.getState();
  const id = state.auth.user?.id;
  if (previousId && !id) clearSession();
  // Persist synchronously so refreshing immediately after a change does not lose it.
  if (id && state !== previousState) {
    try {
      saveState(state, id);
    } catch {
      // This event provides visible feedback in Layout instead of silently losing changes.
      window.dispatchEvent(new Event("workspace-storage-error"));
    }
  }
  previousId = id;
  previousState = state;
});
