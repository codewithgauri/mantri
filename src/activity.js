const fs = require('fs');
const { listTranscriptFiles, subagentType } = require('./usage');

// Claude Code appends to a session log while it works, so a recent write means the agent is busy.
const ACTIVE_WINDOW_MS = 60_000;
const HEAD_BYTES = 64 * 1024;
const agentByFile = new Map();

async function mainSessionAgent(file) {
  const handle = await fs.promises.open(file, 'r');
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(HEAD_BYTES), 0, HEAD_BYTES, 0);
    return buffer.toString('utf8', 0, bytesRead).match(/"agentSetting":"([^"]+)"/)?.[1] || '';
  } finally {
    await handle.close();
  }
}

async function agentFor({ file, isSubagent }) {
  if (!agentByFile.has(file)) {
    agentByFile.set(file, isSubagent ? await subagentType(file) : await mainSessionAgent(file));
  }
  return agentByFile.get(file);
}

async function activeAgents(projectDir, agentNames) {
  const now = Date.now();
  const active = new Set();
  for (const transcript of await listTranscriptFiles(projectDir)) {
    const stat = await fs.promises.stat(transcript.file).catch(() => null);
    if (!stat || now - stat.mtimeMs > ACTIVE_WINDOW_MS) continue;
    const agent = await agentFor(transcript).catch(() => '');
    if (agentNames.includes(agent)) active.add(agent);
  }
  return [...active];
}

module.exports = { activeAgents };
