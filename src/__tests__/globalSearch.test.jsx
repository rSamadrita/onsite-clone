import { render, screen, fireEvent } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter, useLocation } from "react-router-dom";
import GlobalSearch from "../components/Header/GlobalSearch";
import { buildSearchIndex, searchWorkspace } from "../components/Header/workspaceSearch";

const state = {
  projects:{projects:[{id:"p1", name:"River View", address:"Kolkata"}]},
  parties:{parties:[{id:"a1",projectId:"p1",name:"Sunrise Supplier"}]},
  tasks:{byProject:{p1:[{id:"t1",title:"Pour foundation"}],other:[{id:"hidden",title:"Private foundation"}]}},
  materials:{byProject:{p1:[{id:"m1",name:"Steel"}]}},
  attendance:{byProject:{}},transactions:{byProject:{}},
  workspace:{byProject:{p1:{order:[{id:"o1",title:"Cement order"}]}}},
};
const index = buildSearchIndex(state.projects.projects,state.parties.parties,state.tasks.byProject,state.materials.byProject,state.attendance.byProject,state.transactions.byProject,state.workspace.byProject);
test("searches permitted project records, ranks titles and links to the correct module",()=>{
  expect(searchWorkspace(index,"KOLKATA")[0].href).toBe("/project/p1");
  expect(searchWorkspace(index,"foundation").map(x=>x.title)).toEqual(["Pour foundation"]);
  expect(searchWorkspace(index,"Sunrise")[0].href).toBe("/project/p1?tab=Party");
  expect(searchWorkspace(index,"cement")[0].href).toBe("/project/p1?tab=Operations&group=order");
  expect(searchWorkspace(index," ")).toEqual([]);
});
function Location(){const l=useLocation();return <output>{l.pathname+l.search}</output>;}
test("search input shows real results, supports Escape and navigates on Enter",()=>{
  const store=configureStore({reducer:(s=state)=>s});
  render(<Provider store={store}><MemoryRouter><GlobalSearch/><Location/></MemoryRouter></Provider>);
  const input=screen.getByRole("searchbox",{name:"Search workspace"});
  fireEvent.change(input,{target:{value:"steel"}});
  expect(screen.getByRole("link",{name:/Steel/})).toHaveAttribute("href","/project/p1?tab=Inventory");
  fireEvent.keyDown(input,{key:"Escape"});
  expect(screen.queryByRole("link",{name:/Steel/})).not.toBeInTheDocument();
  fireEvent.change(input,{target:{value:"foundation"}});
  fireEvent.submit(input.closest("form"));
  expect(screen.getByText("/project/p1?tab=Task")).toBeInTheDocument();
  expect(input).toHaveValue("");
});
