// Lista dos vídeos por qualidade, na aba Formatos: achar os fracos, conferir e marcar o que vale substituir.
// A marca fica em me.W['s:' + título]: q é para substituir, x é deixar como está.
import { episodeOf } from './names.js';
import { from } from './tree.js';
import * as quality from './quality.js';

const $ = i => document.getElementById(i), N = x => x.toLocaleString('pt-BR'), base = p => p.split('/').pop(), vids = n => `${N(n)} ${n === 1 ? 'vídeo' : 'vídeos'}`;
const NAME = { r: ['fraco', 'fracos'], m: ['razoável', 'razoáveis'], g: ['bom', 'bons'] }, STEP = 15, FILES = 30;
let c = null, tone = 'r', cat = '', ord = 'n', show = '', lim = STEP; const wide = new Map();
export const setup = x => { c = x; };
export const key = i => 's:' + i.id;
const mark = i => c.me.W[key(i)] || '';
export const wanted = i => mark(i) === 'q';
// títulos que têm vídeos da faixa pedida, com esses vídeos do pior para o melhor
function pack(t) {
  return c.items().map(i => {
    const L = i.files.map(e => ({ e, p: from(i, e), q: quality.rank(from(i, e), e) })).filter(x => x.q?.t === t).sort((a, b) => a.q.v - b.q.v); if (!L.length) return null;
    return { i, L, v: L.reduce((a, x) => a + x.q.v, 0) / L.length, mb: L.reduce((a, x) => a + x.e[1], 0), sure: L.every(x => x.q.sure) };
  }).filter(Boolean);
}
export const weak = i => i.files.some(e => quality.rank(from(i, e), e)?.t === 'r');
// por que a nota é baixa: a resolução ou a compressão
function why(L) {
  const low = L.filter(x => x.e[3] < 720).length, mid = L.filter(x => x.e[3] === 720).length, hi = L.length - low - mid;
  return low >= mid && low >= hi ? 'Resolução baixa, 480p ou menos' : mid >= hi ? 'Comprimido demais para 720p' : 'Comprimido demais para 1080p';
}
const rate = e => e[4] ? `, ${(e[1] * 8 / e[4] / 60).toFixed(1).replace('.', ',')} Mb/s` : '';
function row(g) {
  const { i, L } = g, { E } = c, w = mark(i), n = wide.get(i.id), un = L.filter(x => !x.q.sure && quality.can(x.e)).length;
  return `<div class="wk${w ? ' w-' + w : ''}" data-wk="${i.ix}"><div class="wkh">${c.cov(i)}<div class="wki">${c.nt(i)}<span>${L.length === i.v ? i.v === 1 ? '1 vídeo' : `Todos os ${N(i.v)} vídeos` : `${N(L.length)} de ${vids(i.v)}`}, ${c.gb(g.mb)}</span><small>${tone === 'g' ? '' : why(L)}</small></div>${quality.badge(g.v, g.sure)}<div class="wkb"><button data-wo aria-expanded="${!!n}">${n ? 'Fechar' : 'Ver vídeos'}</button><button data-ww="q" aria-pressed="${w === 'q'}">${w === 'q' ? '✓ ' : ''}Substituir</button><button data-ww="x" aria-pressed="${w === 'x'}">Deixar</button></div></div>${n ? `<div class="wkf">${un ? `<p><button data-wg>Conferir a nota de ${un === 1 ? '1 vídeo' : `${N(un)} vídeos`}</button><span>Lê dentro do arquivo. Mais certo que a estimativa.</span></p>` : ''}${L.slice(0, n).map(({ e, p }) => `<div class="cp"><div><button class="epn" data-wp="${E(p)}">${E(base(p))}</button><small><b class="k${c.cls(e[2])}">${c.CODEC[e[2]]}</b>, ${c.RES[e[3]]}${rate(e)}, ${c.mb(e[1])}</small></div>${quality.mark(p, e)}<button class="wks" data-see="${E(p)}">Assistir</button></div>`).join('')}${L.length > n ? `<button class="more" data-wm>Mostrar mais ${Math.min(FILES, L.length - n)}</button>` : ''}</div>` : ''}</div>`;
}
const pick = (k, v, L) => `<select data-wf="${k}" aria-label="${L.name}">${L.map(([a, b]) => `<option value="${a}"${a === v ? ' selected' : ''}>${b}</option>`).join('')}</select>`;
export function draw() {
  const all = pack(tone), A = all.filter(g => !cat || g.i.c === cat), Q = A.filter(g => mark(g.i) === 'q'), X = A.filter(g => mark(g.i) === 'x'), S = show === 'q' ? Q : show === 'x' ? X : A.filter(g => mark(g.i) !== 'x');
  if (show === 'q' && !Q.length || show === 'x' && !X.length) { if (A.length) { show = ''; draw(); return; } }
  S.sort(ord === 'v' ? (a, b) => a.v - b.v : ord === 'g' ? (a, b) => b.mb - a.mb : (a, b) => b.L.length - a.L.length || a.v - b.v);
  const tot = S.reduce((a, g) => a + g.L.length, 0), un = S.flatMap(g => g.L).filter(x => !x.q.sure && quality.can(x.e)).length, W = NAME[tone];
  const sel = (k, v, name, L) => pick(k, v, Object.assign(L, { name }));
  $('qwk').innerHTML = `<h3>${tone === 'r' ? 'Vídeos fracos' : tone === 'm' ? 'Vídeos razoáveis' : 'Vídeos bons'} <small>${N(tot)} em ${N(S.length)} ${S.length === 1 ? 'título' : 'títulos'}</small></h3>
<div class="wkt"><div class="seg" role="group" aria-label="Quais mostrar"><button data-ws="" aria-pressed="${!show}">Para ver</button><button data-ws="q" aria-pressed="${show === 'q'}" ${Q.length ? '' : 'disabled'}>Substituir ${N(Q.length)}</button><button data-ws="x" aria-pressed="${show === 'x'}" ${X.length ? '' : 'disabled'}>Deixados ${N(X.length)}</button></div>${sel('cat', cat, 'Categoria', [['', 'Todas as pastas'], ...['F', 'S', 'D'].map(k => [k, c.E(c.label(k))])])}${sel('ord', ord, 'Ordem', [['n', `Mais ${W[1]} primeiro`], ['v', 'Pior nota primeiro'], ['g', 'Maiores primeiro']])}${Q.length ? '<button data-wc>Copiar lista para substituir</button>' : ''}${un && tone !== 'g' ? `<button data-wa>Conferir ${un === 1 ? 'este' : `estes ${N(un)}`}</button>` : ''}</div>
${tone === 'r' ? '<p class="wkn">A nota compara com uma imagem em 1080p. Desenho antigo em 480p fica fraco mesmo sendo a melhor versão que existe, então assista antes de trocar.</p>' : ''}${S.slice(0, lim).map(row).join('') || `<p>Nenhum vídeo ${W[0]} aqui.</p>`}${S.length > lim ? `<button class="more" data-wx>Mostrar mais ${Math.min(STEP, S.length - lim)}</button>` : ''}`;
  for (const b of document.querySelectorAll('[data-wt]')) b.setAttribute('aria-pressed', b.dataset.wt === tone);
}
// as temporadas dos vídeos fracos, para saber o que procurar
function seasons(L) {
  const S = new Map(); for (const { e } of L) { const q = episodeOf(e[0]), s = q?.s ?? ''; S.set(s, (S.get(s) || 0) + 1); }
  return [...S].filter(x => x[0] !== '').sort((a, b) => a[0] - b[0]).map(([s, n]) => `T${s}: ${n}`).join(', ');
}
export const lines = () => c.items().filter(wanted).map(i => {
  const A = i.files.map(e => ({ e, p: from(i, e), q: quality.rank(from(i, e), e) })).filter(x => x.q), t = ['r', 'm', 'g'].find(k => A.some(x => x.q.t === k)), L = A.filter(x => x.q.t === t), T = i.c === 'F' ? '' : seasons(L);
  return L.length ? `${i.n}: ${N(L.length)} de ${vids(i.v)}${T ? ` (${T})` : ''}. ${t === 'g' ? 'Imagem boa' : why(L)}.` : i.n;
});
// true quando o clique era daqui
export function click(e) {
  const b = e.target.closest('button,[data-wt]'), d = b?.dataset; if (!d) return false; const r = b.closest('[data-wk]'), i = r && c.items()[r.dataset.wk];
  const list = g => g.L.filter(x => !x.q.sure).map(x => [x.p, x.e]);
  if (d.wt) { tone = d.wt; lim = STEP; show = ''; draw(); $('qwk').scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  else if (d.ws !== undefined) { show = d.ws; lim = STEP; draw(); }
  else if ('wx' in d) { lim += STEP; draw(); }
  else if ('wo' in d) { if (wide.has(i.id)) wide.delete(i.id); else wide.set(i.id, FILES); draw(); $('qwk').querySelector(`[data-wk="${i.ix}"] [data-wo]`)?.focus({ preventScroll: true }); }
  else if ('wm' in d) { wide.set(i.id, wide.get(i.id) + FILES); draw(); }
  else if (d.ww) { const k = key(i), on = mark(i) === d.ww; if (on) delete c.me.W[k]; else c.me.W[k] = d.ww; c.keep(); c.changed(); draw(); c.tell(on ? 'Marca tirada.' : d.ww === 'q' ? `"${i.n}" está na lista para substituir. Nada muda na pasta.` : `"${i.n}" fica como está. Ele foi para "Deixados".`); }
  else if (d.wp) c.sheet(d.wp);
  else if ('wg' in d) quality.grade(list(pack(tone).find(g => g.i === i)), quality.board);
  else if ('wa' in d) quality.grade(pack(tone).filter(g => (!cat || g.i.c === cat) && (show ? mark(g.i) === show : mark(g.i) !== 'x')).flatMap(list), quality.board);
  else if ('wc' in d) { const t = lines().join('\n'); navigator.clipboard.writeText(t).then(() => c.tell('Lista copiada, com as temporadas de cada título.'), () => c.tell('O navegador não deixou copiar.')); }
  else return false;
  return true;
}
export function change(e) { const k = e.target.dataset?.wf; if (!k) return; if (k === 'cat') cat = e.target.value; else ord = e.target.value; lim = STEP; draw(); }
