const crypto = require('crypto');
const vscode = require('vscode');
const { scanWorkspace, projectDirFor } = require('./scan');
const { startClaude } = require('./terminal');
const { critter, critterSvg } = require('./critter');
const { lookDialog, lookCss, LOOK_SCRIPT, avatarButton, isValidLook } = require('./lookPicker');
const { escapeHtml } = require('./html');
const { usageByAgent } = require('./usage');
const { activeAgents } = require('./activity');
const { setFrontmatterField } = require('./agentFile');
const { usageLine, usageSection } = require('./usageView');

const SLOT = 150;
const SCALE = 7;
const LEAD_SCALE = 9;
const LEAD_TOP = 30;
const TEAM_TOP = 220;
const CHART_HEIGHT = 330;
const FILE_ICON = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M4 1.5h5.5L13 5v9.5H4z"/><path d="M9.5 1.5V5H13"/><path d="M6 8.5h5M6 11h5"/></svg>';

const ACTIVITY_POLL_MS = 4000;
const MODEL_OPTIONS = ['inherit', 'fable', 'opus', 'sonnet', 'haiku'];
const EFFORT_OPTIONS = ['', 'low', 'medium', 'high', 'xhigh', 'max'];

let panel = null;
let boardRoot = null;
let boardAgents = [];

function chartNode(agent, centerX, top, scale) {
  const labelY = top + 8 * scale + 22;
  return `<g class="node" data-agent="${escapeHtml(agent.name)}" data-action="startAgent" data-name="${escapeHtml(agent.name)}" role="button" tabindex="0" aria-label="Talk to ${escapeHtml(agent.nickname)}">
      <title>Talk to ${escapeHtml(agent.nickname)}${agent.remote ? ' (phone)' : ''}</title>
      <g class="dancer">${critter({ color: agent.color, isLead: agent.isLead, avatar: agent.avatar, x: centerX - 6 * scale, y: top, scale })}</g>
      <text x="${centerX}" y="${labelY}" class="nick">${escapeHtml(agent.nickname)}</text>
      <text x="${centerX}" y="${labelY + 18}" class="role">${escapeHtml(agent.name)}</text>
    </g>`;
}

function orgChart(ws) {
  const team = ws.agents.filter((agent) => !agent.isLead);
  if (!ws.lead || !team.length) return '';
  const width = Math.max(team.length, 2) * SLOT;
  const leadX = width / 2;
  const teamX = (index) => SLOT / 2 + index * SLOT;
  const lines = team.map((_, index) =>
    `<line x1="${leadX}" y1="${LEAD_TOP + 8 * LEAD_SCALE + 50}" x2="${teamX(index)}" y2="${TEAM_TOP - 22}"/>`);
  return `
    <svg class="chart" viewBox="0 0 ${width} ${CHART_HEIGHT}" role="img" aria-label="${escapeHtml(ws.lead.nickname)} leads ${team.length} teammates">
      <g class="links">${lines.join('')}</g>
      ${chartNode(ws.lead, leadX, LEAD_TOP, LEAD_SCALE)}
      ${team.map((agent, index) => chartNode(agent, teamX(index), TEAM_TOP, SCALE)).join('')}
    </svg>`;
}

function chip(label, title, warn = false) {
  return `<li class="chip${warn ? ' warn' : ''}" title="${escapeHtml(title)}">${label}</li>`;
}

function folderChip(ws, agent, folder) {
  const info = ws.folders.find((f) => f.name === folder);
  const missing = agent.missingFolders.includes(folder);
  const marker = info?.claudeMd ? ' <span class="marker" title="Has its own CLAUDE.md">md</span>' : '';
  return chip(`${escapeHtml(folder)}${marker}`, missing ? 'Folder not found in this workspace' : info?.path || folder, missing);
}

function cardChips(ws, agent) {
  if (agent.isLead) {
    return `<h3>Hands work to</h3>
      <ul class="chips">${ws.agents.filter((a) => !a.isLead).map((a) => chip(escapeHtml(a.nickname), a.name)).join('')}</ul>`;
  }
  const chips = agent.folders.map((folder) => folderChip(ws, agent, folder)).join('');
  return `<h3>Home folders</h3>
    <ul class="chips">${chips || chip('none: works across the workspace', 'No ## Home folders section')}</ul>`;
}

function settingSelect(agent, setting, options, current) {
  const values = options.includes(current) ? options : [current, ...options];
  const label = (value) => value || 'default';
  return `<label>${setting === 'model' ? 'Model' : 'Effort'}
      <select data-setting="${setting}" data-name="${escapeHtml(agent.name)}">
        ${values.map((value) => `<option value="${escapeHtml(value)}"${value === current ? ' selected' : ''}>${escapeHtml(label(value))}</option>`).join('')}
      </select>
    </label>`;
}

function tuneRow(agent) {
  return `<div class="tune">
      ${settingSelect(agent, 'model', MODEL_OPTIONS, agent.model)}
      ${settingSelect(agent, 'effort', EFFORT_OPTIONS, agent.effort)}
    </div>`;
}

function agentCard(ws, agent, usage) {
  return `
    <article class="card${agent.isLead ? ' lead' : ''}" id="card-${escapeHtml(agent.name)}" data-agent="${escapeHtml(agent.name)}">
      <header>
        ${avatarButton(agent, critterSvg(agent))}
        <div class="who">
          <h2>${escapeHtml(agent.nickname)}</h2>
          <div class="id">${escapeHtml(agent.name)}</div>
        </div>
        <span class="working-pill">working</span>
        ${agent.isLead ? '<span class="badge">lead</span>' : ''}
        <button class="icon" data-action="openAgent" data-name="${escapeHtml(agent.name)}" title="Open agent file" aria-label="Open agent file">${FILE_ICON}</button>
      </header>
      ${usageLine(usage.get(agent.name))}
      ${tuneRow(agent)}
      <p>${escapeHtml(agent.description) || '<em>No description</em>'}</p>
      ${cardChips(ws, agent)}
      <footer>
        <button class="primary" data-action="startAgent" data-name="${escapeHtml(agent.name)}">Talk to ${escapeHtml(agent.nickname)}${agent.remote ? ' · phone' : ''}</button>
      </footer>
    </article>`;
}

function unownedSection(ws) {
  const unowned = ws.folders.filter((folder) => !folder.owners.length);
  if (!unowned.length) return '';
  return `
    <section>
      <h2>Folders without an owner</h2>
      <ul class="chips">${unowned.map((f) => chip(escapeHtml(f.name), f.path, true)).join('')}</ul>
    </section>`;
}

function summary(ws) {
  const owned = ws.folders.filter((folder) => folder.owners.length).length;
  const team = ws.lead
    ? `Led by ${escapeHtml(ws.lead.nickname)} · ${ws.agents.length - 1} teammates`
    : `${ws.agents.length} agents`;
  return `${team} · ${owned}/${ws.folders.length} folders owned · ${ws.memory.files.length} memory notes`;
}

function renderHtml(ws, usage) {
  const nonce = crypto.randomBytes(16).toString('base64');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(ws.name)} team</title>
<style nonce="${nonce}">
  body { font-family: var(--vscode-font-family); color: var(--vscode-foreground); background: var(--vscode-editor-background); padding: 20px 24px; }
  .top { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; justify-content: space-between; margin-bottom: 12px; }
  .top h1 { margin: 0; font-size: 1.5em; }
  .meta { color: var(--vscode-descriptionForeground); margin-top: 4px; }
  .chart { display: block; width: 100%; max-width: 1100px; margin: 8px auto 28px; }
  .chart .links line { stroke: var(--vscode-descriptionForeground); stroke-width: 2.5; stroke-dasharray: 8 7; opacity: 0.7; }
  .chart text { text-anchor: middle; fill: var(--vscode-foreground); }
  .chart .nick { font-size: 17px; font-weight: 600; }
  .chart .role { font-size: 12px; fill: var(--vscode-descriptionForeground); }
  .chart .node { cursor: pointer; outline: none; }
  .chart .node:hover .nick, .chart .node:focus-visible .nick { text-decoration: underline; }
  .chart .node:hover .dancer, .chart .node:focus-visible .dancer { filter: brightness(1.15) drop-shadow(0 0 4px var(--vscode-focusBorder)); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
  .card { border: 1px solid var(--vscode-panel-border); border-radius: 6px; padding: 14px; display: flex; flex-direction: column; background: var(--vscode-sideBar-background); scroll-margin-top: 16px; }
  .card:target { outline: 2px solid var(--vscode-focusBorder); }
  .card.lead { border-color: #f2c14e; }
  .card header { display: flex; align-items: center; gap: 10px; }
  .who { flex: 1; min-width: 0; }
  .card h2 { margin: 0; font-size: 1.1em; }
  .id { color: var(--vscode-descriptionForeground); font-size: 0.85em; }
  .card p { color: var(--vscode-descriptionForeground); margin: 10px 0 12px; line-height: 1.4; }
  h3 { font-size: 0.8em; text-transform: uppercase; letter-spacing: 0.05em; color: var(--vscode-descriptionForeground); margin: 0 0 6px; }
  .chips { list-style: none; padding: 0; margin: 0 0 12px; display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { padding: 2px 8px; border-radius: 10px; background: var(--vscode-badge-background); color: var(--vscode-badge-foreground); font-size: 0.9em; }
  .chip.warn { background: var(--vscode-inputValidation-warningBackground); color: var(--vscode-foreground); border: 1px solid var(--vscode-inputValidation-warningBorder); }
  .marker { opacity: 0.7; font-size: 0.8em; }
  .badge { font-size: 0.8em; padding: 1px 6px; border-radius: 4px; border: 1px solid var(--vscode-panel-border); color: var(--vscode-descriptionForeground); }
  .card footer { margin-top: auto; display: flex; gap: 8px; flex-wrap: wrap; }
  button { font: inherit; padding: 4px 10px; border-radius: 3px; border: 1px solid var(--vscode-button-border, transparent); cursor: pointer; background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); }
  button:hover { background: var(--vscode-button-secondaryHoverBackground); }
  button.primary { background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
  button.primary:hover { background: var(--vscode-button-hoverBackground); }
  button.icon { display: inline-flex; padding: 4px; border: none; background: transparent; color: var(--vscode-descriptionForeground); }
  button.icon:hover { background: var(--vscode-toolbar-hoverBackground); color: var(--vscode-foreground); }
  section { margin-top: 24px; }
  section h2 { font-size: 1em; }
  .usage { margin-top: 8px; font-size: 0.85em; color: var(--vscode-descriptionForeground); font-variant-numeric: tabular-nums; }
  .section-head { display: flex; align-items: center; gap: 12px; }
  .section-head h2 { margin: 0; }
  .table-wrap { overflow-x: auto; margin-top: 10px; }
  table { border-collapse: collapse; width: 100%; font-variant-numeric: tabular-nums; }
  th, td { padding: 6px 10px; border-bottom: 1px solid var(--vscode-panel-border); text-align: right; white-space: nowrap; }
  th:first-child { text-align: left; }
  thead th { font-size: 0.8em; text-transform: uppercase; letter-spacing: 0.05em; color: var(--vscode-descriptionForeground); font-weight: 600; }
  tbody th { font-weight: 600; }
  tbody th span { margin-left: 8px; font-weight: normal; font-size: 0.85em; color: var(--vscode-descriptionForeground); }
  .note { font-size: 0.85em; color: var(--vscode-descriptionForeground); }
  .tune { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 8px; font-size: 0.85em; color: var(--vscode-descriptionForeground); }
  .tune label { display: inline-flex; align-items: center; gap: 6px; }
  .tune select { font: inherit; padding: 1px 4px; color: var(--vscode-dropdown-foreground); background: var(--vscode-dropdown-background); border: 1px solid var(--vscode-dropdown-border, var(--vscode-panel-border)); border-radius: 3px; }
  .dancer { transform-box: fill-box; transform-origin: 50% 100%; }
  .working .dancer { animation: dance 0.8s steps(1, end) infinite; }
  .working .nick { fill: #3fb950; }
  .working-pill { display: none; font-size: 0.75em; padding: 1px 6px; border-radius: 8px; background: #3fb95033; color: #3fb950; border: 1px solid #3fb950; }
  .working .working-pill { display: inline-block; }
  @keyframes dance {
    0% { transform: translateY(-8%) rotate(-8deg); }
    25% { transform: translateY(0) rotate(0); }
    50% { transform: translateY(-8%) rotate(8deg); }
    75% { transform: translateY(0) scaleX(-1); }
  }
  @media (prefers-reduced-motion: reduce) { .working .dancer { animation: none; } }
  ${lookCss()}
</style>
</head>
<body>
  <div class="top">
    <div>
      <h1>${escapeHtml(ws.name)} team</h1>
      <div class="meta">${summary(ws)}</div>
    </div>
    <div>
      <button data-action="newAgent">+ New agent</button>
      ${ws.claudeMd ? '<button data-action="openClaudeMd">Open CLAUDE.md</button>' : ''}
      <button class="primary" data-action="startLead">${ws.lead ? `Talk to ${escapeHtml(ws.lead.nickname)} (lead)${ws.lead.remote ? ' · phone' : ''}` : 'Start lead session'}</button>
    </div>
  </div>
  ${orgChart(ws)}
  <div class="grid">${ws.agents.map((agent) => agentCard(ws, agent, usage)).join('') || '<p>No agents in .claude/agents yet.</p>'}</div>
  ${unownedSection(ws)}
  ${usageSection(ws, usage)}
  ${lookDialog()}
<script nonce="${nonce}">
  const vscode = acquireVsCodeApi();
  ${LOOK_SCRIPT}
  document.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action], .node[data-action]');
    if (button) vscode.postMessage({ action: button.dataset.action, name: button.dataset.name });
  });
  document.addEventListener('keydown', (event) => {
    const node = event.target.closest('.node[data-action]');
    if (node && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      vscode.postMessage({ action: node.dataset.action, name: node.dataset.name });
    }
  });
  document.addEventListener('change', (event) => {
    const select = event.target.closest('select[data-setting]');
    if (select) vscode.postMessage({ action: 'setSetting', name: select.dataset.name, setting: select.dataset.setting, value: select.value });
  });
  // Keep the scroll position when the board re-renders after a file change.
  window.scrollTo(0, vscode.getState()?.scrollY || 0);
  window.addEventListener('scroll', () => vscode.setState({ scrollY: window.scrollY }));
  window.addEventListener('message', ({ data }) => {
    if (data.type !== 'activity') return;
    document.querySelectorAll('[data-agent]').forEach((el) => el.classList.toggle('working', data.active.includes(el.dataset.agent)));
  });
</script>
</body>
</html>`;
}

function handleMessage({ action, name, setting, value, avatar, color }) {
  const ws = scanWorkspace(boardRoot);
  const agent = ws.agents.find((a) => a.name === name);
  if (action === 'openAgent' && agent) vscode.commands.executeCommand('vscode.open', vscode.Uri.file(agent.file));
  if (action === 'startAgent' && agent) startClaude({ cwd: ws.root, agent: agent.name, remoteName: agent.remote ? agent.nickname : undefined });
  if (action === 'openClaudeMd' && ws.claudeMd) vscode.commands.executeCommand('vscode.open', vscode.Uri.file(ws.claudeMd));
  if (action === 'startLead') startClaude({ cwd: ws.root, agent: ws.lead?.name, remoteName: ws.lead?.remote ? ws.lead.nickname : undefined });
  if (action === 'refresh') refreshBoard();
  if (action === 'setSetting' && agent) updateSetting(agent, setting, value);
  if (action === 'setLook' && agent) updateLook(agent, avatar, color);
  if (action === 'newAgent') vscode.commands.executeCommand('claudeTeam.newAgent', { data: { root: ws.root } });
}

function updateLook(agent, avatar, color) {
  if (!isValidLook(avatar, color)) return;
  try {
    setFrontmatterField(agent.file, 'avatar', avatar);
    setFrontmatterField(agent.file, 'color', color);
    refreshBoard();
  } catch (error) {
    vscode.window.showErrorMessage(`Couldn't update ${agent.nickname}'s look: ${error.message}`);
  }
}

function updateSetting(agent, setting, value) {
  const allowed = setting === 'model' ? MODEL_OPTIONS : setting === 'effort' ? EFFORT_OPTIONS : [];
  if (!allowed.includes(value)) return;
  try {
    setFrontmatterField(agent.file, setting, value === 'inherit' ? '' : value);
    refreshBoard();
  } catch (error) {
    vscode.window.showErrorMessage(`Couldn't update ${agent.nickname}'s ${setting}: ${error.message}`);
  }
}

async function pushActivity() {
  if (!panel?.visible) return;
  const active = await activeAgents(projectDirFor(boardRoot), boardAgents);
  panel?.webview.postMessage({ type: 'activity', active });
}

function showBoard(root) {
  boardRoot = root;
  if (!panel) {
    panel = vscode.window.createWebviewPanel('claudeTeam.board', 'Claude Team', vscode.ViewColumn.Active, {
      enableScripts: true,
      retainContextWhenHidden: true,
    });
    const timer = setInterval(pushActivity, ACTIVITY_POLL_MS);
    panel.onDidDispose(() => { clearInterval(timer); panel = null; });
    panel.webview.onDidReceiveMessage(handleMessage);
  }
  refreshBoard();
  panel.reveal();
}

async function refreshBoard() {
  if (!panel) return;
  const ws = scanWorkspace(boardRoot);
  boardAgents = ws.agents.map((agent) => agent.name);
  const usage = await usageByAgent(projectDirFor(ws.root), boardAgents);
  if (!panel) return;
  panel.title = `${ws.name} team`;
  panel.webview.html = renderHtml(ws, usage);
  pushActivity();
}

module.exports = { showBoard, refreshBoard };
