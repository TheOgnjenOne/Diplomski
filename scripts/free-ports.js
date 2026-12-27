#!/usr/bin/env node
/**
 * Kills whatever is listening on the app's dev/prod ports before we try to bind them again.
 * A crashed terminal or an old `pnpm prod` left running is the #1 cause of EADDRINUSE here —
 * this makes `pnpm dev` / `pnpm prod` idempotent instead of requiring a manual taskkill first.
 */
const { execSync } = require('node:child_process');

const PORTS = [4501, 4000];

function killWindows(port) {
  let out;
  try {
    out = execSync(`netstat -ano -p tcp | findstr :${port}`, { encoding: 'utf8' });
  } catch {
    return; // nothing listening
  }
  const pids = new Set();
  for (const line of out.split('\n')) {
    const match = line.match(/LISTENING\s+(\d+)\s*$/);
    if (match) pids.add(match[1]);
  }
  for (const pid of pids) {
    try {
      execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
      console.log(`[free-ports] Freed port ${port} (killed PID ${pid}).`);
    } catch {
      // already gone
    }
  }
}

function killUnix(port) {
  let pids;
  try {
    pids = execSync(`lsof -ti tcp:${port}`, { encoding: 'utf8' }).trim();
  } catch {
    return;
  }
  if (!pids) return;
  for (const pid of pids.split('\n')) {
    try {
      execSync(`kill -9 ${pid}`, { stdio: 'ignore' });
      console.log(`[free-ports] Freed port ${port} (killed PID ${pid}).`);
    } catch {
      // already gone
    }
  }
}

for (const port of PORTS) {
  if (process.platform === 'win32') killWindows(port);
  else killUnix(port);
}
