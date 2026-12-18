// Focused regression checks for the V07 realism changes. Node 20+, no dependencies.
// This is not a pixel test or a substitute for WebGL/Safari profiling.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync('index.html', 'utf8');
const cut = (from, to) => {
  const a = html.indexOf(from), b = html.indexOf(to, a + from.length);
  assert(a >= 0 && b > a, from);
  return html.slice(a, b);
};

// Test the actual viewer functions, not a copy.
const visibility = cut('function tourAvatarVisible(', 'function resetFollow(');
vm.runInNewContext(`
let clearSince = null, avatarShown = false, viewMode = 'follow', now = 0;
const performance = {now: () => now};
${visibility}
const update = (sep, t) => { now = t; avatarShown = tourAvatarVisible(sep); return avatarShown; };
assert.equal(update(1.19, 0), false);
assert.equal(update(1.19, 499), false);
assert.equal(update(1.19, 500), true);
for (let i = 0; i < 20; i++) assert.equal(update(i % 2 ? 1.08 : 1.17, 501 + i), true);
assert.equal(update(.96, 530), false);
assert.equal(update(1.2, 540), false);
assert.equal(update(1.17, 900), false); // interrupted clear interval
assert.equal(update(1.2, 1000), false);
assert.equal(update(1.2, 1499), false);
assert.equal(update(1.2, 1500), true);
viewMode = 'wide'; assert.equal(update(2, 1501), false);
viewMode = 'eye'; assert.equal(update(2, 1600), false);
`, {assert});

// Verify that tap and render use exactly the same projection rule.
const ray = cut('function screenRay(', 'function tapFloor(');
const render = cut('function render(', 'function notify(');
const formula = s => s.match(/viewMode\s*===\s*['"]eye['"]\?\(aspect<1\?Math\.min\(1\.50,1\.18\/aspect\):1\.10\):\(aspect<1\?1\.55:1\.22\)/)?.[0].replaceAll('"', "'");
assert(formula(ray));
assert.equal(formula(ray), formula(render));

// Guard the shader's actual shoulder coefficients and validate their behavior.
// The original response is exactly unchanged up to mapped .75.
const shader = cut('const fs=`', 'const program=');
assert(shader.includes('mapped=mapped/(1.+.30*mapped)'));
assert(shader.includes('vec3 excess=max(mapped-.75,vec3(0.))'));
assert(shader.includes('mapped=min(mapped,vec3(.75))+excess/(1.+4.*excess)'));
const old = x => Math.min(1, Math.pow(x / (1 + .3*x), 1/2.2));
const shoulder = x => {
  const mapped = x / (1 + .3*x), excess = Math.max(0, mapped-.75);
  return Math.pow(Math.min(mapped, .75) + excess/(1+4*excess), 1/2.2);
};
let prev = 0;
for(let i=0;i<=10000;i++) {
  const x = i/100, c = shoulder(x);
  assert(c >= prev && c < 1);
  if (x/(1+.3*x) <= .75) assert(Math.abs(c-old(x)) < 1e-12);
  prev=c;
}
assert(old(2) === 1 && shoulder(2) < 1);
console.log('Passed: avatar hysteresis and 500 ms reappearance gate; FOV parity; monotonic shoulder, preserved midtones, no hard highlight clipping before emissives.');
