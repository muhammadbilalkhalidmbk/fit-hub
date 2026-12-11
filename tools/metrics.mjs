#!/usr/bin/env node
/**
 * Static code metrics for the FitHub server (no external dependencies).
 *
 * Checkstyle, PMD and SpotBugs are Java tools, so for a Node.js project this
 * script measures the same kinds of things directly from the source:
 *
 *   - style warnings   : long functions (> 30 lines), magic numbers, console.* logging
 *   - bug-prone code   : empty catch handlers, unused imports
 *   - longest function : in lines
 *   - duplicated code  : regions of 4+ identical significant lines
 *
 * Usage: node tools/metrics.mjs [--json] [dir]
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.argv.find((a, i) => i > 1 && !a.startsWith('--')) ?? 'server/src');
const AS_JSON = process.argv.includes('--json');
const MAX_FUNCTION_LINES = 30;
const DUPLICATE_WINDOW = 4;
const ALLOWED_NUMBERS = new Set(['0', '1', '2', '-1']);
const SKIP_DIRS = new Set(['seed', 'node_modules', 'test']);

function listFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return SKIP_DIRS.has(entry.name) ? [] : listFiles(full);
    return entry.name.endsWith('.js') ? [full] : [];
  });
}

/** Removes comments and blanks out string/regex contents while keeping line numbers intact. */
export function strip(source) {
  let out = '';
  let i = 0;
  let lastSignificant = '';
  const regexAllowedAfter = new Set(['', '(', ',', '=', ':', '[', '!', '&', '|', '?', '{', '}', ';', '+', '-', '*', '%', '<', '>', '~', '^']);
  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];
    if (ch === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') i += 1;
    } else if (ch === '/' && next === '*') {
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') out += '\n';
        i += 1;
      }
      i += 2;
    } else if (ch === '"' || ch === "'" || ch === '`') {
      out += ch;
      i += 1;
      while (i < source.length && source[i] !== ch) {
        if (source[i] === '\\') i += 1;
        if (ch === '`' && source[i] === '$' && source[i + 1] === '{') {
          // keep code inside ${ ... } so identifiers used in templates still count as used
          let depth = 0;
          out += '$';
          i += 1;
          do {
            if (source[i] === '{') depth += 1;
            if (source[i] === '}') depth -= 1;
            out += source[i];
            i += 1;
          } while (i < source.length && depth > 0);
          continue;
        }
        if (source[i] === '\n') out += '\n';
        i += 1;
      }
      out += ch;
      i += 1;
      lastSignificant = ch;
    } else if (ch === '/' && (regexAllowedAfter.has(lastSignificant) || /(?:^|[^\w$.])(?:return|typeof|case|throw|else|do|in|of|void|delete|new)\s*$/.test(out))) {
      out += '/';
      i += 1;
      let inClass = false;
      while (i < source.length && (source[i] !== '/' || inClass)) {
        if (source[i] === '\\') i += 1;
        else if (source[i] === '[') inClass = true;
        else if (source[i] === ']') inClass = false;
        i += 1;
      }
      out += '/';
      i += 1;
      while (/[a-z]/.test(source[i] ?? '')) i += 1;
      lastSignificant = '/';
    } else {
      out += ch;
      if (!/\s/.test(ch)) lastSignificant = ch;
      i += 1;
    }
  }
  return out;
}

const FUNCTION_START = [
  /(?:^|[\s;(,=])(?:async\s+)?function\b\s*\*?\s*([\w$]*)\s*\([^)]*\)\s*\{/g,
  /(?:^|[\s;(,])(?:async\s*)?(?:\([^()]*\)|[\w$]+)\s*=>\s*\{/g,
  /^\s*(?:async\s+)?(?:static\s+)?([\w$]+)\s*\([^()]*\)\s*\{/gm,
];
const NOT_FUNCTIONS = new Set(['if', 'for', 'while', 'switch', 'catch', 'function', 'return']);

/** Finds every function body and returns { name, startLine, lines }. */
export function findFunctions(clean) {
  const found = new Map();
  for (const pattern of FUNCTION_START) {
    for (const match of clean.matchAll(pattern)) {
      if (NOT_FUNCTIONS.has(match[1])) continue;
      const open = match.index + match[0].length - 1;
      let depth = 0;
      let end = open;
      for (; end < clean.length; end += 1) {
        if (clean[end] === '{') depth += 1;
        else if (clean[end] === '}') {
          depth -= 1;
          if (depth === 0) break;
        }
      }
      const startLine = clean.slice(0, open).split('\n').length;
      const endLine = clean.slice(0, end).split('\n').length;
      found.set(open, { name: match[1] || '(anonymous)', startLine, lines: endLine - startLine + 1 });
    }
  }
  return [...found.values()];
}

function magicNumbers(clean) {
  const hits = [];
  clean.split('\n').forEach((line, index) => {
    if (/^\s*(export\s+)?const\s+[A-Z][A-Z0-9_]*\s*=/.test(line)) return; // named constant
    if (/^\s*import\b/.test(line)) return;
    for (const m of line.matchAll(/(?<![\w.$])-?\d+(?:\.\d+)?(?![\w.])/g)) {
      if (!ALLOWED_NUMBERS.has(m[0])) hits.push({ line: index + 1, value: m[0] });
    }
  });
  return hits;
}

function emptyCatches(original) {
  const pattern = /catch\s*(?:\([^)]*\))?\s*\{\s*(?:\/\/[^\n]*\s*|\/\*[\s\S]*?\*\/\s*)*\}|\.catch\(\s*\(\s*\w*\s*\)\s*=>\s*\{\s*\}\s*\)/g;
  return [...original.matchAll(pattern)].length;
}

function unusedImports(clean) {
  let count = 0;
  for (const m of clean.matchAll(/^import\s+(?:([\w$]+)\s*,?\s*)?(?:\{([^}]*)\})?\s*(?:\*\s+as\s+([\w$]+))?\s*from/gm)) {
    const names = [m[1], m[3], ...(m[2] ?? '').split(',').map((s) => s.split(/\s+as\s+/).pop().trim())].filter(Boolean);
    for (const name of names) {
      const uses = clean.match(new RegExp(`(?<![\\w$])(?<![^.]\\.)${name.replace('$', '\\$')}(?![\\w$])`, 'g')) ?? [];
      if (uses.length < 2) count += 1;
    }
  }
  return count;
}

function duplicatedRegions(filesWithLines) {
  const windows = new Map();
  for (const { file, lines } of filesWithLines) {
    for (let i = 0; i + DUPLICATE_WINDOW <= lines.length; i += 1) {
      const key = lines.slice(i, i + DUPLICATE_WINDOW).map((l) => l.text).join('\n');
      if (!windows.has(key)) windows.set(key, []);
      windows.get(key).push({ file, start: i });
    }
  }
  const marked = new Map();
  for (const places of windows.values()) {
    if (places.length < 2) continue;
    for (const { file, start } of places) {
      if (!marked.has(file)) marked.set(file, new Set());
      for (let k = 0; k < DUPLICATE_WINDOW; k += 1) marked.get(file).add(start + k);
    }
  }
  let regions = 0;
  let lines = 0;
  for (const set of marked.values()) {
    const sorted = [...set].sort((a, b) => a - b);
    lines += sorted.length;
    sorted.forEach((n, idx) => {
      if (idx === 0 || n !== sorted[idx - 1] + 1) regions += 1;
    });
  }
  return { regions: Math.ceil(regions / 2), lines };
}

const significant = (clean) =>
  clean
    .split('\n')
    .map((text) => text.replace(/\s+/g, ' ').trim())
    .filter((text) => text && !/^[})\];,]*$/.test(text) && !text.startsWith('import ') && !text.startsWith('} from'))
    .map((text) => ({ text }));

export function measure(root = ROOT) {
  const files = listFiles(root);
  const result = { files: files.length, linesOfCode: 0, functions: 0, longFunctions: [], longest: { lines: 0 }, magicNumbers: 0, consoleCalls: 0, emptyCatches: 0, unusedImports: 0 };
  const forDuplicates = [];

  for (const file of files) {
    const original = fs.readFileSync(file, 'utf8');
    const clean = strip(original);
    const rel = path.relative(process.cwd(), file);
    result.linesOfCode += clean.split('\n').filter((l) => l.trim()).length;

    const functions = findFunctions(clean);
    result.functions += functions.length;
    for (const fn of functions) {
      if (fn.lines > MAX_FUNCTION_LINES) result.longFunctions.push({ file: rel, ...fn });
      if (fn.lines > result.longest.lines) result.longest = { file: rel, ...fn };
    }
    if (!/[\\/](validators|models|config)[\\/]/.test(rel)) result.magicNumbers += magicNumbers(clean).length; // schemas are declarative
    result.consoleCalls += (clean.match(/\bconsole\.\w+/g) ?? []).length;
    result.emptyCatches += emptyCatches(original);
    result.unusedImports += unusedImports(clean);
    forDuplicates.push({ file: rel, lines: significant(clean) });
  }

  result.duplicates = duplicatedRegions(forDuplicates);
  result.styleWarnings = result.longFunctions.length + result.magicNumbers + result.consoleCalls;
  result.bugProneFindings = result.emptyCatches + result.unusedImports;
  return result;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = measure();
  if (AS_JSON) {
    console.log(JSON.stringify(r, null, 2));
  } else {
    console.log(`Files: ${r.files}   Lines of code: ${r.linesOfCode}   Functions: ${r.functions}`);
    console.log(`Style warnings (long functions + magic numbers + console.*): ${r.styleWarnings}`);
    console.log(`  long functions (>${MAX_FUNCTION_LINES} lines): ${r.longFunctions.length}`);
    console.log(`  magic numbers: ${r.magicNumbers}`);
    console.log(`  console.* calls: ${r.consoleCalls}`);
    console.log(`Bug-prone findings (empty catch + unused imports): ${r.bugProneFindings}`);
    console.log(`  empty catch handlers: ${r.emptyCatches}`);
    console.log(`  unused imports: ${r.unusedImports}`);
    console.log(`Longest function: ${r.longest.lines} lines (${r.longest.name} in ${r.longest.file}:${r.longest.startLine})`);
    console.log(`Duplicated regions (>=${DUPLICATE_WINDOW} lines): ${r.duplicates.regions} (${r.duplicates.lines} lines)`);
    for (const fn of r.longFunctions) console.log(`  - ${fn.lines} lines: ${fn.name} (${fn.file}:${fn.startLine})`);
  }
}
