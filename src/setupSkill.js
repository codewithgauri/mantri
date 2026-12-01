const fs = require('fs');
const path = require('path');
const vscode = require('vscode');
const { startClaude } = require('./terminal');

const TEMPLATES = path.join(__dirname, '..', 'templates');

async function installSkill(root, name) {
  const target = path.join(root, '.claude', 'skills', name, 'SKILL.md');
  if (fs.existsSync(target)) {
    const choice = await vscode.window.showWarningMessage(
      `${path.relative(root, target)} already exists. Replace it with the extension's version?`,
      { modal: true },
      'Replace',
      'Keep Existing',
    );
    if (!choice) return false;
    if (choice === 'Keep Existing') return true;
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(TEMPLATES, name, 'SKILL.md'), target);
  return true;
}

// Copies the skill into the workspace, then starts Claude there running it.
async function runSetupSkill(root, name) {
  if (await installSkill(root, name)) startClaude({ cwd: root, prompt: `/${name}` });
}

module.exports = { runSetupSkill };
