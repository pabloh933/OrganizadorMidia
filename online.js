// Capas e listas oficiais de episódios. Só o título é consultado; nenhum arquivo sai do computador.
import { nm, yearOf } from './names.js';
const nap = t => new Promise(r => setTimeout(r, t));
const https = u => typeof u === 'string' && /^https?:\/\//.test(u) ? u.replace(/^http:/, 'https:') : '';
const nums = t => (nm(t).match(/\b\d+\b/g) || []).join();
const bare = t => t.replace(/\s*\([^)]*\)/g, '').trim();
export const tvdb = { token: '' };

async function get(u, o) {
  for (let k = 0; k < 4; k++) {
    // um site que não responde não pode travar a fila inteira
    const r = await fetch(u, { ...o, signal: AbortSignal.timeout(20000) });
    if (r.status === 404) return null;
    if (r.ok) return r.json();
    if (r.status !== 429) throw Error(r.status);
    await nap(4000 * (k + 1));
  }
  throw Error('limite');
}

export async function login(apikey, pin) {
  const r = await fetch('https://api4.thetvdb.com/v4/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pin ? { apikey, pin } : { apikey }) });
  if (!r.ok) throw Object.assign(Error('login'), { status: r.status });
  return (await r.json()).data.token;
}

async function fromTvdb(i, q) {
  const base = q || (i.c !== 'F' && i.z) || i.n, y = yearOf(base), n = bare(base);
  const ask = async yy => ((await get(`https://api4.thetvdb.com/v4/search?limit=10&type=${i.c === 'F' ? 'movie' : 'series'}&query=${encodeURIComponent(n)}${yy ? '&year=' + yy : ''}`, { headers: { Authorization: 'Bearer ' + tvdb.token } }))?.data || []).filter(d => https(d.image_url) && !/missing/.test(d.image_url));
  let L = y ? await ask(y) : [];
  if (!L.length) L = await ask();
  const names = d => [d.name, ...Object.values(d.translations || {}), ...(d.aliases || [])].filter(Boolean).map(nm);
  const same = L.filter(d => names(d).includes(nm(n)));
  return https((same.find(d => !y || d.year === y) || L.find(d => y && d.year === y) || same[0])?.image_url);
}

async function wiki(name, year, kind, l = 'pt') {
  const j = await get(`https://${l}.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=6&prop=pageimages|langlinks&lllang=en&lllimit=20&piprop=thumbnail&pithumbsize=300&pilicense=any&gsrsearch=${encodeURIComponent(`${name} ${kind} ${year || ''}`.trim())}`);
  let img = '', en = '', bi = 1.4, be = 1.4, sure = false;
  for (const p of Object.values(j?.query?.pages || {})) {
    const t = p.thumbnail, same = nm(p.title) === nm(name), y = yearOf(p.title), own = !!t?.source.includes(`/wikipedia/${l}/`);
    const s = (same ? 5 : 0) + (own ? 2 : 0) - p.index * .5 + (y && year ? (y === year ? 3 : -4) : 0) - (nums(p.title) !== nums(name) ? 4 : 0);
    if (t && t.height >= t.width * 1.15 && (own || same) && s > bi) { bi = s; img = https(t.source); sure = same; }
    const e = p.langlinks?.[0]?.['*'];
    if (e && same && s > be) { be = s; en = e; }
  }
  return { img, en, sure };
}

const tall = t => t && t.height >= t.width * 1.15 ? https(t.source) : '';
// pôster da página, pelo título exato
async function poster(l, title) {
  const j = await get(`https://${l}.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=330&pilicense=any&titles=${encodeURIComponent(title)}`);
  return tall(Object.values(j?.query?.pages || {})[0]?.thumbnail);
}
// O Wikidata guarda o nome que o filme ou a série teve no Brasil, e de lá se chega à página com o pôster e ao código do IMDb.
async function data(n, y, film) {
  const S = await get('https://www.wikidata.org/w/api.php?action=query&format=json&origin=*&list=search&srlimit=12&srsearch=' + encodeURIComponent(n.replace(/[-,:"]/g, ' '))), ids = (S?.query?.search || []).map(x => x.title).filter(x => /^Q\d+$/.test(x)); if (!ids.length) return null;
  const E = await get('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=labels|aliases|descriptions|claims|sitelinks&languages=pt-br|pt|en&sitefilter=ptwiki|enwiki&ids=' + ids.join('|')), q = nm(n); let best = null;
  ids.forEach((id, k) => {
    const x = E?.entities?.[id], say = Object.values(x?.descriptions || {}).map(d => d.value).join(' '); if (!x || !(film ? /\bfilm|movie|filme|featurette|\bshort\b|curta/i : /s[eé]ries?\b|sitcom|televis|anime|cartoon|seriado|desenho/i).test(say) || /\b(actor|actress|ator|atriz|episode|epis[oó]dio|soundtrack|song|franchise|franquia|character|personagem)\b/i.test(say)) return;
    const N = [...Object.values(x.labels || {}), ...Object.values(x.aliases || {}).flat()].map(v => nm(v.value)), Y = [...(x.claims?.P577 || []), ...(x.claims?.P580 || [])].map(p => p.mainsnak?.datavalue?.value?.time?.slice(1, 5)).filter(Boolean);
    const p = (N.includes(q) ? 5 : N.some(v => v.length > 5 && (v.includes(q) || q.includes(v) && v.length > q.length * .6)) ? 2 : 0) - k * .2 + (y && Y.length ? Y.includes(y) ? 3 : Y.some(v => Math.abs(v - y) < 2) ? 2 : -3 : 0);
    if (p > (y ? 1.5 : 2.5) && (!best || p > best.p)) best = { p, en: x.sitelinks?.enwiki?.title, pt: x.sitelinks?.ptwiki?.title, name: x.labels?.en?.value, imdb: x.claims?.P345?.[0]?.mainsnak?.datavalue?.value };
  });
  return best;
}
// A introdução da Wikipédia costuma dizer "no Brasil: ...". Só vale a página que é do próprio filme ou série.
async function intro(n, y, film, exact) {
  const j = await get(`https://pt.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=8&prop=pageimages|extracts|langlinks&exintro=1&explaintext=1&exlimit=8&exchars=700&lllang=en&lllimit=20&piprop=thumbnail&pithumbsize=330&pilicense=any&gsrsearch=${encodeURIComponent(`${exact ? `"${n.replace(/"/g, '')}"` : n} ${film ? 'filme' : 'série'} ${exact ? '' : y || ''}`.trim())}`), q = nm(n); let best = null;
  for (const p of Object.values(j?.query?.pages || {})) {
    const x = ' ' + nm((p.extract || '').replace(/[()]/g, ' ')) + ' ', t = nm(p.title).replace(/ (filme|serie|desenho animado|serie de televisao)( \d+)?$/, ''), is = film ? /\be (um|o) ([a-z]+ ){0,3}(filme|longa|curta|telefilme)\b/ : /\be (um|uma|o|a) ([a-z]+ ){0,4}(serie|seriado|desenho|anime|sitcom|programa)\b/;
    if (!(x.includes(` ${q} `) || t === q) || !is.test(x) || /\be (um|uma) ([a-z]+ ){0,3}(ator|atriz|cantor|cantora|dublador|dubladora|diretor|diretora)\b/.test(x)) continue;
    // refilmagem: se a página diz de que ano é o filme, ele tem de bater
    const own = (x.match(/\b(?:filme|longa|curta)\b[a-z ]{0,120}? (?:de|em) ((?:19|20)\d\d)\b/) || [])[1]; if (y && own && Math.abs(own - y) > 1) continue;
    const Y = x.match(/\b(19|20)\d\d\b/g) || [], v = 5 - p.index * .3 + (y ? Y.includes(y) ? 3 : Y.some(a => Math.abs(a - y) < 2) ? 1 : exact ? -1 : -4 : 0);
    if (v > 2 && (!best || v > best.v)) best = { v, pt: p.title, en: p.langlinks?.[0]?.['*']?.replace(/ \(disambiguation\)$/, ''), img: tall(p.thumbnail) };
  }
  return best || (exact ? null : intro(n, y, film, true));
}
// jeitos de procurar o mesmo título: sem "coleção", "trilogia", "v2", ano solto no nome ou número 1 no fim
export function ways(n, y) {
  const a = n.replace(/\s+--.*$/, '').replace(/\bcole[cç][aã]o\b|\btrilogia\b/gi, ' ').replace(/\s+v\d$/i, ''), Y = a.match(/\b(?:19|20)\d\d\b/g), b = a.replace(/\s+(?:19|20)\d\d\b/g, '').replace(/\s+1$/, '').replace(/\s+/g, ' ').trim(), yy = b !== n && Y && !/^\d+$/.test(b) ? Y[0] : y, out = [[n, y]];
  if (b && (b !== n || yy !== y)) out.push([b, yy]); return out;
}

// Título exato, seguindo redirecionamentos: "Hora de Aventura" leva a "Adventure Time".
async function original(name) {
  const j = await get('https://pt.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=langlinks&lllang=en&titles=' + encodeURIComponent(name));
  const p = Object.values(j?.query?.pages || {})[0];
  return p && p.missing === undefined ? p.langlinks?.[0]?.['*'] || '' : '';
}

async function maze(q, year, loose) {
  const L = ((await get('https://api.tvmaze.com/search/shows?q=' + encodeURIComponent(bare(q)))) || []).map(x => x.show).filter(Boolean);
  const same = L.filter(s => nm(s.name) === nm(q)), y = year || yearOf(q);
  return (y && same.find(s => s.premiered?.startsWith(y))) || same[0] || (loose && ((y && L.find(s => s.premiered?.startsWith(y))) || L[0])) || null;
}

// Total de episódios já exibidos em cada temporada, segundo o TVMaze.
async function seasons(show) {
  const out = {}, now = Date.now();
  for (const e of (await get(`https://api.tvmaze.com/shows/${show.id}/episodes`)) || []) if (e.number && e.airstamp && Date.parse(e.airstamp) < now) out[e.season] = Math.max(out[e.season] || 0, e.number);
  return out;
}

export async function lookup(i, q) {
  const base = q || i.n, name = bare(base).replace(/^Cole[cç][aã]o\s+/i, ''), year = yearOf(base), r = { img: '' };
  if (tvdb.token) try { r.img = await fromTvdb(i, q); } catch (e) { if (e.message === '401') tvdb.token = ''; }
  const W = ways(name, year), film = i.c === 'F', look = async b => b && (b.img || b.en && await poster('en', b.en) || b.pt && await poster('pt', b.pt)) || '';
  if (film) {
    let near = null; if (!r.img) { near = await wiki(name, year, 'filme'); if (near.sure) r.img = near.img; }
    for (const f of [data, intro]) for (const [n, y] of W) if (!r.img) r.img = await look(await f(n, y, true));
    r.img ||= near?.img || (await wiki(name, year, 'film', 'en')).img;
    return r;
  }
  let s = await maze(q || i.z || base, year, !!i.z || !!q), w = null, b = null;
  if (!s) {
    let en = await original(name);
    if (!en) { w = await wiki(name, year, 'série'); en = w.en; }
    if (en) s = await maze(en, year || (en.match(/\((\d{4})/) || [])[1]);
  }
  for (const f of [data, intro]) for (const [n, y] of W) if (!s && !(b && r.img)) {
    const z = await f(n, y, false); if (!z) continue; b ||= z;
    if (/^tt\d+$/.test(z.imdb || '')) s = await get('https://api.tvmaze.com/lookup/shows?imdb=' + z.imdb);
    if (!s && (z.name || z.en)) s = await maze(z.name || z.en, y);
    if (!s && !r.img) r.img = await look(z);
  }
  if (s) {
    r.tv = { id: s.id, n: s.name, a: s.type === 'Animation' ? 1 : 0, s: await seasons(s) };
    r.img ||= https(s.image?.medium);
  }
  if (!r.img) r.img = await look(b) || (w || await wiki(name, year, 'série')).img;
  return r;
}
export { nap, get };
