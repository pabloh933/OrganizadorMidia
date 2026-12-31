// Tirar a intro: acha o trecho que se repete entre os episódios (vinheta ou abertura), mostra e emenda o vídeo sem ele, sem converter.
import { from } from './tree.js';
import { episodeOf } from './names.js';
import { clock } from './cut.js';
import * as split from './split.js';
import { trade } from './convert.js';
import { folder, stopped, why } from './disk.js';
import { lamp } from './mend.js';

const $ = i => document.getElementById(i), base = p => p.split('/').pop(), MKV = /\.mkv$/i, vids = n => `${n.toLocaleString('pt-BR')} ${n === 1 ? 'vídeo' : 'vídeos'}`;
let c = null, item = null, rows = [], open_ = -1, turn = 0, url = '', all_ = false;
export const setup = x => { c = x; };
export const count = (i, only) => i.files.filter(e => MKV.test(e[0] || i.id) && (!only || only.has(from(i, e)))).length;

/* ---------- comparar as imagens ---------- */
const STEP = .25, SPAN = 420, W = 9, H = 8;
// Impressão de um quadro: onde a imagem clareia da esquerda para a direita. 64 sinais em dois números. Tela lisa não diz nada e fica de fora.
export function print(d) {
  let a = 0, b = 0, lo = 255, hi = 0; const g = new Float32Array(W * H);
  for (let k = 0; k < W * H; k++) { g[k] = d[k * 4] * .3 + d[k * 4 + 1] * .59 + d[k * 4 + 2] * .11; lo = Math.min(lo, g[k]); hi = Math.max(hi, g[k]); }
  if (hi - lo < 14) return null;
  for (let y = 0, n = 0; y < H; y++) for (let x = 0; x < W - 1; x++, n++) if (g[y * W + x] > g[y * W + x + 1]) { if (n < 32) a |= 1 << n; else b |= 1 << n - 32; }
  return [a >>> 0, b >>> 0];
}
const pop = v => { v -= v >>> 1 & 0x55555555; v = (v & 0x33333333) + (v >>> 2 & 0x33333333); return Math.imul(v + (v >>> 4) & 0x0F0F0F0F, 0x01010101) >>> 24; };
const alike = (p, q) => !p || !q ? null : pop(p[0] ^ q[0]) + pop(p[1] ^ q[1]) <= 13;
// O maior trecho igual em duas sequências: [começo em A, começo em B, tamanho], em passos. least é o menor que vale.
export function common(A, B, least) {
  let best = null;
  for (let lag = -(B.length - least); lag <= A.length - least; lag++) {
    let s = -1, last = -1, hits = 0, miss = 0;
    const close = () => { if (s >= 0) { const n = last - s + 1; if (n >= least && hits >= n * .6 && hits > (best?.[3] || 0)) best = [s, s - lag, n, hits]; } s = -1; hits = miss = 0; };
    for (let k = Math.max(0, lag); k < A.length && k - lag < B.length; k++) {
      const m = alike(A[k], B[k - lag]); if (m === null) continue;
      if (m) { if (s < 0) s = k; last = k; hits++; miss = 0; } else if (s >= 0 && ++miss > 5) close();
    }
    close();
  }
  return best;
}
// A abertura pode ter uma parte que muda a cada episódio. Junta os outros trechos iguais que estão na mesma distância, com até 25 s entre eles.
// Devolve o começo em A e o modelo, com vazio onde os dois não batem.
export function widen(A, B, m) {
  const lag = m[0] - m[1], ok = k => k >= 0 && k < A.length && k - lag >= 0 && k - lag < B.length && alike(A[k], B[k - lag]) === true; let a = m[0], b = m[0] + m[2];
  // 2 segundos seguidos iguais já contam como parte da abertura
  const run = (from, dir) => { let n = 0; for (let g = 0; g < 100 + n; g++) { const k = from + dir * g; if (k < 0 || k >= A.length) return null; if (ok(k)) { if (++n >= 8) return k; } else if (alike(A[k], B[k - lag]) === false) n = 0; } return null; };
  for (let k; (k = run(a - 1, -1)) !== null;) { a = k; while (ok(a - 1)) a--; } for (let k; (k = run(b, 1)) !== null;) { b = k + 1; while (ok(b)) b++; }
  return [a, Array.from({ length: b - a }, (_, z) => ok(a + z) ? A[a + z] : null)];
}
// Onde um trecho conhecido aparece em outro episódio.
export function find(T, B) {
  const real = T.filter(Boolean).length; let best = null; if (real < 6) return null;
  for (let at = -2; at <= B.length - T.length + 2; at++) { let hit = 0, seen = 0; for (let k = 0; k < T.length; k++) { const m = alike(T[k], B[at + k]); if (m === null) continue; seen++; if (m) hit++; } if (seen >= real * .5 && hit / seen >= .55 && hit > (best?.[1] || 0)) best = [at, hit]; }
  return best && Math.max(0, best[0]);
}
let lib = null;
async function viewer(x) {
  if (x.v !== undefined) return x.v; lib ||= import('mediabunny'); const M = await lib, t = await new M.Input({ source: new M.BlobSource(await file(x)), formats: M.ALL_FORMATS }).getPrimaryVideoTrack();
  return x.v = t && await t.canDecode() ? { small: new M.CanvasSink(t, { width: 72, height: 64, fit: 'fill', poolSize: 2 }), big: new M.CanvasSink(t, { width: 224 }) } : null;
}
let pad = null;
async function prints(x, on, live) {
  if (x.P) return x.P; const v = await viewer(x); if (!v) return null; pad ||= Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true }); pad.imageSmoothingQuality = 'high';
  const end = Math.min(SPAN, x.m.seconds * .4), P = []; let k = 0;
  for await (const w of v.small.canvasesAtTimestamps(function* () { for (let t = 0; t < end; t += STEP) yield t; }())) {
    if (!live()) return null; if (w) { pad.drawImage(w.canvas, 0, 0, W, H); P[k] = print(pad.getImageData(0, 0, W, H).data); } else P[k] = null; k++; if (k % 20 === 0) on(k * STEP / end);
  }
  return x.P = P;
}
const file = async x => { if (x.f) return x.f; const f = await c.live(x.src); if (!f) throw Error('sem acesso'); return x.f = f; };
const ready = async x => { x.m ||= await split.open(await file(x)); };
// Sem converter, o vídeo só recomeça em um quadro-chave. O fim cola no que estiver perto, e nunca volta tanto que o trecho continue no vídeo.
// sure: marcado à mão. x.nx é o próximo ponto possível, quando ainda sobra um pedaço.
const LEAST = 1;
function set(x, a, b, sure) {
  const K = x.m.keys, near = K.filter(k => sure ? k - b >= -.15 && k - b <= 1.1 : Math.abs(k - b) <= 1.1).sort((p, q) => Math.abs(p - b) - Math.abs(q - b))[0], next = K.find(k => k > b + .02);
  x.a = !sure && a < 2.5 || a < .3 ? 0 : a; let end = near ?? b; x.more = 0;
  // recomeçar no ponto anterior não tiraria nada: vai para o próximo, se não estiver longe
  if (near === undefined && split.startOf(x.m, end) - x.a < LEAST && next !== undefined && next - b <= 5) end = next;
  x.more = Math.max(0, end - b); x.b = end; x.left = Math.max(0, end - split.startOf(x.m, end)); if (x.left < .15) x.left = 0; x.nx = x.left ? next : 0;
  const gain = x.b - x.a - x.left; x.ok = gain >= LEAST; x.on = x.ok;
  x.note = !x.ok ? 'não dá para tirar esse trecho sem converter' : x.left > 1.5 ? `sobram ${x.left.toFixed(1).replace('.', ',')} s da intro` : x.more > 1.2 ? `sai ${x.more.toFixed(1).replace('.', ',')} s a mais do que o marcado` : '';
}
async function shots(x) {
  const v = await viewer(x).catch(() => null); if (!v) return; x.pics = [];
  for (const t of [x.a + .3, Math.max(x.a, x.b - .6), Math.min(x.b + .4, x.m.seconds - .5)]) { const w = await v.big.getCanvas(t); x.pics.push(w ? w.canvas.toDataURL('image/jpeg', .6) : ''); }
}

/* ---------- tela ---------- */
export function start(i, only, first) {
  if (c.busy()) { c.tell('Espere terminar, ou clique em Parar.'); return; }
  item = i; rows = i.files.filter(e => MKV.test(e[0] || i.id)).map(e => ({ src: from(i, e), e, q: episodeOf(e[0] || i.id), on: false, note: '', pics: [] })).filter(x => !only || only.has(x.src));
  rows.sort((a, b) => (a.q?.s ?? 0) - (b.q?.s ?? 0) || (a.q?.e[0] ?? 0) - (b.q?.e[0] ?? 0) || a.src.localeCompare(b.src, 'pt', { numeric: true })); if (!rows.length) { c.tell('Por enquanto, só dá para cortar vídeos MKV.'); return; }
  open_ = -1; all_ = false; $('ot').textContent = `Tirar a intro: ${c.cur(i).n}`; $('oed').hidden = true; $('ogo').hidden = rows.length < 2;
  $('om').textContent = rows.length > 1 ? 'Clique em "Achar sozinho": o site compara os episódios e procura a parte que se repete no começo, como a vinheta ou a abertura.' : 'Marque no vídeo onde a intro começa e onde termina.';
  paint(); $('opn').showModal(); const k = first ? rows.findIndex(x => x.src === first) : rows.length === 1 ? 0 : -1; if (k > 39) { all_ = true; paint(); } if (k >= 0) edit(k);
}
function paint() {
  const { E } = c, n = rows.filter(x => x.on).length, sum = rows.filter(x => x.on).reduce((a, x) => a + x.b - x.a - x.left, 0);
  $('ol').innerHTML = rows.slice(0, all_ ? 9999 : 40).map((x, k) => `<div class="kw${k === open_ ? ' now' : ''}" data-n="${k}"><input type="checkbox" class="ckp" ${x.on ? 'checked' : ''} ${x.b && x.ok ? '' : 'disabled'} aria-label="Tirar a intro de ${E(base(x.src))}"><div class="kn"><b>${E(base(x.src))}</b><small>${x.b ? `Sai de ${clock(x.a)} até ${clock(x.b)}, ${Math.round(x.b - x.a)} s` : ''}${x.note ? `${x.b ? '. ' : ''}<em>${E(x.note)}</em>` : ''}</small></div>${x.pics.length ? `<div class="op3">${['Começa a sair', 'Último que sai', 'O vídeo segue'].map((t, z) => `<figure>${x.pics[z] ? `<img alt="" src="${x.pics[z]}">` : ''}<figcaption>${t}</figcaption></figure>`).join('')}</div>` : ''}<button data-edit>${k === open_ ? 'Fechar' : 'Ajustar'}</button></div>`).join('') + (!all_ && rows.length > 40 ? `<button class="more" data-more>Mostrar os ${rows.length}</button>` : '');
  $('ook').disabled = !n; $('ook').textContent = n ? `Tirar de ${vids(n)}` : 'Tirar a intro'; $('osum').textContent = n ? `São ${Math.round(sum / 60) || '<1'} min a menos no total.`.replace('<1', 'menos de 1') : '';
}
const work = async f => { const me = ++turn, live = () => me === turn && $('opn').open, say = t => { if (live()) $('om').textContent = t; }; $('ogo').disabled = $('ook').disabled = true; $('ost').hidden = false; try { await f(say, live); } catch (e) { console.error(e); say(e.message === 'sem acesso' ? 'Sem acesso à pasta. Clique em "Reler a pasta" e libere.' : 'Algo deu errado ao ler os vídeos.'); } finally { if (me === turn) { $('ogo').disabled = false; $('ost').hidden = true; } if ($('opn').open) paint(); } };
// lê as impressões de um episódio, contando o progresso
const learn = async (x, say, live, n, of) => { try { await ready(x); return await prints(x, p => say(`Comparando os episódios: ${n} de ${of}, ${Math.round(p * 100)}%`), live); } catch (e) { if (e.message === 'sem acesso') throw e; x.note = e.mkv ? 'não consigo cortar: ' + e.message : 'não consegui ler'; return null; } };
$('ogo').onclick = () => work(async (say, live) => {
  const S = new Map(); for (const x of rows) { const k = x.q?.s ?? 'x'; (S.get(k) || S.set(k, []).get(k)).push(x); } let n = 0, found = 0;
  // cada temporada tem a sua abertura
  for (const L of S.values()) {
    const seen = []; let T = null;
    for (const x of L) {
      n++; const P = await learn(x, say, live, n, rows.length); if (!live()) return; if (!P) { x.note ||= 'este navegador não abre a imagem'; paint(); continue; }
      if (!T) { // o modelo sai dos primeiros episódios que têm um trecho em comum
        let best = null, mate = null; for (const y of seen.slice(-4)) { const m = common(P, y.P, 10); if (m && m[3] > (best?.[3] || 0)) { best = m; mate = y; } }
        if (best) T = widen(P, mate.P, best)[1];
        seen.push(x); if (!T) { x.note = 'não achei'; paint(); continue; }
        for (const y of seen) { const at = find(T, y.P); if (at === null) continue; set(y, at * STEP, (at + T.length) * STEP); if (y.on) found++; await shots(y); } paint(); continue;
      }
      const at = find(T, P); if (at === null) x.note = 'não achei'; else { set(x, at * STEP, (at + T.length) * STEP); if (x.on) found++; await shots(x); } if (!live()) return; paint();
    }
    for (const x of L) if (!x.b) x.P = x.P || null;
  }
  say(found ? `Achei em ${found} de ${rows.length}. Olhe as três imagens de cada um: a última já tem que ser o episódio. O que não fizer sentido, ajuste ou desmarque.` : 'Não achei nenhuma parte repetida no começo. Clique em "Ajustar" em um episódio, marque a intro e use "Procurar nos outros".');
});
$('ost').onclick = () => { turn++; $('ost').hidden = true; $('ogo').disabled = false; $('om').textContent = 'Parado. O que já foi encontrado continua na lista.'; paint(); };
$('ol').onchange = e => { const x = rows[e.target.closest('.kw')?.dataset.n]; if (x) { x.on = e.target.checked; paint(); } };
$('ol').onclick = e => { const d = e.target.dataset; if ('more' in d) { all_ = true; paint(); } if (!('edit' in d)) return; const k = +e.target.closest('.kw').dataset.n; if (k === open_) { shut(); paint(); } else edit(k); };

/* ---------- ajuste com o vídeo ---------- */
const v = $('ov'); let jump = false;
function shut() { jump = false; v.pause(); v.removeAttribute('src'); v.load(); if (url) URL.revokeObjectURL(url); url = ''; open_ = -1; $('oed').hidden = true; }
async function edit(k) {
  shut(); const x = rows[k]; open_ = k; paint(); $('oed').hidden = false; $('oi').textContent = 'Abrindo o vídeo…';
  try { await ready(x); if (open_ !== k) return; url = URL.createObjectURL(x.f); v.src = url; v.currentTime = x.b ? Math.max(0, x.a - 2) : 0; tell(); } catch (e) { $('oi').textContent = e.mkv ? `Não consigo cortar este arquivo: ${e.message}.` : 'Não consegui abrir o vídeo.'; }
  $('oed').scrollIntoView({ block: 'nearest' });
}
function tell() {
  const x = rows[open_]; if (!x?.m) return; $('oa').textContent = `Intro começa aqui${x.a !== undefined ? `: ${clock(x.a)}` : ''}`; $('ob').textContent = `Intro termina aqui${x.b ? `: ${clock(x.b)}` : ''}`; $('osee').hidden = !x.b || !x.ok; $('omo').hidden = !x.nx; if (x.nx) $('omo').textContent = `Tirar até ${clock(x.nx)}, sem sobra`; $('oall').hidden = !x.b || rows.length < 2;
  $('oi').textContent = !x.b ? 'Se a intro está logo no começo, basta marcar onde ela termina.' : !x.ok ? `Não dá para tirar só esse trecho sem converter: antes do fim marcado, o vídeo só pode recomeçar em ${clock(x.b - x.left)}.${x.nx ? ` O próximo ponto é ${clock(x.nx)}.` : ''}` : x.more > .15 ? `O corte vai até ${clock(x.b)}, ${x.more.toFixed(1).replace('.', ',')} s depois do que você marcou: é o ponto mais próximo em que o vídeo pode recomeçar. Clique em "Ver como fica" para conferir.` : x.left ? `O vídeo recomeça ${x.left.toFixed(1).replace('.', ',')} s antes do fim marcado, em ${clock(x.b - x.left)}: é o ponto mais próximo que dá para recomeçar sem converter.` : 'O vídeo recomeça exatamente no fim marcado.';
}
v.ontimeupdate = () => { $('ok_').textContent = clock(v.currentTime); const x = rows[open_]; if (jump && x?.b && v.currentTime >= x.a && v.currentTime < x.b - x.left - .1) { v.currentTime = x.b - x.left; jump = false; } };
$('oed').onclick = async e => {
  const t = e.target, x = rows[open_]; if (!x?.m) return; const at = v.currentTime;
  if (t.dataset.by) { jump = false; v.pause(); v.currentTime = Math.max(0, at + +t.dataset.by); return; }
  if (t.id === 'oa') { v.pause(); x.a = at; if (x.b && x.b > at) set(x, at, x.b, true); else { x.b = 0; x.on = false; x.pics = []; } }
  else if (t.id === 'ob') { v.pause(); if (at <= (x.a || 0) + 1) { $('oi').textContent = 'O fim precisa ficar depois do começo.'; return; } set(x, x.a || 0, at, true); }
  else if (t.id === 'omo') { v.pause(); set(x, x.a, x.nx, true); }
  else if (t.id === 'osee') { jump = true; v.currentTime = Math.max(0, x.a - 4); v.play().catch(() => {}); return; }
  else if (t.id === 'oall') { spread(x); return; } else return;
  tell(); paint(); if (x.b) { await shots(x); paint(); }
};
// o trecho marcado à mão vira o modelo para os outros
const spread = x => work(async (say, live) => {
  const P = await learn(x, say, live, 1, rows.length); if (!live()) return; const T = P?.slice(Math.round(x.a / STEP), Math.round(x.b / STEP)); if (!T || T.filter(Boolean).length < 6) { say('O trecho marcado é curto, liso ou longe demais do começo para procurar nos outros.'); return; }
  let n = 1, found = 0; for (const y of rows) { if (y === x) continue; n++; const Q = await learn(y, say, live, n, rows.length); if (!live()) return; const at = Q && find(T, Q); if (at === null || at === undefined || !Q) { y.note ||= 'não achei'; continue; } set(y, at * STEP, (at + T.length) * STEP); if (y.on) found++; await shots(y); if (!live()) return; paint(); }
  say(`Achei em mais ${found} de ${rows.length - 1}. Olhe as imagens antes de tirar.`);
});
$('on').onclick = () => $('opn').close();
$('opn').onclose = () => { turn++; shut(); };
$('ook').onclick = () => { const L = rows.filter(x => x.on && x.b); $('opn').close(); go(item, L); };

// Grava o vídeo sem o trecho e confere, inclusive a imagem logo depois da emenda.
export async function make(x, f, h, on, stop) {
  const m = await split.open(f), p = await split.without(m, x.a, x.b), over = await split.last(m);
  if (m.seconds - p.seconds < LEAST - .1) throw Object.assign(Error('o corte não tiraria nada: marque o fim um pouco depois'), { mkv: true }); const w = await h.createWritable();
  try { await split.save(p, w, k => on(k * .97), stop); await w.close(); } catch (e) { await w.abort().catch(() => {}); throw e; }
  const g = await h.getFile(), wrong = t => Object.assign(Error(t), { mkv: true }); if (g.size !== p.size) throw wrong('o vídeo gravado ficou incompleto');
  const q = await split.open(g); if (Math.abs(q.seconds - p.seconds) > 1 || Math.abs(await split.last(q) - (p.joint === null ? p.seconds : p.joint + over - p.next)) > 12) throw wrong('o vídeo gravado não confere');
  if (p.joint !== null) {
    const one = async (s, t) => { const v = await viewer({ f: s, src: '' }).catch(() => null), z = v && await v.small.getCanvas(t); if (!z) return null; const k = new OffscreenCanvas(W, H).getContext('2d'); k.drawImage(z.canvas, 0, 0, W, H); return [...k.getImageData(0, 0, W, H).data]; };
    for (const t of [.5, 5]) { if (p.next + t > over - 1) break; const A = await one(f, p.next + t), B = await one(g, p.joint + t); if (!A) break; if (!B || A.reduce((s, y, k) => s + Math.abs(y - B[k]), 0) / A.length > 12) throw wrong('a imagem depois da emenda não confere'); }
  }
  on(1); return { mb: Math.round(g.size / 1e6), min: Math.round(p.seconds / 60), joint: p.joint, cut: Math.round((m.seconds - p.seconds) * 10) / 10 };
}

async function go(i, L) {
  const root = await c.reach('readwrite'); if (!root) return;
  c.begin('intro'); const F = folder(root), bad = []; let last = null, n = 0, cut = 0, row = 0, doubt = false, denied = false; const dark = lamp();
  try {
    for (let k = 0; k < L.length && !c.stopped() && !doubt; k++) {
      const x = L[k], on = p => c.say(`Tirando a intro: ${k + 1} de ${L.length}, ${base(x.src)}, ${Math.round(p * 100)}%. Deixe esta aba aberta.`, (k + p) / L.length, true); on(0);
      try {
        const r = await trade(root, F, { p: x.src, e: x.e }, ' (sem intro).tmp.mkv', (f, h) => make(x, f, h, on, c.stopped));
        n++; row = 0; cut += r.cut; c.swap({ i, e: x.e, p: x.src }, r.kept, r.mb, r.min, r.joint || 0, r.cut); last = [x.src, r.kept];
      } catch (e) {
        if (e.message === 'parado') break; if (!e.mkv && !e.said) console.error(e); bad.push(e.mkv ? e.message : why(e)); denied ||= stopped(e); doubt ||= !!e.doubt || c.half(); if (e.name === 'QuotaExceededError' || ++row >= (stopped(e) ? 2 : 4)) break;
      }
    }
  } finally { dark(); c.end(doubt); }
  if (n) c.fresh(); const left = L.length - n - bad.length;
  if (n === 1) c.both(...last);
  c.tell((n ? `Intro tirada de ${vids(n)}${cut > 90 ? `, ${Math.round(cut / 60)} min no total` : `, ${Math.round(cut)} s a menos`}. ${n === 1 ? 'O original está' : 'Os originais estão'} em "Para revisar". Compare na página do título, em "Para comparar", e escolha qual fica. ` : 'Nenhum vídeo mudou. ') + (bad.length ? `${vids(bad.length)} não ${bad.length === 1 ? 'deu' : 'deram'} certo: ${[...new Set(bad)].join('; ')}. ` : '') + (left > 0 ? `Faltaram ${left}. ` : '') + (denied ? 'Confira se o seu usuário pode gravar nessa pasta de rede.' : ''));
}
