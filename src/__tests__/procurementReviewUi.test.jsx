import { render, screen, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import ProcurementReview from "../components/ProjectAssistant/ProcurementReview";
import { downloadCsv } from "../utils/download";
jest.mock("../utils/download",()=>({downloadCsv:jest.fn()}));

const later="2099-12-31";
const records={request:[{id:"r",title:"Tile request",status:"Approved",material:"Tile",unit:"box",quantity:100,needed:later}],
 quote:[{id:"q",requestId:"r",title:"Tile quote",supplier:"Demo supplier",status:"Approved",quantity:100,rate:20,date:"2020-01-01",validUntil:later}],
 order:[]};
test("quality review is keyboard accessible, explicitly verified, downloadable and reset when commitments change",async()=>{
 const {container,rerender}=render(<ProcurementReview records={records} projectName="Demo"/>);
 const summary=screen.getByText("Quality-first procurement review");
 summary.focus();expect(summary).toHaveFocus();fireEvent.click(summary);
 fireEvent.change(screen.getByLabelText("Approved material request"),{target:{value:"r"}});
 const group=screen.getByRole("group",{name:"Tile quote — Demo supplier"});
 expect(within(group).getByText(/Review required/)).toBeInTheDocument();
 fireEvent.change(within(group).getByLabelText("Additional charges (₹)"),{target:{value:"200"}});
 fireEvent.change(within(group).getByLabelText("Confirmed delivery date"),{target:{value:later}});
 fireEvent.change(within(group).getByLabelText("Specification evidence reference"),{target:{value:"T-123"}});
 const confirm=within(group).getByLabelText(/I have verified/);
 confirm.focus();userEvent.keyboard(" ");expect(confirm).toBeChecked();
 expect(within(group).getByText(/Lowest eligible landed estimate/)).toHaveTextContent("2,200.00");
 const results=await axe.run(container,{runOnly:{type:"rule",values:["label","button-name","aria-valid-attr-value","aria-allowed-attr","duplicate-id-aria","nested-interactive","select-name"]}});
 expect(results.violations.map(v=>v.id)).toEqual([]);
 fireEvent.click(screen.getByRole("button",{name:"Export procurement review CSV"}));
 expect(downloadCsv).toHaveBeenCalledWith("buildgrid-procurement-review.csv",expect.arrayContaining([expect.arrayContaining(["Demo supplier","Tile quote","Approved",100,20,200,2200])]));
 rerender(<ProcurementReview records={{...records,order:[{id:"o",status:"Approved",quoteId:"q",quantity:50}]}} projectName="Demo"/>);
 expect(screen.queryByText(/Lowest eligible landed estimate/)).not.toBeInTheDocument();
 expect(screen.getByLabelText(/I have verified/)).not.toBeChecked();
 expect(screen.getByText(/Quote must match remaining quantity exactly/)).toBeInTheDocument();
});
