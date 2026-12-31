import { useState } from "react";
import { dateKey, money } from "../../utils/domain.mjs";
import { downloadCsv } from "../../utils/download";
import { reviewProcurement, procurementReviewCsv } from "../../utils/procurementReview.mjs";

function QuoteAssessment({row, value, update, lowest}) {
  const label=row.title+" — "+row.supplier;
  return <fieldset className="bg-procurement__quote">
    <legend>{label}</legend>
    <p>{row.status} · {row.quantity} units · {money(row.rate)}/unit · Valid through {row.validUntil}</p>
    <div className="bg-assistant__grid">
      <label>Additional charges (₹)<input type="number" min="0" step="0.01" value={value.extras??""} onChange={e=>update("extras",e.target.value)} placeholder="Tax, freight, testing"/></label>
      <label>Confirmed delivery date<input type="date" value={value.delivery||""} onChange={e=>update("delivery",e.target.value)}/></label>
    </div>
    <label>Specification evidence reference<input value={value.evidence||""} maxLength={200} onChange={e=>update("evidence",e.target.value)} placeholder="Certificate or technical approval reference"/></label>
    <label className="bg-assistant__forecast-confirm"><input type="checkbox" checked={value.specification===true} onChange={e=>update("specification",e.target.checked)}/> I have verified the same units, grade, specification and quality requirements.</label>
    <p aria-live="polite"><strong>{lowest?"Lowest eligible landed estimate":row.eligible?"Eligible landed estimate":"Review required"}{row.landed!==null?": "+money(row.landed):""}</strong></p>
    {row.reasons.length>0&&<ul>{row.reasons.map(reason=><li key={reason}>{reason}</li>)}</ul>}
  </fieldset>;
}

function RequestReview({records, requestId, projectName}) {
  const [assessments,setAssessments]=useState({});
  const result=reviewProcurement(records,requestId,assessments,dateKey());
  if (!result) return <p role="status">The selected request is no longer available or has invalid data.</p>;
  const update=(id,key,value)=>setAssessments(previous=>({
    ...previous,[id]:{...previous[id],[key]:value,...(key==="specification"?{}:key==="evidence"?{specification:false}:{})}
  }));
  return <>
    <div className="bg-assistant__metrics">
      <div><span>Requested quantity</span><strong>{result.request.quantity} {result.request.unit}</strong></div>
      <div><span>Approved orders</span><strong>{result.ordered??"Review"}</strong></div>
      <div><span>Uncommitted quantity</span><strong>{result.remaining??"Review"}</strong></div>
      <div><span>Eligible quotations</span><strong>{result.eligibleCount}</strong></div>
    </div>
    {result.warnings.map(warning=><p role="status" key={warning}>{warning}</p>)}
    {result.rows.length===0&&<p>No linked quotations. Add supplier quotations in Project → Operations → Procurement.</p>}
    {result.rows.map(row=><QuoteAssessment key={row.id} row={row} value={assessments[row.id]||{}} update={(key,value)=>update(row.id,key,value)} lowest={result.lowestIds.includes(row.id)}/>)}
    {result.rows.length>0&&<button type="button" className="bg-assistant__outline" onClick={()=>downloadCsv("buildgrid-procurement-review.csv",procurementReviewCsv(result,projectName))}>Export procurement review CSV</button>}
  </>;
}

export default function ProcurementReview({records,projectName}) {
  const requests=(records?.request||[]).filter(r=>r.status==="Approved");
  const [selected,setSelected]=useState("");
  const request=requests.find(r=>r.id===selected);
  // Approved record changes or new commitments invalidate session-only confirmations.
  const revision=request?JSON.stringify([request,(records.quote||[]).filter(q=>q.requestId===request.id),(records.order||[]).filter(o=>(records.quote||[]).some(q=>q.id===o.quoteId&&q.requestId===request.id))]):"";
  return <details className="bg-assistant__card">
    <summary>Quality-first procurement review</summary>
    <p>Review approved material requests and linked quotations across the selected project. Only quotes for the full uncommitted quantity, with valid dates, confirmed evidence, delivery and landed costs, are ranked. This is not a certification or permission to order.</p>
    {!requests.length?<p>No approved material requests yet. Create and approve one in Project → Operations → Procurement.</p>:<>
      <label>Approved material request<select value={request?.id||""} onChange={e=>setSelected(e.target.value)}><option value="">Choose a request</option>{requests.map(r=><option key={r.id} value={r.id}>{r.title} — {r.material}</option>)}</select></label>
      {request&&<RequestReview key={revision} records={records} requestId={request.id} projectName={projectName}/>}
      <p>Checks and cost adjustments are kept in this open session only; export a dated review before closing. No inventory, transaction or purchase order is created. Reconfirm prices and technical quality independently.</p>
    </>}
  </details>;
}
