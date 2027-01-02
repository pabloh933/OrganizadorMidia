// Ficha de um vídeo: imagem, dados e tudo o que dá para fazer com ele em um lugar só.
import { act as icon_, dress, icon } from './icons.js';
import { episodeOf, epTitle } from './names.js';
import { from } from './tree.js';
import { tracks } from './media.js';

const $ = i => document.getElementById(i), base = p => p.split('/').pop(), dirOf = p => p.slice(0, Math.max(0, p.lastIndexOf('/'))), MKV = /\.mkv$/i, bare = p => base(p).replace(/\.\w+$/, ''), clean = v => v.replace(/[/\\:*?"<>|]/g, '').trim();
const LANG = { por: 'Português', pt: 'Português', pob: 'Português', 'pt-br': 'Português', eng: 'Inglês', en: 'Inglês', 'en-us': 'Inglês', spa: 'Espanhol', es: 'Espanhol', jpn: 'Japonês', ja: 'Japonês', fre: 'Francês', fra: 'Francês', ita: 'Italiano', ger: 'Alemão', deu: 'Alemão' };
let c = null, now = null, turn = 0; const memo = new Map();
export const setup = x => { c = x; };
const row = p => { for (const i of c.items()) for (const e of i.files) if (from(i, e) === p) return { i, e, p }; return null; };
// os vizinhos são os vídeos da mesma pasta
const near = x => { const d = dirOf(x.p); return x.i.files.map(e => from(x.i, e)).filter(p => dirOf(p) === d).sort((a, b) => a.localeCompare(b, 'pt', { numeric: true })); };

export function open(p) { const x = row(p); if (!x) return; now = x; $('epm').textContent = ''; draw(); if (!$('epi').open) $('epi').showModal(); $('epi').scrollTop = 0; look(x); }
export const showing = () => $('epi').open;
function draw() {
  const { E } = c, { i, e, p } = now, L = near(now), at = L.indexOf(p), q = i.c === 'F' ? null : episodeOf(e[0]), r = c.R()[p] || {}, F = c.F()[p], mkv = MKV.test(p), D = c.duo(i), own = D.filter(z => z[0].p === p || z[1].p === p), twin = own[0], to = c.dest(i, p);
  $('ept').textContent = q ? `Temporada ${r.s ?? q.s}, episódio ${r.e ?? q.e.join(' e ')}` : c.cur(i).n; $('epn').textContent = base(p);
  $('epc').textContent = `${at + 1} de ${L.length}`; $('epa').disabled = at < 1; $('epz').disabled = at > L.length - 2; $('epnav').hidden = L.length < 2;
  $('epd').innerHTML = [['Imagem', `<b class="k${c.cls(e[2])}">${c.CODEC[e[2]]}</b>${e[3] ? `, ${c.RES[e[3]]}` : ''}`], ['Tamanho', `${c.mb(e[1])}${e[4] ? `, ${Math.round(e[1] / e[4])} MB por minuto` : ''}`], ['Duração', e[4] ? `${e[4]} min` : 'não informada'], ...(q => q ? [['Qualidade', q]] : [])(c.quality.sheet(p, e)), ['Áudios', '<span id="epau">…</span>'], ['Legendas', '<span id="epsu">…</span>'], ['Adicionado', e[6] ? c.day(e[6]) : 'não informado'], ['Pasta', E(dirOf(p))]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).map((h, k, L) => k < L.length - 2 ? h : `<x-t>${h}</x-t>`).join('');
  const A = [], add = (k, t, s, why) => A.push(`<button data-act="${k}" ${why ? 'disabled' : ''}><i class="it_">${icon_(k)}</i><b>${t}</b><span>${why || s}</span></button>`);
  if (twin) { const [a, b] = twin; add('face', 'Comparar', `O novo e o original lado a lado${b.k === 'intro' ? ', perto de onde a intro saiu' : ''}.`); if (c.quality.fit([twin]).length) add('rate', c.quality.of(b.p, b.e) ? 'Medir a qualidade de novo' : 'Medir a qualidade', 'Compara com o original e diz quanto a imagem perdeu.'); if (own.length > 1) add('title', `Escolher entre ${own.length} versões`, 'Abre o título, em "Para comparar".'); else { add('win', 'Ficar com o novo', `Exclui o original, de ${c.mb(a.e[1])}.`); add('lose', 'Ficar com o original', `Exclui o novo, de ${c.mb(b.e[1])}.`); } }
  if (!c.quality.of(p, e) && c.quality.can(e)) add('grade', e[7] > 0 ? 'Analisar a qualidade de novo' : 'Analisar a qualidade', 'Lê no arquivo quanto ele foi comprimido. Leva poucos segundos.');
  const R = c.redo(i, p, D); add('hevc', R.n || twin && !twin[0].held ? 'Converter de novo' : 'Converter para H.265', R.n ? 'Usa o original e guarda em outra pasta. Nada é apagado.' : 'Diminui o tamanho, com pouca perda de qualidade.', R.why);
  add('vin', 'Tirar intro', L.length > 1 ? 'Marca neste e procura nos outros da pasta, se quiser.' : 'Marca o começo e o fim da vinheta ou abertura.', mkv ? '' : 'Por enquanto, só MKV.');
  if (i.c !== 'F') add('cut', 'Dividir em episódios', 'Quando há dois ou mais no mesmo arquivo.', mkv ? '' : 'Por enquanto, só MKV.');
  if (c.notes(i, new Set([p]))) add('msg', 'Tirar mensagem do início', 'O texto que o VLC mostra quando o vídeo começa.');
  $('epx').innerHTML = A.join('');
  const f = (k, l, v, w) => `<label class="${w || ''}">${l}<input data-r="${k}" value="${E(v)}" ${w ? '' : 'inputmode="numeric"'} autocomplete="off"></label>`;
  $('epf').innerHTML = (q ? f('s', 'Temporada', r.s ?? q.s) + f('e', 'Episódio', r.e ?? q.e[0]) + f('t', 'Título do episódio', r.t || epTitle(q.t), 'wide') : '') + f('n', 'Nome do arquivo', bare(to), 'wide');
  $('epo').innerHTML = F === 'dup' || F === 'rev' ? `Marcado: vai para "${F === 'dup' ? 'Duplicatas' : 'Para revisar'}" quando você organizar.` : to !== p ? `Ao organizar, fica: <b>${E(to)}</b>` : 'O nome e o lugar já estão certos.';
  $('eporig').hidden = !c.R()[p];
  for (const b of $('epk').querySelectorAll('[data-mk]')) b.setAttribute('aria-pressed', (F || '') === b.dataset.mk);
}
// imagem e faixas saem do próprio arquivo. Sem permissão de leitura, a ficha abre do mesmo jeito.
async function look(x) {
  const me = ++turn, live = () => me === turn && $('epi').open, put = m => { if (!live()) return; $('epi').querySelector('#epp').innerHTML = `${m.pic ? `<img alt="Quadro do vídeo" src="${m.pic}">` : '<span></span>'}<button data-act="see" class="pri">${icon_('see')}Assistir</button>`; if (m.au !== undefined) { $('epau').textContent = m.au; $('epsu').textContent = m.su; } };
  const key = x.p + x.e[1], old = memo.get(key); put(old || {}); if (old) return; const m = {};
  const f = await c.peek(x.p).catch(() => null); if (!live()) return; if (!f) { m.au = m.su = 'abra a pasta para ver'; put(m); return; }
  try {
    const T = MKV.test(x.p) ? await tracks(f) : null, names = L => L.map(z => LANG[(z.lang || '').toLowerCase()] || (z.lang && z.lang !== 'und' ? z.lang : 'sem idioma')), say = L => { const n = new Map(); for (const z of L) n.set(z, (n.get(z) || 0) + 1); return [...n].map(([z, k]) => k > 1 ? `${z} (${k})` : z).join(', '); };
    const near_ = c.subs(x.p); m.au = T ? say(names(T.audio)) || 'nenhum' : 'não informado'; m.su = [T && T.subs.length ? say(names(T.subs)) : '', near_ ? `${near_} em arquivo separado` : ''].filter(Boolean).join(', ') || (T ? 'nenhuma' : 'não informado');
  } catch { m.au = m.su = 'não consegui ler'; }
  put(m);
  try { const M = await import('mediabunny'), t = await new M.Input({ source: new M.BlobSource(f), formats: M.ALL_FORMATS }).getPrimaryVideoTrack(); if (t && await t.canDecode()) { const w = await new M.CanvasSink(t, { width: 480 }).getCanvas((x.e[4] || 4) * 60 * .3); if (w) m.pic = w.canvas.toDataURL('image/jpeg', .75); } } catch { /* sem imagem */ }
  memo.set(key, m); if (memo.size > 60) memo.delete(memo.keys().next().value); put(m);
}
dress($('epi'), '.epb button'); $('eporig').insertAdjacentHTML('afterbegin', icon('back')); $('epnm').querySelector('summary').insertAdjacentHTML('afterbegin', icon('pen'));
const step = n => { const L = near(now), p = L[L.indexOf(now.p) + n]; if (p) open(p); };
const shut = () => $('epi').close();
$('epa').onclick = () => step(-1); $('epz').onclick = () => step(1); $('epq').onclick = shut;
$('epi').onclose = () => { turn++; c.closed(); };
$('epi').addEventListener('keydown', e => { if (e.target.matches('input')) return; if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
$('epi').addEventListener('click', e => {
  if (e.target === $('epi')) { const r = $('epi').getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) shut(); return; }
  const b = e.target.closest('button'), d = b?.dataset; if (!d) return; const { i, p } = now, one = new Set([p]);
  if (d.mk !== undefined) { c.mark([[p, d.mk || undefined]]); draw(); return; }
  if (b.id === 'eporig') { c.change([['R', p, undefined]]); draw(); return; }
  if (!d.act) return; if (d.act !== 'see') shut();
  if (d.act === 'see') c.see(p); else if (d.act === 'grade') { shut(); c.quality.grade([[p, now.e]]); } else if (d.act === 'dir') c.reveal(p); else if (d.act === 'del') c.ask('Excluir este arquivo da pasta?', [p]); else if (d.act === 'hevc') { const R = c.redo(i, p, c.duo(i)); if (R.x) c.again(R.x); } else if (d.act === 'title') c.goTo(i); else if (d.act === 'vin') c.opening(i, new Set(near(now)), p); else if (d.act === 'cut') c.cut(i, [p]); else if (d.act === 'msg') c.intro(i, one); else if (['face', 'rate', 'win', 'lose'].includes(d.act)) { const z = c.duo(i).find(y => y[0].p === p || y[1].p === p); if (!z) return; if (d.act === 'face') c.face(...z); else if (d.act === 'rate') c.quality.run([z]); else if (d.act === 'win') c.keepNew(i, ...z); else c.keepOld(i, ...z); }
});
$('epf').onchange = e => {
  const k = e.target.dataset.r, v = clean(e.target.value), { i, e: f, p } = now, q = episodeOf(f[0]), r = { ...(c.R()[p] || {}) };
  if (k === 's' || k === 'e') { const n = parseInt(v, 10); if (Number.isFinite(n) && n >= 0) r[k] = n; else delete r[k]; if (k === 's') delete r.d; } else if (v && !(k === 't' && v === epTitle(q?.t || ''))) r[k] = v; else delete r[k];
  const ch = [['R', p, Object.keys(r).length ? r : undefined]]; if (c.cur(i).s !== 'ok') ch.push(['P', i.id, { ...c.cur(i), s: 'ok' }]);
  c.change(ch); $('epm').textContent = 'Ajuste guardado. Ele entra na pasta quando você organizar o título.'; const focus = k; draw(); $('epf').querySelector(`[data-r="${focus}"]`)?.focus();
};
