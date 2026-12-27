import { OPERATIONS, validateEntry, operationMetrics, canTransition, amount } from "../utils/operations.mjs";
import { hydrate, flatten, applyAction, emptyData } from "../firebase/records";
const boq={id:"b",title:"Concrete",date:"2026-12-27",notes:"",unit:"m3",quantity:100,rate:1000,cost:650,status:"Approved",createdAt:"2026-12-27T00:00:00.000Z"};
test("quantity reconciliation counts approved measurements, changes and invoices only",()=>{
  const result=operationMetrics({boq:[boq],progress:[{boqId:"b",quantity:40,status:"Approved"},{boqId:"b",quantity:999,status:"Submitted"}],variation:[{boqId:"b",quantity:10,rate:1000,direction:"Addition",status:"Approved"}],clientbill:[{boqId:"b",quantity:30,rate:1000,tax:18,status:"Approved"}]});
  expect(result.boq[0]).toMatchObject({planned:110,progress:40,billed:30,remaining:70,unbilled:10});
  expect(result.contractValue).toBe(110000);expect(result.invoiced).toBeCloseTo(35400);
});
test("approval and linked record safeguards",()=>{
  const draft={title:"Day 1",date:"2026-12-27",notes:"",boqId:"b",quantity:10,location:"A",url:"",status:"Draft"};
  expect(validateEntry("progress",draft,{boq:[boq]},undefined,"Site supervisor")).toBe("");
  expect(validateEntry("progress",draft,{boq:[]},undefined,"Site supervisor")).toMatch(/approved/);
  expect(validateEntry("progress",{...draft,quantity:-1},{boq:[boq]},undefined,"Site supervisor")).toMatch(/Invalid/);
  expect(canTransition(OPERATIONS.progress,"Site supervisor","Submitted","Approved")).toBe(false);
  expect(canTransition(OPERATIONS.progress,"Project manager","Submitted","Approved")).toBe(true);
  expect(canTransition(OPERATIONS.progress,"Project manager","Approved","Draft")).toBe(false);
});
test("cloud flatten/hydrate keeps each approved register scoped to project",()=>{
  const data=JSON.parse(JSON.stringify(emptyData()));data.projects.projects.push({id:"p",name:"Project"});
  data.workspace.byProject.p={boq:[boq]};
  expect(hydrate(Object.values(flatten(data))).workspace.byProject.p.boq).toEqual([boq]);
  expect(()=>applyAction(data,{type:"workspace/deleteRecord",payload:{projectId:"p",group:"boq",id:"b"}},"Admin")).toThrow(/history/);
  expect(amount("payroll",{days:20,rate:500,overtime:1000,deductions:500})).toBe(10500);
});
