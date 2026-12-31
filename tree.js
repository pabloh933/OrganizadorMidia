// Calcula para onde cada arquivo vai e monta a árvore de pastas.
import { VIDEO, cleanName, episodeOf, epTitle, safe, seasonOfFolder } from './names.js';
import { CODEC } from './media.js';
import { facts, fill } from './pattern.js';

export const REVIEW = 'Para revisar', DUPS = 'Duplicatas';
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

// Nome da pasta do título, pelo modelo da categoria de destino.
export function folderName(i, p, opt) {
  if (!opt.dir && !i.loose && p.n === i.n) return i.r;
  return safe(fill(opt.tpl['FSD'.includes(p.d) ? p.d : i.c], facts(i.files, p.n, i.r, opt))) || safe(p.n) || i.r;
}
// r é o ajuste manual do arquivo: {s: temporada, e: episódio, t: título, n: nome, d: pasta dentro do título}
function place(i, e, r = {}) {
  let ep = episodeOf(e[0]); const hand = r.s != null || r.e != null || !!r.t;
  if (hand && (r.e != null || ep)) ep = { s: r.s ?? ep?.s ?? (seasonOfFolder(e[0]) || 1), e: r.e != null ? [r.e] : ep.e, l: r.e != null ? '' : ep.l, t: ep ? ep.t : ' - ' + cleanName(base(e[0])) };
  return { ep, hand, s: ep ? ep.s : r.s ?? seasonOfFolder(e[0]), sub: branch(i, e[0]) };
}
// Nome da pasta de cada temporada. Só junta os arquivos dela quando o modelo pede qualidade, formato, ano ou origem.
function seasons(i, opt, R) {
  const plain = s => `${opt.season} ${two(s)}`;
  if (i.c === 'F' || !/\{(?!temporada)/.test(opt.tpl.T)) return (sub, s) => fill(opt.tpl.T, { temporada: plain(s) });
  const G = new Map(), memo = new Map();
  for (const e of i.files) { const w = place(i, e, R[from(i, e)]), k = w.sub + '|' + w.s; (G.get(k) || G.set(k, []).get(k)).push(e); }
  return (sub, s) => {
    const k = sub + '|' + s; if (memo.has(k)) return memo.get(k);
    const L = G.get(k) || [], raw = L.map(e => e[0].split('/').slice(0, -1).find(d => seasonOfFolder(d + '/x') === s)).find(Boolean) || '';
    const v = safe(fill(opt.tpl.T, { ...facts(L, '', raw, opt), ano: (raw.match(/\b(?:19|20)\d\d\b/) || [''])[0], temporada: plain(s) })); memo.set(k, v); return v;
  };
}
function wanted(i, p, e, dest, opt, big, name, season, r = {}) {
  const src = from(i, e), file = base(src), ext = (file.match(VIDEO) || [''])[0].toLowerCase(), old = i.loose ? '' : i.id;
  if (p.s === 'skip') return [src, old];
  const aside = [REVIEW + '/' + src, old && REVIEW + '/' + old];
  if (p.s === 'rev') return aside;
  const home = dest + '/' + name, own = r.n ? safe(r.n) + ext : '';
  const to = x => { const k = x.lastIndexOf('/'), d = r.d ?? (opt.sea || i.loose || r.s != null ? x.slice(0, Math.max(0, k)) : e[0].slice(0, Math.max(0, e[0].lastIndexOf('/')))); return [home + '/' + (d ? d + '/' : '') + (own || x.slice(k + 1)), home]; };
  const film = n => opt.ren ? (safe(fill(opt.tpl.M, facts([e], n, file, opt))) || safe(n)) + ext : file;
  if (i.c === 'F') {
    if (i.files.length === 1) return to(film(p.n));
    if (!/^cole[cç][aã]o/i.test(p.n)) {
      if (e === big) return to(film(p.n));
      if (e[1] < big[1] * .1 && !own && r.d == null) return aside;
    }
    return to(film(cleanName(file)));
  }
  const { ep, hand, s, sub } = place(i, e, r), in_ = sub ? sub + '/' : '';
  if (!ep) return to(s ? `${in_}${season(sub, s)}/${file}` : i.loose ? file : sub ? sub + e[0].slice(e[0].indexOf('/')) : e[0]);
  const t = epTitle(ep.t), num = `S${two(ep.s)}E${two(ep.e[0])}${ep.l}` + (ep.e.length > 1 ? `-E${two(ep.e.at(-1))}` : '');
  return to(`${in_}${season(sub, s)}/${opt.ren || hand ? safe(fill(opt.tpl.E, { ...facts([e], sub || p.n, file, opt), episodio: num, titulo: r.t || t })) + ext : file}`);
}

// Lista [origem, destino, arquivo, título, repetido, pasta do título]. Dois arquivos nunca recebem o mesmo destino.
// ov guarda decisões por arquivo: 'rev' (para revisar), 'dup' (duplicata) ou 'keep' (fica). extra são os arquivos que não são vídeo.
export function moves(items, cur, label, opt, all, ov = {}, extra = [], R = {}) {
  const used = new Map(), out = [], state = new Map(), near = new Map();
  for (const i of items) {
    let p = cur(i);
    if (!p.s && !all) p = { ...p, s: 'skip' };
    const big = i.files.reduce((a, b) => b[1] > a[1] ? b : a, i.files[0]), dest = label(p.d), name = folderName(i, p, opt), season = seasons(i, opt, R);
    state.set(i.id, [i, p, dest, name]);
    for (const e of i.files) {
      const src = from(i, e), gone = p.s !== 'rev' && AWAY[ov[src]];
      let [to, home] = gone ? [gone + '/' + src, i.loose ? '' : gone + '/' + i.id] : wanted(i, p, e, dest, opt, big, name, season, R[src]), twin = false;
      const first = used.get(to.toLowerCase());
      if (first !== undefined) {
        twin = true;
        const k = to.lastIndexOf('.'), a = to.slice(0, k), x = to.slice(k);
        to = e[2] && e[2] !== first ? `${a} - ${CODEC[e[2]]}${x}` : `${a} (2)${x}`;
        for (let n = 3; used.has(to.toLowerCase()); n++) to = `${a} (${n})${x}`;
      }
      used.set(to.toLowerCase(), e[2]);
      out.push([src, to, e, i, twin, home]);
      const d = src.slice(0, src.lastIndexOf('/') + 1); (near.get(d) || near.set(d, []).get(d)).push([src.replace(VIDEO, ''), to.replace(VIDEO, ''), i]);
    }
  }
  for (const src of extra) {
    const hit = owner(state, src), sub = SUB.test(src), dir = src.slice(0, src.lastIndexOf('/') + 1);
    let to = src, home = '', i = hit?.[0] || null;
    if (ov[src] === 'rev') to = REVIEW + '/' + src;
    else if (sub) {
      // a legenda acompanha o vídeo de mesmo nome, ou o único vídeo da pasta
      const L = near.get(dir) || [], v = L.filter(x => src.startsWith(x[0])).sort((x, y) => y[0].length - x[0].length)[0] || (L.length === 1 && i ? L[0] : null);
      if (v && v[0] === v[1] && state.get(v[2].id)[1].s === 'skip') i = v[2]; // o vídeo fica, a legenda também
      else if (v) { i = v[2]; to = v[1] + src.match(/(?:[._ -](?:pt-br|por|pob|pt|br|eng|en|spa|es|forced|for[cç]ada|sdh))*\.\w+$/i)[0]; }
      else if (hit && hit[1].s !== 'skip') to = REVIEW + '/' + src;
    } else if (hit && hit[1].s !== 'skip' && ov[src] !== 'keep') to = REVIEW + '/' + src;
    else if (hit && hit[1].s === 'ok') to = `${hit[2]}/${hit[3]}/${src.slice(i.id.length + 1)}`;
    for (let n = 2, t = to; used.has(to.toLowerCase()); n++) { const k = t.lastIndexOf('.'); to = k > t.lastIndexOf('/') ? `${t.slice(0, k)} (${n})${t.slice(k)}` : `${t} (${n})`; }
    used.set(to.toLowerCase(), 0);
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
