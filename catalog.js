// O catálogo: confere o que foi aberto e acompanha cada mudança na pasta sem precisar ler tudo de novo.
import { catOf, cleanName, episodeOf, plain } from './names.js';
import { aside, from, owner } from './tree.js';

export const away = p => !!aside(p);

// De que título é um arquivo. A leitura da pasta usa esta mesma regra, então o catálogo atualizado fica igual ao de uma nova leitura.
// known são as pastas criadas no site: contam como categoria, e não como um título.
export function where(p, known = []) {
  const a = p.split('/'), c = catOf(a[0]), own = known.filter(k => p.startsWith(k + '/')).sort((x, y) => y.length - x.length)[0] || '';
  const lv = own ? own.split('/').length : c && a.length > 1 ? 1 : 0, loose = a.length === lv + 1;
  return { id: a.slice(0, lv + 1).join('/'), top: a.slice(0, lv).join('/'), c, r: a[lv], own, loose, rel: loose ? a[lv] : a.slice(lv + 1).join('/') };
}
const ORDER = { F: 0, S: 1, D: 2 };
export const sort = L => L.sort((a, b) => ORDER[a.c] - ORDER[b.c] || a.n.localeCompare(b.n, 'pt', { numeric: true }));
export const inner = L => L.sort((a, b) => a[0].localeCompare(b[0], 'pt', { numeric: true }) || (a[0] < b[0] ? -1 : 1));

// Conta as sobras (j) e os programas (x) de cada título.
export function recount(cat) {
  if (!cat.extra) return; const by = new Map(cat.items.map(i => [i.id, i]));
  for (const i of cat.items) i.j = i.x = 0;
  for (const p of cat.extra) {
    const i = owner(by, p); if (!i) continue;
    if (/\.(exe|bat|scr|msi|cmd)$/i.test(p)) i.x++; else if (/\.(url|txt|nfo|lnk|website|fdmdownload|part|!qb|crswap)$/i.test(p) || /\/\.unwanted\//.test(p)) i.j++;
  }
  for (const i of cat.items) if (i.f0) i.f0 = i.f0.filter(f => !(f === 'sol' && !i.loose) && !(f === 'sob' && !i.j) && !(f === 'exe' && !i.x));
}

// Leva os arquivos para os lugares novos. ok traz pares [de, para]. names: id do título -> {n}, o nome escolhido.
// Devolve [id antigo, id novo, foi inteiro, é título novo] de cada título que mudou de pasta.
export function remap(cat, ok, known = [], names = new Map()) {
  const M = new Map(ok), by = new Map(cat.items.map(i => [i.id, i])), fresh = new Set(), held = [], went = [], move = [];
  for (const i of cat.items) for (const e of i.files) { const q = M.get(from(i, e)); if (q) move.push([i, e, q]); }
  for (const h of cat.held || []) { const q = M.get(h[0]); if (!q) held.push(h); else if (away(q)) held.push([q, ...h.slice(1)]); else move.push([null, h, q]); }
  const out = new Set(move.map(m => m[1])), src = new Map();
  for (const i of new Set(move.map(m => m[0]))) if (i) { i.files = i.files.filter(e => !out.has(e)); src.set(i, new Map()); }
  for (const [i, e, q] of move) {
    if (away(q)) { held.push([q, ...e.slice(1)]); continue; }
    const w = where(q, known), name = names.get(i?.id)?.n; let t = by.get(w.id);
    if (!t) {
      t = { id: w.id, top: w.top, c: w.c || i?.c || (episodeOf(q) ? 'S' : 'F'), r: w.r, n: name || cleanName(w.r), d: '', loose: w.loose ? 1 : 0, j: 0, x: 0, files: [] };
      t.d = w.own ? 'x:' + w.own : t.c; by.set(t.id, t); fresh.add(t); cat.items.push(t);
    } else if (t === i && name) t.n = name;
    // só dá para mover por cima de uma sobra vazia, então o que estava com esse nome sai da lista
    t.files = t.files.filter(x => x[0] !== w.rel); t.files.push([w.rel, ...e.slice(1)]); inner(t.files);
    if (i && t !== i) { const n = src.get(i); n.set(t, (n.get(t) || 0) + 1); }
  }
  for (const [i, T] of src) {
    const main = [...T].sort((a, b) => b[1] - a[1])[0]?.[0], whole = !i.files.length;
    for (const t of T.keys()) {
      if (fresh.has(t)) for (const k of ['z', 'tv', 'm', 'o', 'f0']) if (i[k] !== undefined && t[k] === undefined) t[k] = i[k];
      went.push([i.id, t.id, whole && t === main, fresh.has(t)]);
    }
    if (whole && main) for (const g of cat.gaps || []) if (g.i === i.id) g.i = main.id;
  }
  cat.held = held; cat.items = sort(cat.items.filter(i => i.files.length));
  const go = p => M.get(p) || p;
  if (cat.extra) cat.extra = cat.extra.map(go).filter(p => !away(p));
  if (cat.same) cat.same = cat.same.map(g => g.map(go).filter(p => !away(p)).sort()).filter(g => g.length > 1);
  if (cat.empty) cat.empty = cat.empty.filter(d => !ok.some(o => o[1].startsWith(d + '/')));
  recount(cat); return went;
}

// Tira do catálogo o que saiu da pasta.
export function without(cat, paths, dirs = []) {
  const gone = new Set(paths), out = new Set(dirs), left = L => (L || []).filter(p => !gone.has(p));
  for (const i of cat.items) i.files = i.files.filter(e => !gone.has(from(i, e)));
  cat.items = cat.items.filter(i => i.files.length);
  if (cat.extra) cat.extra = left(cat.extra);
  cat.held = (cat.held || []).filter(h => !gone.has(h[0]));
  cat.empty = (cat.empty || []).filter(p => !out.has(p));
  if (cat.same) cat.same = cat.same.map(left).filter(g => g.length > 1);
  recount(cat);
}

/* conferir um catálogo que veio de arquivo ou da memória do navegador: só passa o que tem a forma certa */
const str = x => typeof x === 'string' ? x : '', num = x => Number.isFinite(+x) ? +x : 0, list = x => Array.isArray(x) ? x : [], strs = x => list(x).filter(y => typeof y === 'string' && y);
// arquivo: [caminho, MB, formato, resolução, minutos, título gravado dentro dele, data em segundos]. Os dois últimos faltam enquanto não foram lidos
const file = L => list(L).filter(e => Array.isArray(e) && str(e[0])).map(e => { const r = [e[0], num(e[1]), num(e[2]), num(e[3]), num(e[4])]; if (typeof e[5] === 'string') r[5] = e[5]; if (num(e[6]) > 0) r[6] = num(e[6]); if (num(e[7]) > 0) r[7] = num(e[7]); return r; });
export function sane(c) {
  if (c?.v !== 1 || !Array.isArray(c.items)) throw Error('formato');
  const seen = new Set(), items = [];
  for (const i of c.items) {
    if (!i || !str(i.id) || !(i.c in ORDER) || !Array.isArray(i.files)) throw Error('formato');
    const files = file(i.files); if (!files.length || seen.has(i.id)) continue; seen.add(i.id);
    const r = str(i.r) || i.id.split('/').pop(), o = { id: i.id, top: str(i.top), c: i.c, r, n: plain(str(i.n)).trim() || cleanName(r), d: str(i.d) || i.c, loose: i.loose ? 1 : 0, j: num(i.j), x: num(i.x), files };
    for (const k of ['o', 'z']) if (str(i[k])) o[k] = i[k];
    for (const k of ['f0', 'm']) if (Array.isArray(i[k])) o[k] = strs(i[k]);
    if (i.tv === null) o.tv = null;
    else if (i.tv && typeof i.tv === 'object') { const s = {}; for (const [a, b] of Object.entries(i.tv.s || {})) if (+a > 0 && +b > 0) s[+a] = +b; o.tv = { id: num(i.tv.id), n: str(i.tv.n), a: i.tv.a ? 1 : 0, s }; }
    items.push(o);
  }
  if (!items.length) throw Error('formato');
  const cats = {}; for (const k in ORDER) if (str(c.cats?.[k])) cats[k] = c.cats[k];
  return {
    v: 1, root: str(c.root) || 'Pasta', at: Number.isNaN(Date.parse(c.at)) ? new Date().toISOString() : c.at, cats, ...(num(c.full) > 0 ? { full: num(c.full) } : {}), items, held: file(c.held), empty: strs(c.empty), hid: strs(c.hid),
    ...(Array.isArray(c.extra) ? { extra: strs(c.extra) } : {}), ...(Array.isArray(c.same) ? { same: c.same.map(strs).filter(g => g.length > 1) } : {}), ...(str(c.at_smb) ? { at_smb: c.at_smb } : {}),
    gaps: list(c.gaps).filter(g => g && str(g.id) && str(g.t)).map(g => ({ id: g.id, k: str(g.k), t: g.t, w: str(g.w), y: str(g.y), i: str(g.i) })),
  };
}
