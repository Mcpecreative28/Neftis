import fs from "fs";
import { execSync } from "child_process";
import postcss from "postcss";
const ls = p => execSync(`git ls-files ${p}`).toString().trim().split("\n");
const src = ls("app components lib").filter(f => /\.(tsx?|jsx?)$/.test(f)).map(f => fs.readFileSync(f, "utf8")).join("\n");
const words = new Set(src.match(/[A-Za-z0-9_-]+/g));
const prefixes = [...src.matchAll(/([A-Za-z][A-Za-z0-9_-]*[-_])\$\{/g)].map(m => m[1]);
const used = c => words.has(c) || prefixes.some(p => c.startsWith(p));
for (const f of ls("app components").filter(f => f.endsWith(".css"))) {
  const css = fs.readFileSync(f, "utf8");
  const root = postcss.parse(css);
  root.walkRules(r => {
    if (r.parent.name?.includes("keyframes")) return;
    const keep = r.selectors.filter(s => (s.replace(/:(not|has|is|where)\([^)]*\)/g, "").replace(/\[[^\]]*\]/g, "").match(/\.[A-Za-z_][\w-]*/g) || []).every(c => used(c.slice(1))));
    if (!keep.length) r.remove();
    else if (keep.length < r.selectors.length) r.selectors = keep;
  });
  root.walkAtRules(x => { if (x.nodes && !x.nodes.length) x.remove(); });
  const out = root.toString();
  if (out !== css) fs.writeFileSync(f, out);
}
