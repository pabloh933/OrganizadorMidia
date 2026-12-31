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
  let img = '', en = '', bi = 1.4, be = 1.4;
  for (const p of Object.values(j?.query?.pages || {})) {
    const t = p.thumbnail, same = nm(p.title) === nm(name), y = yearOf(p.title), own = !!t?.source.includes(`/wikipedia/${l}/`);
    const s = (same ? 5 : 0) + (own ? 2 : 0) - p.index * .5 + (y && year ? (y === year ? 3 : -4) : 0) - (nums(p.title) !== nums(name) ? 4 : 0);
    if (t && t.height >= t.width * 1.15 && (own || same) && s > bi) { bi = s; img = https(t.source); }
    const e = p.langlinks?.[0]?.['*'];
    if (e && same && s > be) { be = s; en = e; }
  }
  return { img, en };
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
  if (i.c === 'F') {
    if (!r.img) r.img = (await wiki(name, year, 'filme')).img || (await wiki(name, year, 'film', 'en')).img;
    return r;
  }
  let s = await maze(q || i.z || base, year, !!i.z || !!q), w = null;
  if (!s) {
    let en = await original(name);
    if (!en) { w = await wiki(name, year, 'série'); en = w.en; }
    if (en) s = await maze(en, year || (en.match(/\((\d{4})/) || [])[1]);
  }
  if (s) {
    r.tv = { id: s.id, n: s.name, a: s.type === 'Animation' ? 1 : 0, s: await seasons(s) };
    r.img ||= https(s.image?.medium);
  }
  if (!r.img) r.img = (w || await wiki(name, year, 'série')).img;
  return r;
}
export { nap, get };
