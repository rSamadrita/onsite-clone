// Original construction workflows. Each entry is one Firestore record with a
// stable ID; references never cross the project boundary.
const text = (name,label,extra={}) => ({name,label,type:"text",...extra});
const number = (name,label,extra={}) => ({name,label,type:"number",...extra});
const link = (name,label,group) => ({name,label,type:"link",group});
const select = (name,label,options) => ({name,label,type:"select",options});
const date = (name,label) => ({name,label,type:"date"});
const area = (name,label) => ({name,label,type:"textarea"});
const managers = ["Admin","Project manager"];
const field = [...managers,"Site supervisor"];
const finance = ["Admin","Finance"];
const fields = (items) => [text("title","Name / reference"),date("date","Record date"),...items,area("notes","Notes")];
export const OPERATIONS = {
  boq:{section:"Planning",name:"Bill of quantities",writers:managers,approvers:managers,fields:fields([text("unit","Unit"),number("quantity","Planned quantity",{positive:true}),number("rate","Contract rate (₹)"),number("cost","Estimated unit cost (₹)")])},
  rate:{section:"Planning",name:"Rate library",writers:managers,approvers:managers,fields:fields([select("category","Category",["Material","Labour","Equipment","Work"]),text("unit","Unit"),number("rate","Unit rate (₹)")])},
  progress:{section:"Planning",name:"Measured daily progress",writers:field,approvers:managers,fields:fields([link("boqId","BOQ item","boq"),number("quantity","Quantity completed",{positive:true}),text("location","Work area"),{name:"url",label:"Evidence link (optional)",type:"url"}])},
  variation:{section:"Planning",name:"Scope changes",writers:managers,approvers:managers,fields:fields([link("boqId","BOQ item","boq"),select("direction","Change",["Addition","Reduction"]),number("quantity","Quantity change",{positive:true}),number("rate","Agreed rate (₹)")])},
  request:{section:"Procurement",name:"Material requests",writers:field,approvers:managers,fields:fields([text("material","Material"),text("unit","Unit"),number("quantity","Requested quantity",{positive:true}),date("needed","Required by")])},
  quote:{section:"Procurement",name:"Supplier quotations",writers:managers,approvers:managers,fields:fields([link("requestId","Material request","request"),text("supplier","Supplier"),number("quantity","Quoted quantity",{positive:true}),number("rate","Unit price (₹)"),date("validUntil","Valid until")])},
  order:{section:"Procurement",name:"Purchase orders",writers:managers,approvers:managers,fields:fields([link("quoteId","Supplier quotation","quote"),number("quantity","Ordered quantity",{positive:true}),number("rate","Unit price (₹)"),date("needed","Expected delivery")])},
  receipt:{section:"Procurement",name:"Goods received (GRN)",writers:field,approvers:managers,fields:fields([link("orderId","Purchase order","order"),number("quantity","Accepted quantity",{positive:true}),number("rejected","Rejected quantity"),text("deliveryRef","Delivery reference")])},
  workorder:{section:"Contracts & billing",name:"Subcontractor work orders",writers:managers,approvers:managers,fields:fields([link("boqId","BOQ item","boq"),text("contractor","Contractor"),number("quantity","Contract quantity",{positive:true}),number("rate","Contract rate (₹)"),date("due","Target completion")])},
  contractorbill:{section:"Contracts & billing",name:"Subcontractor running bills",writers:finance,approvers:finance,fields:fields([link("workorderId","Work order","workorder"),number("quantity","Billed quantity",{positive:true}),number("rate","Billing rate (₹)"),number("retention","Retention (%)",{max:100}),select("paid","Payment status",["Unpaid","Part paid","Paid"])])},
  clientbill:{section:"Contracts & billing",name:"Client invoices",writers:finance,approvers:finance,fields:fields([link("boqId","BOQ item","boq"),number("quantity","Billed quantity",{positive:true}),number("rate","Billing rate (₹)"),number("tax","Tax (%)",{max:100}),select("paid","Payment status",["Unpaid","Part paid","Paid"])])},
  supplierbill:{section:"Contracts & billing",name:"Supplier bills",writers:finance,approvers:finance,fields:fields([link("receiptId","Goods receipt","receipt"),number("quantity","Billed quantity",{positive:true}),number("rate","Billing rate (₹)"),number("tax","Tax (%)",{max:100}),select("paid","Payment status",["Unpaid","Part paid","Paid"])])},
  payroll:{section:"People & assets",name:"Wage and payroll entries",writers:finance,approvers:finance,fields:fields([text("worker","Worker / staff name"),date("periodStart","Period start"),date("periodEnd","Period end"),number("days","Paid days",{max:366}),number("rate","Daily wage (₹)"),number("overtime","Overtime payment (₹)"),number("deductions","Deductions (₹)"),select("paid","Payment status",["Unpaid","Part paid","Paid"])])},
  equipment:{section:"People & assets",name:"Equipment use & expenses",writers:field,approvers:managers,fields:fields([text("asset","Equipment / asset ID"),number("hours","Hours used"),number("fuel","Fuel (litres)"),number("rate","Hourly cost (₹)"),number("other","Other charges (₹)"),select("condition","Condition",["Available","In use","Maintenance","Out of service"])])},
  inspection:{section:"Quality & safety",name:"Inspection and issue log",writers:field,approvers:managers,fields:fields([text("area","Site area"),select("category","Discipline",["Civil","Electrical","Plumbing","Safety","Finishing","Other"]),text("check","Inspection criterion"),select("result","Result",["Pass","Fail","Needs follow-up"]),text("assignee","Responsible person"),date("due","Follow-up date"),{name:"url",label:"Evidence link (optional)",type:"url"}])},
  lead:{section:"Sales",name:"Enquiries & quotations",writers:managers,approvers:managers,fields:fields([text("customer","Customer / organisation"),number("value","Estimated opportunity (₹)"),select("stage","Sales stage",["New","Qualified","Quoted","Negotiating","Won","Lost"]),date("followUp","Next follow-up")])},
};
export const GROUPS = Object.keys(OPERATIONS);
export const SECTIONS = [...new Set(GROUPS.map(k=>OPERATIONS[k].section))];
export const STATUS = ["Draft","Submitted","Approved","Rejected","Cancelled"];
export const approved = rows => (rows||[]).filter(x=>x.status==="Approved");
export function canTransition(config, role, from, to) {
  if (!config.writers.includes(role)) return false;
  if (from===to) return ["Draft","Rejected"].includes(from);
  if (["Draft","Rejected"].includes(from)) return ["Submitted","Cancelled"].includes(to);
  return from==="Submitted" && config.approvers.includes(role) && ["Approved","Rejected"].includes(to);
}
export const PAYMENT_GROUPS = ["contractorbill","clientbill","supplierbill","payroll"];
export function validateEntry(group, record, project, previous, role) {
  const config=OPERATIONS[group];
  if (!config || !config.writers.includes(role)) return "You cannot edit this register.";
  if (!previous && record.status!=="Draft") return "New records must start as drafts.";
  const paymentUpdate=previous?.status==="Approved"&&record.status==="Approved"&&PAYMENT_GROUPS.includes(group)&&finance.includes(role)&&["Unpaid","Part paid","Paid"].indexOf(record.paid)>["Unpaid","Part paid","Paid"].indexOf(previous.paid)&&config.fields.filter(f=>f.name!=="paid").every(f=>record[f.name]===previous[f.name]);
  if (paymentUpdate) return "";
  if (previous && !canTransition(config,role,previous.status,record.status)) return "This status change is not permitted.";
  if (previous && previous.status==="Submitted" && config.fields.some(f=>record[f.name]!==previous[f.name])) return "Reviewers may change only the approval status.";
  for (const f of config.fields) {
    const v=record[f.name];
    if (f.type==="number") {
      if (typeof v!=="number" || !Number.isFinite(v) || v<0 || (f.positive && v<=0) || v>(f.max??1e12)) return "Invalid "+f.label;
    } else if (typeof v!=="string" || v.length>(["textarea","url"].includes(f.type)?4000:200)) return "Invalid "+f.label;
    else if (f.type==="select" && !f.options.includes(v)) return "Invalid "+f.label;
    else if (f.type==="date" && !/^\d{4}-\d{2}-\d{2}$/.test(v)) return "Enter "+f.label;
    else if (f.type==="link" && !approved(project[f.group]).some(x=>x.id===v)) return "Select an approved "+f.label;
    else if (f.type==="url" && v && !/^https?:\/\//i.test(v)) return "Use an HTTP(S) evidence link.";
    else if (f.type==="text" && !v.trim()) return "Enter "+f.label;
  }
  if (group==="payroll" && record.deductions>record.days*record.rate+record.overtime) return "Deductions cannot exceed gross pay.";
  if (group==="payroll" && record.periodStart>record.periodEnd) return "Payroll period is reversed.";
  return "";
}
export const amount = (group,r) => {
  if (group==="payroll") return r.days*r.rate+r.overtime-r.deductions;
  if (group==="equipment") return r.hours*r.rate+r.other;
  if (group==="contractorbill") return r.quantity*r.rate*(1-r.retention/100);
  if (["clientbill","supplierbill"].includes(group)) return r.quantity*r.rate*(1+r.tax/100);
  if (group==="lead") return r.value;
  return "quantity" in r && "rate" in r ? r.quantity*r.rate : null;
};
const sum = (rows,fn)=>rows.reduce((s,r)=>s+fn(r),0);
export function operationMetrics(project={}) {
  const p=k=>approved(project[k]);
  const boq=p("boq").map(r=>{
    const changes=p("variation").filter(v=>v.boqId===r.id);
    const progress=sum(p("progress").filter(v=>v.boqId===r.id),v=>v.quantity);
    const billed=sum(p("clientbill").filter(v=>v.boqId===r.id),v=>v.quantity);
    const quantity=r.quantity+sum(changes,v=>v.quantity*(v.direction==="Reduction"?-1:1));
    return {...r,planned:quantity,progress,billed,remaining:quantity-progress,unbilled:progress-billed};
  });
  const orders=p("order").map(r=>({...r,received:sum(p("receipt").filter(v=>v.orderId===r.id),v=>v.quantity)}));
  const contracts=p("workorder").map(r=>({...r,billed:sum(p("contractorbill").filter(v=>v.workorderId===r.id),v=>v.quantity)}));
  return {boq,orders,contracts,estimate:sum(p("boq"),r=>r.quantity*r.cost),
    contractValue:sum(p("boq"),r=>r.quantity*r.rate)+sum(p("variation"),v=>v.quantity*v.rate*(v.direction==="Reduction"?-1:1)),
    committed:sum(p("order"),r=>amount("order",r))+sum(p("workorder"),r=>amount("workorder",r)),
    invoiced:sum(p("clientbill"),r=>amount("clientbill",r)),
    bills:sum(p("supplierbill"),r=>amount("supplierbill",r))+sum(p("contractorbill"),r=>amount("contractorbill",r)),
    payroll:sum(p("payroll"),r=>amount("payroll",r)),equipment:sum(p("equipment"),r=>amount("equipment",r)),
    pending:GROUPS.reduce((s,k)=>s+(project[k]||[]).filter(x=>x.status==="Submitted").length,0)};
}
