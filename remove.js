// Exclui arquivos da pasta escolhida. Só roda depois da confirmação na tela.
import { catOf } from './names.js';
import { SKIP } from './scan.js';

const key = n => n.normalize('NFC').replace(/[\uE000-\uF8FF?]/g, '?');
const stopped = e => e?.name === 'NotAllowedError' || e?.name === 'NoModificationAllowedError' || e?.name === 'SecurityError';

// Acha a entrada pelo nome. Nomes com acento ou sinais podem estar gravados de outra forma no servidor.
async function child(dir, name, kind) {
  try { return [name, kind === 'directory' ? await dir.getDirectoryHandle(name) : await dir.getFileHandle(name)]; } catch (e) { if (stopped(e)) throw e; }
  const hits = [];
  for await (const [n, h] of dir.entries()) if (h.kind === kind && key(n) === key(name)) hits.push([n, h]);
  return hits.length === 1 ? hits[0] : null;
}

export function folder(root) {
  const cut = catOf(root.name) ? root.name.normalize('NFC') + '/' : '', memo = new Map([['', root]]);
  const rel = p => cut && p.startsWith(cut) ? p.slice(cut.length) : p;
  async function dir(path) {
    if (memo.has(path)) return memo.get(path);
    const k = path.lastIndexOf('/'), up = await dir(k < 0 ? '' : path.slice(0, k)), c = up && await child(up, path.slice(k + 1), 'directory');
    memo.set(path, c ? c[1] : null);
    return memo.get(path);
  }
  const split = p => { const r = rel(p), k = r.lastIndexOf('/'); return [k < 0 ? '' : r.slice(0, k), r.slice(k + 1)]; };
  async function file(p) { const [d, n] = split(p), up = await dir(d), c = up && await child(up, n, 'file'); return c ? { up, name: c[0], h: c[1] } : null; }
  const same = async (p, mb) => { const f = await file(p); return !!f && Math.round((await f.h.getFile()).size / 1e6) === mb; };

  // Remove a pasta se nela só restarem arquivos ocultos do sistema.
  async function prune(p) {
    const r = rel(p); if (!r) return false;
    const [d, n] = split(p), up = await dir(d), c = up && await child(up, n, 'directory');
    if (!c) return false;
    for await (const [x, h] of c[1].entries()) if (!SKIP.test(x) && !x.startsWith('._')) { if (h.kind === 'file' || !await prune(p + '/' + x)) return false; }
    await up.removeEntry(c[0], { recursive: true });
    for (const k of [...memo.keys()]) if (k === r || k.startsWith(r + '/')) memo.delete(k);
    return true;
  }
  return { file, same, prune };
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
