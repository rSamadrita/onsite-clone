// Reuse the existing domain reducers on the server; only validated operations reach them.
import { combineReducers } from "@reduxjs/toolkit";
import projects from "../src/redux/slices/projectSlice.js";
import parties from "../src/redux/slices/partySlice.js";
import tasks from "../src/redux/slices/taskSlice.js";
import transactions from "../src/redux/slices/transactionSlice.js";
import attendance from "../src/redux/slices/attendanceSlice.js";
import materials from "../src/redux/slices/materialSlice.js";
import workspace from "../src/redux/slices/workspaceSlice.js";
export const reduce = combineReducers({
  projects,
  parties,
  tasks,
  transactions,
  attendance,
  materials,
  workspace,
});
export const emptyData = () => reduce(undefined, { type: "init" });
