const fs = require('fs');

// Sets `key: value` in an agent file's frontmatter, or removes the line when value is empty.
function setFrontmatterField(file, key, value) {
  const text = fs.readFileSync(file, 'utf8');
  const block = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!block) throw new Error(`${file} has no frontmatter`);

  const lines = block[1].split(/\r?\n/);
  const index = lines.findIndex((line) => line.startsWith(`${key}:`));
  if (index !== -1) {
    lines.splice(index, 1, ...(value ? [`${key}: ${value}`] : []));
  } else if (value) {
    const description = lines.findIndex((line) => line.startsWith('description:'));
    lines.splice(description === -1 ? lines.length : description, 0, `${key}: ${value}`);
  }

  const start = text.indexOf('\n') + 1;
  fs.writeFileSync(file, text.slice(0, start) + lines.join('\n') + text.slice(start + block[1].length));
}

module.exports = { setFrontmatterField };
