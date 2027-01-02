import { VIDEO, barred, catOf, episodeOf, cleanName, fold, legal, safe, seasonDir, yearOf } from './names.js';
import { CODEC } from './media.js';
import { foreign } from './intro.js';
import { buildCatalog, heir, piece, readFormats } from './scan.js';
import { away, inner, remap, sane, where, without } from './catalog.js';
import { lookup, login, tvdb, nap } from './online.js';
import { study } from './gaps.js';
import { moves, grow, sorted, from, branch, owner, folderName, alike, aside, beside, origin, trail, REVIEW, DUPS } from './tree.js';
import { BASE } from './pattern.js';
import * as standard from './standard.js';
import { HIDE, erase, folder, relocate, joined, oops, stopped, why } from './disk.js';
import * as page from './title.js';
import { describe, space } from './plan.js';
import { english } from './dub.js';
import * as cutter from './cut.js';
import * as split from './split.js';
import * as player from './player.js';
import * as hidden from './hidden.js';
import * as notice from './notice.js';
import * as backup from './backup.js';
import * as convert from './convert.js';
import * as monitor from './monitor.js';
import * as folders from './folders.js';
import * as opening from './opening.js';
import * as episode from './episode.js';
import { lamp, mend } from './mend.js';
import * as telegram from './telegram.js';
import * as explorer from './explorer.js';
import { flag } from './float.js';
import * as calm from './calm.js';
import * as weak from './weak.js';
import * as native from './native.js';
import * as sync from './sync.js';
import * as update from './update.js';
import * as quality from './quality.js';
import * as covers from './covers.js';
import * as sweep from './sweep.js';
import { inspect, best, trust, kindOf, isSub } from './clean.js';

const $ = i => document.getElementById(i), E = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const STD = { F: 'Filmes', S: 'Series', D: 'Desenhos e Animes' }, HUE = { F: '#f59a3c', S: '#34b877', D: '#5b9bff' };
const RES = { 2160: '4K', 1080: '1080p', 720: '720p', 480: '480p ou menos', 0: '?' }, ST = { ok: 'Aplicar', skip: 'Manter', rev: 'Para revisar' };
const T = { fal: 'Faltam episódios', col: 'Coleção incompleta', rep: 'Repetido ou duas versões', mis: 'Temporada na pasta errada', ser: 'É série, está em Desenhos', des: 'É desenho, está em Séries', mix: 'Formatos misturados', men: 'Nome diz H.265, mas não é todo', sol: 'Filme solto, sem pasta', ano: 'Falta o ano', num: 'Episódios sem número padrão', sob: 'Sobras de download', exe: 'Contém um programa', d3: 'Versão 3D', ing: 'Episódios com nome em inglês', dob: 'Mais de um episódio por arquivo', esc: 'Tem arquivos que o Chrome não mostra', msg: 'Mensagem no início do vídeo' };
// título que o próprio site já organizou aparece assim, e não como "Manter"
const said = p => p.k && p.s === 'skip' ? ['fim', 'Organizado'] : [p.s, ST[p.s]];
// terminado: organizado, sem arquivo marcado para sair e sem vídeo que o Chrome esconde
const done = i => { const p = me.P[i.id]; return !!p?.k && p.s === 'skip' && !i.hid?.length && !i.files.some(e => ['dup', 'rev'].includes(me.F[from(i, e)])); };
const cls = c => [5, 4].includes(c) ? c : c ? 3 : 0;
const gb = m => m >= 1e6 ? (m / 1e6).toFixed(2).replace('.', ',') + ' TB' : (m / 1e3).toFixed(1).replace('.', ',') + ' GB';
const mb = m => m >= 1000 ? (m / 1000).toFixed(2).replace('.', ',') + ' GB' : m + ' MB', vol = m => m < 1000 ? mb(m) : gb(m);

// nome do programa de pastas do computador, para as instruções
const WIN = /win/i.test(navigator.userAgentData?.platform || navigator.platform || ''), FM = WIN ? 'Explorador de Arquivos' : 'Finder';
document.querySelectorAll('[data-fm]').forEach(e => { e.textContent = FM; });
const DAY = new Intl.DateTimeFormat('pt-BR'), day = s => DAY.format(s * 1000);

/* ---------- memória do navegador ---------- */
const KEY = 'organizador-midia';
let me = { P: {}, W: {}, V: {}, U: {}, F: {}, R: {}, N: {}, G: {}, J: {}, K: {}, A: {}, Q: {}, free: 0, D: [], tv: '', at: '', X: [], opt: { season: '1', ren: true, dir: true, sea: true, all: true, side: 1, fmt: 'H265', k4: false, tpl: {} } };
const OPT0 = { ...me.opt, tpl: BASE }, plain_ = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
try {
  const o = plain_(JSON.parse(localStorage.getItem(KEY) || '{}'));
  me = { ...me, ...o, opt: { ...me.opt, ...plain_(o.opt) } };
  // só entra o que tem a forma certa: um dado estragado não pode impedir o site de abrir
  for (const k of 'PWVUFRNG') me[k] = plain_(o[k]); for (const k of 'JKAQ') me[k] = plain_(o[k]);
  for (const k in me.A) if (!(me.A[k]?.n >= 0 && me.A[k].m > 0)) delete me.A[k];
  for (const k in me.J) if (typeof me.J[k]?.to !== 'string') delete me.J[k];
  for (const m of [me.P, me.R]) for (const k in m) if (m[k] !== plain_(m[k])) delete m[k];
  for (const k in me.N) if (!Array.isArray(me.N[k])) delete me.N[k];
  for (const k in me.G) if (!(me.G[k] > 0)) delete me.G[k];
  me.D = (Array.isArray(o.D) ? o.D : []).filter(d => typeof d?.[0] === 'string' && typeof d[1] === 'string'); me.X = (Array.isArray(o.X) ? o.X : []).filter(x => typeof x === 'string' && x);
  for (const k of ['tv', 'at']) if (typeof me[k] !== 'string') me[k] = '';
  me.free = o.free >= 0 ? +o.free : me.D.reduce((a, d) => a + (+d[2] || 0), 0);
} catch { /* começa vazio */ }
me.opt.tpl = { ...BASE, ...Object.fromEntries(Object.entries(plain_(me.opt.tpl)).filter(([k, v]) => k in BASE && typeof v === 'string' && v)) };
tvdb.token = me.tv;
// outra aba assumiu: esta não grava mais nada
let mine = true;
const keep = () => { if (!mine) return; try { me.tv = tvdb.token; localStorage.setItem(KEY, JSON.stringify(me)); sync.touch(); } catch { say('O navegador não deixou salvar as escolhas. Copie o resumo antes de fechar.'); } };
const idb = new Promise(ok => { try { const r = indexedDB.open(KEY, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); } });
let told = false; const full = () => { if (!told) { told = true; warn('O navegador não conseguiu guardar a última leitura: o espaço dele pode ter acabado. Libere espaço no disco do computador e releia a pasta.'); } };
const kv = async (mode, fn) => { const d = await idb; if (!d) return; return new Promise(ok => { try { const t = d.transaction('kv', mode), r = fn(t.objectStore('kv')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => { ok(); if (mode === 'readwrite') full(); }; } catch { ok(); } }); };
const put = (k, v) => mine ? kv('readwrite', s => s.put(v, k)) : null, take = k => kv('readonly', s => s.get(k));

/* ---------- estado ---------- */
let cat = null, I = [], by = new Map(), lim = 50, hist = [], stop = false, busy = false, netRun = 0, handle = null, INS = null, LIVE = new Map();
const cur = i => ({ s: '', n: i.n, d: i.tip || i.d, ...me.P[i.id] });
const label = c => c.startsWith('x:') ? c.slice(2) : cat?.cats[c] || STD[c];
const dests = () => ['F', 'S', 'D', ...me.X.map(n => 'x:' + n)];
// o padrão escolhido, mais os nomes que se repetem em títulos diferentes
let two_ = null, lot = null;
const O = () => ({ ...me.opt, two: two_ ||= alike(I, cur) });
// diz se um caminho já tem dono fora dos títulos de L
const taken = L => {
  const S = new Set(L);
  // vídeo vazio e sem formato é sobra de uma cópia que parou: não segura o nome
  if (!lot) { lot = new Map(); for (const i of I) for (const e of i.files) if (e[1] || e[2]) lot.set(from(i, e).toLowerCase(), [e[2], i]); for (const p of cat.extra || []) lot.set(p.toLowerCase(), [0, owner(by, p)]); for (const h of cat.held || []) lot.set(h[0].toLowerCase(), [h[2], null]); }
  return k => { const x = lot.get(k); return x && !S.has(x[1]) ? x[0] : undefined; };
};
const lay = (L, as, all, F = me.F, extra = cat.extra) => moves(L, as, label, O(), all, F, extra, me.R, taken(L));

let hold = 0, reading = false, ground = false, run_ = false;
// aviso curto que o progresso em segundo plano não apaga na hora
function tell(t) { ground = false; say(t); hold = Date.now() + 6000; }
// aviso que fica até ser resolvido
function warn(t) { const q = !t && half(); if (q) t = HALF; $('warn').hidden = !t; $('warnt').textContent = t || ''; $('warna').textContent = half() ? 'Arrumar e reler' : 'Reler a pasta'; }
// troca de arquivo que parou no meio, nesta pasta
const half = () => cat && me.Q?.[cat.root], HALF = 'A última troca de arquivo parou no meio, porque a aba fechou ou a rede caiu. O original não foi apagado. Clique em "Arrumar e reler" para deixar tudo no lugar.';
// o: { h: o que está fazendo, f: nome do arquivo, m: números }. Sem ele, a primeira frase é o título e o resto vai embaixo
function say(t, p, canStop, o) {
  if ($('cfg').open && p === undefined) { $('cfm').hidden = !t; $('cfm').textContent = t || ''; }
  const on = !!t && p >= 0, cut = on && !o ? t.search(/\. (?=\p{Lu})/u) : -1;
  $('msg').hidden = !t; $('msg').classList.toggle('prg', on); $('msgp').textContent = on ? `${Math.round(p * 100)}%` : ''; $('msgt').title = on ? t : '';
  if (o) $('msgt').innerHTML = `<b>${E(o.h)}</b> ${E(o.f)}`; else $('msgt').textContent = on ? cut < 0 ? t : t.slice(0, cut) : t || ''; $('msgm').textContent = o ? o.m.filter(Boolean).join('  ·  ') : cut < 0 ? '' : t.slice(cut + 2);
  $('msx').hidden = busy && canStop; run_ = !!t && (canStop || p >= 0); flag(t, run_, canStop && !busy);
  $('bar').hidden = !(p >= 0); if (p >= 0) $('bar').value = p;
  $('stop').hidden = !canStop; $('usb').hidden = $('cvo').hidden = !canStop || me.op !== 'converter'; $('msg').classList.toggle('cvgo', !$('cvo').hidden);
}

// recolhida, a barra vira uma pílula no canto
const fold_ = () => { const m = !!me.mini; $('msg').classList.toggle('min', m); $('air').classList.toggle('min', m); $('mini').setAttribute('aria-expanded', !m); $('mini').title = $('mini').lastChild.textContent = m ? 'Abrir' : 'Recolher'; };
$('mini').onclick = e => { e.stopPropagation(); me.mini = me.mini ? 0 : 1; keep(); fold_(); };
$('msg').addEventListener('click', e => { if (me.mini && $('msg').classList.contains('prg') && !e.target.closest('button')) { e.stopImmediatePropagation(); $('mini').click(); } }, true);
fold_();

/* ---------- resumo de cada título ---------- */
function digest(i) {
  const s = i.st = study(i), k = i.k = {}, F = new Set(i.f0 || []);
  i.g = 0;
  for (const e of i.files) { i.g += e[1]; const v = k[e[2]] ??= [0, 0]; v[0]++; v[1] += e[1]; }
  const D = i.files.map(e => e[6]).filter(Boolean); i.d0 = D.length ? Math.min(...D) : 0; i.d1 = D.length ? Math.max(...D) : 0;
  i.v = i.files.length; i.q = [...new Set(i.files.map(e => e[3]).filter(Boolean))].sort((a, b) => b - a);
  const real = Object.keys(k).filter(c => +c), n = i.r.normalize('NFC');
  if (s.gaps.length) F.add('fal'); else F.delete('fal');
  if (i.m?.length) F.add('col');
  if (s.twice > 2 || i.eq) F.add('rep'); if (i.f0 && !i.f0.includes('rep') && s.twice < 3 && !i.eq) F.delete('rep');
  if (s.wrong) F.add('mis');
  if (real.length > 1) F.add('mix');
  if (i.c !== 'F' && /h\.? ?26?5|h256|hevc/i.test(n) && real.some(c => c !== '5')) F.add('men');
  if (i.c !== 'F' && i.v > 1 && s.none > i.v / 2) F.add('num'); else F.delete('num');
  if (i.c === 'F' && i.loose) F.add('sol');
  if (i.c === 'F' && !yearOf(cur(i).n) && !/^cole[cç][aã]o/i.test(cur(i).n)) F.add('ano'); else F.delete('ano');
  if (i.j) F.add('sob');
  if (i.x) F.add('exe');
  i.en = english(i, me.R).length; if (i.en > 2) F.add('ing'); else F.delete('ing');
  i.dob = cutter.doubles(i, me.R, me.N).length; if (i.dob > 2) F.add('dob'); else F.delete('dob');
  if (i.hid?.length) F.add('esc'); else F.delete('esc');
  if (i.files.some(e => foreign(e[5], e[0]))) F.add('msg'); else F.delete('msg');
  i.tip = '';
  if (i.tv && i.c === 'D' && !i.tv.a) { F.add('ser'); i.tip = 'S'; }
  if (i.tv && i.c === 'S' && i.tv.a) { F.add('des'); i.tip = 'D'; }
  i.f = [...F].filter(f => T[f]);
  const o = i.auto = [];
  if (!i.o) {
    if (s.twice > 2) o.push(`${s.twice} números de episódio se repetem nesta pasta.`);
    if (s.wrong) o.push(s.wrong > 1 ? `${s.wrong} episódios estão na pasta de outra temporada.` : 'Um episódio está na pasta de outra temporada.');
  }
  for (const [id, c] of Object.entries(i.eq || {})) o.push(id === i.id ? 'Há arquivos iguais entre si nesta pasta.' : `${c > 1 ? c + ' arquivos parecem iguais' : 'Um arquivo parece igual'} a outros de "${by.get(id)?.n || id}".`);
  if (s.pairs) o.push('Os episódios que faltam podem estar no mesmo arquivo do anterior.');
}

function use(c) {
  cat = c; I = c.items; by = new Map(I.map(i => [i.id, i])); two_ = lot = null; I.forEach((i, k) => { i.ix = k; delete i.hid; });
  for (const p of c.hid || []) { const i = owner(by, p); if (i) (i.hid ||= []).push(p); }
  pairs(); I.forEach(digest);
  if (!Object.keys(me.G).length) for (const [, p, m] of me.D) { const i = m && owner(by, p); if (i) me.G[i.id] = (me.G[i.id] || 0) + m; }
  // o padrão das pastas de temporada passou a ser "1 Temporada"
  if (!me.v19) { me.v19 = 1; if (me.opt.season === 'Temporada') me.opt.season = '1'; news(); }
  if (!me.v22) { me.v22 = 1; news(); }
  // marcações de versões antigas do site, acertadas uma vez só
  if (!me.v15) { if (Object.values(me.F).includes('rev')) { const x = inspect(cat, I); for (const g of [...x.same, ...x.twin]) for (const y of g) if (me.F[y.p] === 'rev') me.F[y.p] = 'dup'; } me.v15 = 1; keep(); }
  if (!me.v7) {
    const x = inspect(cat, I); let n = 0;
    for (const g of x.diff.concat(x.twin.filter(g => g.sure !== 'yes'))) for (const y of g) if (me.F[y.p]) { if (me.F[y.p] !== 'keep') n++; delete me.F[y.p]; }
    me.v7 = 1; keep(); if (n) setTimeout(() => tell(`Desmarquei ${n} ${n === 1 ? 'vídeo que tinha' : 'vídeos que tinham'} o mesmo número de outro, mas sem dar para confirmar que era cópia.`), 300);
  }
  $('start').hidden = $('olds').hidden = true; $('hero').hidden = $('work').hidden = false;
  $('where').textContent = `Lida em ${new Date(c.at).toLocaleDateString('pt-BR')}`;
  const at = room || $('fc').value;
  $('fc').innerHTML = '<option value="">Todas as pastas</option>' + ['F', 'S', 'D'].filter(k => I.some(i => i.c === k)).map(k => `<option value="${k}">${E(label(k))}</option>`).join('');
  $('fc').value = [...$('fc').options].some(o => o.value === at) ? at : '';
  if (room && !$('fc').value) outside(true);
  refresh();
}
function pairs() {
  const own = p => owner(by, p);
  for (const i of I) delete i.eq;
  for (const g of cat.same || []) { const L = g.map(own).filter(Boolean); L.forEach((i, k) => L.forEach((o, n) => { if (k !== n) { const q = i.eq ??= {}; q[o.id] = (q[o.id] || 0) + 1; } })); }
}
function refresh() {
  INS = null;
  const v = $('ff').value, on = Object.keys(T).filter(f => I.some(i => i.f.includes(f)));
  $('ff').innerHTML = '<option value="">Tudo</option><option value="x264">Tem vídeo em H.264</option><option value="xlow">Tem vídeo fraco</option><option value="xsub">Para substituir</option>' + on.map(f => `<option value="${f}">${T[f]}</option>`).join('');
  $('ff').value = [...$('ff').options].some(o => o.value === v) ? v : '';
  shelf(); list(); gaps(); formats(); tree(); tidy(); dupes(); page.draw(); todo(); standard.draw(); backup.draw();
}
const slim = () => ({ ...cat, items: I.map(({ id, top, c, r, n, d, o, z, f0, tv, m, eq, loose, j, x, files }) => ({ id, top, c, r, n, d, o, z, f0, tv, m, eq, loose, j, x, files })) });
const store = () => { sync.touch(); return put('cat', slim()); };

/* ---------- lista ---------- */
const pic = i => { const u = covers.src(i.id, me.V[i.id]); return `<span>${E((i.n[0] || '?').toUpperCase())}</span>` + (u ? `<img decoding="sync" referrerpolicy="no-referrer" alt="" src="${E(u)}">` : ''); };
const cov = i => `<button class="cv" data-cv="${i.ix}" data-ti="${i.ix}" title="Abrir ${E(i.n)}" aria-label="Abrir ${E(i.n)}">${pic(i)}</button>`;
// nome que abre a página do título
const nt = (i, t) => `<button class="nt" data-ti="${i.ix}">${E(t ?? i.n)}</button>`;
const fm = i => { const L = Object.entries(i.k).sort((a, b) => b[1][0] - a[1][0]); return L.map(([k, v]) => `<b class="k${cls(+k)}">${CODEC[k]}</b>${i.v > 1 ? ` em ${v[0]}` : ''}`).join(', ') + (i.q.length ? '. ' + i.q.map(q => RES[q]).join(' e ') : '') + (i.v > 1 ? `. Média de ${mb(Math.round(i.g / i.v))} por arquivo.` : '.') + (i.d1 ? ` <span title="É a data do arquivo no servidor">Adicionado ${day(i.d0) === day(i.d1) ? `em ${day(i.d1)}` : `de ${day(i.d0)} a ${day(i.d1)}`}.</span>` : ''); };
const IC = { see: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l12-7z"/></svg>', dir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM10 14h6m-2.5-2.5L16 14l-2.5 2.5"/></svg>', del: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>' };
const VID = /\.(mkv|mp4|m4v|avi|mov|wmv|ts|webm|mpg|mpeg)$/i;
const see = p => VID.test(p) ? `<button class="see" data-see="${E(p)}">${IC.see}Assistir</button>` : '';
const spot = p => `<button class="spot" data-dir="${E(p)}">${IC.dir}Abrir na pasta</button>`;
// versão só com ícones, para listas compridas
const tools = p => `<span class="tl">${VID.test(p) ? `<button data-see="${E(p)}" title="Assistir" aria-label="Assistir">${IC.see}</button>` : ''}<button data-dir="${E(p)}" title="Abrir na pasta" aria-label="Abrir na pasta">${IC.dir}</button><button class="del" data-del="${E(p)}" title="Excluir" aria-label="Excluir">${IC.del}</button></span>`;
const er = (e, mx, t, p) => `<div class="er">${p ? tools(p) : ''}<div>${E(t ? t + ': ' + e[0] : e[0])}</div><p><b class="k${cls(e[2])}">${CODEC[e[2]]}</b>${e[3] ? ', ' + RES[e[3]] : ''}, ${mb(e[1])}${e[4] ? `, ${e[4]} min, ${Math.round(e[1] / e[4])} MB por minuto` : ''}</p><i class="k${cls(e[2])}" style="width:${Math.max(1, e[1] / mx * 100)}%"></i></div>`;
const hit = () => {
  const q = fold($('q').value.trim()), c = $('fc').value, f = $('ff').value, s = $('fs').value;
  return I.filter(i => { const p = cur(i); return (!q || fold(i.r + ' ' + p.n).includes(q)) && (!c || i.c === c) && (!f || (f === 'x264' ? i.k[4] : f === 'xlow' ? weak.weak(i) : f === 'xsub' ? weak.wanted(i) : i.f.includes(f))) && (!s || (s === 'p' ? !p.s : s === 'fim' ? done(i) : p.s === s && !done(i))); });
};
function row(i) {
  const p = cur(i), miss = [...i.st.gaps, ...(i.m || []).map(m => m.replace(/^Falta: /, ''))], notes = [i.o, ...i.auto].filter(Boolean);
  return `<article class="it${done(i) ? ' fim' : ''}" data-k="${i.ix}">${cov(i)}<div class="inf"><h3>${nt(i, p.n)}<em class="seal">✓ Organizado</em>${done(i) ? ` <button class="lk nof" data-nofim="${i.ix}">Desmarcar</button>` : ''}</h3><p class="raw"><x-t><i style="color:var(--${i.c})">${E(i.top || label(i.c))}</i> / ${E(i.r)}. </x-t>${i.v} ${i.v > 1 ? 'vídeos' : 'vídeo'}, ${gb(i.g)}</p><x-t><p class="fm">${fm(i)}</p></x-t><div class="ib">${codec(i)}<button class="eb" data-ti="${i.ix}">Abrir</button>${i.v === 1 ? see(from(i, i.files[0])) : ''}${calm.menu('it', [i.loose ? `<button class="mk" data-mkd="${i.ix}">Criar pasta e colocar dentro</button>` : '', `<button class="spot" data-dir="${E(i.loose ? i.id : i.id + '/')}">${IC.dir}Abrir na pasta</button>`, `<button class="del" data-delt="${i.ix}">Excluir título</button>`])}</div>${i.f.length ? `<div class="tg">${i.f.map(f => `<span>${T[f]}</span>`).join('')}</div>` : ''}<x-t>${miss.length ? `<ul class="mis">${miss.map(m => `<li>Falta: ${E(m)}</li>`).join('')}</ul>` : ''}${notes.map(n => `<p class="note">${E(n)}</p>`).join('')}</x-t></div><div class="ct"><select aria-label="Pasta de destino">${pickD(p)}</select>${pickS(p)}</div></article>`;
}
// uma pasta que saiu da lista continua aparecendo no título que ainda aponta para ela
const pickD = p => [...new Set([...dests(), p.d])].map(k => `<option value="${E(k)}"${p.d === k ? ' selected' : ''}>Vai para ${E(label(k))}</option>`).join('');
const pickS = p => Object.entries(ST).map(([k, v]) => `<button data-s="${k}" aria-pressed="${p.s === k}">${v}</button>`).join('');
// formato do título: em H.264 vira o botão de converter, e o resto é só a etiqueta
const codec = i => {
  const K = Object.entries(i.k).filter(x => x[1][0]), old = K.find(([k]) => k === '4'), n = old ? convert.count(i) : 0, mix = K.length > 1;
  if (!old) return K.sort((a, b) => b[1][0] - a[1][0]).map(([k]) => `<em class="cd c${cls(+k)}">${CODEC[k]}</em>`).join(' ');
  const t = `H.264${mix ? ` em ${old[1][0].toLocaleString('pt-BR')}` : ''}`; return n ? `<button class="cd c4" data-hv="${i.ix}" title="Converter para H.265">${t}<b>Converter</b></button>` : `<em class="cd c4" title="Por enquanto, só MKV converte">${t}</em>`;
};
// título como pasta, na visão de dentro de uma categoria
function tile(i) {
  const p = cur(i), w = i.f.slice(0, 2), c = Object.keys(i.k).filter(k => +k).map(k => CODEC[k]).join(' e ');
  return `<article class="ft${p.s ? ' s-' + p.s : ''}${done(i) ? ' fim' : ''}" data-k="${i.ix}">${cov(i)}<div><h3>${nt(i, p.n)}</h3><small>${i.v.toLocaleString('pt-BR')} ${i.v > 1 ? 'vídeos' : 'vídeo'}, ${gb(i.g)}</small>${codec(i)}<x-t><small>${[c, i.q.map(q => RES[q]).join(' e ')].filter(Boolean).join(', ')}</small>${i.d1 ? `<small class="when">Adicionado em ${day(i.d1)}</small>` : ''}</x-t>${p.s ? `<em class="z-${said(p)[0]}">${p.s === 'ok' ? 'No plano' : (said(p)[0] === 'fim' ? '✓ ' : '') + said(p)[1]}</em>` : ''}${w.map((f, k) => k ? `<x-t><em>${T[f]}</em></x-t>` : `<em>${T[f]}</em>`).join('')}<x-t>${i.f.length > 2 ? `<em>e mais ${i.f.length - 2}</em>` : ''}</x-t></div></article>`;
}
const SORT = { n: (a, b) => cur(a).n.localeCompare(cur(b).n, 'pt', { numeric: true }), t: (a, b) => b.g - a.g, p: (a, b) => b.f.length - a.f.length || b.g - a.g, d: (a, b) => b.d1 - a.d1 || SORT.n(a, b) };
// a ordem escolhida, com o que já está organizado sempre no fim
const rank = L => { const by_ = SORT[me.ord] || SORT.n, D = new Map(L.map(i => [i, done(i)])); return L.sort((a, b) => (room ? 0 : D.get(a) - D.get(b)) || by_(a, b)); };
const VW = ['p', 'l', 'g'], vw = () => room ? plain ? 'l' : 'g' : VW.includes(me.vw) ? me.vw : 'p';
function list(focus) {
  const h = rank(hit()), tiles = room && !plain, tree_ = vw() === 'p';
  for (const b of document.querySelectorAll('#view button')) { b.setAttribute('aria-pressed', b.dataset.w === vw()); b.hidden = !!room && b.dataset.w === 'p'; }
  $('ford').value = SORT[me.ord] ? me.ord : 'n'; $('list').classList.toggle('gr', !room && vw() === 'g'); $('list').classList.toggle('tr', tree_);
  if (tree_) { $('list').classList.remove('fts'); $('list').innerHTML = folders.html(h, !!($('q').value.trim() || $('fc').value || $('ff').value || $('fs').value)); $('more').hidden = true; sum(); inside_(); if (typeof focus === 'string') $('list').querySelector(focus)?.focus({ preventScroll: true }); return; }
  $('list').classList.toggle('fts', !!tiles);
  $('list').innerHTML = h.slice(0, tiles ? lim * 3 : lim).map(tiles ? tile : row).join('') || '<p>Nenhum título com esses filtros.</p>'; $('more').hidden = h.length <= (tiles ? lim * 3 : lim); sum(); inside_();
}

/* ---------- dentro de uma categoria ---------- */
let room = '', plain = false, roomY = 0;
function enter(k, prev) {
  if (!I.some(i => i.c === k)) return;
  if (!room) roomY = scrollY;
  if (room !== k) lim = 50;
  room = k; $('fc').value = k; if (prev !== 'hash') { $('q').value = $('ff').value = $('fs').value = ''; history.pushState({ p: k }, '', '#pasta:' + k); }
  document.body.classList.add('room'); tab('org'); list(); if (prev !== 'hash') scrollTo(0, 0);
}
function outside(quiet) {
  if (!room) return; room = ''; document.body.classList.remove('room'); $('fc').value = $('q').value = $('ff').value = $('fs').value = ''; lim = 50;
  if (!page.now()) history.replaceState(null, '', location.pathname + location.search);
  list(); if (!quiet) scrollTo(0, roomY);
}
function inside_() {
  $('room').hidden = !room; $('fc').hidden = !!room;
  if (!room) return;
  const L = I.filter(i => i.c === room), n = f => L.filter(i => i.f.includes(f)).length, top = Object.keys(T).map(f => [f, n(f)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 6), free = L.filter(i => !cur(i).s).length, fim = L.filter(done).length;
  $('room').innerHTML = `<div class="ub"><button data-out>← Estante</button><i></i>${['F', 'S', 'D'].filter(k => k !== room && I.some(i => i.c === k)).map(k => `<button data-cat="${k}">${E(label(k))}</button>`).join('')}${solo_ && catOf(cat.cats[room] || '') === room ? calm.menu('room', ['<button data-again>Reler só esta pasta</button>']) : ''}</div><h2 class="rt">${E(label(room))}</h2><p class="fm">${L.length} ${L.length === 1 ? 'título' : 'títulos'}, ${L.reduce((a, i) => a + i.v, 0).toLocaleString('pt-BR')} vídeos, ${gb(L.reduce((a, i) => a + i.g, 0))}. <x-t>${free ? `${free} sem decisão.` : 'Todos com decisão.'}</x-t>${fim ? ` <b class="okt">${fim} ${fim === 1 ? 'organizado' : 'organizados'}.</b>` : ''}</p>${top.length ? `<div class="chs">${top.map(([f, c]) => `<button data-ff="${f}" aria-pressed="${$('ff').value === f}">${T[f]} <small>${c}</small></button>`).join('')}</div>` : ''}`;
}
$('room').onclick = e => { const t = e.target.closest('button'), d = t?.dataset; if (!t) return; if ('out' in d) { if (history.state?.p) history.back(); else outside(); } else if ('again' in d) reread(room); else if (d.cat) enter(d.cat); else if (d.ff) { $('ff').value = $('ff').value === d.ff ? '' : d.ff; lim = 50; list(); } };
$('ford').oninput = () => { me.ord = $('ford').value; keep(); lim = 50; folders.less(); list(); };
// endereço da página: #pasta:F é uma categoria, e o resto é um título
function route() {
  const m = location.hash.match(/^#pasta:([FSD])$/);
  if (m) { if (page.now()) page.leave(); enter(m[1], 'hash'); } else if (location.hash) page.fromHash(); else { if (page.now()) page.leave(); outside(); }
}
const easy = i => !cur(i).s && !cur(i).no && !i.f.includes('rep') && !i.f.includes('ano');
function sum() {
  const h = hit(), e = h.filter(easy).length, n = k => I.filter(i => cur(i).s === k && (!k || !done(i))).length;
  $('cnt').textContent = `${h.length} ${h.length === 1 ? 'título' : 'títulos'} `;
  const old = I.filter(i => i.k[4] && (!$('fc').value || i.c === $('fc').value)).length, on4 = $('ff').value === 'x264'; $('f264').hidden = !old && !on4; $('f264').textContent = `${on4 ? '✓ ' : ''}Só os em H.264 (${old})`; $('f264').setAttribute('aria-pressed', on4);
  $('unfs').hidden = $('fs').value !== 'fim' || !h.length; $('unfs').textContent = h.length === 1 ? 'Desmarcar este' : `Desmarcar os ${h.length}`;
  $('bulk').textContent = e === 1 ? 'Aplicar 1 sugestão simples' : `Aplicar ${e} sugestões simples`; $('bulk').disabled = !e;
  $('st').innerHTML = [['Para organizar', n(''), 'p'], ['No plano', n('ok'), 'ok'], ['Manter', n('skip'), 'skip'], ['Organizados', I.filter(done).length, 'fim'], ['Para revisar', n('rev'), 'rev']].map(([a, b, k]) => `<button class="gls${b ? '' : ' z'}" data-f="${k}" aria-pressed="${$('fs').value === k}"><b>${b}</b>${a}</button>`).join('');
  $('out').value = I.filter(i => cur(i).s).map(i => { const p = cur(i); return said(p)[1] + ': ' + i.id + (p.s === 'ok' ? '  →  ' + label(p.d) + '/' + folderName(i, p, O(), me.F) : ''); })
    .concat(Object.keys(me.F).filter(p => me.F[p] === 'rev').sort().map(p => 'Para revisar (arquivo): ' + p)).concat(marks('dup').sort().map(p => 'Duplicata (arquivo): ' + p)).concat(me.D.map(([d, p]) => `Já excluído em ${d.split('-').reverse().join('/')}: ${p}`)).concat(I.some(i => cur(i).s === 'ok') ? [`Pastas de temporada: ${seasonDir(me.opt.season, 1)}. Padronizar nomes dos arquivos: ${me.opt.ren ? 'sim' : 'não'}.`] : []).concat(wants().filter(g => me.W[g.id] === 'q').map(g => `Quero completar: ${g.t}, ${g.w}`)).concat(weak.lines().map(t => 'Quero substituir: ' + t)).join('\n') || 'Nenhuma escolha ainda.';
}
function shelf() {
  $('shelf').innerHTML = ['F', 'S', 'D'].map(c => { const x = I.filter(i => i.c === c); return x.length ? `<div class="sr" style="--c:${HUE[c]}"><button class="cat" data-cat="${c}"><b>${E(label(c))}</b> <span>${x.length} ${x.length > 1 ? 'títulos' : 'título'}, ${gb(x.reduce((a, i) => a + i.g, 0))}</span><i>Abrir</i></button><div class="sp">${x.map((i, k) => `<button data-k="${i.ix}" class="${cur(i).s ? 'on' : ''}${done(i) ? ' fim' : ''}" tabindex="-1" title="${E(i.n)}, ${gb(i.g)}" aria-label="${E(i.n)}" style="flex:${Math.max(i.g, 400)} 1 0;height:${78 + (k * 7) % 22}%"></button>`).join('')}</div></div>` : ''; }).join('');
}
function paint(i) {
  const p = cur(i); $('shelf').querySelector(`[data-k="${i.ix}"]`)?.classList.toggle('on', !!p.s); $('shelf').querySelector(`[data-k="${i.ix}"]`)?.classList.toggle('fim', done(i));
  const r = $('list').querySelector(`[data-k="${i.ix}"]`); if (!r) return;
  if (r.matches('.tt')) { r.outerHTML = folders.row(i); return; }
  if (r.matches('.ft')) { r.outerHTML = tile(i); return; }
  r.classList.toggle('fim', done(i));
  r.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === p.s));
  r.querySelector('.nt').textContent = p.n;
  r.querySelector('select').value = p.d;
}
function change(ch) { two_ = null; const old = []; for (const [m, k, v] of ch) { old.push([m, k, me[m][k]]); if (v === undefined) delete me[m][k]; else me[m][k] = v; if (m === 'P' && by.get(k)) paint(by.get(k)); } hist.push(old); after(); }
const decide = ch => change(ch.map(([i, p]) => { const { k, ...q } = cur(i); return ['P', i.id, { ...q, ...p }]; }));
// tirar o "Organizado", também o que o site marcou sozinho: fica sem decisão até a pessoa mandar
const unmake = L => { decide(L.map(i => [i, { s: '', no: 1 }])); list(); tell(L.length === 1 ? 'Desmarcado. Nada muda na pasta, e o site não marca de novo sozinho.' : `${L.length} títulos desmarcados. Nada muda na pasta. Para voltar atrás, clique em Desfazer.`); };
const remake = i => { const { no, ...q } = cur(i); change([['P', i.id, { ...q, s: 'skip', k: 1 }]]); list(); };
const mark = ch => change(ch.map(([p, v]) => ['F', p, v]));
const UNDO = ['undo', 'undo2', 'undo3', 'undo4'];
function after() { for (const u of UNDO) $(u).disabled = !hist.length; keep(); sum(); tree(); tidy(); dupes(); page.draw(); todo(); }

/* ---------- o que falta ---------- */
const wants = () => {
  const L = I.filter(i => i.st.gaps.length).map(i => ({ id: 'e:' + i.id, k: i.st.src === 'TVMaze' ? 'O' : 'B', t: i.n, w: i.st.gaps.join('. '), y: i.st.src === 'TVMaze' ? `Comparado com "${i.tv.n}" no TVMaze` : i.st.pairs ? 'Podem estar no mesmo arquivo do episódio anterior' : 'A numeração pula', i }));
  const tv = new Set(L.filter(g => g.k === 'O').map(g => g.t));
  return L.concat((cat?.gaps || []).filter(g => g.k === 'F' || !tv.has(g.t)).map(g => ({ ...g, i: by.get(g.i) })));
};
const HINT = '<p class="sub">Falta um episódio que você sabe que tem? O nome dele pode ter <b>? : "</b> ou outro sinal que o Chrome não mostra. <button class="lk" data-hid>Conferir</button></p>';
function gaps() {
  const W = wants();
  $('gl').innerHTML = [['O', 'Comparado com a lista oficial', 'Episódios já exibidos, segundo o TVMaze, que não estão na pasta. Só entra aqui quando a numeração da pasta combina com a do site.'], ['B', 'Buracos na numeração', 'O número do episódio ou da temporada pula dentro da pasta. Um arquivo com o número errado também aparece aqui.'], ['T', 'Séries que param antes do fim', 'Anotado no catálogo. Vale conferir antes de ir atrás.'], ['F', 'Coleções de filmes incompletas', 'Outros filmes da mesma franquia que não estão na pasta, anotados no catálogo.']]
    .map(([k, t, s]) => { const L = W.filter(g => g.k === k); return L.length ? `<h2>${t}</h2><p class="sub">${s}</p>` + L.map(g => `<div class="g" data-g="${E(g.id)}">${g.i ? cov(g.i) : `<div class="cv"><span>${E(g.t[0])}</span></div>`}<div>${g.i ? nt(g.i, g.t) : `<b>${E(g.t)}</b>`}</div><div><span class="gw" title="Clique para ver tudo">${E(g.w)}</span><x-t><small>${E(g.y)}</small></x-t></div><div><button data-w="q" aria-pressed="${me.W[g.id] === 'q'}">Quero</button><button data-w="x" aria-pressed="${me.W[g.id] === 'x'}">Ignorar</button></div></div>`).join('') : ''; }).join('') || '<h2>Nada faltando</h2><p class="sub">Não achei buracos na numeração dos episódios.</p>';
  if (W.length) $('gl').insertAdjacentHTML('beforeend', HINT);
}

/* ---------- formatos ---------- */
function formats() {
  const S = {}; for (const i of I) for (const [k, v] of Object.entries(i.k)) { const x = S[k] ??= [0, 0]; x[0] += v[0]; x[1] += v[1]; }
  const tot = Object.values(S).reduce((a, v) => a + v[1], 0) || 1;
  quality.board();
  $('fb').innerHTML = Object.entries(S).sort((a, b) => b[1][1] - a[1][1]).map(([k, v]) => `<div><span><b class="k${cls(+k)}">${CODEC[k]}</b> ${v[0].toLocaleString('pt-BR')} ${v[0] > 1 ? 'vídeos' : 'vídeo'}, ${gb(v[1])}</span><i class="k${cls(+k)}" style="width:${v[1] / tot * 100}%"></i></div>`).join('');
  const H = I.filter(i => i.k[4]).sort((a, b) => b.k[4][1] - a.k[4][1]).slice(0, 20);
  $('f4').innerHTML = H.map(i => `<div class="er"><div>${nt(i)}</div><p>${gb(i.k[4][1])} em H.264, ${i.k[4][0]} de ${i.v} ${i.v > 1 ? 'vídeos' : 'vídeo'}${convert.count(i) ? ` <button class="lk" data-hv="${i.ix}">Converter</button>` : ''}</p><i class="k4" style="width:${i.k[4][1] / H[0].k[4][1] * 100}%"></i></div>`).join('') || '<p>Nenhum vídeo em H.264.</p>';
  const X = I.filter(i => i.c !== 'F').flatMap(i => i.files.map(e => [e, i.n])).sort((a, b) => b[0][1] - a[0][1]).slice(0, 20);
  $('fe').innerHTML = X.map(([e, t]) => er(e, X[0][0][1], t)).join('') || '<p>Nenhum episódio.</p>';
}

/* ---------- ler a pasta ---------- */
// part é a releitura de uma pasta só: {at, has, open, all} de piece(), com name, para a tela, e it, o título aberto
async function run(source) {
  if (busy) return; busy = reading = true; stop = false; netRun++; const { part } = source, t0 = Date.now();
  const on = p => say(p.t + (p.of ? `: ${p.n.toLocaleString('pt-BR')} de ${p.of.toLocaleString('pt-BR')}` : '') + (p.left > 1 ? `. Faltam uns ${Math.ceil(p.left)} min. Pode ir usando, mas deixe esta aba aberta.` : ''), p.of ? p.n / p.of : -1, true);
  try {
    const old = cat, b = await buildCatalog(source, cat, on, () => stop, me.X);
    if (stop) { say('Leitura interrompida.'); return; }
    if (!b.cat.items.length) { say('Não achei vídeos nessa pasta. Escolha a pasta que contém os filmes e as séries.'); return; }
    const { lost } = b.cat, unread = b.cat.bad; delete b.cat.lost; delete b.cat.bad;
    // hora da última leitura inteira, para juntar com a outra máquina
    if (!part && !lost.length && !unread) b.cat.full = t0; else if (old?.root === b.cat.root && old.full) b.cat.full = old.full;
    const was = LIVE; LIVE = new Map(b.videos.filter(f => f.full).map(f => [f.full, f.old ? was.get(f.full) : f.get]).filter(x => x[1]));
    if (old?.root === b.cat.root && !lost.length && !unread) forgetMarks(b.cat);
    // a pasta do título aberto pode ter mudado de nome, ou o vídeo solto ter ganhado uma pasta
    const at = part?.it && !b.cat.items.some(i => i.id === part.it.id) ? heir(part.it, old, b.cat) : null; if (at && page.now() === part.it.id) page.moved(at.id);
    const diff = old?.root === b.cat.root && changes(old, b.cat);
    // o que saiu direto na pasta também conta como espaço liberado, menos o que já foi contado ao excluir por aqui
    if (diff && alike_(b.cat)) { const seen = new Set(me.D.map(d => d[1])); bank(diff.out.filter(x => !seen.has(x[0]))); if (at && me.G[part.it.id]) { me.G[at.id] = me.G[part.it.id]; delete me.G[part.it.id]; } keep(); }
    navigator.storage?.persist?.().catch(() => {}); // pede para o navegador não apagar as escolhas quando faltar espaço
    use(b.cat); await store(); if (!part) { delete me.op; keep(); }
    if (!part || lost.length || unread) warn(lost.length ? `${lost.length === 1 ? `A pasta "${lost[0]}" não abriu` : `${lost.length} pastas não abriram, entre elas "${lost[0]}"`}. Nela${lost.length > 1 ? 's' : ''} vale a leitura anterior. Confira o servidor e releia.` : unread ? `${unread} ${unread === 1 ? 'vídeo não respondeu' : 'vídeos não responderam'}. Confira o servidor e releia.` : '');
    online();
    const done = await readFormats(b, on, () => stop, () => { I.forEach(digest); shelf(); formats(); store(); });
    if (done) news();
    pairs(); I.forEach(digest); refresh(); await store();
    const bad = I.reduce((a, i) => a + (i.k[0]?.[0] || 0), 0);
    if (part && done) tell(`Pasta "${at?.r || part.name}" relida${part.it && !at && !by.has(part.it.id) ? '. Ela não tem mais vídeos' : ''}${diff?.text ? ': ' + diff.text : '. Nada mudou nos vídeos'}.`);
    else say(done ? `Análise pronta: ${I.length} títulos.` + (diff?.text ? ` Desde a última leitura: ${diff.text}.` : '') + (bad ? ` ${bad} vídeos não puderam ser lidos.` : '') : `Leitura interrompida. Clique em "${part ? 'Reler só esta pasta' : 'Reler a pasta'}" para continuar de onde parou.`);
  } catch (e) { console.error(e); say('Não consegui ler essa pasta. Confira se ela está conectada e tente de novo.'); if (source.handle && cat && source.handle === handle && cat.root.normalize('NFC') === handle.name.normalize('NFC') && !await awake(handle)) plug(false); } finally { busy = reading = false; if (cat) sync.touch(); }
}
// O que mudou desde a última leitura, em uma frase, e o que foi apagado: out traz [caminho, MB].
// Um vídeo que saiu e outro do mesmo tamanho que apareceu são o mesmo, em outro lugar.
function changes(a, b) {
  const all = x => new Map([...x.items.flatMap(i => i.files.map(e => [from(i, e), e[1]])), ...(x.held || []).map(h => [h[0], h[1]])]), A = all(a), B = all(b), left = new Map(), out = []; let came = 0, moved = 0, gone_ = 0, size_ = 0;
  for (const [p, m] of A) if (!B.has(p)) (left.get(m) || left.set(m, []).get(m)).push(p); else if (B.get(p) !== m) { size_++; if (B.get(p) < m) out.push([p, m - B.get(p)]); }
  for (const [p, m] of B) if (!A.has(p)) { if (left.get(m)?.length) { left.get(m).pop(); moved++; } else came++; }
  for (const [m, L] of left) for (const p of L) { gone_++; out.push([p, m]); }
  const sum = M => [...M.values()].reduce((x, y) => x + y, 0), d = sum(B) - sum(A);
  const text = [[came, 'vídeo novo', 'vídeos novos'], [moved, 'mudou de nome ou de lugar', 'mudaram de nome ou de lugar'], [gone_, 'saiu', 'saíram'], [size_, 'mudou de tamanho', 'mudaram de tamanho']].filter(x => x[0]).map(([n, one, many]) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`).join(', ') + (d ? `. São ${vol(Math.abs(d))} a ${d < 0 ? 'menos' : 'mais'}` : '');
  return { text, out };
}
// Soma no espaço já liberado, no total e no título de onde o arquivo saiu. L traz [caminho, MB].
function bank(L) { for (const [p, m] of L) { me.free += m; const i = owner(by, p); if (i && m) me.G[i.id] = (me.G[i.id] || 0) + m; } }
// Relê só a pasta aberta: a de um título, ou a de uma categoria (a letra dela). O resto continua como na última leitura.
async function reread(x) {
  if (busy) { tell('Espere terminar, ou clique em Parar.'); return; }
  const h = await reach('read'); if (!h) return; const name = typeof x === 'string' ? label(x) : x.r; let part = null;
  try { part = await piece(folder(h), cat, x); } catch (e) { console.error(e); tell(`A pasta "${name}" não respondeu. Confira se o servidor está ligado e tente de novo.`); return; }
  if (!part) { tell(`Não achei a pasta "${name}" no lugar de antes. Clique em "Reler a pasta" para o site procurar em tudo.`); return; }
  await run({ handle: h, part: { ...part, name, it: typeof x === 'string' ? null : x } });
}
const solo_ = !!window.showDirectoryPicker;
// Outra pasta com o mesmo nome não pode apagar as marcas desta nem contar como espaço liberado.
const alike_ = c => { const ids = new Set(c.items.map(i => i.id)); return I.filter(i => ids.has(i.id)).length >= I.length / 2; };
// Marcas de arquivos que não existem mais na pasta.
function forgetMarks(c) {
  if (!alike_(c)) return;
  const here = new Set([...c.items.flatMap(i => i.files.map(e => from(i, e))), ...c.extra, ...c.held.map(h => h[0])]);
  for (const m of [me.F, me.R, me.N, me.J, me.K, me.A]) for (const p of Object.keys(m)) if (!here.has(p) || m === me.J && !here.has(m[p].to)) delete m[p];
}
// Título que já está todo no padrão conta como organizado, mesmo que tenha sido arrumado em outro computador. Volta a pedir decisão quando ganha arquivos novos ou quando o padrão dos nomes muda.
function news() {
  for (const i of I) {
    const p = me.P[i.id]; if (p?.s && !(p.k && p.s === 'skip') || i.hid?.length || p?.no && !p.s) continue;
    const s = lay([i], () => ({ ...cur(i), s: 'ok' }), true, me.F, (cat.extra || []).filter(x => x.startsWith(i.id + '/'))).some(m => m[3] === i && m[0] !== m[1]) ? '' : 'skip'; if (s ? s !== p?.s : p?.s) me.P[i.id] = { n: i.n, d: cur(i).d, ...p, s, k: 1 };
  }
  keep();
}
/* ---------- a pasta principal também sai e volta ---------- */
// As pastas que saíram ficam guardadas, com a última leitura: { root, h: acesso, cat }.
const off = () => !!cat && me.off === cat.root, plug = on => { const v = on ? '' : cat.root; if ((me.off || '') !== v) { me.off = v; keep(); backup.draw(); } };
const bases = async () => { const L = await take('bases'); return Array.isArray(L) ? L.filter(b => b?.cat && b.root) : []; };
const shelve = async () => { if (cat) await put('bases', [{ root: cat.root, h: handle || await take('dir') || null, cat: slim() }, ...(await bases()).filter(b => b.root !== cat.root)].slice(0, 4)); };
const awake = async h => { try { for await (const _ of h.keys()) break; return true; } catch { return false; } };
// Volta a usar a pasta. Se ela mudou de lugar, pede de novo e mantém tudo o que já se sabia.
async function plugIn() {
  if (busy) { tell('Espere terminar, ou clique em Parar.'); return; } lost_ = false;
  if (!await reach('read')) {
    if (!lost_ || !window.showDirectoryPicker) return; tell(`Não achei "${cat.root}" no lugar de antes. Se ela já está ligada, escolha a pasta de novo.`);
    let h; try { h = await showDirectoryPicker({ id: 'midia', mode: 'read' }); } catch { return; }
    if (h.name.normalize('NFC') !== cat.root.normalize('NFC')) { tell(`Escolha a pasta "${cat.root}". Você escolheu "${h.name}". Para usar outra, clique em "Trocar de pasta".`); return; }
    handle = h; LIVE.clear(); put('dir', h); plug(true);
  }
  tell(`"${cat.root}" conectada. Se algo mudou nela, clique em "Reler a pasta".`);
}
function plugOut() { plug(false); LIVE.clear(); tell(`"${cat.root}" desconectada. A lista e as suas escolhas continuam aqui, e o site não usa mais a pasta.`); }
// Tira da lateral e volta para a tela inicial, que oferece a pasta de novo. Recarregar garante que nada da pasta antiga fique em uso.
async function putAway() {
  if (busy) return; const root = cat.root; await shelve();
  if (!(await bases()).some(b => b.root === root)) { tell('O navegador não conseguiu guardar a leitura, então a pasta continua na lista.'); return; }
  delete me.off; keep(); await put('cat', null); await put('dir', null); mine = false; history.replaceState(null, '', location.pathname + location.search); location.reload();
}
async function olds() {
  const L = cat ? [] : await bases(); $('olds').hidden = !L.length || !!cat;
  $('olds').innerHTML = L.length ? '<h2>Pastas que você já usou</h2>' + L.map((b, k) => `<button data-old="${k}"><b>${E(b.root)}</b><span>${b.cat.items.length.toLocaleString('pt-BR')} ${b.cat.items.length === 1 ? 'título' : 'títulos'}, lida em ${new Date(b.cat.at).toLocaleDateString('pt-BR')}</span></button>`).join('') : '';
}
$('olds').onclick = async e => {
  const k = e.target.closest('[data-old]')?.dataset.old; if (k === undefined || busy) return; const L = await bases(), b = L[k]; if (!b) return;
  let ok = false; try { ok = !!b.h && await b.h.requestPermission({ mode: 'read' }) === 'granted' && await awake(b.h); } catch { /* continua desconectada */ }
  try { use(sane(b.cat)); } catch { tell('A leitura guardada está com defeito. Clique em "Escolher pasta".'); return; }
  handle = b.h; await put('dir', b.h); await store(); await put('bases', L.filter(x => x !== b)); plug(ok); backup.draw(); if (half()) warn(HALF); online();
  tell(ok ? `"${b.root}" está de volta, com as suas escolhas. Se algo mudou nela, clique em "Reler a pasta".` : `"${b.root}" está de volta, mas desconectada. Ligue o servidor ou o disco e clique em Conectar.`);
};
async function pick() {
  if (busy) return;
  if (!window.showDirectoryPicker) { $('dir').click(); return; }
  let h; try { h = await showDirectoryPicker({ id: 'midia', mode: 'read' }); } catch (e) { if (e.name !== 'AbortError') $('dir').click(); return; }
  // outra pasta no lugar desta: a de agora fica guardada, e a nova volta com o que já se sabia dela
  const name = h.name.normalize('NFC');
  if (cat?.root.normalize('NFC') !== name) {
    const L = await bases(), b = L.find(x => x.root.normalize('NFC') === name); if (cat) await shelve();
    if (b) try { use(sane(b.cat)); await put('bases', (await bases()).filter(x => x.root !== b.root)); } catch { /* lê do zero */ }
  }
  LIVE.clear(); handle = h; delete me.off; keep(); put('dir', handle); run({ handle });
}
document.querySelectorAll('.pick').forEach(b => { b.onclick = pick; });
$('dir').onchange = e => { const files = [...e.target.files]; e.target.value = ''; if (files.length) run({ files }); };
$('warna').onclick = () => half() ? reach('readwrite') : $('again').onclick();
$('again').onclick = async () => {
  if (busy) { tell('Espere terminar, ou clique em Parar.'); return; } handle ||= await take('dir');
  if (!handle?.requestPermission) return pick();
  try { if (await handle.requestPermission({ mode: 'read' }) === 'granted') { plug(true); run({ handle }); } else tell('Sem a permissão do navegador, não dá para reler. Clique de novo e escolha Permitir.'); } catch { pick(); }
};
$('stop').onclick = () => { stop = true; netRun++; say(busy ? 'Parando…' : ''); };

/* ---------- catálogo em arquivo ---------- */
const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$('savec').onclick = () => save(new Blob([JSON.stringify(slim())], { type: 'application/json' }), 'catalogo-midia.json');
document.querySelectorAll('.openc').forEach(b => { b.onclick = () => $('catf').click(); });
$('catf').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || busy) return;
  try {
    const c = sane(JSON.parse(await f.text())); if (c.at_smb && !me.at) { me.at = c.at_smb; keep(); } use(c); say(`Catálogo aberto: ${I.length} títulos.`); store(); online();
  } catch { say('Esse arquivo não é um catálogo deste site.'); }
};

/* ---------- capas e episódios oficiais ---------- */
const peek = async p => { if (LIVE.has(p)) return LIVE.get(p)(); if (!handle || off() || await handle.queryPermission?.({ mode: 'read' }) !== 'granted') return null; return (await folder(handle).file(p))?.h.getFile() || null; };
const recover = i => document.querySelectorAll(`[data-cv="${i.ix}"]`).forEach(b => { b.innerHTML = pic(i); });
sweep.setup({ E, cur, items: () => I, cat: () => cat, at: () => own_(), ask: (t, L) => ask(t, L), tell: t => tell(t), reread: i => reread(i), all: () => $('again').click() });
$('swpb').onclick = () => sweep.open(null);
covers.setup({ items: () => I, busy: () => busy, url: i => me.V[i.id], paint: recover, got: u => { for (const i of I) if (me.V[i.id] === u) recover(i); }, peek: p => peek(p), linked: async () => !!handle && !off() && await handle.queryPermission?.({ mode: 'read' }) === 'granted' });
// o que não foi achado é procurado de novo uma vez por mês, e o site que não respondeu, só depois de dez minutos
const today = () => Math.floor(Date.now() / 864e5), late = new Map(); me.vq = me.vq && typeof me.vq === 'object' ? me.vq : {};
async function online(force) {
  const me2 = ++netRun, need = I.filter(i => force || Date.now() > (late.get(i.id) || 0) && (me.V[i.id] === undefined || (i.c !== 'F' && i.tv === undefined) || (!me.V[i.id] || (i.c !== 'F' && !i.tv)) && !(me.vq[i.id] > today() - 30)));
  if (!need.length) { covers.frames(); return; }
  let n = 0, bad = 0; const had = !!tvdb.token;
  const go = async (L, ms) => {
    for (const i of L) {
      if (me2 !== netRun) return;
      try {
        const r = await lookup(i);
        if (me2 !== netRun) return;
        if (!me.U[i.id] && (r.img ? force || !me.V[i.id] : !me.V[i.id])) me.V[i.id] = r.img || '';
        if (i.c !== 'F') i.tv = r.tv || i.tv || null;
        me.vq[i.id] = today(); late.delete(i.id); digest(i); recover(i); keep();
      } catch { bad++; late.set(i.id, Date.now() + 6e5); }
      n++; if (!busy && (n === 1 ? Date.now() > hold : ground && !$('msg').hidden)) { ground = true; say(`Buscando capas e listas de episódios: ${n} de ${need.length}. Já pode ir usando.`, n / need.length, true); }
      await nap(ms);
    }
  };
  await Promise.all([go(need.filter(i => i.c === 'F'), 250), go(need.filter(i => i.c !== 'F'), 1100)]);
  if (me2 !== netRun) return;
  await store(); refresh(); covers.tidy(new Set(Object.values(me.V)), new Set(I.map(i => i.id))); covers.frames();
  if (had && !tvdb.token) { srcT(); keep(); tell('O TheTVDB pediu para conectar de novo. Abra os Ajustes, na engrenagem, e depois Capas.'); return; }
  const no = I.filter(i => !me.V[i.id]).length;
  if (!busy && Date.now() > hold && (bad || no || ground && !$('msg').hidden)) say(bad ? `${bad} ${bad === 1 ? 'título não respondeu' : 'títulos não responderam'}. Para buscar de novo, abra Capas, nos Ajustes.` : no ? `Capas prontas. ${no} ${no === 1 ? 'título ficou' : 'títulos ficaram'} sem capa oficial. Abra o título e use Trocar capa para buscar com outro nome.` : '');
}
const srcT = () => { $('srct').textContent = tvdb.token ? 'TheTVDB conectado.' : 'As capas vêm do TVMaze e da Wikipédia. Conecte o TheTVDB para achar mais.'; };
$('tvf').onsubmit = async e => {
  e.preventDefault(); const k = $('tvk').value.trim(), p = $('tvp').value.trim(); if (!k) return;
  say('Conectando ao TheTVDB…');
  try { tvdb.token = await login(k, p); $('tvk').value = $('tvp').value = ''; srcT(); keep(); say(''); online(true); }
  catch (x) { say(x.status === 401 ? 'O TheTVDB não aceitou essa chave. Confira a chave e o PIN.' : x.status ? `O TheTVDB respondeu com erro ${x.status}. Tente mais tarde.` : 'O navegador não conseguiu falar com o TheTVDB. As capas continuam vindo das outras fontes.'); }
};
$('tvx').onclick = () => { tvdb.token = ''; srcT(); keep(); say('TheTVDB desconectado neste navegador.'); };
$('net').onclick = () => online(true);
document.addEventListener('error', e => { if (e.target.closest?.('.cv')) { covers.broke(e.target.src); e.target.remove(); } }, true);
document.addEventListener('click', async e => {
  const b = e.target.closest?.('button[data-c]'); if (!b) return;
  const i = I[b.dataset.c], q = prompt(`Capa de ${i.n}\nDigite outro nome para buscar ou cole o link de uma imagem (https://).`, i.n); if (!q) return;
  try { const u = /^https:\/\//.test(q) ? q : (await lookup(i, q)).img; if (!u) { say('Não achei capa com esse nome.'); return; } me.V[i.id] = u; me.U[i.id] = 1; keep(); recover(i); }
  catch { say('A busca falhou. Confira a internet e tente de novo.'); }
});

/* ---------- controles ---------- */
let at_ = 'org'; const now = () => at_;
const VIEWS = ['org', 'pas', 'dup', 'lim', 'bak', 'gap', 'fmt', 'fim'];
const tab = v => { at_ = v; page.leave(true); document.body.classList.toggle('noshelf', v !== 'org'); document.querySelectorAll('aside [data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === (v === 'pas' ? 'fim' : v))); for (const s of VIEWS) $(s).hidden = s !== v; tree(); tidy(); dupes(); backup.draw(); if (v === 'fim') todo(0); };
// Abre uma aba sempre do começo: Organizar mostra a estante, e as outras já mostram o conteúdo delas. No celular o menu fica em cima, então a página desce até ele acabar.
// janela de ajustes. pane: con, pad, cap, end, pc ou ver
function config(pane) {
  if (!cat) return; $('cfm').hidden = true;
  for (const p of document.querySelectorAll('#cfg [data-pane]')) p.hidden = p.dataset.pane !== pane;
  for (const b of document.querySelectorAll('#cfg nav button')) b.setAttribute('aria-pressed', b.dataset.cfg === pane);
  if (!$('cfg').open) $('cfg').showModal(); document.querySelector('.cfp').scrollTop = 0; if (pane === 'pad') standard.draw();
}
$('cfx').onclick = () => $('cfg').close();
$('cfg').onclick = e => {
  const t = e.target.closest('button'), d = t?.dataset;
  if (!d) return; if (d.cfg) config(d.cfg); else if ('usb' in d) { $('cfg').close(); monitor.open(); } else if (d.ti || d.dub) $('cfg').close();
};
const visit = v => { if (v === 'pad') { config('pad'); return; } page.leave(true); outside(true); tab(v); if (cat) document.querySelector('.col').scrollIntoView(); };
document.querySelector('aside').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) visit(b.dataset.v); const g = e.target.closest('[data-cfg]'); if (g) config(g.dataset.cfg); });
$('st').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; $('q').value = $('fc').value = $('ff').value = ''; $('fs').value = b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.f; lim = 50; folders.less(); tab('org'); list(); };
$('shelf').onclick = e => { const k = e.target.closest('[data-cat]')?.dataset.cat; if (k) { enter(k); return; } page.open(I[e.target.dataset.k]); };
$('f264').onclick = () => { $('ff').value = $('ff').value === 'x264' ? '' : 'x264'; lim = 50; folders.less(); list(); };
for (const x of ['q', 'fc', 'ff', 'fs']) $(x).oninput = () => { lim = 50; folders.less(); list(); };
$('more').onclick = () => { lim += 50; list(); };
$('view').onclick = e => { const w = e.target.dataset.w; if (!w) return; if (room) plain = w === 'l'; else { me.vw = w; keep(); } lim = 50; list(); };
folders.setup({ quality, codec, duo: i => convert.duo(i, I), sheet: p => convert.active(p) ? convert.panel() : episode.open(p), me, E, cur, done, label, cov, tools, cls, CODEC, RES, mb, gb, keep, list, states: Object.entries(ST), at: k => I[k], name: (i, p) => folderName(i, p, O(), me.F), simple: L => L.filter(easy).length, apply: k => { decide(hit().filter(i => i.c === k && easy(i)).map(i => [i, { s: 'ok' }])); list(); } });
$('list').onclick = e => {
  if (vw() === 'p' && folders.click(e)) return;
  const a = e.target.closest('.it,.ft,.tt'); if (!a) return; const i = I[a.dataset.k], t = e.target;
  if (t.closest('[data-hv]')) convert.open([i], `de "${cur(i).n}"`);
  else if (t.dataset.s) decide([[i, { s: cur(i).s === t.dataset.s ? '' : t.dataset.s }]]);
  else if (!a.matches('.tt') && !t.closest('button,select,input,summary') && !String(getSelection())) page.open(i);
};
$('list').onchange = e => {
  const a = e.target.closest('.it'); if (!a) return; const i = I[a.dataset.k];
  if (e.target.matches('select')) decide([[i, { d: e.target.value }]]);
};
$('bulk').onclick = () => decide(hit().filter(easy).map(i => [i, { s: 'ok' }]));
for (const u of UNDO) $(u).onclick = () => { two_ = null; for (const [m, k, v] of (hist.pop() || []).reverse()) { if (v === undefined) delete me[m][k]; else me[m][k] = v; if (m === 'P' && by.get(k)) paint(by.get(k)); } after(); };
$('gl').onclick = e => { const w = e.target.dataset.w; if (!w) return; const r = e.target.closest('[data-g]'), id = r.dataset.g; if (me.W[id] === w) delete me.W[id]; else me.W[id] = w; keep(); r.querySelectorAll('[data-w]').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === me.W[id])); sum(); };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('out').value); $('copy').textContent = 'Copiado'; setTimeout(() => { $('copy').textContent = 'Copiar'; }, 2000); } catch { $('out').focus(); $('out').select(); } };
addEventListener('beforeunload', e => { if (busy) e.preventDefault(); });

/* ---------- árvore de pastas ---------- */
const open = new Set(), KEYS = { ren: 'or', all: 'osug' };
let nodes = [], drag = null;
const side = () => me.opt.side;
const files = n => `${n.toLocaleString('pt-BR')} ${n === 1 ? 'vídeo' : 'vídeos'}`;
const FOLD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>', FILE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v12H4zM10 9.5v5l4-2.5z"/></svg>';
const target = x => side() ? x.path === REVIEW ? 'rev' : dests().find(k => label(k) === x.path) : undefined;

function tree() {
  if (!cat || $('pas').hidden) return;
  const s = side(), o = me.opt, all = lay(I, cur, o.all), q = fold($('tq').value.trim());
  document.querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.side === s));
  $('opts').hidden = $('newd').hidden = $('tsv').hidden = !s; if (!s) $('ndf').hidden = true;
  $('os').value = o.season; for (const k in KEYS) $(KEYS[k]).checked = o[k];
  const L = q ? all.filter(m => fold(m[s] + ' ' + (m[3]?.n || '')).includes(q)) : all, root = grow(L, s, q ? [] : s ? dests().map(label) : cat.empty || []);
  const vids = all.filter(m => m[2][2] >= 0), n = vids.filter(m => m[0] !== m[1]).length, twins = all.filter(m => m[4]).length;
  $('psub').textContent = s ? `Prévia: ${n.toLocaleString('pt-BR')} de ${files(vids.length)} mudam de pasta ou de nome${twins ? `, e ${twins} são outra versão de um episódio que já está lá` : ''}. Arraste um título para outra pasta ou clique em Abrir para ajustar só ele.` : 'As pastas como estão hoje, na última leitura.';
  nodes = []; const out = [];
  const walk = (x, l, max) => {
    const subs = sorted(x);
    for (const c of subs) {
      const k = nodes.push(c) - 1, on = q ? l < 1 || open.has(c.path) || (subs.length < 4 && c.v < 60) : open.has(c.path), i = c.it, p = i && cur(i), t = target(c), mine = s && t?.startsWith('x:') && !c.v;
      const tag = !s || !i ? '' : p.s ? `<em class="z-${said(p)[0]}">${said(p)[1]}</em>` : '<em>Sem decisão</em>';
      out.push(`<div class="tr${i ? ' ti' : ''}${t ? ' td' : ''}" style="--l:${l}" data-t="${k}"${s && i ? ' draggable="true"' : ''}><button class="tw" aria-expanded="${on}"><span class="ar"></span>${FOLD}<b>${E(c.n)}</b></button><span class="tm">${c.v ? `${files(c.v)}, ${gb(c.g)}` : 'vazia'}</span>${tag}${i ? `<button class="te" data-ti="${i.ix}">Abrir</button>` : ''}${s && i ? '' : mine ? '<button class="tx">Remover</button>' : !s && (l || !c.v) ? `<span class="tl"><button data-dir="${E(c.path)}/" title="Abrir na pasta" aria-label="Abrir na pasta">${IC.dir}</button><button class="del" data-deld="${E(c.path)}" title="Excluir pasta" aria-label="Excluir pasta">${IC.del}</button></span>` : ''}<i style="width:${max ? c.g / max * 100 : 0}%"></i></div>`);
      if (on) walk(c, l + 1, c.g);
    }
    const F = [...x.files].sort((a, b) => a.n.localeCompare(b.n, 'pt', { numeric: true }));
    for (const { n: name, m } of F.slice(0, 400)) out.push(`<div class="tr tf" style="--l:${l}"><span class="tw">${FILE}<span>${E(name)}${s && m[0] !== m[1] && base(m[0]) !== name ? `<small>antes: ${E(base(m[0]))}</small>` : ''}</span></span><span class="tm">${m[2][2] < 0 ? isSub(m[0]) ? 'Legenda' : kindOf('/' + m[0])[1] : `<b class="k${cls(m[2][2])}">${CODEC[m[2][2]]}</b>, ${mb(m[2][1])}`}</span>${s && m[4] ? '<em class="z-rev">Outra versão</em>' : ''}${!s && m[3]?.loose && m[2][2] >= 0 ? `<button class="mk" data-mkd="${m[3].ix}">Criar pasta</button>` : ''}${tools(m[0])}</div>`);
    if (F.length > 400) out.push(`<p class="sub">E mais ${F.length - 400} arquivos nesta pasta.</p>`);
  };
  walk(root, 0, root.g);
  $('tree').innerHTML = out.join('') || '<p>Nada encontrado.</p>';
}
const base = p => p.split('/').pop();
const opt = (k, v) => { me.opt = { ...me.opt, [k]: v }; if (cat && !['side', 'all', 'rule'].includes(k)) { news(); list(); } keep(); sum(); tree(); page.draw(); todo(); if (k !== 'side') standard.draw(); };
document.querySelectorAll('[data-side]').forEach(b => { b.onclick = () => opt('side', +b.dataset.side); });
$('os').onchange = e => opt('season', e.target.value);
for (const k in KEYS) $(KEYS[k]).onchange = e => opt(k, e.target.checked);
$('tq').oninput = () => tree();
$('tshut').onclick = () => { open.clear(); tree(); };
$('topen').onclick = () => { for (const x of nodes) if (!x.it) open.add(x.path); tree(); };
$('newd').onclick = () => { $('ndf').hidden = false; $('ndn').focus(); };
$('ndx').onclick = () => { $('ndf').hidden = true; $('ndn').value = ''; };
$('ndf').onsubmit = e => {
  e.preventDefault();
  const n = $('ndn').value.split('/').map(safe).filter(Boolean).join('/'); if (!n) return;
  if ([REVIEW, DUPS].some(x => x.toLowerCase() === n.toLowerCase()) || dests().some(k => label(k).toLowerCase() === n.toLowerCase())) { tell('Essa pasta já existe.'); return; }
  me.X = [...me.X, n]; $('ndx').onclick(); keep(); list(); tree();
};
$('tree').onclick = e => {
  const r = e.target.closest('[data-t]'); if (!r) return; const x = nodes[r.dataset.t];
  if (e.target.closest('.tx')) { me.X = me.X.filter(n => n !== x.path); keep(); list(); tree(); return; }
  if (e.target.closest('.tw')) { if (open.has(x.path)) open.delete(x.path); else open.add(x.path); tree(); $('tree').querySelector(`[data-t="${r.dataset.t}"] .tw`)?.focus(); }
};
$('tree').ondragstart = e => { const r = e.target.closest?.('.ti'); if (!r) return; drag = nodes[r.dataset.t].it; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag.n); setTimeout(() => { if (drag) dock(true); }); };
const dock = on => { $('dock').hidden = !on; if (on) $('dock').innerHTML = `<b>Soltar em</b>` + [...dests(), 'rev'].map(k => `<span data-k="${E(k)}">${E(k === 'rev' ? REVIEW : label(k))}</span>`).join(''); };
const land = t => { const i = drag; drag = null; dock(false); decide([[i, t === 'rev' ? { s: 'rev' } : { d: t, s: 'ok' }]]); tell(`"${cur(i).n}" vai para ${t === 'rev' ? `"${REVIEW}", dentro da própria pasta` : label(t)}.`); };
$('dock').ondragover = e => { $('dock').querySelector('.over')?.classList.remove('over'); const x = e.target.closest?.('[data-k]'); if (drag && x) { e.preventDefault(); x.classList.add('over'); } };
$('dock').ondrop = e => { const x = e.target.closest?.('[data-k]'); if (!drag || !x) return; e.preventDefault(); land(x.dataset.k); };
const zone = e => { const r = drag && e.target.closest?.('.td'); return r ? [r, target(nodes[r.dataset.t])] : []; };
$('tree').ondragover = e => { const [r] = zone(e); $('tree').querySelector('.over')?.classList.remove('over'); if (r) { e.preventDefault(); r.classList.add('over'); } };
$('tree').ondrop = e => { const [r, t] = zone(e); if (!r) return; e.preventDefault(); land(t); };
document.addEventListener('dragend', () => { drag = null; dock(false); $('tree').querySelector('.over')?.classList.remove('over'); });
$('tsv').onclick = () => {
  const L = lay(I, cur, false).filter(m => m[0] !== m[1]);
  if (!L.length) { tell('Ainda não há mudanças marcadas. Escolha Aplicar ou Para revisar em pelo menos um título.'); return; }
  save(new Blob(['de\tpara\n' + L.map(m => m[0] + '\t' + m[1]).join('\n') + '\n'], { type: 'text/tab-separated-values' }), 'lista-de-mudancas.tsv');
};

/* ---------- limpeza ---------- */
const more = {};
const dirOf = p => p.slice(0, p.lastIndexOf('/') + 1);
const info = e => `<b class="k${cls(e[2])}">${CODEC[e[2]]}</b><x-t>${e[3] ? ', ' + RES[e[3]] : ''}</x-t>, ${mb(e[1])}${e[4] ? `, ${e[4]} min` : ''}<x-t>${e[6] ? `, adicionado em ${day(e[6])}` : ''}</x-t>`;
const gone = p => me.F[p] === 'rev' || me.F[p] === 'dup';
const kept = L => { const k = L.filter(x => !gone(x.p)); return k.length === 1 && L.length > 1 ? k[0] : null; };
const settled = L => kept(L) || L.every(x => me.F[x.p] === 'keep');
function crowd(id, title, text, L, row, extra = '') {
  if (!L.length) return '';
  const n = more[id] || 15;
  return `<h2>${title} <small>${L.length.toLocaleString('pt-BR')}</small></h2><p class="sub">${text}</p>${extra}${L.slice(0, n).map(row).join('')}${L.length > n ? `<button class="more" data-more="${id}">Mostrar mais ${Math.min(40, L.length - n)}</button>` : ''}`;
}
const two = p => `<div class="yn"><button data-file="rev" aria-pressed="${me.F[p] === 'rev'}">Para revisar</button><button data-file="keep" aria-pressed="${me.F[p] === 'keep'}">Deixar</button>${tools(p)}</div>`;
// só escolhe sozinho quando dá para confirmar que é o mesmo vídeo
const sure = g => g.kind === 'same' ? !g.odd : g.sure === 'yes';
const auto = L => L.filter(g => sure(g) && !settled(g));
const rule = () => me.opt.rule || 'h265';
const waste = L => L.reduce((a, g) => a + g.reduce((t, x) => t + x.e[1], 0) - (kept(g) || best(g, rule())).e[1], 0);
const look = () => INS ||= inspect(cat, I);
// o que ainda dá para economizar nos grupos de cópias sem decisão. Um vídeo que está em dois grupos conta uma vez só.
function spare(L) {
  const out = new Map();
  for (const g of L) if (g.kind !== 'diff' && !g.odd && !settled(g)) { const left = g.filter(x => !gone(x.p)), b = left.length > 1 && best(left, rule()); if (b) for (const x of left) if (x !== b) out.set(x.p, x.e[1]); }
  return [...out.values()].reduce((a, m) => a + m, 0);
}

function tidy() {
  if (!cat || $('lim').hidden) return;
  look();
  const junk = INS.junk.filter(x => ['exe', 'sob', 'img'].includes(x.k)), rest = INS.junk.filter(x => !junk.includes(x)), wrong = I.filter(i => i.f.includes('ser') || i.f.includes('des')), todo = junk.filter(x => !me.F[x.p]), bare = I.filter(i => i.loose);
  const rev = Object.keys(me.F).filter(p => me.F[p] === 'rev'), size = new Map(I.flatMap(i => i.files.map(e => [i.loose ? i.id : i.id + '/' + e[0], e[1]])));
  $('lsum').textContent = (rev.length ? `${rev.length} arquivos marcados para revisar, somando ${gb(rev.reduce((a, p) => a + (size.get(p) || 0), 0))}. ` : '') + (me.D.length ? `${me.D.length} já excluídos por aqui. ` : '') + 'O que você marcar vai para a pasta "Para revisar" quando o plano for aplicado, ou pode ser excluído agora.';
  $('lkill').hidden = !rev.length; $('lkill').firstChild.textContent = `Excluir ${rev.length === 1 ? 'o arquivo marcado' : `os ${rev.length.toLocaleString('pt-BR')} marcados`} da pasta`;
  $('ll').innerHTML =
    crowd('bare', 'Vídeos sem pasta', 'Estão soltos na pasta principal. O botão cria uma pasta com o nome do título e coloca o vídeo e a legenda dentro.', bare, i => `<div class="cp"><div><b>${E(base(i.id))}</b><small>${E(i.id)}</small><span>Pasta nova: ${E(label(cur(i).d) + '/' + folderName(i, cur(i), O(), me.F))}</span></div><button class="mk" data-mkd="${i.ix}">Criar pasta e colocar dentro</button>${see(i.id)}${spot(i.id)}</div>`, bare.length > 1 ? `<p><button class="pri" data-mka>Criar pasta para os ${bare.length}</button></p>` : '') +
    crowd('odd', 'Vídeos que não combinam com a pasta', 'Propaganda, amostras, episódios cortados ou arquivos fora do padrão dos vizinhos.', INS.odd, x => `<div class="cp" data-f="${E(x.p)}"><div><b>${E(base(x.p))}</b><small>${E(dirOf(x.p))}</small><span>${E(x.why)}.<x-t> ${info(x.e)}</x-t></span></div>${two(x.p)}</div>`) +
    crowd('lost', 'Episódios na pasta de outra temporada', 'Vão para a temporada certa quando você aplicar o título.', INS.lost, x => { const p = cur(x.i); return `<div class="cp"><div>${nt(x.i)}<span>${x.n} ${x.n > 1 ? 'episódios' : 'episódio'} da temporada ${x.s} na pasta da ${x.f}</span></div><button data-ok="${x.i.ix}" aria-pressed="${p.s === 'ok'}">Aplicar título</button></div>`; }) +
    crowd('wrong', 'Títulos na categoria errada', 'Série com atores na pasta de desenhos, ou o contrário.', wrong, i => { const t = i.f.includes('ser') ? 'S' : 'D', p = cur(i); return `<div class="cp"><div>${nt(i)}<small>${E(i.id)}</small></div><button data-mv="${i.ix}/${t}" aria-pressed="${p.s === 'ok' && p.d === t}">Mover para ${E(label(t))}</button></div>`; }) +
    crowd('junk', 'Arquivos que não são mídia', 'Programas, atalhos, imagens e textos que vieram com os downloads.', [...junk].sort((a, b) => (b.k === 'exe') - (a.k === 'exe')), x => `<div class="cp${x.k === 'exe' ? ' bad' : ''}" data-f="${E(x.p)}"><div><b>${E(base(x.p))}</b><small>${E(dirOf(x.p))}</small><span>${E(x.t)}${x.k === 'exe' ? '. Não abra: programa não deveria estar entre vídeos' : ''}</span></div>${two(x.p)}</div>`, todo.length ? `<p><button class="pri" data-junk>Marcar ${todo.length} para revisar</button></p>` : '') +
    crowd('rest', 'Outros arquivos', 'Não são vídeo nem legenda, mas podem ser seus. Confira antes de tirar.', rest, x => `<div class="cp" data-f="${E(x.p)}"><div><b>${E(base(x.p))}</b><small>${E(dirOf(x.p))}</small><span>${E(x.t)}</span></div>${two(x.p)}</div>`) +
    crowd('empty', 'Pastas vazias', 'Não têm nenhum arquivo visível. Se alguma tiver um arquivo que o Chrome esconde, ela fica.', cat.empty || [], p => `<div class="cp"><div><b>${E(p)}</b></div><button class="del" data-deld="${E(p)}">Excluir</button></div>`, (cat.empty || []).length > 1 ? `<p class="sub"><button class="del" data-dele="">Excluir as ${cat.empty.length.toLocaleString('pt-BR')} pastas vazias</button></p>` : '') +
    (cat.extra ? '' : '<p class="sub">Este catálogo é de uma versão anterior e não traz a lista completa. Clique em "Reler a pasta" para achar sobras.</p>');
  if (!$('ll').innerHTML) $('ll').innerHTML = '<p>Nada fora do lugar.</p>';
  hidden.draw(); notice.draw();
}
const choose = (L, w) => L.map(x => [x.p, x === w ? 'keep' : 'dup']);
$('ll').onclick = e => {
  const t = e.target, d = t.dataset;
  if (d.more) { more[d.more] = (more[d.more] || 15) + 40; tidy(); return; }
  if ('junk' in d) { mark(INS.junk.filter(x => ['exe', 'sob', 'img'].includes(x.k) && !me.F[x.p]).map(x => [x.p, 'rev'])); return; }
    if (d.ok) { const i = I[d.ok]; decide([[i, { s: cur(i).s === 'ok' ? '' : 'ok' }]]); return; }
  if (d.mv) { const [k, c] = d.mv.split('/'); decide([[I[k], { d: c, s: 'ok' }]]); return; }
  if (d.file) { const p = t.closest('[data-f]').dataset.f; mark([[p, me.F[p] === d.file ? undefined : d.file]]); return; }
};

/* ---------- duplicatas ---------- */
const wide = new Set();
let ALL = [], line = [];
// de qual conjunto de arquivos a cópia vem: outra pasta, versão convertida ou subpasta com outra versão
const source = (x, many) => { const sub = /(^|\/)[._]*convert[^/]*\//i.test(x.e[0]) ? 'Convertidos' : branch(x.i, x.e[0]); return many ? x.i.n + (sub ? ' / ' + sub : '') : sub || 'Pasta principal'; };
const marks = v => Object.keys(me.F).filter(p => me.F[p] === v);
const weigh = () => new Map([...I.flatMap(i => i.files.map(e => [from(i, e), e[1]])), ...(cat.held || []).map(h => [h[0], h[1]])]);

function index() { look(); for (const k of ['same', 'twin', 'diff']) for (const g of INS[k]) g.kind = k; ALL = [...INS.same, ...INS.twin, ...INS.diff]; ALL.forEach((g, n) => { g.ix = n; }); return ALL; }
function clusters() {
  const q = fold($('dq').value.trim()), k = $('dk').value, st = $('ds').value, M = new Map();
  index();
  ALL.forEach(g => {
    if (g.kind === 'diff' || k && g.kind !== k || st && (st === 'ok') !== !!settled(g)) return;
    const it = [...new Set(g.map(x => x.i))].sort((a, b) => a.ix - b.ix), name = it.map(i => i.n).join(' + ');
    if (q && !fold(name + ' ' + g.map(x => x.p).join(' ')).includes(q)) return;
    const id = it.map(i => i.id).join('|'), c = M.get(id) || M.set(id, { id, it, name, L: [] }).get(id); c.L.push(g);
  });
  for (const c of M.values()) {
    c.w = waste(c.L); c.todo = c.L.filter(g => !settled(g)).length; c.src = new Map();
    for (const g of c.L) if (!g.odd) { const S = new Set(g.map(x => source(x, c.it.length > 1))); if (S.size > 1) for (const n of S) c.src.set(n, (c.src.get(n) || 0) + 1); }
  }
  return [...M.values()].sort((a, b) => b.w - a.w);
}
const group = L => { const w = kept(L); return `<div class="gr2" data-g2="${L.ix}"><p class="gh"><b>${L.kind === 'same' ? 'Arquivos iguais' : L.kind === 'diff' ? E(L[0].i.n) : 'Outra versão'}</b>${L.kind === 'twin' && L.sure !== 'yes' ? '<em class="z-rev">Confira antes: não deu para confirmar que é o mesmo episódio</em>' : ''}${L.odd ? '<em class="z-rev">Números diferentes: veja qual é o certo</em>' : ''}<button data-all aria-pressed="${L.every(x => me.F[x.p] === 'keep')}">Manter todas</button><button class="pri" data-cmp>Comparar vídeos</button></p>${L.map((x, n) => `<div class="cp${w ? w === x ? ' yes' : ' no' : ''}"><div><b>${E(base(x.p))}</b><small>${E(dirOf(x.p))}</small><span>${info(x.e)}</span></div><button data-keep="${n}" aria-pressed="${w === x}">Ficar com esta</button>${tools(x.p)}</div>`).join('')}</div>`; };

// Excluídos que tinham o número de outro episódio, mas título diferente: talvez fossem únicos.
function regret() {
  const out = [];
  for (const [day, p] of me.D) {
    const i = owner(by, p); if (!i || i.c === 'F' || !VID.test(p)) continue;
    const rel = p.slice(i.id.length + 1), ep = episodeOf(rel); if (!ep) continue;
    const twin = i.files.filter(e => { const q = episodeOf(e[0]); return q && q.s === ep.s && q.e[0] === ep.e[0] && q.l === ep.l; });
    if (twin.length && twin.every(e => trust([{ p: from(i, e), e, i }, { p, e: [rel, ...e.slice(1)], i }]) === 'no')) out.push([day, p]);
  }
  return out;
}

function dupes() {
  if (!cat || $('dup').hidden) return;
  const C = clusters(), S = INS.same, W = INS.twin, D = marks('dup'), size = weigh(), left = auto(C.flatMap(c => c.L)), H = cat.held || [];
  line = C.flatMap(c => c.L);
  $('rule').value = rule();
  $('dn3').innerHTML = [[gb(waste(S)), `a mais em ${S.length.toLocaleString('pt-BR')} grupos de arquivos iguais`], [gb(waste(W)), `a mais em ${W.length.toLocaleString('pt-BR')} episódios com outra versão`], [[...S, ...W].filter(settled).length, `de ${(S.length + W.length).toLocaleString('pt-BR')} grupos decididos`]].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('');
  $('dact').hidden = !D.length;
  $('dmk').textContent = `${D.length.toLocaleString('pt-BR')} ${D.length === 1 ? 'cópia marcada' : 'cópias marcadas'} para sair, ${gb(D.reduce((a, p) => a + (size.get(p) || 0), 0))}.`;
  $('dauto').hidden = !left.length; $('dauto').textContent = `Escolher sozinho em ${left.length.toLocaleString('pt-BR')} ${left.length === 1 ? 'grupo' : 'grupos'}`;
  const lost = regret();
  $('dal').innerHTML = (lost.length ? `<div class="mis alert"><b>Confira o que já foi excluído (${lost.length}).</b> O número era igual ao de outro episódio, mas o título era diferente, então podia ser único. Se precisar, recupere pelo snapshot do servidor.${lost.map(([, p]) => `<br>${E(p)}`).join('')}</div>` : '') + INS.clash.map(c => `<p class="mis alert"><b>${E(c.i.n)}:</b> ${c.n} vídeos são os mesmos em "${E(base(c.d[0]))}" e "${E(base(c.d[1]))}", com números diferentes. Uma das duas pastas está com o conteúdo errado, e a temporada verdadeira pode estar faltando.</p>`).join('');
  $('dls').innerHTML = C.map(c => {
    const on = wide.has(c.id), a = auto(c.L).length, n = more['d' + c.id] || 20, done = c.L.length - c.todo;
    return `<div class="dc" data-dc="${E(c.id)}"><div class="dh">${cov(c.it[0])}<div class="di">${c.it.map(i => nt(i)).join(' + ')}<span>${c.L.length} ${c.L.length > 1 ? 'grupos' : 'grupo'}, ${gb(c.w)} a mais. ${done ? `${done} ${done > 1 ? 'decididos' : 'decidido'}.` : 'Nenhum decidido.'}${c.L.some(g => !sure(g) && !settled(g)) ? ` <em>${c.L.filter(g => !sure(g) && !settled(g)).length} para conferir</em>` : ''}</span><i><u style="width:${done / c.L.length * 100}%"></u></i></div><button data-open aria-expanded="${on}">${on ? 'Fechar' : 'Ver cópias'}</button>${a ? `<button data-autoc>Escolher sozinho</button>` : ''}</div>${c.src.size > 1 ? `<p class="ds"><span>Ficar sempre com</span>${[...c.src].map(([k, v]) => `<button data-src="${E(k)}">${E(k)} <small>${v}</small></button>`).join('')}</p>` : ''}${on ? c.L.slice(0, n).map(group).join('') + (c.L.length > n ? `<button class="more" data-moreg>Mostrar mais ${Math.min(40, c.L.length - n)}</button>` : '') : ''}</div>`;
  }).join('') || `<p>${ALL.length ? 'Nenhuma duplicata com esses filtros.' : cat.same ? 'Nenhuma duplicata encontrada.' : 'Clique em "Reler a pasta" para procurar arquivos iguais.'}</p>`;
  $('dtw').innerHTML = crowd('diff', 'Mesmo número, episódios diferentes', 'O número se repete, mas os títulos não combinam. É provável que seja só numeração errada, então não trato como duplicata. Compare antes de tirar qualquer um.', INS.diff, group) +
    crowd('twice', 'Mesmo título em mais de uma pasta', 'Pastas diferentes que parecem ser da mesma série ou do mesmo filme.', INS.twice, L => `<div class="gr2">${L.map(i => `<div class="cp"><div><b>${E(i.n)}</b><small>${E(i.id)}</small><span>${i.v} ${i.v > 1 ? 'vídeos' : 'vídeo'}, ${gb(i.g)}</span></div><button data-ti="${i.ix}">Abrir</button></div>`).join('')}</div>`);
  // pastas com mais de um arquivo separado: dá para devolver a pasta inteira
  const to_ = backer(), G = new Map(); for (const h of H) { const k = aside(h[0]), a = to_(h[0]).split('/'); if (a.length < 3) continue; const id = k + '|' + a.slice(0, catOf(a[0]) ? 2 : 1).join('/'), g = G.get(id) || G.set(id, [0, 0]).get(id); g[0]++; g[1] += h[1]; }
  const sets_ = [...G].filter(x => x[1][0] > 1).map(([id, [n, t]]) => { const [k, p] = [id.slice(0, id.indexOf('|')), id.slice(id.indexOf('|') + 1)]; return `<div class="cp"><div><b>${E(base(p))}</b><small>${E(dirOf(p))} em "${k}"</small><span>${files(n)}, ${gb(t)}</span></div><button data-backt="${E(p)}" data-backk="${E(k)}">Devolver a pasta inteira</button></div>`; }).join('');
  $('dhe').innerHTML = crowd('held', 'Já separadas no servidor', `Estão em "${DUPS}", na pasta principal, ou em "${REVIEW}", dentro da pasta de cada título. Confira com calma, devolva o que quiser e exclua o resto.`, H, h => `<div class="cp"><div><b>${E(base(h[0]))}</b><small>${E(dirOf(h[0]))}</small><span>${h[2] ? info(h) : mb(h[1])}</span></div><button data-back="${E(h[0])}">Devolver</button>${tools(h[0])}</div>`, H.length ? `${strays().length ? `<p class="wn"><b>${strays().length === 1 ? '1 arquivo está' : `${strays().length.toLocaleString('pt-BR')} arquivos estão`} na pasta "${REVIEW}" da principal.</b> Agora cada um fica na pasta de onde saiu. <button class="pri" data-rehome>Levar para a pasta de cada um</button></p>` : ''}<p class="sub"><b>${gb(H.reduce((a, h) => a + h[1], 0))}</b> no total. <button class="del" data-delheld>Excluir ${H.length === 1 ? 'esse arquivo' : `os ${H.length.toLocaleString('pt-BR')}`}</button></p>${sets_}` : '');
}
for (const k of ['dq', 'dk', 'ds']) $(k).oninput = dupes;
$('rule').onchange = e => { opt('rule', e.target.value); dupes(); };
$('dauto').onclick = () => mark(auto(line).flatMap(L => choose(L, best(L, rule()))));
$('dclr').onclick = () => mark(ALL.filter(g => g.some(x => me.F[x.p] === 'dup')).flat().map(x => [x.p, undefined]).concat(marks('dup').map(p => [p, undefined])));
$('dmove').onclick = () => {
  const D = marks('dup'), size = weigh(), used = new Set(), apart = p => { const no = k => used.has(k) || taken([])(k) !== undefined; let q = p; for (let n = 2; no(q.toLowerCase()); n++) q = p.replace(/(\.\w+)?$/, ` (${n})$1`); used.add(q.toLowerCase()); return q; }, tot = D.reduce((a, p) => a + (size.get(p) || 0), 0);
  carry({
    title: D.length === 1 ? 'Mover 1 duplicata' : `Mover ${D.length.toLocaleString('pt-BR')} duplicatas`, text: `Vão para a pasta "${DUPS}", com o mesmo caminho de antes. Nada é apagado, e dá para devolver depois. São ${gb(tot)}.`, go: 'Mover', verb: 'Separando',
    jobs: D.map(p => ({ from: p, to: apart(DUPS + '/' + legal(p)), mb: size.get(p) ?? -1 })), after: ok => arrive(ok),
    said: n => `${n.toLocaleString('pt-BR')} ${n === 1 ? 'cópia foi' : 'cópias foram'} para a pasta "${DUPS}". `, later: () => tell('Continuam marcadas. Baixe a lista de mudanças em Meu plano e mande no chat do Claude.'),
  });
};
// botões de um grupo de cópias, na aba Duplicatas e na página do título
function onGroup(t, near) {
  const g = t.closest('[data-g2]'); if (!g) return false;
  const d = t.dataset, L = ALL[g.dataset.g2], Q = near(L);
  if ('cmp' in d) compare(Q, Q.indexOf(L));
  else if ('all' in d) mark(L.map(x => [x.p, L.every(y => me.F[y.p] === 'keep') ? undefined : 'keep']));
  else if (d.keep) mark(kept(L) === L[d.keep] ? L.map(x => [x.p, undefined]) : choose(L, L[d.keep]));
  return true;
}
$('dup').onclick = e => {
  const t = e.target.closest('button') || e.target, d = t.dataset;
  if (d.more) { more[d.more] = (more[d.more] || 15) + 40; dupes(); return; }
    if (d.back) { giveBack([d.back]); return; } if ('rehome' in d) { rehome(); return; }
  const box = t.closest('[data-dc]');
  if (onGroup(t, L => L.kind === 'diff' ? INS.diff : line)) return;
  if (!box) return; const id = box.dataset.dc, C = clusters().find(c => c.id === id); if (!C) return;
  if ('open' in d) { if (wide.has(id)) wide.delete(id); else wide.add(id); dupes(); return; }
  if ('moreg' in d) { more['d' + id] = (more['d' + id] || 20) + 40; dupes(); return; }
  if ('autoc' in d) { mark(auto(C.L).flatMap(L => choose(L, best(L, rule())))); return; }
  if (d.src) { const x = C.L.filter(g => g.kind === 'twin' && g.sure !== 'yes').length; if (x) setTimeout(() => tell(`Atenção: em ${x} grupos não deu para confirmar que é o mesmo episódio. Compare alguns antes de mover ou excluir.`)); mark(C.L.filter(g => !g.odd).flatMap(L => { const mine = L.filter(x => source(x, C.it.length > 1) === d.src); return mine.length && mine.length < L.length ? choose(L, best(mine, rule())) : []; })); return; }
};
// "Para revisar" da pasta principal, de antes da versão 46: cada arquivo vai para a pasta de onde saiu.
const strays = () => (cat.held || []).filter(h => /^para revisar\/.+\//i.test(h[0]));
function rehome() {
  const pair = new Map(I.flatMap(i => DUO(i)).filter(([a]) => a.held).map(([a, b]) => [a.p, b.p])), used = new Set(), L = strays();
  carry({
    held: true, title: 'Levar para a pasta de cada um', text: `${L.length === 1 ? 'O arquivo sai' : `Os ${L.length.toLocaleString('pt-BR')} arquivos saem`} da pasta "${REVIEW}" da principal e ${L.length === 1 ? 'vai' : 'vão'} para uma pasta "${REVIEW}" dentro da pasta de onde ${L.length === 1 ? 'saiu' : 'saíram'}. Nada é apagado.`, go: 'Levar', verb: 'Levando',
    jobs: L.map(h => { let to = apart_(beside(dirOf(pair.get(h[0]) || origin(h[0])).replace(/\/$/, ''), base(h[0])), used); used.add(to.toLowerCase()); return { from: h[0], to, mb: h[1] }; }), after: ok => arrive(ok), said: n => `${n} ${n === 1 ? 'arquivo foi' : 'arquivos foram'} para a pasta de origem. `,
  });
}
// um nome que ainda não existe, com número se precisar
function apart_(p, used = new Set()) { const T = taken([]), no = k => used.has(k) || T(k) !== undefined; let q = p; for (let n = 2; no(q.toLowerCase()); n++) q = p.replace(/(\.\w+)?$/, ` (${n})$1`); return q; }
// Para onde um arquivo separado volta: a pasta de onde saiu ou, se o título mudou de nome depois, a pasta atual dele.
function backer() {
  const N = new Map(); for (const i of I) if (!i.loose) { const k = i.id.split('/')[0] + '|' + cleanName(i.r).toLowerCase(); N.set(k, N.has(k) ? null : i.id); }
  return p => { const o = origin(p), a = o.split('/'), v = catOf(a[0]) ? 1 : 0; if (a.length < v + 2 || owner(by, o)) return o; const id = N.get(a[0] + '|' + cleanName(a[v]).toLowerCase()); return id ? id + '/' + a.slice(v + 1).join('/') : o; };
}
function giveBack(P) {
  const size = new Map(cat.held.map(h => [h[0], h[1]])), to_ = backer();
  carry({
    title: P.length === 1 ? 'Devolver ao lugar de antes' : `Devolver ${P.length.toLocaleString('pt-BR')} arquivos`, text: P.length === 1 ? 'O arquivo volta para a pasta de onde saiu.' : 'Cada arquivo volta para a pasta de onde saiu.', go: 'Devolver', verb: 'Devolvendo', held: true, jobs: P.map(p => ({ from: p, to: to_(p), mb: size.get(p) ?? -1 })),
    after: ok => arrive(ok), said: n => `${n} ${n === 1 ? 'arquivo devolvido' : 'arquivos devolvidos'}. `,
  });
}

/* ---------- excluir ---------- */
let doom = null;
function ask(title, paths, dirs = []) {
  if (native.holds([...paths, ...dirs])) { tell(LOCKED); return; }
  if (busy) { tell('Espere a leitura terminar, ou clique em Parar, antes de excluir.'); return; }
  const set = new Set(paths), size = weigh(), all = look(), last = [];
  const mates = new Map();
  const safe = new Set(), add = (x, left) => mates.set(x.p, (mates.get(x.p) || []).concat(left.map(y => [y.p, y.e[1]])));
  for (const g of all.same) { const left = g.filter(x => !set.has(x.p)), cut = g.filter(x => set.has(x.p)); if (!cut.length) continue; if (!left.length) last.push(g[0]); else for (const x of cut) { safe.add(x.p); add(x, left); } }
  // outra versão do episódio só conta como perdida se nenhuma cópia igual ficar em outro lugar
  for (const g of all.twin) { const left = g.filter(x => !set.has(x.p)); if (!left.length) { if (!g.some(x => safe.has(x.p)) && !last.some(y => g.some(x => x.p === y.p))) last.push(g[0]); } else for (const x of g) if (set.has(x.p) && !safe.has(x.p)) add(x, left); }
  // o par que fica, original ou convertido, precisa existir de verdade na hora de excluir o outro
  for (const p of paths) { const k = me.J[p]; if (k && !set.has(k.to) && size.has(k.to)) mates.set(p, [[k.to, size.get(k.to)]]); }
  for (const i of I) if (i.files.some(e => set.has(from(i, e)))) for (const [a, b] of DUO(i)) for (const [x, y] of [[a, b], [b, a]]) if (set.has(x.p) && !set.has(y.p)) mates.set(x.p, [[y.p, y.e[1]]]);
  doom = { dirs, jobs: paths.map(p => ({ p, mb: size.get(p) ?? -1, keep: mates.get(p) })) };
  const total = paths.reduce((a, p) => a + (size.get(p) || 0), 0), n = paths.length;
  $('dt').textContent = title;
  $('dp').textContent = n ? `${n.toLocaleString('pt-BR')} ${n === 1 ? 'arquivo' : 'arquivos'}${total ? `. Libera ${vol(total)}` : ''}. Pastas que ficarem vazias também saem.` : dirs.length === 1 ? 'A pasta está vazia.' : 'Não há nenhum arquivo nelas. A pasta que tiver algum arquivo na hora de excluir continua no lugar.';
  $('dw').hidden = !last.length; if (last.length) $('dw').textContent = `Atenção: ${last.length === 1 ? `você vai excluir todas as cópias de "${base(last[0].p)}"` : `em ${last.length} casos você vai excluir todas as cópias do mesmo vídeo`}.`;
  $('dl').innerHTML = [...paths, ...dirs.map(d => d + '/')].slice(0, 300).map(p => `<div>${E(p)}</div>`).join('') + (n > 300 ? `<div>e mais ${n - 300}</div>` : '');
  $('dc').checked = false; $('dcl').hidden = n < 2 && !last.length; $('dy').disabled = !$('dcl').hidden;
  $('dlg').showModal(); $('dn').focus();
}
$('dc').onchange = () => { $('dy').disabled = !$('dc').checked; };
$('dn').onclick = () => $('dlg').close();
$('dlg').onclose = () => { doom = null; };

// Antes de qualquer mudança nova, desfaz a que parou no meio e relê a pasta.
async function fix() {
  busy = true; let t = ''; say('Arrumando a troca que parou no meio');
  try { t = await mend(handle, half()); delete me.Q[cat.root]; keep(); } catch (e) { console.error(e); tell(`Ainda não consegui arrumar: ${why(e)}. Tente de novo quando o servidor responder.`); return; } finally { busy = false; }
  await run({ handle }); tell(t + ' Se você estava fazendo outra mudança, clique de novo.');
}
let lost_ = false; // a pasta não respondeu
async function reach(mode) {
  const wr = mode === 'readwrite';
  if (!window.showDirectoryPicker) { tell(wr ? 'Mudar a pasta só funciona no Chrome ou no Edge de um computador.' : 'Escolha a pasta de novo para assistir: este navegador não guarda o acesso.'); return null; }
  try {
    if (!handle || handle.name.normalize('NFC') !== cat.root.normalize('NFC')) {
      const h = await showDirectoryPicker({ id: 'midia', mode });
      if (h.name.normalize('NFC') !== cat.root.normalize('NFC')) { tell(`Escolha a mesma pasta deste catálogo, "${cat.root}". Você escolheu "${h.name}".`); return null; }
      handle = h; put('dir', h);
    }
    if (await handle.requestPermission({ mode }) !== 'granted') { tell(wr ? 'Sem a permissão do navegador, nada mudou na pasta.' : 'Sem a permissão do navegador, não dá para abrir o vídeo.'); return null; }
    // servidor desligado ou pasta desconectada: melhor dizer isso do que errar arquivo por arquivo
    try { for await (const _ of handle.keys()) break; } catch { lost_ = true; plug(false); LIVE.clear(); tell(`A pasta "${handle.name}" não respondeu. Confira no ${FM} se o servidor está conectado e tente de novo.`); return null; }
    plug(true); setTimeout(() => sync.run(), 0);
    if (wr && half() && !busy) { await fix(); return null; }
    return handle;
  } catch (e) { lost_ = e.name !== 'AbortError'; tell(e.name === 'AbortError' ? 'Nenhuma pasta escolhida.' : 'O navegador não liberou essa pasta. Nada mudou.'); return null; }
}
// Enquanto a pasta muda fica um sinal guardado. Se a aba fechar no meio, o próximo início pede para reler.
let letGo = null;
// anotação da troca em andamento, para o caso de a aba fechar no meio
function note(q) { if (q) me.Q[cat.root] = q; else delete me.Q[cat.root]; keep(); }
function begin(what) { busy = true; stop = false; me.op = what; keep(); navigator.locks?.request(KEY + ':op', { ifAvailable: true }, () => new Promise(r => { letGo = r; })).catch(() => {}); }
function end(doubt) { busy = false; letGo?.(); letGo = null; if (doubt) warn(half() ? HALF : 'A rede falhou no meio da mudança, e não deu para saber onde um arquivo ficou. Releia a pasta para conferir.'); else { delete me.op; if (half()) warn(HALF); } keep(); }
// o que dizer sobre o que não deu certo
function tail(r, one, many) {
  const n = r.bad.length, H = r.hidden || [];
  return (n ? `${n} não ${n === 1 ? one : many}: ${[...new Set(r.bad.map(b => b[1]))].join('; ')}. ` : '') + (r.cut && !r.denied ? 'Parei porque vários seguidos deram erro: confira se o servidor está ligado e releia a pasta. ' : '') + (r.denied ? 'Confira se o seu usuário pode mudar arquivos nessa pasta de rede. ' : '') +
    (H.length ? `${H.length === 1 ? `A pasta "${base(H[0])}" ficou, porque ainda tem` : `${H.length} pastas ficaram, porque ainda têm`} arquivos que o Chrome não mostra. Se forem atalhos (.url), abra o título e clique em "Limpar pasta"; se forem vídeos, veja em Limpeza.` : '');
}
$('dy').onclick = async () => {
  const d = doom; if (!d || $('dy').disabled) return;
  $('dlg').close();
  player.close();
  const h = await reach('readwrite'); if (!h) return;
  begin('excluir'); let r = { ok: [], bad: [], dirs: [], hidden: [] }, odd = false;
  try {
    r = await erase(h, d.jobs, (n, of) => say(`Excluindo: ${n + 1} de ${of}`, n / of, true), () => stop);
    if (d.dirs.length && !r.bad.length && !stop) { const F = folder(h), L = new Set(d.dirs); for (const x of d.dirs) { const a = x.split('/'); for (let k = a.length - 1; k > 1; k--) L.add(a.slice(0, k).join('/')); } r.dirs.push(...await F.tidy(L)); r.hidden.push(...[...F.hidden].filter(x => !r.hidden.includes(x))); }
  } catch (e) { console.error(e); odd = true; r.bad.push(['', 'o navegador devolveu um erro']); }
  const weight = weigh(), free = r.ok.reduce((a, p) => a + (weight.get(p) || 0), 0); forget(r.ok, r.dirs); end(odd);
  tell((r.ok.length ? `${r.ok.length} ${r.ok.length === 1 ? 'arquivo excluído' : 'arquivos excluídos'} da pasta${free ? `, ${vol(free)} a menos` : ''}. ` : r.dirs.length ? r.dirs.length === 1 ? 'Pasta excluída. ' : `${r.dirs.length.toLocaleString('pt-BR')} pastas excluídas. ` : 'Nada foi excluído. ') + tail(r, 'foi excluído', 'foram excluídos'));
};
// Tira do catálogo o que saiu da pasta.
function forget(paths, dirs) {
  if (!paths.length && !dirs.length) return;
  const day = new Date().toLocaleDateString('sv-SE'), size = weigh();
  me.D = [...me.D, ...paths.map(p => [day, p, size.get(p) || 0])].slice(-5000); bank(paths.map(p => [p, size.get(p) || 0]));
  for (const [k, v] of Object.entries(me.J || {})) if (paths.includes(k) || paths.includes(v.to)) delete me.J[k];
  without(cat, paths, dirs); for (const p of paths) { delete me.F[p]; delete me.R[p]; delete me.N[p]; delete me.K[p]; delete me.A[p]; LIVE.delete(p); }
  // o que ficou pode pedir outro lugar, como um convertido que agora está sozinho
  use(cat); news(); fresh();
}
// Refaz a tela depois que a pasta mudou. O que veio antes não dá mais para desfazer.
function fresh() { hist = []; const y = scrollY; use(cat); for (const u of UNDO) $(u).disabled = true; keep(); store(); scrollTo(0, y); }
// Atualiza o catálogo e as escolhas depois de mover. ok: pares [de, para]. names: id do título -> {n}.
function arrive(ok, names, then) {
  if (!ok.length) return;
  const had = ok.map(([p]) => [me.R[p], me.F[p], me.N[p]]), went = remap(cat, ok, me.X, names);
  for (const [p] of ok) { delete me.R[p]; delete me.F[p]; delete me.N[p]; LIVE.delete(p); }
  for (const m of [me.K, me.A]) for (const [p, q] of ok) if (m[p]) { m[q] = m[p]; delete m[p]; }
  // o original guardado continua ligado ao novo, mesmo com outro nome
  { const G = new Map(ok); for (const [k, v] of Object.entries(me.J || {})) { if (G.has(v.to)) v.to = G.get(v.to); if (G.has(k)) { delete me.J[k]; if (away(G.get(k))) me.J[G.get(k)] = v; } } }
  ok.forEach(([, q], k) => {
    if (away(q)) return; const [r, f, n] = had[k];
    // número e título já estão no nome do arquivo; nome e pasta escolhidos à mão continuam valendo
    if (r && (r.n || r.d != null)) me.R[q] = { ...(r.n ? { n: r.n } : {}), ...(r.d != null ? { d: r.d } : {}) }; if (f) me.F[q] = f; if (n) me.N[q] = n;
  });
  for (const [a, b, whole, made] of went) {
    if (made) for (const k of ['V', 'U']) if (me[k][a] !== undefined) me[k][b] = me[k][a];
    if (whole && me.G[a] && a !== b) { me.G[b] = (me.G[b] || 0) + me.G[a]; delete me.G[a]; }
    if (whole) { const w = me.W['e:' + a], sb = me.W['s:' + a]; for (const [k, x] of [['V', a], ['U', a], ['P', a], ['W', 'e:' + a], ['W', 's:' + a]]) delete me[k][x]; if (sb) me.W['s:' + b] = sb; if (w) me.W['e:' + b] = w; }
  }
  then?.(went); backup.moved(ok); telegram.moved(ok, went); fresh();
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('.del'); if (!b || !cat) return; const d = b.dataset; e.stopPropagation();
  if (d.del) ask('Excluir este arquivo da pasta?', [d.del]);
  else if (d.delt) { const i = I[d.delt]; ask(`Excluir "${cur(i).n}" da pasta?`, inside(i)); }
  else if (d.deld) { const p = d.deld + '/', L = [...I.flatMap(i => i.files.map(f => from(i, f))), ...(cat.extra || [])].filter(x => x.startsWith(p)); ask(`Excluir a pasta "${base(d.deld)}"?`, L, [d.deld]); }
  else if ('dele' in d) { const L = (cat.empty || []).filter(x => x.startsWith(d.dele)); ask(L.length === 1 ? 'Excluir a pasta vazia?' : `Excluir ${L.length.toLocaleString('pt-BR')} pastas vazias?`, [], L); }
  else if ('delm' in d) ask('Excluir os arquivos marcados?', marks('rev'));
  else if ('deldup' in d) ask('Excluir as duplicatas marcadas?', marks('dup'));
  else if ('delheld' in d) ask('Excluir o que já foi separado?', cat.held.map(h => h[0]));
});
const inside = i => i.files.map(f => from(i, f)).concat(i.loose ? [] : (cat.extra || []).filter(p => p.startsWith(i.id + '/')));
take('dir').then(h => { handle ||= h || null; });

/* ---------- assistir e comparar ---------- */
async function live(p) {
  if (LIVE.has(p)) try { return await LIVE.get(p)(); } catch { /* tenta pelo caminho */ }
  const h = await reach('read'); if (!h) return null;
  return (await (await folder(h).file(p))?.h.getFile()) || null;
}
const size = p => { for (const i of I) for (const e of i.files) if (from(i, e) === p) return e; return null; };
const card = (p, e) => ({ p, name: base(p), dir: dirOf(p), info: e ? info(e) : '', q: e ? quality.tag(p, e) : '' });
// medir pela janela de comparar: L são os pares [original, convertido]
const gauge_ = L => { const P = quality.fit(L).filter(x => x[1].e && quality.can(x[1].e)), N = P.filter(([, b]) => !quality.of(b.p, b.e)); return P.length ? { t: N.length ? `Medir a qualidade${N.length > 1 ? ` das ${N.length} versões` : ''}` : 'Medir a qualidade de novo', go: () => { if (busy) { tell('Espere terminar, ou clique em Parar.'); return; } player.close(); quality.run(N.length ? N : P); } } : null; };
const less = (a, b) => { const k = a.e && b.e && a.e[1] ? Math.round((1 - b.e[1] / a.e[1]) * 100) : 0; return k ? `, <b>${Math.abs(k)}% ${k > 0 ? 'menor' : 'maior'}</b>` : ''; };
const kill = p => ask('Excluir este arquivo da pasta?', [p]);
async function watch(p) {
  if (!LIVE.has(p) && !await reach('read')) return;
  player.show([card(p, size(p))], { title: 'Assistir', get: live, kill, start: 0 });
}
async function compare(all, n) {
  const g0 = all[n], L = g0.slice(0, 4); if (!L.every(x => LIVE.has(x.p)) && !await reach('read')) return;
  player.show(L.map(x => card(x.p, x.e)), {
    title: L[0].i.n, count: `Grupo ${n + 1} de ${all.length}`, get: live, kill, kept: () => kept(L)?.p,
    keep: p => { const x = L.find(y => y.p === p); mark(kept(g0) === x ? g0.map(y => [y.p, undefined]) : choose(g0, x)); },
    step: d => { let j = n; if (d > 0) { j = all.findIndex((g, z) => z > n && !settled(g)); if (j < 0) j = Math.min(all.length - 1, n + 1); } else j = Math.max(0, n - 1); if (j !== n) compare(all, j); },
  });
}

/* ---------- abrir na pasta ---------- */
$('fa').value = me.at;
if (WIN) { $('fa').placeholder = 'Ex.: \\\\servidor\\midia ou Z:\\midia'; $('fih').textContent = 'O endereço é opcional. Sem ele, a configuração pergunta onde está a pasta. Fica salvo só neste navegador.'; $('fxp').hidden = false; }
$('ff2').onsubmit = e => { e.preventDefault(); me.at = $('fa').value.trim().replace(/[/\\]+$/, ''); keep(); tell(me.at ? 'Endereço salvo.' : 'Endereço removido.'); };
const own_ = () => { const at = me.at || ''; return (/^smb:\/\//i.test(at) ? '\\\\' + at.slice(6) : at).replaceAll('/', '\\'); };
let want = ''; // o que a pessoa quer abrir, para o botão de teste
// por uma moldura escondida, para a página não achar que está saindo no meio de uma conversão
const launch = p => { $('xpf')?.remove(); const f = document.createElement('iframe'); f.id = 'xpf'; f.hidden = true; f.src = explorer.link(cat.root, p); document.body.append(f); };
function setupX(p = '') { want = p; $('cfg').close(); $('xpm').textContent = ''; $('xpyes').hidden = true; $('xpc').hidden = !own_(); $('xpd').showModal(); }
$('xpg').onclick = async () => { const t = explorer.script(cat.root, own_()); try { await navigator.clipboard.writeText(t); $('xpm').textContent = 'Comando copiado. Agora cole no PowerShell e tecle Enter.'; } catch { save(new Blob([t], { type: 'text/plain' }), 'abrir-na-pasta.txt'); $('xpm').textContent = 'O comando foi salvo em um arquivo. Abra, copie tudo e cole no PowerShell.'; } };
$('xpt').onclick = () => { launch(want); $('xpm').textContent = 'Se o Chrome perguntar, marque "Sempre permitir" e clique em Abrir. O Explorador abriu?'; $('xpyes').hidden = false; };
$('xpyes').onclick = () => { me.xp = true; keep(); $('xpd').close(); tell('Pronto. "Abrir na pasta" agora abre o Explorador direto.'); };
$('xpn').onclick = () => $('xpd').close();
$('xpc').onclick = () => { $('xpd').close(); copyPath(want); };
$('xpr').onclick = async () => { me.xp = false; keep(); try { await navigator.clipboard.writeText(explorer.undo); $('xpm').textContent = 'Comando para remover copiado. Cole no PowerShell e tecle Enter.'; } catch { $('xpm').textContent = 'O navegador não deixou copiar.'; } };
$('fxb').onclick = () => { if (cat) setupX(); };
async function copyPath(p) { const d = p.slice(0, p.lastIndexOf('/')), path = (own_() + (d ? '/' + d : '')).replace(/[/\\]+$/, '').replaceAll('/', '\\'); let ok = true; try { await navigator.clipboard.writeText(path); } catch { ok = false; } tell(ok ? 'Caminho copiado. No Explorador de Arquivos, tecle Ctrl + L, cole e tecle Enter.' : `No Explorador de Arquivos, tecle Ctrl + L e digite ${path}`); }
async function reveal(p) {
  const root = cat.root, in_ = catOf(root) && p.startsWith(root + '/') ? p.slice(root.length + 1) : p, d = in_.slice(0, in_.lastIndexOf('/')), at = me.at || '';
  // no Windows, um link próprio abre o Explorador com o arquivo selecionado. Ele é ligado uma vez, por um comando
  if (WIN) { if (!me.xp) { setupX(in_); return; } launch(in_); tell('Abrindo no Explorador. Se nada abrir, vá em Ajustes, Abrir na pasta, e configure de novo.'); return; }
  const local = (/^(\/|[a-z]:|\\\\)/i.test(at) ? at : '/Volumes/' + (at.split('/').pop() || root)) + (d ? '/' + d : '');
  let copied = true; try { await navigator.clipboard.writeText(local); } catch { copied = false; }
  const how = copied ? 'o caminho já está copiado: no Finder, tecle Shift + Command + G e cole.' : `no Finder, tecle Shift + Command + G e digite ${local}`;
  if (/^(smb|afp|nfs):\/\//i.test(at)) { const a = document.createElement('a'); a.href = at + (d ? '/' + d.split('/').map(encodeURIComponent).join('/') : ''); a.click(); tell('Abrindo no Finder. Se não abrir, ' + how); }
  else { tell(how[0].toUpperCase() + how.slice(1) + ' Para abrir com um clique, preencha o endereço em "Abrir na pasta", nos Ajustes.'); }
}

/* ---------- criar pasta para vídeo solto ---------- */
let put_ = null, going = false;
// c: {title, text, go, verb, jobs, after, said, later}. done junta o que já mudou, e after só roda uma vez, no fim.
const LOCKED = 'Este título está sendo convertido pelo ffmpeg. Espere terminar, ou tecle Ctrl+C no PowerShell.';
function carry(c) {
  if (native.holds((c.jobs || []).map(j => j.from))) { tell(LOCKED); return; }
  if (busy) { tell('Espere a leitura terminar, ou clique em Parar, antes de mudar a pasta.'); return; }
  put_ = { copy: false, done: [], bad: [], ...c }; going = false;
  $('mt').textContent = c.title; $('mp').textContent = c.text; $('ms').innerHTML = c.sum || ''; $('mnl').hidden = !c.name; $('mr').parentElement.hidden = !c.names; $('mw').hidden = !c.note; $('mw').textContent = c.note || ''; $('mk').hidden = true; $('my').textContent = c.go;
  if (c.name) $('mn').value = c.name;
  plan(); $('mdl').showModal(); (c.name ? $('mn') : $('mc')).focus();
}
const goes = (L, name) => { const as = i => ({ ...cur(i), ...(name ? { n: name } : {}), s: 'ok' }); return lay(L, as, true, {}, (cat.extra || []).filter(isSub)).filter(m => m[3] && L.includes(m[3]) && m[0] !== m[1]).map(m => ({ from: m[0], to: m[1], mb: m[2][2] < 0 ? -1 : m[2][1], i: m[3] })); };
function plan() {
  const c = put_, name = c.name ? $('mn').value.replace(/[/\\:*?"<>|]/g, '').trim() : '';
  if (c.names && !c.copy) { c.jobs = goes(c.L, name); $('mr').checked = me.opt.ren; }
  $('ml').innerHTML = c.jobs.slice(0, 200).map(j => `<div>${E(j.from)}<br><b>${E(j.to)}</b></div>`).join('') + (c.jobs.length > 200 ? `<div>e mais ${c.jobs.length - 200}</div>` : '');
  $('my').disabled = !c.jobs.length || !!c.name && !name;
}
function nest(L) {
  const one = L.length === 1;
  carry({
    L, names: true, name: one ? cur(L[0]).n : '', title: one ? 'Criar pasta e colocar o vídeo dentro' : `Criar pasta para ${L.length} vídeos`, text: one ? 'A legenda com o mesmo nome vai junto.' : 'Cada vídeo ganha a própria pasta. As legendas vão junto.',
    go: one ? 'Criar pasta' : `Criar ${L.length} pastas`, verb: 'Colocando na pasta', jobs: [], after: ok => arrive(ok, new Map(L.map(i => [i.id, { n: one ? $('mn').value.replace(/[/\\:*?"<>|]/g, '').trim() || i.n : cur(i).n }]))), said: (n, ok) => { const k = new Set(ok.map(o => dirOf(o[1]))).size; return `${k} ${k === 1 ? 'pasta criada' : 'pastas criadas'}, com o vídeo dentro. `; },
    later: () => { decide(L.filter(i => by.get(i.id)).map(i => [i, { s: 'ok', ...(one ? { n: $('mn').value.trim() || i.n } : {}) }])); tell('Ficou no plano. Baixe a lista de mudanças em Meu plano e mande no chat do Claude.'); },
  });
}
$('mn').oninput = plan;
$('mr').onchange = () => { opt('ren', $('mr').checked); plan(); };
$('mc').onclick = () => $('mdl').close();
const wrap = (w, doubt) => { const ok = w.done; w.done = []; if (ok.length) w.after(ok); end(doubt || w.doubt); };
// fechou a pergunta depois de uma parte já ter mudado
$('mdl').onclose = () => { if (!going && put_?.live) wrap(put_); };
$('mk').onclick = () => { const w = put_; going = true; $('mdl').close(); wrap(w); w.later(); };
$('my').onclick = async () => {
  const w = put_; if (!w?.jobs.length) return; going = true; $('mdl').close();
  const h = await reach('readwrite'); if (!h) { if (w.live) wrap(w); return; }
  // o que está guardado dentro de uma pasta que muda de nome vai junto
  if (!w.copy) w.jobs = [...w.jobs, ...trail(w.jobs, cat.held || [])];
  begin(w.verb.toLowerCase()); w.live = true; let r;
  try { r = await relocate(h, w.jobs, (n, of, part) => say(`${w.copy ? 'Copiando' : w.verb}: ${n + 1} de ${of}${part ? `, ${Math.round(part * 100)}%` : ''}`, (n + (part || 0)) / of, true), () => stop, w.copy); }
  catch (e) { console.error(e); r = { ok: [], bad: [['', 'o navegador devolveu um erro']], left: [], hidden: [], doubt: true }; }
  if (r.dirs?.length) cat.empty = (cat.empty || []).filter(p => !r.dirs.some(d => p === d || p.startsWith(d + '/'))); // saíram junto com a pasta antiga
  w.done = joined(w.done, r.ok); w.doubt ||= r.doubt; r.bad = w.bad = [...w.bad, ...r.bad];
  if (r.stuck) {
    const tot = r.left.reduce((a, j) => a + Math.max(0, j.mb), 0);
    busy = false; put_ = { ...w, copy: true, jobs: r.left }; say(''); plan();
    $('mnl').hidden = $('mr').parentElement.hidden = true; $('mw').hidden = false; $('mk').hidden = !w.later; $('mw').textContent = `Seu navegador não consegue mover direto. Dá para copiar ${gb(tot)} pela rede, conferir a cópia e só então apagar o original.${w.later ? ' Se preferir, deixe no plano: pelo Claude a mudança é imediata, sem copiar.' : ''}`;
    $('my').textContent = 'Copiar e apagar o original'; $('my').disabled = false; going = false; $('mdl').showModal(); return;
  }
  const ok = w.done.filter(x => !aside(x[0]) || w.held); wrap(w);
  tell((ok.length ? w.said(ok.length, ok) : 'Nada mudou na pasta. ') + (stop && r.left.length ? `Parei antes de ${r.left.length === 1 ? '1 arquivo' : `${r.left.length} arquivos`}. ` : '') + tail(r, 'mudou', 'mudaram'));
};
document.addEventListener('click', e => {
  const b = e.target.closest?.('button'); if (!b || !cat) return; const d = b.dataset;
  if ('grall' in d) quality.gradeAll(); else if (d.nofim) unmake([I[d.nofim]]); else if ('nofims' in d) unmake(hit().filter(done)); else if (d.refim) remake(I[d.refim]); else if ('rehome' in d && b.closest('#tit')) rehome(); else if ('backt' in d) { const to_ = backer(); giveBack((cat.held || []).filter(h => aside(h[0]) === (d.backk || DUPS) && to_(h[0]).startsWith(d.backt + '/')).map(h => h[0])); } else if ('hid' in d) { page.leave(true); outside(true); tab('lim'); $('hid').open = true; $('hid').scrollIntoView({ block: 'center' }); }
  else if (d.ti) page.open(I[d.ti]); else if (d.ep) { if (convert.active(d.ep)) convert.panel(); else episode.open(d.ep); } else if (d.see) watch(d.see); else if (d.dir) reveal(d.dir); else if (d.mkd) nest([I[d.mkd]]); else if ('mka' in d) nest(I.filter(i => i.loose));
});

/* ---------- o que será feito ---------- */
// frases de describe() em lista, com o antes e depois embaixo
const says = w => `<ul>${w.lines.map(l => `<li>${E(l.t)}${l.a ? `<small>${E(l.a)} <i>→</i> <b>${E(l.b)}</b></small>` : l.b ? `<small><b>${E(l.b)}</b></small>` : ''}</li>`).join('')}</ul>`;
// marcador de espaço: hoje, depois do plano e a diferença. Tudo em GB, porque em TB uma economia pequena não aparece.
const gigs = m => m < 1000 ? mb(m) : `${(m / 1000).toLocaleString('pt-BR', { minimumFractionDigits: m < 1e6 ? 1 : 0, maximumFractionDigits: m < 1e6 ? 1 : 0 })} GB`;
const gauge = ({ now, out }, done) => `<div class="esp"><p>Hoje <b>${gigs(now)}</b></p><p>Vai ficar <b>${gigs(now - out)}</b></p><p${out ? ' class="eco"' : ''}>Economia <b>${out ? vol(out) : 'nenhuma'}</b></p>${done ? `<p class="eco">Já apagado <b>${vol(done)}</b></p>` : ''}<i><u style="width:${now ? (now - out) / now * 100 : 100}%"></u></i></div>`;
const LATER = 'O espaço só é liberado quando você excluir o que foi separado.';
// a biblioteca inteira, contando o que já foi separado no servidor e ainda não foi excluído
function ledger(M) { const s = space(M), held = (cat.held || []).reduce((a, h) => a + h[1], 0); return { ...s, held, now: s.now + held, out: s.out + held }; }
let due = 0;
function todo(ms = 200) {
  clearTimeout(due); due = setTimeout(() => {
    if (!cat) return;
    const M = lay(I, cur, false), w = describe(M), t = w.titles.size, s = ledger(M);
    const head = w.n ? `${t ? `${t.toLocaleString('pt-BR')} ${t === 1 ? 'título' : 'títulos'}, ` : ''}${w.n.toLocaleString('pt-BR')} ${w.n === 1 ? 'arquivo muda' : 'arquivos mudam'}` : '';
    $('todo').hidden = false; $('todo').innerHTML = `<p><b>${w.n ? head : 'Nada no plano'}</b><button class="lk" data-todo>Ver</button></p><span>${w.n ? `${head}. <i>Nada mudou na pasta ainda.</i>` : 'Nada no plano ainda. <i>Abra um título e clique em Aplicar.</i>'}</span>${gauge(s, me.free)}`;
    if ($('fim').hidden) return;
    const more_ = spare(index()), parts = [[s.dup, 'em duplicatas marcadas'], [s.rev, 'para revisar'], [s.held, 'já separados no servidor']].filter(x => x[0]).map(([m, x]) => `${vol(m)} ${x}`);
    $('esp').innerHTML = `<div class="dn"><div><b>${gigs(s.now)}</b>ocupados hoje</div><div><b>${gigs(s.now - s.out)}</b>depois do plano</div><div class="eco"><b>${s.out ? vol(s.out) : '0 GB'}</b>de economia</div>${me.free ? `<div class="eco"><b>${vol(me.free)}</b>já apagados</div>` : ''}</div><i class="br2"><u style="width:${s.now ? (s.now - s.out) / s.now * 100 : 100}%"></u></i>${calm.fold('esp', '<b>De onde vem esta conta</b>', `<p class="sub">${s.out ? `A economia vem de ${parts.join(', ')}. ${LATER}` : 'Nenhuma economia marcada ainda. Ela aparece quando você marca duplicatas ou arquivos para revisar.'}${more_ ? ` Há até <b>${vol(more_)}</b> a mais em cópias sem decisão, na aba Duplicatas.` : ''}${me.free ? ` O que já foi apagado conta o que você excluiu por aqui e o que saiu direto da pasta, visto a cada leitura.${me.D.some(d => d[2] === undefined) ? ' O que foi excluído antes de esta conta existir fica de fora.' : ''}` : ''}</p>`, 'wd')}`;
    const by_ = new Map(); for (const m of M) if (m[3] && w.titles.has(m[3])) (by_.get(m[3]) || by_.set(m[3], []).get(m[3])).push(m);
    const L = [...by_], n = more.todo || 40;
    $('plan').innerHTML = w.n ? `<div class="wd"><h3>${head}</h3><p>Nada mudou na pasta ainda, e nenhum vídeo será apagado.</p>${t > 1 ? says(w) : ''}<button data-tsv>Baixar lista de mudanças</button></div><h2>Título por título</h2>${L.slice(0, n).map(([i, X]) => { const y = describe(X), { out } = space(X); return `<details class="wt"><summary><b>${E(cur(i).n)}</b><span>${y.n.toLocaleString('pt-BR')} ${y.n === 1 ? 'arquivo' : 'arquivos'}${out ? `, economiza ${vol(out)}` : ''}</span></summary>${says(y)}<button data-ti="${i.ix}">Abrir e ajustar</button></details>`; }).join('')}${L.length > n ? `<button class="more" data-moret>Mostrar mais ${Math.min(60, L.length - n)}</button>` : ''}` : '<p class="sub">Nada no plano ainda. Abra um título e clique em Aplicar, ou use "Aplicar sugestões simples" na aba Organizar.</p>';
  }, ms);
}
document.querySelector('main').addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) visit(b.dataset.ir); });
$('todo').onclick = e => { if ('todo' in e.target.dataset) visit('fim'); };
$('plan').onclick = e => { const d = e.target.dataset; if ('moret' in d) { more.todo = (more.todo || 40) + 60; todo(0); } else if ('tsv' in d) $('tsv').onclick(); };

/* ---------- página de um título ---------- */
let queue = [];
const solo = on => {
  if (on && $('tit').hidden) queue = rank(hit());
  document.body.classList.toggle('solo', on); $('tit').hidden = !on; if (on) for (const s of VIEWS) $(s).hidden = true;
};
// as outras versões do mesmo original, de outra máquina ou de outra tentativa
const RIVAL = (a, b) => { const i = I.find(x => x.files.includes(b.e)); return i && !a.held ? DUO(i).filter(x => x[0].p === a.p && x[1].p !== b.p).map(x => x[1]) : []; };
function keepNew(i, a, b) { const L = RIVAL(a, b); ask(L.length ? `Ficar com este e excluir o original e ${L.length === 1 ? 'a outra versão' : `as outras ${L.length} versões`}?` : 'Ficar com o novo e excluir o original?', [a.p, ...L.map(x => x.p)]); }
const DUO = i => convert.duo(i, I), FACE = (a, b, L = RIVAL(a, b)) => player.show([b, ...L, a].map(x => { const k = card(x.p, x.e); if (x !== a) k.info += less(a, x); else if ([b, ...L].some(y => y.e && quality.of(y.p, y.e))) k.q = '<em class="ql ql-g">Original</em><small>a base da nota, vale 100%</small>'; return k; }), { rate: gauge_([b, ...L].map(x => [a, x])), title: L.length ? 'Compare: as versões novas e o original' : 'Compare: o novo e o original', get: live, kill, start: b.start });
// Volta ao original que está guardado em "Para revisar".
let swap_ = null;
function keepOld(i, a, b) {
  if (!a.held) { ask(RIVAL(a, b).length ? 'Excluir esta versão convertida?' : 'Ficar com o original e excluir o convertido?', [b.p]); return; }
  if (busy) { tell('Espere terminar, ou clique em Parar.'); return; }
  swap_ = [i, a, b]; $('swp').textContent = `O original (${mb(a.e[1])}) volta para o lugar do novo (${mb(b.e[1])}), com o nome que o novo tem agora. O novo é excluído e não vai para a lixeira.`; $('swl').innerHTML = `<div>${E(b.p)}</div>`; $('swd').showModal(); $('swn').focus();
}
$('swn').onclick = () => $('swd').close();
$('swy').onclick = async () => {
  const [i, a, b] = swap_; $('swd').close(); player.close(); const h = await reach('readwrite'); if (!h) return;
  begin('voltar'); let bad = '', doubt = false; const dark = lamp(); try { say('Trazendo o original de volta', .5, true); await convert.undo(h, folder(h), a, b); } catch (e) { if (!e.said) console.error(e); bad = why(e); doubt = !!e.doubt; } dark();
  if (!bad) { const e = b.e; [1, 2, 3, 4, 5].forEach(k => { e[k] = a.e[k]; }); cat.held = cat.held.filter(x => x !== a.e && x[0] !== a.p); delete me.J?.[a.p]; delete me.A[b.p]; LIVE.delete(b.p); LIVE.delete(a.p); }
  end(doubt); if (!bad) fresh(); tell(bad ? `Não deu para trocar: ${bad}.` : 'O original voltou para o lugar, e o novo foi excluído.');
};
calm.setup({ me, keep, draw: () => { if (cat) { list(); page.draw(); todo(0); } } });
page.setup({
  quality,
  tele: i => telegram.state(i), send: i => telegram.open(i),
  by: () => by, route, base: () => room ? '#pasta:' + room : location.pathname + location.search, above: () => room && now() === 'org' ? label(room) : '', items: () => { const L = queue.map(i => by.get(i.id)).filter(Boolean), i = by.get(page.now()); return L.length > 1 && L.includes(i) ? L : I; }, tab, visit, tabNow: now, solo, me, E, mb, gb, T, cur, label, info, kinds: i => Object.keys(i.k).filter(k => +k).map(k => `<b class="k${cls(+k)}">${CODEC[k]}</b>`).join(' e '), tools, see, spot, group, two, fm, pic, pickD, pickS, isSub, tell, ask, change, mark, decide, compare, says, HINT, cut: (i, only) => cutter.start(i, only), intro: (i, only) => notice.open([i], `de "${cur(i).n}"`, { only }), notes: notice.count, hevc: (i, only, mine) => convert.open([i], `de "${cur(i).n}"`, only, null, false, mine), olds: convert.count, chosen: (i, P) => convert.chosen(i, P).X.length, sheet: p => convert.active(p) ? convert.panel() : episode.open(p), isVid: p => VID.test(p), intros: opening.count, opening: opening.start, duo: DUO, face: (a, b) => FACE(a, b), keepOld, keepNew, redo_: convert.redo, again: x => convert.open([x.i], `de "${cur(x.i).n}"`, null, x), reread: solo_ ? reread : null, redo: i => { digest(i); store(); page.draw(); },
  opt: O, sweep: i => sweep.open(i), sweepN: i => sweep.list(i).length, taken: i => taken([i]), F: () => me.F, R: () => me.R, extra: () => cat.extra || [], empty: () => cat.empty || [], held: () => cat.held || [], backer, kind: p => isSub(p) ? 'Legenda' : kindOf('/' + p)[1], groups: i => index().filter(g => g.some(x => x.i === i)),
  done, gauge: (L, i) => gauge(space(L), i && me.G[i.id]), weight: P => { const S = new Set(P); return I.reduce((a, i) => a + i.files.reduce((t, e) => t + (S.has(from(i, e)) ? e[1] : 0), 0), 0); }, out: L => space(L).out, later: LATER, vol, spare,
  onGroup: (t, L) => onGroup(t, () => L), canUndo: () => hist.length > 0, undo: () => $('undo').onclick(), apply,
});
// Faz na pasta o que está no plano de um título.
function apply(i, P) {
  const L = P.filter(m => m[0] !== m[1]), tot = L.reduce((a, m) => a + Math.max(0, m[2][1]), 0), h = (i.hid || []).length;
  carry({
    title: `Organizar "${cur(i).n}" na pasta`, text: `${L.length.toLocaleString('pt-BR')} ${L.length === 1 ? 'arquivo muda' : 'arquivos mudam'} de lugar ou de nome, ${gb(tot)}. Nenhum vídeo é apagado.`, sum: says(describe(P)), go: 'Aplicar agora', verb: 'Organizando',
    note: h ? `Atenção: ${h === 1 ? '1 vídeo desta pasta tem um nome que o Chrome não mostra e vai ficar' : `${h} vídeos desta pasta têm nomes que o Chrome não mostra e vão ficar`} na pasta antiga. Melhor renomear no servidor primeiro: veja em Limpeza.` : '',
    jobs: L.map(m => ({ from: m[0], to: m[1], mb: m[2][2] < 0 ? -1 : m[2][1] })), after: ok => settle(i, P, ok),
    said: () => 'Pasta organizada. ', later: () => { if (by.get(i.id) === i) decide([[i, { s: 'ok' }]]); tell('Ficou no plano. Baixe a lista de mudanças em Meu plano e mande no chat do Claude.'); },
  });
}
// Depois de mover os arquivos de um título. P é o plano, ok o que deu certo.
function settle(i, P, ok) {
  const p = cur(i), old = i.id, M = new Set(ok.map(o => o[0])), missed = P.some(m => m[0] !== m[1] && m[2][2] >= 0 && !M.has(m[0]));
  arrive(ok, new Map([[old, { n: p.n }]]), went => {
    // o que deu certo já está como o plano pedia
    const done = { s: 'skip', d: p.d, k: 1 };
    for (const [, id, , made] of went) if (made) me.P[id] = { ...done };
    if (!cat.items.some(x => x.id === old)) delete me.P[old]; else if (!missed) me.P[old] = { ...done };
    const main = went.find(w => w[2]); if (main) page.moved(main[1]);
  });
}

/* ---------- dividir vídeos ---------- */
cutter.setup({ E, cur, live: p => live(p), opt: O, R: () => me.R, numbers: () => me.N, run: cutAll });
// jobs: {src, e, cuts, outs}. O original só sai do lugar depois que todas as partes foram conferidas.
// done guarda o número novo de cada arquivo da temporada, para um corte feito depois continuar a contagem.
async function cutAll(i, jobs, orig, done) {
  if (busy) { tell('Espere a leitura terminar, ou clique em Parar, antes de dividir.'); return; }
  const h = await reach('readwrite'); if (!h) return;
  begin('dividir'); const dark = lamp(), F = folder(h), ok = [], bad = [], went = new Map(); let stuck = false, denied = false, doubt = false, fresh_ = 0;
  try { for (let n = 0; n < jobs.length && !stop && !doubt; n++) {
    const j = jobs[n], made = [], on = p => say(`Dividindo: ${n + 1} de ${jobs.length}, ${Math.round(p * 100)}%. Deixe esta aba aberta.`, (n + p) / jobs.length, true); on(0);
    let d = null, P = null;
    try {
      const f = await F.file(j.src); if (!f) throw oops(barred(j.src) ? HIDE : 'não foi encontrado na pasta');
      const file = await f.h.getFile(); if (Math.round(file.size / 1e6) !== j.e[1]) throw oops('mudou desde a última leitura');
      // um arquivo vazio com o nome de uma parte é sobra de um corte que parou no meio
      for (const o of j.outs) { const t = await F.file(o); if (!t) continue; if ((await t.h.getFile()).size) throw oops(`já existe um arquivo chamado "${base(o)}"`); await t.up.removeEntry(t.name); }
      note({ src: j.src, mb: j.e[1], outs: j.outs }); d = f.up; const m = await split.open(file), L = await split.plan(m, j.cuts), over = await split.last(m), all = L.reduce((a, p) => a + p.size, 0); let past = 0;
      for (let k = 0; k < L.length; k++) {
        const name = base(j.outs[k]), g = await d.getFileHandle(name, { create: true }); made.push(name);
        const w = await g.createWritable(); try { await split.save(L[k], w, p => on((past + p * L[k].size) / all), () => stop); await w.close(); } catch (e) { await w.abort().catch(() => {}); throw e; }
        past += L[k].size; const c = await g.getFile(); if (c.size !== L[k].size) throw oops('a parte gravada ficou incompleta');
        const q = await split.open(c); if (Math.abs(q.seconds - L[k].seconds) > 1 || Math.abs(await split.last(q) - (k < L.length - 1 ? L[k].seconds : over - L[k].from)) > 12) throw oops('a parte gravada não confere'); L[k].mb = Math.round(c.size / 1e6);
      }
      P = L; note();
    } catch (e) {
      let left = 0; for (const x of made) await d.removeEntry(x).catch(() => { left++; }); if (!left) note(); else doubt = true;
      if (e.message === 'parado') break;
      if (!e.mkv && !e.said) console.error(e); bad.push(e.mkv ? e.message : why(e)); denied ||= stopped(e);
      if (e.name === 'QuotaExceededError' || stopped(e) && !ok.length) break; continue;
    }
    ok.push([j, P]);
    // as partes já estão gravadas e conferidas: só agora o original sai do lugar
    if (orig === 'rev' && !stuck) { const r = await relocate(h, [{ from: j.src, to: apart_(beside(dirOf(legal(j.src)).replace(/\/$/, ''), base(legal(j.src)))), mb: j.e[1] }]); if (r.ok.length) went.set(j.src, r.ok[0][1]); else if (r.stuck) stuck = true; doubt ||= r.doubt; }
  } } catch (e) { console.error(e); doubt = true; } finally { dark(); }
  if (ok.length) {
    cat.held ||= [];
    for (const [j, P] of ok) {
      const e = j.e, cut = i.loose ? p => p : p => p.slice(i.id.length + 1); P.forEach((p, k) => { const E_ = [cut(j.outs[k]), p.mb, e[2], e[3], Math.round(p.seconds / 60), '', Math.floor(Date.now() / 1000)]; if (i.loose) { const r = base(j.outs[k]); cat.items.push({ ...i, id: j.outs[k], r, n: cleanName(r), loose: 1, files: [[r, ...E_.slice(1)]] }); } else i.files.push(E_); });
      if (went.has(j.src)) { i.files = i.files.filter(x => x !== e); cat.held.push([went.get(j.src), ...e.slice(1)]); delete me.R[j.src]; delete me.F[j.src]; } else if (orig === 'rev') me.F[j.src] = 'rev';
      LIVE.delete(j.src);
    }
    const cutNow = new Set(ok.map(x => x[0].src)); for (const [p, n] of done) if (cutNow.has(p)) delete me.N[p]; else me.N[p] = [n[0], n.length];
    // quando não falta cortar mais nada, os episódios inteiros recebem o número novo no plano
    const wait_ = new Set(cutter.doubles(i, me.R, me.N).map(x => x.src).filter(p => !cutNow.has(p)));
    if (!wait_.size) for (const e of i.files) { const p = from(i, e), n = me.N[p]?.[0]; if (n && !cutNow.has(p) && n !== episodeOf(p)?.e[0]) { me.R[p] = { ...me.R[p], e: n }; fresh_++; } }
    i.files.sort((a, b) => a[0].localeCompare(b[0], 'pt', { numeric: true })); cat.items = cat.items.filter(x => x.files.length); fresh();
  }
  end(doubt); const because = [...new Set(bad)].join('; ');
  tell((ok.length ? `${ok.length} ${ok.length === 1 ? 'vídeo dividido' : 'vídeos divididos'} em ${ok.reduce((a, x) => a + x[1].length, 0)} partes. ` : 'Nada foi dividido. ') + (ok.length && orig === 'rev' ? went.size === ok.length ? `${ok.length === 1 ? 'O original está' : 'Os originais estão'} em "${REVIEW}". ` : 'Os originais ficaram no lugar, marcados para revisar. ' : '') + (fresh_ ? `${fresh_} ${fresh_ === 1 ? 'episódio inteiro ganhou' : 'episódios inteiros ganharam'} o número novo no plano. ` : '') + (bad.length ? `${bad.length} não ${bad.length === 1 ? 'deu' : 'deram'} certo: ${because}.` : '') + (denied ? ' Confira se o seu usuário pode gravar nessa pasta de rede.' : ''));
}
standard.setup({ items: () => I, cur, label, E, me, opt, full: O, moves: L => lay(L, i => { const p = cur(i); return { ...p, s: p.s || 'ok' }; }, true, me.F, []), decide, easy, tell, tab, dub: i => { page.open(i); page.dub(); }, hidden: () => !cat || $('pad').hidden || !$('cfg').open });

/* ---------- arquivos que o Chrome esconde, mensagem no início ---------- */
// trabalho longo que só lê a pasta, com progresso e Parar
async function task(f) {
  if (busy) { tell('Espere a leitura terminar, ou clique em Parar.'); return; }
  busy = true; stop = false; netRun++;
  try { const r = await f((t, p = -1) => say(t, p, true), () => stop); if (stop) say('Parado.'); else if (run_) say(''); return r; } catch (e) { console.error(e); tell('Não consegui ler a pasta. Tente de novo.'); } finally { busy = false; online(); }
}
const copy = async (t, name) => { try { await navigator.clipboard.writeText(t); tell('Comando copiado. Cole no Shell do TrueNAS.'); } catch { save(new Blob([t], { type: 'text/plain' }), name); } };
hidden.setup({ cat: () => cat, E, tell, copy, task, redo: () => { use(cat); store(); } });
backup.setup({ cat: () => cat, cur, E, vol, tell, task, reach, put, take, busy: () => busy, open: visit, base: { off, plugIn, plugOut, putAway }, syn: () => sync.line(), sync: async () => { if (await reach('readwrite')) sync.run(true); } });
const JOB = {
  me, keep, note, half: () => !!half(), cat: () => cat, gb: vol, say, tell, reach, begin, end, fresh, busy: () => busy, stopped: () => stop,
  // o novo entra na lista ao lado do original. O de um vídeo solto ganha a pasta própria.
  add: ({ i, e }, { at, mb: size_, subs }) => {
    const row = r => [r, size_, 5, e[3], e[4], e[5] || '', Math.floor(Date.now() / 1000)], d = at.slice(0, at.lastIndexOf('/'));
    if (!i.loose) { i.files.push(row(at.slice(i.id.length + 1))); inner(i.files); }
    else { const { m, eq, hid, ...x } = i; cat.items.push({ ...x, id: d, r: base(d), loose: 0, files: [row(base(at))] }); }
    if (cat.extra) cat.extra.push(...subs); if (!i.loose) digest(i); formats(); todo(); if (page.now() === i.id) page.draw(); keep(); store();
  },
  // o novo fica com o nome e o lugar do original, que passa para os separados
  swap: ({ i, e, p }, kept, size_, min, j, s) => {
    delete me.A[p];
    (me.J ||= {})[kept] = { to: p, k: min === undefined ? 'hevc' : 'intro', j, ...(s ? { s } : {}) };
    (cat.held ||= []).push([kept, ...e.slice(1)]); e[1] = size_; delete e[7]; if (min === undefined) e[2] = 5; else e[4] = min; LIVE.delete(p); if (cat.same) cat.same = cat.same.map(g => g.filter(q => q !== p)).filter(g => g.length > 1);
    digest(i); formats(); todo(); if (page.now() === i.id) page.draw(); keep(); store();
  },
  both: (p, q) => { const old = (cat.held || []).find(h => h[0] === q) || size(q), j = me.J?.[q]; if (!$('ply').open && document.visibilityState === 'visible') player.show([card(p, size(p)), card(q, old)], { rate: j && j.k !== 'hevc' ? null : gauge_([[{ p: q, e: old }, { p, e: size(p) }]]), title: 'Compare: o novo e o original', get: live, kill, start: j?.k === 'intro' ? Math.max(0, (j.j || 0) - 4) : undefined }); },
};
convert.setup({ ...JOB, items: () => I, win: WIN, native: X => native.open(X), name: WIN ? 'Windows' : /mac/i.test(navigator.platform) ? 'Mac' : 'outro computador', E, RES, rate: done => quality.run(done.map(([p, q]) => [{ p: q, e: size(q) || (cat.held || []).find(h => h[0] === q) }, { p, e: size(p) }]).filter(([a, b]) => a.e && b.e)), pill: quality.pill });
weak.setup({ items: () => I, me, keep, tell, E, label, cov, nt, cls, CODEC, RES, mb, gb, sheet: p => episode.open(p), changed: () => sum() });
native.setup({ ...JOB, items: () => I, E, isSub, spot: convert.spot, depth: x => x.i.loose ? x.p.split('/').length : x.i.id.split('/').length + 1, at: own_, root: async () => { if (off()) return null; const h = handle || await take('dir'); return h?.queryPermission && h.name.normalize('NFC') === cat?.root.normalize('NFC') && await h.queryPermission({ mode: 'read' }) === 'granted' ? h : null; } });
quality.setup({ items: () => I, store, me, keep, tell, E, gb: vol, task, busy: () => busy, file: p => live(p), linked: () => !!handle && !lost_, listed: () => weak.draw(), redraw: () => { if (page.now()) page.draw(); }, face: (a, b) => FACE(a, b) });
episode.setup({ quality, E, cls, CODEC, RES, mb, day, cur, items: () => I, R: () => me.R, F: () => me.F, dest: page.dest, notes: notice.count, subs: p => { const s = p.replace(/\.\w+$/, ''); return (cat.extra || []).filter(x => isSub(x) && x.startsWith(s + '.')).length; }, change, mark, see: watch, reveal, ask,
  // só lê se a permissão já existe: abrir a ficha não deve pedir nada
  peek,
  hevc: (i, only, mine) => convert.open([i], `de "${cur(i).n}"`, only, null, false, mine), opening: opening.start, cut: (i, only) => cutter.start(i, only), intro: (i, only) => notice.open([i], `de "${cur(i).n}"`, { only }), duo: i => convert.duo(i, I), redo: convert.redo, again: x => convert.open([x.i], `de "${cur(x.i).n}"`, null, x), goTo: i => page.open(i), keepNew, face: (a, b) => FACE(a, b), keepOld: (i, a, b) => keepOld(i, a, b),
  closed: () => { if (!page.now() && at_ === 'org' && vw() === 'p') list(); } });
opening.setup({ ...JOB, E, cur, live: p => live(p) });
$('fmt').onchange = weak.change;
$('fmt').onclick = e => { if (weak.click(e)) return; const d = e.target.dataset; if (d.hv) convert.open([I[d.hv]], `de "${cur(I[d.hv]).n}"`); else if ('hvall' in d) convert.open(I, 'na pasta toda'); else if ('usb' in d) monitor.open(); };
telegram.setup({ busy: () => busy, tell, config, cur, E, vol, done, task, reach, put, take, img: i => me.V[i.id] || '', own: i => !!me.U[i.id], subs: p => { const s = p.replace(/\.\w+$/, ''); return (cat.extra || []).filter(x => isSub(x) && x.startsWith(s + '.')); }, redraw: () => { if (cat && page.now()) page.draw(); }, fake: location.hostname === 'localhost' ? window.__tg : null });
monitor.setup({ win: WIN, tell, save }); $('usb').onclick = monitor.open; $('cvu').onclick = monitor.open;
// fechar também cala a busca de capas até o próximo aviso
$('msx').onclick = () => { $('msg').hidden = true; if (!busy) hold = Infinity; };
$('msg').onclick = e => { if (!$('cvo').hidden && !e.target.closest('#stop,#usb,#msx') && !String(getSelection())) convert.panel(); };
notice.setup({ cat: () => cat, E, gb: vol, say, tell, copy, task, reach, begin, end, stopped: () => stop, saved: () => { I.forEach(digest); refresh(); store(); } });

/* ---------- começo ---------- */
// Duas abas abertas gravariam uma por cima da outra, então só uma funciona por vez.
const lock = steal => new Promise(ok => {
  if (!navigator.locks) { ok(true); return; } let got = false;
  navigator.locks.request(KEY, steal ? { steal: true } : { signal: AbortSignal.timeout(900) }, () => { got = true; ok(true); return new Promise(() => {}); }).catch(() => { if (got) block(); else ok(false); });
});
function block() { mine = false; netRun++; if (!$('two').open) $('two').showModal(); }
$('two').oncancel = e => e.preventDefault();
$('twy').onclick = async () => {
  if ((await navigator.locks.query()).held.some(l => l.name === KEY + ':op')) { $('twop').textContent = 'A outra aba está mudando arquivos na pasta. Espere ela terminar e clique de novo.'; return; }
  try { sessionStorage.setItem(KEY, '1'); } catch { /* segue sem lembrar */ } location.reload();
};
srcT();
update.setup({ busy: () => busy, tell });
let steal = null; try { steal = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch { /* sem memória da aba */ }
if (!await lock(steal)) block();
else {
  await Promise.race([covers.ready, new Promise(r => setTimeout(r, 1500))]);
  let saved = null; try { saved = sane(await take('cat')); } catch { /* nada guardado, ou guardado com defeito */ }
  if (saved && !cat && !busy) try {
    use(saved); route();
    if (half()) warn(HALF); else if (me.op) warn('A última mudança na pasta não terminou: a aba fechou no meio. Releia a pasta para conferir o que mudou.');
    online();
  } catch (e) { console.error(e); cat = null; I = []; $('start').hidden = false; $('hero').hidden = $('work').hidden = $('discs').hidden = true; say('A última leitura guardada está com defeito. Escolha a pasta de novo.'); }
  olds();
  sync.setup({
    me, cat: () => cat, slim, sane, put, take, tell, E, get name() { return convert.machine(); }, reading: () => reading, paint: () => { if (cat) backup.draw(); },
    usual: (k, v) => k.startsWith('opt/') ? JSON.stringify(v) === JSON.stringify(OPT0[k.slice(4)]) : k === 'X/' && !v.length,
    tpl: v => ({ ...BASE, ...Object.fromEntries(Object.entries(plain_(v)).filter(([k, x]) => k in BASE && typeof x === 'string' && x)) }),
    root: async () => { if (!mine || off()) return null; handle ||= await take('dir') || null; return handle?.queryPermission && handle.name.normalize('NFC') === cat.root.normalize('NFC') ? handle : null; },
    // o que veio da outra máquina espera a pessoa terminar o que está fazendo
    hold: () => busy || !!document.querySelector('dialog[open]') || document.hasFocus() && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName),
    dropped: L => L.forEach(p => LIVE.delete(p)),
    joined: () => { if (page.now() && !cat.items.some(i => i.id === page.now())) page.leave(); fresh(); },
  });
}
