// Tela de corte: acha onde um episódio termina e o outro começa, mostra e manda cortar.
import { episodeOf, epTitle, safe } from './names.js';
import { dated, from, branch } from './tree.js';
import { facts, fill } from './pattern.js';
import { pieces, tidy } from './dub.js';
import * as split from './split.js';

const $ = i => document.getElementById(i), base = p => p.split('/').pop(), dirOf = p => p.slice(0, Math.max(0, p.lastIndexOf('/'))), two = n => String(n).padStart(2, '0');
export const clock = t => { const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = (t % 60).toFixed(1).padStart(4, '0').replace('.', ','); return (h ? h + ':' + two(m) : m) + ':' + s; };
const MKV = /\.mkv$/i;
let c = null, item = null, rows = [], open_ = -1, turn = 0, url = '', way = 'abc';
export const setup = x => { c = x; };

/* ---------- quais arquivos têm mais de um episódio ---------- */
function parts(e, q, t, mid, glue) {
  if (q?.e.length > 1) return q.e.length;
  if (/partes?\s*1\s*(?:e|&|-|\/)\s*2/i.test(t)) return e[4] && mid && e[4] < mid * 1.4 ? 1 : 2;
  const n = q ? pieces(t, glue).length : 1; if (n > 1 && (!e[4] || e[4] >= 13)) return n;
  return mid && e[4] > mid * 1.7 && e[4] < mid * 2.6 ? 2 : 1;
}
// N traz o número e a quantidade de partes já combinados: [começo, partes]. Quem ficou com uma parte só não volta para a lista.
export function doubles(i, R = {}, N = {}) {
  if (i.c === 'F') return [];
  const S = new Map(), out = [];
  for (const e of i.files) { const q = episodeOf(e[0]), k = q ? q.s : 'x'; (S.get(k) || S.set(k, []).get(k)).push([e, q]); }
  for (const L of S.values()) {
    const D = L.map(x => x[0][4]).filter(Boolean).sort((a, b) => a - b), mid = L.length > 3 ? D[D.length >> 1] : 0;
    // nome grudado só conta se for costume da temporada
    const named_ = L.filter(x => x[1]).map(x => tidy(epTitle(x[1].t))), glued = named_.filter(t => pieces(t).length > pieces(t, false).length).length, glue = glued > 2 && glued > named_.length * .4;
    for (const [e, q] of L) { if (!MKV.test(e[0])) continue; const src = from(i, e); if (N[src]?.[1] === 1) continue; const t = R[src]?.t || (q ? tidy(epTitle(q.t)) : base(e[0]).replace(MKV, '')), n = parts(e, q, t, mid, glue); if (n > 1) out.push({ src, e, q, t, n }); }
  }
  return out;
}

/* ---------- achar as telas pretas ---------- */
let lib = null;
async function viewer(file) {
  lib ||= import('mediabunny'); const M = await lib, t = await new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS }).getPrimaryVideoTrack();
  if (!t || !await t.canDecode()) return null;
  return { small: new M.CanvasSink(t, { width: 64, height: 36, fit: 'fill', poolSize: 2 }), big: new M.CanvasSink(t, { width: 224 }) };
}
let pad = null;
function dark(cv) {
  pad ||= Object.assign(document.createElement('canvas'), { width: 64, height: 36 }).getContext('2d', { willReadFrequently: true });
  pad.drawImage(cv, 0, 0, 64, 36); const d = pad.getImageData(0, 0, 64, 36).data; let n = 0;
  for (let k = 0; k < d.length; k += 4) if (d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11 > 38) n++;
  return n < d.length / 4 * .025;
}
async function blacks(v, a, b, on, live) {
  const step = .12, out = []; let run = null;
  const times = function* () { for (let t = a; t < b; t += step) yield t; };
  for await (const w of v.small.canvasesAtTimestamps(times())) {
    if (!live()) return []; if (!w) continue;
    if (dark(w.canvas)) { if (run && w.timestamp - run.to < .4) run.to = w.timestamp + w.duration; else out.push(run = { from: w.timestamp, to: w.timestamp + w.duration }); }
    on((w.timestamp - a) / (b - a));
  }
  return out;
}
// Uma troca de episódio costuma ter várias telas pretas seguidas: fim, abertura e título.
function choose(runs, total, want, reach) {
  const G = []; for (const r of runs) { const g = G.at(-1); if (g && r.from - g.at(-1).to < 12) g.push(r); else G.push([r]); }
  let best = null, top = -1e9;
  for (const g of G) {
    const longest = g.reduce((a, b) => b.to - b.from > a.to - a.from ? b : a), rest = Math.max(...g.map(r => r === longest ? 0 : r.to - r.from), 0), len = longest.to - longest.from;
    const pick = len > rest * 1.5 && g.indexOf(longest) <= g.length / 2 ? longest : g[0], at = (pick.from + pick.to) / 2, off = Math.abs(at - want) / total; if (off > reach) continue;
    const s = Math.min(g.length, 5) + Math.min(len, 3) * 1.3 - off * 25; if (s > top) { top = s; best = { at, sure: g.length > 2 || len > .9, see: pick.to + 1.6 }; }
  }
  return best;
}
async function look(x, on, live) {
  x.m ||= await split.open(await file(x)); const T = x.m.seconds, n = x.n; let v = null; try { v = await viewer(await file(x)); } catch { /* sem decodificador */ }
  x.cuts = []; x.sure = true; x.pics = []; x.see = new Map();
  for (let k = 1; k < n; k++) {
    const want = T * k / n, near = n > 2 ? .09 : .1; let b = null;
    if (v) for (const w of n > 2 ? [near] : [near, .2]) { const runs = await blacks(v, T * (k / n - w), T * (k / n + w), p => on((k - 1 + p) / (n - 1)), live); if (!live()) return; b = choose(runs, T, want, w); if (b) break; }
    else { const P = (await split.pauses(x.m, T * (k / n - .1), T * (k / n + .1), p => on((k - 1 + p) / (n - 1)))).filter(p => p.len > .3).sort((p, q) => q.len * (1.5 - q.hush) - p.len * (1.5 - p.hush))[0]; if (P) b = { at: (P.from + P.to) / 2, sure: false, see: P.to + 1.6 }; }
    if (b) { x.cuts.push(b.at); x.sure &&= b.sure; x.see.set(b.at, b.see); } else x.sure = false;
  }
  const end = await split.last(x.m), torn = T - end > 30;
  x.on = x.sure && x.cuts.length === n - 1 && !torn; x.note = torn ? `incompleto: acaba em ${clock(end)} de ${clock(T)}` : x.cuts.length < n - 1 ? 'não achei' : x.sure ? '' : 'confira';
  if (v && live()) await shots(x, v);
}
async function shots(x, v) {
  x.pics = []; for (const t of x.cuts) { const P = []; for (const s of [t - 2.5, Math.min(x.see?.get(t) || t + 3, x.m.seconds - 1)]) { const w = await v.big.getCanvas(s); P.push(w ? w.canvas.toDataURL('image/jpeg', .6) : ''); } x.pics.push(P); }
}
const file = async x => { if (x.f) return x.f; const f = await c.live(x.src); if (!f) throw Error('sem acesso'); return x.f = f; };

/* ---------- nomes e números das partes ---------- */
function named(x) {
  // sem título, o nome da parte não repete o nome do arquivo
  if (x.q && !epTitle(x.q.t || '')) return Array.from({ length: x.n }, (_, k) => `Parte ${k + 1}`);
  const P = pieces(x.t); if (P.length === x.n) return P;
  const m = x.t.match(/^(.*?)[\s–-]*\(?partes?\s*1\s*(?:e|&|-|\/)\s*2\)?(.*)$/i), b = (m ? m[1] + m[2] : x.t).trim();
  return Array.from({ length: x.n }, (_, k) => `${b}${b ? ' - ' : ''}Parte ${k + 1}`);
}
function number() {
  const W = new Map(rows.map(x => [x.src, x])), done = new Map();
  if (way === 'seq') {
    // números já combinados em um corte anterior desta temporada valem primeiro
    const N = c.numbers(), S = new Map(); for (const e of item.files) { const q = episodeOf(e[0]); if (q) (S.get(q.s) || S.set(q.s, []).get(q.s)).push([from(item, e), q]); }
    const all = new Map(doubles(item, c.R(), c.numbers()).map(d => [d.src, d.n]));
    for (const L of S.values()) { if (L.some(x => N[x[0]])) { for (const [src, q] of L) if (N[src]) done.set(src, Array.from({ length: W.get(src)?.n || N[src][1] }, (_, z) => N[src][0] + z)); continue; } let n = 1; for (const [src, q] of L.sort((a, b) => a[1].e[0] - b[1].e[0] || (a[1].l < b[1].l ? -1 : 1))) { const k = W.get(src)?.n || all.get(src) || q.e.length; done.set(src, Array.from({ length: k }, (_, z) => n + z)); n += k; } }
  }
  for (const x of rows) { x.ids = x.q ? (done.get(x.src) || x.q.e).slice(0, x.n) : []; x.own = way === 'seq' && done.has(x.src) || x.q?.e.length === x.n; }
  return done;
}
const idOf = (x, k) => !x.q ? '' : x.own ? `S${two(x.q.s)}E${two(x.ids[k] ?? x.q.e[0] + k)}` : `S${two(x.q.s)}E${two(x.q.e[0])}${'abcdefgh'[k]}`;
function output(x, k) {
  const o = c.opt(), i = item, t = x.names[k]?.trim(), sub = branch(i, x.e[0]);
  const n = x.q ? fill(dated(o.tpl.E, sub || c.cur(i).n, o), { ...facts([x.e], sub || c.cur(i).n, base(x.src), o), episodio: idOf(x, k), titulo: t }) : t || `${base(x.src).replace(MKV, '')} - Parte ${k + 1}`;
  return safe(n) + '.mkv';
}

/* ---------- tela ---------- */
export function start(i, only) {
  item = i; const all = doubles(i, c.R(), c.numbers()); rows = only ? i.files.filter(e => only.includes(from(i, e))).map(e => all.find(d => d.src === from(i, e)) || { src: from(i, e), e, q: episodeOf(e[0]), t: epTitle(episodeOf(e[0])?.t || '') || base(e[0]).replace(MKV, ''), n: 2 }) : all;
  rows.sort((a, b) => (a.q?.s ?? 0) - (b.q?.s ?? 0) || (a.q?.e[0] ?? 0) - (b.q?.e[0] ?? 0));
  if (!rows.length) return;
  const nE = i.files.filter(e => episodeOf(e[0])).length; way = all.length > nE * .6 || i.files.some(e => c.numbers()[from(i, e)]) ? 'seq' : 'abc';
  for (const x of rows) { x.cuts = []; x.pics = []; x.names = named(x); x.on = false; x.note = ''; }
  $('kway').value = way; number(); open_ = -1; $('kt').textContent = `Dividir episódios: ${c.cur(i).n}`; $('ked').hidden = true;
  $('kmsg').textContent = `${rows.length === 1 ? 'O vídeo é copiado' : `São ${rows.length} vídeos. Cada um é copiado`} em partes, sem converter: imagem, dublagens e legendas ficam iguais.`;
  paint(); $('cut').showModal(); if (rows.length === 1) edit(0);
}
function paint() {
  const on_ = document.activeElement, in_ = on_?.closest?.('.kw') && on_.dataset.name !== undefined ? [on_.closest('.kw').dataset.n, on_.dataset.name, on_.selectionStart] : null;
  const { E } = c, n = rows.filter(x => x.on && x.cuts.length === x.n - 1), sum = n.reduce((a, x) => a + x.n, 0);
  $('kl').innerHTML = rows.map((x, k) => `<div class="kw${k === open_ ? ' now' : ''}" data-n="${k}"><input type="checkbox" class="ckp" ${x.on ? 'checked' : ''} ${x.cuts.length === x.n - 1 ? '' : 'disabled'} aria-label="Dividir ${E(base(x.src))}"><div class="kn"><small>${E(base(x.src))}</small>${x.names.map((t, z) => `<label><span class="num">${idOf(x, z) || z + 1}</span><input data-name="${z}" value="${E(t)}" aria-label="Nome da parte ${z + 1}"></label>`).join('')}</div><div class="kp">${x.pics.map((P, z) => `<figure>${P.map((s, y) => s ? `<img src="${s}" alt="${y ? 'depois' : 'antes'} do corte">` : '').join('')}<figcaption>${clock(x.cuts[z])}</figcaption></figure>`).join('') || (x.cuts.length ? `<span>${x.cuts.map(clock).join(' e ')}</span>` : '')}</div>${x.note ? `<em class="${x.note === 'cortado' ? 'z-ok' : 'z-rev'}">${E(x.note)}</em>` : ''}<button data-edit>${k === open_ ? 'Fechar' : 'Ajustar'}</button></div>`).join('');
  $('kok').disabled = !n.length; $('kok').textContent = n.length ? `Dividir ${n.length === 1 ? '1 vídeo' : `${n.length} vídeos`} em ${sum} partes` : 'Dividir'; $('kgo').hidden = !rows.some(x => !x.cuts.length);
  if (in_) { const el = $('kl').querySelector(`[data-n="${in_[0]}"] [data-name="${in_[1]}"]`); el?.focus(); el?.setSelectionRange(in_[2], in_[2]); }
}
const work = async f => { const me = ++turn, live = () => me === turn && $('cut').open, say = t => { if (live()) $('kmsg').textContent = t; }; $('kgo').disabled = true; $('kst').hidden = false; try { await f(say, live); } finally { if (me === turn) { $('kgo').disabled = false; $('kst').hidden = true; } if ($('cut').open) paint(); } };
const scan = L => work(async (say, live) => {
  let n = 0; for (const x of L) { n++; try { await look(x, p => say(`Procurando a troca de episódio: ${n} de ${L.length}, ${Math.round(p * 100)}%`), live); } catch (e) { x.note = e.mkv ? 'não consigo cortar: ' + e.message : 'não consegui ler'; if (e.message === 'sem acesso') { say('Sem acesso à pasta.'); return; } } if (!live()) return; paint(); if (open_ >= 0) spots(); }
  const good = L.filter(x => x.on).length; say(`${good} de ${L.length} com o ponto encontrado. Olhe as duas imagens, antes e depois do corte, e ajuste o que não fizer sentido.`);
});
$('kgo').onclick = () => scan(rows.filter(x => !x.cuts.length));
$('kst').onclick = () => { turn++; $('kst').hidden = true; $('kgo').disabled = false; $('kmsg').textContent = 'Parado. O que já foi encontrado continua na lista.'; };
$('kway').onchange = e => { way = e.target.value; number(); paint(); };
// guarda enquanto digita, porque a lista é refeita durante a busca
$('kl').oninput = e => { const x = rows[e.target.closest('.kw')?.dataset.n]; if (x && e.target.dataset.name !== undefined) x.names[e.target.dataset.name] = e.target.value; };
$('kl').onchange = e => { const x = rows[e.target.closest('.kw')?.dataset.n]; if (!x) return; if (e.target.matches('.ckp')) x.on = e.target.checked; else x.names[e.target.dataset.name] = e.target.value.replace(/[/\\:*?"<>|]/g, '').trim(); paint(); };
$('kl').onclick = e => { if (!('edit' in e.target.dataset)) return; const k = +e.target.closest('.kw').dataset.n; if (k === open_) { shut(); paint(); } else edit(k); };

/* ---------- ajuste com o vídeo ---------- */
const v = $('kv');
function shut() { v.pause(); v.removeAttribute('src'); v.load(); if (url) URL.revokeObjectURL(url); url = ''; open_ = -1; $('ked').hidden = true; }
async function edit(k) {
  shut(); const x = rows[k]; open_ = k; paint(); $('ked').hidden = false; $('kinfo').textContent = 'Abrindo o vídeo…'; $('kc').innerHTML = '';
  try { const f = await file(x); if (open_ !== k) return; x.m ||= await split.open(f); if (open_ !== k) return; url = URL.createObjectURL(f); v.src = url; v.currentTime = x.cuts[0] ? Math.max(0, x.cuts[0] - 3) : x.m.seconds / x.n; spots(); }
  catch (e) { $('kinfo').textContent = e.mkv ? `Não consigo cortar este arquivo: ${e.message}.` : 'Não consegui abrir o vídeo.'; }
  $('ked').scrollIntoView({ block: 'nearest' });
}
function spots() {
  const x = rows[open_]; if (!x?.m) return; const C = x.cuts;
  $('kn').value = x.n; $('kc').innerHTML = C.map((t, k) => `<span class="kx"><button data-seek="${t}">Corte ${k + 1}: ${clock(t)}</button><button data-cutx="${k}" aria-label="Tirar o corte ${k + 1}">✕</button></span>`).join('') || '<span>Pare o vídeo onde o primeiro episódio termina e clique em "Cortar aqui".</span>';
  const late = C.map((t, k) => [k + 2, split.startOf(x.m, t), t]);
  $('kinfo').textContent = C.length ? late.map(([n, s, t]) => t - s < .15 ? `A parte ${n} começa exatamente no corte.` : `A parte ${n} começa ${(t - s).toFixed(1).replace('.', ',')} s antes do corte, em ${clock(s)}: é o ponto mais próximo que dá para começar sem converter.`).join(' ') : `Duração: ${clock(x.m.seconds)}.`;
}
v.ontimeupdate = () => { $('know').textContent = clock(v.currentTime); };
$('ked').onclick = async e => {
  const t = e.target, d = t.dataset, x = rows[open_]; if (!x) return;
  if (d.by) { v.pause(); v.currentTime = Math.max(0, v.currentTime + +d.by); }
  else if (d.seek) { v.currentTime = Math.max(0, +d.seek - 4); v.play().catch(() => {}); }
  else if (d.cutx) { x.cuts.splice(+d.cutx, 1); x.pics.splice(+d.cutx, 1); x.on = false; spots(); paint(); }
  else if (t.id === 'khere') {
    const at = v.currentTime; if (!x.m || at < 20 || at > x.m.seconds - 20) { $('kinfo').textContent = 'Muito perto do começo ou do fim.'; return; }
    // trocar um corte por outro não pode deixar uma parte de poucos segundos
    const stay = [...x.cuts]; if (stay.length >= x.n - 1) stay.splice(stay.reduce((a, q, k) => Math.abs(q - at) < Math.abs(stay[a] - at) ? k : a, 0), 1);
    if (stay.some(q => Math.abs(q - at) < 20)) { $('kinfo').textContent = 'Muito perto de outro corte: cada parte precisa ter pelo menos 20 segundos.'; return; }
    if (x.cuts.length >= x.n - 1) x.cuts.splice(x.cuts.reduce((a, q, k) => Math.abs(q - at) < Math.abs(x.cuts[a] - at) ? k : a, 0), 1);
    x.cuts.push(at); x.cuts.sort((a, b) => a - b); x.note = ''; x.on = x.cuts.length === x.n - 1; v.pause(); spots(); paint();
    try { const w = await viewer(await file(x)); if (w) { await shots(x, w); paint(); } } catch { /* sem imagem */ }
  }
};
$('kn').onchange = e => { const x = rows[open_]; if (!x) return; x.n = +e.target.value; x.names = named(x); x.cuts = x.cuts.slice(0, x.n - 1); x.pics = x.pics.slice(0, x.n - 1); x.on = x.cuts.length === x.n - 1; number(); spots(); paint(); };
$('kn0').onclick = () => $('cut').close();
$('cut').onclose = () => { turn++; shut(); };

$('kok').onclick = () => {
  const done = number(), L = rows.filter(x => x.on && x.cuts.length === x.n - 1), jobs = L.map(x => ({ src: x.src, e: x.e, cuts: x.cuts, outs: x.names.map((_, k) => (dirOf(x.src) ? dirOf(x.src) + '/' : '') + output(x, k)) }));
  const now_ = new Set(item.files.map(e => from(item, e).toLowerCase()));
  for (const j of jobs) for (const o of j.outs) if (now_.has(o.toLowerCase())) { $('kmsg').textContent = `Já existe um arquivo chamado "${base(o)}"${o.toLowerCase() === j.src.toLowerCase() ? ': é o próprio vídeo que vai ser dividido' : ''}. Mude o nome da parte.`; return; }
  const seen = new Set(); for (const j of jobs) for (const o of j.outs) { if (seen.has(o.toLowerCase())) { $('kmsg').textContent = `Dois arquivos ficariam com o mesmo nome: ${base(o)}. Mude um dos nomes.`; return; } seen.add(o.toLowerCase()); }
  $('cut').close(); c.run(item, jobs, $('kor').value, way === 'seq' ? done : new Map());
};
