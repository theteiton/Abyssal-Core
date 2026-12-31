#!/usr/bin/env node
/**
 * Zero-download TypeScript checker.
 *
 * 1. Looks for any preinstalled `tsc` binary on PATH or nearby project directories
 *    (without ever downloading packages). If found, runs `tsc --noEmit -p tsconfig.json`.
 * 2. Always validates every `.ts` file under `src/` and `tests/unit/` via Node 22's
 *    `stripTypeScriptTypes` and verifies all relative imports resolve on disk.
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { stripTypeScriptTypes } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TARGET_DIRS = [path.join(ROOT, 'src'), path.join(ROOT, 'tests', 'unit')];

function findLocalTsc() {
  const whichCmd = process.platform === 'win32' ? 'where' : 'which';
  try {
    const out = execFileSync(whichCmd, ['tsc'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (out) return { cmd: out.split(/\r?\n/)[0], args: [] };
  } catch {
    // Not on PATH
  }

  const candidates = [
    path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'),
    path.join(ROOT, '..', 'node_modules', 'typescript', 'bin', 'tsc'),
  ];

  const appData = process.env.APPDATA;
  if (appData) {
    candidates.push(path.join(appData, 'npm', 'node_modules', 'typescript', 'bin', 'tsc'));
  }

  // Shallow scan of sibling projects under home/parent without deep traversal
  const scanRoots = [path.dirname(ROOT), os.homedir()];
  for (const base of scanRoots) {
    if (!fs.existsSync(base)) continue;
    try {
      for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
        if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
        candidates.push(path.join(base, entry.name, 'node_modules', 'typescript', 'bin', 'tsc'));
      }
    } catch {
      // Ignore unreadable directories
    }
  }

  for (const c of candidates) {
    if (fs.existsSync(c)) {
      return { cmd: process.execPath, args: [c] };
    }
  }
  return null;
}

function walkTs(dir) {
  if (!fs.existsSync(dir)) return [];
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walkTs(full));
    else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) files.push(full);
  }
  return files;
}

function checkImportsAndSyntax() {
  const files = TARGET_DIRS.flatMap(walkTs);
  const errors = [];
  const importRe = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"](\.[^'"]+)['"]/g;

  for (const file of files) {
    const rel = path.relative(ROOT, file);
    const code = fs.readFileSync(file, 'utf8');
    try {
      stripTypeScriptTypes(code, { mode: 'strip', sourceUrl: rel });
    } catch (err) {
      errors.push(`${rel}: syntax/erasable-TS error: ${err.message}`);
      continue;
    }

    let match;
    while ((match = importRe.exec(code)) !== null) {
      const spec = match[1];
      const resolved = path.resolve(path.dirname(file), spec);
      if (!fs.existsSync(resolved)) {
        errors.push(`${rel}: unresolved relative import '${spec}' -> ${path.relative(ROOT, resolved)}`);
      }
    }
  }

  if (errors.length > 0) {
    for (const e of errors) console.error(`[typecheck] ERROR ${e}`);
    process.exit(1);
  }
  console.log(`[typecheck] syntax & import check passed (${files.length} TS files)`);
}

checkImportsAndSyntax();

const localTsc = findLocalTsc();
if (localTsc) {
  console.log(`[typecheck] found local tsc (${localTsc.cmd} ${localTsc.args.join(' ')}); running strict check...`);
  const res = spawnSync(localTsc.cmd, [...localTsc.args, '--noEmit', '-p', path.join(ROOT, 'tsconfig.json')], {
    stdio: 'inherit',
  });
  process.exit(res.status ?? 1);
} else {
  console.log('[typecheck] no local tsc found on this machine (skipped download by design); Node 22 strip + import checks passed.');
}
