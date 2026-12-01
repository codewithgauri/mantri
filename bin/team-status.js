#!/usr/bin/env node
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { scanWorkspace } = require('../src/scan');

const SKIPPED_DIRS = new Set(['node_modules', '.git', 'build', 'dist', '.dart_tool', '.gradle', 'Pods', 'venv', '.venv', '__pycache__']);
const SCAN_DEPTH = 3;

function git(dir, args) {
  try {
    return execFileSync('git', ['--no-optional-locks', '-C', dir, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
}

function repoStatus(folder) {
  const [date = '', subject = ''] = git(folder.path, ['log', '-1', '--format=%cs%x09%s']).split('\t');
  return {
    folder: folder.name,
    branch: git(folder.path, ['rev-parse', '--abbrev-ref', 'HEAD']),
    uncommitted: git(folder.path, ['status', '--porcelain']).split('\n').filter(Boolean).length,
    date,
    subject,
  };
}

function newestFile(dir, depth = 0) {
  let newest = { mtimeMs: 0, file: '' };
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (depth >= SCAN_DEPTH || SKIPPED_DIRS.has(entry.name)) continue;
      const inner = newestFile(full, depth + 1);
      if (inner.mtimeMs > newest.mtimeMs) newest = inner;
    } else if (entry.isFile()) {
      const { mtimeMs } = fs.statSync(full);
      if (mtimeMs > newest.mtimeMs) newest = { mtimeMs, file: full };
    }
  }
  return newest;
}

// Folders without git: show the most recently changed file instead of the last commit.
function folderStatus(folder) {
  const { mtimeMs, file } = newestFile(folder.path);
  return {
    folder: folder.name,
    branch: 'no git',
    uncommitted: '-',
    date: mtimeMs ? new Date(mtimeMs).toISOString().slice(0, 10) : '',
    subject: file ? `changed ${path.relative(folder.path, file)}` : '',
  };
}

const ws = scanWorkspace(path.resolve(process.argv[2] || process.cwd()));
const nickname = (name) => ws.agents.find((agent) => agent.name === name)?.nickname || name;

const rows = ws.folders
  .map((folder) => ({
    owner: folder.owners.map(nickname).join(', ') || 'no owner',
    ...(folder.isRepo ? repoStatus(folder) : folderStatus(folder)),
  }))
  .sort((a, b) => b.date.localeCompare(a.date));

console.log(['owner', 'folder', 'branch', 'uncommitted', 'last_change_date', 'last_change'].join('\t'));
for (const row of rows) {
  console.log([row.owner, row.folder, row.branch, row.uncommitted, row.date, row.subject].join('\t'));
}
