import { z } from "zod";
import { requireThat, uuid, parse } from "./security.js";
import { TRANSACTION_TYPES, safeHttpUrl } from "../src/utils/domain.mjs";

export const ROLES = [
  "Admin",
  "Project manager",
  "Site supervisor",
  "Finance",
  "Viewer",
];
const managers = ["Admin", "Project manager"];
const site = [...managers, "Site supervisor"];
const finance = ["Admin", "Finance"];
const contacts = [...managers, "Finance"];
const text = z.string().trim().max(4000);
const required = text.min(1);
const note = text.optional();
const numeric = z.number().finite().min(0).max(1e12);
const positive = numeric.positive();
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const d = new Date(v);
    return !isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === v;
  }, "Invalid date");
const optDate = z.union([date, z.literal("")]).optional();
const optId = z.union([uuid, z.literal(""), z.null()]).optional();
const url = text
  .refine((value) => !value || !!safeHttpUrl(value), "Use an HTTP(S) link")
  .optional();
const status = z.enum(["not_started", "ongoing", "completed"]);
const obj = (fields) => z.object(fields); // strips unknown fields, including role/user/tenant fields
const project = {
  name: required,
  address: required,
  startDate: date,
  endDate: optDate,
  value: numeric,
  status: z.enum(["active", "on_hold", "completed"]).optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
};
const task = {
  projectId: uuid,
  title: required,
  member: note,
  dueDate: optDate,
  status,
  notes: note,
};
const party = {
  projectId: uuid,
  type: z.enum([
    "Client",
    "Staff",
    "Worker",
    "Investor",
    "Material Supplier",
    "Labour Contractor",
    "Equipment Supplier",
  ]),
  name: required,
  phone: required,
  email: text,
  address: text,
};
const txn = {
  projectId: uuid,
  type: z.enum(TRANSACTION_TYPES),
  amount: positive,
  date,
  note,
  partyId: optId,
};
const staff = {
  projectId: uuid,
  name: required,
  role: required,
  category: z.enum(["Site Staff", "Labour Contractor"]),
};
const groups = {
  site: {
    title: required,
    date,
    weather: note,
    workers: z.union([numeric, z.string().regex(/^\d*$/)]).optional(),
    notes: required,
  },
  mom: {
    title: required,
    date,
    attendees: required,
    notes: required,
    action: note,
    owner: note,
    dueDate: optDate,
    status: z.enum(["Open", "In progress", "Closed"]),
  },
  design: {
    title: required,
    reference: required,
    revision: required,
    date,
    status: z.enum(["Draft", "In review", "Approved", "Superseded"]),
    url,
    notes: note,
  },
  documents: {
    title: required,
    category: z.enum(["Contract", "Permit", "Invoice", "Safety", "Other"]),
    date,
    reference: note,
    url,
    notes: note,
  },
};
const group = z.enum(Object.keys(groups));
const ops = new Map();
const add = (name, roles, schema) => ops.set(name, { roles, schema });
add("projects/addProject", managers, obj(project));
add("projects/updateProject", managers, obj({ ...project, id: uuid }));
// Deletion cascades into financial and other records, so only admins may delete.
add("projects/deleteProject", ["Admin"], uuid);
add("parties/addParty", contacts, obj(party));
add("parties/updateParty", contacts, obj({ ...party, id: uuid }));
add("parties/deleteParty", contacts, uuid);
add("tasks/addTask", site, obj(task));
add("tasks/updateTask", site, obj({ ...task, taskId: uuid }));
add(
  "tasks/updateTaskStatus",
  site,
  obj({ projectId: uuid, taskId: uuid, status }),
);
add("tasks/deleteTask", site, obj({ projectId: uuid, taskId: uuid }));
add("transactions/addTransaction", finance, obj(txn));
add("transactions/updateTransaction", finance, obj({ ...txn, id: uuid }));
add(
  "transactions/deleteTransaction",
  finance,
  obj({ projectId: uuid, id: uuid }),
);
add("attendance/addStaff", site, obj(staff));
add("attendance/updateStaff", site, obj({ ...staff, staffId: uuid }));
add(
  "attendance/markAttendance",
  site,
  obj({
    projectId: uuid,
    date,
    staffId: uuid,
    status: z.enum(["present", "absent", "leave", "week_off"]).nullable(),
  }),
);
add(
  "materials/addMaterial",
  site,
  obj({ projectId: uuid, name: required, unit: required, inStock: numeric }),
);
add(
  "materials/recordMovement",
  site,
  obj({
    projectId: uuid,
    materialId: uuid,
    type: z.enum([
      "Request",
      "Received",
      "Purchased",
      "Used",
      "Subcontractor issue",
      "Transfer",
    ]),
    quantity: positive,
    destinationId: optId,
    date,
    note,
  }),
);
add(
  "materials/deleteMaterial",
  site,
  obj({ projectId: uuid, materialId: uuid }),
);
add(
  "workspace/saveRecord",
  site,
  obj({ projectId: uuid, group, record: z.unknown() }),
);
add("workspace/deleteRecord", site, obj({ projectId: uuid, group, id: uuid }));
add(
  "workspace/saveCard",
  ROLES,
  obj({
    name: required,
    company: note,
    email: note,
    phone: note,
    title: note,
    website: url,
  }),
);
add(
  "workspace/addFeedback",
  ROLES,
  obj({
    category: z.enum(["Feature request", "Bug report", "Usability", "Other"]),
    text: required,
  }),
);
add("workspace/deleteFeedback", ROLES, uuid);
export const personal = new Set([
  "workspace/saveCard",
  "workspace/addFeedback",
  "workspace/deleteFeedback",
]);
export function operation(input, role, state) {
  const { type, payload: raw } = parse(
    obj({ type: z.string(), payload: z.unknown() }),
    input,
  );
  const op = ops.get(type);
  requireThat(
    op && op.roles.includes(role),
    403,
    "You do not have permission to perform this action.",
  );
  let payload = parse(op.schema, raw);
  const exists = (id) => state.projects.projects.some((p) => p.id === id);
  const has = (condition, msg = "Record not found in this workspace.") =>
    requireThat(condition, 404, msg);
  if (payload?.projectId) has(exists(payload.projectId));
  if (type === "projects/updateProject") has(exists(payload.id));
  if (type === "projects/deleteProject") has(exists(payload));
  if (type.startsWith("projects/") && payload?.endDate)
    requireThat(
      payload.endDate >= payload.startDate,
      400,
      "End date must follow start date.",
    );
  if (type === "parties/updateParty")
    has(
      state.parties.parties.some(
        (p) => p.id === payload.id && p.projectId === payload.projectId,
      ),
    );
  if (type === "parties/deleteParty")
    has(state.parties.parties.some((p) => p.id === payload));
  if (type.startsWith("transactions/") && payload.partyId)
    has(
      state.parties.parties.some(
        (p) => p.id === payload.partyId && p.projectId === payload.projectId,
      ),
    );
  if (type === "materials/recordMovement" && payload.type === "Transfer")
    requireThat(
      payload.destinationId &&
        payload.destinationId !== payload.projectId &&
        exists(payload.destinationId),
      400,
      "Select another project in this workspace.",
    );
  if (type === "workspace/saveRecord") {
    payload.record = parse(
      obj({ ...groups[payload.group], id: uuid.optional() }),
      payload.record,
    );
    if (payload.record.id)
      has(
        state.workspace.byProject[payload.projectId]?.[payload.group]?.some(
          (r) => r.id === payload.record.id,
        ),
      );
    if (payload.record.dueDate)
      requireThat(
        payload.record.dueDate >= payload.record.date,
        400,
        "Invalid due date.",
      );
  }
  if (type === "tasks/updateTask") delete payload.id;
  return { type, payload };
}
