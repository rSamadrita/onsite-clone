// Read-only procurement decision support; no orders, payments or quality certifications.
const finite = value => typeof value === "number" && Number.isFinite(value);
const validAmount = value => finite(value) && value >= 0 && value <= 1e12;
const positive = value => validAmount(value) && value > 0;
const isDay = value => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
};
const round = (value, digits=2) => Number(value.toFixed(digits));
const quantityEqual = (a,b) => Math.abs(a-b) < 1e-8;
const array = value => Array.isArray(value) ? value : [];

export function reviewProcurement(records, requestId, assessments={}, asOf) {
  if (!isDay(asOf)) return null;
  const request = array(records?.request).find(item=>item.id===requestId && item.status==="Approved");
  if (!request || !positive(request.quantity) || !isDay(request.needed)) return null;
  const quotes = array(records.quote).filter(item=>item.requestId===request.id);
  const quoteIds = new Set(quotes.map(item=>item.id));
  const approvedOrders = array(records.order).filter(item=>item.status==="Approved" && quoteIds.has(item.quoteId));
  const validOrders = approvedOrders.every(order=>positive(order.quantity));
  const ordered = validOrders ? round(approvedOrders.reduce((sum,order)=>sum+order.quantity,0),8) : null;
  const remaining = ordered===null || !finite(ordered) ? null : round(Math.max(0,request.quantity-ordered),8);
  const warnings=[];
  if (remaining===null) warnings.push("Approved order quantities could not be reconciled.");
  if (ordered!==null && ordered>request.quantity) warnings.push("Approved orders exceed the request; review commitments before buying.");
  if (request.needed<asOf) warnings.push("Requirement date has passed; confirm a revised delivery plan.");
  if (remaining===0) warnings.push("No uncommitted quantity remains. Do not duplicate an existing order.");
  const rows=quotes.map(quote=>{
    const check=Object.hasOwn(assessments,quote.id)?assessments[quote.id]:{};
    const reasons=[];
    if (quote.status!=="Approved") reasons.push("Quotation not approved");
    if (!isDay(quote.validUntil) || quote.validUntil<asOf) reasons.push("Expired or invalid validity date");
    if (!isDay(quote.date) || quote.date>asOf || (isDay(quote.validUntil)&&quote.date>quote.validUntil)) reasons.push("Invalid or future quotation date");
    if (remaining===null || remaining===0) reasons.push("No confirmed uncommitted demand");
    else if (!positive(quote.quantity) || !quantityEqual(quote.quantity,remaining)) reasons.push("Quote must match remaining quantity exactly");
    if (!positive(quote.rate)) reasons.push("Invalid unit price");
    // Empty is unknown, never an implicit zero. Costs include taxes, freight and testing.
    const extras = typeof check?.extras==="string" && check.extras.trim()!=="" ? Number(check.extras) : check?.extras;
    if (!validAmount(extras)) reasons.push("Enter all additional charges (zero only if none)");
    const evidence = typeof check?.evidence==="string" ? check.evidence.trim() : "";
    if (check?.specification!==true || !evidence) reasons.push("Confirm same grade/specification and evidence reference");
    if (!isDay(check?.delivery) || check.delivery<asOf || check.delivery>request.needed) reasons.push("Confirm delivery by the required date");
    const total = positive(quote.quantity) && positive(quote.rate) && validAmount(extras) ? quote.quantity * quote.rate + extras : null;
    const landed = total!==null && finite(total) && total<=Number.MAX_SAFE_INTEGER/100 ? round(total) : null;
    if (landed===null) reasons.push("Landed cost unavailable or exceeds supported range");
    return {id:quote.id,supplier:quote.supplier,title:quote.title,status:quote.status,quantity:quote.quantity,rate:quote.rate,validUntil:quote.validUntil,delivery:check?.delivery||"",evidence,extras:validAmount(extras)?extras:null,landed,reasons,eligible:reasons.length===0};
  }).sort((a,b)=>Number(b.eligible)-Number(a.eligible)||(a.eligible&&b.eligible?a.landed-b.landed:0)||String(a.supplier).localeCompare(String(b.supplier))||String(a.id).localeCompare(String(b.id)));
  const eligible=rows.filter(row=>row.eligible);
  const best=eligible[0]?.landed??null;
  return {request,asOf,ordered,remaining,warnings,rows,eligibleCount:eligible.length,
    lowestIds:best===null?[]:eligible.filter(row=>row.landed===best).map(row=>row.id)};
}

export function procurementReviewCsv(result, projectName) {
  if (!result) return [];
  return [
    ["BuildGrid procurement review","User-entered evidence; not a purchase order or certification"],
    ["Project",projectName],["Request",result.request.title],["Material",result.request.material],["Unit",result.request.unit],
    ["Review date",result.asOf],["Required date",result.request.needed],["Requested quantity",result.request.quantity],["Approved order quantity",result.ordered],
    ["Uncommitted quantity",result.remaining],["Warnings",result.warnings.join("; ")],
    ["Supplier","Quote","Approval","Quote quantity","Unit price INR","Additional charges INR","Landed cost INR","Valid through","Delivery date","Specification evidence (user-entered)","Review status","Reason"],
    ...result.rows.map(r=>[r.supplier,r.title,r.status,r.quantity,r.rate,r.extras,r.landed,r.validUntil,r.delivery,r.evidence,
      r.eligible?(result.lowestIds.includes(r.id)?"Lowest eligible estimate":"Eligible estimate"):"Review required",r.reasons.join("; ")])
  ];
}
