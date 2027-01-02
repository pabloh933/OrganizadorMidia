// Calcula para onde cada arquivo vai e monta a árvore de pastas.
import { VIDEO, cleanName, episodeOf, epTitle, legal, safe, seasonDir, seasonOfFolder } from './names.js';
import { CODEC } from './media.js';
import { facts, fill, has, split } from './pattern.js';

export const REVIEW = 'Para revisar', DUPS = 'Duplicatas';
// O que precisa de revisão fica ao lado de onde estava: uma pasta "Para revisar" dentro da própria pasta do arquivo. Duplicatas vão para uma pasta só, na principal.
// Até a versão 45, "Para revisar" também ficava na principal, e esses arquivos continuam sendo reconhecidos.
const up = p => p.slice(0, Math.max(0, p.lastIndexOf('/')));
export const aside = p => /^duplicatas\//i.test(p) ? DUPS : /(?:^|\/)para revisar\//i.test(p) ? REVIEW : '';
export const beside = (dir, name) => (dir ? dir + '/' : '') + REVIEW + '/' + name;
// De onde um arquivo separado veio.
export const origin = p => /^duplicatas\//i.test(p) ? p.slice(p.indexOf('/') + 1) : p.replace(/(^|\/)para revisar\//i, '$1');
// Quando a pasta muda de nome, o que está guardado dentro dela vai junto. jobs é o que vai mudar: {from, to}.
export function trail(jobs, held) {
  const D = new Map(), own = new Set(jobs.map(j => j.from)), out = [], full = new Set(jobs.map(j => j.to.toLowerCase()).concat(held.map(h => h[0].toLowerCase())));
  for (const j of jobs) { if (aside(j.from) || aside(j.to)) continue; let a = up(j.from), b = up(j.to); while (a && b) { if (!D.has(a)) D.set(a, b); const x = a.split('/').pop(), y = b.split('/').pop(); if (x !== y) break; a = up(a); b = up(b); } }
  for (const h of held) {
    if (aside(h[0]) !== REVIEW || /^para revisar\//i.test(h[0]) || own.has(h[0])) continue; const home = up(origin(h[0])); let d, k = home;
    for (; k; k = up(k)) if (D.has(k)) { d = D.get(k) + home.slice(k.length); break; } if (d === undefined || d === home) continue;
    const name = h[0].split('/').pop(); let to = beside(d, name); for (let n = 2; full.has(to.toLowerCase()); n++) to = beside(d, name.replace(/(\.\w+)?$/, ` (${n})$1`)); full.add(to.toLowerCase()); out.push({ from: h[0], to, mb: h[1], held: true });
  }
  return out;
}
// pasta, dentro do título, em que ficam os vídeos convertidos enquanto o original existir. Entre parênteses vai a máquina que converteu: "Convertidos H265 (Windows)".
// Até a versão 61 não havia o nome da máquina, e essas pastas continuam valendo.
export const CONV = 'Convertidos H265';
export const convIn = (who, k = 1) => `${CONV} (${who}${k > 1 ? ` ${k}` : ''})`;
// { dir: pasta, who: máquina } de um caminho dentro do título, ou null
export const convOf = rel => { const m = /^(convertidos h265(?: \(([^/]*)\))?)\//i.exec(rel); return m && { dir: m[1], who: m[2] || '' }; };
// Pares [original, convertido] de um título: o convertido repete, dentro dessa pasta, o caminho do original.
export function pairs(i) {
  if (i.loose) return []; const C = i.files.filter(e => convOf(e[0])); if (!C.length) return [];
  const at = new Map(i.files.filter(e => !convOf(e[0]) && e[2] !== 5).map(e => [legal(e[0]).toLowerCase(), e]));
  return C.map(e => [at.get(legal(e[0].slice(convOf(e[0]).dir.length + 1)).toLowerCase()), e]).filter(x => x[0]);
}
const AWAY = { rev: REVIEW, dup: DUPS };
const SUB = /\.(srt|ass|ssa|sub|idx|vtt)$/i;
const two = n => String(n).padStart(2, '0');
const base = p => p.split('/').pop();
// Procura o título dono de um caminho, da pasta mais funda para a mais rasa.
export function owner(map, p) { for (let k = p.length; k > 0; k = p.lastIndexOf('/', k - 1)) { const v = map.get(p.slice(0, k)); if (v) return v; } return null; }
export const from = (i, e) => i.loose ? i.id : i.id + '/' + e[0];

// Subpasta que é outra série dentro da mesma franquia, e não uma temporada nem uma sobra de conversão.
export function branch(i, rel) {
  const a = rel.split('/');
  if (i.c === 'F' || a.length < 2 || /convert|^[._]/i.test(a[0]) || seasonOfFolder(a[0] + '/x') || episodeOf(a[0])) return '';
  return safe(cleanName(a[0]));
}

const many = n => /^cole[cç][aã]o/i.test(n), top = L => L.reduce((a, b) => b[1] > a[1] ? b : a, L[0]);
// Arquivos que ficam na pasta do título. Os que vão sair (cópias, amostras) não contam para a qualidade no nome dela.
function staying(i, p, ov) {
  const L = i.files.filter(e => !AWAY[ov[from(i, e)]]); if (!L.length) return i.files;
  const big = top(i.files); return i.c === 'F' && !many(p.n) ? L.filter(e => e === big || e[1] >= big[1] * .1) : L;
}
// Títulos diferentes com o mesmo nome, como dois filmes de anos diferentes. Neles o ano entra mesmo que o modelo não peça,
// para um não cair na pasta do outro.
export function alike(items, cur) {
  const M = new Map(); for (const i of items) { const [n, y] = split(cur(i).n), k = n.toLowerCase(); (M.get(k) || M.set(k, new Set()).get(k)).add(y); }
  return new Set([...M].filter(x => x[1].size > 1).map(x => x[0]));
}
export const dated = (t, name, opt) => !has(t, 'ano') && opt.two?.has(split(name)[0].toLowerCase()) ? t.replace('{nome}', '{nome} ({ano})') : t;
// Nome da pasta do título, pelo modelo da categoria de destino.
export function folderName(i, p, opt, ov = {}) {
  if (!opt.dir && !i.loose && p.n === i.n) return i.r;
  return safe(fill(dated(opt.tpl['FSD'.includes(p.d) ? p.d : i.c], p.n, opt), facts(staying(i, p, ov), p.n, i.r, opt))) || safe(p.n) || i.r;
}
// r é o ajuste manual do arquivo: {s: temporada, e: episódio, t: título, n: nome, d: pasta dentro do título}
function place(i, e, r = {}) {
  let ep = episodeOf(e[0]); const hand = r.s != null || r.e != null || !!r.t;
  if (hand && (r.e != null || ep)) ep = { s: r.s ?? ep?.s ?? (seasonOfFolder(e[0]) || 1), e: r.e != null ? [r.e] : ep.e, l: r.e != null ? '' : ep.l, t: ep ? ep.t : ' - ' + cleanName(base(e[0])) };
  return { ep, hand, s: ep ? ep.s : r.s ?? seasonOfFolder(e[0]), sub: branch(i, e[0]) };
}
// Nome da pasta de cada temporada. Só junta os arquivos dela quando o modelo pede qualidade, formato, ano ou origem.
function seasons(i, p, opt, R, ov) {
  const plain = s => seasonDir(opt.season, s);
  if (i.c === 'F' || !/\{(?!temporada)/.test(opt.tpl.T)) return (sub, s) => fill(opt.tpl.T, { temporada: plain(s) });
  const G = new Map(), memo = new Map();
  for (const e of staying(i, p, ov)) { const w = place(i, e, R[from(i, e)]), k = w.sub + '|' + w.s; (G.get(k) || G.set(k, []).get(k)).push(e); }
  return (sub, s) => {
    const k = sub + '|' + s; if (memo.has(k)) return memo.get(k);
    const L = G.get(k) || [], raw = L.map(e => e[0].split('/').slice(0, -1).find(d => seasonOfFolder(d + '/x') === s)).find(Boolean) || '';
    const v = safe(fill(opt.tpl.T, { ...facts(L, '', raw, opt), ano: (raw.match(/\b(?:19|20)\d\d\b/) || [''])[0], temporada: plain(s) })); memo.set(k, v); return v;
  };
}
function wanted(i, p, e, dest, opt, big, name, season, r = {}) {
  const src = from(i, e), file = base(src), ext = (file.match(VIDEO) || [''])[0].toLowerCase(), old = i.loose ? '' : i.id;
  if (p.s === 'skip') return [src, old];
  const away = [beside(up(legal(src)), legal(file)), old];
  if (p.s === 'rev') return away;
  const home = dest + '/' + name, own = r.n ? safe(r.n) + ext : '';
  const to = x => { const k = x.lastIndexOf('/'), d = r.d ?? (opt.sea || i.loose || r.s != null ? x.slice(0, Math.max(0, k)) : e[0].slice(0, Math.max(0, e[0].lastIndexOf('/')))); return [home + '/' + (d ? d + '/' : '') + (own || x.slice(k + 1)), home]; };
  const film = n => opt.ren ? (safe(fill(dated(opt.tpl.M, n, opt), facts([e], n, file, opt))) || safe(n)) + ext : file;
  if (i.c === 'F') {
    if (i.files.length === 1) return to(film(p.n));
    if (!many(p.n)) {
      if (e === big) return to(film(p.n));
      if (e[1] < big[1] * .1 && !own && r.d == null) return away;
    }
    return to(film(cleanName(file)));
  }
  const { ep, hand, s, sub } = place(i, e, r), in_ = sub ? sub + '/' : '';
  if (!ep) return to(s ? `${in_}${season(sub, s)}/${file}` : i.loose ? file : sub ? sub + e[0].slice(e[0].indexOf('/')) : e[0]);
  const t = epTitle(ep.t), num = `S${two(ep.s)}E${two(ep.e[0])}${ep.l}` + (ep.e.length > 1 ? `-E${two(ep.e.at(-1))}` : '');
  return to(`${in_}${season(sub, s)}/${opt.ren || hand ? safe(fill(dated(opt.tpl.E, sub || p.n, opt), { ...facts([e], sub || p.n, file, opt), episodio: num, titulo: r.t || t })) + ext : file}`);
}

// Lista [origem, destino, arquivo, título, repetido, pasta do título]. Dois arquivos nunca recebem o mesmo destino.
// ov guarda decisões por arquivo: 'rev' (para revisar), 'dup' (duplicata) ou 'keep' (fica). extra são os arquivos que não são vídeo.
// taken diz se um caminho (em minúsculas) já tem dono fora desta lista: devolve o formato do arquivo que está lá.
export function moves(items, cur, label, opt, all, ov = {}, extra = [], R = {}, taken = () => undefined) {
  if (!opt.two) opt = { ...opt, two: alike(items, cur) };
  const used = new Map(), out = [], state = new Map(), near = new Map(), want = [], low = p => p.toLowerCase(), held = k => used.has(k) ? used.get(k) : taken(k);
  for (const i of items) {
    let p = cur(i);
    if (!p.s && !all) p = { ...p, s: 'skip' };
    const big = top(i.files), dest = label(p.d), name = folderName(i, p, opt, ov), season = seasons(i, p, opt, R, ov);
    state.set(i.id, [i, p, dest, name]); const mate = new Map(pairs(i).map(([a, b]) => [b, a])), row = new Map();
    // o original vem antes, porque o convertido acompanha o lugar dele
    for (const e of mate.size ? [...i.files].sort((a, b) => mate.has(a) - mate.has(b)) : i.files) {
      const twin = row.get(mate.get(e)), src = from(i, e), gone = p.s !== 'rev' && AWAY[ov[src]];
      const [to, home] = gone === REVIEW ? [beside(up(legal(src)), legal(base(src))), i.loose ? '' : i.id] : gone ? [gone + '/' + legal(src), i.loose ? '' : gone + '/' + legal(i.id)] : twin && p.s !== 'skip' && p.s !== 'rev' && !R[src] ? [`${twin[1]}/${convOf(e[0]).dir}/${twin[0].slice(twin[1].length + 1)}`, twin[1]] : wanted(i, p, e, dest, opt, big, name, season, R[src]);
      if (!gone) row.set(e, [to, home]);
      want.push([src, to, e, i, false, home]);
      // quem já está no lugar certo fica com o nome, e a outra versão é que ganha a diferença
      if (to === src) used.set(low(to), e[2]);
    }
  }
  // o que vai para revisar acompanha a pasta: se ela muda de nome, ele fica dentro da nova
  const D = new Map(); for (const [src, to, , i, , home] of want) if (!aside(to)) { const k = i.ix + '|' + i.id + '|' + up(src); if (!D.has(k)) D.set(k, [up(to), home]); }
  const nextTo = (i, src) => { const s = state.get(i.id), d = D.get(i.ix + '|' + i.id + '|' + up(src)); if (d) return d; if (!s || s[1].s === 'skip' || s[1].s === 'rev') return [up(legal(src)), i.loose ? '' : i.id]; const h = s[2] + '/' + s[3], r = i.loose ? '' : up(src).slice(i.id.length + 1); return i.loose ? [s[2], ''] : [h + (r ? '/' + legal(r) : ''), h]; };
  for (const m of want) if (aside(m[1]) === REVIEW) { const [d, h] = nextTo(m[3], m[0]); m[1] = beside(d, legal(base(m[0]))); m[5] = h; }
  for (const m of want) {
    const [src, , e, i] = m; let to = m[1];
    if (to !== src) {
      const first = held(low(to));
      if (first !== undefined) {
        m[4] = true;
        const k = to.lastIndexOf('.'), a = to.slice(0, k), x = to.slice(k);
        to = e[2] && e[2] !== first ? `${a} - ${CODEC[e[2]]}${x}` : `${a} (2)${x}`;
        for (let n = 3; to !== src && held(low(to)) !== undefined; n++) to = `${a} (${n})${x}`;
      }
      used.set(low(to), e[2]); m[1] = to;
    }
    out.push(m);
    const d = src.slice(0, src.lastIndexOf('/') + 1); (near.get(d) || near.set(d, []).get(d)).push([src.replace(VIDEO, ''), to.replace(VIDEO, ''), i]);
  }
  for (const src of extra) {
    const hit = owner(state, src), sub = SUB.test(src), dir = src.slice(0, src.lastIndexOf('/') + 1);
    let to = src, home = '', i = hit?.[0] || null;
    const rev = () => beside(hit ? nextTo(hit[0], src)[0] : up(legal(src)), legal(base(src)));
    if (ov[src] === 'rev') to = rev();
    else if (sub) {
      // a legenda acompanha o vídeo de mesmo nome, ou o único vídeo da pasta
      const L = near.get(dir) || [], v = L.filter(x => src.startsWith(x[0]) && !/^[\p{L}\d]/u.test(src.slice(x[0].length))).sort((x, y) => y[0].length - x[0].length)[0] || (L.length === 1 && i ? L[0] : null);
      if (v && v[0] === v[1] && state.get(v[2].id)[1].s === 'skip') i = v[2]; // o vídeo fica, a legenda também
      else if (v) { i = v[2]; to = v[1] + src.match(/(?:[._ -](?:pt[-_]?br|por|pob|pt|br|eng|en|spa|es|portugu[eê]s|portuguese|brazilian|english|ingl[eê]s|spanish|espanhol|forced|for[cç]ada|sdh|cc))*\.\w+$/i)[0]; }
      else if (hit && hit[1].s !== 'skip') to = rev();
    } else if (hit && hit[1].s !== 'skip' && ov[src] !== 'keep') to = rev();
    else if (hit && hit[1].s === 'ok') to = `${hit[2]}/${hit[3]}/${src.slice(i.id.length + 1)}`;
    if (to !== src) for (let n = 2, t = to; held(low(to)) !== undefined; n++) { const k = t.lastIndexOf('.'); to = k > t.lastIndexOf('/') ? `${t.slice(0, k)} (${n})${t.slice(k)}` : `${t} (${n})`; }
    used.set(low(to), 0);
    out.push([src, to, [base(src), 0, -1, 0, 0], i, false, home]);
  }
  return out;
}

const node = (n, path) => ({ n, path, ch: new Map(), files: [], g: 0, v: 0, it: null });

// side 0: como está. side 1: como vai ficar.
export function grow(list, side, extra = []) {
  const root = node('', ''), step = (x, s, at) => x.ch.get(s) || x.ch.set(s, node(s, at)).get(s);
  const dir = path => { let x = root, at = ''; for (const s of path.split('/')) { at += (at ? '/' : '') + s; x = step(x, s, at); } return x; };
  extra.forEach(dir);
  for (const m of list) {
    const e = m[2], a = m[side].split('/'), n = a.pop();
    let x = root, at = '';
    const one = e[2] < 0 ? 0 : 1; root.g += e[1]; root.v += one;
    for (const s of a) { at += (at ? '/' : '') + s; x = step(x, s, at); x.g += e[1]; x.v += one; }
    x.files.push({ n, m });
    const home = !one ? '' : side ? m[5] : m[3].loose ? '' : m[3].id;
    if (home) dir(home).it ??= m[3];
  }
  return root;
}
export const sorted = x => [...x.ch.values()].sort((a, b) => a.n.localeCompare(b.n, 'pt', { numeric: true }));
