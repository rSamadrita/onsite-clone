import { filterByDate, money, OUTFLOW_TYPES, transactionTotals, taskProgress } from "./domain.mjs";

const sum = (rows) => rows.reduce((total, row) => total + Math.max(0, Number(row.amount) || 0), 0);
const rank = (rows, key) => {
  const groups = new Map();
  rows.forEach(row => {
    const label = key(row);
    groups.set(label, (groups.get(label) || 0) + Math.max(0, Number(row.amount) || 0));
  });
  return [...groups].map(([label, amount]) => ({label, amount})).sort((a,b) => b.amount-a.amount);
};
export function analyseProject({project, parties=[], transactions=[], materials=[], movements=[], tasks=[]}, {from="",to="",partyId="",phaseBudget=null}={}) {
  if (!project || (from && to && from > to)) return null;
  const scoped = filterByDate(transactions, from, to).filter(t => !partyId || t.partyId === partyId);
  const outgoing = scoped.filter(t => OUTFLOW_TYPES.includes(t.type));
  const totals = transactionTotals(scoped);
  const materialSpend = sum(scoped.filter(t => t.type === "Material Purchase"));
  const byCategory = rank(outgoing, r => r.type);
  const byParty = rank(outgoing, r => parties.find(p => p.id === r.partyId)?.name || "Unassigned party");
  const budget = phaseBudget !== null && phaseBudget !== "" && Number.isFinite(Number(phaseBudget)) && Number(phaseBudget)>=0
    ? Number(phaseBudget) : (!from && !to && !partyId && Number(project.value)>0 ? Number(project.value) : null);
  const inventory = materials.map(m => {
    const logs = filterByDate(movements.filter(r=>r.materialId===m.id),from,to);
    const movementQty = types => logs.filter(r=>types.includes(r.type)).reduce((n,r)=>n+Math.max(0,Number(r.quantity)||0),0);
    return {name:m.name,unit:m.unit,stock:Number(m.inStock)||0,received:movementQty(["Purchased","Received"]),used:movementQty(["Used","Subcontractor issue"]),transferred:movementQty(["Transfer"])};
  });
  const duplicateGroups = new Map();
  outgoing.forEach(r=>{
    const key=JSON.stringify([r.date,r.type,Number(r.amount),r.partyId||"",(r.note||"").trim().toLowerCase()]);
    duplicateGroups.set(key,(duplicateGroups.get(key)||0)+1);
  });
  return { totals, count:scoped.length, materialSpend, byCategory, byParty, budget, variance:budget===null?null:budget-totals.outflow, inventory, taskProgress:taskProgress(tasks), taskCount:tasks.length, duplicates:[...duplicateGroups.values()].reduce((n,c)=>n+Math.max(0,c-1),0), unassigned:sum(outgoing.filter(r=>!r.partyId)), partyFiltered:Boolean(partyId) };
}

export function quoteComparison(quantity, current, alternative, additional = 0) {
  if ([quantity,current,alternative,additional].some(x=>x==="" || x===null || !Number.isFinite(Number(x)) || Number(x)<0) || Number(quantity)<=0 || Number(current)<=0 || Number(alternative)<=0) return null;
  const oldTotal=Number(quantity)*Number(current);
  const newTotal=Number(quantity)*Number(alternative)+Number(additional);
  return {oldTotal,newTotal,savings:oldTotal-newTotal,percentage:100*(oldTotal-newTotal)/oldTotal};
}

export function answerProject(question, a) {
  if(!a) return "Choose a project and a valid date range first.";
  const q=question.toLowerCase();
  const budget=a.budget===null?"No comparable budget entered for this selection. Enter a phase budget to calculate a variance.":`${money(a.budget)} budget • ${money(Math.abs(a.variance))} ${a.variance<0?"over budget":"remaining"} against recorded cash outflows.`;
  const category=a.byCategory.slice(0,5).map(x=>`${x.label}: ${money(x.amount)}`).join("\n")||"No outflows recorded.";
  const party=a.byParty.slice(0,5).map(x=>`${x.label}: ${money(x.amount)}`).join("\n")||"No party payments recorded.";
  const inventory=a.inventory.slice(0,12).map(x=>`${x.name}: ${x.stock} ${x.unit} currently in stock; ${x.received} received/purchased, ${x.used} used/issued, ${x.transferred} transferred in selected dates.`).join("\n")||"No inventory recorded.";
  const scope=a.partyFiltered?" Inventory is project-wide; movements have no party link.":"";
  const savings=`Review the largest outgoing category and obtain three like-for-like delivered quotations before ordering. Check existing stock against the next phase quantities and avoid duplicate purchases. ${a.duplicates?`Review ${a.duplicates} potentially duplicate entries; matching entries are not proof of duplication.`:"No identical outflow entries detected."} ${a.unassigned?`Associate ${money(a.unassigned)} of unassigned outflows with the correct party where possible.`:""} Compare unit, grade, certification, transport, tax, warranty and wastage. Never change structural materials, specifications or load-bearing designs without engineer approval. No verified market prices or product quality evidence are available here.`;
  if (/inventory|stock|wast|material|purchase/.test(q)) return `Material purchase transactions: ${money(a.materialSpend)} (already included in total outflows; not added again).\n${inventory}\n${scope}\nInventory quantities are not costed per unit; do not infer unit rates from unrelated transactions.\n${savings}`;
  if (/party|supplier|vendor|contractor|payment/.test(q)) return `Outgoing amounts by party:\n${party}\nThese are payments, not quality ratings or like-for-like supplier prices.\n${savings}`;
  if (/task|progress|delay|schedule/.test(q)) return `${a.taskProgress}% of ${a.taskCount} project tasks completed. Task completion is not physical progress or a validated schedule forecast. Review upcoming tasks and procurement lead times.`;
  if (/budget|over|expense|transaction|cost|spend|sav(e|ing)|money|compare|phase|cheaper|extra|analysis|analyse|summary/.test(q)) return `Recorded outflows: ${money(a.totals.outflow)} across ${a.count} transaction records. Recorded expenses: ${money(a.totals.expenses)}. Material purchases: ${money(a.materialSpend)} (subset, not additional).\n${budget}\n\nOutflows by category:\n${category}\n\n${savings}`;
  return "Local analysis supports cost and budget, phase spending, inventory, supplier payments, and task progress. Ask about one of those topics, or enable the optional Gemini mode once configured. I won't invent an answer.";
}
