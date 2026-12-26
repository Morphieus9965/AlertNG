/**
 * Codemod: wraps every legacy API route in the shared secureApi layer
 * (rate limits + security headers + graceful 429/500), and stops 500s from
 * leaking vendor error messages. Re-runnable: skips already-hardened files.
 */
import fs from 'fs';
import path from 'path';

const API_DIR = path.resolve('api');
const SKIP = new Set(['db-client.js', 'db-wake.js', '_security.js', '_shared.js']);

// Per-endpoint budgets for abuse-prone public mutation paths.
const OVERRIDE = {
  'otp.js': { limitByMethod: { POST: 6 }, windowByMethod: { POST: 600000 } },
  'subscribe.js': { limitByMethod: { POST: 6 }, windowByMethod: { POST: 600000 } },
  'contact.js': { limitByMethod: { POST: 5 }, windowByMethod: { POST: 600000 } },
  'donations.js': { limitByMethod: { POST: 10 }, windowByMethod: { POST: 600000 } },
  'chat.js': { limitByMethod: { POST: 60 } },
  'community-chat.js': { limitByMethod: { POST: 60 } },
  'chat-groups.js': { limitByMethod: { POST: 45 } },
};

const DEFAULT_LIMITS = { GET: 60, POST: 12, PUT: 20, DELETE: 10 };

function detectMethods(src) {
  const found = new Set();
  for (const m of src.matchAll(/req\.method\s*={2,3}\s*'([A-Z]+)'/g)) found.add(m[1]);
  for (const m of src.matchAll(/req\.method\s*!==?\s*'([A-Z]+)'/g)) found.add(m[1]);
  if (!found.size) found.add('GET');
  return [...found].sort();
}

let changed = 0;
const report = [];

for (const file of fs.readdirSync(API_DIR)) {
  if (!file.endsWith('.js') || SKIP.has(file) || file.startsWith('_')) continue;
  const fp = path.join(API_DIR, file);
  let src = fs.readFileSync(fp, 'utf8');
  if (src.includes("'./_security.js'") || src.includes('"_security.js"')) {
    report.push(`skip (already hardened): ${file}`);
    continue;
  }

  const methods = detectMethods(src);
  const scope = file.replace(/\.js$/, '');

  // 1) import the security layer after the last top-of-file import block
  if (!/import[\s\S]*?from\s+'\./.test(src) && !src.startsWith('import ')) {
    src = `import { secureApi } from './_security.js';\n` + src;
  } else {
    const lastImport = src.lastIndexOf("';");
    const lineEnd = src.indexOf('\n', lastImport);
    src = src.slice(0, lineEnd + 1) + `import { secureApi } from './_security.js';\n` + src.slice(lineEnd + 1);
  }

  // 2) unwrap default export into a named handler
  const patterns = [
    [/export\s+default\s+async\s+function\s+handler\s*\(/, 'async function handler('],
    [/export\s+default\s+function\s+handler\s*\(/, 'async function handler('],
  ];
  let unwrapped = false;
  for (const [re, rep] of patterns) {
    if (re.test(src)) {
      src = src.replace(re, rep);
      unwrapped = true;
      break;
    }
  }
  if (!unwrapped) {
    report.push(`SKIP (unexpected export shape): ${file}`);
    continue;
  }

  // 3) stop 500s from leaking internals
  src = src.replace(/res\.status\(500\)\.json\(\{\s*error:\s*err\.message\s*\}\)/g,
    "res.status(500).json({ error: 'Internal server error' })");
  src = src.replace(/res\.status\(500\)\.json\(\{\s*error:\s*String\(err(?:\.message)?\)\s*\}\)/g,
    "res.status(500).json({ error: 'Internal server error' })");

  // 4) append the hardened export
  const ov = OVERRIDE[file];
  const limits = ov?.limitByMethod || Object.fromEntries(methods.map((m) => [m, DEFAULT_LIMITS[m] ?? 20]));
  const cfg = { methods, scope, ipCeiling: 300, limitByMethod: limits, ...(ov?.windowByMethod ? { windowByMethod: ov.windowByMethod } : {}) };
  src += `\nexport default secureApi(handler, ${JSON.stringify(cfg, null, 2).replace(/"([A-Z]+)":/g, '$1:')});\n`;

  fs.writeFileSync(fp, src);
  changed++;
  report.push(`hardened: ${file}  methods=[${methods.join(',')}] limits=${JSON.stringify(limits)}`);
}

// syntax check every file we touched
const { execFileSync } = await import('child_process');
for (const file of fs.readdirSync(API_DIR)) {
  if (!file.endsWith('.js')) continue;
  try {
    execFileSync(process.execPath, ['--check', path.join(API_DIR, file)]);
  } catch (e) {
    report.push(`SYNTAX FAIL: ${file}\n${String(e.stderr || e.message).slice(0, 400)}`);
  }
}

console.log(`changed: ${changed}`);
console.log(report.join('\n'));
