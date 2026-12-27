import { render, screen, fireEvent } from "@testing-library/react";
import ProjectStatusDonut from "../components/ProjectStatusDonut/ProjectStatusDonut";

const today = "2026-12-27";
const projects = [
  { id: "a", startDate: "2026-01-01", status: "active" },
  { id: "b", startDate: "2027-01-01", status: "active" },
  { id: "c", endDate: "2026-12-20", status: "active" },
  { id: "d", status: "on_hold", endDate: "2026-12-20" },
  { id: "e", status: "completed", endDate: "2026-12-20" },
  { id: "f", status: "active" },
];
test("donut counts every derived project status, exposes total and filters", () => {
  const onFilter = jest.fn();
  const { rerender } = render(<ProjectStatusDonut projects={projects} today={today} onFilter={onFilter}/>);
  expect(screen.getByRole("button", { name: "All projects: 6" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "Filter projects: Active (2)" })).toBeInTheDocument();
  for (const name of ["Upcoming","Overdue","On hold","Completed"]) {
    expect(screen.getByRole("button", { name: `Filter projects: ${name} (1)` })).toBeInTheDocument();
  }
  fireEvent.click(screen.getByRole("button", { name: "Filter projects: Completed (1)" }));
  expect(onFilter).toHaveBeenCalledWith("Completed");
  rerender(<ProjectStatusDonut projects={projects} today={today} onFilter={onFilter} selectedStatus="Completed"/>);
  expect(screen.getByRole("button", { name: "Filter projects: Completed (1)" })).toHaveAttribute("aria-pressed","true");
  fireEvent.click(screen.getByRole("button", { name: "All projects: 6" }));
  expect(onFilter).toHaveBeenLastCalledWith("All");
});
test("empty workspace has a neutral ring and zero counts", () => {
  const { container } = render(<ProjectStatusDonut projects={[]} today={today} onFilter={()=>{}}/>);
  expect(screen.getByRole("button",{name:"All projects: 0"})).toBeInTheDocument();
  expect(container.querySelector(".project-donut__ring").style.getPropertyValue("--project-ring")).toBe("var(--workspace-line)");
  expect(screen.getByRole("button",{name:"Filter projects: Active (0)"})).toBeInTheDocument();
});
