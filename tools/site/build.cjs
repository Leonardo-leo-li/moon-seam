// Rebuild the normal single-file viewer first, then assemble the three Pages files.
// No network, external assets or browser-side package installs are needed.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { html, js, notices } = require('../build.cjs');
const { checkPoster } = require('./check-poster.cjs');

const site = path.resolve(__dirname, '../../_build/pages');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const sha = process.env.GITHUB_SHA || '';
const ref = /^[0-9a-f]{40}$/.test(sha) ? sha : 'main';
const artwork = html.match(/^const art=.*;$/m);
if (!artwork) throw Error('Poster artwork missing from the full viewer');

function inline(source) {
  if (/<\/script/i.test(source)) throw Error('Unexpected closing tag in bundled script');
  return '<script>\n' + source + '\n</script>';
}
function inject(text, values) {
  for (const [key, value] of Object.entries(values)) {
    const marker = '@@' + key + '@@';
    if (!text.includes(marker)) throw Error('Template marker missing: ' + key);
    text = text.replaceAll(marker, () => value);
  }
  return text;
}

const presets = read('preset.js');
const scripts = [
  'const engine = {};\n(function (module, exports) {\n' + js + '\n})({ exports: engine }, engine);',
  read('model.js'),
  presets,
  artwork[0] + '\n' + read('ui.js')
].map(inline).join('\n');
const index = inject(read('index.html'), {
  REF: ref, LABEL: ref.slice(0, 7), NOTICES: notices, SCRIPTS: scripts
});
// Keep _build/MoonSeam.html usable as a separate offline tool. The hosted copy
// additionally accepts a bounded pair of numbers from the comparison.
const planner = html.replace('<header><strong>MoonSeam</strong>',
  '<header><strong><a id="compare" style="color:inherit" href="./index.html">← 拼缝对照</a></strong>')
  .replace('</html>', () => inline(presets + '\n' + read('planner.js')) + '\n</html>');

const csv = checkPoster(index, planner, js);
const files = { 'index.html': index, 'planner.html': planner, 'poster.csv': csv };
fs.mkdirSync(site, { recursive: true });
for (const entry of fs.readdirSync(site, {withFileTypes: true})) {
  if (!entry.isFile() || !Object.hasOwn(files, entry.name)) {
    throw Error('Unexpected output in _build/pages: ' + entry.name);
  }
}
for (const [file, contents] of Object.entries(files)) {
  fs.writeFileSync(path.join(site, file), contents);
}
console.log('Built _build/pages/ with ' + Object.keys(files).join(', '));
