import { useState } from "react";
import { useDispatch,useSelector } from "react-redux";
import { OPERATIONS, GROUPS, SECTIONS, PAYMENT_GROUPS, approved, amount, operationMetrics, validateEntry, canTransition } from "../../../utils/operations.mjs";
import { dateKey, money, safeHttpUrl } from "../../../utils/domain.mjs";
import { downloadCsv } from "../../../utils/download";
import { saveRecord } from "../../../redux/slices/workspaceSlice";
import Dialog from "../../../components/Workspace/Dialog";
import "./Operations.css";

function Editor({group,project,existing,role,onClose,onSave}) {
  const config=OPERATIONS[group];
  const [record,setRecord]=useState(existing || Object.fromEntries([["status","Draft"],...config.fields.map(f=>[f.name,f.type==="date"?dateKey():f.type==="select"?f.options[0]:f.type==="number"?0:""])]));
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function submit(e){
    e.preventDefault();
    const next={...record};
    for (const f of config.fields) next[f.name]=f.type==="number"?Number(record[f.name]):String(record[f.name]??"").trim();
    const problem=validateEntry(group,next,project,existing,role);
    if(problem){setError(problem);return;}
    setBusy(true);
    try { if(await onSave(next))onClose();else setError("Could not save. Check your connection or refresh and retry."); }
    finally {setBusy(false);}
  }
  return <Dialog title={existing?"Edit entry":"New entry"} onClose={onClose}>
    <form className="ws-form" onSubmit={submit}>
      {error&&<p className="ws-error" role="alert">{error}</p>}
      {config.fields.map(f=><label key={f.name}>{f.label}
        {f.type==="select"||f.type==="link"?<select required name={f.name} value={record[f.name]} onChange={e=>setRecord({...record,[f.name]:e.target.value})}>
          {f.type==="link"&&<option value="">Select approved entry</option>}
          {f.type==="link"?approved(project[f.group]).map(x=><option key={x.id} value={x.id}>{x.title}</option>):f.options.map(x=><option key={x}>{x}</option>)}
        </select>:f.type==="textarea"?<textarea maxLength={4000} rows={3} value={record[f.name]} onChange={e=>setRecord({...record,[f.name]:e.target.value})}/>:<input type={f.type} required={!["url","textarea"].includes(f.type)} min={f.type==="number"?(f.positive?0.000001:0):undefined} max={f.type==="number"?(f.max??1e12):undefined} step={f.type==="number"?"any":undefined} maxLength={f.type==="text"?200:f.type==="url"?4000:undefined} value={record[f.name]} onChange={e=>setRecord({...record,[f.name]:e.target.value})}/>}
      </label>)}
      <div className="ws-actions"><button type="submit" disabled={busy} className="ws-button">Save draft</button><button type="button" className="ws-button ws-button--secondary" onClick={onClose}>Cancel</button></div>
    </form>
  </Dialog>;
}
const EMPTY={};
export default function Operations({projectId,initialGroup}){
  const dispatch=useDispatch();
  const project=useSelector(s=>s.workspace.byProject[projectId]||EMPTY);
  const role=useSelector(s=>s.auth.user?.role);
  const [section,setSection]=useState(OPERATIONS[initialGroup]?.section || SECTIONS[0]);
  const [group,setGroup]=useState(GROUPS.includes(initialGroup) ? initialGroup : "boq");
  const [query,setQuery]=useState("");
  const [status,setStatus]=useState("All");
  const [editor,setEditor]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const config=OPERATIONS[group];
  const metrics=operationMetrics(project);
  const records=(project[group]||[]).filter(x=>(status==="All"||x.status===status)&&Object.values(x).some(v=>String(v).toLowerCase().includes(query.toLowerCase())));
  const resolve=(f,r)=>f.type==="link"?(project[f.group]||[]).find(x=>x.id===r[f.name])?.title||"Unavailable reference":r[f.name];
  const save=record=>dispatch(saveRecord({projectId,group,record}));
  const changeStatus=async(record,next,paid)=>{
    setError("");setBusy(true);
    try {if(!(await save({...record,status:next,...(paid?{paid}:{})})))setError("Could not change status. Refresh and retry.");}
    finally{setBusy(false);}
  };
  const columns=metrics.boq;
  return <div className="ops-page">
    <section className="ws-panel">
      <div className="ws-heading"><div><h2>Construction operations</h2><p>Approved records drive project quantity and cost summaries.</p></div><button className="ws-button ws-button--secondary" onClick={()=>window.print()}>Print / PDF</button></div>
      <div className="ws-grid">{[["Contract value",money(metrics.contractValue)],["Estimated cost",money(metrics.estimate)],["Committed orders",money(metrics.committed)],["Client invoices",money(metrics.invoiced)],["Supplier & contractor bills",money(metrics.bills)],["Approved payroll",money(metrics.payroll)],["Equipment cost",money(metrics.equipment)],["Awaiting review",metrics.pending]].map(([label,value])=><div className="ws-stat" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      {columns.length>0&&<div className="ws-table-wrap"><table className="ws-table"><caption>Quantity reconciliation (approved records)</caption><thead><tr>{["BOQ item","Unit","Planned","Completed","Remaining","Billed","Unbilled"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{columns.map(x=><tr key={x.id}><td>{x.title}</td><td>{x.unit}</td><td>{x.planned}</td><td>{x.progress}</td><td className={x.remaining<0?"ops-warning":""}>{x.remaining}</td><td>{x.billed}</td><td className={x.unbilled<0?"ops-warning":""}>{x.unbilled}</td></tr>)}</tbody></table></div>}
      {metrics.orders.length>0&&<div className="ws-table-wrap"><table className="ws-table"><caption>Purchase order reconciliation</caption><thead><tr><th>Order</th><th>Ordered</th><th>Accepted</th><th>Remaining</th></tr></thead><tbody>{metrics.orders.map(x=><tr key={x.id}><td>{x.title}</td><td>{x.quantity}</td><td>{x.received}</td><td className={x.quantity<x.received?"ops-warning":""}>{x.quantity-x.received}</td></tr>)}</tbody></table></div>}
      {metrics.contracts.length>0&&<div className="ws-table-wrap"><table className="ws-table"><caption>Subcontractor billing reconciliation</caption><thead><tr><th>Work order</th><th>Contracted</th><th>Billed</th><th>Remaining</th></tr></thead><tbody>{metrics.contracts.map(x=><tr key={x.id}><td>{x.title}</td><td>{x.quantity}</td><td>{x.billed}</td><td className={x.quantity<x.billed?"ops-warning":""}>{x.quantity-x.billed}</td></tr>)}</tbody></table></div>}
      <p className="ws-muted">Reconciliation highlights overages for review. These values are not bank payments or inventory movements; those remain separately recorded in the existing modules.</p>
    </section>
    <section className="ws-panel">
      <nav className="ws-tabs ops-tabs" aria-label="Operations sections">{SECTIONS.map(x=><button className={"ws-button"+(section===x?"":" ws-button--secondary")} aria-pressed={section===x} data-tone={x} key={x} onClick={()=>{setSection(x);setGroup(GROUPS.find(k=>OPERATIONS[k].section===x));setStatus("All");setQuery("");setError("");}}>{x}</button>)}</nav>
      <div className="ws-heading"><label className="ws-field">Register<select value={group} onChange={e=>{setGroup(e.target.value);setQuery("");setError("");}}>{GROUPS.filter(k=>OPERATIONS[k].section===section).map(k=><option key={k} value={k}>{OPERATIONS[k].name}</option>)}</select></label>{config.writers.includes(role)&&<button className="ws-button" onClick={()=>setEditor({})}>+ Add entry</button>}</div>
      {error&&<p role="alert" className="ws-error">{error}</p>}
      <div className="ws-toolbar"><label className="ws-field">Search<input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label><label className="ws-field">Status<select value={status} onChange={e=>setStatus(e.target.value)}>{["All","Draft","Submitted","Approved","Rejected","Cancelled"].map(x=><option key={x}>{x}</option>)}</select></label><button className="ws-button ws-button--secondary" disabled={!records.length} onClick={()=>downloadCsv(group+".csv",[[...config.fields.map(f=>f.label),"Status","Calculated amount (INR)"],...records.map(r=>[...config.fields.map(f=>resolve(f,r)),r.status,amount(group,r)])])}>Export CSV</button></div>
      {records.length===0?<p className="ws-empty">No matching entries.</p>:<div className="ws-list">{records.map(r=><article className="ws-record" key={r.id}>
        <div className="ws-heading"><h3>{r.title}</h3><span className="ws-chip" data-status={r.status}>{r.status}</span></div>
        <dl className="ops-details">{config.fields.filter(f=>f.name!=="title"&&f.type!=="url").map(f=><div key={f.name}><dt>{f.label}</dt><dd>{resolve(f,r)|| (resolve(f,r)===0?0:"—")}</dd></div>)}</dl>
        {amount(group,r)!==null&&<p><strong>Calculated amount: {money(amount(group,r))}</strong></p>}
        {safeHttpUrl(r.url)&&<a href={safeHttpUrl(r.url)} target="_blank" rel="noopener noreferrer">Open evidence link</a>}
        <div className="ws-actions">{PAYMENT_GROUPS.includes(group)&&r.status==="Approved"&&config.writers.includes(role)&&r.paid!=="Paid"&&<button className="ws-button ws-button--secondary" disabled={busy} onClick={()=>changeStatus(r,"Approved",r.paid==="Unpaid"?"Part paid":"Paid")}>{r.paid==="Unpaid"?"Mark part paid":"Mark paid"}</button>}{PAYMENT_GROUPS.includes(group)&&r.status==="Approved"&&config.writers.includes(role)&&r.paid==="Unpaid"&&<button className="ws-button ws-button--secondary" disabled={busy} onClick={()=>changeStatus(r,"Approved","Paid")}>Mark paid</button>}{canTransition(config,role,r.status,r.status)&&<button className="ws-button ws-button--secondary" disabled={busy} onClick={()=>setEditor(r)}>Edit</button>}{["Submitted","Approved","Rejected","Cancelled"].filter(x=>x!==r.status&&canTransition(config,role,r.status,x)).map(x=><button className="ws-button ws-button--secondary" key={x} disabled={busy} onClick={()=>changeStatus(r,x)}>{({Submitted:"Submit for review",Approved:"Approve",Rejected:"Reject",Cancelled:"Cancel entry"})[x]}</button>)}</div>
      </article>)}</div>}
    </section>
    {editor&&<Editor key={group+":"+ (editor.id||"new")} group={group} project={project} role={role} existing={editor.id?editor:undefined} onClose={()=>setEditor(null)} onSave={save}/>}
  </div>;
}
