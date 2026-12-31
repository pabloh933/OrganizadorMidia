// Nomes de episódio em português: acha os que estão em inglês e busca o título oficial.
import { nm, episodeOf, epTitle } from './names.js';
import { from } from './tree.js';
import { get, tvdb } from './online.js';

const EN = new Set('the of and to in is my for with you your what who how on at from it its be are was this that when where why not dont dog day night boy girl man men old new big little house world time life love king queen one two three out up down back off over under his her their our we he she they an all best bad good first last great lost dead or by like can cant wont get got go goes going home school party christmas halloween war power return returns revenge attack'.split(' '));
const PT = new Set('o os as de do da dos das e em um uma para com nao que no na nos nas por ao aos se seu sua seus suas meu minha mais ou como quem qual quando parte episodio dia noite vida casa mundo menino menina homem mulher novo nova velho grande amor rei rainha natal amigo amigos contra volta sem ate pelo pela eu voce ele ela foi'.split(' '));
export function lang(t) {
  let e = 0, p = /[ãõçáéíóúâêô]/i.test(t) ? 2 : 0;
  for (const w of nm(t).split(' ')) { if (EN.has(w)) e++; if (PT.has(w)) p++; }
  return e > p ? 'en' : p > e ? 'pt' : '?';
}
const key = t => nm(t).replace(/ /g, '');
export const tidy = t => t.replace(/web-?dl$/i, '').trim();
const both = t => { const m = t.match(/^(.+?)\s*\(([^()]{3,})\)$/); return m && lang(m[1]) !== 'pt' && !/^[A-ZÀ-Ú\d\s-]+$/.test(m[2]) && !/^(parte|part|vers[aã]o|som|leg|dub)/i.test(m[2]) ? m : null; };

// Episódios que parecem estar em inglês. pt vem preenchido quando o português já está no próprio nome.
export function english(i, R = {}) {
  if (i.c === 'F') return [];
  const L = [], n = { en: 0, pt: 0, '?': 0 }; let two = 0;
  for (const e of i.files) {
    const src = from(i, e), q = episodeOf(e[0]); if (!q || R[src]?.t) continue;
    const t = tidy(epTitle(q.t)); if (!t || /^(epis[oó]dio|episode|cap[ií]tulo)?\s*\d*$/i.test(t)) continue;
    const l = lang(t.replace(/\s*\([^()]*\)$/, '')), m = both(t); n[l]++; if (m) two++; L.push({ src, e, q, t, l, m });
  }
  const pair = two > 4 && two > L.length * .3, much = n.en > 2 && n.en > n.pt * 2;
  return L.filter(x => pair && x.m || x.l === 'en' || much && x.l === '?').map(x => ({ ...x, pt: pair && x.m ? x.m[2] : '', by: pair && x.m ? 'no próprio nome' : '' }));
}

/* ---------- dicionário inglês para português ---------- */
function put(D, a, b, by) {
  a = a.trim(); b = b.trim(); const k = key(a); if (!k || !b || D.has(k)) return;
  D.set(k, { pt: b, by });
  const x = a.split(/\s*\/\s*/), y = b.split(/\s*\/\s*/); if (x.length > 1 && x.length === y.length) x.forEach((s, n) => put(D, s, y[n], by));
}
const lines = cell => {
  const d = cell.cloneNode(true); d.querySelectorAll('sup,style,.reference').forEach(x => x.remove()); d.querySelectorAll('br').forEach(x => x.replaceWith('\n'));
  return d.textContent.replace(/\[[^\]]*\]/g, '').replace(/(["”])\s*(["“])/g, '$1\n$2').replace(/(["”])\s+(?=[A-ZÀ-Ú¿¡])/g, '$1\n').split('\n')
    .map(t => t.replace(/["“”«»]/g, '').replace(/\s*\((?:tema|br|brasil)\b[^)]*\)\s*$/i, '').replace(/\s+/g, ' ').trim()).filter(t => t.length > 1 && /[a-zà-ú]/i.test(t) && !/\(pt\)$|^\d{1,2} de /i.test(t));
};
export function harvest(doc, D, by) {
  for (const tb of doc.querySelectorAll('table')) {
    const pairs = [], head = [...tb.rows].find(r => r.querySelectorAll('th').length > 1), H = head ? [...head.cells].map(x => nm(x.textContent)) : [];
    const o = H.findIndex(x => /original|ingles/.test(x) && !/exibicao|estreia|transmissao|data/.test(x)), p = H.findIndex((x, n) => n !== o && /portugues|brasil|^titulo/.test(x));
    for (const r of tb.rows) {
      const C = [...r.cells]; if (C.length < 2 || C.length > 14) continue;
      const L = C.slice(0, 6).map(lines), two = L.find(x => x.length > 1 && x.length < 5 && x.every(t => t.length < 130));
      if (two) pairs.push([two[0], two[1]]);
      else if (o >= 0 && p >= 0 && L[o]?.length === 1 && L[p]?.length === 1) pairs.push([L[o][0], L[p][0]]);
      else for (const x of L) if (x.length === 1) { const m = both(x[0]); if (m && lang(m[2]) === 'pt') pairs.push([m[1], m[2]]); }
    }
    // cada tabela segue uma ordem só: inglês primeiro ou português primeiro
    let v = 0; for (const [a, b] of pairs) v += (lang(a) === 'en') + (lang(b) === 'pt') - (lang(a) === 'pt') - (lang(b) === 'en');
    if (v) for (const [a, b] of pairs) if (v > 0) put(D, a, b, by); else put(D, b, a, by);
  }
}
const near = (a, b) => { // distância de edição, só para nomes quase iguais
  const m = Math.floor(a.length * .12); if (!m || Math.abs(a.length - b.length) > m) return false;
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; if (Math.min(...p) > m) return false; }
  return p[b.length] <= m;
};
const one = (D, t) => { const k = key(t); if (!k) return null; if (D.has(k)) return D.get(k); if (k.length > 8) for (const [q, v] of D) if (near(k, q)) return v; return null; };
// Um arquivo pode ter duas ou três histórias, separadas por "+" ou com os nomes grudados.
// glue = false ignora nomes grudados, que em muitos títulos são só um nome com maiúscula no meio (McMansion).
export const pieces = (t, glue = true) => { const a = t.split(/\s+\+\s+|\s*;\s*|\s+\/\s+/).filter(Boolean); if (a.length > 1) return a; if (!glue) return [t]; const g = [...t.matchAll(/[a-z!?.](?=[A-Z\d])/g)].map(m => m.index + 1).filter(n => n > 2 && t.length - n > 2); return g.length === 1 ? [t.slice(0, g[0]), t.slice(g[0])] : [t]; };
export function match(D, t, show = '') {
  const strip = x => { const y = x.replace(/^\d{1,3}\s+(?=\D)/, ''); return show && nm(y).startsWith(nm(show) + ' ') ? y.slice(show.length).replace(/^[\s:–-]+/, '') : y; };
  const note = (t.match(/\s*\((?:CENSURADO|LEG|LEGENDADO|DUB|PARTE \d)\)$/i) || [''])[0], core = strip(t.slice(0, t.length - note.length));
  const hit = one(D, core); if (hit) return { pt: hit.pt.replace(/\s*\/\s*/g, ' + ') + note, by: hit.by };
  const join = L => { const F = L.map(x => one(D, strip(x))); return F.every(Boolean) ? { pt: F.map(x => x.pt).join(' + ') + note, by: F[0].by } : null; };
  const P = core.split(/\s+\+\s+|\s*;\s*|\s+\/\s+/).filter(Boolean); if (P.length > 1) { const r = join(P); if (r) return r; }
  for (const m of core.matchAll(/[^\s](?=[A-Z\d])/g)) { const r = join([core.slice(0, m.index + 1), core.slice(m.index + 1)]); if (r) return r; }
  return null;
}

/* ---------- fontes ---------- */
const W = q => get('https://pt.wikipedia.org/w/api.php?format=json&origin=*&' + new URLSearchParams(q));
const bare = t => t.replace(/\s*\([^)]*\)/g, '').trim();
async function fromWiki(i, D, ok) {
  const names = [...new Set([i.tv?.n, i.z, i.n].filter(Boolean).map(bare))], seen = new Set(), queue = [];
  const fits = t => names.some(n => { const w = nm(n).split(' ').filter(x => x.length > 2), x = nm(t); return w.length && w.filter(y => x.includes(y)).length >= Math.ceil(w.length * .7); });
  // o artigo principal leva ao nome original, que é o usado nas listas
  const a = await W({ action: 'query', redirects: 1, titles: names.join('|'), prop: 'langlinks', lllang: 'en' });
  for (const p of Object.values(a?.query?.pages || {})) if (p.missing === undefined) { queue.push(p.title); if (!names.includes(bare(p.title))) names.push(bare(p.title)); }
  for (const n of names.slice(0, 4)) for (const s of ['lista de episódios ', '']) for (const x of (await W({ action: 'query', list: 'search', srsearch: s + n + (s ? '' : ' temporada'), srlimit: 6 }))?.query?.search || []) if (fits(x.title)) queue.push(x.title);
  const order = [...new Set(queue)].sort((x, y) => /^lista de/i.test(y) - /^lista de/i.test(x)).slice(0, 14);
  for (const t of order) {
    if (seen.has(t)) continue; seen.add(t);
    const j = await W({ action: 'parse', page: t, prop: 'text', redirects: 1 }); if (!j?.parse) continue;
    harvest(new DOMParser().parseFromString(j.parse.text['*'], 'text/html'), D, 'Wikipédia'); if (ok()) return;
  }
}
async function fromTvdb(i, D) {
  const A = { headers: { Authorization: 'Bearer ' + tvdb.token } }, V = 'https://api4.thetvdb.com/v4/';
  let id = '';
  for (const n of [...new Set([i.tv?.n, i.z, i.n].filter(Boolean).map(bare))]) { const L = (await get(`${V}search?type=series&limit=8&query=${encodeURIComponent(n)}`, A))?.data || [], s = L.find(d => [d.name, ...Object.values(d.translations || {}), ...(d.aliases || [])].filter(Boolean).some(x => nm(x) === nm(n))); if (s) { id = s.tvdb_id; break; } }
  if (!id) return;
  const list = async l => { const M = new Map(); for (let p = 0; p < 6; p++) { const r = await get(`${V}series/${id}/episodes/official/${l}?page=${p}`, A), E = r?.data?.episodes || []; for (const e of E) if (e.name) M.set(e.id, e.name); if (!r?.links?.next || !E.length) break; } return M; };
  const en = await list('eng'); if (!en.size) return;
  for (const l of ['pt', 'por']) { const M = await list(l); for (const [k, v] of M) if (en.has(k)) put(D, en.get(k), v, 'TheTVDB'); }
}
// Preenche os títulos que faltam. Devolve quantos foram achados.
export async function find(i, L, on) {
  const D = new Map(), left = () => L.filter(x => !x.pt), fit = () => { for (const x of left()) { const r = match(D, x.t, i.n); if (r && key(r.pt) !== key(x.t)) { x.pt = r.pt; x.by = r.by; } } return !left().length; };
  const err = [];
  if (tvdb.token) { on('Procurando no TheTVDB…'); try { await fromTvdb(i, D); fit(); } catch (e) { if (e.message === '401') tvdb.token = ''; err.push('TheTVDB'); } }
  if (left().length) { on('Procurando na Wikipédia…'); try { await fromWiki(i, D, fit); fit(); } catch { err.push('Wikipédia'); } }
  return err;
}

/* ---------- tradução automática do navegador ---------- */
export const canTranslate = () => 'Translator' in self;
export async function translate(L, on) {
  const o = { sourceLanguage: 'en', targetLanguage: 'pt' };
  if (await Translator.availability(o) === 'unavailable') throw Error('sem tradutor');
  const T = await Translator.create({ ...o, monitor: m => m.addEventListener('downloadprogress', e => on(`Baixando o tradutor do navegador: ${Math.round(e.loaded * 100)}%`)) });
  let n = 0; for (const x of L) { on(`Traduzindo: ${++n} de ${L.length}`); const P = []; for (const s of pieces(x.t)) P.push((await T.translate(s)).trim().replace(/\.$/, '')); x.pt = P.join(' + '); x.by = 'automático'; }
}
