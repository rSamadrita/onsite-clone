import {
  render,
  screen,
  fireEvent,
  within,
  waitFor,
  act,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { combineReducers } from "@reduxjs/toolkit";
import { store, refreshSession } from "../redux/store";
import { loginSuccess, logout } from "../redux/slices/authSlice";
import projects from "../redux/slices/projectSlice";
import tasks from "../redux/slices/taskSlice";
import parties from "../redux/slices/partySlice";
import transactions from "../redux/slices/transactionSlice";
import materials from "../redux/slices/materialSlice";
import attendance from "../redux/slices/attendanceSlice";
import workspace from "../redux/slices/workspaceSlice";
import AppRoutes from "../routes/AppRoutes";
import { randomUUID } from "crypto";
const reduce = combineReducers({
  projects,
  tasks,
  parties,
  transactions,
  materials,
  attendance,
  workspace,
});
const blank = () => reduce(undefined, { type: "init" });
let session;
function account(id = "alpha", role = "Admin") {
  return {
    user: {
      id,
      name: "Test User",
      email: id + "@example.com",
      company: "Test Company",
    },
    workspace: { id, name: "Test Company", version: 0, ownerId: id, role },
    workspaces: [{ id, name: "Test Company", role }],
    data: blank(),
    personalVersion: 0,
  };
}
const response = (data, status = 200) => ({
  ok: status < 400,
  status,
  headers: { get: () => "application/json" },
  json: async () => data,
});
beforeEach(() => {
  store.dispatch(logout());
  localStorage.clear();
  sessionStorage.clear();
  session = null;
  Object.defineProperty(crypto, "randomUUID", {
    configurable: true,
    value: randomUUID,
  });
  global.fetch = jest.fn(async (path, options) => {
    if (path === "/api/auth/login") {
      session = account();
      return response(session);
    }
    if (path.startsWith("/api/auth/session"))
      return session
        ? response(session)
        : response({ message: "Please sign in" }, 401);
    if (path.endsWith("/action")) {
      const { action } = JSON.parse(options.body);
      // Match Firestore's exact party record shape; the old mock permitted
      // extra fields that production rejected (notably createdAt).
      if (["parties/addParty", "parties/updateParty"].includes(action.type)) {
        const fields = ["projectId", "type", "name", "phone", "email", "address"];
        if (action.type === "parties/updateParty") fields.push("id");
        if (Object.keys(action.payload).sort().join(",") !== fields.sort().join(","))
          return response({message: "Invalid party fields"}, 400);
      }
      session = {
        ...session,
        workspace: {
          ...session.workspace,
          version: session.workspace.version + 1,
        },
        data: reduce(session.data, action),
      };
      return response({
        workspace: session.workspace,
        data: session.data,
        personalVersion: 0,
      });
    }
    if (path === "/api/auth/logout") {
      session = null;
      return response({ ok: true });
    }
    return response({ message: "Not found" }, 404);
  });
});
const button = (name) => screen.getByRole("button", { name, exact: true });
const fill = (name, value) =>
  fireEvent.change(screen.getByLabelText(name, { exact: true }), {
    target: { value },
  });
const nav = (name) => fireEvent.click(button(name));
const page = (path) =>
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </Provider>,
  );

test("sign-in and server-confirmed project workflow through reports", async () => {
  page("/login");
  fill("Email address", "test@example.com");
  fill("Password", "a-valid-password");
  nav("Sign in");
  await screen.findByRole("heading", { name: /Good (morning|afternoon|evening), Test/ });
  const carousel = screen.getByRole("region", { name: "Construction workspace highlights" });
  const carouselFrames = () => [...carousel.querySelectorAll("[data-slide]")].map(frame => frame.dataset.slide);
  expect(carouselFrames()).toEqual(["planning","sunset","highrise"]);
  nav("Next highlight");
  expect(carouselFrames()).toEqual(["sunset","highrise","planning"]);
  expect(within(carousel).getByRole("heading",{name:"Keep every site on track."})).toBeInTheDocument();
  nav("Next highlight");
  expect(carouselFrames()).toEqual(["highrise","planning","sunset"]);
  nav("Next highlight");
  expect(carouselFrames()).toEqual(["planning","sunset","highrise"]);
  nav("Show highlight 3");
  expect(carouselFrames()).toEqual(["highrise","planning","sunset"]);
  nav("Previous highlight");
  expect(carouselFrames()).toEqual(["sunset","highrise","planning"]);

  expect(global.fetch).toHaveBeenCalledWith(
    "/api/auth/login",
    expect.objectContaining({ credentials: "same-origin" }),
  );
  nav("+ Create project");
  fill("Project name", "Test site");
  fill("Site address", "Test address");
  fill("Project budget (₹)", "2000");
  nav("Create project");
  await screen.findByRole("heading", { name: "Test site" });
  fireEvent.click(screen.getByRole("link", { name: "Open project" }));
  nav("+ Add site log");
  fill("Work summary *", "Foundation");
  fill("Progress and issues *", "Complete");
  nav("Save site log");
  await screen.findByRole("heading", { name: "Foundation" });
  nav("Task");
  fill("Task title", "Build wall");
  nav("Save task");
  const task = (
    await screen.findByRole("heading", { name: "Build wall" })
  ).closest("article");
  fireEvent.change(within(task).getByLabelText("Status"), {
    target: { value: "completed" },
  });
  await waitFor(() =>
    expect(
      screen.getByRole("progressbar", { name: "Task completion" }),
    ).toHaveValue(100),
  );
  nav("Transaction");
  fireEvent.change(screen.getAllByLabelText("Type", { exact: true })[0], {
    target: { value: "Material Purchase" },
  });
  fill("Amount (₹)", "300");
  nav("Add transaction");
  await screen.findByText("Material Purchase", { selector: "strong" });
  nav("MOM");
  nav("+ Add meeting");
  fill("Meeting title *", "Test meeting");
  fill("Attendees *", "Team");
  fill("Discussion and decisions *", "Review progress");
  nav("Save meeting");
  await screen.findByRole("heading", { name: "Test meeting" });
  nav("Party");
  fill("Name","Test supplier");
  fill("Phone","9876543210");
  nav("Save party");
  const supplier = (await screen.findByRole("heading",{name:"Test supplier"})).closest("article");
  fireEvent.click(within(supplier).getByRole("button", {name:"Edit"}));
  fill("Name","Updated supplier");
  nav("Save party");
  await screen.findByRole("heading",{name:"Updated supplier"});
  expect(store.getState().parties.parties[0]).not.toHaveProperty("createdAt");
  nav("Attendance");
  fill("Name","Test worker");
  fill("Role","Supervisor");
  nav("Save staff");
  const worker = await screen.findByLabelText("Attendance for Test worker");
  fireEvent.change(worker,{target:{value:"present"}});
  await waitFor(()=>expect(screen.getByLabelText("Attendance for Test worker")).toHaveValue("present"));
  nav("Inventory");
  fill("Material name","Test cement");
  fill("Unit","bags");
  fill("Opening quantity","20");
  nav("Add material");
  await screen.findByRole("cell",{name:"Test cement"});
  nav("Design");
  nav("+ Add design");
  fill("Design / drawing title *","Foundation drawing");
  fill("Drawing number *","FD-001");
  fill("Revision *","A");
  nav("Save design");
  await screen.findByRole("heading",{name:"Foundation drawing"});
  nav("Documents");
  nav("+ Add document");
  fill("Document title *","Project permit");
  nav("Save document");
  await screen.findByRole("heading",{name:"Project permit"});
  nav("Settings");
  fill("Site address","Updated address");
  nav("Save changes");
  await screen.findByText("Project updated.");
  expect(screen.getByRole("navigation",{name:"Project modules"})).toBeInTheDocument();
  expect(screen.getByRole("navigation",{name:"Footer navigation"})).toBeInTheDocument();

  fireEvent.click(screen.getByRole("link", { name: "Project report" }));
  expect(
    screen.getByRole("heading", { name: "Reports", exact: true }),
  ).toBeInTheDocument();
  expect(
    screen.getAllByText("₹300.00", { exact: true }).length,
  ).toBeGreaterThan(0);
  expect(localStorage.getItem("onsite_local_session_v2")).toBeNull();
  expect(localStorage.getItem("onsite_workspace_v2:alpha")).toBeNull();
});
test("server session restores correctly and unauthenticated session clears data", async () => {
  session = account();
  await refreshSession();
  expect(store.getState().auth.isAuthenticated).toBe(true);
  session = null;
  await refreshSession();
  expect(store.getState().auth.isAuthenticated).toBe(false);
  expect(store.getState().projects.projects).toHaveLength(0);
});
test("viewer does not see project creation controls and stale server changes are not applied optimistically", async () => {
  session = account("viewer", "Viewer");
  store.dispatch(loginSuccess(session));
  page("/");
  expect(
    screen.queryByRole("button", { name: "+ Create project" }),
  ).not.toBeInTheDocument();
  global.fetch.mockImplementationOnce(async () =>
    response({ message: "Permission denied" }, 403),
  );
  await act(async () => {
    expect(
      await store.dispatch({
        type: "projects/addProject",
        payload: { name: "Denied" },
      }),
    ).toBe(false);
  });
  expect(store.getState().projects.projects).toHaveLength(0);
  expect(screen.getByRole("alert")).toHaveTextContent("Permission denied");
});
