const path = require('path');
const vscode = require('vscode');

const SAFE_AGENT_NAME = /^[\w.-]+$/;
const SAFE_SESSION_NAME = /^[\w .-]+$/;

function claudeCommand({ agent, remoteName, prompt }) {
  const parts = ['claude'];
  if (agent) parts.push(`--agent ${agent}`);
  if (prompt) parts.push(`"${prompt}"`);
  if (remoteName) parts.push(`--remote-control '${remoteName}'`);
  // caffeinate keeps the Mac awake while a phone-reachable session runs.
  if (remoteName && process.platform === 'darwin') parts.unshift('caffeinate -i');
  return parts.join(' ');
}

function startClaude({ cwd, agent, remoteName, prompt }) {
  if (agent && !SAFE_AGENT_NAME.test(agent)) {
    vscode.window.showErrorMessage(`Agent name "${agent}" has characters that can't be passed to the CLI.`);
    return;
  }
  if (remoteName && !SAFE_SESSION_NAME.test(remoteName)) {
    vscode.window.showErrorMessage(`Session name "${remoteName}" has characters that can't be passed to the CLI.`);
    return;
  }
  const name = `Claude · ${agent || path.basename(cwd)}`;
  const open = agent && !prompt && findOpenTerminal(name, cwd);
  if (open) {
    open.show();
    return;
  }
  const terminal = vscode.window.createTerminal({ name, cwd });
  terminal.show();
  terminal.sendText(claudeCommand({ agent, remoteName, prompt }));
}

// An agent's session is reused while its terminal is still open, so clicking it again just brings it back.
function findOpenTerminal(name, cwd) {
  return vscode.window.terminals.find((terminal) =>
    terminal.name === name && !terminal.exitStatus && String(terminal.creationOptions?.cwd) === cwd);
}

module.exports = { startClaude };
