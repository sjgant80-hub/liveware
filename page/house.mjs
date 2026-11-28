// page/house.mjs — the house layer: the crystal and the fold-opener. It loads after page/app.mjs and changes nothing it
// does. The crystal's faces are this repository's receipts, read when the page opens.
import CRYSTAL from '../vendor/house/crystal.js';
import { reveal, light, bindScroll } from '../vendor/house/house.js';

const $ = (id) => document.getElementById(id);
const get = (u) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
const [gate, wave1, t11] = await Promise.all([get('receipts/gate.json'), get('receipts/wave1.json'), get('receipts/t11.json')]);
const faces = [], labels = [];
if (gate) for (const k of gate.record.kernels) { faces.push(k.clean === true); labels.push(k.src + ' · ' + k.killed + ' of ' + k.mutants + ' breaks caught'); }
const sealed = (wave1 ? Object.keys(wave1).filter((k) => /^T\d+$/.test(k)).map((k) => wave1[k].record) : []).concat(t11 ? [t11.record] : []);
for (const r of sealed) { faces.push(r.verdict === 'pass'); labels.push(r.test + ' · sealed test · ' + r.verdict); }
const building = document.querySelectorAll('#wave2 .tag.build').length;
for (let i = 0; i < building; i++) { faces.push('build'); labels.push('a part still in build · no button, no receipt yet · kept in gold'); }
if (sealed.length) $('facet').textContent = sealed.filter((r) => r.verdict === 'pass').length + ' of ' + sealed.length + ' sealed tests pass · ' + building + ' parts still in build · point at the crystal';
const crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
if (crystal && faces.length) {
  crystal.setFaces(Array.from({ length: CRYSTAL.FACES }, (_, i) => (faces[i % faces.length] === 'build' ? 2 : faces[i % faces.length] ? 1 : 3)));
  crystal.onHover((i) => { $('facet').textContent = labels[i % labels.length]; });
  bindScroll(crystal, 0.9);
}
const openTo = (id) => { const t = document.getElementById(id); if (!t) return false; for (let e = t; e; e = e.parentElement) if (e.tagName === 'DETAILS') e.open = true; t.scrollIntoView({ block: 'start' }); return true; };
document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return; const id = decodeURIComponent(a.getAttribute('href').slice(1)); if (id && openTo(id)) { e.preventDefault(); history.replaceState(null, '', '#' + id); } });
if (location.hash) openTo(decodeURIComponent(location.hash.slice(1)));
reveal(document);
light(document);
