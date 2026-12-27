import { emptyData, flatten, hydrate, changes, applyAction } from "../firebase/records";
import { randomUUID } from "crypto";
beforeAll(()=>Object.defineProperty(crypto,"randomUUID",{configurable:true,value:randomUUID}));
test("per-record cloud serialization round trips project, task, transaction and personal data",()=>{
  let state=applyAction(emptyData(),{type:"projects/addProject",payload:{name:"Site",address:"Location",startDate:"2026-12-27",endDate:"",value:1000}},"Admin");
  const projectId=state.projects.projects[0].id;
  state=applyAction(state,{type:"tasks/addTask",payload:{projectId,title:"Build",status:"ongoing"}},"Site supervisor");
  state=applyAction(state,{type:"transactions/addTransaction",payload:{projectId,type:"Payment In",amount:100,date:"2026-12-27"}},"Finance");
  state=applyAction(state,{type:"workspace/saveCard",payload:{name:"Alice"}},"Viewer");
  const shared=flatten(state), personal=flatten(state,true);
  expect(Object.values(shared).map(x=>x.kind).sort()).toEqual(["project","task","transaction"]);
  expect(hydrate(Object.values(shared),Object.values(personal))).toEqual(state);
  expect(changes(shared,shared)).toEqual([]);
  const removed=applyAction(state,{type:"projects/deleteProject",payload:projectId},"Admin");
  expect(changes(shared,flatten(removed))).toHaveLength(3);
});
test("local role checks refuse viewer and finance project mutation",()=>{
  expect(()=>applyAction(emptyData(),{type:"projects/addProject",payload:{name:"Site"}},"Viewer")).toThrow("permission");
  expect(()=>applyAction(emptyData(),{type:"projects/addProject",payload:{name:"Site"}},"Finance")).toThrow("permission");
});
