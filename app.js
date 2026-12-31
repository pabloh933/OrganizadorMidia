import { yearOf } from './names.js';
import { CODEC } from './media.js';
import { buildCatalog, readFormats } from './scan.js';
import { lookup, login, tvdb, nap } from './online.js';
import { study } from './gaps.js';

const $ = i => document.getElementById(i), E = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const STD = { F: 'Filmes', S: 'Series', D: 'Desenhos e Animes' }, HUE = { F: '#f59a3c', S: '#34b877', D: '#5b9bff' };
const RES = { 2160: '4K', 1080: '1080p', 720: '720p', 480: '480p ou menos', 0: '?' }, ST = { ok: 'Aplicar', skip: 'Manter', rev: 'Para revisar' };
const T = { fal: 'Faltam episódios', col: 'Coleção incompleta', rep: 'Repetido ou duas versões', mis: 'Temporada na pasta errada', ser: 'É série, está em Desenhos', des: 'É desenho, está em Séries', mix: 'Formatos misturados', men: 'Nome diz H.265, mas não é todo', sol: 'Filme solto, sem pasta', ano: 'Falta o ano', num: 'Episódios sem número padrão', sob: 'Sobras de download', exe: 'Contém um programa', d3: 'Versão 3D' };
const cls = c => [5, 4].includes(c) ? c : c ? 3 : 0;
const gb = m => m >= 1e6 ? (m / 1e6).toFixed(2).replace('.', ',') + ' TB' : (m / 1e3).toFixed(1).replace('.', ',') + ' GB';
const mb = m => m >= 1000 ? (m / 1000).toFixed(2).replace('.', ',') + ' GB' : m + ' MB';

/* ---------- memória do navegador ---------- */
const KEY = 'organizador-midia';
let me = { P: {}, W: {}, V: {}, U: {}, tv: '' };
try { me = { ...me, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* começa vazio */ }
tvdb.token = me.tv;
const keep = () => { try { me.tv = tvdb.token; localStorage.setItem(KEY, JSON.stringify(me)); } catch { say('O navegador não deixou salvar as escolhas. Copie o resumo antes de fechar.'); } };
const idb = new Promise(ok => { try { const r = indexedDB.open(KEY, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); } });
const kv = async (mode, fn) => { const d = await idb; if (!d) return; return new Promise(ok => { try { const t = d.transaction('kv', mode), r = fn(t.objectStore('kv')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => ok(); } catch { ok(); } }); };
const put = (k, v) => kv('readwrite', s => s.put(v, k)), take = k => kv('readonly', s => s.get(k));

/* ---------- estado ---------- */
let cat = null, I = [], by = new Map(), lim = 50, hist = [], stop = false, busy = false, netRun = 0, handle = null;
const cur = i => ({ s: '', n: i.n, d: i.tip || i.d, ...me.P[i.id] });
const label = c => cat?.cats[c] || STD[c];

function say(t, p, canStop) {
  $('msg').hidden = !t; $('msgt').textContent = t || '';
  $('bar').hidden = !(p >= 0); if (p >= 0) $('bar').value = p;
  $('stop').hidden = !canStop;
}

/* ---------- resumo de cada título ---------- */
function digest(i) {
  const s = i.st = study(i), k = i.k = {}, F = new Set(i.f0 || []);
  i.g = 0;
  for (const e of i.files) { i.g += e[1]; const v = k[e[2]] ??= [0, 0]; v[0]++; v[1] += e[1]; }
  i.v = i.files.length; i.q = [...new Set(i.files.map(e => e[3]).filter(Boolean))].sort((a, b) => b - a);
  const real = Object.keys(k).filter(c => +c), n = i.r.normalize('NFC');
  if (s.gaps.length) F.add('fal'); else F.delete('fal');
  if (i.m?.length) F.add('col');
  if (s.twice > 2 || i.eq) F.add('rep');
  if (s.wrong) F.add('mis');
  if (real.length > 1) F.add('mix');
  if (i.c !== 'F' && /h\.? ?26?5|h256|hevc/i.test(n) && real.some(c => c !== '5')) F.add('men');
  if (i.c !== 'F' && i.v > 1 && s.none > i.v / 2) F.add('num'); else F.delete('num');
  if (i.c === 'F' && i.loose) F.add('sol');
  if (i.c === 'F' && !yearOf(cur(i).n) && !/^cole[cç][aã]o/i.test(cur(i).n)) F.add('ano'); else F.delete('ano');
  if (i.j) F.add('sob');
  if (i.x) F.add('exe');
  i.tip = '';
  if (i.tv && i.c === 'D' && !i.tv.a) { F.add('ser'); i.tip = 'S'; }
  if (i.tv && i.c === 'S' && i.tv.a) { F.add('des'); i.tip = 'D'; }
  i.f = [...F].filter(f => T[f]);
  const o = i.auto = [];
  if (!i.o) {
    if (s.twice > 2) o.push(`${s.twice} episódios aparecem mais de uma vez nesta pasta.`);
    if (s.wrong) o.push(s.wrong > 1 ? `${s.wrong} episódios estão na pasta de outra temporada.` : 'Um episódio está na pasta de outra temporada.');
  }
  for (const [id, c] of Object.entries(i.eq || {})) o.push(id === i.id ? 'Há arquivos iguais entre si nesta pasta.' : `${c > 1 ? c + ' arquivos parecem iguais' : 'Um arquivo parece igual'} a outros de "${by.get(id)?.n || id}".`);
  if (s.pairs) o.push('Os episódios que faltam podem estar no mesmo arquivo do anterior.');
}

function use(c) {
  cat = c; I = c.items; by = new Map(I.map(i => [i.id, i])); I.forEach((i, k) => { i.ix = k; });
  I.forEach(digest);
  $('start').hidden = true; $('hero').hidden = $('work').hidden = $('fold').hidden = false;
  $('where').textContent = `${c.root}, lida em ${new Date(c.at).toLocaleDateString('pt-BR')}`;
  $('fc').innerHTML = '<option value="">Todas as pastas</option>' + ['F', 'S', 'D'].filter(k => I.some(i => i.c === k)).map(k => `<option value="${k}">${E(label(k))}</option>`).join('');
  refresh();
}
function refresh() {
  const v = $('ff').value, on = Object.keys(T).filter(f => I.some(i => i.f.includes(f)));
  $('ff').innerHTML = '<option value="">Tudo</option><option value="x264">Tem vídeo em H.264</option>' + on.map(f => `<option value="${f}">${T[f]}</option>`).join('');
  $('ff').value = [...$('ff').options].some(o => o.value === v) ? v : '';
  shelf(); list(); gaps(); formats();
}
const slim = () => ({ ...cat, items: I.map(({ id, top, c, r, n, d, o, z, f0, tv, m, eq, loose, j, x, files }) => ({ id, top, c, r, n, d, o, z, f0, tv, m, eq, loose, j, x, files })) });
const store = () => put('cat', slim());

/* ---------- lista ---------- */
const pic = i => { const u = me.V[i.id]; return `<span>${E((i.n[0] || '?').toUpperCase())}</span>` + (u && /^https:\/\//.test(u) ? `<img loading="lazy" referrerpolicy="no-referrer" alt="" src="${E(u)}">` : ''); };
const cov = i => `<button class="cv" data-c="${i.ix}" title="Trocar capa" aria-label="Trocar capa de ${E(i.n)}">${pic(i)}</button>`;
const fm = i => { const L = Object.entries(i.k).sort((a, b) => b[1][0] - a[1][0]); return L.map(([k, v]) => `<b class="k${cls(+k)}">${CODEC[k]}</b>${i.v > 1 ? ` em ${v[0]}` : ''}`).join(', ') + (i.q.length ? '. ' + i.q.map(q => RES[q]).join(' e ') : '') + (i.v > 1 ? `. Média de ${mb(Math.round(i.g / i.v))} por arquivo.` : '.'); };
const er = (e, mx, t) => `<div class="er"><div>${E(t ? t + ': ' + e[0] : e[0])}</div><p><b class="k${cls(e[2])}">${CODEC[e[2]]}</b>${e[3] ? ', ' + RES[e[3]] : ''}, ${mb(e[1])}${e[4] ? `, ${e[4]} min, ${Math.round(e[1] / e[4])} MB por minuto` : ''}</p><i class="k${cls(e[2])}" style="width:${Math.max(1, e[1] / mx * 100)}%"></i></div>`;
const hit = () => {
  const q = $('q').value.trim().toLowerCase(), c = $('fc').value, f = $('ff').value, s = $('fs').value;
  return I.filter(i => { const p = cur(i); return (!q || (i.r + ' ' + p.n).toLowerCase().includes(q)) && (!c || i.c === c) && (!f || (f === 'x264' ? i.k[4] : i.f.includes(f))) && (!s || (s === 'p' ? !p.s : p.s === s)); });
};
function row(i) {
  const p = cur(i), miss = [...i.st.gaps, ...(i.m || []).map(m => m.replace(/^Falta: /, ''))], notes = [i.o, ...i.auto].filter(Boolean);
  return `<article class="it" data-k="${i.ix}">${cov(i)}<div class="inf"><input class="n" id="n${i.ix}" aria-label="Nome novo" value="${E(p.n)}"><p class="raw"><i style="color:var(--${i.c})">${E(i.top || label(i.c))}</i> / ${E(i.r)}. ${i.v} ${i.v > 1 ? 'vídeos' : 'vídeo'}, ${gb(i.g)}</p><p class="fm">${fm(i)}</p><button class="eb" data-e aria-expanded="false">${i.v > 1 ? 'Ver episódios' : 'Ver arquivo'}</button><div class="eps" hidden></div>${i.f.length ? `<div class="tg">${i.f.map(f => `<span>${T[f]}</span>`).join('')}</div>` : ''}${miss.length ? `<ul class="mis">${miss.map(m => `<li>Falta: ${E(m)}</li>`).join('')}</ul>` : ''}${notes.map(n => `<p class="note">${E(n)}</p>`).join('')}</div><div class="ct"><select aria-label="Pasta de destino">${['F', 'S', 'D'].map(k => `<option value="${k}"${p.d === k ? ' selected' : ''}>Vai para ${E(label(k))}</option>`).join('')}</select>${Object.entries(ST).map(([k, v]) => `<button data-s="${k}" aria-pressed="${p.s === k}">${v}</button>`).join('')}</div></article>`;
}
function list() { const h = hit(); $('list').innerHTML = h.slice(0, lim).map(row).join('') || '<p>Nenhum título com esses filtros.</p>'; $('more').hidden = h.length <= lim; sum(); }
const easy = i => !cur(i).s && !i.f.includes('rep') && !i.f.includes('ano');
function sum() {
  const h = hit(), e = h.filter(easy).length, n = k => I.filter(i => cur(i).s === k).length;
  $('cnt').textContent = `${h.length} ${h.length === 1 ? 'título' : 'títulos'} aqui. ${I.length - n('')} de ${I.length} com decisão.`;
  $('bulk').textContent = e === 1 ? 'Aplicar 1 sugestão simples' : `Aplicar ${e} sugestões simples`; $('bulk').disabled = !e;
  $('st').innerHTML = [['Sem decisão', n(''), 'p'], ['Aplicar', n('ok'), 'ok'], ['Manter', n('skip'), 'skip'], ['Para revisar', n('rev'), 'rev']].map(([a, b, k]) => `<button class="gls" data-f="${k}"><b>${b}</b>${a}</button>`).join('');
  $('out').value = I.filter(i => cur(i).s).map(i => { const p = cur(i); return ST[p.s] + ': ' + i.id + (p.s === 'ok' ? '  →  ' + label(p.d) + '/' + p.n : ''); }).concat(wants().filter(g => me.W[g.id] === 'q').map(g => `Quero completar: ${g.t}, ${g.w}`)).join('\n') || 'Nenhuma escolha ainda.';
}
function shelf() {
  $('shelf').innerHTML = ['F', 'S', 'D'].map(c => { const x = I.filter(i => i.c === c); return x.length ? `<div class="sr" style="--c:${HUE[c]}"><b>${E(label(c))}</b> <span>${x.length} ${x.length > 1 ? 'títulos' : 'título'}, ${gb(x.reduce((a, i) => a + i.g, 0))}</span><div class="sp">${x.map((i, k) => `<button data-k="${i.ix}" class="${cur(i).s ? 'on' : ''}" tabindex="-1" title="${E(i.n)}, ${gb(i.g)}" aria-label="${E(i.n)}" style="flex:${Math.max(i.g, 400)} 1 0;height:${78 + (k * 7) % 22}%"></button>`).join('')}</div></div>` : ''; }).join('');
}
function paint(i) {
  const p = cur(i); $('shelf').querySelector(`[data-k="${i.ix}"]`)?.classList.toggle('on', !!p.s);
  const r = $('list').querySelector(`[data-k="${i.ix}"]`); if (!r) return;
  r.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === p.s));
  const n = r.querySelector('.n'); if (n !== document.activeElement) n.value = p.n;
  r.querySelector('select').value = p.d;
}
function decide(ch) { const old = []; for (const [i, p] of ch) { old.push([i.id, me.P[i.id]]); me.P[i.id] = { ...cur(i), ...p }; paint(i); } hist.push(old); $('undo').disabled = false; keep(); sum(); }

/* ---------- o que falta ---------- */
const wants = () => {
  const L = I.filter(i => i.st.gaps.length).map(i => ({ id: 'e:' + i.id, k: i.st.src === 'TVMaze' ? 'O' : 'B', t: i.n, w: i.st.gaps.join('. '), y: i.st.src === 'TVMaze' ? `Comparado com "${i.tv.n}" no TVMaze` : i.st.pairs ? 'Podem estar no mesmo arquivo do episódio anterior' : 'A numeração pula', i }));
  const tv = new Set(L.filter(g => g.k === 'O').map(g => g.t));
  return L.concat((cat?.gaps || []).filter(g => g.k === 'F' || !tv.has(g.t)).map(g => ({ ...g, i: by.get(g.i) })));
};
function gaps() {
  const W = wants();
  $('gl').innerHTML = [['O', 'Comparado com a lista oficial', 'Episódios já exibidos, segundo o TVMaze, que não estão na pasta. Só entra aqui quando a numeração da pasta combina com a do site.'], ['B', 'Buracos na numeração', 'O número do episódio ou da temporada pula dentro da pasta. Um arquivo com o número errado também aparece aqui.'], ['T', 'Séries que param antes do fim', 'Anotado no catálogo. Vale conferir antes de ir atrás.'], ['F', 'Coleções de filmes incompletas', 'Outros filmes da mesma franquia que não estão na pasta, anotados no catálogo.']]
    .map(([k, t, s]) => { const L = W.filter(g => g.k === k); return L.length ? `<h2>${t}</h2><p class="sub">${s}</p>` + L.map(g => `<div class="g" data-g="${E(g.id)}">${g.i ? cov(g.i) : `<div class="cv"><span>${E(g.t[0])}</span></div>`}<div><b>${E(g.t)}</b></div><div>${E(g.w)}<small>${E(g.y)}</small></div><div><button data-w="q" aria-pressed="${me.W[g.id] === 'q'}">Quero</button><button data-w="x" aria-pressed="${me.W[g.id] === 'x'}">Ignorar</button></div></div>`).join('') : ''; }).join('') || '<h2>Nada faltando</h2><p class="sub">Não achei buracos na numeração dos episódios.</p>';
}

/* ---------- formatos ---------- */
function formats() {
  const S = {}; for (const i of I) for (const [k, v] of Object.entries(i.k)) { const x = S[k] ??= [0, 0]; x[0] += v[0]; x[1] += v[1]; }
  const tot = Object.values(S).reduce((a, v) => a + v[1], 0) || 1;
  $('fb').innerHTML = Object.entries(S).sort((a, b) => b[1][1] - a[1][1]).map(([k, v]) => `<div><span><b class="k${cls(+k)}">${CODEC[k]}</b> ${v[0].toLocaleString('pt-BR')} ${v[0] > 1 ? 'vídeos' : 'vídeo'}, ${gb(v[1])}</span><i class="k${cls(+k)}" style="width:${v[1] / tot * 100}%"></i></div>`).join('');
  const H = I.filter(i => i.k[4]).sort((a, b) => b.k[4][1] - a.k[4][1]).slice(0, 20);
  $('f4').innerHTML = H.map(i => `<div class="er"><div><b>${E(i.n)}</b></div><p>${gb(i.k[4][1])} em H.264, ${i.k[4][0]} de ${i.v} ${i.v > 1 ? 'vídeos' : 'vídeo'}</p><i class="k4" style="width:${i.k[4][1] / H[0].k[4][1] * 100}%"></i></div>`).join('') || '<p>Nenhum vídeo em H.264.</p>';
  const X = I.filter(i => i.c !== 'F').flatMap(i => i.files.map(e => [e, i.n])).sort((a, b) => b[0][1] - a[0][1]).slice(0, 20);
  $('fe').innerHTML = X.map(([e, t]) => er(e, X[0][0][1], t)).join('') || '<p>Nenhum episódio.</p>';
}

/* ---------- ler a pasta ---------- */
async function run(source) {
  if (busy) return; busy = true; stop = false; netRun++;
  const on = p => say(p.t + (p.of ? `: ${p.n.toLocaleString('pt-BR')} de ${p.of.toLocaleString('pt-BR')}` : '') + (p.left > 1 ? `. Faltam uns ${Math.ceil(p.left)} min. Pode ir usando, mas deixe esta aba aberta.` : ''), p.of ? p.n / p.of : -1, true);
  try {
    const b = await buildCatalog(source, cat, on, () => stop);
    if (stop) { say('Leitura interrompida.'); return; }
    if (!b.cat.items.length) { say('Não achei vídeos nessa pasta. Escolha a pasta que contém os filmes e as séries.'); return; }
    use(b.cat); await store();
    online();
    const done = await readFormats(b, on, () => stop, () => { I.forEach(digest); shelf(); formats(); store(); });
    I.forEach(digest); refresh(); await store();
    const bad = I.reduce((a, i) => a + (i.k[0]?.[0] || 0), 0);
    say(done ? `Análise pronta: ${I.length} títulos.` + (bad ? ` ${bad} vídeos não puderam ser lidos.` : '') : 'Leitura interrompida. Clique em "Reler a pasta" para continuar de onde parou.');
  } catch (e) { console.error(e); say('Não consegui ler essa pasta. Confira se ela está conectada e tente de novo.'); } finally { busy = false; }
}
async function pick() {
  if (busy) return;
  if (!window.showDirectoryPicker) { $('dir').click(); return; }
  try { handle = await showDirectoryPicker({ id: 'midia', mode: 'read' }); } catch (e) { if (e.name !== 'AbortError') $('dir').click(); return; }
  put('dir', handle); run({ handle });
}
document.querySelectorAll('.pick').forEach(b => { b.onclick = pick; });
$('dir').onchange = e => { const files = [...e.target.files]; e.target.value = ''; if (files.length) run({ files }); };
$('again').onclick = async () => {
  if (busy) return; handle ||= await take('dir');
  if (!handle?.requestPermission) return pick();
  try { if (await handle.requestPermission({ mode: 'read' }) === 'granted') run({ handle }); } catch { pick(); }
};
$('stop').onclick = () => { stop = true; netRun++; say('Parando…'); };

/* ---------- catálogo em arquivo ---------- */
$('savec').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(slim())], { type: 'application/json' })); a.download = 'catalogo-midia.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
document.querySelectorAll('.openc').forEach(b => { b.onclick = () => $('catf').click(); });
$('catf').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || busy) return;
  try {
    const c = JSON.parse(await f.text());
    if (c.v !== 1 || !Array.isArray(c.items) || !c.items.every(i => typeof i.id === 'string' && typeof i.n === 'string' && STD[i.c] && Array.isArray(i.files))) throw Error('formato');
    c.cats ||= {}; c.gaps ||= []; use(c); say(`Catálogo aberto: ${I.length} títulos.`); store(); online();
  } catch { say('Esse arquivo não é um catálogo deste site.'); }
};

/* ---------- capas e episódios oficiais ---------- */
async function online(force) {
  const me2 = ++netRun, need = I.filter(i => force || me.V[i.id] === undefined || (i.c !== 'F' && i.tv === undefined));
  if (!need.length) return;
  let n = 0, bad = 0;
  const go = async (L, ms) => {
    for (const i of L) {
      if (me2 !== netRun) return;
      try {
        const r = await lookup(i);
        if (me2 !== netRun) return;
        if (!me.U[i.id]) me.V[i.id] = r.img || '';
        if (i.c !== 'F') i.tv = r.tv || null;
        digest(i); document.querySelectorAll(`[data-c="${i.ix}"]`).forEach(b => { b.innerHTML = pic(i); }); keep();
      } catch { bad++; }
      n++; if (!busy) say(`Buscando capas e listas de episódios: ${n} de ${need.length}. Já pode ir usando.`, n / need.length, true);
      await nap(ms);
    }
  };
  await Promise.all([go(need.filter(i => i.c === 'F'), 250), go(need.filter(i => i.c !== 'F'), 1100)]);
  if (me2 !== netRun) return;
  await store(); refresh();
  const no = I.filter(i => !me.V[i.id]).length;
  if (!busy) say(bad ? `${bad} títulos não responderam. Abra "Capas e episódios: fontes" para buscar de novo.` : no ? `Capas prontas. ${no} títulos ficaram sem capa: clique no quadrado para buscar com outro nome.` : '');
}
const srcT = () => { $('srct').textContent = tvdb.token ? 'Capas: TheTVDB conectado' : 'Capas e episódios: fontes'; };
$('tvf').onsubmit = async e => {
  e.preventDefault(); const k = $('tvk').value.trim(), p = $('tvp').value.trim(); if (!k) return;
  say('Conectando ao TheTVDB…');
  try { tvdb.token = await login(k, p); $('tvk').value = $('tvp').value = ''; $('src').open = false; srcT(); keep(); say(''); online(true); }
  catch (x) { say(x.status === 401 ? 'O TheTVDB não aceitou essa chave. Confira a chave e o PIN.' : x.status ? `O TheTVDB respondeu com erro ${x.status}. Tente mais tarde.` : 'O navegador não conseguiu falar com o TheTVDB. As capas continuam vindo das outras fontes.'); }
};
$('tvx').onclick = () => { tvdb.token = ''; srcT(); keep(); say('TheTVDB desconectado neste navegador.'); };
$('net').onclick = () => online(true);
document.addEventListener('error', e => { if (e.target.closest?.('.cv')) e.target.remove(); }, true);
document.addEventListener('click', async e => {
  const b = e.target.closest?.('button[data-c]'); if (!b) return;
  const i = I[b.dataset.c], q = prompt(`Capa de ${i.n}\nDigite outro nome para buscar ou cole o link de uma imagem (https://).`, i.n); if (!q) return;
  try { const u = /^https:\/\//.test(q) ? q : (await lookup(i, q)).img; if (!u) { say('Não achei capa com esse nome.'); return; } me.V[i.id] = u; me.U[i.id] = 1; keep(); document.querySelectorAll(`[data-c="${i.ix}"]`).forEach(x => { x.innerHTML = pic(i); }); }
  catch { say('A busca falhou. Confira a internet e tente de novo.'); }
});

/* ---------- controles ---------- */
const tab = v => { document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); for (const s of ['org', 'gap', 'fmt', 'fim']) $(s).hidden = s !== v; };
$('tabs').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { tab(b.dataset.v); if (cat) $('work').scrollIntoView({ block: 'nearest' }); } };
$('st').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; $('q').value = $('fc').value = $('ff').value = ''; $('fs').value = b.dataset.f; lim = 50; tab('org'); list(); };
$('shelf').onclick = e => { const i = I[e.target.dataset.k]; if (!i) return; $('fc').value = $('ff').value = $('fs').value = ''; $('q').value = i.r; tab('org'); list(); $('org').scrollIntoView(); };
for (const x of ['q', 'fc', 'ff', 'fs']) $(x).oninput = () => { lim = 50; list(); };
$('more').onclick = () => { lim += 50; list(); };
$('view').onclick = () => { const g = $('list').classList.toggle('gr'); $('view').textContent = g ? 'Ver em lista' : 'Ver em grade'; $('view').setAttribute('aria-pressed', g); };
$('list').onclick = e => {
  const a = e.target.closest('.it'); if (!a) return; const i = I[a.dataset.k], t = e.target;
  if (t.dataset.s) { decide([[i, { s: cur(i).s === t.dataset.s ? '' : t.dataset.s }]]); return; }
  const open = t.closest('[data-e]'), ord = t.dataset.o; if (!open && !ord) return;
  const b = a.querySelector('[data-e]'), x = a.querySelector('.eps');
  if (open && !x.hidden) { x.hidden = true; b.setAttribute('aria-expanded', false); return; }
  const o = ord || 'n', L = [...i.files]; if (o === 't') L.sort((p, q) => q[1] - p[1]);
  const mx = Math.max(1, ...L.map(f => f[1])); x.hidden = false; b.setAttribute('aria-expanded', true);
  x.innerHTML = (L.length > 1 ? `<div class="eh"><button data-o="n" aria-pressed="${o === 'n'}">Por nome</button><button data-o="t" aria-pressed="${o === 't'}">Maiores primeiro</button></div>` : '') + L.map(f => er(f, mx)).join('');
};
$('list').onchange = e => {
  const a = e.target.closest('.it'); if (!a) return; const i = I[a.dataset.k];
  if (e.target.matches('.n')) { const n = e.target.value.replace(/[/\\:*?"<>|]/g, '').trim() || i.n; e.target.value = n; decide([[i, { n }]]); digest(i); } else if (e.target.matches('select')) decide([[i, { d: e.target.value }]]);
};
$('bulk').onclick = () => decide(hit().filter(easy).map(i => [i, { s: 'ok' }]));
$('undo').onclick = () => { for (const [id, p] of hist.pop() || []) { if (p) me.P[id] = p; else delete me.P[id]; const i = by.get(id); if (i) paint(i); } $('undo').disabled = !hist.length; keep(); sum(); };
$('gl').onclick = e => { const w = e.target.dataset.w; if (!w) return; const r = e.target.closest('[data-g]'), id = r.dataset.g; if (me.W[id] === w) delete me.W[id]; else me.W[id] = w; keep(); r.querySelectorAll('[data-w]').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === me.W[id])); sum(); };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('out').value); $('copy').textContent = 'Copiado'; setTimeout(() => { $('copy').textContent = 'Copiar'; }, 2000); } catch { $('out').focus(); $('out').select(); } };
addEventListener('beforeunload', e => { if (busy) e.preventDefault(); });

/* ---------- começo ---------- */
srcT();
const saved = await take('cat');
if (saved?.v === 1 && saved.items?.length && !cat && !busy) { use(saved); online(); }
