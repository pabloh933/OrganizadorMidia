// Reler só uma pasta tem que dar o mesmo catálogo que reler tudo, quando só ela mudou.
// Uso: node tests/releitura.mjs [semente] [rodadas]
import { buildCatalog, heir, piece, readFormats } from '../scan.js';
import { folder } from '../disk.js';
import { from } from '../tree.js';
let seed = +process.argv[2] || 1; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, pick = L => L[Math.floor(rnd() * L.length)], chance = p => rnd() < p, int = n => Math.floor(rnd() * n);

/* vídeos de mentira: um começo de MKV de verdade e o resto calculado na hora, sem ocupar memória */
const U = t => [...new TextEncoder().encode(t)], hex = n => { const L = []; for (; n; n = Math.floor(n / 256)) L.unshift(n % 256); return L; }, el = (id, L) => [...hex(id), 0x40 | L.length >> 8, L.length & 255, ...L];
const head = v => [...el(0x1A45DFA3, el(0x4282, U('matroska'))), 0x18, 0x53, 0x80, 0x67, 1, 255, 255, 255, 255, 255, 255, 255, ...el(0x1549A966, [...el(0x2AD7B1, hex(1000000)), ...(v.t ? el(0x7BA9, U(v.t)) : [])]), ...el(0x1654AE6B, el(0xAE, [...el(0x83, [1]), ...el(0x86, U(v.codec)), ...el(0xE0, [...el(0xB0, [7, 128]), ...el(0xBA, [4, 56])])])), 0x1F, 0x43, 0xB6, 0x75, 1, 255, 255, 255, 255, 255, 255, 255];
const file = (name, v) => ({ name, size: v.size, lastModified: v.at, slice: (a, z) => ({ async arrayBuffer() { const h = head(v), b = new Uint8Array(Math.max(0, Math.min(z, v.size) - a)); for (let k = 0; k < b.length; k++) b[k] = a + k < h.length ? h[a + k] : (v.seed * 31 + (a + k) * 7 + ((a + k) >> 9) * v.seed) & 255; return b.buffer; } }) });
const err = n => Object.assign(Error(n), { name: n });
function dir(S, at, fail) {
  const under = () => { const M = new Map(); for (const p of [...S.files.keys(), ...[...S.dirs].map(d => d + '/')]) if (p.startsWith(at)) { const r = p.slice(at.length), k = r.indexOf('/'); if (r) M.set(k < 0 ? r : r.slice(0, k), k < 0 ? 'file' : 'directory'); } return M; };
  const node = (n, kind) => kind === 'directory' ? dir(S, at + n + '/', fail) : { kind: 'file', name: n, async getFile() { const v = S.files.get(at + n); if (!v) throw err('NotFoundError'); S.opened++; return file(n, v); } };
  const get = kind => async n => { const M = under(); if (!M.has(n)) throw err('NotFoundError'); if (M.get(n) !== kind) throw err('TypeMismatchError'); return node(n, kind); };
  return { kind: 'directory', name: at ? at.split('/').at(-2) : S.root, async *entries() { S.listed++; if (fail?.(at)) throw err('NotReadableError'); for (const [n, kind] of under()) yield [n, node(n, kind)]; }, getDirectoryHandle: get('directory'), getFileHandle: get('file') };
}
const TOPS = ['Filmes', 'Series', 'Desenhos e Animes'], never = () => false, quiet = () => {};
const see = c => JSON.stringify({ items: c.items.map(i => [i.id, i.top, i.c, i.r, i.n, i.d, i.loose, i.j, i.x, i.files.map(e => [...e.slice(0, 5), e[6]])]), extra: [...c.extra].sort(), held: [...c.held].sort(), empty: [...c.empty].sort(), same: c.same.map(g => [...g].sort()).sort(), cats: Object.entries(c.cats).sort() });
async function whole(S, old) { const b = await buildCatalog({ handle: dir(S, '') }, old, quiet, never); await readFormats(b, quiet, never); return b.cat; }

const stat = { titulo: 0, categoria: 0, sumiu: 0, solto: 0, iguais: 0, herdeiro: 0, abertos: 0, tudo: 0 }, N = +process.argv[3] || 400;
for (let run = 0; run < N; run++) {
  const S = { root: 'midia', files: new Map(), dirs: new Set(), opened: 0, listed: 0 }; let id = 1; // at é a data do arquivo
  const mb = () => (3 + int(12)) * 1e6 + int(3) * 1000, video = () => ({ seed: id++, at: 1.7e12 + int(1e6) * 1e4, size: mb(), codec: pick(['V_MPEGH/ISO/HEVC', 'V_MPEGH/ISO/HEVC', 'V_MPEG4/ISO/AVC']), t: chance(.4) ? pick(['BAIXADO DE SITE.COM', `S01E${int(9)} - SITE.COM`]) : '' });
  const twin = () => S.files.size && chance(.35) ? { ...pick([...S.files.values()].filter(v => v.codec) .concat([video()])) } : video(), ep = () => `Show S0${1 + int(2)}E0${1 + int(9)}${chance(.3) ? ' - Um nome' : ''}.mkv`;
  for (const t of TOPS) for (let k = 1 + int(4); k--;) {
    if (chance(.25)) { S.files.set(`${t}/Solto ${k}.mkv`, twin()); if (chance(.4)) S.files.set(`${t}/Solto ${k}.srt`, { seed: 0, size: 9 }); continue; }
    const d = `${t}/${pick(['Casa', 'Show', 'Ação'])} ${k}/`; for (let n = 1 + int(5); n--;) S.files.set(d + pick(['', '1 Temporada/', 'Temporada 02/']) + (chance(.8) ? ep() : `legenda ${n}.srt`), twin()); if (chance(.2)) S.dirs.add(d + 'Vazia');
  }
  for (const [p, v] of S.files) if (/\.srt$/.test(p)) S.files.set(p, { seed: 0, size: 9 });
  if (chance(.4)) S.files.set('Duplicatas/Filmes/a.mkv', video()); if (chance(.3)) S.dirs.add('Filmes/Pasta vazia');
  const old = await whole(S, null); if (!old.items.length) continue;
  // o que muda fica dentro de um título, ou de uma categoria
  const cat_ = chance(.25), i = pick(old.items), x = cat_ ? i.c : i, mine = p => cat_ ? p.startsWith(TOPS.find(t => i.id.startsWith(t + '/')) + '/') : i.loose ? p === i.id || p === i.id.replace(/mkv$/, 'srt') : p.startsWith(i.id + '/'), at = i.loose ? i.id.slice(0, i.id.lastIndexOf('/') + 1) : i.id + '/';
  let gone = false;
  for (let k = 1 + int(4); k--;) {
    const L = [...S.files.keys()].filter(mine), p = L.length && pick(L), v = p && S.files.get(p), kind = int(7);
    if (kind === 0 && p) S.files.delete(p);
    else if (kind === 1 && p && !i.loose) { S.files.delete(p); S.files.set(at + pick(['', 'Temporada 01/', 'Nova/']) + p.split('/').pop(), v); }
    else if (kind === 2 && p && !i.loose) { S.files.delete(p); S.files.set(p.slice(0, p.lastIndexOf('/') + 1) + (/srt$/.test(p) ? 'outra.srt' : ep()), v); }
    else if (kind === 3 && !i.loose) S.files.set(at + pick(['', 'Temporada 01/']) + ep(), twin());
    else if (kind === 4 && v?.codec) S.files.set(p, { ...v, t: '', at: v.at + 1e9 });
    else if (kind === 5 && v?.codec) S.files.set(p, video());
    else if (kind === 6 && !i.loose) S.dirs.add(at + 'Outra vazia');
  }
  if (!cat_ && chance(.25)) {
    gone = true; const to = at.slice(0, i.loose ? undefined : at.slice(0, -1).lastIndexOf('/') + 1) + 'Nome novo (2001)/';
    for (const p of [...S.files.keys()].filter(mine)) { const v = S.files.get(p); S.files.delete(p); S.files.set(to + (i.loose ? p.split('/').pop() : p.slice(at.length)), v); } if (!i.loose) for (const d of [...S.dirs]) if (d.startsWith(at)) S.dirs.delete(d);
  }
  const now = JSON.parse(JSON.stringify(old)), F = folder(dir(S, '')); S.opened = 0; const part = await piece(F, now, x); let got = null;
  if (part) { const b = await buildCatalog({ handle: dir(S, ''), part }, now, quiet, never); await readFormats(b, quiet, never); got = b.cat; }
  stat.abertos += S.opened; S.opened = 0; const all = await whole(S, JSON.parse(JSON.stringify(old))); stat.tudo += S.opened;
  if (!got) { if ([...S.files.keys()].some(p => p.startsWith(i.id.split('/')[0] + '/'))) { console.log('NÃO ACHOU DE ONDE PARTIR', run, x); process.exit(1); } continue; }
  if (see(got) !== see(all)) { console.log('DIFERENTE', { run, seed: process.argv[2], x: cat_ ? x : i.id, loose: i.loose, gone }); const A = JSON.parse(see(got)), B = JSON.parse(see(all)); for (const k in A) if (JSON.stringify(A[k]) !== JSON.stringify(B[k])) console.log(k, '\nsó a pasta', JSON.stringify(A[k]), '\ntudo      ', JSON.stringify(B[k])); process.exit(1); }
  // em um título só, a mensagem de cada vídeo é lida de novo e tem que ser a que está no disco
  const said = c => c.items.flatMap(o => o.files.map(e => [from(o, e), e[5]])), wrong = said(got).filter(([p, t]) => (cat_ ? t && !S.files.get(p).t : (mine(p) || gone && p.includes('Nome novo')) && t !== S.files.get(p).t));
  if (wrong.length) { console.log('MENSAGEM ERRADA', run, cat_ ? x : i.id, wrong); process.exit(1); }
  // tirar a mensagem regrava o arquivo, mas a data de quando ele chegou continua
  for (const o of got.items) for (const e of o.files) { const v = S.files.get(from(o, e)), b = old.items.find(q => q.id === o.id)?.files.find(q => q[0] === e[0]); if (!e[6] || e[6] > v.at / 1000 || b && b[1] === e[1] && e[6] > b[6]) { console.log('DATA ERRADA', run, from(o, e), e[6], b?.[6], v.at); process.exit(1); } }
  if (got.at !== old.at) { console.log('a data da leitura inteira não pode mudar'); process.exit(1); }
  if (gone && !got.items.some(o => o.id === i.id)) { const h = heir(i, old, got); if (got.items.some(o => o.r === 'Nome novo (2001)')) { if (h?.r !== 'Nome novo (2001)') { const n = got.items.find(o => o.r === 'Nome novo (2001)'), mbs = i.files.map(e => e[1]); if (n.files.filter(e => mbs.includes(e[1])).length >= n.files.length / 2) { console.log('NÃO ACHOU O NOME NOVO', run, i.id, h?.id); process.exit(1); } } else stat.herdeiro++; } }
  stat[cat_ ? 'categoria' : 'titulo']++; if (gone) stat.sumiu++; if (i.loose && !cat_) stat.solto++; stat.iguais += got.same.length;
}
console.log('tudo certo', N, 'rodadas', stat);
