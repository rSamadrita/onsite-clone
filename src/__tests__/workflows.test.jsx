import {
  render,
  screen,
  fireEvent,
  within,
  waitFor,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { store } from "../redux/store";
import { loginSuccess, logout } from "../redux/slices/authSlice";
import { addProject } from "../redux/slices/projectSlice";
import AppRoutes from "../routes/AppRoutes";
import { randomUUID } from "crypto";

beforeEach(() => {
  store.dispatch(logout());
  localStorage.clear();
  sessionStorage.clear();
  Object.defineProperty(crypto, "randomUUID", {
    configurable: true,
    value: randomUUID,
  });
});

const button = (name) => screen.getByRole("button", { name, exact: true });
const label = (name) => screen.getByLabelText(name, { exact: true });
const fill = (name, value) =>
  fireEvent.change(label(name), { target: { value } });
const nav = (name) => fireEvent.click(button(name));

test("demo sign-in and project workflow from dashboard through reports", async () => {
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/login"]}>
        <AppRoutes />
      </MemoryRouter>
    </Provider>,
  );
  nav("Open demo workspace");
  await screen.findByRole("heading", { name: "Hello, Demo User" });
  nav("+ Create project");
  fill("Project name", "Test site");
  fill("Site address", "Test address");
  fill("Project budget (₹)", "2000");
  nav("Create project");
  await screen.findByRole("heading", { name: "Test site" });
  fireEvent.click(screen.getByRole("link", { name: "Open project" }));
  expect(
    screen.getByRole("heading", { name: "Site overview" }),
  ).toBeInTheDocument();

  nav("+ Add site log");
  fill("Work summary *", "Foundation");
  fill("Progress and issues *", "Complete");
  nav("Save site log");
  expect(
    screen.getByRole("heading", { name: "Foundation" }),
  ).toBeInTheDocument();

  nav("Task");
  fill("Task title", "Build wall");
  nav("Save task");
  const task = screen
    .getByRole("heading", { name: "Build wall" })
    .closest("article");
  fireEvent.change(within(task).getByLabelText("Status"), {
    target: { value: "completed" },
  });
  expect(
    screen.getByRole("progressbar", { name: "Task completion" }),
  ).toHaveValue(100);

  nav("Transaction");
  fireEvent.change(screen.getAllByLabelText("Type", { exact: true })[0], {
    target: { value: "Material Purchase" },
  });
  fill("Amount (₹)", "300");
  nav("Add transaction");
  expect(
    screen.getByText("Material Purchase", { selector: "strong" }),
  ).toBeInTheDocument();

  nav("MOM");
  nav("+ Add meeting");
  fill("Meeting title *", "Test meeting");
  fill("Attendees *", "Team");
  fill("Discussion and decisions *", "Review progress");
  nav("Save meeting");
  expect(
    screen.getByRole("heading", { name: "Test meeting" }),
  ).toBeInTheDocument();

  fireEvent.click(screen.getByRole("link", { name: "Project report" }));
  expect(
    screen.getByRole("heading", { name: "Reports", exact: true }),
  ).toBeInTheDocument();
  expect(
    screen.getAllByRole("cell", { name: "Test site", exact: true }),
  ).toHaveLength(2);
  expect(
    screen.getAllByText("₹300.00", { exact: true }).length,
  ).toBeGreaterThan(0);
  await waitFor(() =>
    expect(
      JSON.parse(localStorage.getItem("onsite_workspace_v2:demo")).projects
        .projects[0].name,
    ).toBe("Test site"),
  );
});

test("switching local profiles cannot accidentally show another workspace's records", () => {
  store.dispatch(loginSuccess({ id: "alpha", name: "First profile" }));
  store.dispatch(
    addProject({
      name: "First site",
      address: "Test",
      startDate: "2026-12-27",
    }),
  );
  store.dispatch(logout());
  store.dispatch(loginSuccess({ id: "beta", name: "Second profile" }));
  expect(store.getState().projects.projects).toHaveLength(0);
  store.dispatch(logout());
  store.dispatch(loginSuccess({ id: "alpha", name: "First profile" }));
  expect(store.getState().projects.projects[0].name).toBe("First site");
});
