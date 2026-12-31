import { existsSync, readFileSync, appendFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { resolve } from "node:path";

const required=["AGENTS.md","README.md","CODEX-EVIDENCE.md","docs/ARCHITECTURE.md","docs/DEMO.md","docs/ENGINEERING-REVIEW.md","docs/CODEX-SESSION-LOG.md"];
for (const path of required) if (!existsSync(path)||!readFileSync(path,"utf8").trim()) throw new Error("Missing submission document: "+path);
const manifest=JSON.parse(readFileSync("build/asset-manifest.json","utf8"));
const entries=manifest.entrypoints;
if(!Array.isArray(entries)||!entries.some(p=>p.endsWith(".js"))||!entries.some(p=>p.endsWith(".css"))) throw new Error("Missing JS/CSS build entrypoints");
const prefix="/onsite-clone/";
const paths=new Set(Object.values(manifest.files).map(url=>{
  if(typeof url!=="string"||!url.startsWith(prefix)) throw new Error("Invalid manifest URL: "+url);
  return url.slice(prefix.length);
}));
const html=readFileSync("build/index.html","utf8");
for(const entry of entries){
  if(!paths.has(entry)||!html.includes(prefix+entry)) throw new Error("Entrypoint not linked from index: "+entry);
}
let size=0;
const rows=[];
for (const path of paths) {
  if(!/^[a-zA-Z0-9._/-]+$/.test(path)||path.includes("..")||path.startsWith("/")) throw new Error("Unexpected asset path: "+path);
  const bytes=readFileSync(resolve("build",path));
  if(!bytes.length) throw new Error("Empty manifest asset: "+path);
  if(!/\.(js|css)$/.test(path))continue;
  const gzip=gzipSync(bytes).length;
  size+=gzip;
  const limit=entries.includes(path)?path.endsWith(".css")?25*1024:175*1024:250*1024;
  if(gzip>limit) throw new Error("Performance budget exceeded: "+path+" (gzip "+gzip+" > "+limit+")");
  rows.push("| `"+path+"` | "+bytes.length+" | "+gzip+" | `"+createHash("sha256").update(bytes).digest("hex")+"` |");
}
if(size>450*1024) throw new Error("Total JS/CSS gzip budget exceeded: "+size);
const info=["## BuildGrid submission build evidence","Commit: "+(process.env.GITHUB_SHA||"local working tree (not a commit verification)"),"Required documentation present; all manifest assets readable; entrypoints linked; JS/CSS gzip budgets passed.","Total gzip JS/CSS bytes: "+size+" / "+450*1024,"","| Asset | Bytes | Gzip bytes | SHA-256 |","|---|---:|---:|---|",...rows,"","Size check is not a real-device load-time or Core Web Vitals measurement. This check does not certify competition eligibility, production auth or full accessibility."].join("\n")+"\n";
console.log(info);
if(process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,info);
