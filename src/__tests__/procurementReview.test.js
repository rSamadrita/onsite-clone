import { reviewProcurement, procurementReviewCsv } from "../utils/procurementReview.mjs";
import { toCsv } from "../utils/domain.mjs";

const asOf="2026-12-31";
const request={id:"r",title:"Tiling",material:"Floor tile",unit:"box",quantity:100,needed:"2027-01-10",status:"Approved"};
const quote=(id,overrides={})=>({id,requestId:"r",title:"Quotation "+id,supplier:"Supplier "+id,quantity:100,rate:100,validUntil:"2027-01-04",date:"2026-12-30",status:"Approved",...overrides});
const check=(extras="0",overrides={})=>({extras,delivery:"2027-01-06",evidence:"Spec reference T-01",specification:true,...overrides});
const evaluate=(quotes,checks={},order=[],req=request)=>reviewProcurement({request:[req],quote:quotes,order},"r",checks,asOf);

test("ranks verified like-for-like landed cost, not the lowest unit price",()=>{
 const result=evaluate([quote("a",{rate:70}),quote("b",{rate:90}),quote("c",{rate:50})],{a:check("3000"),b:check("0"),c:check("0",{specification:false})});
 expect(result.eligibleCount).toBe(2);
 expect(result.lowestIds).toEqual(["b"]);
 expect(result.rows.map(x=>[x.id,x.landed,x.eligible])).toEqual([["b",9000,true],["a",10000,true],["c",5000,false]]);
});
test("excludes expired, draft, partial, late and wrong-request quotes",()=>{
 const result=evaluate([quote("expired",{validUntil:"2026-12-30"}),quote("draft",{status:"Draft"}),quote("partial",{quantity:50}),quote("late"),quote("x",{requestId:"other"})],
 {expired:check(),draft:check(),partial:check(),late:check("0",{delivery:"2027-01-11"}),x:check()});
 expect(result.eligibleCount).toBe(0);expect(result.rows).toHaveLength(4);
 expect(result.rows.find(x=>x.id==="expired").reasons).toContain("Expired or invalid validity date");
 expect(result.rows.find(x=>x.id==="late").reasons).toContain("Confirm delivery by the required date");
});
test("approved orders reduce uncommitted demand, draft and unrelated orders do not",()=>{
 const result=evaluate([quote("a"),quote("b",{quantity:60})],{a:check(),b:check()},[
 {quoteId:"a",status:"Approved",quantity:40},{quoteId:"a",status:"Draft",quantity:90},{quoteId:"else",status:"Approved",quantity:50}
 ]);
 expect(result).toMatchObject({ordered:40,remaining:60,eligibleCount:1,lowestIds:["b"]});
 const covered=evaluate([quote("a")],{a:check()},[{quoteId:"a",quantity:100,status:"Approved"}]);
 expect(covered.remaining).toBe(0);expect(covered.eligibleCount).toBe(0);
 const over=evaluate([quote("a")],{a:check()},[{quoteId:"a",quantity:101,status:"Approved"}]);
 expect(over.warnings.join()).toMatch(/exceed/);
});
test.each([undefined,""," ","-1","abc","1e100"])("does not silently assume missing or invalid charges are zero: %s",extras=>{
 const result=evaluate([quote("a")],{a:check("0",{extras})});
 expect(result.eligibleCount).toBe(0);expect(result.rows[0].landed).toBeNull();
});
test("requires real calendar dates and user evidence; ties remain ties",()=>{
 const invalid=evaluate([quote("a",{validUntil:"2027-02-30"}),quote("b")],{a:check(),b:check("0",{evidence:" "})});
 expect(invalid.eligibleCount).toBe(0);
 const tied=evaluate([quote("b"),quote("a")],{a:check(),b:check()});
 expect(tied.lowestIds).toEqual(["a","b"]);
});
test("does not rank if an approved order has invalid quantity or request is not approved",()=>{
 const result=evaluate([quote("a")],{a:check()},[{quoteId:"a",quantity:NaN,status:"Approved"}]);
 expect(result.remaining).toBeNull();expect(result.eligibleCount).toBe(0);
 expect(evaluate([quote("a")],{},[],{...request,status:"Draft"})).toBeNull();
});
test("CSV includes dated assumptions and protects formula-like supplier names",()=>{
 const result=evaluate([quote("a",{supplier:"=1+1"})],{a:check()});
 const csv=toCsv(procurementReviewCsv(result,"Demo project"));
 expect(csv).toContain("2026-12-31");expect(csv).toContain("Lowest eligible estimate");
 expect(csv).toContain(`"'=1+1"`);
});
