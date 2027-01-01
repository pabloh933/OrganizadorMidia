// Discos: a lista da lateral. Compara cada disco com a pasta principal e copia o que falta, nos dois sentidos. Nunca apaga nem grava por cima de um arquivo que já existe.
import { VIDEO, catOf, legal } from './names.js';
import { folder, oops, why } from './disk.js';
import { listFiles, pool } from './scan.js';
import { sample } from './media.js';
import { from } from './tree.js';
import { isSub } from './clean.js';
import { lamp } from './mend.js';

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
// D.L: os outros discos, { id, h: acesso, name, cap: tamanho informado em MB, o: última comparação }. sel: o disco aberto, ou '' para a pasta principal.
let c = null, D = { L: [], cap: 0 }, sel = '', R = null, view = 'miss', lim = 40, now = null; const pick = new Set(), memo = new Map();
const disk = () => D.L.find(d => d.id === sel);
const total = (L, f) => L.reduce((a, x) => a + f(x), 0), bytes = o => total(o.files, f => round(f[1]));
// "4 TB", "500 GB", "1,5" (sem unidade, até 64 é TB)
export const size = t => { const m = /^\s*(\d+(?:[.,]\d+)?)\s*(tb|gb)?\s*$/i.exec(t); if (!m) return 0; const n = +m[1].replace(',', '.'); return Math.round(n * ((m[2] || (n <= 64 ? 'tb' : 'gb')).toLowerCase() === 'tb' ? 1e6 : 1e3)); };
const typed = mb => !mb ? '' : mb >= 1e6 ? `${num(mb / 1e6)} TB` : `${num(mb / 1e3)} GB`;
export async function setup(x) { c = x; const o = await c.take('discos'); if (o?.L) D = o; else { const h = await c.take('dir2'), old = await c.take('other'); if (h && old?.files) D.L.push({ id: '1', h, name: old.name, cap: 0, o: old }); } draw(); }
const save = () => c.put('discos', D);
const same = d => d.o && d.o.root === c.cat().root;
// a comparação de cada disco só é refeita quando um dos lados muda
function versus(d, M, sig) {
  const m = memo.get(d.id); if (m?.sig === sig && m.o === d.o) return m; const r = match(M, d.o.files, d.o.links), mb = x => x.mb;
  const S = { miss: total(r.miss, mb), both: total(r.both, x => x[0].mb), more: total(r.more, f => round(f[1])), diff: total(r.diff, x => x[0].mb) }, v = { sig, o: d.o, r, S, all: S.miss + S.both + S.diff || 1 };
  memo.set(d.id, v); return v;
}
const main = () => c.cat().items.flatMap(i => i.files.map(e => ({ p: from(i, e), mb: e[1], i })));
// os arquivos da pasta principal mudaram de lugar pelo site: a ligação vai junto
export function moved(ok) { for (const { o: O } of [...D.L, ...(D.old || [])]) if (O) for (const [a, b] of ok) if (O.links[a]) { O.links[b] = O.links[a]; delete O.links[a]; } else { const f = O.files.find(y => low(y[0]) === low(a)); if (f) O.links[b] = f[0]; } memo.clear(); if (D.L.length || D.old?.length) save(); }
const groups = () => {
  const G = new Map(), add = (k, n, p, mb) => { const g = G.get(k) || G.set(k, { k, n, P: [], mb: 0 }).get(k); g.P.push(p); g.mb += mb; };
  if (view === 'miss') for (const x of R.miss) add(x.i.id, c.cur(x.i).n, x.p, x.mb);
  else if (view === 'diff') for (const [x] of R.diff) add(x.i.id, c.cur(x.i).n, x.p, x.mb);
  else for (const f of R.more) { const a = f[0].split('/'), k = a.slice(0, catOf(a[0]) && a.length > 1 ? 2 : 1).join('/'); add(k, k, f[0], round(f[1])); }
  return [...G.values()].sort((a, b) => b.mb - a.mb);
};
const free = d => d.cap ? d.cap - bytes(d.o) : null;
function side(M, sig) {
  const { E, vol, cat } = c, on = !$('bak').hidden, mb = total(M, x => x.mb);
  const row = (id, name, big, small, bar) => { const d = id && D.L.find(x => x.id === id), b = `<button class="dk${(d ? d.off : c.base.off()) ? ' off' : ''}" data-dk="${id}" aria-pressed="${on && sel === id}"><b>${E(name)}</b><em>${big}</em>${small}${bar === null ? '' : `<i><u style="width:${bar}%"></u></i>`}</button>`; const t = (d ? d.off : c.base.off()) ? 'Conectar ou tirar da lista' : d ? 'Remover disco' : 'Remover pasta principal'; return `<div class="dr">${b}<button class="ej" data-dj="${id}" title="${t}" aria-label="${t}: ${E(name)}"><svg viewBox="0 0 24 24"><path d="M12 5l7 9H5zM5 19h14"/></svg></button></div>`; };
  $('discs').hidden = false;
  $('discs').innerHTML = row('', cat().root, vol(mb), c.base.off() ? '<span>Principal, desconectada</span>' : `<span>Principal</span><span>${D.cap ? `de ${typed(D.cap)}` : `${num(M.length)} ${M.length === 1 ? 'vídeo' : 'vídeos'}`}</span>`, D.cap && !c.base.off() ? Math.min(100, mb / D.cap * 100) : null)
    + D.L.map(d => {
      if (!same(d)) return row(d.id, d.name, '', `<span>${d.off ? 'Desconectado' : 'Compare para ver os tamanhos'}</span>`, null);
      if (d.off) return row(d.id, d.name, vol(bytes(d.o)), '<span>Desconectado</span>', null);
      const v = versus(d, M, sig); return row(d.id, d.name, vol(bytes(d.o)), v.r.miss.length ? `<span>Faltam ${vol(v.S.miss)}</span><span>${d.cap ? `de ${typed(d.cap)}` : `${Math.floor(v.S.both / v.all * 100)}%`}</span>` : '<span class="okt">Tudo copiado</span>', v.S.both / v.all * 100);
    }).join('') + `<p><button class="lk" data-dre>Reler a pasta</button>${window.showDirectoryPicker ? '<button class="lk" data-dadd>Adicionar disco</button>' : ''}</p>${c.syn()}`;
}
const field = (id, label, v, hint) => `<label>${label}<input id="${id}" value="${c.E(v)}" placeholder="${hint}" autocomplete="off"></label>`;
export function draw() {
  const cat = c?.cat(); if (!cat) return; const M = main(), sig = M.reduce((a, x) => (a * 31 + x.p.length * 7 + x.mb) % 1e12, M.length), { E, vol } = c;
  if (sel && !disk()) sel = ''; side(M, sig); if ($('bak').hidden) return;
  const d = disk(); $('bmain').hidden = !!d; $('bcon').hidden = !c.base.off(); $('bout').textContent = c.base.off() ? 'Tirar da lista' : 'Remover pasta'; $('bact').hidden = !d; $('bagain').textContent = d?.off ? 'Conectar' : 'Comparar de novo'; $('boff').textContent = d?.off ? 'Tirar da lista' : 'Remover disco'; $('bh').textContent = d ? d.name : cat.root;
  $('bsub').textContent = d?.off ? 'Desconectado. Os números abaixo são da última comparação. Ligue o disco e clique em Conectar para copiar ou comparar.' : d ? 'Comparação com a pasta principal. Copie para cá o que ainda não tem cópia. Nada é apagado nem trocado em nenhum dos dois lados.' : c.base.off() ? 'A pasta principal está desconectada. A lista é da última leitura, e as suas escolhas continuam valendo. Conecte para assistir, reler ou organizar.' : 'Esta é a pasta principal, a que o site organiza. Os outros discos são comparados com ela.';
  if (!$('bset').contains(document.activeElement)) $('bset').innerHTML = (d ? field('bname', 'Nome na lista', d.name, 'Backup') : '') + field('bcap', 'Tamanho total do disco', typed(d ? d.cap : D.cap), 'Exemplo: 4 TB');
  if (!d) {
    const mb = total(M, x => x.mb); R = null;
    $('bres').innerHTML = `<div class="dn"><div><b>${vol(mb)}</b>em ${num(M.length)} vídeos</div>${D.cap ? `<div><b>${typed(D.cap)}</b>tamanho do disco</div>` : ''}<div><b>${D.L.length}</b>${D.L.length === 1 ? 'outro disco na lista' : 'outros discos na lista'}</div></div>`; return;
  }
  if (!same(d)) { R = null; $('bres').innerHTML = `<p class="sub">${d.o ? 'A última comparação foi feita com outra pasta principal. ' : ''}Clique em "Comparar de novo".</p>`; return; }
  const O = d.o, v = versus(d, M, sig), { S, all } = v, left = free(d); R = v.r;
  const L = groups(), keys = new Set(L.map(g => g.k)); for (const k of pick) if (!keys.has(k)) pick.delete(k);
  const P = L.filter(g => pick.has(g.k)), use = P.length ? P : L, mb = use.reduce((a, g) => a + g.mb, 0), n = use.reduce((a, g) => a + g.P.length, 0);
  $('bres').innerHTML = `<p class="sub">Comparado em ${new Date(O.at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.${O.part ? ' A comparação foi interrompida, então pode haver arquivo com outro nome contado como faltando.' : ''}</p>
<div class="dn"><div class="eco"><b>${vol(S.both)}</b>já têm cópia (${num(R.both.length)})</div><div><b>${vol(S.miss)}</b>faltam neste disco (${num(R.miss.length)})</div><div><b>${vol(S.more)}</b>só neste disco (${num(R.more.length)})</div>${left === null ? '' : `<div><b>${left > 0 ? vol(left) : '0 GB'}</b>livres, no máximo</div>`}</div>${left !== null && left < S.miss ? `<p class="mis">Pelo tamanho informado, o que falta não cabe inteiro neste disco. Marque só alguns títulos.</p>` : ''}
<i class="br2 bk"><u style="width:${S.both / all * 100}%"></u></i>
<div class="seg" role="group" aria-label="O que mostrar">${[['miss', 'Falta neste disco'], ['more', 'Só neste disco'], ['diff', 'Tamanho diferente']].map(([k, t]) => `<button data-bv="${k}" aria-pressed="${view === k}">${t}</button>`).join('')}</div>
<p class="sub">${{ miss: 'Sem cópia neste disco. Marque alguns títulos, ou copie todos. As legendas vão junto.', more: 'Existem neste disco e não na pasta principal. Podem ser o que você apagou ou perdeu. Dá para trazer de volta.', diff: 'O caminho é o mesmo, mas o tamanho não. O site não troca nenhum dos dois: veja qual quer manter.' }[view]}</p>
${L.length && view !== 'diff' ? `<p class="act"><button class="pri" data-bgo>${view === 'miss' ? 'Copiar para este disco' : 'Trazer para a pasta principal'}: ${num(n)} ${n === 1 ? 'vídeo' : 'vídeos'}, ${vol(mb)}</button>${P.length ? '<button data-bclr>Limpar seleção</button>' : ''}</p>` : ''}
${L.slice(0, lim).map(g => `<details class="wt"><summary>${view === 'diff' ? '' : `<input type="checkbox" data-bk="${E(g.k)}" ${pick.has(g.k) ? 'checked' : ''} aria-label="Selecionar ${E(g.n)}">`}<b>${E(g.n)}</b><span>${num(g.P.length)} ${g.P.length === 1 ? 'vídeo' : 'vídeos'}, ${vol(g.mb)}</span></summary><div class="wl">${g.P.slice(0, 200).map(p => `<div>${E(p)}</div>`).join('')}${g.P.length > 200 ? `<div>e mais ${g.P.length - 200}</div>` : ''}</div></details>`).join('') || '<p>Nada aqui.</p>'}${L.length > lim ? `<button class="more" data-bmore>Mostrar mais ${Math.min(60, L.length - lim)}</button>` : ''}`;
}
// o disco está mesmo ligado?
const alive = async h => { try { for await (const _ of h.keys()) break; return true; } catch { return false; } };
// Volta a usar um disco. Se ele não responder, por exemplo porque mudou de letra no Windows, pede a pasta de novo e mantém o que já se sabia.
async function link(d) {
  if (!idle()) return false; let ok = false; try { ok = await d.h.requestPermission({ mode: 'read' }) === 'granted'; } catch { /* o disco saiu */ }
  if (!ok || !await alive(d.h)) {
    c.tell(`Não achei "${d.name}" no lugar de antes. Se ele já está ligado, escolha a pasta dele de novo.`);
    let h; try { h = await showDirectoryPicker({ id: 'outro', mode: 'read' }); } catch { return false; }
    h = await home(h); for (const x of D.L) if (x !== d && await x.h.isSameEntry(h).catch(() => false)) { c.tell(`Essa pasta já é o disco "${x.name}".`); return false; } d.h = h;
  }
  delete d.off; memo.delete(d.id); await save(); draw(); c.tell(`"${d.name}" conectado.${same(d) ? ' Se algo mudou nele, clique em "Comparar de novo".' : ''}`); return true;
}
async function allow(d, mode) { if (d.off) return link(d).then(ok => ok && mode === 'readwrite' ? allow(d, mode) : ok); try { if (await d.h.requestPermission({ mode }) === 'granted') { if (await alive(d.h)) return true; d.off = true; await save(); draw(); c.tell(`"${d.name}" não respondeu, então ficou como desconectado. Ligue o disco e clique em Conectar.`); return false; } } catch { /* sem clique recente */ } c.tell('Falta a permissão do navegador para esse disco. Clique de novo e escolha Permitir.'); return false; }
const idle = () => { if (c.busy()) { c.tell('Espere terminar, ou clique em Parar.'); return false; } return true; };
const show = id => { if (id !== sel) { sel = id; view = 'miss'; lim = 40; pick.clear(); document.activeElement?.blur?.(); } c.open('bak'); };
// escolheu o disco inteiro e ele já tem uma pasta com o nome da principal: vale ela
const home = async h => await h.getDirectoryHandle(c.cat().root).catch(() => null) || h;
async function add() {
  if (!idle()) return;
  let h; try { h = await showDirectoryPicker({ id: 'outro', mode: 'read' }); } catch (e) { if (e.name !== 'AbortError') c.tell('O navegador não liberou esse lugar. Se for o disco inteiro, crie uma pasta nele e escolha a pasta.'); return; }
  const root = c.cat().root, x = await home(h);
  for (const d of D.L) if (await d.h.isSameEntry(x).catch(() => false)) { show(d.id); c.tell(`"${d.name}" já está na lista.`); compare(d); return; }
  for (const d of D.old || []) if (await d.h.isSameEntry(x).catch(() => false)) { back(d); D.L.push(d); await save(); show(d.id); compare(d, true); return; }
  let name = h.name.replace(/[\\/:]/g, '').trim(); if (!name || name === root) name = `Disco ${D.L.length + 2}`;
  compare({ id: String(Date.now()), h: x, name, cap: 0, o: null });
}
$('discs').onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('dadd' in b.dataset) add(); else if ('dj' in b.dataset) out(b.dataset.dj); else if ('dre' in b.dataset) $('again').click(); else if ('syn' in b.dataset) c.sync(); else show(b.dataset.dk); };
$('bagain').onclick = () => { if (idle()) { if (disk().off) link(disk()); else compare(disk()); } };
// Discos tirados da lista ficam guardados, para voltarem com nome, tamanho e comparação.
const back = d => { D.old = (D.old || []).filter(x => x !== d); delete d.off; };
// O mesmo disco com outra letra ou em outro lugar: a maioria dos vídeos está no mesmo caminho, com o mesmo tamanho.
const known = L => { const S = new Set(L.map(f => low(f[0]) + '|' + f[1])); return (D.old || []).find(d => d.o?.files.length && d.o.files.filter(f => S.has(low(f[0]) + '|' + f[1])).length >= Math.max(1, Math.max(d.o.files.length, L.length) * .6)); };
// remover: só desconectar, e o disco continua na lateral, ou tirar da lista de vez
let leaving = null;
function out(id) {
  if (!idle()) return; const d = leaving = id ? D.L.find(x => x.id === id) : { main: true, name: c.cat().root, off: c.base.off() }; if (!d) return;
  $('djm').textContent = d.main ? 'Tirar da lista: some da lateral e o site volta para a tela inicial. A leitura e as suas escolhas ficam guardadas, e a pasta aparece lá para abrir de novo com um clique.' : 'Tirar da lista: some da lateral, mas o site lembra do nome, do tamanho e do que já foi copiado. Para voltar, use "Adicionar disco".';
  $('djt').textContent = d.off ? `"${d.name}" está desconectado` : `Remover "${d.name}"`; $('djo').textContent = d.off ? 'Conectar' : 'Desconectar'; $('djk').textContent = d.off ? (d.main ? 'Confira se o servidor ou o disco está ligado antes de clicar em Conectar.' : 'Ligue o disco antes de clicar em Conectar.') : d.main ? 'Desconectar: a pasta continua na lateral e dá para ver a lista e planejar, mas o site para de usar os arquivos.' : 'Desconectar: o disco continua na lateral, com os números da última comparação, e o site para de usar ele.';
  $('djs').hidden = !!d.off || !!d.main; $('djd').showModal(); $('djo').focus();
}
$('djn').onclick = () => $('djd').close();
$('djo').onclick = async () => { const d = leaving; $('djd').close(); if (d.main) { if (d.off) c.base.plugIn(); else c.base.plugOut(); return; } if (d.off) { link(d); return; } d.off = true; memo.delete(d.id); await save(); draw(); c.tell(`"${d.name}" desconectado. O site não usa mais o disco. Antes de puxar o cabo, ejete também pelo computador.`); };
$('boff').onclick = $('bout').onclick = () => out(sel); $('bcon').onclick = () => c.base.plugIn();
$('djl').onclick = async () => { $('djd').close(); if (!idle()) return; const d = leaving; if (d.main) { c.base.putAway(); return; } D.L = D.L.filter(x => x !== d); if (d.o) D.old = [d, ...(D.old || [])].slice(0, 12); memo.delete(d.id); if (sel === d.id) sel = ''; await save(); draw(); c.tell(`"${d.name}" saiu da lista. Nada foi apagado no disco, e o site lembra dele se você adicionar de novo.`); };
$('bset').onchange = async e => {
  const d = disk(), v = e.target.value.trim();
  if (e.target.id === 'bname') { if (v) d.name = v.slice(0, 40); } else { const n = size(v); if (v && !n) { c.tell('Escreva o tamanho assim: 4 TB ou 500 GB.'); return; } if (d) d.cap = n; else D.cap = n; }
  e.target.blur(); await save(); draw();
};
async function compare(d, again) {
  if (!await allow(d, 'read')) return; const A = await c.reach('read'), H = d.h; if (!A) return;
  if (await A.isSameEntry(H) || await A.resolve(H) || await H.resolve(A)) { c.tell('Esse lugar é a própria pasta principal, ou um está dentro do outro. Escolha uma pasta em outro disco.'); return; }
  let gone = false; const done = await c.task(async (say, stop) => {
    const r = await listFiles({ handle: H }, n => say(`Lendo "${d.name}": ${num(n)} arquivos`), stop).catch(() => null); if (stop()) return false;
    if (!r || r.lost.length && !await alive(H)) { gone = true; return false; } // o disco saiu no meio: não é o mesmo que estar vazio
    const { files, lost } = r, pre = catOf(H.name) ? nfc(H.name) + '/' : '', V = files.filter(f => VIDEO.test(f.p) && !/(^|\/)\._/.test(f.p)), L = [], open = new Map(); let n = 0;
    await pool(V, 16, async f => { const p = nfc(pre + f.p); try { L.push([p, (await f.get()).size]); open.set(p, f.get); } catch { /* não abriu */ } if (++n % 50 === 0) say(`Lendo tamanhos em "${d.name}": ${num(n)} de ${num(V.length)}`, n / V.length); }, stop); if (stop()) return false;
    if (!await alive(H)) { gone = true; return false; }
    const old = !D.L.includes(d) && known(L); if (old) { back(old); old.h = H; d = old; again = true; }
    const links = same(d) ? d.o.links : {}, F = folder(A), M = main();
    await seek(match(M, L, links).miss, L, links, async p => { const f = await F.file(p); if (!f) throw Error('sumiu'); return f.h.getFile(); }, p => open.get(p)(), (k, of) => { if (k % 5 === 0) say(`Procurando cópias com outro nome: ${num(k)} de ${num(of)}`, k / of); }, stop);
    d.o = { root: c.cat().root, at: Date.now(), files: L, links, part: stop() || lost.length > 0 }; if (!D.L.includes(d)) D.L.push(d); await save(); show(d.id); return true;
  });
  if (gone) { if (D.L.includes(d)) { d.off = true; await save(); draw(); } c.tell(`"${d.name}" parou de responder. A última comparação continua valendo.`); }
  if (done && R) c.tell(`${again ? `Lembrei do disco "${d.name}": o nome, o tamanho e o que já estava copiado continuam. ` : ''}Comparação pronta. Faltam ${num(R.miss.length)} ${R.miss.length === 1 ? 'vídeo' : 'vídeos'} em "${d.name}".`);
}
function ask() {
  const d = disk(), O = d.o, left = free(d);
  const L = groups(), P = L.some(g => pick.has(g.k)) ? L.filter(g => pick.has(g.k)) : L, out = view === 'miss', S = P.flatMap(g => g.P), mb = P.reduce((a, g) => a + g.mb, 0), { E, vol } = c;
  const dirs = new Set(S.map(p => p.slice(0, p.lastIndexOf('/') + 1))), stem = new Set(S.map(p => p.replace(VIDEO, '')));
  // legendas da mesma pasta do título, ou com o mesmo nome do vídeo solto
  const subs = out ? (c.cat().extra || []).filter(isSub).filter(p => { const d = p.slice(0, p.lastIndexOf('/') + 1); return dirs.has(d) && [...stem].some(s => p.startsWith(s)); }) : [];
  now = { d, out, mb: new Map(), all: mb, jobs: [...S, ...subs].map(p => ({ from: p, to: legal(p) })) };
  const M = new Map(out ? main().map(x => [x.p, x.mb]) : O.files.map(f => [f[0], round(f[1])])); for (const j of now.jobs) now.mb.set(j.from, M.get(j.from) || 0);
  $('bkt').textContent = out ? `Copiar para "${d.name}"` : 'Trazer para a pasta principal';
  $('bkp').textContent = `${num(S.length)} ${S.length === 1 ? 'vídeo' : 'vídeos'}, ${vol(mb)}${subs.length ? `, mais ${num(subs.length)} ${subs.length === 1 ? 'legenda' : 'legendas'}` : ''}. Vai para "${out ? d.name : c.cat().root}", nas mesmas pastas.${out && left !== null && left < mb ? ' Pelo tamanho informado, pode não caber.' : ''}`;
  $('bkl').innerHTML = P.slice(0, 200).map(g => `<div>${E(g.n)}, ${vol(g.mb)}</div>`).join(''); $('bkd').showModal(); $('bkn').focus();
}
$('bkn').onclick = () => $('bkd').close();
$('bky').onclick = async () => {
  const w = now; $('bkd').close(); if (!w || !await allow(w.d, w.out ? 'readwrite' : 'read')) return;
  const A = await c.reach(w.out ? 'read' : 'readwrite'), H = w.d.h, O = w.d.o; if (!A) return;
  let r = null; const dark = lamp();
  await c.task(async (say, stop) => {
    const t0 = Date.now(); let past = 0, k = -1;
    r = await duplicate(w.out ? A : H, w.out ? H : A, w.jobs, (n, part) => {
      if (n !== k) { if (k >= 0) past += w.mb.get(w.jobs[k].from); k = n; } const done = past + part * w.mb.get(w.jobs[n].from), m = done > 200 ? (Date.now() - t0) / done * (w.all - done) / 60000 : 0;
      say(`Copiando: ${num(n + 1)} de ${num(w.jobs.length)}, ${c.vol(Math.round(done))} de ${c.vol(w.all)}${m > 90 ? `. Faltam umas ${Math.round(m / 60)} h` : m > 1 ? `. Faltam uns ${Math.ceil(m)} min` : ''}. Deixe esta aba aberta.`, done / (w.all || 1));
    }, stop);
    if (w.out) for (const [p, to, size] of r.ok) if (VIDEO.test(p)) { O.files = O.files.filter(f => low(f[0]) !== low(to)); O.files.push([to, size]); O.links[p] = to; }
    if (!w.out) for (const [p, to] of r.ok) O.links[to] = p;
    memo.delete(w.d.id); await save(); draw();
  });
  dark(); if (!r) return; const left = w.jobs.length - r.ok.length - r.bad.length, vids = r.ok.filter(x => VIDEO.test(x[0]));
  c.tell(`${vids.length ? `${num(vids.length)} ${vids.length === 1 ? 'vídeo copiado e conferido' : 'vídeos copiados e conferidos'}. ` : 'Nenhum vídeo copiado. '}${r.bad.length ? `${num(r.bad.length)} não ${r.bad.length === 1 ? 'deu' : 'deram'} certo: ${[...new Set(r.bad.map(b => b[1]))].join('; ')}. ` : ''}${left > 0 ? `Faltaram ${num(left)}: clique de novo para continuar de onde parou. ` : ''}${!w.out && vids.length ? 'Clique em "Reler a pasta" para eles aparecerem.' : ''}`);
};
$('bres').onclick = e => {
  const d = e.target.dataset;
  if (d.bv) { view = d.bv; lim = 40; pick.clear(); draw(); } else if ('bmore' in d) { lim += 60; draw(); } else if ('bclr' in d) { pick.clear(); draw(); } else if ('bgo' in d) { if (idle()) ask(); }
};
$('bres').onchange = e => { const k = e.target.dataset.bk; if (k === undefined) return; if (e.target.checked) pick.add(k); else pick.delete(k); const y = scrollY; draw(); scrollTo(0, y); };
