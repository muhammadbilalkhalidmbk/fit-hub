#!/usr/bin/env node
/**
 * Turns an lcov.info file (written by `node --test --test-reporter=lcov`) into a
 * small self-contained HTML coverage report, grouped by folder.
 * Usage: node tools/coverage-html.mjs coverage/lcov.info coverage/index.html
 */
import fs from 'node:fs';
import path from 'node:path';

const [input = 'coverage/lcov.info', output = 'coverage/index.html'] = process.argv.slice(2);

function parse(text) {
  const files = [];
  let current = null;
  for (const line of text.split('\n')) {
    if (line.startsWith('SF:')) current = { file: line.slice(3), found: 0, hit: 0, uncovered: [] };
    else if (line.startsWith('DA:') && current) {
      const [lineNo, count] = line.slice(3).split(',').map(Number);
      current.found += 1;
      if (count > 0) current.hit += 1;
      else current.uncovered.push(lineNo);
    } else if (line === 'end_of_record' && current) {
      files.push(current);
      current = null;
    }
  }
  return files;
}

const pct = (hit, found) => (found ? (hit / found) * 100 : 100);
const colour = (value) => (value >= 80 ? '#2e7d32' : value >= 60 ? '#f9a825' : '#c62828');
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

function ranges(numbers) {
  const out = [];
  for (const n of numbers) {
    const last = out.at(-1);
    if (last && n === last[1] + 1) last[1] = n;
    else out.push([n, n]);
  }
  return out.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(', ');
}

const files = parse(fs.readFileSync(input, 'utf8')).map((f) => ({ ...f, rel: path.relative(process.cwd(), f.file) }));
const groupOf = (rel) => rel.split(path.sep).slice(0, rel.includes(`src${path.sep}`) ? rel.split(path.sep).indexOf('src') + 2 : 2).join('/');
const groups = new Map();
for (const f of files) {
  const key = groupOf(f.rel);
  const g = groups.get(key) ?? { found: 0, hit: 0, files: [] };
  g.found += f.found;
  g.hit += f.hit;
  g.files.push(f);
  groups.set(key, g);
}
const total = files.reduce((a, f) => ({ found: a.found + f.found, hit: a.hit + f.hit }), { found: 0, hit: 0 });

const bar = (value) => `<span class="bar"><span style="width:${value.toFixed(1)}%;background:${colour(value)}"></span></span>`;
const row = (name, found, hit, extra = '', cls = '') => {
  const value = pct(hit, found);
  return `<tr class="${cls}"><td>${esc(name)}</td><td>${bar(value)}</td><td>${value.toFixed(2)}%</td><td>${hit}/${found}</td><td class="un">${extra}</td></tr>`;
};

const body = [...groups.entries()]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([name, g]) => [row(name, g.found, g.hit, '', 'group'), ...g.files.sort((a, b) => a.rel.localeCompare(b.rel)).map((f) => row(`  ${path.basename(f.rel)}`, f.found, f.hit, ranges(f.uncovered)))].join('\n'))
  .join('\n');

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, `<!doctype html><html lang="en"><meta charset="utf-8"><title>FitHub server - coverage report</title>
<style>body{font:14px system-ui,sans-serif;margin:2rem;color:#222}table{border-collapse:collapse;width:100%}td,th{padding:4px 10px;border-bottom:1px solid #eee;text-align:left}
tr.group td{background:#f4f6f8;font-weight:600}.bar{display:inline-block;width:120px;height:10px;background:#eee;border-radius:5px;overflow:hidden}.bar span{display:block;height:100%}
.un{color:#777;font-size:12px}h1{margin-bottom:0}.sum{font-size:28px;font-weight:700;color:${colour(pct(total.hit, total.found))}}</style>
<h1>FitHub server - line coverage</h1><p>Generated ${new Date().toISOString()} from <code>${esc(input)}</code></p>
<p class="sum">${pct(total.hit, total.found).toFixed(2)}% <small>(${total.hit} of ${total.found} lines)</small></p>
<table><tr><th>File / folder</th><th></th><th>Lines</th><th>Hit/Found</th><th>Uncovered lines</th></tr>
${row('All files', total.found, total.hit, '', 'group')}
${body}</table></html>`);
console.log(`Coverage report written to ${output} (${pct(total.hit, total.found).toFixed(2)}% lines)`);
