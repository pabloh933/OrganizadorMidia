// O que mexe na pasta escolhida: excluir, mover e criar pasta. Só roda depois da confirmação na tela.
import { barred, catOf } from './names.js';
import { SKIP } from './scan.js';
import { sample } from './media.js';

const key = n => n.normalize('NFC').replace(/[\uE000-\uF8FF?]/g, '?'), low = s => s.normalize('NFC').toLowerCase();
// arquivos e miniaturas que o sistema cria sozinho e que podem sair junto com a pasta
const TRASH = /^(\.ds_store|thumbs\.db|desktop\.ini|\._.*)$/i, THUMB = /^(\.@__thumb|@eadir)$/i;
const ASIDE = 'para revisar';
export const HIDE = 'o nome tem ? : " * | ou espaço no fim, e o Chrome não mexe em nomes assim';
export const stopped = e => ['NotAllowedError', 'NoModificationAllowedError', 'SecurityError'].includes(e?.name);
// erro que já traz a explicação para a tela
export const oops = t => Object.assign(Error(t), { said: true });
export const why = e => e?.said ? e.message : stopped(e) ? 'o computador ou o servidor não permitiu' : e?.name === 'QuotaExceededError' ? 'faltou espaço no servidor' : 'o servidor devolveu um erro';

// Conferir de novo depois de um soluço da rede.
const calm = async (f, any) => { for (let k = 0; ; k++) try { return await f(); } catch (e) { if (k > 1 || stopped(e) && !any) throw e; await new Promise(r => setTimeout(r, 250 * (k + 1))); } };

// Acha a entrada pelo nome. Nomes com acento ou sinais podem estar gravados de outra forma no servidor.
// Só diz que não existe quando o servidor respondeu isso: qualquer outro erro sobe, porque mover por cima apaga o que estava lá.
async function child(dir, name, kind, sure) {
  try { return [name, kind === 'directory' ? await dir.getDirectoryHandle(name) : await dir.getFileHandle(name)]; }
  catch (e) { if (e.name === 'TypeMismatchError') return null; if (!['NotFoundError', 'TypeError'].includes(e.name)) throw e; }
  if (sure || /^[\x20-\x3e\x40-\x7e]*$/.test(name)) return null;
  const hits = [];
  for await (const [n, h] of dir.entries()) if (h.kind === kind && key(n) === key(name)) hits.push([n, h]);
  return hits.length === 1 ? hits[0] : null;
}
async function small(h) { for await (const x of h.values?.() ?? all(h)) if (x.kind === 'file' ? (await x.getFile()).size > 2e6 : !await small(x)) return false; return true; }
async function* all(h) { for await (const [, x] of h.entries()) yield x; }
async function clear(h) { const L = []; for await (const e of h.entries()) L.push(e); for (const [n, x] of L) { if (x.kind !== 'file') await clear(x); await h.removeEntry(n); } }

export function folder(root) {
  const cut = catOf(root.name) ? root.name.normalize('NFC') + '/' : '', memo = new Map([['', root]]), real = new Map(), hidden = new Set(), born = new Set(); // born: pastas criadas agora, em que todo nome é nosso
  const rel = p => cut && p.startsWith(cut) ? p.slice(cut.length) : p;
  async function dir(path) {
    if (memo.has(path)) return memo.get(path);
    const k = path.lastIndexOf('/'), up = await dir(path.slice(0, Math.max(0, k))), c = up && await child(up, path.slice(k + 1), 'directory');
    memo.set(path, c ? c[1] : null); return memo.get(path);
  }
  const split = p => { const r = rel(p), k = r.lastIndexOf('/'); return [r.slice(0, Math.max(0, k)), r.slice(k + 1)]; };
  async function file(p) { const [d, n] = split(p), up = await dir(d), c = up && await child(up, n, 'file', born.has(d)); return c ? { up, name: c[0], h: c[1] } : null; }
  // Abre a pasta pelo caminho e cria o que faltar. at é o caminho que ficou de verdade: o servidor pode não diferenciar maiúsculas,
  // e aí a pasta que já existe continua com o nome dela.
  async function make(path) {
    let up = root, at = '', now = ''; const made = [], pre = cut && (path + '/').startsWith(cut) ? cut : '';
    for (const n of rel(path + '/').split('/').filter(Boolean)) {
      at += (at ? '/' : '') + n; let name = real.get(at);
      if (!name || !memo.get(at)) {
        const c = await child(up, n, 'directory', born.has(at.slice(0, Math.max(0, at.length - n.length - 1)))); name = n;
        if (c) { memo.set(at, c[1]); for await (const [x, h] of up.entries()) if (h.kind === 'directory' && low(x) === low(n)) { name = x.normalize('NFC'); if (x === n) break; } }
        // uma pasta que acabou de sair com o mesmo nome pode demorar um instante para liberar o lugar
        else { memo.set(at, await calm(() => up.getDirectoryHandle(n, { create: true }), true)); made.unshift(pre + at); born.add(at); }
        real.set(at, name);
        // avisa o Jellyfin para não mostrar o que está separado como outra versão do episódio
        if (low(n) === ASIDE && made[0] === pre + at) try { await (await memo.get(at).getFileHandle('.ignore', { create: true })).createWritable().then(w => w.close()); } catch { /* sem o aviso, a pasta funciona igual */ }
      }
      up = memo.get(at); now += (now ? '/' : '') + name;
    }
    return { dir: up, at: pre + now, made };
  }
  const same = async (p, mb) => { const f = await file(p); return !!f && Math.round((await f.h.getFile()).size / 1e6) === mb; };

  // Remove a pasta só se ela estiver vazia de verdade. O Chrome esconde do site arquivos com certos nomes (com ? ou espaço no fim),
  // então nunca se apaga uma pasta com o que houver dentro: sem recursive, o sistema recusa se restar qualquer arquivo.
  async function prune(p) {
    const r = rel(p); if (!r) return false;
    const [d, n] = split(p), up = await dir(d), c = up && await child(up, n, 'directory');
    if (!c) return false;
    // duas voltas: com a pasta aberta, o Finder recria o .DS_Store no meio do caminho
    for (let k = 0; ; k++) {
      const L = [], trash = [], thumbs = [];
      for await (const e of c[1].entries()) L.push(e);
      for (const [x, h] of L) {
        if (h.kind === 'file') { if (!TRASH.test(x) && !(x === '.ignore' && low(n) === ASIDE)) return false; trash.push(x); }
        else if (THUMB.test(x)) { if (!await small(h)) return false; thumbs.push([x, h]); }
        else if (SKIP.test(x) || !await prune(p + '/' + x)) return false;
      }
      for (const [x, h] of thumbs) { await clear(h); await c[1].removeEntry(x); }
      for (const x of trash) await c[1].removeEntry(x);
      try { await up.removeEntry(c[0]); break; } catch (e) { if (stopped(e)) throw e; if (e.name === 'NotFoundError') break; if (k) { hidden.add(p); return false; } }
    }
    for (const m of [memo, real, born]) for (const k of [...m.keys()]) if (low(k) === low(r) || low(k).startsWith(low(r) + '/')) m.delete(k);
    return true;
  }
  // da mais funda para a mais rasa
  const tidy = async dirs => { const out = []; for (const d of [...dirs].sort((a, b) => b.length - a.length)) try { if (await prune(d)) out.push(d); } catch { /* a pasta fica */ } return out; };
  return { file, same, prune, make, tidy, hidden, rel, dir: p => dir(rel(p.replace(/\/?$/, '/')).slice(0, -1)) };
}
// pastas de onde o arquivo saiu, menos a da categoria
const homes = p => { const a = p.split('/'), L = []; for (let k = a.length - 1; k > (catOf(a[0]) ? 1 : 0); k--) L.push(a.slice(0, k).join('/')); return L; };

// jobs: {p, mb, keep}. mb < 0 dispensa a conferência de tamanho. keep são as cópias que devem continuar existindo.
export async function erase(root, jobs, on, stop) {
  const F = folder(root), out = { ok: [], bad: [], dirs: [], hidden: [] }, left = new Set(); let row = 0;
  for (let n = 0; n < jobs.length; n++) {
    if (stop?.()) break;
    const { p, mb, keep } = jobs[n]; on?.(n, jobs.length);
    try {
      const f = await F.file(p);
      if (!f) throw oops(barred(p) ? HIDE : 'não foi encontrado na pasta');
      if (mb >= 0 && Math.round((await f.h.getFile()).size / 1e6) !== mb) throw oops('mudou desde a última leitura');
      if (keep?.length) { let any = false; for (const [k, m] of keep) if (await F.same(k, m)) { any = true; break; } if (!any) throw oops('a cópia que ficaria não foi encontrada'); }
      try { await f.up.removeEntry(f.name); } catch (e) { if (stopped(e) || await calm(() => F.file(p))) throw e; }
      out.ok.push(p); homes(p).forEach(d => left.add(d)); row = 0;
    } catch (e) {
      out.bad.push([p, why(e)]); out.denied ||= stopped(e);
      if (++row >= (stopped(e) ? 3 : 8)) { out.cut = n + 1 < jobs.length; break; }
    }
  }
  out.dirs = await F.tidy(left); out.hidden = [...F.hidden]; return out;
}

const TMP = ' (organizando)';
// Põe as mudanças em uma ordem em que nenhum destino esteja ocupado por outro arquivo que ainda vai sair.
// Trocas em círculo e mudanças só de maiúsculas passam por um nome provisório. Quando a pasta inteira só muda maiúsculas,
// os arquivos passam por uma pasta provisória, porque a antiga precisa sair antes de a nova existir.
export function inOrder(jobs, copy) {
  const have = new Map(); for (const j of jobs) for (let k = j.from.lastIndexOf('/'); k > 0; k = j.from.lastIndexOf('/', k - 1)) have.set(low(j.from.slice(0, k)), j.from.slice(0, k));
  const twist = to => { for (let k = to.indexOf('/'); k > 0; k = to.indexOf('/', k + 1)) { const d = to.slice(0, k), h = have.get(low(d)); if (h && h !== d) return [d, h, to.slice(k)]; } return null; };
  const first = [], mid = [], sweeps = new Set(), late = [];
  for (const j of jobs) {
    let t = twist(j.to), to = j.to; const own = j.from;
    if (copy) { for (let z = 0; t && z < 20; z++) { to = t[1] + t[2]; t = twist(to); } if (low(to) !== low(j.from)) first.push({ ...j, to, own }); continue; }
    if (t) { const m = t[0] + TMP + t[2]; first.push({ ...j, to: m, own }); late.push({ ...j, from: m, own }); sweeps.add(t[1]); } else first.push({ ...j, own });
  }
  // conta por nome sem maiúsculas: um servidor pode ter "a.mkv" e "A.mkv" na mesma pasta
  const left = new Set(first), held = new Map(), out = [], add = (j, n) => held.set(low(j.from), (held.get(low(j.from)) || 0) + n), leave = (j, step) => { out.push(step); left.delete(j); add(j, -1); };
  for (const j of first) add(j, 1);
  while (left.size) {
    let go = false; for (const j of left) if (!held.get(low(j.to))) { leave(j, j); go = true; }
    if (!go) { const [j] = left, m = j.to.replace(/(\.\w+)?$/, TMP + '$1'); leave(j, { ...j, to: m }); mid.push({ ...j, from: m }); }
  }
  return [...out, ...mid.map(j => ({ ...j, back: true })), ...[...sweeps].map(d => ({ sweep: d })), ...late.map(j => ({ ...j, back: true }))];
}

// Leva arquivos para outra pasta. jobs: {from, to, mb}. Tenta mover; sem suporte, só copia se copy for true,
// e apaga o original depois de conferir a cópia. Devolve ok: [de, onde ficou], left: o que ainda falta,
// e doubt quando a rede caiu de um jeito que não deixou saber onde um arquivo ficou.
export async function relocate(root, jobs, on, stop, copy) {
  const F = folder(root), out = { ok: [], bad: [], left: [], hidden: [], stuck: false, doubt: false }, from_ = new Set(), at = new Map(jobs.map(j => [j.from, j.from])), done = new Set(), steps = inOrder(jobs, copy);
  let halt = false, row = 0, moved = 0;
  async function one({ from, to, mb }, tell) {
    const k = to.lastIndexOf('/'), name = to.slice(k + 1); let made = [];
    try {
      const f = await F.file(from); if (!f) throw oops(barred(from) ? HIDE : 'não foi encontrado na pasta');
      const file = await f.h.getFile(), size = file.size;
      if (mb >= 0 && Math.round(size / 1e6) !== mb) throw oops('mudou desde a última leitura');
      if (barred(to)) throw oops('o nome novo tem um sinal que o Chrome não aceita');
      // um arquivo vazio com o nome do destino é sobra de uma cópia que parou no meio
      const t = await F.file(to); if (t) { if (!size || (await t.h.getFile()).size) throw oops('já existe um arquivo com esse nome no destino'); await t.up.removeEntry(t.name); }
      const g0 = await F.make(to.slice(0, Math.max(0, k))), d = g0.dir, end = (g0.at ? g0.at + '/' : '') + name; made = g0.made;
      if (!copy && f.h.move) {
        let err = null; try { await f.h.move(d, name); } catch (e) { if (stopped(e) && e.name !== 'NotAllowedError') throw e; err = e; }
        let g = -1, still = null;
        try { g = await calm(async () => { const x = await child(d, name, 'file', true); return x ? (await x[1].getFile()).size : -1; }); still = err && await calm(() => F.file(from)); }
        catch { if (!err) { moved++; return end; } out.doubt = true; throw err; }
        if (g === size && !still) { moved++; return end; }
        if (!still) { out.doubt = true; throw oops('o destino não ficou como esperado'); }
        // o original continua lá, então o que apareceu no destino é só um pedaço
        if (g >= 0) await calm(() => d.removeEntry(name)).catch(() => { out.doubt = true; });
        if (moved) throw err;
      }
      if (!copy) throw Object.assign(Error('preso'), { stuck: true });
      const g = await d.getFileHandle(name, { create: true });
      try {
        const w = await g.createWritable(); let sum = 0, last = 0;
        await file.stream().pipeThrough(new TransformStream({ transform(c, x) { if (stop?.()) throw Error('parado'); sum += c.byteLength; if (sum - last > 2e7) { last = sum; tell(sum / size); } x.enqueue(c); } })).pipeTo(w);
        const c = await g.getFile(); if (c.size !== size || await sample(c, 24) !== await sample(file, 24)) throw oops('a cópia não ficou igual ao original e foi descartada');
      } catch (e) { await calm(() => d.removeEntry(name)).catch(() => {}); throw e; }
      try { await f.up.removeEntry(f.name); } catch (e) {
        let still = true; try { still = await calm(() => F.file(from)); } catch { /* na dúvida, o original está lá */ }
        if (still) { await calm(() => d.removeEntry(name)).catch(() => { out.doubt = true; }); throw stopped(e) ? e : oops('o original não pôde sair do lugar, então a cópia foi desfeita'); }
      }
      return end;
    } catch (e) { await F.tidy(made); throw e; }
  }
  for (let n = 0; n < steps.length; n++) {
    const s = steps[n];
    if (s.sweep) { await F.tidy([s.sweep]); continue; }
    // quem já está no nome provisório sempre termina, mesmo depois de Parar
    const here = at.get(s.own); if (s.back ? low(here) !== low(s.from) : halt || stop?.()) { halt ||= !s.back; continue; }
    const seen = Math.min(jobs.length - 1, Math.floor(n * jobs.length / steps.length)); on?.(seen, jobs.length, 0);
    try {
      const to = await one({ ...s, from: here }, p => on?.(seen, jobs.length, p)); homes(here).forEach(d => from_.add(d)); at.set(s.own, to); row = 0;
      if (!steps.some((x, k) => k > n && x.own === s.own)) done.add(s.own);
    } catch (e) {
      if (e.stuck) { out.stuck = halt = true; continue; }
      if (e.message === 'parado') { halt = true; continue; }
      out.bad.push([s.own, why(e)]); out.denied ||= stopped(e);
      if (++row >= (stopped(e) ? 3 : 8)) { out.cut = true; halt = true; }
    }
  }
  out.dirs = await F.tidy(from_); out.hidden = [...F.hidden];
  for (const j of jobs) { const p = at.get(j.from); if (p !== j.from) out.ok.push([j.from, p]); if (!done.has(j.from) && !out.bad.some(b => b[0] === j.from)) out.left.push({ ...j, from: p }); }
  return out;
}
// Junta o que foi feito em duas rodadas: [a, b] na primeira e [b, c] na segunda vira [a, c].
export const joined = (first, then) => { const M = new Map(first), was = new Map(first.map(([a, b]) => [b, a])); for (const [a, b] of then) M.set(was.get(a) ?? a, b); return [...M]; };
