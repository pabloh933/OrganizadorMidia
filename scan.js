// Percorre a pasta escolhida e monta o catálogo.
import { VIDEO, catOf, cleanName, episodeOf, legal, nm, yearOf } from './names.js';
import { probe, sample } from './media.js';
import { recount, sort, where } from './catalog.js';
import { from } from './tree.js';

export const SKIP = /^(\.@__thumb|@eadir|#recycle|\$recycle\.bin|system volume information|\.trash.*|\.ds_store|thumbs\.db)$/i;
const nfc = s => s.normalize('NFC');
// Nome do título. Se a pasta de um filme não traz o ano e o arquivo traz, vale o do arquivo.
function nameOf(i) {
  const n = cleanName(i.r); if (i.c !== 'F' || yearOf(n)) return n;
  const big = i.files.reduce((a, b) => b.f.size > a.f.size ? b : a), t = cleanName(big.rel.split('/').pop()); return yearOf(t) && nm(t) === nm(n) ? t : n;
}

// grow: a lista pode crescer enquanto roda, então quem ficou sem trabalho espera os outros
async function pool(list, size, fn, stop, grow) {
  let k = 0, busy = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (!stop?.()) { if (k < list.length) { busy++; try { await fn(list[k++]); } finally { busy--; } } else if (grow && busy) await new Promise(r => setTimeout(r, 15)); else break; } }));
}

// Aceita uma pasta do seletor moderno (handle) ou a lista de arquivos do seletor comum.
// lost são as subpastas que não abriram nem na segunda tentativa.
export async function listFiles(source, on, stop) {
  const out = [], empty = [];
  if (source.handle) {
    const root = source.handle.name;
    const walk = dirs => new Promise((ok, no) => {
      const lost = []; let busy = 0;
      const next = () => {
        if (stop?.()) { if (!busy) ok(lost); return; }
        if (!dirs.length && !busy) return ok(lost);
        while (dirs.length && busy < 8) {
          const [h, base] = dirs.pop(); busy++;
          (async () => {
            const L = []; let any = false;
            for await (const x of h.entries()) L.push(x);
            for (const [name, x] of L) {
              if (SKIP.test(name) || name.startsWith('._')) continue;
              any = true;
              if (x.kind === 'directory') dirs.push([x, base + name + '/']); else out.push({ p: base + name, get: () => x.getFile() });
            }
            if (!any && base) empty.push(base.slice(0, -1));
          })().catch(e => { if (!base) no(e); else lost.push([h, base]); }).finally(() => { busy--; on?.(out.length); next(); });
        }
      };
      next();
    });
    let lost = await walk([[source.handle, '']]);
    if (lost.length && !stop?.()) { await new Promise(r => setTimeout(r, 1500)); lost = await walk(lost); }
    return { root, files: out, empty, lost: lost.map(x => x[1]) };
  }
  const L = [...source.files], root = (L[0]?.webkitRelativePath || '').split('/')[0];
  for (const f of L) { const p = f.webkitRelativePath.split('/').slice(1); if (!p.some(x => SKIP.test(x) || x.startsWith('._'))) out.push({ p: p.join('/'), size: f.size, get: async () => f }); }
  return { root, files: out, empty, lost: [] };
}

// Todos os nomes da pasta, até os que o Chrome esconde. Só funciona com a pasta arrastada para a página.
export async function allNames(entry, on, stop) {
  const out = [], dirs = [[entry, '']]; let n = 0;
  await pool(dirs, 6, async ([d, at]) => {
    const r = d.createReader();
    for (;;) {
      const L = await new Promise((ok, no) => r.readEntries(ok, no)).catch(() => []); if (!L.length) break;
      for (const x of L) { if (SKIP.test(x.name)) continue; if (x.isDirectory) dirs.push([x, at + x.name + '/']); else out.push(nfc(at + x.name)); }
    }
    on?.(++n, out.length);
  }, stop, true);
  return out;
}

export async function buildCatalog(source, old, on, stop, known = []) {
  on({ t: 'Listando arquivos' });
  const { root, files, empty, lost } = await listFiles(source, n => on({ t: `Listando arquivos: ${n}` }), stop), pre = catOf(root) ? root + '/' : '';
  // para uma pasta que não abriu, vale a leitura anterior: não ler não é o mesmo que ter sumido
  const gone = async () => { throw Error('sem acesso'); }, under = p => lost.some(d => p.startsWith(nfc(pre + d)));
  if (lost.length && old) {
    for (const i of old.items) for (const e of i.files) { const p = from(i, e); if (under(p)) files.push({ p: p.slice(pre.length), size: e[1] * 1e6, get: gone }); }
    for (const p of old.extra || []) if (under(p)) files.push({ p: p.slice(pre.length), get: gone });
  }
  const videos = files.filter(f => VIDEO.test(f.p) && !/(^|\/)\.(unwanted|_)/.test(f.p));
  for (const f of videos) f.v = true;
  let n = 0;
  await pool(videos, 16, async f => {
    if (f.size === undefined) try { f.size = (await f.get()).size; } catch { f.size = 0; f.bad = true; }
    if (++n % 50 === 0) on({ t: 'Vendo tamanhos', n, of: videos.length });
  }, stop);

  const cats = {}, extra = [], held = [], map = new Map(), prev = new Map((old?.items || []).map(i => [i.id, i])), was = new Map((old?.held || []).map(h => [h[0], h]));
  for (const f of files) {
    const full = nfc(pre + f.p), w = where(full, known);
    // o que já foi separado pelo site não volta para a análise
    if (/^(duplicatas|para revisar)\//i.test(f.p)) { const p = nfc(f.p), mb = Math.round(f.size / 1e6), o = was.get(p); f.full = p; if (f.v) held.push(o && o[1] === mb ? o : [p, mb, 0, 0, 0]); continue; }
    if (!f.v) extra.push(full);
    if (w.c && full.includes('/')) cats[w.c] ??= full.split('/')[0];
    if (!f.v) continue;
    let i = map.get(w.id);
    if (!i) map.set(w.id, i = { ...w, files: [] });
    i.files.push({ rel: w.rel, f });
  }
  const items = [], work = [];
  for (const i of map.values()) {
    i.c ||= i.files.filter(v => episodeOf(v.rel)).length > i.files.length / 2 ? 'S' : 'F';
    const o = prev.get(i.id), seen = new Map((o?.files || []).map(e => [e[0], e]));
    i.files.sort((a, b) => a.rel.localeCompare(b.rel, 'pt', { numeric: true }) || (a.rel < b.rel ? -1 : 1));
    const it = { id: i.id, top: i.top, c: i.c, r: i.r, n: o?.n || nameOf(i), d: o?.d || (i.own ? 'x:' + i.own : i.c), loose: i.loose ? 1 : 0, j: 0, x: 0, files: [] };
    for (const k of ['o', 'z', 'f0', 'tv', 'm']) if (o?.[k]) it[k] = o[k];
    for (const v of i.files) {
      v.f.full = i.loose ? i.id : i.id + '/' + v.rel;
      const s = seen.get(v.rel), mb = v.f.bad && s ? s[1] : Math.round(v.f.size / 1e6), e = [v.rel, mb, 0, 0, 0];
      if (s && s[1] === mb && s[2]) e.splice(2, 3, s[2], s[3], s[4]); else work.push([v.f, e]);
      it.files.push(e); v.f.e = e; v.f.it = it;
    }
    items.push(it);
  }
  const cat = { v: 1, root, at: new Date().toISOString(), cats, items: sort(items), extra, held, empty: empty.map(p => nfc(pre + p)), same: old?.same || [], gaps: (old?.gaps || []).filter(g => old.root === root || map.has(g.i)), hid: [], lost: lost.map(d => nfc(pre + d.slice(0, -1))), bad: videos.filter(f => f.bad).length };
  recount(cat);
  // o que o Chrome esconde continua na lista até aparecer com um nome que ele mostra
  if (old?.hid?.length) { const now = new Set(files.map(f => legal(nfc(pre + f.p)).toLowerCase())); cat.hid = old.hid.filter(p => !now.has(legal(p).toLowerCase())); }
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
