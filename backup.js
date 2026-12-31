// Outro disco: compara com a pasta principal e copia o que falta, nos dois sentidos. Nunca apaga nem grava por cima de um arquivo que já existe.
import { VIDEO, catOf, legal } from './names.js';
import { folder, oops, why } from './disk.js';
import { listFiles, pool } from './scan.js';
import { sample } from './media.js';
import { from } from './tree.js';
import { isSub } from './clean.js';

const nfc = s => s.normalize('NFC'), low = s => legal(nfc(s)).toLowerCase(), round = b => Math.round(b / 1e6), base = p => p.split('/').pop(), num = n => n.toLocaleString('pt-BR');

// main: [{p, mb, i}] da pasta principal. files: [[caminho, bytes]] do outro disco. links: caminho na principal -> caminho no outro disco.
// both: está nos dois. diff: mesmo caminho e outro tamanho. miss: falta no outro disco. more: só existe no outro disco.
export function match(main, files, links) {
  const at = new Map(files.map(f => [low(f[0]), f])), used = new Set(), r = { both: [], diff: [], miss: [], more: [] };
  for (const x of main) {
    const f = links[x.p] && at.get(low(links[x.p])), g = at.get(low(x.p)), y = f && round(f[1]) === x.mb ? f : g && round(g[1]) === x.mb && g[1] ? g : null;
    if (y) { used.add(y); r.both.push([x, y]); } else if (g?.[1]) { used.add(g); r.diff.push([x, g]); } else r.miss.push(x);
  }
  r.more = files.filter(f => f[1] && !used.has(f)); return r;
}
// Procura, pelo conteúdo, os que estão no outro disco com outro nome ou em outra pasta. open(p) e openTo(p) abrem um arquivo de cada lado.
export async function seek(miss, files, links, open, openTo, on, stop) {
  const by = new Map(), memo = new Map(); for (const f of files) if (f[1]) (by.get(round(f[1])) || by.set(round(f[1]), []).get(round(f[1]))).push(f);
  const L = miss.filter(x => x.mb && by.has(x.mb)); let n = 0;
  const print = f => { if (!memo.has(f)) memo.set(f, openTo(f[0]).then(x => sample(x)).catch(() => null)); return memo.get(f); };
  await pool(L, 6, async x => {
    try {
      const f = await open(x.p), C = by.get(x.mb).filter(y => y[1] === f.size).sort((a, b) => (base(b[0]) === base(x.p)) - (base(a[0]) === base(x.p)));
      if (C.length) { const h = await sample(f); for (const y of C) if (await print(y) === h) { links[x.p] = y[0]; break; } }
    } catch { /* não abriu: continua como faltando */ }
    on?.(++n, L.length);
  }, stop);
}
// Copia de um disco para o outro e confere cada cópia. jobs: [{from, to}]. Devolve ok: [de, para, bytes] e bad: [caminho, motivo].
export async function duplicate(A, B, jobs, on, stop) {
  const F = folder(A), G = folder(B), out = { ok: [], bad: [], full: false }; let row = 0;
  for (let n = 0; n < jobs.length && !stop?.(); n++) {
    const { from: p, to } = jobs[n], k = to.lastIndexOf('/'), name = to.slice(k + 1); let made = [], d = null, born = false, big = false; on?.(n, 0);
    try {
      const f = await F.file(p); if (!f) throw oops('não foi encontrado');
      const file = await f.h.getFile(), t = await G.file(to); big = file.size >= 2 ** 32;
      // um arquivo vazio é sobra de uma cópia que parou no meio
      if (t && ((await t.h.getFile()).size || !file.size)) throw oops('já existe um arquivo com esse nome no destino');
      const m = await G.make(to.slice(0, Math.max(0, k))); made = m.made; d = m.dir;
      const h = await d.getFileHandle(t?.name || name, { create: true }); born = true;
      const w = await h.createWritable(); let sum = 0, last = 0;
      await file.stream().pipeThrough(new TransformStream({ transform(c, x) { if (stop?.()) throw Error('parado'); sum += c.byteLength; if (sum - last > 2e7) { last = sum; on?.(n, sum / file.size); } x.enqueue(c); } })).pipeTo(w);
      const c = await h.getFile(); if (c.size !== file.size || await sample(c, 24) !== await sample(file, 24)) throw oops('a cópia não ficou igual e foi descartada');
      out.ok.push([p, to, file.size]); row = 0;
    } catch (e) {
      if (born) await d.removeEntry(name).catch(() => {}); await G.tidy(made);
      if (e.message === 'parado') break;
      out.bad.push([p, e.name === 'QuotaExceededError' ? 'acabou o espaço no disco' : e.said ? e.message : e.name === 'NotAllowedError' || e.name === 'NoModificationAllowedError' ? why(e) : big ? 'o disco recusou um arquivo acima de 4 GB, o que acontece em disco no formato FAT32' : 'um dos discos devolveu um erro']);
      if (e.name === 'QuotaExceededError') { out.full = true; break; } if (!e.said && ++row >= 5) break;
    }
  }
  return out;
}

/* ---------- tela ---------- */
const $ = i => document.getElementById(i);
let c = null, O = null, H = null, R = null, view = 'miss', lim = 40, now = null; const pick = new Set();
export async function setup(x) { c = x; if (!window.showDirectoryPicker) { $('bact').hidden = true; } H = await c.take('dir2') || null; const o = await c.take('other'); if (o?.files) O = o; draw(); }
const save = () => c.put('other', O);
const main = () => c.cat().items.flatMap(i => i.files.map(e => ({ p: from(i, e), mb: e[1], i })));
// os arquivos da pasta principal mudaram de lugar pelo site: a ligação vai junto
export function moved(ok) { if (!O) return; for (const [a, b] of ok) if (O.links[a]) { O.links[b] = O.links[a]; delete O.links[a]; } else { const f = O.files.find(y => low(y[0]) === low(a)); if (f) O.links[b] = f[0]; } save(); }
const groups = () => {
  const G = new Map(), add = (k, n, p, mb) => { const g = G.get(k) || G.set(k, { k, n, P: [], mb: 0 }).get(k); g.P.push(p); g.mb += mb; };
  if (view === 'miss') for (const x of R.miss) add(x.i.id, c.cur(x.i).n, x.p, x.mb);
  else if (view === 'diff') for (const [x] of R.diff) add(x.i.id, c.cur(x.i).n, x.p, x.mb);
  else for (const f of R.more) { const a = f[0].split('/'), k = a.slice(0, catOf(a[0]) && a.length > 1 ? 2 : 1).join('/'); add(k, k, f[0], round(f[1])); }
  return [...G.values()].sort((a, b) => b.mb - a.mb);
};
export function draw() {
  const cat = c?.cat(); if (!cat || $('bak').hidden) return; const { E, vol } = c;
  $('bagain').hidden = !H || !O; $('bpick').textContent = O ? 'Trocar o outro disco' : 'Escolher o outro disco'; $('bpick').className = O ? '' : 'pri';
  if (!O || O.root !== cat.root) { R = null; $('bres').innerHTML = O ? '<p class="sub">A última comparação foi feita com outra pasta principal. Compare de novo.</p>' : ''; return; }
  R = match(main(), O.files, O.links); const sum = (L, f) => L.reduce((a, x) => a + f(x), 0), S = { miss: sum(R.miss, x => x.mb), both: sum(R.both, x => x[0].mb), more: sum(R.more, f => round(f[1])), diff: sum(R.diff, x => x[0].mb) }, all = S.miss + S.both + S.diff || 1;
  const L = groups(), keys = new Set(L.map(g => g.k)); for (const k of pick) if (!keys.has(k)) pick.delete(k);
  const P = L.filter(g => pick.has(g.k)), use = P.length ? P : L, mb = use.reduce((a, g) => a + g.mb, 0), n = use.reduce((a, g) => a + g.P.length, 0);
  $('bres').innerHTML = `<p class="sub">"${E(O.name)}", comparado em ${new Date(O.at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.${O.part ? ' A comparação foi interrompida, então pode haver arquivo com outro nome contado como faltando.' : ''}</p>
<div class="dn"><div class="eco"><b>${vol(S.both)}</b>já têm cópia (${num(R.both.length)})</div><div><b>${vol(S.miss)}</b>faltam no outro disco (${num(R.miss.length)})</div><div><b>${vol(S.more)}</b>só no outro disco (${num(R.more.length)})</div></div>
<i class="br2 bk"><u style="width:${S.both / all * 100}%"></u></i>
<div class="seg" role="group" aria-label="O que mostrar">${[['miss', 'Falta no outro disco'], ['more', 'Só no outro disco'], ['diff', 'Tamanho diferente']].map(([k, t]) => `<button data-bv="${k}" aria-pressed="${view === k}">${t}</button>`).join('')}</div>
<p class="sub">${{ miss: 'Sem cópia no outro disco. Marque alguns títulos, ou copie todos. As legendas vão junto.', more: 'Existem no outro disco e não na pasta principal. Podem ser o que você apagou ou perdeu. Dá para trazer de volta.', diff: 'O caminho é o mesmo, mas o tamanho não. O site não troca nenhum dos dois: veja qual quer manter.' }[view]}</p>
${L.length && view !== 'diff' ? `<p class="act"><button class="pri" data-bgo>${view === 'miss' ? 'Copiar para o outro disco' : 'Trazer para a pasta principal'}: ${num(n)} ${n === 1 ? 'vídeo' : 'vídeos'}, ${vol(mb)}</button>${P.length ? '<button data-bclr>Limpar seleção</button>' : ''}</p>` : ''}
${L.slice(0, lim).map(g => `<details class="wt"><summary>${view === 'diff' ? '' : `<input type="checkbox" data-bk="${E(g.k)}" ${pick.has(g.k) ? 'checked' : ''} aria-label="Selecionar ${E(g.n)}">`}<b>${E(g.n)}</b><span>${num(g.P.length)} ${g.P.length === 1 ? 'vídeo' : 'vídeos'}, ${vol(g.mb)}</span></summary><div class="wl">${g.P.slice(0, 200).map(p => `<div>${E(p)}</div>`).join('')}${g.P.length > 200 ? `<div>e mais ${g.P.length - 200}</div>` : ''}</div></details>`).join('') || '<p>Nada aqui.</p>'}${L.length > lim ? `<button class="more" data-bmore>Mostrar mais ${Math.min(60, L.length - lim)}</button>` : ''}`;
}
async function allow(mode) { try { if (await H.requestPermission({ mode }) === 'granted') return true; } catch { /* sem clique recente */ } c.tell('Falta a permissão do navegador para o outro disco. Clique de novo e escolha Permitir.'); return false; }
$('bpick').onclick = async () => {
  if (c.busy()) { c.tell('Espere terminar, ou clique em Parar.'); return; }
  let h; try { h = await showDirectoryPicker({ id: 'outro', mode: 'read' }); } catch (e) { if (e.name !== 'AbortError') c.tell('O navegador não liberou esse lugar. Se for o disco inteiro, crie uma pasta nele e escolha a pasta.'); return; }
  // escolheu o disco inteiro e ele já tem uma pasta com o nome da principal: vale ela
  const inner = await h.getDirectoryHandle(c.cat().root).catch(() => null); H = inner || h; O = null; pick.clear(); c.put('dir2', H); compare();
};
$('bagain').onclick = () => { if (c.busy()) c.tell('Espere terminar, ou clique em Parar.'); else compare(); };
async function compare() {
  if (!await allow('read')) return; const A = await c.reach('read'); if (!A) return;
  if (await A.isSameEntry(H) || await A.resolve(H) || await H.resolve(A)) { H = null; O = null; c.put('dir2', null); save(); draw(); c.tell('Esse lugar é a própria pasta principal, ou um está dentro do outro. Escolha uma pasta em outro disco.'); return; }
  const done = await c.task(async (say, stop) => {
    const { files, lost } = await listFiles({ handle: H }, n => say(`Lendo o outro disco: ${num(n)} arquivos`), stop); if (stop()) return false;
    const pre = catOf(H.name) ? nfc(H.name) + '/' : '', V = files.filter(f => VIDEO.test(f.p) && !/(^|\/)\._/.test(f.p)), L = [], open = new Map(); let n = 0;
    await pool(V, 16, async f => { const p = nfc(pre + f.p); try { L.push([p, (await f.get()).size]); open.set(p, f.get); } catch { /* não abriu */ } if (++n % 50 === 0) say(`Lendo tamanhos no outro disco: ${num(n)} de ${num(V.length)}`, n / V.length); }, stop); if (stop()) return false;
    const links = O?.root === c.cat().root ? O.links : {}, F = folder(A), M = main();
    await seek(match(M, L, links).miss, L, links, async p => { const f = await F.file(p); if (!f) throw Error('sumiu'); return f.h.getFile(); }, p => open.get(p)(), (k, of) => { if (k % 5 === 0) say(`Procurando cópias com outro nome: ${num(k)} de ${num(of)}`, k / of); }, stop);
    O = { root: c.cat().root, name: H.name, at: Date.now(), files: L, links, part: stop() || lost.length > 0 }; await save(); draw(); return true;
  });
  if (done && R) c.tell(`Comparação pronta. Faltam ${num(R.miss.length)} ${R.miss.length === 1 ? 'vídeo' : 'vídeos'} no outro disco.`);
}
function ask() {
  const L = groups(), P = L.some(g => pick.has(g.k)) ? L.filter(g => pick.has(g.k)) : L, out = view === 'miss', S = P.flatMap(g => g.P), mb = P.reduce((a, g) => a + g.mb, 0), { E, vol } = c;
  const dirs = new Set(S.map(p => p.slice(0, p.lastIndexOf('/') + 1))), stem = new Set(S.map(p => p.replace(VIDEO, '')));
  // legendas da mesma pasta do título, ou com o mesmo nome do vídeo solto
  const subs = out ? (c.cat().extra || []).filter(isSub).filter(p => { const d = p.slice(0, p.lastIndexOf('/') + 1); return dirs.has(d) && [...stem].some(s => p.startsWith(s)); }) : [];
  now = { out, mb: new Map(), all: mb, jobs: [...S, ...subs].map(p => ({ from: p, to: legal(p) })) };
  const M = new Map(out ? main().map(x => [x.p, x.mb]) : O.files.map(f => [f[0], round(f[1])])); for (const j of now.jobs) now.mb.set(j.from, M.get(j.from) || 0);
  $('bkt').textContent = out ? 'Copiar para o outro disco' : 'Trazer para a pasta principal';
  $('bkp').textContent = `${num(S.length)} ${S.length === 1 ? 'vídeo' : 'vídeos'}, ${vol(mb)}${subs.length ? `, mais ${num(subs.length)} ${subs.length === 1 ? 'legenda' : 'legendas'}` : ''}. Vai para "${out ? O.name : c.cat().root}", nas mesmas pastas.`;
  $('bkl').innerHTML = P.slice(0, 200).map(g => `<div>${E(g.n)}, ${vol(g.mb)}</div>`).join(''); $('bkd').showModal(); $('bkn').focus();
}
$('bkn').onclick = () => $('bkd').close();
$('bky').onclick = async () => {
  const w = now; $('bkd').close(); if (!w || !await allow(w.out ? 'readwrite' : 'read')) return;
  const A = await c.reach(w.out ? 'read' : 'readwrite'); if (!A) return;
  let r = null, wake = null; try { wake = await navigator.wakeLock?.request('screen'); } catch { /* o computador pode dormir */ }
  await c.task(async (say, stop) => {
    const t0 = Date.now(); let past = 0, k = -1;
    r = await duplicate(w.out ? A : H, w.out ? H : A, w.jobs, (n, part) => {
      if (n !== k) { if (k >= 0) past += w.mb.get(w.jobs[k].from); k = n; } const done = past + part * w.mb.get(w.jobs[n].from), m = done > 200 ? (Date.now() - t0) / done * (w.all - done) / 60000 : 0;
      say(`Copiando: ${num(n + 1)} de ${num(w.jobs.length)}, ${c.vol(Math.round(done))} de ${c.vol(w.all)}${m > 90 ? `. Faltam umas ${Math.round(m / 60)} h` : m > 1 ? `. Faltam uns ${Math.ceil(m)} min` : ''}. Deixe esta aba aberta.`, done / (w.all || 1));
    }, stop);
    if (w.out) for (const [p, to, size] of r.ok) if (VIDEO.test(p)) { O.files = O.files.filter(f => low(f[0]) !== low(to)); O.files.push([to, size]); O.links[p] = to; }
    if (!w.out) for (const [p, to] of r.ok) O.links[to] = p;
    await save(); draw();
  });
  wake?.release?.(); if (!r) return; const left = w.jobs.length - r.ok.length - r.bad.length, vids = r.ok.filter(x => VIDEO.test(x[0]));
  c.tell(`${vids.length ? `${num(vids.length)} ${vids.length === 1 ? 'vídeo copiado e conferido' : 'vídeos copiados e conferidos'}. ` : 'Nenhum vídeo copiado. '}${r.bad.length ? `${num(r.bad.length)} não ${r.bad.length === 1 ? 'deu' : 'deram'} certo: ${[...new Set(r.bad.map(b => b[1]))].join('; ')}. ` : ''}${left > 0 ? `Faltaram ${num(left)}: clique de novo para continuar de onde parou. ` : ''}${!w.out && vids.length ? 'Clique em "Reler a pasta" para eles aparecerem.' : ''}`);
};
$('bres').onclick = e => {
  const d = e.target.dataset;
  if (d.bv) { view = d.bv; lim = 40; pick.clear(); draw(); } else if ('bmore' in d) { lim += 60; draw(); } else if ('bclr' in d) { pick.clear(); draw(); } else if ('bgo' in d) { if (c.busy()) c.tell('Espere terminar, ou clique em Parar.'); else ask(); }
};
$('bres').onchange = e => { const k = e.target.dataset.bk; if (k === undefined) return; if (e.target.checked) pick.add(k); else pick.delete(k); const y = scrollY; draw(); scrollTo(0, y); };
