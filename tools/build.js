// Inlines src/data.js and src/engine.js into src/template.html, producing the single-file page.
// Usage: node tools/build.js
const fs = require('fs');
const path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
// The template is a page body; as a standalone file it needs its own doctype, charset and viewport.
const SKELETON = [
  '<!doctype html>',
  '<html lang="en">',
  '<meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  '',
].join('\n');
const html = SKELETON + src('template.html').replace('/*DATA*/', () => src('data.js')).replace('/*ENGINE*/', () => src('engine.js'));
const out = path.join(__dirname, '..', 'engineer-router.html');
fs.writeFileSync(out, html);

// syntax-check each inline script
let ok = true;
[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m, i) => {
  try { new Function(m[1]); } catch (e) { ok = false; console.error(`script ${i}: ${e.message}`); }
});
console.log(ok ? `wrote ${out}` : 'build has syntax errors');
process.exitCode = ok ? 0 : 1;
