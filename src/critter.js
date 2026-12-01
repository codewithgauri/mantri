const COLORS = {
  red: '#e5484d',
  blue: '#3e7bfa',
  green: '#3fb950',
  yellow: '#e3b341',
  purple: '#a371f7',
  orange: '#d97757',
  pink: '#e86fb4',
  cyan: '#39c5cf',
};
const DEFAULT_COLOR = '#8b8b8b';

const BODY = 'M2 0H10V2H12V4H10V8H9V5H8V8H7V5H5V8H4V5H3V8H2V4H0V2H2Z';
const CROWN = 'M4 -0.4H8V-2.2H7.2V-1.2H6.4V-2.2H5.6V-1.2H4.8V-2.2H4Z';
const VIEWBOX = '-0.5 -2.8 14.5 11.4';

const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra}/>`;
const line = (x1, y1, x2, y2, stroke, width) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}"/>`;

function starPoints(cx, cy, r) {
  return Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 ? r * 0.45 : r;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`;
  }).join(' ');
}

// Character accessories on the 12x8 body grid. `under` is drawn below the eyes, `fill` overrides the body
// colour, and `hidesCrown` means the look already marks the lead.
const AVATARS = {
  doraemon: {
    hidesCrown: true,
    fill: '#1e90d6',
    under: rect(2.6, 0.7, 6.8, 3.5, '#fff'),
    svg: [
      rect(5.6, 2.0, 0.8, 0.8, '#e03131'),
      line(2.9, 2.7, 4.7, 2.9, '#333', 0.15),
      line(2.9, 3.4, 4.7, 3.3, '#333', 0.15),
      line(7.3, 2.9, 9.1, 2.7, '#333', 0.15),
      line(7.3, 3.3, 9.1, 3.4, '#333', 0.15),
      rect(4.6, 3.55, 2.8, 0.3, '#333'),
      rect(2, 4.2, 8, 0.5, '#e03131'),
      rect(5.45, 4.4, 1.1, 0.9, '#f2c14e'),
      rect(5.85, 4.85, 0.3, 0.3, '#7a5a10'),
      rect(4.7, -1.1, 2.6, 0.35, '#f2c14e'),
      rect(5.85, -1.5, 0.3, 1.5, '#888'),
    ].join(''),
  },
  dorami: {
    fill: '#f5c518',
    svg: [
      rect(1.4, -1.1, 1.8, 1.4, '#e03131'),
      rect(8.8, -1.1, 1.8, 1.4, '#e03131'),
      rect(2.0, -0.6, 0.6, 0.4, '#f5c518'),
      rect(9.4, -0.6, 0.6, 0.4, '#f5c518'),
      rect(5.6, 2.1, 0.8, 0.6, '#e03131'),
      rect(2.8, 2.9, 0.9, 0.4, '#f49ac1'),
      rect(8.3, 2.9, 0.9, 0.4, '#f49ac1'),
      rect(10.1, 1.6, 1.8, 2.4, '#f4f1e8'),
      rect(10.4, 2.2, 1.2, 0.2, '#888'),
      rect(10.4, 2.8, 1.2, 0.2, '#888'),
      rect(10.4, 3.4, 1.2, 0.2, '#888'),
    ].join(''),
  },
  nobita: {
    svg: [
      rect(2, 0, 8, 0.7, '#1a1a1a'),
      '<rect x="3" y="1.15" width="2" height="1.9" fill="none" stroke="#111" stroke-width="0.3"/>',
      '<rect x="7" y="1.15" width="2" height="1.9" fill="none" stroke="#111" stroke-width="0.3"/>',
      rect(5, 1.95, 2, 0.25, '#111'),
      rect(2, 5, 8, 1, '#2a5db0'),
    ].join(''),
  },
  shizuka: {
    svg: [
      rect(2, 0, 8, 0.6, '#3b2416'),
      rect(0.5, 0.2, 1.5, 1.8, '#3b2416'),
      rect(10, 0.2, 1.5, 1.8, '#3b2416'),
      rect(0.8, 0, 0.9, 0.45, '#e03131'),
      rect(10.3, 0, 0.9, 0.45, '#e03131'),
      rect(10.2, 2.5, 2.2, 1.5, '#e03131'),
      '<polygon points="11.0,2.85 11.0,3.65 11.75,3.25" fill="#fff"/>',
    ].join(''),
  },
  gian: {
    svg: [
      rect(3, 0.75, 0.9, 0.4, '#111'),
      rect(3.9, 1.05, 0.9, 0.4, '#111'),
      rect(7.2, 1.05, 0.9, 0.4, '#111'),
      rect(8.1, 0.75, 0.9, 0.4, '#111'),
      rect(4.6, 3.0, 2.8, 1.2, '#5c1a1a'),
      rect(5.0, 3.0, 2.0, 0.35, '#fff'),
      rect(10.5, 1.1, 1.1, 1.1, '#555'),
      rect(10.85, 2.2, 0.4, 1.8, '#222'),
      rect(12.2, 0.2, 0.3, 1.3, '#ddd'),
      rect(11.8, 1.2, 0.6, 0.5, '#ddd'),
    ].join(''),
  },
  suneo: {
    svg: [
      '<polygon points="2,0.5 2.6,-1.4 4,0 5.6,-2.0 7,0 8.8,-1.6 10,0.5" fill="#3b2416"/>',
      rect(5.2, 3.1, 2.4, 0.35, '#111'),
      rect(7.6, 2.8, 0.4, 0.35, '#111'),
      rect(10.2, 1.8, 1.6, 2.6, '#222'),
      rect(10.4, 2.0, 1.2, 2.0, '#6fb3ff'),
    ].join(''),
  },
  dekisugi: {
    svg: [
      rect(2, 0, 8, 0.6, '#5a3b22'),
      rect(2, 0.6, 2.6, 0.35, '#5a3b22'),
      rect(4.6, 0, 0.25, 0.6, '#f0d9b5'),
      rect(5.2, 3.2, 1.6, 0.3, '#111'),
      rect(10.1, 2.0, 1.8, 2.3, '#3e7bfa'),
      rect(10.3, 2.2, 1.4, 1.9, '#f4f1e8'),
      rect(10.95, 2.2, 0.15, 1.9, '#3e7bfa'),
    ].join(''),
  },
  hopper: {
    hidesCrown: true,
    svg: [
      rect(0.6, -0.7, 10.8, 0.7, '#7a5230'),
      rect(3, -2.4, 6, 1.8, '#a8804f'),
      rect(5.4, -2.4, 1.2, 0.5, '#8a6538'),
      rect(3, -1.0, 6, 0.35, '#3d2814'),
      rect(3, 0.75, 0.9, 0.4, '#111'),
      rect(3.9, 1.05, 0.9, 0.4, '#111'),
      rect(7.2, 1.05, 0.9, 0.4, '#111'),
      rect(8.1, 0.75, 0.9, 0.4, '#111'),
      rect(4.4, 3.0, 3.2, 0.45, '#5b3b20'),
      rect(7, 3.35, 4.4, 0.55, '#6b4226'),
      rect(9.6, 3.35, 0.4, 0.55, '#c0392b'),
      rect(11.4, 3.35, 0.5, 0.55, '#ff6a3d'),
      rect(12.2, 2.4, 0.5, 0.5, '#bbb', ' opacity="0.8"'),
      rect(12.8, 1.5, 0.6, 0.6, '#bbb', ' opacity="0.6"'),
      rect(12.4, 0.5, 0.5, 0.5, '#bbb', ' opacity="0.45"'),
      rect(13.0, -0.4, 0.45, 0.45, '#bbb', ' opacity="0.3"'),
      `<polygon points="${starPoints(3.4, 4.1, 0.65)}" fill="#f2c14e"/>`,
    ].join(''),
  },
  nancy: {
    svg: [
      rect(2, 0.3, 8, 0.45, '#c0392b'),
      rect(10.1, 1.6, 1.8, 2.4, '#f4f1e8'),
      rect(10.4, 2.2, 1.2, 0.2, '#888'),
      rect(10.4, 2.8, 1.2, 0.2, '#888'),
      rect(10.4, 3.4, 1.2, 0.2, '#888'),
      rect(9.7, 1.2, 0.3, 2, '#1d3557'),
    ].join(''),
  },
  eleven: {
    svg: [
      rect(5.8, 2.9, 0.4, 1.1, '#d62828'),
      rect(5.75, 4.0, 0.5, 0.4, '#d62828'),
      rect(10.2, 2.2, 1.8, 1.8, '#e3a64a'),
      rect(10.8, 2.2, 0.2, 1.8, '#b97a24'),
      rect(11.4, 2.2, 0.2, 1.8, '#b97a24'),
      rect(10.2, 2.8, 1.8, 0.2, '#b97a24'),
      rect(10.2, 3.4, 1.8, 0.2, '#b97a24'),
    ].join(''),
  },
  mike: {
    svg: [
      rect(2, 0, 8, 0.6, '#2b1d14'),
      rect(2.4, 0.6, 1, 0.4, '#2b1d14'),
      rect(4.6, 0.6, 1.4, 0.35, '#2b1d14'),
      rect(7.6, 0.6, 1.2, 0.4, '#2b1d14'),
      '<polygon points="11.1,2.05 11.92,2.53 11.92,3.48 11.1,3.95 10.28,3.48 10.28,2.53" fill="#f5f5f5"/>',
      '<polygon points="11.1,2.35 11.7,3.35 10.5,3.35" fill="none" stroke="#333" stroke-width="0.15"/>',
    ].join(''),
  },
  robin: {
    svg: [
      rect(3.4, -2.0, 5.2, 1.6, '#f5f5f5'),
      rect(3.4, -1.0, 5.2, 0.45, '#1d3557'),
      rect(2.6, -0.5, 6.8, 0.5, '#dcdcdc'),
    ].join(''),
  },
  dustin: {
    svg: [
      rect(2.4, -1.4, 7.2, 1.4, '#2a5db0'),
      rect(4, -1.4, 4, 1.2, '#f5f5f5'),
      rect(5.6, -1.0, 0.8, 0.5, '#c0392b'),
      rect(1.4, -0.25, 9.2, 0.35, '#1e4a8f'),
      rect(4.2, 3.0, 3.6, 0.8, '#fff'),
      rect(5.8, 3.0, 0.45, 0.8, '#111'),
    ].join(''),
  },
  steve: {
    svg: [
      rect(1.8, -0.6, 8.4, 0.8, '#6b3e1f'),
      rect(2.8, -1.4, 6.6, 0.9, '#6b3e1f'),
      rect(5.2, -2.1, 4.4, 0.8, '#7a4826'),
      line(10.8, 4.4, 13.4, -0.6, '#8a5a2b', 0.7),
      line(12.18, 0.67, 13.07, 1.13, '#ccc', 0.2),
      line(12.55, -0.06, 13.44, 0.4, '#ccc', 0.2),
      line(12.18, 1.13, 12.62, 0.21, '#ccc', 0.2),
    ].join(''),
  },
  lucas: {
    svg: [
      rect(2, 0.35, 8, 0.5, '#4b6b2a'),
      rect(0.9, 0.2, 1.1, 0.35, '#4b6b2a'),
      rect(1.1, 0.7, 0.9, 0.35, '#4b6b2a'),
      rect(11, 3, 0.45, 1.6, '#7a5230'),
      rect(10.4, 1.6, 0.45, 1.5, '#7a5230'),
      rect(11.6, 1.6, 0.45, 1.5, '#7a5230'),
      rect(10.6, 1.7, 1.3, 0.2, '#c0392b'),
    ].join(''),
  },
  will: {
    svg: [
      rect(1.8, -0.9, 8.4, 1.9, '#4a2f1d'),
      line(10.6, 4.2, 10.9, 3.72, '#e86fb4', 0.55),
      line(10.9, 3.72, 12.3, 1.48, '#f2c14e', 0.55),
      line(12.3, 1.48, 12.6, 1.0, '#333', 0.55),
    ].join(''),
  },
  captain: {
    hidesCrown: true,
    svg: [
      rect(1.8, -2.1, 8.4, 0.8, '#f4f1e8'),
      rect(2.6, -1.3, 6.8, 1.1, '#1d3557'),
      rect(2.6, -0.5, 6.8, 0.3, '#f2c14e'),
      rect(5.4, -1.25, 1.2, 0.6, '#f2c14e'),
      rect(1.6, -0.2, 8.8, 0.45, '#111'),
      rect(10.3, 1.6, 0.4, 2.6, '#8a6538'),
      rect(10.7, 1.6, 1.8, 1.1, '#e5484d'),
    ].join(''),
  },
  builder: {
    hidesCrown: true,
    svg: [
      rect(2.6, -1.4, 6.8, 1.4, '#f5c518'),
      rect(5.6, -1.6, 0.8, 1.4, '#e0a800'),
      rect(1.6, -0.2, 8.8, 0.5, '#e0a800'),
      line(10.6, 4.3, 12.5, 1.1, '#9aa0a6', 0.5),
      rect(11.9, 0.0, 0.45, 1.0, '#9aa0a6'),
      rect(12.8, 0.0, 0.45, 1.0, '#9aa0a6'),
      rect(11.9, 0.8, 1.35, 0.45, '#9aa0a6'),
    ].join(''),
  },
  beanie: {
    hidesCrown: true,
    svg: [
      rect(3, -1.6, 6, 0.6, '#2f9e44'),
      rect(2.2, -1.1, 7.6, 1.2, '#2f9e44'),
      rect(2.2, -0.6, 7.6, 0.25, '#f4f1e8'),
      rect(2, 0, 8, 0.5, '#237a35'),
      rect(5.4, -2.4, 1.2, 0.9, '#f4f1e8'),
      rect(10.3, 1.5, 2.2, 1.6, '#444'),
      rect(10.5, 1.7, 1.8, 1.2, '#6fb3ff'),
      rect(10.0, 3.1, 2.8, 0.35, '#888'),
    ].join(''),
  },
  headset: {
    svg: [
      rect(2.4, -0.6, 7.2, 0.4, '#333'),
      rect(1.6, -0.4, 0.8, 1.2, '#333'),
      rect(9.6, -0.4, 0.8, 1.2, '#333'),
      rect(1.2, 0.6, 1.0, 1.6, '#e5484d'),
      rect(9.8, 0.6, 1.0, 1.6, '#e5484d'),
      line(10.3, 2.2, 8.6, 3.3, '#333', 0.25),
      rect(8.0, 3.1, 0.7, 0.5, '#111'),
    ].join(''),
  },
  wizard: {
    hidesCrown: true,
    svg: [
      '<polygon points="6,-2.7 3.2,-0.3 8.8,-0.3" fill="#5f3dc4"/>',
      rect(1.6, -0.4, 8.8, 0.5, '#4527a0'),
      `<polygon points="${starPoints(6.1, -1.1, 0.45)}" fill="#f2c14e"/>`,
      line(10.6, 4.4, 12.5, 1.5, '#7a5230', 0.45),
      `<polygon points="${starPoints(12.7, 1.1, 0.65)}" fill="#f2c14e"/>`,
    ].join(''),
  },
  sleuth: {
    svg: [
      '<polygon points="4.8,3.7 6,4.15 4.8,4.6" fill="#c0392b"/>',
      '<polygon points="7.2,3.7 6,4.15 7.2,4.6" fill="#c0392b"/>',
      rect(5.75, 3.9, 0.5, 0.5, '#8e1f14'),
      line(11.4, 2.4, 10.4, 3.8, '#7a5230', 0.5),
      '<circle cx="12.1" cy="1.5" r="1.05" fill="#cfe8ff" fill-opacity="0.7" stroke="#555" stroke-width="0.35"/>',
    ].join(''),
  },
  painter: {
    hidesCrown: true,
    svg: [
      '<polygon points="1.8,0.3 2.8,-0.9 8.6,-1.2 10.2,-0.3 10,0.4" fill="#c92a2a"/>',
      rect(5.6, -1.7, 0.4, 0.6, '#c92a2a'),
      line(10.6, 4.3, 12.7, 1.0, '#d4a373', 0.4),
      line(12.7, 1.0, 13.0, 0.5, '#999', 0.45),
      line(13.0, 0.5, 13.4, -0.1, '#3e7bfa', 0.55),
    ].join(''),
  },
  astronaut: {
    hidesCrown: true,
    svg: [
      '<rect x="1.4" y="-1.2" width="9.2" height="4.6" rx="1.6" fill="#cfe8ff" fill-opacity="0.3" stroke="#dfe6ee" stroke-width="0.4"/>',
      rect(2.4, -0.6, 0.9, 0.4, '#fff'),
      rect(5.85, -2.2, 0.3, 1.0, '#888'),
      rect(5.6, -2.6, 0.8, 0.5, '#e5484d'),
      rect(2, 3.6, 8, 0.5, '#dfe6ee'),
    ].join(''),
  },
  chemist: {
    svg: [
      rect(2, 1.2, 8, 0.3, '#555'),
      '<rect x="3.1" y="1.1" width="1.8" height="1.8" fill="#9ad0ff" fill-opacity="0.55" stroke="#555" stroke-width="0.2"/>',
      '<rect x="7.1" y="1.1" width="1.8" height="1.8" fill="#9ad0ff" fill-opacity="0.55" stroke="#555" stroke-width="0.2"/>',
      '<polygon points="10.9,1.0 11.7,1.0 11.7,2.0 12.8,4.2 9.8,4.2 10.9,2.0" fill="#eef3f7" stroke="#888" stroke-width="0.15"/>',
      '<polygon points="10.4,3.0 12.2,3.0 12.8,4.2 9.8,4.2" fill="#3fb950"/>',
      rect(11.2, 2.3, 0.3, 0.3, '#3fb950'),
    ].join(''),
  },
  scribe: {
    svg: [
      '<circle cx="4" cy="2.1" r="1.0" fill="none" stroke="#111" stroke-width="0.25"/>',
      '<circle cx="8" cy="2.1" r="1.0" fill="none" stroke="#111" stroke-width="0.25"/>',
      rect(5, 1.95, 2, 0.2, '#111'),
      rect(10.1, 1.4, 2.2, 2.8, '#a0522d'),
      rect(10.35, 1.75, 1.7, 2.3, '#f4f1e8'),
      rect(10.8, 1.2, 0.8, 0.4, '#888'),
      rect(10.55, 2.1, 0.3, 0.3, '#3fb950'),
      rect(11.0, 2.15, 0.9, 0.2, '#888'),
      rect(10.55, 2.8, 0.3, 0.3, '#3fb950'),
      rect(11.0, 2.85, 0.9, 0.2, '#888'),
      rect(10.55, 3.5, 0.3, 0.3, '#bbb'),
      rect(11.0, 3.55, 0.9, 0.2, '#888'),
    ].join(''),
  },
};

// The original set offered when creating agents; the other looks stay for existing agent files.
const ORIGINAL_AVATARS = {
  captain: "captain's cap, a good fit for a lead",
  builder: 'hard hat and wrench, a developer',
  beanie: 'knit beanie and laptop, a developer',
  headset: 'headset with mic, a reporter or support',
  wizard: 'pointed hat and wand, a planner or architect',
  sleuth: 'magnifying glass and bow tie, a reviewer',
  painter: 'beret and paintbrush, a designer or frontend developer',
  astronaut: 'space helmet, research and exploring',
  chemist: 'lab goggles and flask, a tester',
  scribe: 'round glasses and clipboard, a planner or reporter',
};

// Pixel creature on a 12x8 grid, with room above for hats and to the right for props.
function critter({ color, isLead = false, avatar, x = 0, y = 0, scale = 1, outline = true, bodyFill }) {
  const look = AVATARS[avatar];
  const fill = look?.fill || bodyFill || COLORS[color] || DEFAULT_COLOR;
  const stroke = outline ? ' stroke="var(--vscode-foreground)" stroke-width="0.35" stroke-linejoin="miter"' : '';
  return `<g transform="translate(${x} ${y}) scale(${scale})" shape-rendering="crispEdges">
    ${isLead && !look?.hidesCrown ? `<path d="${CROWN}" fill="#f2c14e"${stroke}/>` : ''}
    <path d="${BODY}" fill="${fill}"${stroke}/>
    ${look?.under || ''}
    <rect x="3.5" y="1.5" width="1" height="1.2" fill="#111"/>
    <rect x="7.5" y="1.5" width="1" height="1.2" fill="#111"/>
    ${look ? look.svg : ''}
  </g>`;
}

function critterSvg(agent, size = 44) {
  return `<svg class="avatar" width="${size}" height="${Math.round(size * 0.79)}" viewBox="${VIEWBOX}" aria-hidden="true"><g class="dancer">${critter({ color: agent.color, isLead: agent.isLead, avatar: agent.avatar, outline: false })}</g></svg>`;
}

// Look picker preview: the body takes its colour from the CSS `color` of the surrounding element.
function previewSvg(avatar, size = 56) {
  return `<svg width="${size}" height="${Math.round(size * 0.79)}" viewBox="${VIEWBOX}" aria-hidden="true">${critter({ avatar, outline: false, bodyFill: 'currentColor' })}</svg>`;
}

const AVATAR_NAMES = Object.keys(AVATARS);

const THEME_COLORS = {
  red: 'charts.red',
  blue: 'charts.blue',
  green: 'charts.green',
  yellow: 'charts.yellow',
  purple: 'charts.purple',
  orange: 'charts.orange',
  pink: 'terminal.ansiMagenta',
  cyan: 'terminal.ansiCyan',
};

module.exports = { critter, critterSvg, previewSvg, THEME_COLORS, COLORS, ORIGINAL_AVATARS, AVATAR_NAMES };
