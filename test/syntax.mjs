// Every script the site ships must parse: one syntax error stops the whole page from loading.
import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import vm from "node:vm";
const bad = [];
for (const f of readdirSync("public").filter((f) => f.endsWith(".js"))) {
  try { execFileSync(process.execPath, ["--check", "public/" + f], { stdio: "pipe" }); }
  catch (e) { bad.push(f + ": " + String(e.stderr || e.message).split("\n").slice(0, 5).join(" ")); }
}
const html = readFileSync("public/index.html", "utf8");
let n = 0;
for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi)) {
  if (/type=["']?(module|application\/(ld\+)?json|text\/template)/i.test(m[1])) continue;
  n++;
  try { new vm.Script(m[2], { filename: "index.html#script" + n }); }
  catch (e) { bad.push("index.html inline script " + n + ": " + e.message); }
}
if (bad.length) { console.error("syntax errors:\n" + bad.join("\n")); process.exit(1); }
console.log("syntax ok: public/*.js and " + n + " inline scripts");
