const { escapeHtml } = require('./html');
const { OTHER } = require('./usage');

function formatTokens(count) {
  if (count >= 1e9) return `${(count / 1e9).toFixed(1)}B`;
  if (count >= 1e6) return `${(count / 1e6).toFixed(1)}M`;
  if (count >= 1e3) return `${(count / 1e3).toFixed(1)}k`;
  return String(count);
}

function timeAgo(iso) {
  if (!iso) return 'never';
  const minutes = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`;
}

const totalTokens = (t) => t.input + t.cacheWrite + t.cacheRead + t.output;
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function usageLine(totals) {
  if (!totals?.sessions) return '<div class="usage">No sessions yet</div>';
  return `<div class="usage">${formatTokens(totalTokens(totals))} tokens · ${formatTokens(totals.output)} out · ${plural(totals.sessions, 'session')} · ${timeAgo(totals.lastUsed)}</div>`;
}

function usageRow(label, sublabel, totals) {
  return `<tr>
      <th scope="row">${escapeHtml(label)}<span>${escapeHtml(sublabel)}</span></th>
      <td>${totals.sessions}</td>
      <td>${formatTokens(totals.input + totals.cacheWrite)}</td>
      <td>${formatTokens(totals.cacheRead)}</td>
      <td>${formatTokens(totals.output)}</td>
      <td><strong>${formatTokens(totalTokens(totals))}</strong></td>
      <td>${timeAgo(totals.lastUsed)}</td>
    </tr>`;
}

function usageSection(ws, usage) {
  const team = ws.agents
    .map((agent) => ({ agent, totals: usage.get(agent.name) }))
    .sort((a, b) => totalTokens(b.totals) - totalTokens(a.totals));
  return `
    <section class="usage-section">
      <div class="section-head">
        <h2>Token usage (all time)</h2>
        <button data-action="refresh">Refresh</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th scope="col">Agent</th><th scope="col">Sessions</th><th scope="col">Input</th><th scope="col">Cache read</th><th scope="col">Output</th><th scope="col">Total</th><th scope="col">Last used</th></tr></thead>
          <tbody>
            ${team.map(({ agent, totals }) => usageRow(agent.nickname, agent.name, totals)).join('')}
            ${usageRow('Everything else', 'plain claude sessions, built-in subagents', usage.get(OTHER))}
          </tbody>
        </table>
      </div>
      <p class="note">From Claude Code's session logs for this workspace. Input includes cache writes; cache reads are re-used context and cost much less than fresh input.</p>
    </section>`;
}

module.exports = { usageLine, usageSection };
