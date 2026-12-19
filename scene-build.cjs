// Run after viewer.cjs extract and before viewer.cjs build.
const fs = require('node:fs');
const crypto = require('node:crypto');
const parts = [
  "src/shell.html",
  "src/vendor.html",
  "src/navigation.html",
  "src/shaders.html",
  "src/geometry.js",
  "src/camera.js",
  "src/lighting.js",
  "src/tour.js",
  "src/movement.js",
  "src/controls.html"
];
const path = '.viewer/viewer.html';
const base = crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex');
if (base !== '2a2b20221b186bab8bad7a050354e5d211c0fdc71e746f045d4570507ca3afeb')
  throw Error('Base viewer changed. Reconcile the base with src before updating the template digest.');
fs.writeFileSync(path, parts.map(part => fs.readFileSync(part, 'utf8')).join(''));
