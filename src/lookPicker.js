const { escapeHtml } = require('./html');
const { previewSvg, COLORS, ORIGINAL_AVATARS, AVATAR_NAMES } = require('./critter');

const CHARACTER_AVATARS = AVATAR_NAMES.filter((name) => !ORIGINAL_AVATARS[name]);

function lookButton(avatar) {
  return `<button type="button" class="look" data-avatar="${avatar}" title="${avatar}">${previewSvg(avatar)}<span>${avatar}</span></button>`;
}

function lookDialog() {
  return `
  <dialog id="look-dialog" aria-labelledby="look-title">
    <form method="dialog">
      <h2 id="look-title">Choose a look for <span id="look-name"></span></h2>
      <h3>Colour</h3>
      <div class="swatches">${Object.keys(COLORS).map((color) => `<button type="button" class="swatch swatch-${color}" data-color="${color}" title="${color}" aria-label="${color}"></button>`).join('')}</div>
      <div id="look-grid">
        <h3>Classic</h3>
        <div class="looks">${Object.keys(ORIGINAL_AVATARS).map(lookButton).join('')}</div>
        <h3>Characters</h3>
        <div class="looks">${CHARACTER_AVATARS.map(lookButton).join('')}</div>
      </div>
      <menu>
        <button value="cancel">Cancel</button>
        <button value="save" class="primary">Save</button>
      </menu>
    </form>
  </dialog>`;
}

function lookCss() {
  const colors = Object.entries(COLORS)
    .map(([name, hex]) => `.swatch-${name} { background: ${hex}; } #look-grid.c-${name} { color: ${hex}; }`)
    .join('\n  ');
  return `
  .avatar-btn { padding: 2px; border: 1px dashed transparent; background: transparent; border-radius: 4px; }
  .avatar-btn:hover { border-color: var(--vscode-focusBorder); background: transparent; }
  #look-dialog { width: min(760px, 92vw); max-height: 86vh; padding: 16px 20px; color: var(--vscode-foreground); background: var(--vscode-editorWidget-background, var(--vscode-sideBar-background)); border: 1px solid var(--vscode-panel-border); border-radius: 8px; }
  #look-dialog::backdrop { background: rgba(0, 0, 0, 0.5); }
  #look-dialog h2 { margin: 0 0 12px; font-size: 1.1em; }
  #look-dialog h3 { margin: 14px 0 8px; }
  .swatches { display: flex; gap: 8px; flex-wrap: wrap; }
  .swatch { width: 26px; height: 26px; padding: 0; border-radius: 50%; border: 2px solid transparent; }
  .swatch.selected { border-color: var(--vscode-foreground); }
  #look-grid { color: #8b8b8b; }
  .looks { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 8px; }
  .look { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px 4px; color: inherit; background: transparent; border: 1px solid var(--vscode-panel-border); border-radius: 6px; }
  .look span { font-size: 0.8em; color: var(--vscode-descriptionForeground); }
  .look:hover { background: var(--vscode-toolbar-hoverBackground); }
  .look.selected { border-color: var(--vscode-focusBorder); outline: 1px solid var(--vscode-focusBorder); }
  #look-dialog menu { display: flex; justify-content: flex-end; gap: 8px; margin: 16px 0 0; padding: 0; }
  ${colors}`;
}

// Runs inside the webview; `vscode` is the webview API object defined by the board script.
const LOOK_SCRIPT = `
  const lookDialog = document.getElementById('look-dialog');
  const lookGrid = document.getElementById('look-grid');
  let pick = null;
  const markSelected = (attr, value) => lookDialog.querySelectorAll('[data-' + attr + ']')
    .forEach((el) => el.classList.toggle('selected', el.dataset[attr] === value));
  const setPickColor = (color) => { pick.color = color; lookGrid.className = color ? 'c-' + color : ''; markSelected('color', color); };
  document.addEventListener('click', (event) => {
    const opener = event.target.closest('[data-pick]');
    if (opener) {
      pick = { name: opener.dataset.pick, avatar: opener.dataset.avatar };
      document.getElementById('look-name').textContent = opener.dataset.nickname;
      setPickColor(opener.dataset.color);
      markSelected('avatar', pick.avatar);
      lookDialog.showModal();
      return;
    }
    const look = event.target.closest('#look-dialog [data-avatar]');
    if (look) { pick.avatar = look.dataset.avatar; markSelected('avatar', pick.avatar); }
    const swatch = event.target.closest('#look-dialog [data-color]');
    if (swatch) setPickColor(swatch.dataset.color);
  });
  lookDialog.addEventListener('close', () => {
    if (lookDialog.returnValue === 'save' && pick) vscode.postMessage({ action: 'setLook', name: pick.name, avatar: pick.avatar, color: pick.color });
  });`;

function avatarButton(agent, avatarHtml) {
  return `<button type="button" class="avatar-btn" data-pick="${escapeHtml(agent.name)}" data-nickname="${escapeHtml(agent.nickname)}" data-avatar="${escapeHtml(agent.avatar)}" data-color="${escapeHtml(agent.color)}" title="Change ${escapeHtml(agent.nickname)}'s look">${avatarHtml}</button>`;
}

function isValidLook(avatar, color) {
  return AVATAR_NAMES.includes(avatar) && (color === '' || Object.keys(COLORS).includes(color));
}

module.exports = { lookDialog, lookCss, LOOK_SCRIPT, avatarButton, isValidLook };
