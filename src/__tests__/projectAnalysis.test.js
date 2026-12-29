import { analyseProject, answerProject, quoteComparison } from "../utils/projectAnalysis.mjs";
const project={id:"p",value:1000};
const data={
 project, parties:[{id:"a",name:"Supplier A"},{id:"b",name:"Supplier B"}],
 transactions:[
  {date:"2026-01-02",type:"Material Purchase",partyId:"a",amount:400},
  {date:"2026-01-02",type:"Other Expense",partyId:"a",amount:100},
  {date:"2026-02-01",type:"Payment Out",partyId:"b",amount:250},
  {date:"2026-01-02",type:"Payment In",amount:800},
  {date:"2026-01-02",type:"Invoice Issued",amount:900},
 ],
 materials:[{id:"m",name:"Cement",unit:"bag",inStock:12}],
 movements:[{materialId:"m",date:"2026-01-02",type:"Purchased",quantity:20},{materialId:"m",date:"2026-02-01",type:"Used",quantity:8}],
 tasks:[{status:"completed"},{status:"open"}]
};
test("correct totals without double counting material purchases or invoices",()=>{
 const a=analyseProject(data);
 expect(a.totals.outflow).toBe(750);expect(a.materialSpend).toBe(400);expect(a.variance).toBe(250);
 expect(a.byParty[0]).toEqual({label:"Supplier A",amount:500});
});
test("scopes dates and party and does not apply the full project budget to a phase",()=>{
 const a=analyseProject(data,{from:"2026-01-01",to:"2026-01-31",partyId:"a"});
 expect(a.totals.outflow).toBe(500);expect(a.budget).toBeNull();expect(a.inventory[0]).toMatchObject({stock:12,received:20,used:0});expect(a.partyFiltered).toBe(true);
 expect(analyseProject(data,{from:"2026-02-01",to:"2026-01-01"})).toBeNull();
 expect(analyseProject(data,{from:"2026-01-01",phaseBudget:300}).variance).toBe(-450);
});
test("quote arithmetic accounts for additional costs and refuses missing inputs",()=>{
 expect(quoteComparison(100,50,45,100)).toEqual({oldTotal:5000,newTotal:4600,savings:400,percentage:8});
 expect(quoteComparison("",50,45)).toBeNull();expect(quoteComparison(100,50,-1)).toBeNull();
});
test("does not invent market prices or waste estimates",()=>{
 const a=analyseProject(data);
 expect(answerProject("where can I save costs?",a)).toMatch(/No verified market prices/);
 expect(answerProject("inventory",a)).toMatch(/do not infer unit rates/);
 expect(answerProject("unsupported question",a)).toMatch(/won't invent/);
});
