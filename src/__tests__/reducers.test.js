import { configureStore } from "@reduxjs/toolkit";
import materialReducer, {
  addMaterial,
  recordMovement,
} from "../redux/slices/materialSlice";
import projectReducer, {
  addProject,
  deleteProject,
} from "../redux/slices/projectSlice";
import taskReducer, {
  addTask,
  updateTaskStatus,
} from "../redux/slices/taskSlice";
import attendanceReducer, {
  addStaff,
  markAttendance,
} from "../redux/slices/attendanceSlice";
import transactionReducer, {
  addTransaction,
} from "../redux/slices/transactionSlice";
import partyReducer, { addParty } from "../redux/slices/partySlice";
import workspaceReducer, { saveRecord } from "../redux/slices/workspaceSlice";
import { randomUUID } from "crypto";

beforeAll(() =>
  Object.defineProperty(window, "crypto", {
    configurable: true,
    value: { randomUUID },
  }),
);

function testStore() {
  return configureStore({
    reducer: {
      projects: projectReducer,
      materials: materialReducer,
      tasks: taskReducer,
      attendance: attendanceReducer,
      transactions: transactionReducer,
      parties: partyReducer,
      workspace: workspaceReducer,
    },
  });
}

test("stock requests do not change inventory, and transfers affect both projects", () => {
  const store = testStore();
  store.dispatch(
    addMaterial({ projectId: "a", name: "Cement", unit: "bags", inStock: 10 }),
  );
  const id = store.getState().materials.byProject.a[0].id;
  const move = (type, quantity, destinationId) =>
    store.dispatch(
      recordMovement({
        projectId: "a",
        materialId: id,
        type,
        quantity,
        date: "2026-07-17",
        destinationId,
      }),
    );
  move("Request", 9);
  move("Received", 5);
  move("Used", 3);
  move("Transfer", 4, "b");
  move("Used", 99);
  expect(store.getState().materials.byProject.a[0].inStock).toBe(8);
  expect(store.getState().materials.byProject.b[0].inStock).toBe(4);
  expect(store.getState().materials.movements.a).toHaveLength(4);
  expect(store.getState().materials.movements.b[0].type).toBe(
    "Transfer received",
  );
});

test("deleting a project clears project-scoped records without deleting other projects", () => {
  const store = testStore();
  store.dispatch(
    addProject({
      name: "Site A",
      address: "Test address",
      startDate: "2026-07-17",
      value: 1000,
    }),
  );
  const id = store.getState().projects.projects[0].id;
  store.dispatch(addTask({ projectId: id, title: "Foundation" }));
  store.dispatch(addTask({ projectId: "other", title: "Other work" }));
  store.dispatch(
    addStaff({ projectId: id, name: "Test staff", role: "Supervisor" }),
  );
  const staffId = store.getState().attendance.byProject[id].staff[0].id;
  store.dispatch(
    markAttendance({
      projectId: id,
      date: "2026-07-17",
      staffId,
      status: "present",
    }),
  );
  store.dispatch(
    addTransaction({ projectId: id, type: "Other Expense", amount: 100 }),
  );
  store.dispatch(
    addTransaction({ projectId: id, type: "Other Expense", amount: -5 }),
  );
  expect(store.getState().transactions.byProject[id]).toHaveLength(1);
  store.dispatch(addParty({ projectId: id, name: "Test vendor" }));
  store.dispatch(addParty({ projectId: "other", name: "Other vendor" }));
  store.dispatch(
    addMaterial({ projectId: id, name: "Iron", unit: "kg", inStock: 5 }),
  );
  store.dispatch(
    saveRecord({ projectId: id, group: "site", record: { title: "Test log" } }),
  );
  store.dispatch(deleteProject(id));
  const state = store.getState();
  expect(state.projects.projects).toHaveLength(0);
  for (const slice of [
    "tasks",
    "attendance",
    "transactions",
    "materials",
    "workspace",
  ])
    expect(state[slice].byProject[id]).toBeUndefined();
  expect(state.tasks.byProject.other).toHaveLength(1);
  expect(state.parties.parties.map((party) => party.name)).toEqual([
    "Other vendor",
  ]);
});

test("task completion and attendance can be updated without affecting another project", () => {
  const store = testStore();
  store.dispatch(addTask({ projectId: "a", title: "Roof" }));
  const taskId = store.getState().tasks.byProject.a[0].id;
  store.dispatch(
    updateTaskStatus({ projectId: "a", taskId, status: "completed" }),
  );
  expect(store.getState().tasks.byProject.a[0].status).toBe("completed");
  store.dispatch(addStaff({ projectId: "a", name: "Worker" }));
  const staffId = store.getState().attendance.byProject.a.staff[0].id;
  store.dispatch(
    markAttendance({
      projectId: "a",
      staffId,
      date: "2026-07-17",
      status: "present",
    }),
  );
  store.dispatch(
    markAttendance({
      projectId: "a",
      staffId,
      date: "2026-07-17",
      status: null,
    }),
  );
  expect(
    store.getState().attendance.byProject.a.records["2026-07-17"][staffId],
  ).toBeUndefined();
});
