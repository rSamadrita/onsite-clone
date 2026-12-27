import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ProjectCard from "../pages/Dashboard/ProjectCard";

const project = { id:"site1",name:"River View",address:"Kolkata",value:4500,startDate:"2026-12-01",endDate:"2027-01-01" };
test("project card shows actual project finances, status and task progress",()=>{
  const onDelete = jest.fn();
  render(<MemoryRouter><ProjectCard project={project} today="2026-12-27" tasks={[{status:"completed"},{status:"pending"}]} transactions={[{type:"Material Purchase",amount:300},{type:"Payment In",amount:500}]} canDelete onDelete={onDelete}/></MemoryRouter>);
  expect(screen.getByRole("heading",{name:"River View"})).toBeInTheDocument();
  expect(screen.getByText("Kolkata")).toBeInTheDocument();
  expect(screen.getByText("Active")).toBeInTheDocument();
  expect(screen.getByText("₹4,500.00")).toBeInTheDocument();
  expect(screen.getByText("₹300.00")).toBeInTheDocument();
  expect(screen.getByRole("progressbar",{name:"Task completion"})).toHaveValue(50);
  expect(screen.getByText("1 of 2 tasks completed")).toBeInTheDocument();
  expect(screen.getByRole("link",{name:"Open project"})).toHaveAttribute("href","/project/site1");
  fireEvent.click(screen.getByRole("button",{name:"Delete project River View"}));
  expect(onDelete).toHaveBeenCalledWith(project);
});
test("viewer sees empty schedule and no delete control",()=>{
  render(<MemoryRouter><ProjectCard project={{...project,startDate:"",endDate:""}} today="2026-12-27"/></MemoryRouter>);
  expect(screen.getAllByText("Not set")).toHaveLength(2);
  expect(screen.getByRole("progressbar",{name:"Task completion"})).toHaveValue(0);
  expect(screen.queryByRole("button",{name:/Delete project/})).not.toBeInTheDocument();
});
