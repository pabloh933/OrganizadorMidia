// O que mexe na pasta escolhida: excluir e colocar em uma pasta nova. Só roda depois da confirmação na tela.
import { catOf } from './names.js';
import { SKIP } from './scan.js';
import { sample } from './media.js';

const key = n => n.normalize('NFC').replace(/[\uE000-\uF8FF?]/g, '?');
// arquivos que o sistema cria sozinho e que podem sair junto com a pasta
const TRASH = /^(\.ds_store|thumbs\.db|desktop\.ini|\._.*)$/i;
const stopped = e => e?.name === 'NotAllowedError' || e?.name === 'NoModificationAllowedError' || e?.name === 'SecurityError';

// Acha a entrada pelo nome. Nomes com acento ou sinais podem estar gravados de outra forma no servidor.
async function child(dir, name, kind) {
  try { return [name, kind === 'directory' ? await dir.getDirectoryHandle(name) : await dir.getFileHandle(name)]; } catch (e) { if (stopped(e)) throw e; }
  const hits = [];
  for await (const [n, h] of dir.entries()) if (h.kind === kind && key(n) === key(name)) hits.push([n, h]);
  return hits.length === 1 ? hits[0] : null;
}

export function folder(root) {
  const hidden = new Set(), cut = catOf(root.name) ? root.name.normalize('NFC') + '/' : '', memo = new Map([['', root]]);
  const rel = p => cut && p.startsWith(cut) ? p.slice(cut.length) : p;
  async function dir(path) {
    if (memo.has(path)) return memo.get(path);
    const k = path.lastIndexOf('/'), up = await dir(k < 0 ? '' : path.slice(0, k)), c = up && await child(up, path.slice(k + 1), 'directory');
    memo.set(path, c ? c[1] : null);
    return memo.get(path);
  }
  const split = p => { const r = rel(p), k = r.lastIndexOf('/'); return [k < 0 ? '' : r.slice(0, k), r.slice(k + 1)]; };
  async function file(p) { const [d, n] = split(p), up = await dir(d), c = up && await child(up, n, 'file'); return c ? { up, name: c[0], h: c[1] } : null; }
  // Abre a pasta pelo caminho e cria o que faltar.
  async function make(path) {
    let up = root, at = '';
    for (const n of rel(path + '/').split('/').filter(Boolean)) { at += (at ? '/' : '') + n; const c = await child(up, n, 'directory'); up = c ? c[1] : await up.getDirectoryHandle(n, { create: true }); memo.set(at, up); }
    return up;
  }
  const same = async (p, mb) => { const f = await file(p); return !!f && Math.round((await f.h.getFile()).size / 1e6) === mb; };

  // Remove a pasta só se ela estiver vazia de verdade. O Chrome esconde do site arquivos com certos nomes (com ? ou espaço no fim),
  // então nunca se apaga uma pasta com o que houver dentro: sem recursive, o sistema recusa se restar qualquer arquivo.
  async function prune(p) {
    const r = rel(p); if (!r) return false;
    const [d, n] = split(p), up = await dir(d), c = up && await child(up, n, 'directory');
    if (!c) return false;
    const L = [], trash = [];
    for await (const e of c[1].entries()) L.push(e);
    for (const [x, h] of L) { if (h.kind === 'file') { if (!TRASH.test(x)) return false; trash.push(x); } else if (SKIP.test(x) || !await prune(p + '/' + x)) return false; }
    for (const x of trash) await c[1].removeEntry(x);
    try { await up.removeEntry(c[0]); } catch (e) { if (stopped(e)) throw e; hidden.add(p); return false; }
    for (const k of [...memo.keys()]) if (k === r || k.startsWith(r + '/')) memo.delete(k);
    return true;
  }
  return { file, same, prune, make, hidden };
}

// jobs: {p, mb, keep}. mb < 0 dispensa a conferência de tamanho. keep são as cópias que devem continuar existindo.
export async function erase(root, jobs, on, stop) {
  const F = folder(root), out = { ok: [], bad: [], dirs: [] }, homes = new Set();
  for (let n = 0; n < jobs.length; n++) {
    if (stop?.()) break;
    const { p, mb, keep } = jobs[n];
    on?.(n, jobs.length);
    try {
      const f = await F.file(p);
      if (!f) { out.bad.push([p, 'não foi encontrado na pasta']); continue; }
      if (mb >= 0 && Math.round((await f.h.getFile()).size / 1e6) !== mb) { out.bad.push([p, 'mudou desde a última leitura']); continue; }
      if (keep?.length) { let any = false; for (const [k, m] of keep) if (await F.same(k, m)) { any = true; break; } if (!any) { out.bad.push([p, 'a cópia que ficaria não foi encontrada']); continue; } }
      await f.up.removeEntry(f.name);
      out.ok.push(p);
      const a = p.split('/'), min = catOf(a[0]) ? 1 : 0; for (let k = a.length - 1; k > min; k--) homes.add(a.slice(0, k).join('/'));
    } catch (e) {
      if (stopped(e)) { out.bad.push([p, 'o computador ou o servidor não permitiu']); out.denied = true; if (!out.ok.length && n > 2) break; } else out.bad.push([p, 'o servidor devolveu um erro']);
    }
  }
  for (const d of [...homes].sort((a, b) => b.length - a.length)) try { if (await F.prune(d)) out.dirs.push(d); } catch { /* a pasta fica */ }
  return out;
}

// Leva arquivos para outra pasta. jobs: {from, to, mb}. Tenta mover; sem suporte, só copia se copy for true,
// e apaga o original depois de conferir a cópia.
export async function relocate(root, jobs, on, stop, copy) {
  const F = folder(root), out = { ok: [], bad: [], stuck: false }, homes = new Set();
  for (let n = 0; n < jobs.length; n++) {
    if (stop?.()) break;
    const { from, to, mb } = jobs[n], k = to.lastIndexOf('/'), dir = to.slice(0, k), name = to.slice(k + 1);
    on?.(n, jobs.length, 0);
    let made = null;
    try {
      const f = await F.file(from);
      if (!f) { out.bad.push([from, 'não foi encontrado na pasta']); continue; }
      const file = await f.h.getFile(), size = file.size;
      if (mb >= 0 && Math.round(size / 1e6) !== mb) { out.bad.push([from, 'mudou desde a última leitura']); continue; }
      if (await F.file(to).catch(() => null)) { out.bad.push([from, 'já existe um arquivo com esse nome no destino']); continue; }
      const d = await F.make(dir); made = dir;
      let done = false;
      if (!copy && f.h.move) {
        try { await f.h.move(d, name); done = true; } catch (e) { if (stopped(e) && e.name !== 'NotAllowedError') throw e; }
        if (done) { const g = await d.getFileHandle(name).catch(() => null); if (!g || (await g.getFile()).size !== size) { out.bad.push([from, 'o destino não ficou como esperado: confira a pasta']); continue; } }
      }
      if (!done && !copy) { out.stuck = true; try { await F.prune(dir); } catch { /* fica */ } break; }
      if (!done) {
        const g = await d.getFileHandle(name, { create: true });
        try {
          const w = await g.createWritable(); let sum = 0, last = 0;
          await file.stream().pipeThrough(new TransformStream({ transform(c, t) { if (stop?.()) throw Error('parado'); sum += c.byteLength; if (sum - last > 2e7) { last = sum; on?.(n, jobs.length, sum / size); } t.enqueue(c); } })).pipeTo(w);
          const c = await g.getFile();
          if (c.size !== size || await sample(c) !== await sample(file)) throw Error('diferente');
        } catch (e) { await d.removeEntry(name).catch(() => {}); await F.prune(dir).catch(() => {}); if (e.message === 'parado') break; throw e; }
        await f.up.removeEntry(f.name);
      }
      out.ok.push([from, to]);
      const q = from.split('/'), min = catOf(q[0]) ? 1 : 0; for (let z = q.length - 1; z > min; z--) homes.add(q.slice(0, z).join('/'));
    } catch (e) {
      if (made) await F.prune(made).catch(() => {});
      if (stopped(e)) { out.denied = true; out.bad.push([from, 'o computador ou o servidor não permitiu']); if (!out.ok.length && n > 2) break; } else out.bad.push([from, 'o servidor devolveu um erro']);
    }
  }
  // a pasta de origem sai se ficou vazia
  for (const d of [...homes].sort((a, b) => b.length - a.length)) try { await F.prune(d); } catch { /* a pasta fica */ }
  return out;
}

// Põe as mudanças em uma ordem em que nenhum destino esteja ocupado por outro arquivo que ainda vai sair.
// Trocas em círculo e mudanças só de maiúsculas passam por um nome provisório.
export function inOrder(jobs) {
  const low = p => p.toLowerCase(), left = new Map(jobs.map(j => [low(j.from), j])), out = [], late = [];
  let go = true;
  while (left.size) {
    go = false;
    for (const [k, j] of left) if (!left.has(low(j.to))) { out.push(j); left.delete(k); go = true; }
    if (!go) { const [k, j] = left.entries().next().value, tmp = j.to.replace(/(\.\w+)?$/, ' (organizando)$1'); out.push({ ...j, to: tmp }); late.push({ ...j, from: tmp }); left.delete(k); }
  }
  return [...out, ...late];
}
// Junta os passos provisórios em pares origem e destino final.
const TMP = / \(organizando\)(\.\w+)?$/;
export const joined = ok => { const M = new Map(ok), mid = new Set(ok.map(o => o[1]).filter(t => TMP.test(t))); return ok.filter(([f]) => !mid.has(f)).map(([f, t]) => [f, mid.has(t) && M.get(t) || t]); };
