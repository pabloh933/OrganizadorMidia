// Aba Padrão: o que aparece em cada nome, com exemplo feito dos próprios títulos.
import { BASE, NEED, WORDS, add, brackets, drop, guess, has } from './pattern.js';
import { folderName } from './tree.js';
import { seasonDir, seasonOfFolder } from './names.js';

const $ = i => document.getElementById(i), base = p => p.split('/').pop();
const WORD = { nome: 'Nome', ano: 'Ano', temporada: 'Temporada', episodio: 'Número (S01E01)', titulo: 'Título do episódio', qualidade: 'Qualidade', formato: 'Formato', origem: 'Origem' };
const FOLD = ['nome', 'ano', 'qualidade', 'formato', 'origem'];
const PARTS = { D: FOLD, S: FOLD, F: FOLD, T: ['temporada', 'ano', 'qualidade', 'formato', 'origem'], E: ['nome', 'ano', 'episodio', 'titulo', 'qualidade', 'formato', 'origem'], M: FOLD };
const LINE = '{nome} ({ano}) - {qualidade} - {formato}', SIMPLE = '{nome} ({ano})';
// jogos prontos: o que cada um muda
const SETS = [
  ['Desenhos com qualidade e formato', 'Séries, filmes e arquivos ficam simples.', { D: LINE, S: SIMPLE, F: SIMPLE, T: '{temporada}', E: BASE.E, M: SIMPLE }],
  ['Só nome e ano', 'É o que o Jellyfin recomenda para as pastas.', { D: SIMPLE, S: SIMPLE, F: SIMPLE, T: '{temporada}', E: BASE.E, M: SIMPLE }],
  ['Pastas com qualidade e formato', 'Os arquivos ficam com o nome simples.', { D: LINE, S: LINE, F: LINE, T: '{temporada}', E: BASE.E, M: SIMPLE }],
  ['Tudo com qualidade e formato', 'Pastas dos títulos e arquivos.', { D: LINE, S: LINE, F: LINE, T: '{temporada}', E: BASE.E + ' - {qualidade} - {formato}', M: LINE }],
];
let c = null, wait = 0;
export const setup = x => { c = x; };
const tpl = () => c.me.opt.tpl;
const set = (k, v) => { if (!has(v, NEED[k])) { c.tell(`Este nome precisa da peça "${WORD[NEED[k]]}".`); draw(); return; } c.opt('tpl', { ...tpl(), [k]: v }); };
const show = t => t.replace(/\{(\w+)\}/g, (_, k) => k in WORD ? WORD[k].replace(/ \(.*/, '') : k);

// pares [hoje, fica, título] de cada tipo de nome
function survey() {
  const R = { D: [], S: [], F: [], T: [], E: [], M: [] }, L = c.items(), seen = new Set();
  for (const i of L) { const p = c.cur(i); if (p.s !== 'skip' && p.s !== 'rev' && 'DSF'.includes(p.d)) R[p.d].push([i.loose ? '' : i.r, folderName(i, p, c.full(), c.me.F), i]); }
  for (const [src, to, e, i, , home] of c.moves(L)) {
    const p = c.cur(i); if (p.s === 'skip' || p.s === 'rev' || !home || !to.startsWith(home + '/')) continue;
    R[i.c === 'F' ? 'M' : 'E'].push([base(src), base(to), i]);
    if (i.c === 'F') continue;
    const b = to.slice(home.length + 1).split('/').slice(0, -1).pop() || '', s = seasonOfFolder(b + '/x'); if (!s) continue;
    const k = i.id + '|' + to.slice(0, to.lastIndexOf('/')); if (seen.has(k)) continue; seen.add(k);
    const a = i.loose ? '' : src.slice(i.id.length + 1).split('/').slice(0, -1).find(d => seasonOfFolder(d + '/x') === s) || ''; R.T.push([a, b, i]);
  }
  return R;
}
// três exemplos de títulos diferentes, começando pelos que mudam e têm mais peças
function samples(L) {
  const out = [], used = new Set(), M = L.filter(x => x[0] !== x[1]).sort((a, b) => !a[0] - !b[0] || b[1].split(/ - |\(|\[/).length - a[1].split(/ - |\(|\[/).length);
  for (const x of [...M, ...L]) { if (used.has(x[2])) continue; used.add(x[2]); out.push(x); if (out.length === 3) break; }
  return out;
}

// títulos com episódios em inglês
function foreign() {
  const L = c.items().filter(i => i.en > 2).sort((a, b) => b.en - a.en); if (!L.length) return '';
  return `<h2>Episódios com nome em inglês</h2><p class="sub">${L.reduce((a, i) => a + i.en, 0).toLocaleString('pt-BR')} episódios em ${L.length} títulos. O site busca o título oficial em português, você confere e escolhe.</p><div class="now">${L.map(i => `<p><b>${i.en}</b><button class="nt" data-ti="${i.ix}">${c.E(c.cur(i).n)}</button><button data-dub="${i.ix}">Trocar para português</button></p>`).join('')}</div>`;
}
export function draw() { clearTimeout(wait); wait = setTimeout(paint, 30); }
function paint() {
  if (c.hidden()) return;
  const { E, me } = c, o = me.opt, R = survey(), act = document.activeElement?.id, at = document.activeElement?.selectionStart;
  const card = (k, name, note, sw) => {
    const L = R[k], same = L.filter(x => x[0] === x[1]).length, ch = L.length - same, t = tpl()[k], on = !sw || o[sw], mine = 'DSF'.includes(k);
    if (!L.length) return '';
    const G = new Map(); if (mine) for (const i of c.items()) if (!i.loose && c.cur(i).d === k) { const g = guess(i.r, i.n); if (g) G.set(g, (G.get(g) || 0) + 1); }
    const now = [...G].filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 5), todo = mine ? c.items().filter(i => c.easy(i) && c.cur(i).d === k) : [];
    return `<div class="pd${on ? '' : ' off'}" data-k="${k}"><div class="ph2"><h3>${E(name)}</h3><span>${on ? `${same.toLocaleString('pt-BR')} de ${L.length.toLocaleString('pt-BR')} já ${same === 1 ? 'está' : 'estão'} assim` : 'Fica como está'}</span></div>
<div class="chs" role="group" aria-label="O que aparece em ${E(name)}">${PARTS[k].map(x => `<button data-tok="${x}" aria-pressed="${has(t, x)}" ${x === NEED[k] ? 'disabled' : ''}>${WORD[x]}</button>`).join('')}</div>
<label class="mo">Modelo <input id="tp${k}" value="${E(t)}" spellcheck="false" autocomplete="off"></label>${note ? `<p class="sub">${note}</p>` : ''}
<ul class="ex">${samples(L).map(([a, b, i]) => `<li><span>${a ? E(a) : k === 'T' ? 'episódios fora de temporada' : 'vídeo solto, sem pasta'}</span><button class="nt" data-ti="${i.ix}">${E(b)}</button></li>`).join('')}</ul>
${now.length > 1 ? `<details><summary>Como suas pastas estão hoje</summary><div class="now">${now.map(([g, n]) => `<p><b>${n}</b><span>${E(show(g))}</span>${g === t ? '<em>em uso</em>' : `<button data-use="${E(g)}">Usar este</button>`}</p>`).join('')}</div></details>` : ''}
${mine && on ? `<button class="pri" data-plan ${todo.length ? '' : 'disabled'}>${todo.length ? `Colocar no plano ${todo.length === 1 ? '1 título' : `${todo.length} títulos`}` : 'Todos já têm decisão ou precisam de conferência'}</button>` : ''}</div>`;
  };
  const full = Object.entries(SETS).find(([, s]) => Object.keys(s[2]).every(k => s[2][k] === tpl()[k]))?.[0], extra = /\{(?!temporada)/.test(tpl().T);
  $('pdl').innerHTML = `<div class="sets">${SETS.map(([a, b], n) => `<button data-set="${n}" aria-pressed="${String(n) === full}"><b>${a}</b><span>${b}</span></button>`).join('')}</div>
<div class="opts"><label class="ck"><input type="checkbox" data-sw="dir" ${o.dir ? 'checked' : ''}> Renomear as pastas dos títulos</label><label class="ck"><input type="checkbox" data-sw="sea" ${o.sea ? 'checked' : ''}> Arrumar em pastas de temporada</label><label class="ck"><input type="checkbox" data-sw="ren" ${o.ren ? 'checked' : ''}> Renomear os arquivos</label></div>
<div class="opts"><label>Formato <select data-op="fmt">${Object.entries(WORDS).map(([k, w]) => `<option value="${k}"${o.fmt === k ? ' selected' : ''}>${w.join(' e ')}</option>`).join('')}</select></label><label>4K <select data-op="k4"><option value="">2160p</option><option value="1"${o.k4 ? ' selected' : ''}>4K</option></select></label><label>Separar com <select data-op="br"><option value="">traço: Nome - 1080p</option><option value="1"${/\[\{/.test(Object.values(tpl()).join('')) ? ' selected' : ''}>colchetes: Nome [1080p]</option></select></label><label>Temporada <select data-op="season">${['1', 'Temporada', 'Season'].map(k => `<option value="${k}"${o.season === k ? ' selected' : ''}>${seasonDir(k, 1)}</option>`).join('')}</select></label></div>
<h2>Pastas</h2><div class="pds">${card('D', c.label('D'), '', 'dir')}${card('S', c.label('S'), '', 'dir')}${card('F', c.label('F'), '', 'dir')}${card('T', 'Temporadas', extra ? '<b>Atenção:</b> com mais coisas no nome, o Jellyfin pode não reconhecer a temporada.' : 'O Jellyfin reconhece "1 Temporada", "Temporada 01" e "Season 01".', 'sea')}</div>
<h2>Arquivos</h2><div class="pds">${card('E', 'Episódios', '', 'ren')}${card('M', 'Filmes', '', 'ren')}</div>${foreign()}`;
  for (const [k, v] of dirty) if ($(k)) $(k).value = v;
  if (act && $(act) && $('pdl').contains($(act))) { $(act).focus(); if (at != null) try { $(act).setSelectionRange(at, at); } catch { /* campo sem cursor */ } }
}

$('pdl').addEventListener('click', e => {
  const t = e.target.closest('button'), d = t?.dataset, k = t?.closest('[data-k]')?.dataset.k; if (!t) return;
  if (d.dub) { c.dub(c.items()[d.dub]); return; }
  if (d.set) c.opt('tpl', { ...SETS[d.set][2] });
  else if (d.tok) set(k, has(tpl()[k], d.tok) ? drop(tpl()[k], d.tok) : add(tpl()[k], d.tok));
  else if (d.use) set(k, d.use);
  else if ('plan' in d) { const L = c.items().filter(i => c.easy(i) && c.cur(i).d === k); c.decide(L.map(i => [i, { s: 'ok' }])); c.tell(`${L.length} ${L.length === 1 ? 'título entrou' : 'títulos entraram'} no plano. Nada mudou na pasta ainda.`); draw(); }
});
// modelo digitado e ainda não confirmado
const dirty = new Map();
$('pdl').addEventListener('input', e => { if (e.target.id.startsWith('tp')) dirty.set(e.target.id, e.target.value); });
$('pdl').addEventListener('change', e => {
  const t = e.target, d = t.dataset; dirty.delete(t.id);
  if (d.sw) c.opt(d.sw, t.checked);
  else if (d.op === 'br') c.opt('tpl', Object.fromEntries(Object.entries(tpl()).map(([k, v]) => [k, brackets(v, !!t.value)])));
  else if (d.op) c.opt(d.op, d.op === 'k4' ? !!t.value : t.value);
  else if (t.id.startsWith('tp')) set(t.id.slice(2), t.value.replace(/[/\\:*?"<>|]/g, '').replace(/\{\s*(\w+)\s*\}/g, (m, x) => x.toLowerCase() in WORD ? `{${x.toLowerCase()}}` : '').trim() || BASE[t.id.slice(2)]);
});
