import { createSelector } from "@reduxjs/toolkit";
import { OPERATIONS } from "../../utils/operations.mjs";

const normalize = value => String(value ?? "").toLowerCase().trim();
const fields = (record, keys) => keys.map(key => record[key]).filter(value => value != null && value !== "");
const route = (id, tab, group) => "/project/" + encodeURIComponent(id) + (tab ? "?tab=" + encodeURIComponent(tab) + (group ? "&group=" + encodeURIComponent(group) : "") : "");

export function buildSearchIndex(projects, parties, tasks, materials, attendance, transactions, workspace) {
  const entries = [];
  for (const project of projects || []) {
    const id = String(project.id);
    const add = (type, tab, record, title, keys, group) => {
      if (!title) return;
      entries.push({
        key: [id, type, record.id, group].join(":"),
        title: String(title), type, project: project.name,
        href: route(id, tab, group),
        haystack: normalize([title, type, project.name, ...fields(record, keys)].join(" ")),
      });
    };
    add("Project", "", project, project.name, ["address", "status"]);
    for (const record of parties || [])
      if (String(record.projectId || id) === id)
        add("Party", "Party", record, record.name, ["type", "phone", "email", "address"]);
    for (const record of tasks?.[id] || [])
      add("Task", "Task", record, record.title, ["member", "notes", "status", "dueDate"]);
    for (const record of materials?.[id] || [])
      add("Material", "Inventory", record, record.name, ["unit"]);
    for (const record of attendance?.[id]?.staff || [])
      add("Staff", "Attendance", record, record.name, ["role", "category"]);
    for (const record of transactions?.[id] || []) {
      const party = (parties || []).find(p => String(p.id) === String(record.partyId));
      add("Transaction", "Transaction", {...record, partyName: party?.name}, record.note || [record.type, record.amount].filter(Boolean).join(" · "), ["type", "date", "amount", "partyName", "note"]);
    }
    const groups = { site:["Site log","Site"], mom:["Meeting","MOM"], design:["Design","Design"], documents:["Document","Documents"] };
    for (const [group, [type, tab]] of Object.entries(groups))
      for (const record of workspace?.[id]?.[group] || [])
        add(type, tab, record, record.title, ["reference", "notes", "category", "attendees", "status"]);
    for (const [group, config] of Object.entries(OPERATIONS))
      for (const record of workspace?.[id]?.[group] || [])
        add(config.name, "Operations", record, record.title, config.fields.filter(f => f.type !== "url" && f.type !== "link").map(f => f.name), group);
  }
  return entries;
}

export const selectSearchIndex = createSelector(
  [s => s.projects.projects, s => s.parties.parties, s => s.tasks.byProject,
   s => s.materials.byProject, s => s.attendance.byProject, s => s.transactions.byProject,
   s => s.workspace.byProject],
  buildSearchIndex
);

export function searchWorkspace(index, query, limit = 12) {
  const term = normalize(query);
  if (!term) return [];
  const words = term.split(/\s+/);
  return index.filter(item => words.every(word => item.haystack.includes(word)))
    .map(item => ({item, score: normalize(item.title) === term ? 0 : normalize(item.title).startsWith(term) ? 1 : normalize(item.title).includes(term) ? 2 : 3}))
    .sort((a,b) => a.score-b.score || a.item.title.localeCompare(b.item.title))
    .slice(0,limit).map(({item}) => item);
}
