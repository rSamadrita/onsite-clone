import { useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useMatch } from "react-router-dom";
import { MdAutoAwesome, MdClose, MdSend, MdSearch, MdCalculate } from "react-icons/md";
import { analyseProject, answerProject, quoteComparison } from "../../utils/projectAnalysis.mjs";
import { money } from "../../utils/domain.mjs";
import { forecastPhase } from "../../utils/phaseForecast.mjs";
import ProcurementReview from "./ProcurementReview";
import "./ProjectAssistant.css";

const shortcuts=["Analyse costs and budget","Where can I save money?","Compare party payments","Review material inventory","Review task progress"];
const EMPTY_LIST=Object.freeze([]);
const EMPTY_MAP=Object.freeze({});
const emptyQuote={quantity:"",current:"",alternative:"",additional:"0"};
const emptyForecast={unit:"",completedQty:"",plannedQty:"",contingency:"0",target:"",confirmed:false};

export default function ProjectAssistant() {
  const projects=useSelector(s=>s.projects?.projects || EMPTY_LIST);
  const parties=useSelector(s=>s.parties?.parties || EMPTY_LIST);
  const transactions=useSelector(s=>s.transactions?.byProject || EMPTY_MAP);
  const materials=useSelector(s=>s.materials?.byProject || EMPTY_MAP);
  const movements=useSelector(s=>s.materials?.movements || EMPTY_MAP);
  const tasks=useSelector(s=>s.tasks?.byProject || EMPTY_MAP);
  const operations=useSelector(s=>s.workspace?.byProject || EMPTY_MAP);
  const route=useMatch("/project/:id");
  const routeId=route?.params.id;
  const [selected,setSelected]=useState("");
  const project=projects.find(p=>String(p.id)===(selected||routeId)) || projects[0];
  const id=project?.id;
  const scopedParties=useMemo(()=>parties.filter(p=>!p.projectId || String(p.projectId)===String(id)),[parties,id]);
  const [open,setOpen]=useState(false);
  const [partyId,setPartyId]=useState("");
  const [from,setFrom]=useState("");
  const [to,setTo]=useState("");
  const [budget,setBudget]=useState("");
  const [phase,setPhase]=useState("Phase 1");
  const [question,setQuestion]=useState("");
  const [messages,setMessages]=useState([]);
  const [cloud,setCloud]=useState(false);
  const [loading,setLoading]=useState(false);
  const [aiError,setAiError]=useState("");
  const aiConfigured=Boolean(process.env.REACT_APP_AI_APPCHECK_SITE_KEY);
  const requestId=useRef(0);
  const [baseline,setBaseline]=useState(null);
  const [quote,setQuote]=useState(emptyQuote);
  const [forecast,setForecast]=useState(emptyForecast);
  const [research,setResearch]=useState("");
  const [region,setRegion]=useState("");
  const trigger=useRef(null);
  const close=useRef(null);
  const feed=useRef(null);
  useEffect(()=>{setSelected("");setPartyId("");setFrom("");setTo("");setBudget("");setMessages([]);setBaseline(null);setForecast(emptyForecast);requestId.current+=1;setLoading(false);setCloud(false);},[routeId]);
  useEffect(()=>{setPartyId("");setFrom("");setTo("");setBudget("");setPhase("Phase 1");setQuestion("");setMessages([]);setBaseline(null);setForecast(emptyForecast);setQuote(emptyQuote);setResearch("");setRegion("");setAiError("");requestId.current+=1;setLoading(false);setCloud(false);},[id]);
  useEffect(()=>{if(open)close.current?.focus();},[open]);
  useEffect(()=>{if(feed.current)feed.current.scrollTop=feed.current.scrollHeight;},[messages]);
  const analysis=useMemo(()=>open?analyseProject({project,parties:scopedParties,transactions:transactions[id]||EMPTY_LIST,materials:materials[id]||EMPTY_LIST,movements:movements[id]||EMPTY_LIST,tasks:tasks[id]||EMPTY_LIST},{from,to,partyId,phaseBudget:budget}):null,[open,project,scopedParties,transactions,materials,movements,tasks,id,from,to,partyId,budget]);
  const comparison=quoteComparison(quote.quantity,quote.current,quote.alternative,quote.additional);
  const projection=from&&to&&forecast.unit.trim()?forecastPhase(analysis,forecast):null;
  const updateForecast=(key,value)=>setForecast(prev=>({...prev,[key]:value,...(key==="confirmed"?{}:{confirmed:false})}));
  const changeProject=e=>{setSelected(e.target.value);setPartyId("");setFrom("");setTo("");setBudget("");setMessages([]);setBaseline(null);setForecast(emptyForecast);requestId.current+=1;setLoading(false);setCloud(false);};
  const dismiss=()=>{setOpen(false);setCloud(false);requestId.current+=1;setLoading(false);trigger.current?.focus();};
  const ask=(q)=>{
    const value=q.trim();
    if(!value||!analysis)return;
    setMessages(previous=>[...previous,{question:value,answer:answerProject(value,analysis),scope:[project.name,phase,from||"Start",to||"Now",scopedParties.find(p=>p.id===partyId)?.name||"All parties"].join(" · ")}]);
    setQuestion("");
  };
  const changeScope=setter=>e=>{setter(e.target.value);setForecast(emptyForecast);setMessages([]);requestId.current+=1;setLoading(false);setCloud(false);};
  const askCloud=async()=>{
    if(!cloud||!analysis||!question.trim()||loading||!aiConfigured)return;
    const q=question.trim(), token=++requestId.current;
    const scope=[project.name,phase,from||"Start",to||"Now"].join(" · ");
    setAiError("");setLoading(true);setCloud(false);setQuestion("");
    try {
      const {askProjectAI}=await import("../../firebase/projectAssistant");
      const answer=await askProjectAI(q,analysis);
      if(token===requestId.current)setMessages(previous=>[...previous,{question:q,answer:"Gemini (not web-verified): "+answer,scope}]);
    } catch {
      if(token===requestId.current)setAiError("Gemini unavailable. Check App Check, AI Logic provisioning and free quota. Local analysis remains available.");
    } finally {if(token===requestId.current)setLoading(false);}
  };
  const researchQuery=[research.trim(),region.trim(),"construction material price specifications manufacturer supplier"].filter(Boolean).join(" ");
  return <>
    <button ref={trigger} type="button" className="bg-assistant-launch" aria-label="Analyse with agent" aria-expanded={open} onClick={()=>open?dismiss():setOpen(true)}><MdAutoAwesome aria-hidden="true"/><span>Analyse with agent</span></button>
    {open&&<aside className="bg-assistant" aria-label="BuildGrid project assistant" onKeyDown={e=>{if(e.key==="Escape")dismiss();}}>
      <header className="bg-assistant__header"><div><h2><MdAutoAwesome aria-hidden="true"/> BuildGrid Insight</h2><p>Project cost intelligence</p></div><button ref={close} type="button" aria-label="Close project assistant" onClick={dismiss}><MdClose aria-hidden="true"/></button></header>
      <div className="bg-assistant__body" ref={feed}>
        {!projects.length?<p>Create a project to start analysing its records.</p>:<>
          <label>Project<select value={id||""} onChange={changeProject}>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label>Party<select value={partyId} onChange={changeScope(setPartyId)}><option value="">All parties</option>{scopedParties.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <div className="bg-assistant__grid"><label>Phase label<input value={phase} onChange={changeScope(setPhase)} maxLength={80}/></label><label>Phase / party budget (₹)<input type="number" min="0" value={budget} onChange={changeScope(setBudget)} placeholder="Optional"/></label><label>From<input type="date" value={from} onChange={changeScope(setFrom)}/></label><label>To<input type="date" value={to} onChange={changeScope(setTo)}/></label></div>
          {!analysis?<p role="alert">Choose a valid date range.</p>:<>
            <div className="bg-assistant__metrics"><div><span>Total outflows</span><strong>{money(analysis.totals.outflow)}</strong></div><div><span>Material purchases</span><strong>{money(analysis.materialSpend)}</strong></div><div><span>Budget variance</span><strong>{analysis.variance===null?"Not set":money(analysis.variance)}</strong></div><div><span>Transactions</span><strong>{analysis.count}</strong></div></div>
            <p className="bg-assistant__hint">Material purchases are included in outflows. Phase labels are date-range filters, not saved project phases. Inventory stock is current.</p>
            <button type="button" className="bg-assistant__outline" onClick={()=>setBaseline({label:phase,from,to,partyId,amount:analysis.totals.outflow,material:analysis.materialSpend})}>Save as comparison baseline</button>
            {baseline&&<div className="bg-assistant__card"><strong>Compare with {baseline.label}</strong><p>Baseline outflow: {money(baseline.amount)} · Current difference: {money(analysis.totals.outflow-baseline.amount)}</p><p>Material purchase difference: {money(analysis.materialSpend-baseline.material)}</p><small>{baseline.partyId!==partyId?"Different party scopes. ":""}Differences are not savings unless scope and quantities are comparable. Baseline is kept for this session.</small><button type="button" onClick={()=>setBaseline(null)}>Clear</button></div>}
            <div className="bg-assistant__shortcuts">{shortcuts.map(q=><button type="button" key={q} onClick={()=>ask(q)}>{q}</button>)}</div>
            <div className="bg-assistant__chat" aria-live="polite">{messages.map((m,i)=><div key={i}><p className="bg-assistant__question">{m.question}</p><div className="bg-assistant__answer"><small>{m.scope}</small><p>{m.answer}</p></div></div>)}</div>
            <details className="bg-assistant__card"><summary><MdCalculate aria-hidden="true"/> Plan next-phase costs</summary>
              <p>Use a completed date range with recorded payments and measured work. Estimate a comparable next phase using the same units and specifications; this is a scenario, not a supplier quote.</p>
              {(!from||!to)&&<p>Choose both From and To dates above to define the completed phase.</p>}
              {partyId&&<p>Party filter is active: this estimate covers only that party's recorded outflows, not the whole project.</p>}
              <label>Comparable work unit<input value={forecast.unit} maxLength={40} placeholder="e.g. square metres of tiling" onChange={e=>updateForecast("unit",e.target.value)}/></label>
              <div className="bg-assistant__grid">{[["completedQty","Completed quantity"],["plannedQty","Next phase quantity"],["contingency","Contingency (%)"],["target","Next phase target (₹)"]].map(([key,label])=><label key={key}>{label}<input type="number" min="0" max={key==="contingency"?100:undefined} step="any" value={forecast[key]} onChange={e=>updateForecast(key,e.target.value)}/></label>)}</div>
              <label className="bg-assistant__forecast-confirm"><input type="checkbox" checked={forecast.confirmed} onChange={e=>updateForecast("confirmed",e.target.checked)}/> I confirm the selected phase is complete and the planned work is comparable in quantity unit, scope and quality requirements.</label>
              {projection?<div aria-live="polite" className="bg-assistant__metrics">
                <div><span>Recorded cost per work unit</span><strong>{money(projection.unitCost)}</strong></div>
                <div><span>Estimated next-phase outflow</span><strong>{money(projection.estimate)}</strong></div>
                <div><span>Material portion before reserve</span><strong>{money(projection.material)}</strong></div>
                <div><span>Contingency reserve</span><strong>{money(projection.reserve)}</strong></div>
              </div>:forecast.confirmed&&<p role="status">Check dates, positive quantities and recorded outflows, and a contingency between 0 and 100%.</p>}
              {projection&&<><p>Base estimate: {money(projection.base)}. {projection.targetGap!==null&&(projection.targetGap<0?"Above target by ":"Below target by ")+money(Math.abs(projection.targetGap))}</p>
                <p><strong>Largest cost drivers to review</strong></p><ul>{projection.drivers.map(d=><li key={d.label}>{d.label}: {d.share}% of baseline · {money(d.projected)} projected before reserve</li>)}</ul>
                <p>Review like-for-like quotations and existing inventory before buying. Recorded cash timing, changed quantities, taxes, labour, specifications and stock can invalidate this estimate. Have structural and quality decisions approved by a qualified engineer.</p></>}
            </details>
            <details className="bg-assistant__card"><summary><MdCalculate aria-hidden="true"/> Compare supplier quotations</summary><p>Use the same quantity, specification and unit. Include delivery, testing, taxes and other differences in the alternative landed cost.</p><div className="bg-assistant__grid">{[["quantity","Quantity"],["current","Current landed unit price (₹)"],["alternative","Alternative unit price (₹)"],["additional","Extra alternative cost (₹)"]].map(([key,label])=><label key={key}>{label}<input type="number" min="0" step="any" value={quote[key]} onChange={e=>setQuote(prev=>({...prev,[key]:e.target.value}))}/></label>)}</div>{comparison&&<p><strong>{comparison.savings>=0?"Potential savings":"Additional cost"}: {money(Math.abs(comparison.savings))} ({Math.abs(comparison.percentage).toFixed(1)}%)</strong><br/>{money(comparison.oldTotal)} → {money(comparison.newTotal)}. Verify specification and supplier quality before buying.</p>}</details>
            <ProcurementReview key={id} records={operations[id]||EMPTY_MAP} projectName={project.name}/>
            <details className="bg-assistant__card"><summary><MdSearch aria-hidden="true"/> Research material prices & quality</summary><p>Open public sources manually. No project records are included in searches. Enter only a generic material and city, not personal or supplier details.</p><label>Material / specification<input value={research} onChange={e=>setResearch(e.target.value)} placeholder="e.g. OPC 53 grade cement"/></label><label>Market / city<input value={region} onChange={e=>setRegion(e.target.value)} placeholder="e.g. Kolkata"/></label>{research.trim()&&<div className="bg-assistant__shortcuts"><a href={"https://www.google.com/search?q="+encodeURIComponent(researchQuery)} target="_blank" rel="noopener noreferrer">Search prices & specifications</a><a href={"https://www.google.com/search?q="+encodeURIComponent(research.trim()+" BIS standard technical datasheet")} target="_blank" rel="noopener noreferrer">Search quality standards</a></div>}<p>Prices and product quality are not verified by BuildGrid. Enter comparable quotations above to estimate savings.</p></details>
          </>}
        </>}
      </div>
      {project&&aiConfigured&&<div className="bg-assistant__cloud"><label><input type="checkbox" checked={cloud} onChange={e=>setCloud(e.target.checked)}/> Share this question and anonymized numeric project summaries with Google Gemini. Free-tier content may be used to improve Google services. Do not include confidential or personal information.</label><button type="button" onClick={askCloud} disabled={!cloud||!question.trim()||loading||!analysis}>{loading?"Asking Gemini…":"Ask Gemini"}</button></div>}
      {aiError&&<p className="bg-assistant__notice" role="alert">{aiError}</p>}
      {project&&<form className="bg-assistant__composer" onSubmit={e=>{e.preventDefault();ask(question);}}><label className="bg-assistant__sr" htmlFor="bg-agent-question">Ask about selected project</label><input id="bg-agent-question" value={question} onChange={e=>setQuestion(e.target.value)} maxLength={500} placeholder="Ask about project costs…"/><button aria-label="Send question" disabled={!question.trim()||!analysis}><MdSend aria-hidden="true"/></button></form>}
    </aside>}
  </>;
}
