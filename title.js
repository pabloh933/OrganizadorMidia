// Página de um título só: a pasta dele, com temporadas, episódios, cópias e sobras.
import { fold, menu } from './calm.js';
import { dress } from './icons.js';
import { episodeOf, epTitle, safe, seasonDir, seasonOfFolder } from './names.js';
import { doubles } from './cut.js';
import { canTranslate, english, find, translate } from './dub.js';
import { study } from './gaps.js';
import { describe } from './plan.js';
import { moves, from, folderName, convOf, REVIEW, DUPS, aside } from './tree.js';

const $ = i => document.getElementById(i);
const base = p => p.split('/').pop(), dirOf = p => p.slice(0, Math.max(0, p.lastIndexOf('/')));
const CUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 5 8.5 15.500M20 19 8.500 8.500M8.500 17.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0M8.500 6.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0"/></svg>';
let wide2 = false;
const PEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/></svg>';
let c = null, id = '', side = 1, sort = 'n', pick = new Set(), pen = '', more = new Set(), wide_ = new Set(), back = null, dragged = null, dirs = [], dir = null, topY = 0, shown = new Map(), full = false;
const FOLD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';

export function setup(ctx) { c = ctx; }
export const now = () => id;
const it = () => c.by().get(id);
// dir é a subpasta aberta; null é a pasta do título
const tag = () => '#' + encodeURIComponent(id + (dir === null ? '' : '::' + dir));
const seasonNo = d => { const m = d.match(/(?:^|\/)(?:(?:Temporada|Season) (\d+)|(\d+) Temporada)$/i); return m ? +(m[1] ?? m[2]) : seasonOfFolder(d + '/x'); };
export function open(i, prev, d = null) {
  if (!i) return;
  dirty.clear();
  if (!id) back = { y: scrollY, tab: c.tabNow() };
  const up = id === i.id && dir !== null && d === null;
  if (id !== i.id) { more = new Set(); wide_ = new Set(); topY = 0; }
  if (id !== i.id) full = false;
  if (id !== i.id || dir !== d) { pick = new Set(); pen = ''; }
  id = i.id; dir = d;
  if (prev !== 'hash') { if (prev === 'swap') history.replaceState({ t: id, in: history.state?.in }, '', tag()); else history.pushState({ t: id, in: 1 }, '', tag()); }
  c.solo(true); draw(); scrollTo(0, up ? topY : 0);
}
// mostra os vídeos da subpasta logo abaixo das pastas, uma de cada vez, sem sair do título; na outra visão a mesma temporada pode ter outro nome
function spread(d, on) { dirty.clear(); if (on) wide_ = new Set([d]); else for (const x of [...wide_]) if (x === d || seasonNo(x) && seasonNo(x) === seasonNo(d)) wide_.delete(x); draw(); const B = [...$('u1').querySelectorAll('.fo.in_')].find(x => x.dataset.card === d), t = [...$('u1').querySelectorAll('.fd>[data-sub]')].find(x => x.dataset.sub === d); t?.focus({ preventScroll: true }); if (on && B) { const r = B.getBoundingClientRect(); if (r.top > innerHeight - 220) scrollBy({ top: Math.min(r.top - 120, r.bottom - innerHeight + 20), behavior: 'smooth' }); } else if (t && t.getBoundingClientRect().top < 0) t.scrollIntoView({ block: 'center' }); }
// entra em uma subpasta, passa para a vizinha ou volta para o título
function enter(d) { dirty.clear(); topY = scrollY; dir = d; pick = new Set(); pen = ''; history.pushState({ t: id, up: 1 }, '', tag()); draw(); scrollTo(0, 0); }
function beside(d) { dirty.clear(); dir = d; pick = new Set(); pen = ''; history.replaceState(history.state, '', tag()); draw(); scrollTo(0, 0); }
function rise() { if (history.state?.up) history.back(); else open(it(), 'swap'); }
// o título mudou de lugar na pasta
export function moved(to) { if (!id) return; dirty.clear(); id = to; pen = ''; pick = new Set(); history.replaceState(history.state, '', tag()); }
export function leave(quiet) { if (!id) return; dirty.clear(); id = ''; dir = null; c.solo(false); if (!quiet) { c.tab(back?.tab || 'org'); scrollTo(0, back?.y || 0); } if (location.hash) history.replaceState(null, '', c.base()); }
export function fromHash() { let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch { /* endereço inválido */ } const [t, d] = h.split('::'), i = t && c.by().get(t); if (i) open(i, 'hash', d ?? null); else if (id) leave(); }

export const dest = (i, p) => plan(i).find(m => m[0] === p)?.[1] || p;
const plan = i => { const p = c.cur(i), as = () => ({ ...p, s: p.s || 'ok' }); return moves([i], as, c.label, c.opt(), true, c.F(), c.extra().filter(x => x.startsWith(i.id + '/') || i.loose && dirOf(x) === dirOf(i.id)), c.R(), c.taken(i)).filter(m => m[3] === i || !i.loose); };
const home = i => { const p = c.cur(i); return p.s === 'skip' || p.s === 'rev' ? (i.loose ? dirOf(i.id) : i.id) : c.label(p.d) + '/' + folderName(i, p, c.opt(), c.F()); };
const bare = p => base(p).replace(/\.\w+$/, '');
const cut = (p, h) => p.startsWith(h + '/') ? p.slice(h.length + 1) : p;
const away = p => !!aside(p);
// em qual pasta do título o arquivo aparece
const card = (t, h) => away(t) ? aside(t) : dirOf(cut(t, h));
const code = ep => ep ? `T${ep.s} E${ep.e.join('-')}${ep.l || ''}` : '';

function file(i, m, h) {
  const { E, mb, info, tools } = c, [src, to, e, , twin] = m, now_ = side ? to : src, sub = e[2] < 0, mark = c.F()[src], r = c.R()[src] || {}, ep = !sub && i.c !== 'F' ? episodeOf(cut(now_, h)) || episodeOf(e[0]) : null, on = pick.has(src);
  const conv = convOf(e[0]), ql = sub ? '' : c.quality.mark(src, e), tag = mark === 'dup' ? '<em class="z-rev">Duplicata</em>' : mark === 'rev' ? '<em class="z-rev">Para revisar</em>' : twin && side ? '<em>Outra versão</em>' : c.R()[src] ? '<em class="z-ok">Ajustado</em>' : conv ? `<em class="z-ok">Convertido${conv.who ? `: ${E(conv.who)}` : ''}</em>` : '';
  const row = `<div class="fi${on ? ' on' : ''}${mark && mark !== 'keep' ? ' out' : ''}" data-p="${E(src)}" draggable="true">${sub ? '<span class="ckp"></span>' : `<input type="checkbox" class="ckp" ${on ? 'checked' : ''} aria-label="Selecionar ${E(base(src))}">`}<span class="num">${code(ep)}</span><div>${sub ? `<span>${E(base(now_))}</span>` : `<button class="epn" data-ep="${E(src)}" title="Ver o que dá para fazer com este vídeo">${E(base(now_))}</button>`}${side && base(src) !== base(to) ? `<small>hoje: ${E(base(src))}</small>` : ''}<small>${sub ? c.kind(src) : info(e)}</small></div>${ql}${tag}${sub ? '' : `<span class="tl"><button data-pen title="Ajustar" aria-label="Ajustar" aria-expanded="${pen === src}">${PEN}</button>${/\.mkv$/i.test(src) ? `<button data-scis title="Dividir este vídeo" aria-label="Dividir este vídeo">${CUT}</button>` : ''}${e[2] === 4 && c.olds(i, new Set([src])) ? '<button class="h5" data-hv1 title="Converter para H.265">H.265</button>' : ''}</span>`}${tools(src)}</div>`;
  if (pen !== src) return row;
  const q = episodeOf(e[0]), S = r.s ?? q?.s ?? (seasonOfFolder(e[0]) || ''), N = r.e ?? q?.e[0] ?? '';
  return row + `<div class="fe" data-p="${E(src)}">${i.c === 'F' ? '' : `<label>Temporada <input type="number" min="0" max="999" id="pes" value="${S}"></label><label>Episódio <input type="number" min="0" max="9999" id="pee" value="${N}"></label>${q ? `<label class="wide">Título do episódio <input id="pet" value="${E(r.t || epTitle(q.t))}"></label>` : ''}`}<label class="wide">Nome do arquivo <input id="pen" value="${E(bare(to))}"></label><label class="wide">Pasta dentro do título <input id="ped" value="${E(away(to) ? '' : dirOf(cut(to, home(i))))}" placeholder="na própria pasta do título"></label><button data-orig>Voltar ao automático</button></div>`;
}

export function draw() {
  const i = it(); if (!id) return; if (!i) { leave(); return; }
  $('tit').classList.toggle('fim', c.done(i));
  const { E, gb, me } = c, p = c.cur(i), M = plan(i), h = side ? home(i) : i.loose ? dirOf(i.id) : i.id, V = M.filter(m => m[2][2] >= 0), all = c.items(), at = all.indexOf(i);
  const same = c.groups(i), junk = c.extra().filter(x => x.startsWith(i.id + '/') && !c.isSub(x)), ch = M.filter(m => m[0] !== m[1]).length;
  const cards = new Map();
  for (const m of M) { if (m[2][2] < 0 && !c.isSub(m[0])) continue; const d = card(m[side], h); (cards.get(d) || cards.set(d, []).get(d)).push(m); }
  if (side) for (const d of more) if (![...cards.keys()].some(k => seasonNo(k) === seasonNo(d))) cards.set(d, []);
  // o que falta, já contando os ajustes feitos aqui
  const st = side && i.c !== 'F' ? study({ ...i, files: V.filter(m => !away(m[1])).map(m => [cut(m[1], h), ...m[2].slice(1)]) }) : i.st;
  const lack = new Map(st.miss), num = seasonNo;
  const vids = d => cards.get(d).filter(m => m[2][2] >= 0), size = d => vids(d).reduce((a, m) => a + m[2][1], 0), last = d => Math.max(0, ...vids(d).map(m => m[2][6] || 0)), many = n => `${n} ${n === 1 ? 'vídeo' : 'vídeos'}`, apart = d => [REVIEW, DUPS].includes(d);
  const K = [...cards.keys()].sort((a, b) => (apart(a) - apart(b)) || (sort === 't' && size(b) - size(a)) || (sort === 'd' && last(b) - last(a)) || a.localeCompare(b, 'pt', { numeric: true }));
  dirs = K; shown = cards;
  // a subpasta aberta pode ter outro nome na outra visão, ou ter ficado vazia
  if (dir !== null && !cards.has(dir)) { const n = num(dir); dir = (n && K.find(d => num(d) === n)) || null; history.replaceState(history.state, '', tag()); }
  const holes = d => i.c !== 'F' && !apart(d) && num(d) && lack.get(num(d)) || [];
  // temporada criada pelo botão e ainda sem nenhum episódio: dá para remover
  const made = d => side && !cards.get(d)?.length && [...more].some(x => seasonNo(x) === seasonNo(d));
  // uma pasta com os arquivos dentro
  const box = (d, in_) => { const L = [...cards.get(d)], W = vids(d), miss = holes(d), key = side ? m => m[1] : m => m[0]; L.sort((a, b) => (sort === 't' && b[2][1] - a[2][1]) || (sort === 'd' && (b[2][6] || 0) - (a[2][6] || 0)) || key(a).localeCompare(key(b), 'pt', { numeric: true })); return `<div class="fo${in_ ? ' in_' : ''}" data-card="${E(d)}"><p class="fh">${W.length ? `<input type="checkbox" data-allin aria-label="Selecionar a pasta" ${W.every(m => pick.has(m[0])) ? 'checked' : ''}>` : ''}<b>${E(d || 'Direto na pasta do título')}</b><span>${many(W.length)}, ${gb(size(d))}</span>${in_ ? `<span class="fhb"><button data-into="${E(d)}" title="Abre uma página só com esta pasta">Ver só esta pasta</button><button data-sub="${E(d)}" data-off>Fechar</button></span>` : ''}</p>${L.map(m => file(i, m, h)).join('')}${miss.length ? `<p class="gx">Falta: ${miss.slice(0, 40).map(n => `<i>E${n}</i>`).join(' ')}${miss.length > 40 ? ` e mais ${miss.length - 40}` : ''}</p>` : ''}${L.length ? '' : `<p class="gx">Vazia. Arraste episódios para cá.</p>${made(d) ? `<button data-nos="${E(d)}">Remover esta temporada</button>` : ''}`}</div>`; };
  // uma subpasta fechada: clicar entra nela
  const isOpen = d => wide_.has(d) || !!num(d) && [...wide_].some(x => !cards.has(x) && seasonNo(x) === num(d));
  const tile = d => { const W = vids(d), miss = holes(d).length, on = W.filter(m => pick.has(m[0])).length; return `<div class="fd${apart(d) ? ' away' : ''}${on ? ' on' : ''}${isOpen(d) ? ' opn_' : ''}" data-card="${E(d)}">${W.length ? `<input type="checkbox" data-allin aria-label="Selecionar ${E(d)}" ${on === W.length ? 'checked' : ''}>` : ''}<button data-sub="${E(d)}" aria-expanded="${isOpen(d)}" title="${isOpen(d) ? 'Fechar' : 'Mostrar os vídeos aqui embaixo'}">${FOLD}<b>${E(d)}</b><small>${W.length ? `${many(W.length)}, ${gb(size(d))}${on && on < W.length ? `, <b>${on} ${on === 1 ? 'marcado' : 'marcados'}</b>` : ''}` : made(d) ? 'Nova, ainda vazia' : 'Vazia'}</small>${miss ? `<em>${miss === 1 ? 'Falta 1 episódio' : `Faltam ${miss} episódios`}</em>` : ''}</button>${made(d) ? `<button class="fdx" data-nos="${E(d)}" title="Remover esta temporada" aria-label="Remover ${E(d)}">✕</button>` : ''}</div>`; };
  const ghost = n => `<div class="fd no"${side ? ` data-card="${seasonDir(c.opt().season, n)}"` : ''}><div>${FOLD}<b>${seasonDir(c.opt().season, n)}</b><small>Não está na pasta</small></div></div>`;
  const S = K.filter(d => d), lostT = sort === 'n' ? st.lost.slice(0, 12) : [], grid = [...S.map(d => [apart(d) ? 1e6 : num(d) || 0, d, tile(d)]), ...lostT.map(n => [n, '', ghost(n)])];
  if (lostT.length && !S.some(d => d.includes('/'))) grid.sort((a, b) => a[0] - b[0]);
  const at2 = S.indexOf(dir);
  if (pen && !M.some(m => m[0] === pen)) pen = '';
  const half = [...dirty].map(([k, v]) => [k, $(k)?.isConnected ? v : null]).filter(x => x[1] != null && $('u1').contains($(x[0])));
  const old = document.activeElement, act = old?.id, spot = [old?.value, old?.selectionStart, old?.selectionEnd], A = $('u1'), typed = ['bs', 'be', 'bd'].map(k => [k, $(k)?.value]);
  const own_ = [c.done(i) ? `<button data-nofim="${i.ix}">Desmarcar como organizado</button>` : p.no && !p.s ? `<button data-refim="${i.ix}">Marcar como organizado</button>` : '', c.reread ? '<button data-u="again">Reler só esta pasta</button>' : ''];
  const bar = (n, of, what) => `<div class="ub"><button data-u="back">← ${dir === null ? E(c.above() || 'Voltar') : E(p.n)}</button><em class="seal">✓ Organizado</em><i></i><button id="undo5" data-u="undo" ${c.canUndo() ? '' : 'disabled'}>Desfazer</button><div class="pgr"><button data-u="prev" aria-label="${what} anterior" title="${what} anterior" ${n < 1 ? 'disabled' : ''}>←</button><span>${n + 1} de ${of}</span><button data-u="next" aria-label="Próxim${what === 'Título' ? 'o título' : 'a pasta'}" title="Próxim${what === 'Título' ? 'o título' : 'a pasta'}" ${n >= of - 1 ? 'disabled' : ''}>→</button></div></div>`;
  const moves_ = M.some(m => m[0] !== m[1]), view = `<div class="seg${moves_ ? '' : ' same'}" role="group" aria-label="Visão da pasta"><button data-side1="0" aria-pressed="${!side}">Como está</button><button data-side1="1" aria-pressed="${!!side}">Como vai ficar</button></div><label><x-t>Ordem </x-t><select id="us" aria-label="Ordem"><option value="n">por nome</option><option value="t"${sort === 't' ? ' selected' : ''}>maiores primeiro</option><option value="d"${sort === 'd' ? ' selected' : ''}>mais novos primeiro</option></select></label>`;
  const bulk = `<div class="us" ${pick.size ? '' : 'hidden'}><b>${pick.size} ${pick.size === 1 ? 'selecionado' : 'selecionados'}${pick.size ? `, ${c.vol(c.weight(pick))}` : ''}</b>${i.c === 'F' ? '' : `<label>Temporada <input type="number" id="bs" min="0" max="999"></label><button data-b="s">Mudar</button><label>Numerar a partir de <input type="number" id="be" min="0" max="9999" value="1"></label><button data-b="e">Numerar</button>`}<label>Pasta <input id="bd" placeholder="Ex.: Extras"></label><button data-b="d">Colocar</button>${(n => n ? `<button data-b="hevc">Converter para H.265${n < pick.size ? ` <small>${n}</small>` : ''}</button>` : '')(pick.size ? c.chosen(i, pick) : 0)}${c.intros(i, pick) ? '<button data-b="intro">Tirar intro</button>' : ''}${[['dup', 'Marcar como duplicata', 'Desmarcar duplicata'], ['rev', 'Para revisar', 'Desmarcar para revisar']].map(([k, a, b]) => { const n = [...pick].filter(p => c.F()[p] === k).length; return (n < pick.size ? `<button data-b="${k}">${a}</button>` : '') + (n ? `<button data-b="un${k}" class="unm">${b}${n < pick.size ? ` <small>${n}</small>` : ''}</button>` : ''); }).join('')}<button data-b="orig">Voltar ao automático</button><button class="kil" data-b="del">Excluir</button></div>`;
  const over = c.sweepN(i), all_ = `${i.loose ? '' : `<button data-u="sweep" title="Apaga o que veio junto e não faz parte do título">Limpar pasta${over ? ` <small>${over}</small>` : ''}</button>`}<button data-u="all">${pick.size ? 'Limpar seleção' : 'Selecionar tudo'}</button>`;
  const src_ = dir === null ? null : new Set(cards.get(dir).map(m => m[0])), foreign = english(i, c.R()).filter(x => !src_ || src_.has(x.src)).length;
  const many_ = doubles(i, c.R(), c.me.N).filter(x => !src_ || src_.has(x.src)).map(x => x.src), cut_ = many_.length ? `<button data-u="cut">Dividir episódios <small>${many_.length}</small></button>` : '';
  const pt_ = foreign ? `<button data-u="dub">Nomes em português <small>${foreign}</small></button>` : '';
  const olds = pick.size ? c.chosen(i, pick) : c.olds(i, src_), hev_ = olds ? `<button data-u="hevc">Converter para H.265${olds > 1 ? ` <small>${olds}</small>` : ''}</button>` : '';
  const tg_ = dir === null ? c.tele(i) : null, tele_ = tg_ ? `<button data-u="tg"${tg_.all ? ' class="tgok"' : ''}>${tg_.all ? '✓ ' : ''}${tg_.t}${tg_.n ? ` <small>${tg_.n}</small>` : ''}</button>` : '';
  const nop_ = c.intros(i, pick.size ? pick : src_), int_ = nop_ ? `<button data-u="vin">Tirar intro${nop_ > 1 ? ` <small>${nop_}</small>` : ''}</button>` : '';
  const two_ = c.duo(i).filter(([a, b]) => !src_ || src_.has(a.p) || src_.has(b.p)), both = [...new Set(two_.map(x => x[0].p))], old_ = both.length ? `<button class="del" data-u="olds">Excluir ${both.length === 1 ? 'o original' : `os ${both.length} originais`}</button>` : '';
  // um original só, já convertido: dá para repetir daqui mesmo
  const first_ = both.length === 1 && !olds && !two_[0][0].held ? `<button data-u="redo">Converter de novo</button>` : '';
  const talk = c.notes(i, src_), say_ = talk === null ? '' : `<button data-u="intro">Tirar mensagem do início${talk ? ` <small>${talk}</small>` : ''}</button>`;
  const dupl = L => L.length ? `<h2>Duplicatas ${dir === null ? 'deste título' : 'nesta pasta'} <small>${L.length}</small></h2>${L.map(c.group).join('')}` : '';
  // o que será feito, em frases, e a lista completa se pedirem
  const told = (L, whole) => {
    const w = describe(L, whole), X = full ? L.filter(m => m[0] !== m[1]) : [], out = c.out(L), spare = whole ? c.spare(same) : 0;
    const room = whole || out ? `${c.gauge(L, whole && i)}${out || spare ? `<p>${out ? c.later + ' ' : ''}${spare ? `Dá para economizar até ${c.vol(spare)}${out ? ' a mais' : ''} nas duplicatas sem decisão, no fim desta página.` : ''}</p>` : ''}` : '';
    const some = w.n ? `${w.n.toLocaleString('pt-BR')} ${w.n === 1 ? 'arquivo muda' : 'arquivos mudam'} de nome ou de lugar` : '', gain = out ? `${some ? ', e' : 'Dá para'} ${some ? 'dá para ' : ''}liberar ${c.vol(out)}` : '';
    return fold(whole ? 'told' : 'told2', `<b>${whole ? 'O que será feito' : 'O que será feito nesta pasta'}</b><span>${some + gain || 'Nada'}</span>`, `${room}${w.n ? `<p>${p.s === 'ok' ? 'Está no plano, e a pasta ainda não mudou.' : p.s === 'rev' ? 'Você marcou "Para revisar".' : 'É a sugestão do site. Nada muda até você mandar.'}</p>${c.says(w)}<p>Nenhum vídeo é apagado.${whole && w.old ? ' A pasta antiga só sai se ficar vazia.' : ''}</p>${whole && i.hid?.length ? `<p class="mis">${i.hid.length === 1 ? '1 vídeo tem um nome que o Chrome não mostra e ficaria' : `${i.hid.length} vídeos têm nomes que o Chrome não mostra e ficariam`} na pasta antiga. <button class="lk" data-hid>Ver como corrigir</button></p>` : ''}<button data-u="full" aria-expanded="${full}">${full ? 'Fechar a lista' : `Ver ${w.n === 1 ? 'o arquivo' : `os ${w.n.toLocaleString('pt-BR')} arquivos`}`}</button>${full ? `<div class="wl">${X.slice(0, 400).map(m => `<div>${E(m[0])}<b>${E(m[1])}</b></div>`).join('')}${X.length > 400 ? `<div>e mais ${X.length - 400}</div>` : ''}</div>` : ''}` : `<p>${p.s === 'skip' && !p.k ? 'Nada. Você marcou "Manter", então a pasta fica como está.' : 'Nada. Já está organizado.'}</p>`}`, 'wd' + (some || gain || i.hid?.length ? '' : ' nil'));
  };
  const fit_ = c.quality.fit(two_), un_ = fit_.filter(([, b]) => !c.quality.of(b.p, b.e)).length, ok_ = fit_.length - un_, rate_ = fit_.length ? `<p class="qbar">${un_ ? `<button data-u="rate">Medir a qualidade${fit_.length > 1 ? ` <small>${un_}</small>` : ''}</button>` : ''}${ok_ ? '<button data-u="rated">Ver a nota de qualidade</button>' : ''}<span>${un_ ? 'Compara com o original e diz quanto a imagem perdeu. Nada muda na pasta.' : ''}</span></p>` : '';
  const far_ = two_.some(([a]) => /^para revisar\/.+\//i.test(a.p));
  const face_ = two_.length ? `<section class="duo2"><h2>Para comparar <small>${two_.length}</small></h2><p class="sub">Assista lado a lado e escolha qual fica. Nada sai da pasta sem você confirmar.${far_ ? ' <button data-rehome>Trazer os originais para esta pasta</button>' : ''}</p>${rate_}${two_.slice(0, wide2 ? 999 : 8).map(([a, b]) => `<div class="cp" data-a="${E(a.p)}" data-z="${E(b.p)}"><div><b>${E(base(b.p))}</b><span>${b.k === 'intro' ? `Sem a intro: ${b.cut ? `<b class="okt">${b.cut < 90 ? `${Math.round(b.cut)} s` : `${Math.round(b.cut / 60)} min`} a menos</b>` : `${a.e[4]} <i>→</i> <b class="okt">${b.e[4]} min</b>`}, ${c.mb(a.e[1])} <i>→</i> ${c.mb(b.e[1])}` : `${b.k === 'novo' ? 'Outra versão' : `Convertido${(w => w?.who ? ` (${E(w.who)})` : '')(convOf(b.e[0]))}`}: ${c.vol(a.e[1])} <i>→</i> <b class="okt">${c.vol(b.e[1])}</b>, ${Math.round(Math.abs(1 - b.e[1] / Math.max(1, a.e[1])) * 100)}% ${b.e[1] > a.e[1] ? 'maior' : 'menor'}`}${a.held ? '. O original está em "Para revisar"' : ''}</span></div>${c.quality.pill(b.p, b.e)}<button data-cmp2>Comparar</button>${two_.filter(y => y[0].p === a.p).length > 1 ? '<button data-win>Ficar com este</button><button class="del" data-lose>Excluir este</button>' : '<button data-win>Ficar com o novo</button><button data-lose>Ficar com o original</button>'}</div>`).join('')}${two_.length > 8 && !wide2 ? `<button class="more" data-all2>Mostrar os ${two_.length}</button>` : ''}</section>` : '';
  const void_ = d => { const root = i.loose ? '' : i.id + '/' + (d === null ? '' : d ? d + '/' : ''), L = root && !(d !== null && side) ? c.empty().filter(p => p.startsWith(root)) : []; return L.length ? `<section class="emp"><h2>Pastas vazias <small>${L.length}</small></h2>${L.length > 1 ? `<p class="sub"><button class="del" data-dele="${E(root)}">Excluir as ${L.length} pastas vazias</button></p>` : ''}${L.slice(0, 30).map(p => `<div class="cp"><div><b>${E(p.slice(i.id.length + 1))}</b></div><button class="del" data-deld="${E(p)}">Excluir</button></div>`).join('')}</section>` : ''; };
  // o que está marcado para sair, com o desmarcar do lado, e o que já saiu e dá para devolver
  const mine_ = d => d === null ? i.files.map(e => from(i, e)) : cards.get(d).filter(m => m[2][2] >= 0).map(m => m[0]);
  const flags = d => {
    const P = mine_(d), L = [['dup', 'como duplicata', 'vai para a pasta', 'vão para a pasta', DUPS], ['rev', 'para revisar', 'vai para', 'vão para', REVIEW]].map(([k, a, one, all, to]) => { const n = P.filter(p => c.F()[p] === k).length; return n ? `<p class="flg"><span><b>${many(n)} ${n === 1 ? 'marcado' : 'marcados'} ${a}</b>${P.length > 1 && n === P.length ? ` (${d === null ? 'o título inteiro' : 'a pasta inteira'})` : ''}. Ao organizar, ${n === 1 ? one : all} "${to}".</span><button data-unm="${k}">Desmarcar${n > 1 ? ' todos' : ''}</button></p>` : ''; });
    const H = d === null && !i.loose && c.held().some(h => aside(h[0]) === DUPS) ? (t => c.held().filter(h => aside(h[0]) === DUPS && t(h[0]).startsWith(i.id + '/')))(c.backer()) : []; if (H.length) L.push(`<p class="flg"><span><b>${H.length === 1 ? '1 arquivo deste título já está' : `${H.length} arquivos deste título já estão`} na pasta "${DUPS}".</b></span><button data-backt="${E(i.id)}">Devolver ${H.length === 1 ? 'para cá' : 'todos para cá'}</button></p>`);
    return L.join('');
  };
  if (dir !== null) {
    const src = new Set(cards.get(dir).map(m => m[0]));
    A.innerHTML = `${bar(at2, S.length, 'Pasta')}
<h2 class="cr"><button class="nt" data-u="up">${E(p.n)}</button><i>/</i>${E(dir)}</h2>
${flags(dir)}${face_}<div class="uf">${view}${hev_}${all_}${menu('uf', [first_, pt_, cut_, int_, say_, side ? '' : c.spot((i.loose ? dirOf(i.id) : i.id) + '/' + dir + '/'), old_, ...own_])}</div>
${bulk}${told(cards.get(dir), false)}${box(dir)}${void_(dir)}${dupl(same.filter(g => g.some(x => src.has(x.p))))}`;
  } else A.innerHTML = `${bar(at, all.length, 'Título')}
<div class="uh"><div class="uc"><div class="cv" data-cv="${i.ix}">${c.pic(i)}</div></div>
<div class="ui"><input class="n" id="un" aria-label="Nome do título" title="Clique para mudar o nome" value="${E(p.n)}">
<p class="fm">${i.v.toLocaleString('pt-BR')} ${i.v > 1 ? 'vídeos' : 'vídeo'}, ${gb(i.g)}, ${c.kinds(i)}</p>
${(q => q ? `<p class="qtl">${q}</p>` : '')(c.quality.head(i))}
${i.f.length ? `<div class="tg">${i.f.map(f => `<span>${c.T[f]}</span>`).join('')}</div>` : ''}
<div class="ug">${ch ? '<button class="pri" data-u="apply">Organizar agora</button>' : ''}${hev_}${i.v === 1 ? c.see(from(i, i.files[0])) : ''}${menu('ug', [i.c === 'F' ? '' : '<button data-u="season">Nova temporada</button>', first_, pt_, cut_, int_, say_, tele_, c.spot(i.loose ? i.id : i.id + '/'), `<button data-c="${i.ix}">Trocar capa</button>`, old_, ...own_, `<button class="del" data-delt="${i.ix}">Excluir título</button>`])}</div></div></div>
<div class="duo">${told(M, true)}
${fold('dest', `<b>Pasta e decisão</b><span>${E(home(i))}${p.s && !c.done(i) ? ` <em>${{ ok: 'No plano', skip: 'Manter', rev: 'Para revisar' }[p.s]}</em>` : ''}</span>`, `<div class="ur"><select id="ud" aria-label="Pasta de destino">${c.pickD(p)}</select>${c.pickS(p)}</div>
<div class="up"><span>Hoje</span><div>${E(i.id)}</div><span>Vai ficar</span><div><b>${E(home(i))}</b> <button class="lk" data-u="pad">Mudar padrão</button></div></div>
<p class="fm">${c.fm(i)}</p>
${[i.o, ...i.auto].filter(Boolean).map(n => `<p class="note">${E(n)}</p>`).join('')}`, 'wd')}
${st.gaps.length || i.m?.length ? fold('lack', `<b>O que falta</b><span>${E([...st.gaps, ...(i.m || []).map(x => x.replace(/^Falta: /, ''))].join('. '))}</span>`, `<ul>${[...st.gaps, ...(i.m || []).map(x => x.replace(/^Falta: /, ''))].map(g => `<li>${E(g)}</li>`).join('')}</ul>${st.gaps.length ? c.HINT : ''}`, 'wd lack') : ''}</div>
${flags(null)}${face_}
<div class="uf">${view}${all_}</div>
${bulk}
${grid.length ? `<div class="fds">${grid.map(x => x[2]).join('')}</div>${S.filter(isOpen).slice(0, 1).map(d => box(d, true)).join('')}` : ''}
${st.lost.length > lostT.length ? `<p class="gx fo">Temporadas que não estão na pasta: ${st.lost.slice(lostT.length).map(n => `<i>${n}ª</i>`).join(' ')}</p>` : ''}
${cards.has('') ? box('') : ''}
${void_(null)}
${dupl(same)}
${junk.length ? `<h2>Outros arquivos na pasta <small>${junk.length}</small></h2>${junk.map(x => `<div class="cp" data-f="${E(x)}"><div><b>${E(base(x))}</b><small>${E(dirOf(x))}</small><span>${c.kind(x)}</span></div>${c.two(x)}</div>`).join('')}` : ''}`;
  dress(A, '.ug button,.uf .mn button,.uf>[data-u]:not([data-u=all]),.us button,.qbar button');
  for (const [k, v] of half) if ($(k)) $(k).value = v; else dirty.delete(k);
  for (const [k, v] of typed) if (v !== undefined && pick.size && $(k)) $(k).value = v;
  if (act && A.querySelector('#' + CSS.escape(act))) { const el = $(act); el.focus(); if (el.matches('input')) try { if (el.type === 'number') el.select(); else if (el.value === spot[0]) el.setSelectionRange(spot[1], spot[2]); else el.select(); } catch { /* campo sem cursor */ } }
}

const adjust = (P, f) => { const R = c.R(), i = it(), ch = P.map(p => { const v = f({ ...(R[p] || {}) }, p); return ['R', p, v && Object.keys(v).length ? v : undefined]; }); if (c.cur(i).s !== 'ok') ch.push(['P', i.id, { ...c.cur(i), s: 'ok' }]); c.change(ch); };
const into = (Q, d) => { const i = it(), h = home(i), at = new Map(plan(i).map(m => [m[0], card(m[1], h)])), P = Q.filter(p => at.get(p) !== d); if (!P.length) return; const no = d.includes('/') ? 0 : seasonNo(d); if (d === REVIEW || d === DUPS) c.mark(P.map(p => [p, d === DUPS ? 'dup' : 'rev'])); else { const F = P.filter(p => ['dup', 'rev'].includes(c.F()[p])); if (F.length) c.mark(F.map(p => [p, undefined])); adjust(P, r => { delete r.d; delete r.s; if (no) r.s = no; else r.d = d; return r; }); } };
const inside = d => (shown.get(d) || []).filter(m => m[2][2] >= 0).map(m => m[0]);
const int = x => { const v = parseInt($(x)?.value, 10); return Number.isFinite(v) && v >= 0 ? v : null; };
const clean = v => v.split('/').map(safe).filter(Boolean).join('/');
const order = i => plan(i).filter(m => m[2][2] >= 0).sort((a, b) => (side ? a[1].localeCompare(b[1], 'pt', { numeric: true }) : a[0].localeCompare(b[0], 'pt', { numeric: true }))).map(m => m[0]);

// O que foi digitado só entra depois do clique que tirou o foco, para o botão clicado não sumir antes.
let wait = [], down = false;
const flush = () => { const L = wait; wait = []; L.forEach(f => f()); };
const later = f => { wait.push(f); if (!down) setTimeout(flush); };
addEventListener('pointerdown', () => { down = true; }, true);
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { down = false; setTimeout(flush); }, true);

$('u1').addEventListener('click', e => {
  const t = e.target.closest('button') || e.target, d = t.dataset, row = t.closest('[data-p]'); flush();
  const i = it(); if (!i || d.ep) return;
  if (!e.target.closest('button,input,label,select,a') && e.target.closest('.fi') && !String(getSelection()) && c.isVid(row.dataset.p)) { c.sheet(row.dataset.p); return; }
  if (d.u) {
    const L = c.items(), at = L.indexOf(i);
    const S = dirs.filter(x => x), n = S.indexOf(dir);
    if (d.u === 'up' || d.u === 'back' && dir !== null) rise(); else if (dir !== null && (d.u === 'prev' || d.u === 'next')) beside(S[n + (d.u === 'prev' ? -1 : 1)]);
    else if (d.u === 'back') { if (history.state?.in) history.back(); else leave(); } else if (d.u === 'prev') open(L[at - 1], 'swap'); else if (d.u === 'next') open(L[at + 1], 'swap');
    else if (d.u === 'rate' || d.u === 'rated') { const S = dir === null ? null : inside(dir), L = c.quality.fit(c.duo(i).filter(x => !S || S.includes(x[0].p) || S.includes(x[1].p))), has = x => !!c.quality.of(x[1].p, x[1].e); if (d.u === 'rate') c.quality.run(L.filter(x => !has(x))); else c.quality.panel(L.filter(has)); }
    else if (d.u === 'grade') c.quality.grade(i.files.map(e => [from(i, e), e]));
    else if (d.u === 'redo') { const L = c.duo(i), R = L[0] && c.redo_(i, (L.find(x => !dir || inside(dir).includes(x[0].p) || inside(dir).includes(x[1].p)) || L[0])[0].p, L); if (R?.x) c.again(R.x); else if (R) c.tell(R.why); }
    else if (d.u === 'sweep') c.sweep(i); else if (d.u === 'tg') c.send(i); else if (d.u === 'pad') c.visit('pad'); else if (d.u === 'dub') dub(); else if (d.u === 'cut') { const only = dir === null ? null : doubles(i, c.R(), c.me.N).map(x => x.src).filter(p => inside(dir).includes(p)); c.cut(i, only); } else if (d.u === 'again') c.reread(i); else if (d.u === 'olds') { const S = dir === null ? null : inside(dir); c.ask('Excluir os originais que já têm uma versão nova?', c.duo(i).filter(x => !S || S.includes(x[0].p) || S.includes(x[1].p)).map(x => x[0].p).filter((p, k, A) => A.indexOf(p) === k)); } else if (d.u === 'vin') c.opening(i, pick.size ? new Set(pick) : dir === null ? null : new Set(inside(dir))); else if (d.u === 'hevc') c.hevc(i, pick.size ? new Set(pick) : dir === null ? null : new Set(inside(dir)), pick.size > 0); else if (d.u === 'intro') c.intro(i, dir === null ? null : new Set((shown.get(dir) || []).map(m => m[0]))); else if (d.u === 'undo') c.undo(); else if (d.u === 'full') { full = !full; draw(); } else if (d.u === 'apply') c.apply(i, plan(i));
    else if (d.u === 'all') { pick = pick.size ? new Set() : new Set(dir === null ? order(i) : inside(dir)); draw(); }
    else if (d.u === 'season') { const have = [...dirs, ...more].map(seasonNo); side = 1; more.add(seasonDir(c.opt().season, Math.max(0, ...have) + 1)); draw(); c.tell('Temporada criada. Arraste os episódios para ela, ou marque os episódios e mude a temporada.'); }
  } else if ('all2' in d) { wide2 = true; draw(); }
  else if ('cmp2' in d || 'win' in d || 'lose' in d) {
    const q = t.closest('[data-a]').dataset, x = c.duo(i).find(y => y[0].p === q.a && y[1].p === q.z); if (!x) return;
    if ('cmp2' in d) c.face(...x); else if ('win' in d) c.keepNew(i, ...x); else c.keepOld(i, ...x);
  } else if (d.sub) spread(d.sub, !('off' in d) && t.getAttribute('aria-expanded') !== 'true'); else if (d.into) enter(d.into);
  else if (d.side1) { side = +d.side1; draw(); }
  else if (d.s && t.closest('.ur')) c.decide([[i, { s: c.cur(i).s === d.s ? '' : d.s }]]);
  else if ('pen' in d) { for (const k of ['pes', 'pee', 'pet', 'pen', 'ped']) dirty.delete(k); pen = pen === row.dataset.p ? '' : row.dataset.p; draw(); }
  else if (d.nos) { more = new Set([...more].filter(x => seasonNo(x) !== seasonNo(d.nos))); if (dir === d.nos) rise(); else draw(); c.tell('Temporada removida.'); }
  else if (d.unm) c.mark((dir === null ? i.files.map(e => from(i, e)) : inside(dir)).filter(p => c.F()[p] === d.unm).map(p => [p, undefined]));
  else if ('scis' in d) c.cut(i, [row.dataset.p]);
  else if ('hv1' in d) c.hevc(i, new Set([row.dataset.p]));
  else if ('orig' in d) adjust([row.dataset.p], () => null);
  else if (d.b) {
    const P = order(i).filter(p => pick.has(p));
    if (d.b === 's') { const v = int('bs'); if (v == null) c.tell('Escreva o número da temporada.'); else adjust(P, r => { delete r.d; r.s = v; return r; }); }
    else if (d.b === 'e') { const v = int('be'); if (v != null) adjust(P, (r, p) => { r.e = v + P.indexOf(p); return r; }); }
    else if (d.b === 'd') { const v = clean($('bd').value); if (!v) c.tell('Escreva o nome da pasta.'); else adjust(P, r => { delete r.s; r.d = v; return r; }); }
    else if (d.b === 'orig') { c.change(P.map(p => ['R', p, undefined]).concat(P.filter(p => ['dup', 'rev'].includes(c.F()[p])).map(p => ['F', p, undefined]))); }
    else if (d.b === 'undup' || d.b === 'unrev') c.mark(P.filter(p => c.F()[p] === d.b.slice(2)).map(p => [p, undefined])); else if (d.b === 'intro') c.opening(i, new Set(P)); else if (d.b === 'hevc') c.hevc(i, new Set(P), true); else if (d.b === 'del') c.ask(P.length === 1 ? 'Excluir este arquivo da pasta?' : `Excluir ${P.length} arquivos da pasta?`, P);
    else c.mark(P.map(p => [p, d.b]));
  } else if (d.file) { const p = t.closest('[data-f]').dataset.f; c.mark([[p, c.F()[p] === d.file ? undefined : d.file]]); }
  else c.onGroup(t, c.groups(i));
});
// texto digitado e ainda não confirmado, por campo
const dirty = new Map();
$('u1').addEventListener('input', e => { if (e.target.id && e.target.matches('input:not([type=checkbox])')) dirty.set(e.target.id, e.target.value); });
$('u1').addEventListener('change', e => {
  dirty.delete(e.target.id);
  const i = it(); if (!i) return; const t = e.target, row = t.closest('[data-p]'), p = row?.dataset.p;
  if (t.id === 'un') { const n = t.value.replace(/[/\\:*?"<>|]/g, '').trim() || i.n; later(() => { if (n !== c.cur(i).n) c.decide([[i, { n, s: 'ok' }]]); else draw(); }); }
  else if (t.id === 'ud') c.decide([[i, { d: t.value, s: 'ok' }]]);
  else if (t.id === 'us') { sort = t.value; draw(); }
  else if (t.matches('.ckp')) { if (t.checked) pick.add(p); else pick.delete(p); draw(); }
  else if ('allin' in t.dataset) { for (const q of inside(t.closest('[data-card]').dataset.card)) if (t.checked) pick.add(q); else pick.delete(q); draw(); }
  else if (t.id === 'pes' || t.id === 'pee') { const k = t.id === 'pes' ? 's' : 'e', v = int(t.id); later(() => adjust([p], r => { if (v == null) delete r[k]; else r[k] = v; if (k === 's') delete r.d; return r; })); }
  else if (t.id === 'pet') { const v = t.value.replace(/[/\\:*?"<>|]/g, '').trim(), now_ = epTitle(episodeOf(p)?.t || ''); later(() => adjust([p], r => { if (v && v !== now_) r.t = v; else delete r.t; return r; })); }
  else if (t.id === 'pen') { const v = t.value.replace(/[/\\:*?"<>|]/g, '').trim(); later(() => adjust([p], r => { if (v) r.n = v; else delete r.n; return r; })); }
  else if (t.id === 'ped') { const v = clean(t.value); later(() => adjust([p], r => { r.d = v; delete r.s; return r; })); }
});
$('u1').addEventListener('dragstart', e => { const r = e.target.closest?.('.fi'); if (!r) return; const p = r.dataset.p; dragged = pick.has(p) ? [...pick] : [p]; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', base(p)); if (side) setTimeout(() => { if (!dragged) return; $('dock').innerHTML = '<b>Soltar em</b>' + dirs.filter(d => d).map(d => `<span data-in="${c.E(d)}">${c.E(d)}</span>`).join(''); $('dock').hidden = dirs.length < 2; }); });
$('dock').addEventListener('dragover', e => { const x = e.target.closest?.('[data-in]'); if (dragged && x) { e.preventDefault(); x.classList.add('over'); } });
$('dock').addEventListener('drop', e => { const x = e.target.closest?.('[data-in]'), P = dragged; if (!P || !x) return; e.preventDefault(); dragged = null; $('dock').hidden = true; into(P, x.dataset.in); });
$('u1').addEventListener('dragover', e => { const o = dragged && side && e.target.closest?.('[data-card]'); $('u1').querySelector('.over')?.classList.remove('over'); if (o) { e.preventDefault(); o.classList.add('over'); } });
$('u1').addEventListener('drop', e => { const o = dragged && side && e.target.closest?.('[data-card]'), P = dragged; dragged = null; $('dock').hidden = true; if (!o) return; e.preventDefault(); into(P, o.dataset.card); });
document.addEventListener('dragend', () => { dragged = null; $('u1').querySelector('.over')?.classList.remove('over'); });
addEventListener('popstate', () => c && c.route());

/* ---------- nomes em português ---------- */
let words = [], turn = 0;
export function dub() {
  const i = it(); if (!i) return;
  const only = dir === null ? null : new Set((shown.get(dir) || []).map(m => m[0]));
  words = english(i, c.R()).filter(x => !only || only.has(x.src)).sort((a, b) => a.q.s - b.q.s || a.q.e[0] - b.q.e[0]); words.forEach(x => { x.on = !!x.pt; });
  $('bt').textContent = `Nomes em português: ${c.cur(i).n}`; $('bmsg').textContent = words.some(x => !x.pt) ? 'Busque os títulos oficiais, ou escreva você mesmo.' : 'O português já está no nome do arquivo. Aplicar deixa só ele.';
  $('bau').hidden = !canTranslate(); rows(); $('dub').showModal();
}
function rows() {
  const { E } = c, n = words.filter(x => x.on && x.pt).length, left = words.filter(x => !x.pt).length;
  $('bl').innerHTML = words.map((x, k) => `<div class="bw" data-n="${k}"><input type="checkbox" class="ckp" ${x.on ? 'checked' : ''} ${x.pt ? '' : 'disabled'} aria-label="Trocar o nome de ${E(x.t)}"><span class="num">T${x.q.s} E${x.q.e.join('-')}${x.q.l || ''}</span><div><small>${E(x.t)}</small><input class="bi" value="${E(x.pt)}" placeholder="sem título em português ainda" aria-label="Título em português"></div>${x.by ? `<em class="${x.by === 'automático' ? 'z-rev' : 'z-ok'}">${E(x.by)}</em>` : ''}</div>`).join('');
  $('bok').disabled = !n; $('bok').textContent = n ? `Usar ${n === 1 ? '1 nome' : `${n} nomes`}` : 'Usar os nomes'; $('bgo').hidden = !left; $('bau').disabled = !left; $('bau').textContent = `Traduzir ${left === 1 ? '1 que falta' : `os ${left} que faltam`} (automático)`;
}
const work = async f => { const me2 = ++turn, say = t => { if (me2 === turn) $('bmsg').textContent = t; }; $('bgo').disabled = $('bau').disabled = true; try { await f(say, () => me2 === turn); } finally { $('bgo').disabled = false; if (me2 === turn) rows(); } };
$('bgo').onclick = () => work(async (say, live) => {
  const was = new Set(words.filter(x => x.pt)), err = await find(it(), words, say); if (!live()) return;
  const n = words.filter(x => x.pt && !was.has(x)); n.forEach(x => { x.on = true; }); const left = words.filter(x => !x.pt).length;
  say(err.length ? `${err.join(' e ')} não respondeu. Tente de novo.` : `${n.length ? `Achei ${n.length} ${n.length === 1 ? 'título oficial' : 'títulos oficiais'}.` : 'Não achei títulos oficiais para estes.'}${left ? ` Faltam ${left}.${tvdbHint()}` : ''} Confira antes de usar.`);
});
const tvdbHint = () => c.me.tv ? '' : ' Com o TheTVDB conectado, nos Ajustes, pode achar mais.';
$('bau').onclick = () => work(async (say, live) => {
  const L = words.filter(x => !x.pt);
  try { await translate(L, say); if (!live()) return; L.forEach(x => { x.on = true; }); say('Tradução feita pelo navegador, ao pé da letra. Não é o título oficial, então confira.'); }
  catch { say('O tradutor deste navegador não está disponível. Funciona no Chrome de computador.'); }
});
$('bl').oninput = e => { const x = words[e.target.closest('.bw')?.dataset.n]; if (x && e.target.matches('.bi')) { x.pt = e.target.value; x.by = 'seu'; } };
$('bl').onchange = e => { const x = words[e.target.closest('.bw')?.dataset.n]; if (!x) return; if (e.target.matches('.ckp')) x.on = e.target.checked; else { x.pt = e.target.value.replace(/[/\\:*?"<>|]/g, '').trim(); x.on = !!x.pt; x.by = x.pt ? 'seu' : ''; } rows(); };
$('bn').onclick = () => $('dub').close();
$('dub').onclose = () => { turn++; };
$('bok').onclick = () => {
  const L = words.filter(x => x.on && x.pt), M = new Map(L.map(x => [x.src, x.pt.replace(/[/\\:*?"<>|]/g, '').trim()])); $('dub').close();
  adjust([...M.keys()], (r, p) => { r.t = M.get(p); return r; }); c.redo(it());
  c.tell(`${M.size} ${M.size === 1 ? 'nome trocado' : 'nomes trocados'} no plano. Nada mudou na pasta ainda.`);
};
