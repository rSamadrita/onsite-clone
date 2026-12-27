import { combineReducers } from "@reduxjs/toolkit";
import projects from "../redux/slices/projectSlice";
import parties from "../redux/slices/partySlice";
import tasks from "../redux/slices/taskSlice";
import transactions from "../redux/slices/transactionSlice";
import attendance from "../redux/slices/attendanceSlice";
import materials from "../redux/slices/materialSlice";
import workspace from "../redux/slices/workspaceSlice";

import { OPERATIONS, validateEntry } from "../utils/operations.mjs";

const reduce = combineReducers({ projects, parties, tasks, transactions, attendance, materials, workspace });
export const emptyData = () => reduce(undefined, { type: "init" });
const strip = (value) => JSON.parse(JSON.stringify(value));
export const keyOf = (kind, projectId, id) => [kind, projectId || "-", id].join("_");

export function flatten(state, personal = false) {
  const result = {};
  function put(kind, projectId, data) {
    data = strip(data);
    result[keyOf(kind, projectId, data.id)] = { kind, projectId: projectId || "", data };
  }
  if (personal) {
    if (state.workspace.card) put("card", "", { ...state.workspace.card, id: "card" });
    state.workspace.feedback.forEach(x => put("feedback", "", x));
    return result;
  }
  state.projects.projects.forEach(x => put("project", x.id, x));
  state.parties.parties.forEach(x => put("party", x.projectId, x));
  for (const [kind, map] of [
    ["task", state.tasks.byProject], ["transaction", state.transactions.byProject],
    ["material", state.materials.byProject], ["movement", state.materials.movements],
  ]) for (const [pid, rows] of Object.entries(map)) rows.forEach(x => put(kind, pid, x));
  for (const [pid, a] of Object.entries(state.attendance.byProject)) {
    a.staff.forEach(x => put("staff", pid, x));
    for (const [date, rows] of Object.entries(a.records)) for (const [staffId, status] of Object.entries(rows))
      put("attendance", pid, { id: date + "_" + staffId, date, staffId, status });
  }
  for (const [pid, groups] of Object.entries(state.workspace.byProject))
    for (const [kind, rows] of Object.entries(groups)) rows.forEach(x => put(kind, pid, x));
  return result;
}

export function hydrate(records, privateRecords = []) {
  const state = strip(emptyData());
  const sorted = [...records, ...privateRecords].sort((a,b) => String(b.data.createdAt || b.data.date || "").localeCompare(String(a.data.createdAt || a.data.date || "")) || a.data.id.localeCompare(b.data.id));
  const liveProjects = new Set(records.filter(r=>r.kind==="project").map(r=>r.projectId));
  for (const { kind, projectId: pid, data } of sorted) {
    if (pid && !liveProjects.has(pid)) continue;
    const row = strip(data);
    switch (kind) {
      case "project": state.projects.projects.push(row); break;
      case "party": state.parties.parties.push(row); break;
      case "task": (state.tasks.byProject[pid] ||= []).push(row); break;
      case "transaction": (state.transactions.byProject[pid] ||= []).push(row); break;
      case "material": (state.materials.byProject[pid] ||= []).push(row); break;
      case "movement": (state.materials.movements[pid] ||= []).push(row); break;
      case "staff": (state.attendance.byProject[pid] ||= {staff:[],records:{}}).staff.push(row); break;
      case "attendance": {
        const a = (state.attendance.byProject[pid] ||= {staff:[],records:{}});
        (a.records[row.date] ||= {})[row.staffId] = row.status;
        break;
      }
      case "site": case "mom": case "design": case "documents":
        ((state.workspace.byProject[pid] ||= {})[kind] ||= []).push(row); break;
      case "card": delete row.id; state.workspace.card = row; break;
      case "feedback": state.workspace.feedback.push(row); break;
      default: if (OPERATIONS[kind]) ((state.workspace.byProject[pid] ||= {})[kind] ||= []).push(row); break;
    }
  }
  return state;
}
const allowed = {
  "projects/addProject": ["Admin","Project manager"], "projects/updateProject": ["Admin","Project manager"], "projects/deleteProject": ["Admin"],
  "parties/addParty": ["Admin","Project manager","Finance"], "parties/updateParty": ["Admin","Project manager","Finance"], "parties/deleteParty": ["Admin","Project manager","Finance"],
  "transactions/addTransaction": ["Admin","Finance"], "transactions/updateTransaction": ["Admin","Finance"], "transactions/deleteTransaction": ["Admin","Finance"],
};
for (const type of ["tasks/addTask","tasks/updateTask","tasks/updateTaskStatus","tasks/deleteTask","attendance/addStaff","attendance/updateStaff","attendance/markAttendance","materials/addMaterial","materials/recordMovement","materials/deleteMaterial","workspace/saveRecord","workspace/deleteRecord"]) allowed[type] = ["Admin","Project manager","Site supervisor"];
export const isPersonal = (action) => ["workspace/saveCard","workspace/addFeedback","workspace/deleteFeedback"].includes(action.type);
export function applyAction(data, action, role) {
  const group = action.payload?.group;
  if (OPERATIONS[group] && action.type === "workspace/saveRecord") {
    const {projectId, record} = action.payload;
    const groups = data.workspace.byProject[projectId] || {};
    const old = (groups[group] || []).find(x=>x.id===record.id);
    const error = validateEntry(group, record, groups, old, role);
    if (error) throw Object.assign(new Error(error), {status:400});
  } else if (OPERATIONS[group] && action.type === "workspace/deleteRecord") {
    throw Object.assign(new Error("Cancel drafts instead; operational records retain their history."), {status:403});
  } else if (!isPersonal(action) && !allowed[action.type]?.includes(role)) throw Object.assign(new Error("You do not have permission to perform this action."), {status:403});
  const next = reduce(data, action);
  if (next === data) throw Object.assign(new Error("Nothing changed. Check the record and retry."), {status:400});
  return next;
}
export function changes(before, after) {
  const result = [];
  for (const [id, value] of Object.entries(after)) if (JSON.stringify(before[id]) !== JSON.stringify(value)) result.push({id,value});
  for (const id of Object.keys(before)) if (!Object.hasOwn(after,id)) result.push({id,value:null});
  return result;
}
