import { render,screen,fireEvent,within } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter } from "react-router-dom";
import ProjectAssistant from "../components/ProjectAssistant/ProjectAssistant";
test("floating analysis scopes projects and parties, calculates comparisons and keeps Gemini disabled without setup",()=>{
 const state={
  projects:{projects:[{id:"one",name:"Home",value:1000},{id:"two",name:"Office",value:2000}]},
  parties:{parties:[{id:"a",name:"Cement supplier",projectId:"one"},{id:"b",name:"Office supplier",projectId:"two"}]},
  transactions:{byProject:{one:[{type:"Material Purchase",partyId:"a",date:"2026-01-01",amount:500}],two:[{type:"Other Expense",partyId:"b",date:"2026-02-01",amount:999}]}},
  materials:{byProject:{},movements:{}},tasks:{byProject:{}},workspace:{byProject:{one:{request:[{id:"r",title:"Home tiles",material:"Tile",status:"Approved",quantity:10,needed:"2099-12-31"}]},two:{request:[{id:"r2",title:"Office steel",material:"Steel",status:"Approved",quantity:20,needed:"2099-12-31"}]}}}
 };
 const store=configureStore({reducer:(s=state)=>s});
 render(<Provider store={store}><MemoryRouter initialEntries={["/project/one"]}><ProjectAssistant/></MemoryRouter></Provider>);
 fireEvent.click(screen.getByRole("button",{name:"Analyse with agent"}));
 const assistant=screen.getByRole("complementary",{name:"BuildGrid project assistant"});
 expect(within(assistant).getByLabelText("Project")).toHaveValue("one");
 expect(within(assistant).queryByRole("option",{name:"Office supplier"})).not.toBeInTheDocument();
 fireEvent.click(within(assistant).getByRole("button",{name:"Where can I save money?"}));
 expect(within(assistant).getByText(/Recorded outflows:/)).toHaveTextContent("500");
 expect(within(assistant).queryByRole("button",{name:"Ask Gemini"})).not.toBeInTheDocument();
 fireEvent.click(within(assistant).getByText("Plan next-phase costs"));
 fireEvent.change(within(assistant).getByLabelText("From"),{target:{value:"2026-01-01"}});
 fireEvent.change(within(assistant).getByLabelText("To"),{target:{value:"2026-01-31"}});
 fireEvent.change(within(assistant).getByLabelText("Comparable work unit"),{target:{value:"square metres"}});
 fireEvent.change(within(assistant).getByLabelText("Completed quantity"),{target:{value:"10"}});
 fireEvent.change(within(assistant).getByLabelText("Next phase quantity"),{target:{value:"20"}});
 fireEvent.change(within(assistant).getByLabelText("Contingency (%)"),{target:{value:"10"}});
 expect(within(assistant).queryByText("Estimated next-phase outflow")).not.toBeInTheDocument();
 fireEvent.click(within(assistant).getByLabelText(/I confirm the selected phase/));
 expect(within(assistant).getByText("Estimated next-phase outflow").parentElement).toHaveTextContent("1,100.00");
 fireEvent.click(within(assistant).getByText("Quality-first procurement review"));
 expect(within(assistant).getByRole("option",{name:"Home tiles — Tile"})).toBeInTheDocument();
 expect(within(assistant).queryByRole("option",{name:"Office steel — Steel"})).not.toBeInTheDocument();
 fireEvent.change(within(assistant).getByLabelText("Approved material request"),{target:{value:"r"}});
 fireEvent.change(within(assistant).getByLabelText("Project"),{target:{value:"two"}});
 fireEvent.click(within(assistant).getByText("Quality-first procurement review"));
 expect(within(assistant).queryByRole("option",{name:"Home tiles — Tile"})).not.toBeInTheDocument();
 expect(within(assistant).getByRole("option",{name:"Office steel — Steel"})).toBeInTheDocument();
 expect(within(assistant).getByLabelText("Approved material request")).toHaveValue("");

 expect(within(assistant).queryByRole("option",{name:"Cement supplier"})).not.toBeInTheDocument();
 expect(within(assistant).queryByText("Estimated next-phase outflow")).not.toBeInTheDocument();
 expect(within(assistant).getByRole("option",{name:"Office supplier"})).toBeInTheDocument();
 expect(within(assistant).queryByText(/Recorded outflows:/)).not.toBeInTheDocument();
 fireEvent.click(within(assistant).getByRole("button",{name:"Analyse costs and budget"}));
 expect(within(assistant).getByText(/Recorded outflows:/)).toHaveTextContent("999");
 fireEvent.click(within(assistant).getByRole("button",{name:"Close project assistant"}));
 expect(screen.queryByRole("complementary",{name:"BuildGrid project assistant"})).not.toBeInTheDocument();
});
