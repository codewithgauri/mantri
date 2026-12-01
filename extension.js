const path = require('path');
const vscode = require('vscode');
const { TeamTreeProvider } = require('./src/tree');
const { showBoard, refreshBoard } = require('./src/board');
const { startClaude } = require('./src/terminal');
const { createAgent } = require('./src/newAgent');
const { runSetupSkill } = require('./src/setupSkill');

const WATCHED_FILES = '{CLAUDE.md,*/CLAUDE.md,.claude/*.json,.claude/agents/*.md}';

function configuredRoots() {
  const roots = vscode.workspace.getConfiguration('claudeTeam').get('workspaces', []);
  if (roots.length) return roots;
  return (vscode.workspace.workspaceFolders || []).map((folder) => folder.uri.fsPath);
}

async function saveRoots(roots) {
  await vscode.workspace.getConfiguration('claudeTeam').update('workspaces', roots, vscode.ConfigurationTarget.Global);
}

async function pickRoot(item) {
  if (item?.data?.root) return item.data.root;
  const roots = configuredRoots();
  if (roots.length <= 1) return roots[0];
  const picked = await vscode.window.showQuickPick(
    roots.map((root) => ({ label: path.basename(root), description: root, root })),
    { title: 'Which workspace?' },
  );
  return picked?.root;
}

function watchRoots(onChange) {
  return configuredRoots().map((root) => {
    const watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(vscode.Uri.file(root), WATCHED_FILES));
    watcher.onDidCreate(onChange);
    watcher.onDidChange(onChange);
    watcher.onDidDelete(onChange);
    return watcher;
  });
}

function activate(context) {
  const tree = new TeamTreeProvider(configuredRoots);
  let timer = null;
  const refresh = () => {
    clearTimeout(timer);
    timer = setTimeout(() => { tree.refresh(); refreshBoard(); }, 300);
  };

  let watchers = watchRoots(refresh);
  const resetWatchers = () => {
    watchers.forEach((watcher) => watcher.dispose());
    watchers = watchRoots(refresh);
    refresh();
  };

  const command = (id, handler) => vscode.commands.registerCommand(`claudeTeam.${id}`, handler);

  context.subscriptions.push(
    vscode.window.registerTreeDataProvider('claudeTeam.tree', tree),
    { dispose: () => watchers.forEach((watcher) => watcher.dispose()) },
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration('claudeTeam.workspaces')) resetWatchers();
    }),
    vscode.workspace.onDidChangeWorkspaceFolders(resetWatchers),

    command('refresh', () => tree.refresh()),
    command('addWorkspace', async () => {
      const picked = await vscode.window.showOpenDialog({ canSelectFolders: true, canSelectFiles: false, openLabel: 'Add workspace' });
      if (!picked) return;
      await saveRoots([...new Set([...configuredRoots(), picked[0].fsPath])]);
    }),
    command('removeWorkspace', async (item) => {
      await saveRoots(configuredRoots().filter((root) => root !== item.data.root));
    }),
    command('showBoard', async (item) => {
      const root = await pickRoot(item);
      if (root) showBoard(root);
    }),
    command('openWindow', (item) => {
      vscode.commands.executeCommand('vscode.openFolder', vscode.Uri.file(item.dir), { forceNewWindow: true });
    }),
    command('startClaude', (item) => startClaude({ cwd: item.dir })),
    command('startAgent', (item) => startClaude({ cwd: item.data.root, agent: item.data.name, remoteName: item.data.remoteName })),
    command('newAgent', async (item) => {
      const root = await pickRoot(item);
      if (root && await createAgent(root)) refresh();
    }),
    command('setupTeam', async (item) => {
      const root = await pickRoot(item);
      if (root) await runSetupSkill(root, 'setup-team');
    }),
    command('setupClaudeMd', async (item) => {
      const root = await pickRoot(item);
      if (root) await runSetupSkill(root, 'setup-claude-md');
    }),
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
