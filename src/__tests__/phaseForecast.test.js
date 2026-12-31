import { analyseProject } from "../utils/projectAnalysis.mjs";
import { forecastPhase } from "../utils/phaseForecast.mjs";

const analysis = analyseProject({project:{id:"demo"},transactions:[
 {type:"Material Purchase",date:"2026-12-01",amount:60000,partyId:"s"},
 {type:"Other Expense",date:"2026-12-02",amount:40000,partyId:"s"},
 {type:"Invoice Issued",date:"2026-12-01",amount:90000},
 {type:"Other Expense",date:"2026-12-20",amount:200000}
]}, {from:"2026-12-01",to:"2026-12-10"});
const inputs={completedQty:"100",plannedQty:"150",contingency:"10",target:"160000",confirmed:true};

test("normalizes actual outflow by measured quantity, avoids invoice and material double counting",()=>{
 expect(forecastPhase(analysis,inputs)).toEqual({
   unitCost:1000,base:150000,reserve:15000,estimate:165000,material:90000,targetGap:-5000,
   drivers:[{label:"Material Purchase",share:60,projected:90000},{label:"Other Expense",share:40,projected:60000}]
 });
});
test("requires explicit comparable scope and positive recorded costs and quantities",()=>{
 expect(forecastPhase(analysis,{...inputs,confirmed:false})).toBeNull();
 expect(forecastPhase({...analysis,totals:{outflow:0}},inputs)).toBeNull();
 expect(forecastPhase(null,inputs)).toBeNull();
 expect(forecastPhase(analysis,{...inputs,completedQty:0})).toBeNull();
 expect(forecastPhase(analysis,{...inputs,plannedQty:""})).toBeNull();
});
test.each([{contingency:-1},{contingency:101},{target:-1},{plannedQty:Infinity},{plannedQty:1e300},{contingency:""}])("rejects invalid or runaway numbers %o",overrides=>{
 expect(forecastPhase(analysis,{...inputs,...overrides})).toBeNull();
});
test("zero contingency is accepted, blank target is unknown, zero target is explicit",()=>{
 expect(forecastPhase(analysis,{...inputs,contingency:0,target:""})).toMatchObject({estimate:150000,targetGap:null});
 expect(forecastPhase(analysis,{...inputs,target:0})).toMatchObject({targetGap:-165000});
});
