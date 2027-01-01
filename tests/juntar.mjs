// Duas máquinas com mudanças ao acaso: depois de trocar os arquivos, as duas têm de chegar na mesma lista e nas mesmas escolhas.
import assert from 'node:assert';
import { mark, news, newer, apply, files } from '../sync.js';
let seed = +process.argv[2] || 1; const N = +process.argv[3] || 300, R = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
const blank = () => ({ v: 1, root: 'm', at: '2026', cats: {}, items: [], held: [], extra: [], empty: [], same: [], gaps: [] }), P = k => `Series/T${k % 4}/${1 + k % 2} Temporada/E${k}.mkv`;
const put = (cat, ps) => apply(cat, ps.map(p => ['v/' + p, [5, 4, 1080, 20]]), blank(), []), cut = (cat, ps) => apply(cat, ps.map(p => ['v/' + p, undefined]), blank(), []);
const text = M => JSON.stringify([...M].sort()), to = M => Object.fromEntries([...M].map(([k, v]) => [k, JSON.stringify(v)]));
for (let n = 0; n < N; n++) {
  let now = 1000; const disk = new Set(Array.from({ length: 12 }, () => P(R(30)))), pc = [0, 1].map(() => { const cat = put(blank(), [...disk]); return { cat, S: { t: {}, full: 500, was: to(files(cat)) }, me: new Map(), Z: { t: {}, was: {} } }; });
  for (let s = 0; s < 25; s++) {
    now += 10; const k = R(2), a = pc[k], b = pc[1 - k], r = R(5), p = P(R(30));
    if (r === 0 && !disk.has(p)) { disk.add(p); put(a.cat, [p]); } else if (r === 1 && disk.has(p)) { disk.delete(p); cut(a.cat, [p]); }
    else if (r === 2) { a.cat = put(blank(), [...disk]); a.S = { t: {}, full: now, was: to(files(a.cat)) }; } else if (r === 3) { if (R(3)) a.me.set('F/' + p, ['dup', 'rev'][R(2)]); else a.me.delete('F/' + p); }
    mark(a.S, files(a.cat), now); mark(a.Z, a.me, now);
    if (r === 4 || s > 22) for (const [x, y] of s > 22 ? [[a, b], [b, a]] : [[a, b]]) {
      const q = news(files(x.cat), x.S, files(y.cat), y.S); apply(x.cat, q.out, y.cat, []); x.S = { t: q.t, full: q.full, was: to(files(x.cat)) };
      for (const [c, v, t] of newer(x.me, x.Z.t, y.me, y.Z.t)) { x.Z.t[c] = t; if (v === undefined) x.me.delete(c); else x.me.set(c, v); } x.Z.was = to(x.me);
    }
  }
  assert.equal(text(files(pc[0].cat)), text(files(pc[1].cat)), 'listas ' + n); assert.equal(text(pc[0].me), text(pc[1].me), 'escolhas ' + n);
  assert.equal(text([...files(pc[0].cat).keys()].map(k => [k])), text([...disk].map(p => ['v/' + p])), 'disco ' + n);
}
console.log(N + ' encontros certos');
