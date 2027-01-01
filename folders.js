// Visão de pastas em Organizar: categoria, título, temporada e arquivo, uma linha para cada, sem sair da lista.
import { from } from './tree.js';

const STEP = 40, num = n => n.toLocaleString('pt-BR'), many = (n, a, b) => `${num(n)} ${n === 1 ? a : b}`;
const FOLD = '<svg class="fic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>', FILM = '<svg class="fic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM10 9l5 3-5 3z"/></svg>';
let c = null; const shown = {}, inside = new Set();
export const setup = x => { c = x; };
// pastas abertas de cada categoria, lembradas de uma visita para outra
const opened = () => c.me.fo ||= {};
const sort = (a, b) => a.localeCompare(b, 'pt', { numeric: true });

function file(i, e, name) {
  const p = from(i, e), v = c.me.F[p], tag = v === 'dup' ? 'Vai sair: duplicata' : v === 'rev' ? 'Vai para revisar' : '';
  return `<li class="fr fv">${FILM}<div class="fn"><button class="epn" data-ep="${c.E(p)}">${c.E(name)}</button></div>${tag ? `<em>${tag}</em>` : ''}<span class="fkd"><b class="k${c.cls(e[2])}">${c.CODEC[e[2]]}</b>${e[3] ? ' ' + c.RES[e[3]] : ''}</span><span class="fg">${c.mb(e[1])}</span>${c.tools(p)}</li>`;
}
// o que há dentro de uma pasta do título: subpastas primeiro, depois os arquivos
function dir(i, at) {
  const subs = new Map(), files = [];
  for (const e of i.files) { const n = i.loose ? e[0] || i.r : e[0]; if (!n.startsWith(at)) continue; const r = n.slice(at.length), k = r.indexOf('/'); if (k < 0) files.push([r, e]); else { const s = r.slice(0, k), g = subs.get(s) || [0, 0]; g[0]++; g[1] += e[1]; subs.set(s, g); } }
  return `<ul>${[...subs].sort((a, b) => sort(a[0], b[0])).map(([s, [n, g]]) => { const key = i.id + '\n' + at + s + '/', on = inside.has(key); return `<li><div class="fr fs"><button class="fx" data-in="${c.E(key)}" aria-expanded="${on}" aria-label="${on ? 'Fechar' : 'Abrir'} ${c.E(s)}"></button>${FOLD}<span class="fn">${c.E(s)}</span><span class="fkd">${many(n, 'vídeo', 'vídeos')}</span><span class="fg">${c.gb(g)}</span></div>${on ? dir(i, at + s + '/') : ''}</li>`; }).join('')}${files.sort((a, b) => sort(a[0], b[0])).map(([r, e]) => file(i, e, r)).join('')}</ul>`;
}
export function row(i) {
  const p = c.cur(i), on = inside.has(i.id), fim = c.done(i), to = c.name(i, p), new_ = p.s === 'ok' || !p.s ? to !== i.r || i.loose : false;
  const what = fim ? '' : p.s === 'rev' ? 'Vai para "Para revisar"' : new_ ? `${i.loose ? 'Ganha a pasta' : 'Vira'} ${c.E(to)}` : p.s === 'skip' ? 'Fica como está' : '';
  return `<div class="tt${fim ? ' fim' : ''}${p.s ? ' s-' + p.s : ''}" data-k="${i.ix}"><div class="fr ft_"><button class="fx" data-in="${c.E(i.id)}" aria-expanded="${on}" aria-label="${on ? 'Fechar' : 'Ver dentro de'} ${c.E(p.n)}"></button>${c.cov(i)}<div class="fn"><button class="nt" data-ti="${i.ix}">${c.E(i.r)}</button>${what ? `<small>${what}</small>` : ''}</div>${(q => q ? q.replace(/ <small>.*/, '') : '')(c.quality.title(i))}${c.duo(i).length ? '<em class="z-ok">Para comparar</em>' : ''}<span class="fkd">${`<x-t>${Object.entries(i.k).filter(x => +x[0]).map(([k]) => `<b class="k${c.cls(+k)}">${c.CODEC[k]}</b>`).join(' ')}</x-t>`}${i.v > 1 ? ` ${num(i.v)} vídeos` : ''}</span><span class="fg">${c.gb(i.g)}</span><span class="fb" role="group" aria-label="Decisão">${fim ? `<em class="z-fim">✓ Organizado</em><button class="lk hov" data-nofim="${i.ix}">Desmarcar</button>` : c.states.map(([k, t]) => `<button data-s="${k}" aria-pressed="${p.s === k}">${t}</button>`).join('')}</span></div>${on ? dir(i, '') : ''}</div>`;
}
// L já vem filtrada e na ordem. all: há busca ou filtro, então tudo que tem resultado aparece aberto.
export function html(L, all) {
  const G = ['F', 'S', 'D'].map(k => [k, L.filter(i => i.c === k)]).filter(x => x[1].length); if (!G.length) return '<p>Nenhum título com esses filtros.</p>';
  return G.map(([k, T]) => {
    const on = all || !!opened()[k], R = T.filter(i => !c.done(i)), F = T.filter(c.done), n = shown[k] || STEP, m = c.simple(T), fs = all || !!opened()[k + '+'];
    return `<section class="fc"><div class="gh"><button class="fz" data-cat_="${k}" aria-expanded="${on}"><span class="fx"></span>${FOLD}<b style="color:var(--${k})">${c.E(c.label(k))}</b><span>${many(T.length, 'título', 'títulos')}, ${c.gb(T.reduce((a, i) => a + i.g, 0))}</span><span class="fp"><i><u style="width:${F.length / T.length * 100}%"></u></i>${num(F.length)} de ${num(T.length)} organizados</span></button>${on && m ? `<button data-all="${k}">Aplicar ${many(m, 'simples', 'simples')}</button>` : ''}</div>${on ? `<div class="fl">${R.slice(0, n).map(row).join('') || '<p class="sub">Tudo organizado aqui.</p>'}${R.length > n ? `<button class="more" data-up="${k}">Mostrar mais ${Math.min(STEP, R.length - n)} de ${num(R.length - n)}</button>` : ''}${F.length ? `<button class="ge" data-cat_="${k}+" aria-expanded="${fs}"><span class="fx"></span>${many(F.length, 'organizado', 'organizados')}</button>${fs ? F.map(row).join('') : ''}` : ''}</div>` : ''}</section>`;
  }).join('');
}
export const less = () => { for (const k in shown) delete shown[k]; };
// true quando o clique era daqui
export function click(e) {
  const t = e.target.closest('button'), d = t?.dataset || {};
  if (d.cat_) { const o = opened(); if (o[d.cat_]) delete o[d.cat_]; else o[d.cat_] = 1; c.keep(); c.list(`[data-cat_="${d.cat_}"]`); return true; }
  if (d.up) { shown[d.up] = (shown[d.up] || STEP) + STEP; c.list(); return true; }
  if (d.all) { c.apply(d.all); return true; }
  const v = !t && !String(getSelection()) && e.target.closest('.fv')?.querySelector('[data-ep]'); if (v) { c.sheet(v.dataset.ep); return true; }
  const line = !t && !e.target.closest('.fv') && !String(getSelection()) && e.target.closest('.fr')?.querySelector('.fx'), key = d.in ?? line?.dataset?.in; if (key === undefined) return false;
  if (inside.has(key)) inside.delete(key); else inside.add(key); const a = e.target.closest('.tt'), i = c.at(a.dataset.k); a.outerHTML = row(i);
  document.querySelector(`#list [data-in="${CSS.escape(key)}"]`)?.focus({ preventScroll: true }); return true;
}
