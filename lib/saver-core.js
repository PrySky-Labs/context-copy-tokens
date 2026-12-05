'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const SKIP = new Set(['.git', 'node_modules', 'dist', 'build', 'out', '.next', 'coverage', 'OLD_АРХИВ', '.venv', 'venv']);

function estTokens(bytesOrStr) {
  const len = typeof bytesOrStr === 'number' ? bytesOrStr : Buffer.byteLength(String(bytesOrStr), 'utf8');
  return Math.ceil(len / 3.8);
}

function auditHeavyFiles(rootDir, topN = 15) {
  const root = path.resolve(rootDir || process.cwd());
  const items = [];
  function walk(dir, depth) {
    if (depth > 6 || items.length > 5000) return;
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const ent of entries) {
      if (SKIP.has(ent.name)) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) { walk(full, depth + 1); continue; }
      try {
        const st = fs.statSync(full);
        items.push({ file: path.relative(root, full).replace(/\\/g, '/'), bytes: st.size, tokens: estTokens(st.size) });
      } catch {}
    }
  }
  walk(root, 0);
  items.sort((a, b) => b.tokens - a.tokens);
  const totalTokens = items.reduce((s, x) => s + x.tokens, 0);
  return { root, totalFiles: items.length, totalTokens, topFiles: items.slice(0, topN) };
}

function extractSkeleton(filePath) {
  const full = path.resolve(filePath);
  const raw = fs.readFileSync(full, 'utf8');
  const sigRe = /^\s*(?:export\s+|default\s+|async\s+|public\s+|private\s+|protected\s+|static\s+)*(?:function\s+\w+|class\s+\w+|interface\s+\w+|type\s+\w+|enum\s+\w+|def\s+\w+|fn\s+\w+|func\s+\w+|struct\s+\w+|const\s+\w+\s*=\s*(?:async\s*)?\([^)]*\)\s*=>|module\.exports)/;
  const kept = [];
  for (const line of raw.split(/\r?\n/)) {
    if (sigRe.test(line)) kept.push(line.replace(/\{\s*$/, '{ ... }'));
  }
  const skeleton = kept.join('\n');
  const before = estTokens(raw);
  const after = estTokens(skeleton);
  const savedPct = before > 0 ? Math.round((1 - after / before) * 100) : 0;
  return { file: full, beforeTokens: before, afterTokens: after, savedPct, skeleton };
}

function slimGitDiff(rootDir) {
  const root = path.resolve(rootDir || process.cwd());
  try {
    const out = execFileSync('git', ['diff', '--unified=2', '--', '.', ':!package-lock.json', ':!pnpm-lock.yaml', ':!yarn.lock', ':!*.min.js'], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 4 * 1024 * 1024
    });
    const trimmed = out.slice(0, 48000);
    return { tokens: estTokens(trimmed), diff: trimmed || '(No uncommitted changes)' };
  } catch (e) {
    return { tokens: 0, diff: 'Git diff unavailable: ' + e.message };
  }
}

module.exports = { auditHeavyFiles, extractSkeleton, slimGitDiff };
