#!/usr/bin/env node
'use strict';
const core = require('../lib/saver-core');
const SERVER_INFO = { name: 'context-copy-tokens', version: '1.1.11' };
const TOOLS = [
  {
    name: 'token_saver_audit',
    description: 'Audit a workspace folder locally to rank the top token-heavy files and total estimated prompt tokens.',
    inputSchema: { type: 'object', properties: { directory: { type: 'string' }, limit: { type: 'number' } }, additionalProperties: false }
  },
  {
    name: 'token_saver_skeleton',
    description: 'Extract a compact signature/API skeleton of a large source file (functions, classes, types, exports) saving 70-85% of context tokens.',
    inputSchema: { type: 'object', properties: { filePath: { type: 'string', description: 'Path to source file.' } }, required: ['filePath'], additionalProperties: false }
  },
  {
    name: 'token_saver_slim_diff',
    description: 'Generate a compact git diff excluding lockfiles and minified bundles with token estimate.',
    inputSchema: { type: 'object', properties: { directory: { type: 'string' } }, additionalProperties: false }
  }
];
async function callTool(name, args) {
  if (name === 'token_saver_audit') {
    const r = core.auditHeavyFiles(args.directory || process.cwd(), args.limit || 15);
    const lines = ['=== Token Saver Workspace Audit (' + r.totalFiles + ' files, ~' + r.totalTokens + ' tokens) ==='];
    for (const f of r.topFiles) lines.push('- ~' + f.tokens + ' tok | ' + f.file + ' (' + Math.round(f.bytes / 1024 * 10) / 10 + ' KB)');
    return lines.join('\n');
  }
  if (name === 'token_saver_skeleton') {
    const r = core.extractSkeleton(args.filePath);
    return '=== Skeleton (' + r.beforeTokens + ' -> ' + r.afterTokens + ' tok, saved ' + r.savedPct + '%) ===\n' + r.skeleton;
  }
  if (name === 'token_saver_slim_diff') {
    const r = core.slimGitDiff(args.directory || process.cwd());
    return '=== Slim Git Diff (~' + r.tokens + ' tok) ===\n' + r.diff;
  }
  throw new Error('Unknown tool: ' + name);
}


let rawBuf = Buffer.alloc(0);
let useContentLength = null;

function sendFrame(obj) {
  const json = JSON.stringify(obj);
  if (useContentLength) {
    const byteLen = Buffer.byteLength(json, 'utf8');
    process.stdout.write('Content-Length: ' + byteLen + '\r\n\r\n' + json);
  } else {
    process.stdout.write(json + '\n');
  }
}

async function handleRpc(msg) {
  if (!msg || typeof msg !== 'object') return;
  const { id, method, params } = msg;
  if (method === 'notifications/initialized' || id === undefined) return;
  try {
    if (method === 'initialize') {
      return sendFrame({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: (params && params.protocolVersion) || '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO
        }
      });
    }
    if (method === 'ping') return sendFrame({ jsonrpc: '2.0', id, result: {} });
    if (method === 'tools/list') return sendFrame({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    if (method === 'tools/call') {
      const tName = params && params.name;
      const tArgs = (params && params.arguments) || {};
      const outText = await callTool(tName, tArgs);
      return sendFrame({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: String(outText) }] }
      });
    }
    sendFrame({ jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found: ' + method } });
  } catch (err) {
    sendFrame({
      jsonrpc: '2.0',
      id,
      result: { content: [{ type: 'text', text: 'Error: ' + (err && err.message ? err.message : String(err)) }], isError: true }
    });
  }
}

process.stdin.on('data', (chunk) => {
  rawBuf = Buffer.concat([rawBuf, chunk]);
  while (rawBuf.length > 0) {
    const headStr = rawBuf.slice(0, Math.min(rawBuf.length, 128)).toString('utf8');
    if (/^Content-Length:/i.test(headStr)) {
      if (useContentLength === null) useContentLength = true;
      const sep = rawBuf.indexOf('\r\n\r\n');
      if (sep < 0) break;
      const m = rawBuf.slice(0, sep).toString('utf8').match(/Content-Length:\s*(\d+)/i);
      if (!m) { rawBuf = Buffer.alloc(0); break; }
      const len = parseInt(m[1], 10);
      if (rawBuf.length < sep + 4 + len) break;
      const body = rawBuf.slice(sep + 4, sep + 4 + len).toString('utf8');
      rawBuf = rawBuf.slice(sep + 4 + len);
      try { handleRpc(JSON.parse(body)); } catch {}
    } else {
      if (useContentLength === null) useContentLength = false;
      const nl = rawBuf.indexOf('\n');
      if (nl < 0) break;
      const line = rawBuf.slice(0, nl).toString('utf8').trim();
      rawBuf = rawBuf.slice(nl + 1);
      if (line) { try { handleRpc(JSON.parse(line)); } catch {} }
    }
  }
});
