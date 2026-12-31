import fs from "fs";
import path from "path";
import { BRAND } from "../components/Layout/Brand";
const css = fs.readFileSync(path.join(process.cwd(),"src/styles/colorful.css"),"utf8");
function luminance(color) {
  const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255)
    .map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
  return rgb[0]*0.2126+rgb[1]*0.7152+rgb[2]*0.0722;
}
const contrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
const token=name=>css.match(new RegExp(name+":(#[0-9a-f]{6})","i"))[1];
test("BuildGrid brand and exact primary colour",()=>{
  expect(BRAND).toBe("BuildGrid");
  expect(token("--on-primary")).toBe("#8b1221");
});
test.each([
  ["primary on white","--on-primary","#ffffff"],
  ["primary on cream","--on-primary","#fff8e8"],
  ["secondary on cream","--on-secondary","#fff8e8"],
  ["teal on cream","--on-teal","#fff8e8"],
  ["muted text on cream","--on-muted","#fff8e8"],
  ["body text on cream","--on-ink","#fff8e8"],
  ["header light endpoint","--on-primary-hover","#fff8e8"],
  ["header gold accent","--on-primary-deep","#e2c48d"],
  ["search placeholder","--on-primary-deep","#f4d5db"],
])("%s meets AA normal text contrast",(_,name,bg)=>expect(contrast(token(name),bg)).toBeGreaterThanOrEqual(4.5));
test.each([["white","#ffffff"],["cream","#fff8e8"],["recessed cream","#f7edda"]])("control boundary on %s meets non-text contrast",(_,bg)=>expect(contrast(token("--on-control-border"),bg)).toBeGreaterThanOrEqual(3));
test.each(["#3e4f98","#674291","#2a6b3e","#99471c","#516073","#82530e","#11675c","#8b1221"])("semantic tone %s supports white labels",tone=>expect(contrast(tone,"#ffffff")).toBeGreaterThanOrEqual(4.5));

test("commercial theme retains the brand and uses neutral page, cards and borders",()=>{
  expect(token("--cv-page-bg")).toBe("#f5f6f8");
  expect(token("--cv-card-bg")).toBe("#ffffff");
  expect(token("--on-card-border")).toBe("#e2e5ea");
  expect(token("--on-primary")).toBe("#8b1221");
});
test.each(["--on-primary","--on-secondary","--on-teal","--on-ink","--on-muted"])("%s is readable on the neutral workspace",name=>{
  expect(contrast(token(name),"#f5f6f8")).toBeGreaterThanOrEqual(4.5);
  expect(contrast(token(name),"#ffffff")).toBeGreaterThanOrEqual(4.5);
});
test("functional borders remain visible on white and gray surfaces",()=>{
  expect(contrast(token("--on-control-border"),"#f5f6f8")).toBeGreaterThanOrEqual(3);
  expect(contrast(token("--on-control-border"),"#ffffff")).toBeGreaterThanOrEqual(3);
});
