const fs = require('fs');
const path = require('path');
const vscode = require('vscode');
const { scanWorkspace } = require('./scan');
const { COLORS, ORIGINAL_AVATARS, AVATAR_NAMES } = require('./critter');

function agentTemplate({ name, nickname, avatar, color, description, team, folders }) {
  return [
    '---',
    `name: ${name}`,
    ...(nickname ? [`nickname: ${nickname}`] : []),
    `avatar: ${avatar}`,
    `color: ${color}`,
    `description: ${description}`,
    '---',
    '',
    `You are ${nickname || name} on the ${team} team.`,
    '',
    '## Home folders',
    ...folders.map((folder) => `- \`${folder}\``),
    '',
    '## How you work',
    '- Change files only inside your home folders. For anything else, name the owning teammate and stop.',
    '',
  ].join('\n');
}

async function createAgent(root) {
  const ws = scanWorkspace(root);
  const name = await vscode.window.showInputBox({
    title: 'New agent: name',
    placeHolder: 'e.g. web-dev',
    validateInput: (value) => {
      if (!/^[a-z0-9][a-z0-9-]*$/.test(value)) return 'Use lowercase letters, digits and dashes.';
      if (ws.agents.some((agent) => agent.name === value)) return 'An agent with this name already exists.';
      return null;
    },
  });
  if (!name) return null;

  const nickname = await vscode.window.showInputBox({
    title: 'New agent: nickname (optional, any name you like)',
    placeHolder: 'e.g. Remi',
    validateInput: (value) => (/^[\p{L}\p{N} .'-]*$/u.test(value) ? null : 'Use letters, digits, spaces, dots, dashes or apostrophes.'),
  });
  if (nickname === undefined) return null;

  const separator = (label) => ({ label, kind: vscode.QuickPickItemKind.Separator });
  const avatar = await vscode.window.showQuickPick(
    [
      separator('Classic'),
      ...Object.entries(ORIGINAL_AVATARS).map(([label, description]) => ({ label, description })),
      separator('Characters'),
      ...AVATAR_NAMES.filter((label) => !ORIGINAL_AVATARS[label]).map((label) => ({ label })),
    ],
    { title: 'New agent: avatar (change it later by clicking the avatar on the team board)' },
  );
  if (!avatar) return null;

  const color = await vscode.window.showQuickPick(Object.keys(COLORS), { title: 'New agent: colour' });
  if (!color) return null;

  const description = await vscode.window.showInputBox({
    title: 'New agent: when should Claude use it?',
    placeHolder: 'e.g. Frontend developer for the React apps. Use for UI bugs and screens.',
  });
  if (!description) return null;

  const picked = await vscode.window.showQuickPick(
    ws.folders.map((folder) => ({
      label: folder.name,
      description: folder.owners.length ? `owned by ${folder.owners.join(', ')}` : 'no owner',
      picked: false,
    })),
    { title: 'New agent: home folders', canPickMany: true },
  );
  if (!picked) return null;

  const file = path.join(root, '.claude', 'agents', `${name}.md`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, agentTemplate({
    name,
    nickname: nickname.trim(),
    avatar: avatar.label,
    color,
    description: description.replace(/\r?\n/g, ' '),
    team: ws.name,
    folders: picked.map((item) => item.label),
  }));
  await vscode.window.showTextDocument(vscode.Uri.file(file));
  return file;
}

module.exports = { createAgent };
