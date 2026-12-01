const path = require('path');
const vscode = require('vscode');
const { scanWorkspace } = require('./scan');
const { THEME_COLORS } = require('./critter');

const { TreeItem, TreeItemCollapsibleState, ThemeIcon, ThemeColor, Uri } = vscode;

function node(label, { kind, icon, color, description, tooltip, file, dir, data, children, expanded } = {}) {
  const state = !children
    ? TreeItemCollapsibleState.None
    : expanded ? TreeItemCollapsibleState.Expanded : TreeItemCollapsibleState.Collapsed;
  const item = new TreeItem(label, state);
  item.contextValue = kind;
  item.iconPath = icon && new ThemeIcon(icon, color && new ThemeColor(color));
  item.description = description;
  item.tooltip = tooltip;
  item.dir = dir;
  item.data = data;
  item.childNodes = children;
  if (file) item.command = { command: 'vscode.open', title: 'Open', arguments: [Uri.file(file)] };
  return item;
}

function fileNode(label, file, icon) {
  return node(label, { kind: 'file', icon, file, tooltip: file });
}

function memoryNode({ memory }) {
  if (!memory.index) return node('Memory', { icon: 'lightbulb', description: 'none yet', tooltip: memory.dir });
  return node('Memory', {
    icon: 'lightbulb',
    description: `${memory.files.length} notes`,
    tooltip: memory.dir,
    file: memory.index,
    children: () => memory.files.map((file) => fileNode(path.basename(file, '.md'), file, 'note')),
  });
}

function homeFolderNode(ws, agent, folder) {
  const missing = agent.missingFolders.includes(folder);
  const match = ws.folders.find((f) => f.name === folder);
  return node(folder, {
    kind: missing ? 'missing' : 'folder',
    icon: missing ? 'warning' : 'folder',
    color: missing && 'problemsWarningIcon.foreground',
    description: missing ? 'folder not found' : match?.claudeMd ? 'CLAUDE.md' : undefined,
    dir: match?.path || path.join(ws.root, folder),
    file: match?.claudeMd,
  });
}

function agentNode(ws, agent) {
  const role = agent.isLead ? 'lead' : `${agent.folders.length} folders`;
  return node(agent.nickname, {
    kind: 'agent',
    icon: agent.isLead ? 'star-full' : 'person',
    color: agent.missingFolders.length ? 'problemsWarningIcon.foreground' : THEME_COLORS[agent.color],
    description: `${agent.name} · ${role}`,
    tooltip: new vscode.MarkdownString(`**${agent.nickname}** (\`${agent.name}\`) · model: ${agent.model} · effort: ${agent.effort || 'default'}\n\n${agent.description}`),
    file: agent.file,
    data: { root: ws.root, name: agent.name, remoteName: agent.remote ? agent.nickname : undefined },
    children: () => agent.folders.map((folder) => homeFolderNode(ws, agent, folder)),
  });
}

function teamNode(ws) {
  return node('Team', {
    kind: 'team',
    icon: 'organization',
    description: ws.lead ? `led by ${ws.lead.nickname} · ${ws.agents.length - 1} teammates` : `${ws.agents.length} agents`,
    data: { root: ws.root },
    expanded: true,
    children: () => ws.agents.map((agent) => agentNode(ws, agent)),
  });
}

function folderNode(ws, folder) {
  const owned = folder.owners.length > 0;
  const ownerNames = folder.owners.map((name) => ws.agents.find((agent) => agent.name === name).nickname);
  return node(folder.name, {
    kind: 'folder',
    icon: folder.isRepo ? 'repo' : 'folder',
    color: owned ? undefined : 'problemsWarningIcon.foreground',
    description: owned ? ownerNames.join(', ') : 'no owner',
    tooltip: folder.path,
    dir: folder.path,
    file: folder.claudeMd,
  });
}

function foldersNode(ws) {
  const unowned = ws.folders.filter((f) => !f.owners.length).length;
  return node('Folders', {
    icon: 'files',
    description: unowned ? `${unowned} without owner` : `${ws.folders.length}, all owned`,
    children: () => ws.folders.map((folder) => folderNode(ws, folder)),
  });
}

function claudeMdNode(ws) {
  const data = { root: ws.root };
  if (ws.claudeMd) return node('CLAUDE.md', { kind: 'claudeMd', icon: 'book', file: ws.claudeMd, tooltip: ws.claudeMd, data });
  const item = node('CLAUDE.md', {
    kind: 'claudeMd',
    icon: 'warning',
    color: 'problemsWarningIcon.foreground',
    description: 'missing, click to set up',
    data,
  });
  item.command = { command: 'claudeTeam.setupClaudeMd', title: 'Set Up CLAUDE.md', arguments: [item] };
  return item;
}

function workspaceChildren(ws) {
  return [
    claudeMdNode(ws),
    memoryNode(ws),
    ...ws.settings.map((file) => fileNode(path.basename(file), file, 'gear')),
    teamNode(ws),
    foldersNode(ws),
  ];
}

function workspaceNode(root) {
  try {
    const ws = scanWorkspace(root);
    return node(ws.name, {
      kind: 'workspace',
      icon: 'root-folder',
      description: `${ws.agents.length} agents`,
      tooltip: root,
      dir: root,
      data: { root },
      expanded: true,
      children: () => workspaceChildren(ws),
    });
  } catch (error) {
    return node(path.basename(root), {
      kind: 'workspace',
      icon: 'error',
      color: 'errorForeground',
      description: error.code === 'ENOENT' ? 'folder not found' : error.message,
      tooltip: root,
      data: { root },
    });
  }
}

class TeamTreeProvider {
  constructor(getRoots) {
    this.getRoots = getRoots;
    this.changed = new vscode.EventEmitter();
    this.onDidChangeTreeData = this.changed.event;
  }

  refresh() {
    this.changed.fire();
  }

  getTreeItem(item) {
    return item;
  }

  getChildren(item) {
    if (!item) return this.getRoots().map(workspaceNode);
    return item.childNodes ? item.childNodes() : [];
  }
}

module.exports = { TeamTreeProvider };
