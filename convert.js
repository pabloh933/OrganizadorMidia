// Converter para H.265: escolha, fila, troca segura do arquivo e aviso. A conversão em si está em hevc.js.
import { KIND, LEVEL, able, convert, verify } from './hevc.js';
import { HIDE, folder, oops, relocate, stopped, why } from './disk.js';
import { VIDEO, barred, cleanName, episodeOf, legal } from './names.js';
import { duplicate } from './backup.js';
import { lamp } from './mend.js';
import { isSub } from './clean.js';
import { convIn, convOf, aside, beside as near_, from, origin, pairs, REVIEW } from './tree.js';

const $ = i => document.getElementById(i), num = n => n.toLocaleString('pt-BR'), vids = n => `${num(n)} ${n === 1 ? 'vídeo' : 'vídeos'}`, base = p => p.split('/').pop(), dirOf = p => p.slice(0, Math.max(0, p.lastIndexOf('/')));
let c = null, now = null; export const TMP = ' (convertendo).mkv', KEEP = .9;
// só para os testes: o Chrome sem placa de vídeo não grava H.265
const kind = () => KIND[new URLSearchParams(location.search).get('teste') === 'avc' && location.hostname === 'localhost' ? 'avc' : 'hevc'];
export const setup = x => { c = x; sane(); paint(); };
const sane = () => { if (!LEVEL[c.me.hq]) c.me.hq = 'media'; if (!TELL[c.me.hw]) c.me.hw = 'new'; };
// só os que ainda não têm um convertido ao lado
const all = L => L.flatMap(i => { const had = new Set(pairs(i).map(x => x[0])); return i.files.filter(e => e[2] === 4 && !had.has(e)).map(e => ({ i, e, p: from(i, e) })); });
// onde fica o convertido: em uma pasta dentro do título, ou, para vídeo solto, em uma pasta com o nome dele
// me.mq é o nome desta máquina; k separa as conversões repetidas nela
export const machine = () => tidyName(c.me.mq) || c.name;
export const tidyName = v => String(v || '').replace(/[/\\:*?"<>|()]/g, '').replace(/\s+/g, ' ').trim().slice(0, 30);
export const spot = ({ i, e, p, k }) => i.loose ? `${dirOf(p) ? dirOf(p) + '/' : ''}${legal(base(p).replace(VIDEO, ''))} - H265/${legal(base(p))}` : `${i.id}/${convIn(machine(), k)}/${legal(e[0])}`;
// Converter de novo: sempre a partir do original, mesmo quando o vídeo aberto é o convertido. L são os pares do título.
export function redo(i, p, L) {
  const e = i.files.find(f => from(i, f) === p), z = L.find(y => y[1].p === p), no_ = why => ({ why }); if (!e) return no_('O vídeo mudou desde a última leitura.');
  if (z && !z[0].held) { if (!i.files.includes(z[0].e)) return no_('O original está solto, fora desta pasta. Abra o original para converter de novo.'); return redo(i, z[0].p, L); }
  if (e[2] !== 4) return no_(z ? 'O original está em "Para revisar". Escolha "Ficar com o original" para converter de novo.' : convOf(e[0]) ? 'O original não existe mais. Converter o já convertido perderia mais imagem.' : e[2] === 5 ? 'Já está em H.265, sem um original em H.264.' : 'Só converte vídeos em H.264.');
  if (!/\.mkv$/i.test(p)) return no_('Por enquanto, só MKV.');
  const n = L.filter(y => y[0].p === p).length; if (i.loose && n) return no_('Este vídeo está solto. Crie a pasta dele para converter de novo.');
  return { x: { i, e, p, again: n > 0 }, n };
}
// O que a pessoa marcou à mão entra sempre, também o que já tem versão convertida. Marcar o convertido vale pelo original dele. out: o que não dá, por motivo.
export function chosen(i, only) {
  const L = duo(i, c.items()), X = new Map(), out = new Map();
  for (const e of i.files) { const p = from(i, e); if (!only.has(p) || e[2] < 0) continue; const r = redo(i, p, L); if (r.x) X.set(r.x.p, r.x); else out.set(r.why, (out.get(r.why) || 0) + 1); }
  return { X: [...X.values()], out };
}
const weight = R => R.reduce((a, x) => a + x.e[1], 0), length = x => x.e[4] || x.e[1] / 34, long = R => R.reduce((a, x) => a + length(x), 0);
const rate = x => x.e[1] / length(x);
export const count = (i, only) => all([i]).filter(x => (!only || only.has(x.p)) && /\.mkv$/i.test(x.p)).length;
// Pares para comparar: o original e o convertido, também quando o original é um vídeo solto e o convertido ganhou pasta própria.
// Originais guardados em "Para revisar" que têm um novo no lugar: sem a intro, ou convertido no lugar do original.
// A ligação fica anotada na hora da troca. Sem anotação, vale o mesmo caminho ou o mesmo episódio do mesmo título.
const within = (p, id) => p === id || p.startsWith(id + '/');
function stored(i) {
  const J = c.me.J || {}, name = p => cleanName(p.split('/')[1] || '').toLowerCase(), mine = name(i.id), out = []; let at = null;
  for (const h of c.cat().held || []) {
    if (aside(h[0]) !== REVIEW || !VIDEO.test(h[0])) continue; const link = J[h[0]], rel = origin(h[0]);
    if (link ? !within(link.to, i.id) : !within(rel, legal(i.id)) && !(rel.split('/')[0] === i.id.split('/')[0] && name(rel) === mine)) continue;
    at ||= new Map(i.files.filter(e => !convOf(e[0])).map(e => [from(i, e), e])); let p = link ? link.to : [...at.keys()].find(q => legal(q) === rel);
    if (!link && !p && !i.loose) { const q = episodeOf(rel.split('/').slice(2).join('/')), S = q ? [...at].filter(([, e]) => { const z = episodeOf(e[0]); return z && (!e[4] || !h[4] || Math.abs(h[4] - e[4]) <= 8) && z.s === q.s && z.e.join() === q.e.join() && (z.l || '') === (q.l || ''); }) : []; if (S.length === 1) p = S[0][0]; }
    const e = at.get(p); if (e) out.push([{ p: h[0], e: h, held: true }, { p, e, cut: link?.s, k: link?.k || (h[2] === 4 && e[2] === 5 ? 'hevc' : e[4] < h[4] ? 'intro' : 'novo'), start: link?.k === 'intro' ? Math.max(0, (link.j || 0) - 4) : undefined }]);
  }
  return out;
}
// Tira o novo do lugar, traz o original de volta e só então apaga o novo.
export async function undo(root, F, a, b) {
  const tail = ' (trocando).tmp.mkv', tmp = b.p.replace(VIDEO, '') + tail; c.note({ p: b.p, out: a.p, tmp, mb: a.e[1] });
  const x = await relocate(root, [{ from: b.p, to: tmp, mb: b.e[1] }]); if (!x.ok.length) { if (!x.doubt) c.note(); throw Object.assign(oops(x.bad[0]?.[1] || 'o vídeo novo não pôde sair do lugar'), { doubt: x.doubt }); }
  const y = await relocate(root, [{ from: a.p, to: b.p, mb: a.e[1] }]);
  if (!y.ok.length) { const z = await relocate(root, [{ from: tmp, to: b.p, mb: b.e[1] }]); if (z.ok.length && !y.doubt) c.note(); throw Object.assign(oops(y.bad[0]?.[1] || 'o original não pôde voltar, então nada mudou'), { doubt: y.doubt || !z.ok.length }); }
  // o original já voltou: se o provisório não sair agora, a anotação fica e ele sai depois
  try { const t = await F.file(tmp); if (t) await t.up.removeEntry(t.name); c.note(); return true; } catch { return false; }
}
export function duo(i, items) {
  const row = (t, e) => ({ p: from(t, e), e }), L = pairs(i).map(([a, b]) => [row(i, a), row(i, b)]);
  if (i.loose) { const to = spot({ i, e: i.files[0], p: i.id }), t = items.find(x => !x.loose && to.startsWith(x.id + '/')), e = t?.files.find(f => from(t, f) === to); if (e) L.push([row(i, i.files[0]), row(t, e)]); }
  else if (/ - H265$/.test(i.id)) for (const o of items) if (o.loose && o.top === i.top) { const to = spot({ i: o, e: o.files[0], p: o.id }), e = to.startsWith(i.id + '/') && i.files.find(f => from(i, f) === to); if (e) L.push([row(o, o.files[0]), row(i, e)]); }
  return L.concat(stored(i));
}
const span = m => m < 1.5 ? '1 min' : m < 90 ? `${Math.round(m)} min` : m < 2880 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} dias`;

const TELL = { new: ['O original não muda de lugar nem é apagado.', 'Enquanto os dois existirem, a pasta ocupa mais. Depois de assistir, abra o título e clique em "Excluir originais convertidos".'], swap: [`O original vai para "${REVIEW}", dentro da própria pasta do vídeo, e não é apagado.`, 'O espaço só é liberado quando você excluir os originais, em Duplicatas, "Já separadas no servidor".'] };
const paint = () => { for (const b of document.querySelectorAll('[data-q]')) b.setAttribute('aria-pressed', b.dataset.q === c.me.hq); for (const b of document.querySelectorAll('[data-hw]')) b.setAttribute('aria-pressed', b.dataset.hw === c.me.hw); for (const e of document.querySelectorAll('.hvn_')) e.textContent = `"${convIn(machine())}", dentro da pasta do título.`; if (document.activeElement !== $('mq')) $('mq').value = machine(); $('hvwh').hidden = $('hvwq').hidden = !!now?.again; $('hvw').innerHTML = (now?.again ? [`${now.X.length === 1 ? 'Este vídeo já tem uma versão convertida. A nova vai' : 'As conversões vão'} para a pasta desta máquina, sem trocar nenhuma que já exista. Nada é apagado.`, 'Depois, compare as versões na página do título e escolha qual fica.'] : TELL[c.me.hw]).map(t => `<li>${t}</li>`).join(''); };
export async function open(L, where, only, again, every, mine) {
  if (c.busy()) { c.tell('Espere terminar, ou clique em Parar.'); return; }
  const pick = mine && only && L.length === 1 ? chosen(L[0], only) : null; every ||= !!pick;
  const R = again ? [again] : pick ? pick.X : all(L).filter(x => !only || only.has(x.p)), M = R.filter(x => /\.mkv$/i.test(x.p)), other = R.length - M.length, K = c.me.K ||= {}, old = x => K[x.p] === x.e[1], fresh = M.filter(x => !old(x)), X = again || every || !fresh.length ? M : fresh, vain = M.length - X.length;
  // me.K lembra o que não ficou 10% menor, só para não repetir à toa em um lote. Pedido de novo, converte, e só sai se ficar maior que o original.
  for (const x of X) x.force = !!again || x.again || old(x);
  // já convertidos: os que entram de novo porque foram marcados, ou os que ficaram de fora
  const dup = pick ? X.filter(x => x.again) : [], whole = !again && !pick && L.length === 1 ? only || new Set(L[0].files.map(e => from(L[0], e))) : null, had = whole ? chosen(L[0], whole).X.filter(x => x.again) : [];
  if (!X.length) { if (pick?.out.size) { c.tell([...pick.out.keys()][0]); return; } c.tell(other ? 'Por enquanto, só dá para converter vídeos MKV.' : 'Nenhum vídeo em H.264 aqui.'); return; }
  const can = await able(kind()); if (!can && !c.win) { c.tell('Este navegador ou esta placa de vídeo não grava H.265. Use o Chrome em um computador com placa que grave H.265.'); return; }
  // primeiro os que mais têm a ganhar
  X.sort((a, b) => rate(b) - rate(a) || a.p.localeCompare(b.p, 'pt', { numeric: true })); if (L.length === 1) X.sort((a, b) => a.p.localeCompare(b.p, 'pt', { numeric: true }));
  now = { X, again: !!again?.again || dup.length > 0, tried: X.filter(old).length, more: dup.length && dup.length < X.length ? () => open(L, where, new Set(X.filter(x => !x.again).map(x => x.p)), null, true, true) : had.length ? () => open(L, where, new Set([...M, ...had].map(x => x.p)), null, true, true) : vain ? () => open(L, where, only, null, true) : null }; sane(); paint();
  $('hvp').textContent = `${vids(X.length)} ${where}, ${c.gb(weight(X))}. A placa de vídeo leva mais ou menos ${span(long(X) / 8)}.`;
  $('hvm').hidden = !now.more; $('hvm').textContent = dup.length ? `Deixar de fora ${dup.length === 1 ? 'o que já foi convertido' : `os ${num(dup.length)} já convertidos`}` : had.length ? `Incluir também ${had.length === 1 ? 'o já convertido' : `os ${num(had.length)} já convertidos`}` : `Incluir ${vain === 1 ? 'esse' : `esses ${num(vain)}`} também`; const t_ = now.tried; $('hvo').hidden = !(other || vain || t_ || dup.length || had.length || pick?.out.size); $('hvo').textContent = [dup.length ? `${dup.length === X.length && X.length > 1 ? 'Todos já têm' : `${vids(dup.length)} já ${dup.length === 1 ? 'tem' : 'têm'}`} uma versão convertida e ${dup.length === 1 ? 'vai ser convertido' : 'vão ser convertidos'} de novo, em pasta separada. As versões de antes continuam.` : '', had.length ? `${vids(had.length)} já ${had.length === 1 ? 'tem versão convertida e fica' : 'têm versão convertida e ficam'} de fora.` : '', pick ? [...pick.out].map(([w, n]) => `${vids(n)} ${n === 1 ? 'fica' : 'ficam'} de fora: ${w[0].toLowerCase()}${w.slice(1)}`).join(' ') : '', other ? `${vids(other)} em MP4 ${other === 1 ? 'fica' : 'ficam'} de fora: por enquanto, só MKV.` : '', vain ? `${vids(vain)} já ${vain === 1 ? 'tentado' : 'tentados'} antes, sem ganho, também ${vain === 1 ? 'fica' : 'ficam'} de fora.` : '', t_ ? `${t_ === X.length ? t_ === 1 ? 'Da última vez, este vídeo' : 'Da última vez, estes vídeos' : `${vids(t_)} já ${t_ === 1 ? 'tentado' : 'tentados'} antes`} não ${t_ === 1 ? 'ficou' : 'ficaram'} 10% ${t_ === 1 ? 'menor' : 'menores'}. Agora o site guarda o resultado mesmo com pouca economia. "Menor arquivo" costuma economizar mais.` : ''].filter(Boolean).join(' ');
  $('hvk').textContent = `Cada vídeo é conferido. ${X.every(x => x.force) ? 'Só é descartado se ficar maior que o original.' : 'Se não ficar pelo menos 10% menor, é descartado e o original continua.'}`;
  $('hvf').hidden = !c.win; $('hvy').hidden = !can; $('hv1').hidden = !can || X.length < 2; $('hvy').textContent = X.length === 1 ? 'Converter' : `Converter ${num(X.length)}`; $('hvd').showModal(); $('hvn').focus();
}
$('mqf').onsubmit = e => e.preventDefault();
$('mq').onchange = e => { const v = tidyName(e.target.value); if (v && v !== c.name) c.me.mq = v; else delete c.me.mq; e.target.value = machine(); c.keep(); paint(); };
$('hvm').onclick = () => { const f = now?.more; $('hvd').close(); f?.(); };
$('hvn').onclick = () => $('hvd').close();
$('hvd').onclick = $('ajc').onclick = e => { const d = e.target.closest('[data-q],[data-hw]')?.dataset; if (!d) return; if (d.q) c.me.hq = d.q; else c.me.hw = d.hw; c.keep(); paint(); };
$('hvf').onclick = () => { $('hvd').close(); c.native(now.X); };
$('hv1').onclick = () => { $('hvd').close(); go(now.X.slice(0, 1)); };
$('hvy').onclick = () => { $('hvd').close(); go(now.X); };

/* ---------- painel: o que está acontecendo agora ---------- */
// S: { X: [{ x, st, mb, why }], n, k, fps, rate, left, total, t0, t1, out, stage, swap, q, skip, end }
let S = null, drawn = 0, shot = 0, sig = '';
export const active = p => !!S && !S.end && S.X.some(j => j.x.p === p && ['now', 'wait'].includes(j.st));
// uma imagem do ponto em que está, só com o painel aberto
function peek(f) { const t = performance.now(); if (!$('cvd').open || t - shot < 1500) return; shot = t; const v = $('cvi'), w = 480, h = Math.round(w * f.displayHeight / f.displayWidth); if (v.width !== w || v.height !== h) { v.width = w; v.height = h; } try { v.getContext('2d').drawImage(f, 0, 0, w, h); v.hidden = false; } catch { /* sem prévia */ } }
const clock = m => m < 1 ? `${Math.max(1, Math.round(m * 60))} s` : m < 60 ? `${Math.floor(m)} min${m < 10 ? ` ${Math.round(m % 1 * 60)} s` : ''}` : `${Math.floor(m / 60)} h ${Math.round(m % 60)} min`, size = mb => mb < 1000 ? `${num(Math.round(mb))} MB` : `${(mb / 1000).toFixed(2).replace('.', ',')} GB`, LEVELS = { alta: 'Alta', media: 'Equilibrada', menor: 'Menor arquivo' };
const STATE = { wait: 'Na fila', now: 'Convertendo', ok: 'Pronto', vain: 'Não ficou menor', bad: 'Não deu certo', skip: 'Pulado' };
export function panel() { if (!S) return; sig = ''; drawn = 0; show(); if (!$('cvd').open) $('cvd').showModal(); $('cvd').scrollTop = 0; }
// o que foi tirado da fila não conta
const turn_ = () => ({ n: S.X.slice(0, S.n + 1).filter(z => z.st !== 'skip').length, of: S.X.filter(z => z.st !== 'skip').length });
function show() {
  const t = performance.now(); if (!$('cvd').open && drawn || t - drawn < 250 && !S.end) return; drawn = t; const { E } = c, j = S.X[S.n], x = j?.x, ok = S.X.filter(z => z.st === 'ok'), was = ok.reduce((a, z) => a + z.x.e[1], 0), is = ok.reduce((a, z) => a + z.mb, 0);
  $('cvn').textContent = S.end ? S.stop ? 'Conversão parada' : 'Conversão terminada' : turn_().of > 1 ? `Convertendo ${num(turn_().n)} de ${num(turn_().of)}` : 'Convertendo';
  $('cvnow').hidden = S.end; $('cvstop').hidden = S.end; $('cvskip').hidden = S.end || !S.X.slice(S.n + 1).some(z => z.st === 'wait');
  if (!S.end && x) {
    const mb = S.out / 1e6, guess = S.k > .04 && mb ? mb / Math.min(1, S.k / .97) : 0, e = x.e, L = [
      ['Velocidade', S.fps ? `${num(S.fps)} quadros por segundo${S.rate ? `, ${S.rate.toFixed(1).replace('.', ',')}x a velocidade de assistir` : ''}` : 'medindo…'],
      ['Falta neste vídeo', S.left > 0 ? clock(S.left) : 'calculando…'], ...(turn_().of > 1 ? [['Falta no total', S.total > 0 ? clock(S.total) : 'calculando…']] : []), ['Já passou', clock((Date.now() - S.t1) / 60000)],
      ['Tamanho original', size(e[1])], ['Gravado até agora', mb ? size(mb) : '…'], ['Deve ficar com', guess ? `cerca de ${size(guess)}${guess < e[1] ? `, ${Math.round((1 - guess / e[1]) * 100)}% menor` : ''}` : 'calculando…'],
      ['Imagem', `H.264 para H.265${e[3] ? `, continua em ${c.RES[e[3]]}` : ''}`], ['Áudios e legendas', 'copiados sem mudar'], ['Qualidade', LEVELS[S.q] || S.q], ['O novo vai para', S.swap ? dirOf(x.p) || 'a pasta principal' : dirOf(spot(x))], ['O original', S.swap ? `vai para "${REVIEW}", na mesma pasta` : 'não muda de lugar']];
    $('cvf').textContent = base(x.p); $('cvs').textContent = S.stage; $('cvp').textContent = `${Math.round(S.k * 100)}%`; $('cvb').value = S.k; $('cvl').innerHTML = L.map(([a, b]) => `<div><dt>${a}</dt><dd>${E(b)}</dd></div>`).join('');
  }
  const pc = !$('use').hidden && !S.end; $('cvpc').hidden = !pc; $('cvu').hidden = pc || S.end; if (pc) $('cvpc').innerHTML = $('usel').innerHTML;
  $('cvt').textContent = ok.length ? `${vids(ok.length)} ${ok.length === 1 ? 'pronto' : 'prontos'}: de ${size(was)} para ${size(is)}, ${size(was - is)} a menos.` : S.end ? 'Nenhum vídeo foi convertido.' : ''; $('cvt').hidden = !$('cvt').textContent;
  const s = S.X.map(z => z.st).join() + S.end; if (s === sig) return; sig = s; $('cvq').hidden = S.X.length < 2 && !S.end;
  // a fila longa mostra o que está perto do atual
  const from_ = S.end ? 0 : Math.max(0, S.n - 3), Q = S.X.slice(from_, from_ + 40); $('cvq').innerHTML = `<h3>${S.end ? 'O que foi feito' : 'Fila'} <small>${num(S.end ? S.X.length : turn_().of)}</small></h3>${from_ ? `<p class="sub">Antes destes, ${vids(from_)}.</p>` : ''}${Q.map((z, n) => `<div class="cp cv-${z.st}"><div><b>${E(base(z.x.p))}</b><span>${z.st === 'ok' ? `${size(z.x.e[1])} para <b class="okt">${size(z.mb)}</b>` : size(z.x.e[1])}${z.why ? `. ${E(z.why)}` : ''}</span></div><em>${STATE[z.st]}</em>${z.st === 'wait' && !S.end ? `<button data-cvx="${from_ + n}" aria-label="Tirar da fila">Tirar</button>` : ''}</div>`).join('')}${S.X.length > from_ + 40 ? `<p class="sub">E mais ${num(S.X.length - from_ - 40)}.</p>` : ''}`;
}
$('cvz').onclick = () => $('cvd').close();
$('cvstop').onclick = () => { $('stop').click(); $('cvs').textContent = 'Parando…'; };
$('cvskip').onclick = () => { if (S && !S.end) { S.skip = true; S.stage = $('cvs').textContent = 'Pulando este vídeo…'; } };
$('cvq').onclick = e => { const k = e.target.dataset.cvx; if (k === undefined || !S || S.X[k]?.st !== 'wait') return; S.X[k].st = 'skip'; drawn = 0; show(); };

async function make(x, file, h, on) {
  let r;
  // a placa pode falhar uma vez, por exemplo quando o driver reinicia: vale tentar de novo do começo
  for (let k = 0; ; k++) { const w = await h.createWritable(); try { r = await convert(file, w, { level: LEVEL[c.me.hq], kind: kind(), limit: x.force ? 1.25 : KEEP, stop: () => c.stopped() || S?.skip, peek, on: (k, n, b) => on(k * .97, n, b) }); await w.close(); break; } catch (e) { await w.abort().catch(() => {}); if (!e.gpu || k || c.stopped()) throw e; console.warn(e.cause || e); if (S) S.stage = 'A placa falhou. Tentando de novo'; await new Promise(ok => setTimeout(ok, 3000)); } }
  const g = await h.getFile(); if (S) { S.stage = 'Conferindo o vídeo novo'; S.out = g.size; } await verify(g, r, file, k => on(.97 + k * .03));
  if (g.size > file.size * (x.force ? 1 : KEEP)) throw Object.assign(oops('não ficaria menor'), { vain: true }); return Math.round(g.size / 1e6);
}
const source = async (F, { p, e }) => {
  const f = await F.file(p); if (!f) throw oops(barred(p) ? HIDE : 'não foi encontrado na pasta');
  const file = await f.h.getFile(); if (Math.round(file.size / 1e6) !== e[1]) throw oops('mudou desde a última leitura'); return [f, file];
};
// Um vídeo na pasta nova. O original nem é tocado.
async function beside(root, F, x, on) {
  const [, file] = await source(F, x); let to = spot(x), t = await F.file(to);
  // já há uma versão desta máquina: a nova vai para outra pasta, e a de antes fica
  if (!x.i.loose) for (x.k = 1; t && (await t.h.getFile()).size; t = await F.file(to)) { if (++x.k > 20) throw oops('já existem versões demais deste vídeo'); to = spot(x); }
  // um arquivo vazio é sobra de uma conversão que parou no meio
  if (t) { if ((await t.h.getFile()).size) throw oops(`já existe um arquivo com esse nome em "${base(dirOf(to))}"`); await t.up.removeEntry(t.name); }
  c.note({ src: x.p, mb: x.e[1], outs: [to] }); const m = await F.make(dirOf(to)), name = base(to); let mb;
  try { mb = await make(x, file, await m.dir.getFileHandle(name, { create: true }), on); } catch (e) { await m.dir.removeEntry(name).then(() => c.note(), () => {}); await F.tidy(m.made); throw e; }
  c.note();
  const at = m.at + '/' + name, stem = x.p.replace(VIDEO, ''), S = (c.cat().extra || []).filter(p => isSub(p) && dirOf(p) === dirOf(x.p) && p.startsWith(stem) && !/^[\p{L}\d]/u.test(p.slice(stem.length)));
  const subs = S.length ? (await duplicate(root, root, S.map(p => ({ from: p, to: at.replace(VIDEO, '') + p.slice(stem.length) })))).ok.map(o => o[1]) : [];
  return { kept: x.p, at, mb, subs };
}
// Um vídeo no lugar do original: grava ao lado, confere, separa o original e só então põe o novo no lugar dele.
export async function trade(root, F, x, tail, maker) {
  const { p, e } = x, [f, file] = await source(F, x);
  const name = base(p).replace(/\.mkv$/i, '') + tail, tmp = dirOf(p) ? dirOf(p) + '/' + name : name, d = f.up; const spot_ = near_(dirOf(legal(p)), base(legal(p))); let out = spot_;
  // já há um guardado com esse nome, de um corte anterior: os dois ficam
  for (let k = 2; await F.file(out); k++) { if (k > 20) throw oops(`já existe um arquivo com esse nome em "${REVIEW}"`); out = `${spot_.replace(VIDEO, '')} (${k})${p.match(VIDEO)[0]}`; }
  const drop = () => d.removeEntry(name).then(() => c.note(), e => { if (e.name === 'NotFoundError') c.note(); }); await drop(); c.note({ p, out, tmp, mb: e[1] });
  let r = null; try { r = await maker(file, await d.getFileHandle(name, { create: true })); } catch (err) { await drop(); throw err; }
  const mb = r.mb, a = await relocate(root, [{ from: p, to: out, mb: e[1] }]);
  if (!a.ok.length) { if (!a.doubt) await drop(); throw Object.assign(oops(a.bad[0]?.[1] || 'o original não pôde ser separado, então nada mudou'), { doubt: a.doubt }); }
  const b = await relocate(root, [{ from: tmp, to: p, mb }]);
  if (!b.ok.length) {
    // o novo não entrou no lugar: o original volta
    const z = await relocate(root, [{ from: a.ok[0][1], to: p, mb: e[1] }]); if (z.ok.length) await drop();
    throw Object.assign(oops(z.ok.length ? 'o vídeo novo não pôde entrar no lugar, então o original voltou' : `o original ficou em "${REVIEW}"`), { doubt: !z.ok.length || b.doubt });
  }
  c.note(); return { ...r, kept: a.ok[0][1], at: p };
}
const one = (root, F, x, on) => trade(root, F, x, TMP, async (file, h) => ({ mb: await make(x, file, h, on) }));

async function go(X) {
  const root = await c.reach('readwrite'), swap = c.me.hw === 'swap' && !X.some(x => x.again); if (!root) return;
  c.begin('converter'); const F = folder(root), t0 = Date.now(), bad = [], done = []; let past = 0, row = 0, vain = 0, doubt = false, denied = false, full = false, before = 0, after = 0;
  const dark = lamp(); S = { X: X.map(x => ({ x, st: 'wait' })), n: 0, k: 0, fps: 0, rate: 0, left: 0, total: 0, t0, t1: t0, out: 0, stage: '', swap, q: c.me.hq, skip: false, end: false }; $('cvi').hidden = true; drawn = 0; sig = '';
  try {
    for (let n = 0; n < X.length && !c.stopped() && !full && !doubt; n++) {
      if (S.X[n].st === 'skip') continue;
      const x = X[n], w = length(x), R = []; Object.assign(S, { n, k: 0, fps: 0, left: 0, out: 0, t1: Date.now(), stage: 'Abrindo o vídeo', skip: false }); S.X[n].st = 'now';
      const on = (k, f, b) => { const sum = long(X.filter((_, j) => S.X[j].st !== 'skip')), q = past + k * w, left = q > .3 ? (Date.now() - t0) / q * (sum - q) / 60000 : 0; 
        // média dos últimos segundos, para o número não ficar pulando
        const at = Date.now(); if (f) { R.push([at, f]); while (R.length > 2 && at - R[0][0] > 5000) R.shift(); } const ms = R.length > 1 ? at - R[0][0] : 0, fps = f && ms > 900 ? Math.round((f - R[0][1]) / ms * 1000) : 0;
        if (b) { S.out = b; S.stage = 'Convertendo a imagem'; } const own = (Date.now() - S.t1) / 60000; Object.assign(S, { k, fps: fps || S.fps, rate: q > .3 ? q * 60000 / (Date.now() - t0) : 0, left: k > .02 ? own / k * (1 - k) : 0, total: left }); show();
        c.say(`Convertendo ${turn_().of > 1 ? `${num(turn_().n)} de ${num(turn_().of)}: ` : ''}${base(x.p)}, ${Math.round(k * 100)}%${fps ? `, ${num(fps)} FPS` : ''}${left > .5 ? `. Faltam uns ${span(left)}` : ''}${q > .3 ? `. ${(q * 60000 / (Date.now() - t0)).toFixed(1).replace('.', ',')}x a velocidade de assistir` : ''}${before ? `. ${c.gb(before - after)} a menos até aqui` : ''}`, q / sum, true, { h: turn_().of > 1 ? `Convertendo ${num(turn_().n)} de ${num(turn_().of)}` : 'Convertendo', f: base(x.p), m: [left > .5 ? `${span(left) === "1 min" ? "Falta" : "Faltam"} ${span(left)}` : '', turn_().of > 1 ? `este vídeo em ${Math.round(k * 100)}%` : '', fps ? `${num(fps)} FPS` : '', before - after > 0 ? `${c.gb(before - after)} a menos` : ''] }); }; on(0);
      try {
        const r = await (swap ? one : beside)(root, F, x, on), was = x.e[1]; before += was; after += r.mb; if (c.me.K?.[x.p]) { delete c.me.K[x.p]; c.keep(); } S.X[n].st = 'ok'; S.X[n].mb = r.mb; done.push([r.at, r.kept]); row = 0;
        if (swap) c.swap(x, r.kept, r.mb); else c.add(x, r);
      } catch (e) {
        if (e.message === 'parado') { S.X[n].st = S.skip && !c.stopped() ? 'skip' : 'wait'; if (S.X[n].st === 'skip' && !c.half()) continue; break; }
        S.X[n].st = e.vain ? 'vain' : 'bad'; if (!e.vain) S.X[n].why = e.mkv ? e.message : why(e);
        if (e.vain) { vain++; (c.me.K ||= {})[x.p] = x.e[1]; c.keep(); } else { if (!e.mkv && !e.said) console.error(e); if (e.cause) console.error(e.cause); bad.push(e.mkv ? e.message : why(e)); denied ||= stopped(e); doubt ||= !!e.doubt || c.half(); full = e.name === 'QuotaExceededError'; if (!e.skip && ++row >= (stopped(e) ? 2 : 4)) break; }
      }
      past += w;
    }
  } finally { dark(); S.end = true; S.stop = c.stopped(); S.skip = false; c.end(doubt); show(); }
  if (done.length) c.fresh(); const n = done.length, left = S.X.filter(z => ['wait', 'now'].includes(z.st)).length;
  c.tell((n ? `${vids(n)} em H.265: de ${c.gb(before)} para ${c.gb(after)}. ${swap ? `${n === 1 ? 'O original está' : 'Os originais estão'} em "${REVIEW}". Compare na página do título, em "Para comparar", e escolha qual fica.` : `${n === 1 ? 'Está' : 'Estão'} na pasta "${base(done[0][0].split('/').find(s => convOf(s + '/')) || dirOf(done[0][0]))}", e ${n === 1 ? 'o original continua' : 'os originais continuam'} no lugar.`} ` : 'Nenhum vídeo foi convertido. ')
    + (vain === 1 && X.length === 1 ? `O vídeo ${X[0].force ? 'ficaria maior que o original' : 'não ficaria 10% menor'} nesta qualidade, então o original continua como estava. Para economizar mais, escolha "Menor arquivo" e converta de novo. ` : vain ? `${vids(vain)} não ${vain === 1 ? 'ficaria' : 'ficariam'} bem ${vain === 1 ? 'menor, então ficou como estava' : 'menores, então ficaram como estavam'}. ` : '') + (bad.length ? `${num(bad.length)} não ${bad.length === 1 ? 'deu' : 'deram'} certo: ${[...new Set(bad)].join('; ')}. ` : '') + (left > 0 && (n || c.stopped()) ? `Faltaram ${num(left)}: abra de novo para continuar. ` : '') + (denied ? 'Confira se o seu usuário pode gravar nessa pasta de rede.' : ''));
  // a nota sai logo depois, se a pessoa pediu
  if (n && c.me.qa && !c.stopped() && !doubt) { if ($('cvd').open) $('cvd').close(); await c.rate(done); return; }
  if (n === 1 && !$('cvd').open) c.both(done[0][0], done[0][1]);
}
