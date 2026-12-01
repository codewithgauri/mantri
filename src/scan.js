const fs = require('fs');
const os = require('os');
const path = require('path');

const IGNORED_FOLDERS = new Set(['node_modules']);

function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return '';
  }
}

function existingFile(file) {
  return fs.existsSync(file) ? file : null;
}

// Claude Code keeps sessions and memory under the cwd with every non-alphanumeric char turned into "-".
function projectDirFor(root) {
  return path.join(os.homedir(), '.claude', 'projects', root.replace(/[^a-zA-Z0-9]/g, '-'));
}

function memoryDirFor(root) {
  return path.join(projectDirFor(root), 'memory');
}

function parseFrontmatter(text) {
  const block = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!block) return {};
  const fields = {};
  for (const line of block[1].split(/\r?\n/)) {
    const pair = line.match(/^([\w-]+):\s*(.*)$/);
    if (pair) fields[pair[1]] = pair[2].replace(/^["']|["']$/g, '').trim();
  }
  return fields;
}

function parseHomeFolders(text) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => /^##\s+Home folders\s*$/i.test(line));
  if (start === -1) return [];
  const folders = [];
  for (const line of lines.slice(start + 1)) {
    if (/^#/.test(line)) break;
    const bullet = line.match(/^\s*[-*]\s+(?:`([^`]+)`|(\S+))/);
    if (bullet) folders.push((bullet[1] || bullet[2]).replace(/\/$/, ''));
  }
  return folders;
}

function readAgents(root) {
  const dir = path.join(root, '.claude', 'agents');
  if (!fs.existsSync(dir)) return [];
  const agents = fs.readdirSync(dir)
    .filter((file) => file.endsWith('.md'))
    .sort()
    .map((file) => {
      const fullPath = path.join(dir, file);
      const text = readText(fullPath);
      const meta = parseFrontmatter(text);
      const folders = parseHomeFolders(text);
      const name = meta.name || path.basename(file, '.md');
      return {
        name,
        nickname: meta.nickname || name,
        color: meta.color || '',
        avatar: meta.avatar || '',
        isLead: meta.role === 'lead',
        remote: meta.remote === 'true',
        description: meta.description || '',
        model: meta.model || 'inherit',
        effort: meta.effort || '',
        file: fullPath,
        folders,
      };
    });
  return [...agents.filter((agent) => agent.isLead), ...agents.filter((agent) => !agent.isLead)];
}

// Folders outside the root that Claude may use, from permissions.additionalDirectories in .claude settings.
function additionalDirectories(root) {
  const dirs = ['settings.json', 'settings.local.json'].flatMap((file) => {
    try {
      return JSON.parse(readText(path.join(root, '.claude', file))).permissions?.additionalDirectories || [];
    } catch {
      return [];
    }
  });
  return [...new Set(dirs.map((dir) => path.resolve(root, dir.replace(/^~(?=$|\/)/, os.homedir()))))]
    .filter((dir) => fs.existsSync(dir));
}

function readFolders(root, agents) {
  const childDirs = fs.readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !/^[._]/.test(entry.name) && !IGNORED_FOLDERS.has(entry.name))
    .map((entry) => path.join(root, entry.name));
  return [...childDirs, ...additionalDirectories(root)]
    .map((dir) => ({
      name: path.basename(dir),
      path: dir,
      claudeMd: existingFile(path.join(dir, 'CLAUDE.md')),
      isRepo: fs.existsSync(path.join(dir, '.git')),
      owners: agents.filter((agent) => agent.folders.includes(path.basename(dir))).map((agent) => agent.name),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function readMemory(root) {
  const dir = memoryDirFor(root);
  const files = fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((file) => file.endsWith('.md') && file !== 'MEMORY.md').sort()
    : [];
  return {
    dir,
    index: existingFile(path.join(dir, 'MEMORY.md')),
    files: files.map((file) => path.join(dir, file)),
  };
}

function scanWorkspace(root) {
  const agents = readAgents(root);
  const folders = readFolders(root, agents);
  for (const agent of agents) {
    agent.missingFolders = agent.folders.filter((name) => !folders.some((folder) => folder.name === name));
  }
  return {
    name: path.basename(root),
    root,
    claudeMd: existingFile(path.join(root, 'CLAUDE.md')),
    settings: ['settings.json', 'settings.local.json']
      .map((file) => existingFile(path.join(root, '.claude', file)))
      .filter(Boolean),
    memory: readMemory(root),
    agents,
    lead: agents.find((agent) => agent.isLead) || null,
    folders,
  };
}

module.exports = { scanWorkspace, projectDirFor, parseFrontmatter, parseHomeFolders };
