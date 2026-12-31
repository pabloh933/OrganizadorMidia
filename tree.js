// Calcula para onde cada arquivo vai e monta a árvore de pastas.
import { VIDEO, cleanName, episodeOf, epTitle, safe, seasonOfFolder } from './names.js';
import { CODEC } from './media.js';

export const REVIEW = 'Para revisar', DUPS = 'Duplicatas';
const AWAY = { rev: REVIEW, dup: DUPS };
const SUB = /\.(srt|ass|ssa|sub|idx|vtt)$/i;
const two = n => String(n).padStart(2, '0');
const base = p => p.split('/').pop();
export const from = (i, e) => i.loose ? i.id : i.id + '/' + e[0];

// Subpasta que é outra série dentro da mesma franquia, e não uma temporada nem uma sobra de conversão.
export function branch(i, rel) {
  const a = rel.split('/');
  if (i.c === 'F' || a.length < 2 || /convert|^[._]/i.test(a[0]) || seasonOfFolder(a[0] + '/x') || episodeOf(a[0])) return '';
  return safe(cleanName(a[0]));
}

function wanted(i, p, e, dest, opt, big) {
  const src = from(i, e), file = base(src), ext = (file.match(VIDEO) || [''])[0].toLowerCase(), old = i.loose ? '' : i.id;
  if (p.s === 'skip') return [src, old];
  const aside = [REVIEW + '/' + src, old && REVIEW + '/' + old];
  if (p.s === 'rev') return aside;
  const name = safe(p.n) || i.r, home = dest + '/' + name, to = x => [home + '/' + x, home];
  if (i.c === 'F') {
    if (i.files.length === 1) return to(opt.ren ? name + ext : file);
    if (!/^cole[cç][aã]o/i.test(p.n)) {
      if (e === big) return to(opt.ren ? name + ext : file);
      if (e[1] < big[1] * .1) return aside;
    }
    return to(opt.ren ? safe(cleanName(file)) + ext : file);
  }
  const ep = episodeOf(e[0]), s = ep ? ep.s : seasonOfFolder(e[0]), sub = branch(i, e[0]), in_ = sub ? sub + '/' : '';
  if (!ep) return to(s ? `${in_}${opt.season} ${two(s)}/${file}` : i.loose ? file : sub ? sub + e[0].slice(e[0].indexOf('/')) : e[0]);
  const t = epTitle(ep.t), num = `S${two(ep.s)}E${two(ep.e[0])}${ep.l}` + (ep.e.length > 1 ? `-E${two(ep.e.at(-1))}` : '');
  return to(`${in_}${opt.season} ${two(s)}/${opt.ren ? `${sub || name} - ${num}${t ? ' - ' + t : ''}${ext}` : file}`);
}

// Lista [origem, destino, arquivo, título, repetido, pasta do título]. Dois arquivos nunca recebem o mesmo destino.
// ov guarda decisões por arquivo: 'rev' (para revisar), 'dup' (duplicata) ou 'keep' (fica). extra são os arquivos que não são vídeo.
export function moves(items, cur, label, opt, all, ov = {}, extra = []) {
  const used = new Map(), out = [], state = new Map(), near = new Map();
  for (const i of items) {
    let p = cur(i);
    if (!p.s && !all) p = { ...p, s: 'skip' };
    const big = i.files.reduce((a, b) => b[1] > a[1] ? b : a, i.files[0]), dest = label(p.d);
    state.set(i.id, [i, p, dest]);
    for (const e of i.files) {
      const src = from(i, e), gone = p.s !== 'rev' && AWAY[ov[src]];
      let [to, home] = gone ? [gone + '/' + src, i.loose ? '' : gone + '/' + i.id] : wanted(i, p, e, dest, opt, big), twin = false;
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
    const a = src.split('/'), hit = state.get(a.slice(0, 2).join('/')) || state.get(a[0]), sub = SUB.test(src), dir = src.slice(0, src.lastIndexOf('/') + 1);
    let to = src, home = '', i = hit?.[0] || null;
    if (ov[src] === 'rev') to = REVIEW + '/' + src;
    else if (sub) {
      // a legenda acompanha o vídeo de mesmo nome, ou o único vídeo da pasta
      const L = near.get(dir) || [], v = L.filter(x => src.startsWith(x[0])).sort((x, y) => y[0].length - x[0].length)[0] || (L.length === 1 && i ? L[0] : null);
      if (v) { i = v[2]; to = v[1] + src.match(/(?:[._ -](?:pt-br|por|pob|pt|br|eng|en|spa|es|forced|for[cç]ada|sdh))*\.\w+$/i)[0]; }
      else if (hit && hit[1].s !== 'skip') to = REVIEW + '/' + src;
    } else if (hit && hit[1].s !== 'skip' && ov[src] !== 'keep') to = REVIEW + '/' + src;
    else if (hit && hit[1].s === 'ok') to = `${hit[2]}/${safe(hit[1].n)}/${src.slice(i.id.length + 1)}`;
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
