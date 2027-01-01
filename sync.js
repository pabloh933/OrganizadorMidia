// Duas máquinas, a mesma pasta. Cada uma grava só o seu arquivo em ".organizador", dentro da pasta principal, e lê os das outras:
// assim ninguém escreve por cima de ninguém. Cada escolha e cada arquivo da lista leva a hora em que mudou, e vale o mais novo.
import { where, sort, inner, recount, away } from './catalog.js';
import { from } from './tree.js';

export const HOME = '.organizador';
const MAPS = ['P', 'W', 'F', 'R', 'N', 'J', 'U', 'V', 'K', 'A'], OLD = 90 * 864e5;
// nomes que o Windows troca por um sinal próprio só existem nele: não vão para a outra máquina
const own = p => /[\uf000-\uf0ff]/.test(p), js = x => JSON.stringify(x), obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};

/* ---------- retrato do que há agora ---------- */
// escolhas: 'P/id' -> valor. As opções do padrão entram uma a uma.
export function choices(me) {
  const M = new Map(); for (const k of MAPS) for (const [a, v] of Object.entries(me[k] || {})) if (!own(a)) M.set(k + '/' + a, v);
  for (const [a, v] of Object.entries(me.opt)) M.set('opt/' + a, v); M.set('X/', me.X); return M;
}
// lista: 'v/caminho' -> dados do vídeo, 'x/caminho' -> outro arquivo, 'e/pasta' -> pasta vazia
export function files(cat) {
  const M = new Map(), set = (k, p, v) => { if (!own(p)) M.set(k + p, v); };
  for (const i of cat.items) for (const e of i.files) set('v/', from(i, e), e.slice(1)); for (const h of cat.held || []) set('v/', h[0], h.slice(1));
  for (const p of cat.extra || []) set('x/', p, 1); for (const p of cat.empty || []) set('e/', p, 1); return M;
}

/* ---------- horas ---------- */
// S: { was: {chave: texto}, t: {chave: hora} }. Marca com a hora de agora o que mudou desde o último retrato. O que já existia antes de tudo começa com hora 1.
// first(chave, valor): a hora do que já existia, só no primeiro retrato.
export function mark(S, M, now, first) {
  let n = 0; const was = S.was || {}, next = {};
  for (const [k, v] of M) { const s = next[k] = js(v); if (was[k] !== s) { S.t[k] = first ? first(k, v) : now; n++; } }
  for (const k in was) if (!(k in next)) { S.t[k] = now; n++; }
  for (const k in S.t) if (!(k in next) && S.t[k] < now - OLD) delete S.t[k];
  S.was = next; return n;
}
// O que muda aqui com as escolhas da outra máquina. A e B: Map de valores; ta e tb: horas.
export function newer(A, ta, B, tb) {
  const out = []; for (const k in tb) {
    const a = ta[k] || 0, b = tb[k], x = A.get(k), y = B.get(k), same = js(x) === js(y);
    // as duas escolheram antes de começarem a se falar: fica a que decidiu alguma coisa
    const wins = x === undefined || (k[0] === 'P' && !!y?.s !== !!x?.s ? !!y?.s : js(y) > js(x));
    if (b > a || b === a && !same && y !== undefined && wins) out.push([k, y, b, same]);
  } return out;
}
// O mesmo para a lista de arquivos. full é a hora da última leitura da pasta toda: o que não está na lista também é informação, com essa hora.
export function news(A, a, B, b) {
  const out = [], full = Math.max(a.full, b.full), t = {};
  for (const k of new Set([...A.keys(), ...B.keys(), ...Object.keys(a.t), ...Object.keys(b.t)])) {
    const x = Math.max(a.full, a.t[k] || 0), y = Math.max(b.full, b.t[k] || 0), v = A.get(k), w = B.get(k);
    if (y > x ? js(v) !== js(w) : v && w && k[0] === 'v' && !v[1] && w[1] && v[0] === w[0]) out.push([k, w]);
    if (Math.max(x, y) > full) t[k] = Math.max(x, y);
  }
  return { out, full, t };
}
// Leva as mudanças para o catálogo. far é o catálogo da outra máquina, de onde vêm os dados de um título novo.
export function apply(cat, out, far, known) {
  const gone = new Set(out.map(x => x[0])), M = new Map(far.items.map(i => [i.id, i])), by = new Map(), fresh = new Set();
  for (const i of cat.items) { i.files = i.files.filter(e => !gone.has('v/' + from(i, e))); by.set(i.id, i); }
  cat.held = (cat.held || []).filter(h => !gone.has('v/' + h[0])); cat.extra = (cat.extra || []).filter(p => !gone.has('x/' + p)); cat.empty = (cat.empty || []).filter(p => !gone.has('e/' + p));
  for (const [k, v] of out) {
    if (v === undefined) continue; const p = k.slice(2);
    if (k[0] === 'x') cat.extra.push(p); else if (k[0] === 'e') cat.empty.push(p); else if (away(p)) cat.held.push([p, ...v]);
    else {
      const w = where(p, known); let i = by.get(w.id);
      if (!i) { const o = M.get(w.id) || {}; i = { c: w.c || 'F', n: w.r, d: w.own ? 'x:' + w.own : w.c || 'F', j: 0, x: 0, ...o, id: w.id, top: w.top, r: w.r, loose: w.loose ? 1 : 0, files: [] }; by.set(i.id, i); cat.items.push(i); fresh.add(i.id); }
      i.files.push([w.rel, ...v]); inner(i.files);
    }
  }
  cat.items = sort(cat.items.filter(i => i.files.length)); cat.extra.sort(); cat.empty.sort();
  const here = files(cat), has = p => here.has('v/' + p), seen = new Set((cat.same || []).map(js));
  cat.same = [...(cat.same || []), ...(far.same || []).filter(g => !seen.has(js(g)))].map(g => g.filter(has)).filter(g => g.length > 1);
  const G = new Set((cat.gaps || []).map(g => g.id)); cat.gaps = [...(cat.gaps || []), ...(far.gaps || []).filter(g => fresh.has(g.i) && !G.has(g.id))];
  for (const k in far.cats) cat.cats[k] ??= far.cats[k];
  if (far.at > cat.at) cat.at = far.at; recount(cat); return cat;
}

/* ---------- a pasta ---------- */
// de tempos em tempos grava de novo, mesmo sem novidade: conserta uma cópia que a rede tenha embaralhado
let wrote = 0;
let c, S = null, dirty = true, running = false, timer = 0, other = '', when = 0, need = false, state = 'off', again = false; const seen = new Map();
const blank = () => ({ dev: crypto.randomUUID().slice(0, 8), me: { t: {} }, cat: { t: {}, full: 0 }, root: '' });
const save = () => c.put('sinc', S);

export async function setup(x) {
  c = x; const o = await c.take('sinc'); S = o?.dev && o.me?.t && o.cat?.t ? o : blank();
  setInterval(() => { if (!document.hidden) run(); }, 12000); setInterval(() => { if (document.hidden) run(); }, 60000);
  addEventListener('visibilitychange', () => { if (!document.hidden) run(); });
  run();
}
// alguma coisa foi guardada: marca a hora e manda para a pasta daqui a pouco
export function touch() { if (!S) return; dirty = true; timer ||= setTimeout(() => { timer = 0; stamp(); run(); }, 2500); }

function stamp() {
  const cat = c.cat(); if (!cat || !S) return; const now = Date.now();
  if (mark(S.me, choices(c.me), now, S.me.was ? null : (k, v) => c.usual(k, v) ? .5 : 1)) dirty = true;
  if (S.root !== cat.root) { S.root = cat.root; S.cat = { t: {}, full: 0 }; }
  // enquanto a pasta é lida os dados ainda estão chegando: a leitura inteira vale pela hora dela
  if (c.reading()) return;
  const M = files(cat), full = cat.full || 0;
  if (full !== S.cat.full || !S.cat.was) { S.cat = { t: {}, full, was: Object.fromEntries([...M].map(([k, v]) => [k, js(v)])) }; dirty = true; } else if (mark(S.cat, M, now)) dirty = true;
}
const pack = () => { const { me } = c; return js({ v: 1, dev: S.dev, nome: c.name, at: Date.now(), me: Object.fromEntries([...choices(me)]), t: S.me.t, D: me.D, G: me.G, free: me.free, cat: c.slim(), ct: S.cat.t, full: S.cat.full }); };

// dados que vieram da outra máquina: só entra o que tem a forma certa
// name: o Mac às vezes mostra, por engano, o conteúdo de um arquivo com o nome do outro
function read(txt, name) {
  const o = JSON.parse(txt); if (o?.v !== 1 || o.dev && o.dev + '.json' !== name) throw Error('formato'); const t = {}, me = new Map(), ct = {};
  for (const [k, v] of Object.entries(obj(o.t))) if (v > 0 && /^([A-Z]|opt)\//.test(k)) t[k] = +v;
  for (const [k, v] of Object.entries(obj(o.me))) {
    const [m] = k.split('/'), ok = m === 'X' ? Array.isArray(v) && v.every(x => typeof x === 'string') : m === 'P' || m === 'R' ? v === obj(v) && !!v : m === 'J' ? typeof v?.to === 'string' : m === 'N' ? Array.isArray(v) : m === 'A' ? v?.n >= 0 && v.m > 0 : m === 'opt' ? true : ['string', 'number'].includes(typeof v);
    if (ok && (MAPS.includes(m) || m === 'X' || m === 'opt')) me.set(k, v); else delete t[k];
  }
  for (const [k, v] of Object.entries(obj(o.ct))) if (v > 0 && /^[vxe]\//.test(k)) ct[k] = +v;
  return { nome: String(o.nome || 'outro computador').slice(0, 40), at: +o.at || 0, me, t, D: (Array.isArray(o.D) ? o.D : []).filter(d => typeof d?.[0] === 'string' && typeof d[1] === 'string'), G: obj(o.G), free: +o.free || 0, cat: c.sane(o.cat), ct, full: +o.full || 0 };
}

// junta uma máquina com esta. Devolve quantas escolhas e quantos arquivos mudaram
function join(o) {
  const { me } = c, cat = c.cat(); let n = 0, m = 0, odd = 0;
  for (const [k, v, t, same] of newer(choices(me), S.me.t, o.me, o.t)) {
    S.me.t[k] = t; if (same) continue; const i = k.indexOf('/'), a = k.slice(0, i), b = k.slice(i + 1); if (a === 'P' || a === 'F' || a === 'R' || a === 'N') n++; odd++;
    if (a === 'X') { if (v) me.X.splice(0, me.X.length, ...v); } else if (v === undefined) { if (a !== 'opt') delete me[a][b]; } else if (a !== 'opt') (me[a] ||= {})[b] = v; else if (typeof v === typeof me.opt[b]) me.opt[b] = b === 'tpl' ? c.tpl(v) : v;
  }
  const D = new Map([...me.D, ...o.D].map(d => [d[0] + d[1], d]));
  if (D.size > me.D.length) { me.D = [...D.values()].sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0).slice(-5000); odd++; }
  for (const [k, v] of Object.entries(o.G)) if (v > (me.G[k] || 0)) { me.G[k] = v; odd++; }
  const free = Math.max(me.free, o.free, me.D.reduce((a, d) => a + (+d[2] || 0), 0)); if (free > me.free) { me.free = free; odd++; }
  // sem uma leitura completa feita nesta versão, não dá para saber quem está com a lista certa
  if (o.full) {
    const r = news(files(cat), S.cat, files(o.cat), { t: o.ct, full: o.full }); m = r.out.length;
    if (m) apply(cat, r.out, o.cat, me.X); cat.full = S.cat.full = r.full; S.cat.t = r.t; if (m) c.dropped(r.out.filter(x => x[1] === undefined).map(x => x[0].slice(2)));
  }
  if (odd || m) c.joined();
  // o retrato passa a ser o que ficou, sem contar como mudança feita aqui
  S.me.was = Object.fromEntries([...choices(me)].map(([k, v]) => [k, js(v)])); S.cat.was = Object.fromEntries([...files(c.cat())].map(([k, v]) => [k, js(v)]));
  return [n, m];
}

let drawn = ''; const paint = () => { const l = line(); if (l !== drawn) { drawn = l; c.paint(); } }, show = s => { state = s; paint(); };
// ask: o clique da pessoa, que pode abrir a pergunta do navegador
export async function run(ask) {
  if (!S || !c.cat()) return; if (running) { again ||= ask; return; } running = true;
  try {
    const h = await c.root(); if (!h) { show('off'); return; }
    const can = async mode => await h.queryPermission?.({ mode }) === 'granted';
    if (!await can('read')) { show('ask'); return; } const write = await can('readwrite');
    stamp();
    let dir = null; try { dir = await h.getDirectoryHandle(HOME, { create: write }); } catch (e) { if (e.name !== 'NotFoundError') throw e; }
    let n = 0, m = 0, who = ''; need = false;
    if (dir) for await (const [name, f] of dir.entries()) {
      if (f.kind !== 'file' || !/^[\w-]+\.json$/.test(name) || name === S.dev + '.json') continue;
      let x = seen.get(name), b; try { b = await f.getFile(); if (x?.k !== b.lastModified + ':' + b.size) { x = { k: b.lastModified + ':' + b.size, o: read(await b.text(), name), done: false }; seen.set(name, x); } } catch { continue; /* ainda está sendo gravado: fica para a próxima volta */ }
      if (x.o.at > when) { when = x.o.at; other = x.o.nome; }
      if (!x.o.full && !S.cat.full) need = true;
      if (x.done || c.hold()) continue;
      const r = join(x.o); x.done = true; n += r[0]; m += r[1]; if (r[0] || r[1]) { who = x.o.nome; dirty = true; }
    }
    if (dir && write && (dirty || Date.now() - wrote > 6e5) && !c.reading()) { dirty = false; wrote = Date.now(); try { const w = await (await dir.getFileHandle(S.dev + '.json', { create: true })).createWritable(); await w.write(pack()); await w.close(); } catch (e) { dirty = true; throw e; } }
    await save(); show(write ? 'on' : 'ask');
    if (n || m) c.tell(`Juntei o que foi feito no ${who}: ${[m && `${m.toLocaleString('pt-BR')} ${m === 1 ? 'mudança' : 'mudanças'} na pasta`, n && `${n.toLocaleString('pt-BR')} ${n === 1 ? 'escolha' : 'escolhas'}`].filter(Boolean).join(' e ')}.`);
    else if (ask) c.tell(need ? 'As duas máquinas já se falam. Falta clicar em "Reler a pasta" em uma delas, para as listas ficarem iguais.' : other ? `Tudo igual ao ${other}.` : 'Pronto deste lado. Abra o site na outra máquina e clique em "Sincronizar" lá também.');
  } catch (e) { console.error(e); show('bad'); if (ask) c.tell('Não consegui sincronizar: a pasta não respondeu. Confira se o servidor está ligado.'); }
  finally { running = false; if (again) { again = false; run(true); } }
}
// linha da lateral
export function line() {
  if (!S || state === 'off') return '';
  const t = when && new Date(when), h = t ? (t.toDateString() === new Date().toDateString() ? 'às ' : t.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ', ') + t.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
  if (state === 'on' && !need) return `<p class="syn on">${other ? `Sincronizado. ${c.E(other)} ${h}` : 'Esperando a outra máquina'}</p>`;
  return `<p class="syn">${state === 'bad' ? 'A sincronia falhou' : need ? 'Falta reler a pasta uma vez' : 'Usa em outra máquina?'} ${need && state === 'on' ? '' : '<button class="lk" data-syn>Sincronizar</button>'}</p>`;
}
