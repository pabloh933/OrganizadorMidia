// Percorre a pasta escolhida e monta o catálogo.
import { VIDEO, catOf, cleanName, episodeOf, legal, nm, yearOf } from './names.js';
import { probe, sample } from './media.js';
import { LABEL, read } from './intro.js';
import { recount, sort, where } from './catalog.js';
import { aside, from } from './tree.js';

export const SKIP = /^(\.@__thumb|@eadir|#recycle|\$recycle\.bin|system volume information|\.trash.*|\.ds_store|thumbs\.db|\.organizador)$/i;
const nfc = s => s.normalize('NFC');
// Nome do título. Se a pasta de um filme não traz o ano e o arquivo traz, vale o do arquivo.
function nameOf(i) {
  const n = cleanName(i.r); if (i.c !== 'F' || yearOf(n)) return n;
  const big = i.files.reduce((a, b) => b.f.size > a.f.size ? b : a), t = cleanName(big.rel.split('/').pop()); return yearOf(t) && nm(t) === nm(n) ? t : n;
}

// grow: a lista pode crescer enquanto roda, então quem ficou sem trabalho espera os outros
export async function pool(list, size, fn, stop, grow) {
  let k = 0, busy = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (!stop?.()) { if (k < list.length) { busy++; try { await fn(list[k++]); } finally { busy--; } } else if (grow && busy) await new Promise(r => setTimeout(r, 15)); else break; } }));
}

// Aceita uma pasta do seletor moderno (handle) ou a lista de arquivos do seletor comum.
// lost são as subpastas que não abriram nem na segunda tentativa.
// source.part relê só um pedaço: at são as pastas de onde partir, [pasta, caminho, em quais subpastas entrar], has diz se um caminho faz parte
// e open abre um arquivo de fora dele.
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
          const [h, base, pick] = dirs.pop(); busy++;
          (async () => {
            const L = []; let any = false;
            for await (const x of h.entries()) L.push(x);
            for (const [name, x] of L) {
              if (SKIP.test(name) || name.startsWith('._')) continue;
              if (name === '.ignore' && /(^|\/)para revisar\/$/i.test(base)) continue; // aviso do próprio site para o Jellyfin
              any = true;
              if (x.kind !== 'directory') out.push({ p: base + name, get: () => x.getFile() }); else if (!pick || pick(name)) dirs.push([x, base + name + '/']);
            }
            if (!any && base) empty.push(base.slice(0, -1));
          })().catch(e => { if (!base) no(e); else lost.push([h, base, pick]); }).finally(() => { busy--; on?.(out.length); next(); });
        }
      };
      next();
    });
    let lost = await walk(source.part ? [...source.part.at] : [[source.handle, '']]);
    if (lost.length && !stop?.()) { await new Promise(r => setTimeout(r, 1500)); lost = await walk(lost); }
    return { root, files: out, empty, lost: lost.map(x => x[1]) };
  }
  const L = [...source.files], root = (L[0]?.webkitRelativePath || '').split('/')[0];
  for (const f of L) { const p = f.webkitRelativePath.split('/').slice(1); if (!p.some(x => SKIP.test(x) || x.startsWith('._'))) out.push({ p: p.join('/'), size: f.size, at: f.lastModified, get: async () => f }); }
  return { root, files: out, empty, lost: [] };
}

// O que reler quando se pede só uma pasta: a de um título, ou as de uma categoria (a letra dela). F vem de folder().
// Vídeo solto, ou pasta que não está mais no lugar: vale o que está direto na pasta de cima e as subpastas que o catálogo ainda não conhece.
// Devolve null se não há de onde partir.
export async function piece(F, cat, x) {
  const low = s => nfc(s).toLowerCase(), open = async p => { const f = await F.file(p); if (!f) throw Error('sumiu'); return f.h.getFile(); }, all = typeof x !== 'string', at = [], deep = [];
  const own = all ? x.loose ? [] : [x.id] : [...new Set(cat.items.filter(i => i.c === x).map(i => i.id.split('/')[0]))].filter(t => catOf(t) === x);
  for (const d of own) { const h = await F.dir(d); if (h) at.push([h, F.rel(d + '/')]); else if (!all) return null; deep.push(d + '/'); }
  if (at.length || !all) return at.length ? { at, all, open, has: p => deep.some(d => p.startsWith(d)) } : null;
  const up = x.id.slice(0, x.id.lastIndexOf('/') + 1), h = await F.dir(up); if (!h) return null;
  const full = new Set([...cat.items.flatMap(i => i.files.map(e => from(i, e))), ...cat.extra || [], ...(cat.held || []).map(e => e[0])].filter(p => p.startsWith(up) && !deep.some(d => p.startsWith(d))).map(p => p.slice(up.length)).filter(p => p.includes('/')).map(p => low(p.split('/')[0])));
  return { at: [[h, F.rel(up), n => !full.has(low(n))]], all, open, has: p => { if (!p.startsWith(up)) return false; const r = p.slice(up.length); return !r.includes('/') || !full.has(low(r.split('/')[0])); } };
}
// O título que ficou no lugar de outro que saiu: o novo que tem mais vídeos do mesmo tamanho. No empate, vale o nome.
export function heir(i, old, now) {
  const had = new Set(old.items.map(o => o.id)), mb = i.files.map(e => e[1]); let best = null, most = 0;
  for (const t of now.items) if (!had.has(t.id)) { const n = t.files.filter(e => mb.includes(e[1])).length, s = n + (nm(t.n) === nm(i.n) ? .5 : 0); if (s > most && n && n >= t.files.length / 2) { best = t; most = s; } }
  return best;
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
  const { part } = source, { root, files, empty, lost } = await listFiles(source, n => on({ t: `Listando arquivos: ${n}` }), stop), pre = catOf(root) ? root + '/' : '';
  // para uma pasta que não abriu, e para o que está fora do pedaço relido, vale a leitura anterior: não ler não é o mesmo que ter sumido
  const shut = p => lost.some(d => p.startsWith(nfc(pre + d))), stays = p => shut(p) || !!part && !part.has(p);
  if (old && (part || lost.length)) {
    const same = (p, full, size) => files.push({ p, size, old: true, get: async () => { if (!part || shut(full)) throw Error('sem acesso'); return part.open(full); } });
    for (const i of old.items) for (const e of i.files) { const p = from(i, e); if (stays(p)) same(p.slice(pre.length), p, e[1] * 1e6); }
    for (const p of old.extra || []) if (stays(p)) same(p.slice(pre.length), p);
    for (const h of old.held || []) if (part || lost.some(d => h[0].startsWith(nfc(d)))) same(h[0], h[0], h[1] * 1e6);
  }
  const videos = files.filter(f => VIDEO.test(f.p) && !/(^|\/)\.(unwanted|_)/.test(f.p));
  for (const f of videos) f.v = true;
  const ask = videos.filter(f => f.size === undefined); let n = 0;
  await pool(ask, 16, async f => {
    try { const x = await f.get(); f.size = x.size; f.at = x.lastModified; } catch { f.size = 0; f.bad = true; }
    if (++n % 50 === 0) on({ t: 'Vendo tamanhos', n, of: ask.length });
  }, stop);

  // Data do arquivo, em segundos: em um download é o dia em que ele chegou, e mover ou renomear não muda. Fora do razoável não conta.
  // Se o mesmo arquivo foi regravado depois, por exemplo para tirar a mensagem do início, vale a data que já se conhecia.
  const stamp = (e, ms, was) => { const d = ms > 9466848e5 && ms < Date.now() + 1728e5 ? Math.floor(ms / 1000) : 0, t = d && was ? Math.min(d, was) : d || was; if (t) e[6] = t; };
  const cats = {}, extra = [], held = [], map = new Map(), prev = new Map((old?.items || []).map(i => [i.id, i])), was = new Map((old?.held || []).map(h => [h[0], h]));
  for (const f of files) {
    const full = nfc(pre + f.p), w = where(full, known);
    // o que já foi separado pelo site não volta para a análise
    if (aside(f.p)) { const p = nfc(f.p), mb = Math.round(f.size / 1e6), o = was.get(p); f.full = p; if (f.v) { const h = o && o[1] === mb ? o : [p, mb, 0, 0, 0]; stamp(h, f.at, h[6]); held.push(h); } continue; }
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
      const kept = s && s[1] === mb && s[2]; if (kept) e.splice(2, 3, ...s.slice(2)); else v.f.cmp = true; stamp(e, v.f.at, s && s[1] === mb ? s[6] : 0);
      // a mensagem do início pode ter saído direto no servidor, sem mudar o tamanho: quem tinha é conferido de novo, e em um título só, todos
      if (!v.f.old && (!kept || e[5] || part?.all && LABEL.test(v.rel))) work.push([v.f, e]);
      it.files.push(e); v.f.e = e; v.f.it = it;
    }
    items.push(it);
  }
  // cmp marca quem precisa ser comparado de novo com os outros: o que é novo e, no pedaço relido, o que fazia parte de um grupo de iguais
  const row = new Map(videos.map(f => [f.full, f])), still = p => row.has(p) && !row.get(p).cmp;
  if (part) {
    for (const p of (old.same || []).flat()) { const f = row.get(p); if (f && !f.old) f.cmp = true; }
    // um vídeo pode ter tomado o lugar de outro com os mesmos MB
    const went = new Set(old.items.flatMap(i => i.files.filter(e => !row.has(from(i, e))).map(e => e[1]))); for (const f of videos) if (f.e && !f.old && went.has(f.e[1])) f.cmp = true;
  }
  const cat = { v: 1, root, at: part ? old.at : new Date().toISOString(), cats, items: sort(items), extra, held, empty: empty.map(p => nfc(pre + p)).concat(part ? (old.empty || []).filter(d => !part.has(d + '/')) : []), same: part ? (old.same || []).map(g => g.filter(still)).filter(g => g.length > 1) : old?.same || [], gaps: (old?.gaps || []).filter(g => old.root === root || map.has(g.i)), hid: [], lost: lost.map(d => nfc(pre + d.slice(0, -1))), bad: videos.filter(f => f.bad).length };
  recount(cat);
  // o que o Chrome esconde continua na lista até aparecer com um nome que ele mostra
  if (old?.hid?.length) { const now = new Set(files.map(f => legal(nfc(pre + f.p)).toLowerCase())); cat.hid = old.hid.filter(p => !now.has(legal(p).toLowerCase())); }
  return { cat, videos, work, part };
}

// Segunda etapa: formato de cada vídeo e arquivos iguais. Pode ser interrompida e retomada.
export async function readFormats({ cat, videos, work, part }, on, stop, saved) {
  let n = 0;
  const t0 = Date.now();
  await pool(work, 12, async ([f, e]) => {
    try { const x = await f.get(); if (e[2]) e[5] = (await read(x)).t; else e.splice(2, 4, ...await probe(x)); } catch { /* fica como não lido */ }
    n++;
    if (n % 20 === 0) { const left = (Date.now() - t0) / n * (work.length - n) / 60000; on({ t: 'Lendo formatos', n, of: work.length, left }); }
    if (n % 400 === 0) saved?.();
  }, stop);
  if (stop?.()) return false;
  // na releitura de um pedaço, basta abrir os vídeos com os mesmos MB no resto da pasta
  const near = new Set(videos.filter(f => f.cmp && f.it).map(f => f.e[1])), list = part ? videos.filter(f => f.it && near.has(f.e[1])) : videos, by = new Map();
  await pool(list.filter(f => f.old), 12, async f => { try { f.size = (await f.get()).size; } catch { f.size = 0; } }, stop);
  for (const f of list) if (f.size > 2e6 && f.it) (by.get(f.size) || by.set(f.size, []).get(f.size)).push(f);
  const same = [...by.values()].filter(v => v.length > 1 && (!part || v.some(f => f.cmp))).flat();
  n = 0;
  await pool(same, 8, async f => { try { f.h = f.size + ':' + await sample(await f.get()); } catch { f.h = ''; } if (++n % 10 === 0) on({ t: 'Comparando arquivos iguais', n, of: same.length }); }, stop);
  if (stop?.()) return false;
  const groups = new Map();
  for (const f of same) if (f.h) (groups.get(f.h) || groups.set(f.h, []).get(f.h)).push(f);
  const found = [...groups.values()].filter(g => g.length > 1).map(g => g.map(f => f.full).sort());
  if (!part) cat.same = found;
  else for (const g of found) { const hit = cat.same.filter(o => o.some(p => g.includes(p))); cat.same = [...cat.same.filter(o => !hit.includes(o)), [...new Set([...g, ...hit.flat()])].sort()]; }
  return true;
}
