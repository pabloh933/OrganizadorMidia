// Limpeza: cópias repetidas e arquivos que não combinam com a pasta.
import { nm, episodeOf, epTitle, seasonOfFolder } from './names.js';
import { branch, from } from './tree.js';

const base = p => p.split('/').pop();
export const isSub = p => /\.(srt|ass|ssa|sub|idx|vtt)$/i.test(p);
const KIND = [
  [/\.(exe|bat|scr|msi|cmd|apk|dmg|pkg|js|vbs)$/i, 'exe', 'Programa'],
  [/\.xml$|\/\.chapters\//i, 'aux', 'Dados do vídeo (capítulos)'],
  [/\.crswap$/i, 'sob', 'Sobra de uma cópia que parou no meio'],
  [/\.(part|!qb|fdmdownload|crdownload|aria2|torrent)$/i, 'sob', 'Download incompleto'],
  [/\.(url|website|webloc|lnk|desktop)$/i, 'sob', 'Atalho para site'],
  [/\/\.unwanted\//i, 'sob', 'Sobra do programa de download'],
  [/\.(txt|nfo|html?|md)$/i, 'sob', 'Texto'],
  [/\.(jpe?g|png|gif|webp|svg|bmp)$/i, 'img', 'Imagem'],
];
export const kindOf = p => { for (const [r, k, t] of KIND) if (r.test(p)) return [k, t]; return ['out', 'Outro tipo de arquivo']; };


const words = t => new Set(nm(t).split(' ').filter(w => w.length > 2));
const alike = (a, b) => { if (nm(a) === nm(b)) return true; const x = words(a), y = words(b); if (!x.size || !y.size) return false; let n = 0; for (const w of x) if (y.has(w)) n++; return n / Math.min(x.size, y.size) >= .6; };
const digits = t => (nm(t).match(/\d+/g) || []).join();
const cutOf = p => (nm(p.replace(/[()[\]]/g, ' ')).match(/\b(com|sem) cortes?\b/) || [''])[0];

// Mesmo número não prova que é o mesmo episódio. 'yes': título e duração batem. 'unsure': falta algo para confirmar. 'no': títulos diferentes.
export function trust(L) {
  const T = L.map(x => { const t = epTitle(episodeOf(x.e[0]).t); return /^(epis[oó]dio|episode|cap[ií]tulo)?\s*\d*$/i.test(t) ? '' : t; }), stem = L.map(x => nm(base(x.p).replace(/\.\w+$/, '')));
  let r = 'yes';
  for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) {
    if (T[a] && T[b]) { if (!alike(T[a], T[b])) return 'no'; if (digits(T[a]) !== digits(T[b]) || cutOf(L[a].p) !== cutOf(L[b].p)) r = 'unsure'; }
    else if (T[a] || T[b] || stem[a] !== stem[b]) r = 'unsure';
  }
  const D = L.map(x => x.e[4]), top = Math.max(...D);
  if (L.some(x => !x.e[2] || !x.e[4]) || top - Math.min(...D) > Math.max(1, top * .1)) r = 'unsure';
  return r;
}

export function inspect(cat, items) {
  const at = new Map(), out = { same: [], twin: [], diff: [], odd: [], junk: [], twice: [], lost: [], clash: [] };
  for (const i of items) for (const e of i.files) at.set(from(i, e), { p: from(i, e), e, i });

  // 1. mesmo conteúdo
  const seen = new Set();
  for (const g of cat.same || []) {
    const L = g.map(p => at.get(p)).filter(Boolean);
    if (L.length < 2) continue;
    const num = new Set(L.map(x => { const p = x.i.c !== 'F' && episodeOf(x.e[0]); return p ? p.s + '/' + p.e[0] : ''; }));
    L.odd = num.size > 1; out.same.push(L); seen.add(L.map(x => x.p).sort().join('|'));
  }

  // pastas inteiras com o mesmo conteúdo e números diferentes: uma delas está errada
  const C = new Map();
  for (const L of out.same) if (L.odd) { const d = [...new Set(L.map(x => x.p.slice(0, x.p.lastIndexOf('/'))))].sort(); if (d.length > 1) { const k = d.join('|'), v = C.get(k) || C.set(k, { d, n: 0, i: L[0].i }).get(k); v.n++; } }
  out.clash = [...C.values()].filter(c => c.n > 4);

  // 2. mesmo episódio em arquivos diferentes
  const keys = new Map();
  for (const x of at.values()) {
    if (x.i.c === 'F') continue;
    const ep = episodeOf(x.e[0]); if (!ep) continue;
    const sub = branch(x.i, x.e[0]), own = sub && !nm(sub).startsWith(nm(x.i.n)) ? sub : '';
    const k = [x.i.id, own, ep.s, ep.e[0] + ep.l].join('|');
    (keys.get(k) || keys.set(k, []).get(k)).push(x);
  }
  for (const L of keys.values()) if (L.length > 1 && !seen.has(L.map(x => x.p).sort().join('|'))) { L.sure = trust(L); (L.sure === 'no' ? out.diff : out.twin).push(L); }

  // 3. a mesma série ou o mesmo filme em mais de uma pasta
  const names = new Map();
  for (const i of items) {
    const k = i.c === 'F' ? 'F' + nm(i.n) + (i.n.match(/\((\d{4})\)/)?.[1] || '') : 'S' + (i.tv?.id || nm(i.z || i.n));
    (names.get(k) || names.set(k, []).get(k)).push(i);
  }
  out.twice = [...names.values()].filter(L => L.length > 1);

  // 4. vídeos que destoam da pasta
  const W = new Map(), mid = (L, k) => [...L].sort((a, b) => a[k] - b[k])[L.length >> 1]?.[k] || 0;
  for (const i of items) {
    const n = i.files.length, tim = mid(i.files.filter(e => e[4]), 4), med = [...i.files].sort((a, b) => a[1] - b[1])[n >> 1][1], blank = i.files.filter(e => !episodeOf(e[0]));
    for (const e of i.files) {
      const x = at.get(from(i, e)), why = [];
      if (/ \(convertendo\)\.mkv$| \((?:sem intro|trocando)\)\.tmp\.mkv$/i.test(e[0])) why.push(at.has(x.p.replace(/ \([a-z ]+\)(\.tmp)?\.mkv$/i, '.mkv')) ? 'Sobra de uma troca que parou no meio. O vídeo de verdade está ao lado' : 'Vídeo novo de uma troca que parou no meio. Antes de excluir, confira se o original está em "Para revisar"');
      else if (!e[1]) why.push('Está vazio ou quase: sobra de uma cópia ou de um download que parou no meio');
      else if (/1xbet|bet365|\bsample\b|\bamostra\b|\.com[_-]promo/i.test(base(e[0]))) why.push('O nome parece de propaganda ou amostra');
      else if (i.c === 'F' && n > 1 && e[1] < Math.max(...i.files.map(f => f[1])) * .1) why.push('Muito menor que o filme desta pasta');
      else if (i.c !== 'F' && n > 5 && med > 60 && e[1] < med * .12) why.push('Muito menor que os outros episódios: pode estar incompleto');
      else if (i.c !== 'F' && n > 5 && tim > 9 && e[4] && e[4] < tim * .3) why.push(`Dura só ${e[4]} min, e os outros uns ${tim}: pode estar cortado`);
      const ep = i.c !== 'F' && episodeOf(e[0]), f = seasonOfFolder(e[0]);
      if (ep && ep.own && f && ep.s < 100 && f !== ep.s) { const k = i.id + '|' + ep.s + '|' + f, v = W.get(k) || W.set(k, { i, s: ep.s, f, n: 0 }).get(k); v.n++; }
      if (i.c !== 'F' && n > 9 && blank.length <= n * .1 && !ep) why.push('Não tem número de episódio, e os outros têm');
      if (why.length) out.odd.push({ ...x, why: why.join('. ') });
    }
  }

  out.lost = [...W.values()];

  // 5. o que não é vídeo nem legenda
  for (const p of cat.extra || []) if (!isSub(p)) { const [k, t] = kindOf('/' + p); out.junk.push({ p, k, t }); }
  return out;
}

// Qual cópia sugerir: pasta certa primeiro, depois o critério escolhido. H.265 nunca ganha de uma resolução maior.
export function best(L, rule) {
  const score = x => {
    const ep = episodeOf(x.e[0]), f = seasonOfFolder(x.e[0]), right = !ep || !f || f === ep.s ? 1e9 : 0, conv = /convert/i.test(x.p) ? 0 : 1;
    const [, mb, c, res] = x.e, hevc = c === 5 || c === 6 ? 1 : 0;
    return right + (rule === 'small' ? 1e7 - mb : rule === 'big' ? mb : res * 1e5 + (rule === 'h265' ? hevc * 5e4 : Math.min(mb, 4e4))) + conv * .5;
  };
  return L.reduce((a, b) => score(b) > score(a) ? b : a);
}
