const fs = require('fs');
const path = require('path');
const readline = require('readline');

const OTHER = '';
const cache = new Map();

function emptyTotals() {
  return { input: 0, cacheWrite: 0, cacheRead: 0, output: 0, sessions: 0, lastUsed: '' };
}

function addUsage(totals, usage, timestamp) {
  totals.input += usage.input_tokens || 0;
  totals.cacheWrite += usage.cache_creation_input_tokens || 0;
  totals.cacheRead += usage.cache_read_input_tokens || 0;
  totals.output += usage.output_tokens || 0;
  if (timestamp > totals.lastUsed) totals.lastUsed = timestamp;
}

// One reply is logged as several lines sharing a message id, each repeating the same usage, so keep one per id.
async function readTranscript(file, startAgent) {
  const replies = new Map();
  let agent = startAgent;
  const lines = readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity });
  for await (const line of lines) {
    if (line.includes('"agent-setting"')) {
      try { agent = JSON.parse(line).agentSetting || startAgent; } catch { /* skip partial line */ }
      continue;
    }
    if (!line.includes('"usage"') || !line.includes('"assistant"')) continue;
    try {
      const record = JSON.parse(line);
      const id = record.message?.id;
      if (record.type === 'assistant' && id && record.message.usage) {
        replies.set(id, { agent, usage: record.message.usage, timestamp: record.timestamp || '' });
      }
    } catch { /* skip partial line */ }
  }

  const byAgent = new Map();
  for (const { agent: name, usage, timestamp } of replies.values()) {
    if (!byAgent.has(name)) byAgent.set(name, emptyTotals());
    addUsage(byAgent.get(name), usage, timestamp);
  }
  return byAgent;
}

async function cachedTranscript(file, startAgent) {
  const stat = await fs.promises.stat(file);
  const key = `${stat.size}:${stat.mtimeMs}:${startAgent}`;
  const hit = cache.get(file);
  if (hit?.key === key) return hit.byAgent;
  const byAgent = await readTranscript(file, startAgent);
  cache.set(file, { key, byAgent });
  return byAgent;
}

async function subagentType(transcript) {
  try {
    const meta = JSON.parse(await fs.promises.readFile(transcript.replace(/\.jsonl$/, '.meta.json'), 'utf8'));
    return meta.agentType || OTHER;
  } catch {
    return OTHER;
  }
}

// Main session logs sit in the project dir; subagent logs in <session>/subagents/ next to a .meta.json.
async function listTranscriptFiles(projectDir) {
  const entries = await fs.promises.readdir(projectDir, { withFileTypes: true }).catch(() => []);
  const transcripts = [];
  for (const entry of entries) {
    const full = path.join(projectDir, entry.name);
    if (entry.isFile() && entry.name.endsWith('.jsonl')) transcripts.push({ file: full, isSubagent: false });
    if (!entry.isDirectory()) continue;
    const subDir = path.join(full, 'subagents');
    const subFiles = await fs.promises.readdir(subDir).catch(() => []);
    for (const name of subFiles.filter((f) => f.endsWith('.jsonl'))) {
      transcripts.push({ file: path.join(subDir, name), isSubagent: true });
    }
  }
  return transcripts;
}

// Token totals per agent name for every session in the project; plain sessions and built-in subagents go under OTHER.
async function usageByAgent(projectDir, agentNames) {
  const totals = new Map([...agentNames, OTHER].map((name) => [name, emptyTotals()]));
  for (const { file, isSubagent } of await listTranscriptFiles(projectDir)) {
    const byAgent = await cachedTranscript(file, isSubagent ? await subagentType(file) : OTHER);
    for (const [name, part] of byAgent) {
      const target = totals.get(agentNames.includes(name) ? name : OTHER);
      target.input += part.input;
      target.cacheWrite += part.cacheWrite;
      target.cacheRead += part.cacheRead;
      target.output += part.output;
      target.sessions += 1;
      if (part.lastUsed > target.lastUsed) target.lastUsed = part.lastUsed;
    }
  }
  return totals;
}

module.exports = { usageByAgent, listTranscriptFiles, subagentType, OTHER };
