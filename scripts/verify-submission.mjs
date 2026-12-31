import { existsSync, readFileSync, appendFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
const required = ["AGENTS.md","README.md","CODEX-EVIDENCE.md","docs/ARCHITECTURE.md","docs/DEMO.md"];
for (const path of required) {
  if (!existsSync(path) || !readFileSync(path,"utf8").trim()) throw new Error("Missing submission document: " + path);
}
const manifest = JSON.parse(readFileSync("build/asset-manifest.json","utf8"));
const entries = manifest.entrypoints;
if (!Array.isArray(entries) || !entries.some(p=>p.endsWith(".js")) || !entries.some(p=>p.endsWith(".css"))) throw new Error("Missing JS/CSS build entrypoints");
const rows = entries.map(path => {
  if (!/^static\/[a-zA-Z0-9._/-]+$/.test(path) || path.includes("..")) throw new Error("Unexpected entrypoint: " + path);
  const bytes=readFileSync(resolve("build",path));
  return "| `"+path+"` | "+bytes.length+" | `"+createHash("sha256").update(bytes).digest("hex")+"` |";
});
const info = ["## BuildGrid submission build evidence","Commit: "+(process.env.GITHUB_SHA||"local working tree (not a commit verification)"),"Required documentation present; built entrypoints readable.","","| Asset | Bytes | SHA-256 |","|---|---:|---|",...rows,"","This check does not certify competition eligibility, production auth, or full accessibility."].join("\n")+"\n";
console.log(info);
if(process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,info);
