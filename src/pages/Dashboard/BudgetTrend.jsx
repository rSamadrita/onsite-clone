import { useState } from "react";
import { dateKey, money, transactionTotals } from "../../utils/domain.mjs";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const compact = value => new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(value);

export default function BudgetTrend({ projects, transactions, today }) {
  const currentYear = Number(today.slice(0,4));
  const [year,setYear] = useState(currentYear);
  const years = [...new Set([currentYear, currentYear-1, ...projects.flatMap(p => [p.startDate, ...(transactions[p.id] || []).map(t => t.date || t.createdAt)]).map(d => Number(dateKey(d).slice(0,4))).filter(n => n >= 1900 && n <= 2200)])].sort((a,b)=>b-a);
  const monthly = MONTHS.slice(0, year === currentYear ? Number(today.slice(5,7)) : 12).map((month,i) => {
    const prefix = `${year}-${String(i+1).padStart(2,"0")}`;
    return {month, budget: projects.filter(p => dateKey(p.startDate || "").startsWith(prefix)).reduce((sum,p) => sum + Math.max(0, Number(p.value)||0),0), expense: transactionTotals(projects.flatMap(p => (transactions[p.id]||[]).filter(t=>dateKey(t.date || t.createdAt || "").startsWith(prefix)))).expenses};
  });
  let budget=0,expense=0;
  const points=monthly.map(row=>({month:row.month,budget:budget+=row.budget,expense:expense+=row.expense}));
  const maximum=Math.max(1,budget,expense);
  const step=10 ** Math.floor(Math.log10(maximum/4));
  const max=Math.ceil(maximum/(step*4))*step*4;
  const x=i=>54+i*610/Math.max(1,points.length-1);
  const y=v=>151-v/max*133;
  const line=key=>points.map((point,i)=>`${i?"L":"M"} ${x(i)} ${y(point[key])}`).join(" ");
  return <section className="ws-panel dash-trend">
    <div className="ws-heading"><h2>Budget vs expenses</h2><label className="dash-year"><span className="dash-sr">Year</span><select value={year} onChange={e=>setYear(Number(e.target.value))}>{years.map(n=><option key={n} value={n}>{n===currentYear?"This year":n}</option>)}</select></label></div>
    <div className="dash-legend"><span><i className="dash-dot budget"/> Budget</span><span><i className="dash-dot expense"/> Expenses</span></div>
    <svg viewBox="0 0 690 180" className="dash-line-chart" role="img" aria-label={`Cumulative ${year} budget ${money(budget)}, expenses ${money(expense)}. Monthly figures available below.`}>
      <defs><linearGradient id="budget-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b1221" stopOpacity=".19"/><stop offset="100%" stopColor="#8b1221" stopOpacity=".01"/></linearGradient><linearGradient id="expense-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3157b4" stopOpacity=".24"/><stop offset="100%" stopColor="#3157b4" stopOpacity=".02"/></linearGradient></defs>
      {[0,1,2,3,4].map(i=><g key={i}><line x1="54" x2="664" y1={y(max*i/4)} y2={y(max*i/4)} stroke="#eee9e9"/><text x="45" y={y(max*i/4)+4} textAnchor="end">{compact(max*i/4)}</text></g>)}
      {["budget","expense"].map((key,i)=><g key={key}><path d={`${line(key)} L ${x(points.length-1)} 151 L 54 151 Z`} fill={`url(#${key}-fill)`}/><path d={line(key)} fill="none" stroke={i?"#3157b4":"#8b1221"} strokeWidth="2.4"/>{points.map((p,j)=><circle key={j} cx={x(j)} cy={y(p[key])} r="3.5" fill={i?"#3157b4":"#8b1221"}><title>{p.month}: {money(p[key])}</title></circle>)}</g>)}
      {points.map((p,i)=><text key={p.month} x={x(i)} y="173" textAnchor="middle">{p.month}</text>)}
    </svg>
    <p className="ws-muted dash-chart-caption">Cumulative within year · budget by project start date, expenses by transaction date.</p>
    <details className="dash-chart-data"><summary>Monthly figures</summary><div className="ws-table-wrap"><table className="ws-table"><thead><tr><th>Month</th><th>Budget</th><th>Expenses</th></tr></thead><tbody>{points.map(p=><tr key={p.month}><td>{p.month}</td><td>{money(p.budget)}</td><td>{money(p.expense)}</td></tr>)}</tbody></table></div></details>
  </section>;
}
