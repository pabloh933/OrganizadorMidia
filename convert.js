// Converter para H.265: escolha, fila, troca segura do arquivo e aviso. A conversão em si está em hevc.js.
import { KIND, LEVEL, able, convert, verify } from './hevc.js';
import { HIDE, folder, oops, relocate, stopped, why } from './disk.js';
import { VIDEO, barred, cleanName, episodeOf, legal } from './names.js';
import { duplicate } from './backup.js';
import { lamp } from './mend.js';
import { isSub } from './clean.js';
import { CONV, aside, beside as near_, from, origin, pairs, REVIEW } from './tree.js';

const $ = i => document.getElementById(i), num = n => n.toLocaleString('pt-BR'), vids = n => `${num(n)} ${n === 1 ? 'vídeo' : 'vídeos'}`, base = p => p.split('/').pop(), dirOf = p => p.slice(0, Math.max(0, p.lastIndexOf('/')));
let c = null, now = null; export const TMP = ' (convertendo).mkv', KEEP = .9;
// só para os testes: o Chrome sem placa de vídeo não grava H.265
const kind = () => KIND[new URLSearchParams(location.search).get('teste') === 'avc' && location.hostname === 'localhost' ? 'avc' : 'hevc'];
export const setup = x => { c = x; sane(); paint(); };
const sane = () => { if (!LEVEL[c.me.hq]) c.me.hq = 'media'; if (!TELL[c.me.hw]) c.me.hw = 'new'; };
// só os que ainda não têm um convertido ao lado
const all = L => L.flatMap(i => { const had = new Set(pairs(i).map(x => x[0])); return i.files.filter(e => e[2] === 4 && !had.has(e)).map(e => ({ i, e, p: from(i, e) })); });
// onde fica o convertido: em uma pasta dentro do título, ou, para vídeo solto, em uma pasta com o nome dele
const spot = ({ i, e, p }) => i.loose ? `${dirOf(p) ? dirOf(p) + '/' : ''}${legal(base(p).replace(VIDEO, ''))} - H265/${legal(base(p))}` : `${i.id}/${CONV}/${legal(e[0])}`;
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
    at ||= new Map(i.files.filter(e => !e[0].startsWith(CONV + '/')).map(e => [from(i, e), e])); let p = link ? link.to : [...at.keys()].find(q => legal(q) === rel);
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
const paint = () => { for (const b of document.querySelectorAll('[data-q]')) b.setAttribute('aria-pressed', b.dataset.q === c.me.hq); for (const b of document.querySelectorAll('[data-hw]')) b.setAttribute('aria-pressed', b.dataset.hw === c.me.hw); $('hvw').innerHTML = TELL[c.me.hw].map(t => `<li>${t}</li>`).join(''); };
export async function open(L, where, only) {
  if (c.busy()) { c.tell('Espere terminar, ou clique em Parar.'); return; }
  const R = all(L).filter(x => !only || only.has(x.p)), M = R.filter(x => /\.mkv$/i.test(x.p)), other = R.length - M.length, K = c.me.K ||= {}, X = M.filter(x => K[x.p] !== x.e[1]), vain = M.length - X.length;
  if (!X.length) { c.tell(vain ? `Já tentei ${vain === 1 ? 'este vídeo' : `estes ${num(vain)} vídeos`}, e o H.265 não ficou bem menor.` : other ? 'Por enquanto, só dá para converter vídeos MKV.' : 'Nenhum vídeo em H.264 aqui.'); return; }
  if (!await able(kind())) { c.tell('Este navegador ou esta placa de vídeo não grava H.265. Use o Chrome em um computador com placa que grave H.265.'); return; }
  // primeiro os que mais têm a ganhar
  X.sort((a, b) => rate(b) - rate(a) || a.p.localeCompare(b.p, 'pt', { numeric: true })); if (L.length === 1) X.sort((a, b) => a.p.localeCompare(b.p, 'pt', { numeric: true }));
  now = { X }; sane(); paint();
  $('hvp').textContent = `${vids(X.length)} ${where}, ${c.gb(weight(X))}. A placa de vídeo leva mais ou menos ${span(long(X) / 8)}.`;
  $('hvo').hidden = !(other || vain); $('hvo').textContent = [other ? `${vids(other)} em MP4 ${other === 1 ? 'fica' : 'ficam'} de fora: por enquanto, só MKV.` : '', vain ? `${vids(vain)} já ${vain === 1 ? 'tentado' : 'tentados'} antes, sem ganho, também ${vain === 1 ? 'fica' : 'ficam'} de fora.` : ''].filter(Boolean).join(' ');
  $('hv1').hidden = X.length < 2; $('hvy').textContent = X.length === 1 ? 'Converter' : `Converter ${num(X.length)}`; $('hvd').showModal(); $('hvn').focus();
}
$('hvn').onclick = () => $('hvd').close();
$('hvd').onclick = $('ajc').onclick = e => { const d = e.target.closest('[data-q],[data-hw]')?.dataset; if (!d) return; if (d.q) c.me.hq = d.q; else c.me.hw = d.hw; c.keep(); paint(); };
$('hv1').onclick = () => { $('hvd').close(); go(now.X.slice(0, 1)); };
$('hvy').onclick = () => { $('hvd').close(); go(now.X); };

async function make(x, file, h, on) {
  let r;
  // a placa pode falhar uma vez, por exemplo quando o driver reinicia: vale tentar de novo do começo
  for (let k = 0; ; k++) { const w = await h.createWritable(); try { r = await convert(file, w, { level: LEVEL[c.me.hq], kind: kind(), limit: KEEP, stop: c.stopped, on: (k, n) => on(k * .97, n) }); await w.close(); break; } catch (e) { await w.abort().catch(() => {}); if (!e.gpu || k || c.stopped()) throw e; console.warn(e.cause || e); await new Promise(ok => setTimeout(ok, 3000)); } }
  const g = await h.getFile(); await verify(g, r, file, k => on(.97 + k * .03));
  if (g.size > file.size * KEEP) throw Object.assign(oops('não ficaria menor'), { vain: true }); return Math.round(g.size / 1e6);
}
const source = async (F, { p, e }) => {
  const f = await F.file(p); if (!f) throw oops(barred(p) ? HIDE : 'não foi encontrado na pasta');
  const file = await f.h.getFile(); if (Math.round(file.size / 1e6) !== e[1]) throw oops('mudou desde a última leitura'); return [f, file];
};
// Um vídeo na pasta nova. O original nem é tocado.
async function beside(root, F, x, on) {
  const [, file] = await source(F, x), to = spot(x), t = await F.file(to);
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
  const root = await c.reach('readwrite'), swap = c.me.hw === 'swap'; if (!root) return;
  c.begin('converter'); const F = folder(root), t0 = Date.now(), sum = long(X), bad = [], done = []; let past = 0, row = 0, vain = 0, doubt = false, denied = false, full = false, before = 0, after = 0;
  const dark = lamp();
  try {
    for (let n = 0; n < X.length && !c.stopped() && !full && !doubt; n++) {
      const x = X[n], w = length(x), R = [], on = (k, f) => { const q = past + k * w, left = q > .3 ? (Date.now() - t0) / q * (sum - q) / 60000 : 0; 
        // média dos últimos segundos, para o número não ficar pulando
        const at = Date.now(); if (f) { R.push([at, f]); while (R.length > 2 && at - R[0][0] > 5000) R.shift(); } const ms = R.length > 1 ? at - R[0][0] : 0, fps = f && ms > 900 ? Math.round((f - R[0][1]) / ms * 1000) : 0;
        c.say(`Convertendo ${num(n + 1)} de ${num(X.length)}: ${base(x.p)}, ${Math.round(k * 100)}%${fps ? `, ${num(fps)} FPS` : ''}${left > .5 ? `. Faltam uns ${span(left)}` : ''}${q > .3 ? `. ${(q * 60000 / (Date.now() - t0)).toFixed(1).replace('.', ',')}x a velocidade de assistir` : ''}${before ? `. ${c.gb(before - after)} a menos até aqui` : ''}`, q / sum, true); }; on(0);
      try {
        const r = await (swap ? one : beside)(root, F, x, on), was = x.e[1]; before += was; after += r.mb; done.push([r.at, r.kept]); row = 0;
        if (swap) c.swap(x, r.kept, r.mb); else c.add(x, r);
      } catch (e) {
        if (e.message === 'parado') break;
        if (e.vain) { vain++; c.me.K[x.p] = x.e[1]; c.keep(); } else { if (!e.mkv && !e.said) console.error(e); if (e.cause) console.error(e.cause); bad.push(e.mkv ? e.message : why(e)); denied ||= stopped(e); doubt ||= !!e.doubt || c.half(); full = e.name === 'QuotaExceededError'; if (!e.skip && ++row >= (stopped(e) ? 2 : 4)) break; }
      }
      past += w;
    }
  } finally { dark(); c.end(doubt); }
  if (done.length) c.fresh(); const n = done.length, left = X.length - n - vain - bad.length;
  c.tell((n ? `${vids(n)} em H.265: de ${c.gb(before)} para ${c.gb(after)}. ${swap ? `${n === 1 ? 'O original está' : 'Os originais estão'} em "${REVIEW}". Compare na página do título, em "Para comparar", e escolha qual fica.` : `${n === 1 ? 'Está' : 'Estão'} na pasta "${base(dirOf(done[0][0]).split('/').includes(CONV) ? CONV : dirOf(done[0][0]))}", e ${n === 1 ? 'o original continua' : 'os originais continuam'} no lugar.`} ` : 'Nenhum vídeo foi convertido. ')
    + (vain ? `${vids(vain)} não ${vain === 1 ? 'ficaria' : 'ficariam'} bem ${vain === 1 ? 'menor, então ficou como estava' : 'menores, então ficaram como estavam'}. ` : '') + (bad.length ? `${num(bad.length)} não ${bad.length === 1 ? 'deu' : 'deram'} certo: ${[...new Set(bad)].join('; ')}. ` : '') + (left > 0 && (n || c.stopped()) ? `Faltaram ${num(left)}: abra de novo para continuar. ` : '') + (denied ? 'Confira se o seu usuário pode gravar nessa pasta de rede.' : ''));
  if (n === 1) c.both(done[0][0], done[0][1]);
}
