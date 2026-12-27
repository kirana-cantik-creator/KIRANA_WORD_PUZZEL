/* node tests/validate.js  — membuat & memeriksa seluruh level */
require('../dictionary.js'); require('../levels.js');
const L = globalThis.LEVELS, K = globalThis.KAMUS.id;
let bad = 0; const sig = new Set(), grids = new Set(), t = Date.now(), per = {};
for (let i = 1; i <= L.TOTAL; i++) {
  const p = L.level(i);
  if (!L.validate(p.grid, p.size, p.words, p.paths) || p.words.length < 2 ||
      p.words.some(w => !K.all.has(w)) || new Set(p.words).size !== p.words.length) bad++;
  sig.add(p.words.slice().sort().join()); grids.add(p.grid.join(''));
  per[p.size] = (per[p.size] || 0) + 1;
}
console.log('kata target', K.targetCount, '| total kamus', K.all.size);
console.log('level', L.TOTAL, '| gagal', bad, '| kombinasi kata unik', sig.size, '| papan unik', grids.size, '| ms', Date.now() - t, per);
let r = 0;
for (let i = 0; i < 3000; i++) { try { const p = L.random('acak' + i, 1 + (i * 7) % 2600, Object.keys(K.cats)[i % 16]); if (!L.validate(p.grid, p.size, p.words, p.paths) || p.words.length < 2) r++; } catch (e) { r++; } }
console.log('puzzle acak 3000 | gagal', r);
process.exit(bad || r ? 1 : 0);
