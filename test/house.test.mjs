// house.test.mjs — the page holds to the AI Native house standard and cannot drift back: the seven-rule ship gate and
// the reading check (vendored and pinned from house-standard); index.html is exactly what tools/build-house.mjs builds
// from page/legacy.html and the receipts; nothing the old page said is lost (the light/dark switch is the one stated
// removal); page/app.mjs differs by the one stated character; the policy still allows this site's files only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import STANDARD from '../vendor/house/standard.mjs';
import { check as plain } from '../vendor/house/plain.mjs';
import { build, APP_FROM, APP_TO } from '../tools/build-house.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').split('\r\n').join('\n');
const html = read('index.html'), legacy = read('page/legacy.html');
const flat = (h) => h.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();

test('house · the page passes all seven house-standard rules and the reading check', () => {
  const r = STANDARD.check(html), p = plain(html);
  assert.equal(r.pass, true, r.rules.filter((x) => !x.pass).map((x) => `${x.id} ${x.name}: ${x.why}`).join('\n'));
  assert.equal(p.pass, true, p.rules.filter((x) => !x.pass).map((x) => `${x.id} ${x.name}: ${x.why}`).join('\n'));
});
test('house · index.html is exactly what tools/build-house.mjs builds', () => {
  assert.equal(html, build(), 'run node tools/build-house.mjs');
});
test('house · nothing the old page said is lost, and every old id is still there (the switch is the one stated removal)', () => {
  const have = flat(html);
  // the two stated changes to the old words: the switch removed, and the footer's credit line corrected
  const lost = [...new Set(flat(legacy.slice(legacy.indexOf('<body')).replace(/<button class="theme" id="theme"[\s\S]*?<\/button>/, '').replace('Built by Simon Gant, AI Native Solutions', 'Built by Kar for AI Native Solutions')).split(' ').filter((w) => w.length > 3 && !have.includes(w)))];
  assert.deepEqual(lost, [], 'the old page lost words');
  for (const m of legacy.matchAll(/\sid="([\w-]+)"/g)) if (m[1] !== 'theme') assert.match(html, new RegExp(`\\sid="${m[1]}"`), m[1]);
  assert.doesNotMatch(html, /id="theme"/);
});
test('house · page/app.mjs differs by the one stated character, and still runs the page', () => {
  const app = read('page/app.mjs');
  assert.ok(app.includes(APP_TO) && !app.includes(APP_FROM));
  assert.match(html, /<script type="module" src="page\/app\.mjs"><\/script>/);
});
test('house · scripts and requests come from this site only, and the credit and supplier are on the page', () => {
  assert.match(html, /script-src 'self';/);
  assert.match(html, /connect-src 'self';/);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/, 'no inline script');
  assert.doesNotMatch(html, /<(img|script|iframe|link)\b[^>]*\b(src|href)="https?:/i);
  const t = flat(html);
  for (const s of ['Powered by the Konomi architecture, created by Thomas Frumkin.', 'AI Native Solutions', 'Built by Kar', 'Support is agreed per deployment']) assert.ok(t.includes(s), s);
});
test('house · every part still in build is named before any fold, in a gold row (red is for failures only)', () => {
  const building = [...legacy.matchAll(/<h4>([^<]*?)\s*<span class="tag build">IN BUILD<\/span><\/h4>/g)].map((m) => m[1].trim());
  assert.ok(building.length > 0);
  let open = html.slice(html.indexOf('<body')); for (;;) { const t = open.replace(/<details\b(?:(?!<details\b)[\s\S])*?<\/details>/g, ' '); if (t === open) break; open = t; }
  for (const b of building) assert.ok(open.includes(`<b>${b.replace(/&/g, '&amp;')}</b><span class="tag gd">in build`), b);
  assert.doesNotMatch(open, /class="srow red"/, 'no red row: nothing on this page has failed');
  assert.match(open, /<span class="wait">\d+<\/span><\/div><div class="lab">parts are still being built/);
});
test('house · the old footer names the same maker as the house: built by Kar for AI Native Solutions (the one corrected fact)', () => {
  assert.ok(legacy.includes('Built by Simon Gant, AI Native Solutions'), 'the old page said it');
  assert.ok(!html.includes('Built by Simon Gant'), 'no second maker on the page');
  assert.ok(html.includes('Built by Kar for AI Native Solutions'));
  assert.match(html, /the old footer’s credit line now matches the house’s|the old footer's credit line now matches the house's/);
});
