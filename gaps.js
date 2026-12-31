// Descobre o que falta e o que está repetido a partir dos episódios de cada título.
import { episodeOf, seasonOfFolder } from './names.js';

export const ranges = L => {
  const o = [];
  for (const x of [...L].sort((a, b) => a - b)) if (o.length && x === o.at(-1)[1] + 1) o.at(-1)[1] = x; else o.push([x, x]);
  return o;
};
const text = L => {
  const r = ranges(L).map(([a, b]) => a === b ? `${a}` : b === a + 1 ? `${a} e ${b}` : `${a} a ${b}`);
  return r.length > 8 ? `${L.length} episódios (${r.slice(0, 6).join(', ')} e outros)` : `ep. ${r.join(', ')}`;
};
const list = L => { const r = ranges(L).map(([a, b]) => a === b ? `${a}ª` : `${a}ª ${b === a + 1 ? 'e' : 'a'} ${b}ª`); return r.join(', '); };

// i.hid são os arquivos do título que o Chrome esconde: existem no servidor, então não faltam.
export function study(i) {
  const S = new Map(), first = new Map(), out = { gaps: [], miss: [], lost: [], twice: 0, wrong: 0, none: 0, src: '' };
  for (const [rel] of i.files) {
    const e = episodeOf(rel);
    if (!e) { out.none++; continue; }
    const f = seasonOfFolder(rel);
    if (e.own && f && f !== e.s && e.s < 100) out.wrong++;
    const k = e.s + '/' + e.e[0] + e.l;
    if (first.has(k)) out.twice++; else first.set(k, 1);
    const set = S.get(e.s) || S.set(e.s, new Set()).get(e.s);
    e.e.forEach(x => set.add(x));
  }
  for (const p of i.hid || []) { const e = episodeOf(p); if (e) { const set = S.get(e.s) || S.set(e.s, new Set()).get(e.s); e.e.forEach(x => set.add(x)); } }
  S.delete(0);
  if (i.c === 'F' || !S.size) return out;
  const seas = [...S.keys()].sort((a, b) => a - b);
  if (seas.at(-1) > 100) return out;
  const off = i.tv?.s, ok = off && seas.every(s => off[s] && Math.max(...S.get(s)) <= off[s]);
  let miss = [], lost = [];
  if (ok) {
    out.src = 'TVMaze';
    for (const s of Object.keys(off).map(Number)) {
      if (!S.has(s)) { lost.push(s); continue; }
      const L = []; for (let e = 1; e <= off[s]; e++) if (!S.get(s).has(e)) L.push(e);
      if (L.length) miss.push([s, L]);
    }
  } else {
    out.src = 'numeração';
    for (let s = 1; s < seas.at(-1); s++) if (!S.has(s)) lost.push(s);
    let last = 0;
    for (const s of seas) {
      const v = [...S.get(s)], a = Math.min(...v), b = Math.max(...v), from = a > last && last > 1 && a === last + 1 ? a : 1, L = [];
      for (let e = from; e <= b; e++) if (!S.get(s).has(e)) L.push(e);
      if (L.length) miss.push([s, L]);
      last = b;
    }
  }
  out.miss = miss; out.lost = lost;
  if (lost.length) out.gaps.push(`${lost.length > 1 ? 'Temporadas' : 'Temporada'} ${list(lost)}`);
  for (const [s, L] of miss) out.gaps.push(`T${s}: ${text(L)}`);
  const all = miss.flatMap(([s, L]) => L.map(e => S.get(s).has(e - 1) && !L.includes(e + 1)));
  out.pairs = all.length >= 4 && all.filter(Boolean).length > all.length * .7;
  return out;
}
