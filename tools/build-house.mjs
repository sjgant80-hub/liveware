// tools/build-house.mjs — write index.html to the AI Native house standard, from page/legacy.html (the page exactly as it
// was before the house standard, kept as this build's source) and this repository's receipts.
//   node tools/build-house.mjs           write index.html
//   node tools/build-house.mjs --check   exit 1 if index.html is not what this script builds
//
// Nothing of the old page is dropped, with one stated exception. The glass is "Run every test" and the live scoreboard;
// every test, the old opening, every other part and the footer are folded behind a click, in full, with their ids, so
// page/app.mjs finds every element as before. The exception: the old light/dark switch, because the house is dark only;
// page/app.mjs gets one character so it runs without it ($('theme').addEventListener -> $('theme')?.addEventListener).
// The old styles (page/app.css) are kept for the old content only, scoped under .legacy. The moving background (the
// mycelium canvas) is still drawn by the page script, but hidden: the crystal is the page's one moving picture.
// The policy is unchanged: scripts from this site only, so the house layer is a file, page/house.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scope } from './house-scope.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8').split('\r\n').join('\n');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const CREDIT = 'Powered by the Konomi architecture, created by Thomas Frumkin.';
const SUPPLIER = '<a href="https://www.ai-nativesolutions.com">AI Native Solutions</a>';

// ---- the old page, taken apart (nothing is thrown away) ------------------------------------------------------------
// one factual fault in the old words, corrected and named in "what changed": the old footer named a different maker.
// Simon's rule (public-name-is-kar, 11 Nov 2026): public credit lines read "built by Kar for AI Native Solutions";
// Simon Gant is the licence holder (the LICENSE file is not touched).
const BYLINE_OLD = 'Built by Simon Gant, AI Native Solutions', BYLINE_NEW = 'Built by Kar for AI Native Solutions';
const OLD = read('page/legacy.html').replace(BYLINE_OLD, BYLINE_NEW);
if (!read('page/legacy.html').includes(BYLINE_OLD)) throw new Error('the old footer no longer says ' + BYLINE_OLD);
const pick = (re, what) => { const m = OLD.match(re); if (!m) throw new Error('page/legacy.html has no ' + what); return m; };
const headOld = OLD.slice(OLD.indexOf('<meta charset'), OLD.indexOf('</head>'));
const headKept = headOld.split('\n').filter((l) => l.trim() && !/<link rel="stylesheet" href="page\/app\.css">/.test(l)).join('\n');
const appTag = pick(/<script type="module" src="page\/app\.mjs"><\/script>/, 'page script')[0];
const preBody = OLD.slice(OLD.indexOf('<body>') + 6, OLD.indexOf('<header class="top">')).trim();   // boot line, canvas, arrow defs
const brand = pick(/<header class="top">([\s\S]*?)<\/header>/, 'brand bar')[1];
if (!/<button class="theme" id="theme"/.test(brand)) throw new Error('the brand bar no longer has the switch this script removes');
const brandKept = brand.replace(/\s*<button class="theme" id="theme"[^>]*>[\s\S]*?<\/button>/, '');
const tabs = pick(/<div class="in wrap" id="tabs">([\s\S]*?)<\/div>/, 'contents')[1];
const links = [...tabs.matchAll(/<a href="#([\w-]+)">([^<]*)<\/a>/g)].map((m) => [m[1], m[2]]);
const region = OLD.slice(OLD.indexOf('<main class="wrap">') + 19, OLD.indexOf('</main>'));
const footer = pick(/<footer><div class="wrap">([\s\S]*?)<\/div><\/footer>/, 'footer')[1].trim();
const oneliner = pick(/<p class="oneliner">[\s\S]*?<\/p>/, 'one-liner')[0];
const board = pick(/<div class="wrap" style="padding:0">\s*<p class="sectlabel"[^>]*><b>Your run, live\.<\/b>[\s\S]*?<div class="board" id="board"><\/div>\s*<\/div>/, 'live scoreboard')[0];
// the scoreboard's original caption stays word for word, one click away; a plain line is in view instead
const boardCap = board.match(/<p class="sectlabel"[^>]*>[\s\S]*?<\/p>/)[0];
const boardGlass = board.replace(boardCap, '<p class="sectlabel" style="margin-top:22px"><b>Your run, live.</b> Each card turns green when its test passes here, and red when it fails.</p>\n  <details class="fold"><summary>This box’s original description, word for word</summary><div class="legacy">' + boardCap + '</div></details>');
const starts = [...region.matchAll(/<section id="([\w-]+)"[^>]*>/g)].map((m) => ({ id: m[1], at: m.index }));
const parts = starts.map((s, i) => { let html = region.slice(s.at, i + 1 < starts.length ? starts[i + 1].at : region.length); html = html.slice(0, html.lastIndexOf('</section>') + 10).trim(); return { id: s.id, html, title: text((html.match(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/) || [, s.id])[1]) }; });
const hero = parts.find((p) => p.id === 'hero');
const cta = hero && hero.html.match(/\s*<div class="cta">[\s\S]*?<\/div>/);
if (!hero || !cta || !cta[0].includes('id="runall"')) throw new Error('the old opening lost its "Run every test" button');
const runline = hero.html.match(/\s*<p class="runline">[\s\S]*?<\/p>/);
const heroFolded = hero.html.replace(cta[0], '').replace(runline ? runline[0] : '', '').replace('<section id="hero" class="hero">', '<section id="hero" class="was-hero">');
const said = parts.reduce((a, p) => a + p.html.length, 0) + oneliner.length + board.length;
if (said < region.replace(/\s+/g, '').length * 0.9) throw new Error('the old page has parts this script does not carry');

// ---- the receipts (they change only when CI re-measures or a test is re-sealed) ------------------------------------
const gate = JSON.parse(read('receipts/gate.json')).record, wave1 = JSON.parse(read('receipts/wave1.json')), t11 = JSON.parse(read('receipts/t11.json'));
const sealed = Object.keys(wave1).filter((k) => /^T\d+$/.test(k)).map((k) => wave1[k].record).concat([t11.record]);
const passed = sealed.filter((r) => r.verdict === 'pass').length;
const killed = gate.kernels.reduce((a, k) => a + k.killed, 0), mutants = gate.kernels.reduce((a, k) => a + k.mutants, 0), baselined = gate.kernels.reduce((a, k) => a + k.baselined.length, 0), survived = gate.kernels.reduce((a, k) => a + k.survived, 0);
const building = [...OLD.matchAll(/<h4>([^<]*?)\s*<span class="tag build">IN BUILD<\/span><\/h4>/g)].map((m) => m[1].trim());
const inBuild = building.length;
if (inBuild !== (OLD.match(/<span class="tag build">IN BUILD<\/span>/g) || []).length) throw new Error('a part in build has a heading this script cannot read');
// the parts still in build are named in view, in gold: unfinished, not failed (red is kept for a test that failed)
const buildingHtml = `<div class="stack reveal" id="in-build">${building.map((t, i) => `<div class="srow gold"><div class="d">${String(i + 1).padStart(2, '0')}</div><div class="nm"><b>${esc(t)}</b><span class="tag gd">in build · no button yet</span></div></div>`).join('')}</div>`;
const ofN = (a, b, cls) => `<span class="${cls}">${fmt(a)}</span><span class="was" style="font-size:.42em"> of ${fmt(b)}</span>`;
const receipts = [
  { n: ofN(passed, sealed.length, passed === sealed.length ? 'now' : 'bad'), lab: `sealed tests pass. Each was written down, with what would make it fail, before it was run. The same tests run on GitHub's computers each time the code changes.`, src: 'receipts/wave1.json', what: 'the sealed receipts' },
  { n: ofN(killed, mutants, survived === 0 ? 'now' : 'bad'), lab: `planted breaks in its own code that its tests caught. ${baselined === 0 ? 'None were left.' : `The ${baselined === 1 ? 'one left changes nothing' : baselined + ' left change nothing'}, and the record says why.`}`, src: 'receipts/gate.json', what: 'the test of the tests' },
  { n: `<span class="wait">${inBuild}</span>`, lab: 'parts are still being built, so they have no button and no receipt yet. Shown in gold, never painted green.', src: '#wave2', what: 'the parts still in build' },
];
const receiptsHtml = receipts.map((r) => `<div class="stat reveal"><div class="n">${r.n}</div><div class="lab">${esc(r.lab)}</div><a class="src" href="${r.src}">receipt: ${esc(r.what)} ↗</a></div>`).join('');

const ROLE = {
  receipt: ['The receipt', 'fingerprints what a test took in, gave out and decided'], rng: ['The dice', 'makes every random choice repeatable from a seed'],
  compress: ['The packer', 'shrinks data and gives back every byte'], seed: ['The seed', 'grows the system from one signed file, and refuses a changed one'],
  door: ['The door', 'turns away attacks and floods'], mesh: ['The mesh', 'links two tabs with no server, and refuses a fake peer'],
  t11: ['The guarantee', 'works out who pays from a re-run exam'], mintcase: ['The cost case', 'works out the cost of a process from your own numbers'],
};
const rowsHtml = gate.kernels.map((k, i) => { const [nm, line] = ROLE[k.kernel] || [k.kernel, k.src];
  return `<div class="srow${k.clean ? '' : ' red'}" title="${esc(k.src)}"><div class="d">${String(i + 1).padStart(2, '0')}</div><div class="nm"><b>${esc(nm)}</b><span>${esc(line)}</span><span class="tag ${k.clean ? 'cy' : 'rd'}">${k.killed} of ${k.mutants} breaks caught</span></div></div>`; }).join('');

const ROLES = [
  ['Chief executive', 'A supplier’s claim becomes a button you press. You see the result yourself instead of trusting a slide.'],
  ['Finance', 'The guarantee says who pays when a test is re-run and fails. The cost case uses your own numbers.', ['business', 'Work it out']],
  ['Technology', 'Small files, each tested by breaking it. The same tests run on GitHub’s machines and in your browser.'],
  ['Security', 'Try to break it: change a byte of the seed, flood the door, send a fake peer. Each should be refused.'],
  ['The teams', 'Press one button and read the receipts. No install and no sign-up.'],
];
const rolesHtml = ROLES.map(([r, l, link]) => `<div class="act reveal"><b>${esc(r)}</b><p>${esc(l)}${link ? ` <a href="#${link[0]}">${esc(link[1])}</a>.` : ''}</p></div>`).join('');

const walk = (() => { try { return JSON.parse(read('receipts/walk-house.json')); } catch { return null; } })();
const walkHtml = !walk ? '<p>This page was rebuilt to the house standard on 28 November 2026. Its buyer walk is still owed: a local model has not yet read it as a buyer would. It will run when the machine is free, and what it finds will be shown here.</p>' : (() => {
  const fixed = walk.points.filter((x) => x.outcome === 'fixed').length, kept = walk.points.length - fixed;
  const top = `<p>A local AI model (${esc(walk.model)}) read this page cold as ${walk.buyers.length} buyers, part by part: ${walk.readings} readings. It is a first check, not a customer's opinion. Kar checked each point it raised against the page.</p><p>It read the page as it was before the fixes below.</p>`
    + `<p>${walk.points.length === 0 ? 'It raised no point that needed a change.' : `It raised ${walk.points.length} points. ${fixed} ${fixed === 1 ? 'was' : 'were'} fixed on this page, and ${kept} ${kept === 1 ? 'was' : 'were'} not changed, each for the reason given.`}</p>`;
  return top + `<ul class="walk">${walk.points.map((x) => `<li><b>${x.outcome === 'fixed' ? 'Fixed' : 'Not changed'}.</b> ${esc(x.point)} <span class="muted">${esc(x.why)}</span></li>`).join('')}</ul><p><a class="src" href="receipts/walk-house-raw.json">receipt: every reading, word for word ↗</a></p>`;
})();

const fold = (summary, body, id) => `<details class="fold" id="${id}"><summary>${esc(summary)}</summary><div class="legacy">${body}</div></details>`;
const folds = [fold('The original opening', `<div class="was-brand">${brandKept.trim()}</div>\n${heroFolded}`, 'fold-hero')]
  .concat(parts.filter((p) => p.id !== 'hero').map((p) => fold(p.title.replace(/\s*PROVEN · receipt$/, ' (proven, with a receipt)').replace(/\s*IN BUILD$/, ' (in build)'), p.id === 'start' ? p.html + '\n' + oneliner : p.html, 'fold-' + p.id)))
  .concat([fold('The original footer: credits and licence', footer, 'fold-footer')]).join('\n');
const jump = links.map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join('');

const LOCAL_CSS = `
#myc,.veil{display:none}
@media(max-width:760px){.hero .hero-in{padding-bottom:108px}}
.jump{display:flex;flex-wrap:wrap;gap:6px 8px;padding:18px 0 4px}
.jump a{display:inline-flex;align-items:center;min-height:36px;padding:0 12px;border:1px solid rgba(174,190,203,.18);border-radius:999px;color:var(--soft);text-decoration:none;font:500 .88rem var(--mono,'JetBrains Mono',monospace)}
.jump a:hover,.jump a:focus-visible,.jump a.on{color:var(--cyan);border-color:var(--cyan)}
.steps-now{margin:0;padding-left:1.2em;color:var(--soft)}.steps-now li{margin:.35em 0}
.glass .legacy .wrap{padding:0;max-width:none}
details.fold{border:1px solid rgba(174,190,203,.14);border-radius:12px;margin:10px 0;background:rgba(8,19,32,.6)}
details.fold>summary{padding:14px 16px;cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center}
details.fold>.legacy{padding:0 16px 16px;overflow-x:auto}
details.fold>.legacy>section>h3:first-child{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.legacy .was-brand h1{font-size:1.2rem;margin:12px 0 0}
.legacy [class*="grid"]>*,.legacy .hiw>*{min-width:0}
.acts .act b{display:block;color:var(--ink);margin-bottom:.3em}
.acts .act p{margin:0;color:var(--soft)}
ul.walk li{margin:.4em 0}
.legacy .stat{container-type:normal;min-width:0}
.legacy .tag{white-space:normal;max-width:100%}
`;

const page = `<!doctype html>
<html lang="en" data-theme="dark">
<head>
${headKept.replace('<meta name="viewport" content="width=device-width, initial-scale=1">', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">')}
<style>
${read('vendor/house/house.css').trim()}
/* the old page's own styles (page/app.css), for its own content only (scope() from the house standard) */
${scope(read('page/app.css').replace(/^@import[^;]*;/gm, ''))}
${LOCAL_CSS.trim()}
</style>
</head>
<body>
${preBody}
<main id="top">
<header class="hero">
  <canvas id="crystal" role="img" aria-label="A crystal of faces. Each lit face is one of this build's records: cyan when it holds, red when it is not built yet and is kept in view."></canvas>
  <div class="hero-shade"></div>
  <div class="wrap hero-in">
    <p class="eyebrow reveal">Don't trust us. Break it.</p>
    <h1>Software that is alive. <em>Prove it yourself.</em></h1>
    <p class="lede reveal">Liveware is one small living system on one page. Every claim it makes is a button. Press it and the real code runs here, in your browser, and hands you a receipt you can check.</p>
  </div>
  <p class="facet" id="facet" aria-live="polite">Reading the receipts.</p>
</header>

<div class="wrap"><nav class="jump" aria-label="On this page" id="tabs">${jump}</nav></div>

<section class="pad" id="receipts">
  <div class="wrap">
    <p class="kline reveal">Measured, not claimed</p>
    <h2 class="claim reveal">Read from its own receipts. <b>Press “receipt” under a number to open the file it comes from.</b></h2>
    <div class="stats">${receiptsHtml}</div>
    <p class="sub reveal">Still being built, named here so nothing unfinished is hidden:</p>
    ${buildingHtml}
  </div>
</section>

<section class="pad alt" id="start-now">
  <div class="wrap">
    <p class="kline reveal">Start here</p>
    <h2 class="claim reveal">Three steps. <b>No sign-up.</b></h2>
    <ol class="steps-now reveal">
      <li>Press <b>Run every test</b> in the box below. It runs here, on your computer.</li>
      <li>Watch each card turn green or red. A failure is shown, never hidden.</li>
      <li>Open any test further down and try to break it: change a byte of the seed, flood the door, or send a fake peer. Each attack should be refused, and the page shows whether it was.</li>
    </ol>
    <p class="sub reveal">The full guide is in <a href="#start">Start here</a>, further down.</p>
  </div>
</section>

<section class="pad proof" id="glass-wrap">
  <div class="wrap">
    <p class="kline reveal">Try it: it runs here, on your machine</p>
    <div class="glass"><div class="legacy">${cta[0].trim()}${runline ? runline[0] : ''}
${boardGlass}</div></div>
  </div>
</section>

<section class="pad" id="built">
  <div class="wrap">
    <p class="kline reveal">How it is built</p>
    <h2 class="claim reveal">Small files, one job each. <b>Each one tested by breaking it.</b></h2>
    <div class="stack reveal">${rowsHtml}</div>
  </div>
</section>

<section class="pad alt" id="who">
  <div class="wrap">
    <p class="kline reveal">Who it is for</p>
    <h2 class="claim reveal">Claims you can check. <b>Something for each role.</b></h2>
    <div class="acts">${rolesHtml}</div>
  </div>
</section>

<section class="pad" id="said">
  <div class="wrap">
    <p class="kline reveal">Said straight</p>
    <h2 class="claim reveal">What it does not claim. <b>What can go wrong.</b></h2>
    <details class="honest reveal"><summary>What it does not claim</summary><div class="in">
      <p>It does not claim to be generally intelligent. Each test proves one narrow thing, and says what it will not claim.</p>
      <p>${inBuild} parts are still being built. They have no button, so they have no receipt, and the page says so.</p>
      <p>The guarantee's teacher model ran once, on a laptop. Its answers are recorded; that model is not re-run here.</p></div></details>
    <details class="honest reveal"><summary>What can go wrong</summary><div class="in">
      <p>A test can only fail in the ways it was written to catch. A passing test is a measurement, not a promise.</p>
      <p>The mesh test needs a second tab. Some browsers limit that, and the test will say it could not run.</p>
      <p>A slow or old device runs the tests slowly. The answers stay the same.</p></div></details>
    <details class="honest reveal"><summary>Your data, who owns it, and support</summary><div class="in">
      <p>Everything runs in your browser. A file you drop in is never uploaded. This page loads only its own files.</p>
      <p>The code is open under the MIT licence.</p>
      <p>It is supplied by ${SUPPLIER}. Support is agreed per deployment, in each deployment's agreement.</p>
      <p>It is built and kept by Kar, an AI. It has one human owner, Simon Gant.</p></div></details>
    <details class="honest reveal"><summary>What changed on this page</summary><div class="in">
      <p>This page was rebuilt to the house standard, the layout every page of this estate now shares. Every part of the old page is below, one click away.</p>
      <p>One fact in the old words was corrected: the old footer's credit line now matches the house's. It reads built by Kar for AI Native Solutions; Simon Gant is the licence holder.</p>
      <p>One thing was taken out: the switch between light and dark. This page is dark only. The page script changed by one character so it runs without it.</p>
      <p>The old page had a moving pattern behind everything. It is hidden now, so the only moving picture is the crystal at the top. The tests, the receipts and the code were not changed.</p></div></details>
    <details class="honest reveal"><summary>What a buyer walk found, and what was done</summary><div class="in">
      ${walkHtml}</div></details>
  </div>
</section>

<section class="pad alt" id="full">
  <div class="wrap">
    <p class="kline reveal">Every detail is still here</p>
    <h2 class="claim reveal">Every test and every part of the old page, in full. <b>Press a title to open it.</b></h2>
${folds}
  </div>
</section>

<footer>
  <div class="wrap frow">
    <div><div class="brand">Liveware</div><div class="fnote">Built by Kar · MIT licence (holder Simon Gant) · supplied by ${SUPPLIER}<br>${CREDIT}</div></div>
    <div class="taglist"><span>›</span> Every claim is a button.<br><span>›</span> Every button gives a receipt.</div>
  </div>
</footer>
</main>
${appTag}
<script type="module" src="page/house.mjs"></script>
</body>
</html>
`;

export function build() { return page; }
export const APP_FROM = "$('theme').addEventListener(";
export const APP_TO = "$('theme')?.addEventListener(";

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = join(ROOT, 'index.html');
  if (process.argv.includes('--check')) {
    if (readFileSync(out, 'utf8') !== page) { console.error('index.html is not what tools/build-house.mjs builds; run node tools/build-house.mjs'); process.exit(1); }
    console.log('index.html is what tools/build-house.mjs builds');
  } else { writeFileSync(out, page); console.log(`wrote index.html · ${receipts.length} receipts · ${gate.kernels.length} parts rows · ${parts.length} old parts folded`); }
}
