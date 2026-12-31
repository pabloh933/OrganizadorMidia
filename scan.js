// Percorre a pasta escolhida e monta o catálogo.
import { VIDEO, catOf, cleanName, episodeOf } from './names.js';
import { probe, sample } from './media.js';

export const SKIP = /^(\.@__thumb|@eadir|#recycle|\$recycle\.bin|system volume information|\.trash.*|\.ds_store|thumbs\.db)$/i;
const nfc = s => s.normalize('NFC');

async function pool(list, size, fn, stop) {
  let k = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (k < list.length && !stop?.()) await fn(list[k++]); }));
}

// Aceita uma pasta do seletor moderno (handle) ou a lista de arquivos do seletor comum.
export async function listFiles(source, on, stop) {
  const out = [], empty = [];
  if (source.handle) {
    const root = source.handle.name, dirs = [[source.handle, '']];
    await (async () => {
      let busy = 0;
      await new Promise((ok, no) => {
        const next = () => {
          if (stop?.()) { if (!busy) ok(); return; }
          if (!dirs.length && !busy) return ok();
          while (dirs.length && busy < 8) {
            const [h, base] = dirs.pop(); busy++;
            (async () => {
              let any = false;
              for await (const [name, x] of h.entries()) {
                if (SKIP.test(name) || name.startsWith('._')) continue;
                any = true;
                if (x.kind === 'directory') dirs.push([x, base + name + '/']); else out.push({ p: base + name, get: () => x.getFile() });
              }
              if (!any && base) empty.push(base.slice(0, -1));
            })().catch(e => { if (!base) no(e); }).finally(() => { busy--; on?.(out.length); next(); });
          }
        };
        next();
      });
    })();
    return { root, files: out, empty };
  }
  const L = [...source.files], root = (L[0]?.webkitRelativePath || '').split('/')[0];
  for (const f of L) { const p = f.webkitRelativePath.split('/').slice(1); if (!p.some(x => SKIP.test(x) || x.startsWith('._'))) out.push({ p: p.join('/'), size: f.size, get: async () => f }); }
  return { root, files: out, empty };
}

// known são as pastas criadas no site: contam como categoria, e não como um título.
export async function buildCatalog(source, old, on, stop, known = []) {
  on({ t: 'Listando arquivos' });
  const { root, files, empty } = await listFiles(source, n => on({ t: `Listando arquivos: ${n}` }), stop);
  const videos = files.filter(f => VIDEO.test(f.p) && !/(^|\/)\.(unwanted|_)/.test(f.p));
  for (const f of videos) f.v = true;
  let n = 0;
  await pool(videos, 16, async f => {
    if (f.size === undefined) try { f.size = (await f.get()).size; } catch { f.size = 0; f.bad = true; }
    if (++n % 50 === 0) on({ t: 'Vendo tamanhos', n, of: videos.length });
  }, stop);

  const pre = catOf(root) ? root + '/' : '', cats = {}, extra = [], held = [], map = new Map(), prev = new Map((old?.items || []).map(i => [i.id, i])), mine = [...known].sort((a, b) => b.length - a.length);
  for (const f of files) {
    const full = nfc(pre + f.p), a = full.split('/'), c = catOf(a[0]);
    // o que já foi separado pelo site não volta para a análise
    if (/^(duplicatas|para revisar)\//i.test(f.p)) { const p = nfc(f.p); f.full = p; if (f.v) held.push([p, Math.round(f.size / 1e6), 0, 0, 0]); continue; }
    if (!f.v) extra.push(full);
    if (c && a.length > 1) cats[c] ??= a[0];
    const own = mine.find(k => full.startsWith(k + '/')), lv = own ? own.split('/').length : c && a.length > 1 ? 1 : 0, id = a.slice(0, lv + 1).join('/'), loose = a.length === lv + 1;
    if (loose && !VIDEO.test(id)) continue;
    let i = map.get(id);
    if (!i) map.set(id, i = { id, own, top: a.slice(0, lv).join('/'), c, r: a[lv], files: [], j: 0, x: 0, loose });
    if (f.v) i.files.push({ rel: loose ? i.r : a.slice(lv + 1).join('/'), f });
    else if (/\.(exe|bat|scr|msi|cmd)$/i.test(f.p)) i.x++;
    else if (/\.(url|txt|nfo|lnk|website|fdmdownload|part|!qb)$/i.test(f.p) || /\/\.unwanted\//.test(f.p)) i.j++;
  }
  const items = [], work = [];
  for (const i of map.values()) {
    if (!i.files.length) continue;
    i.c ||= i.files.filter(v => episodeOf(v.rel)).length > i.files.length / 2 ? 'S' : 'F';
    const o = prev.get(i.id), seen = new Map((o?.files || []).map(e => [e[0], e]));
    i.files.sort((a, b) => a.rel.localeCompare(b.rel, 'pt', { numeric: true }));
    const it = { id: i.id, top: i.top, c: i.c, r: i.r, n: o?.n || cleanName(i.r), d: o?.d || (i.own ? 'x:' + i.own : i.c), loose: i.loose ? 1 : 0, j: i.j, x: i.x, files: [] };
    for (const k of ['o', 'z', 'f0', 'tv', 'm']) if (o?.[k]) it[k] = o[k];
    for (const v of i.files) {
      v.f.full = i.loose ? i.id : i.id + '/' + v.rel;
      const mb = Math.round(v.f.size / 1e6), s = seen.get(v.rel), e = [v.rel, mb, 0, 0, 0];
      if (s && s[1] === mb && s[2]) e.splice(2, 3, s[2], s[3], s[4]); else work.push([v.f, e]);
      it.files.push(e); v.f.e = e; v.f.it = it;
    }
    items.push(it);
  }
  const order = { F: 0, S: 1, D: 2 };
  items.sort((a, b) => order[a.c] - order[b.c] || a.n.localeCompare(b.n, 'pt', { numeric: true }));
  const cat = { v: 1, root, at: new Date().toISOString(), cats, items, extra, held, empty: empty.map(p => nfc(pre + p)), same: old?.same || [], gaps: old?.gaps || [] };
  return { cat, videos, work };
}

// Segunda etapa: formato de cada vídeo e arquivos iguais. Pode ser interrompida e retomada.
export async function readFormats({ cat, videos, work }, on, stop, saved) {
  let n = 0;
  const t0 = Date.now();
  await pool(work, 12, async ([f, e]) => {
    try { const r = await probe(await f.get()); e.splice(2, 3, ...r); } catch { /* fica como não lido */ }
    n++;
    if (n % 20 === 0) { const left = (Date.now() - t0) / n * (work.length - n) / 60000; on({ t: 'Lendo formatos', n, of: work.length, left }); }
    if (n % 400 === 0) saved?.();
  }, stop);
  if (stop?.()) return false;
  const by = new Map();
  for (const f of videos) if (f.size > 2e6 && f.it) (by.get(f.size) || by.set(f.size, []).get(f.size)).push(f);
  const same = [...by.values()].filter(v => v.length > 1).flat();
  n = 0;
  await pool(same, 8, async f => { try { f.h = f.size + ':' + await sample(await f.get()); } catch { f.h = ''; } if (++n % 10 === 0) on({ t: 'Comparando arquivos iguais', n, of: same.length }); }, stop);
  if (stop?.()) return false;
  const groups = new Map();
  for (const f of same) if (f.h) (groups.get(f.h) || groups.set(f.h, []).get(f.h)).push(f);
  cat.same = [...groups.values()].filter(g => g.length > 1).map(g => g.map(f => f.full).sort());
  return true;
}
