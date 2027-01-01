// Explica em frases o que o plano vai fazer na pasta.
import { seasonOfFolder } from './names.js';
import { REVIEW, DUPS, aside } from './tree.js';
import { isSub } from './clean.js';

const base = p => p.split('/').pop(), dirOf = p => p.slice(0, Math.max(0, p.lastIndexOf('/')));
const num = (n, one, many) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`;
const names = L => L.length > 5 ? `${L.slice(0, 4).join(', ')} e mais ${L.length - 4}` : L.length > 1 ? `${L.slice(0, -1).join(', ')} e ${L.at(-1)}` : L[0];
const byName = (a, b) => a.localeCompare(b, 'pt', { numeric: true });

// Espaço em MB: quanto os vídeos de M ocupam hoje e quanto vai para Duplicatas e para revisar, que é o que dá para economizar.
export function space(M) {
  const r = { now: 0, dup: 0, rev: 0 };
  for (const [, to, e] of M) if (e[2] >= 0) { r.now += e[1]; if (aside(to) === DUPS) r.dup += e[1]; else if (aside(to)) r.rev += e[1]; }
  return { ...r, out: r.dup + r.rev };
}

// M é a lista de moves(). whole diz se M traz o título inteiro ou só uma subpasta.
// Devolve {n, titles, old, lines: [{t: frase, a: antes, b: depois}]}.
export function describe(M, whole = true) {
  const ren = [], swap = [], enter = [], twins = [], dup = [], rev = [], revSub = [], other = [], T = new Map(), lines = [], titles = new Set();
  const still = new Map(); let subs = 0, n = 0, vids = 0;
  const say = (t, a = '', b = '') => lines.push({ t, a, b });
  for (const m of M) {
    const [src, to, e, i, twin, home] = m, vid = e[2] >= 0;
    if (vid) vids++;
    if (src !== to) { n++; if (i) titles.add(i); }
    if (to !== src && aside(to) === DUPS) { dup.push(m); continue; }
    if (to !== src && aside(to)) { (vid ? rev : isSub(src) ? revSub : other).push(m); continue; }
    if (!vid) { if (src !== to && isSub(src)) subs++; continue; }
    const a = i.loose ? '' : dirOf(src.slice(i.id.length + 1)), b = home && to.startsWith(home + '/') ? dirOf(to.slice(home.length + 1)) : a, x = T.get(i) || T.set(i, { home: home || i.id, was: new Set(), will: new Set() }).get(i);
    if (!i.loose) x.was.add(a); x.will.add(b);
    if (src === to) { still.set(i, (still.get(i) || 0) + 1); continue; }
    if (base(src) !== base(to)) ren.push(m);
    if (twin) twins.push(m);
    const sa = seasonOfFolder(a + '/x'), sb = seasonOfFolder(b + '/x');
    if (sb && sa && sa !== sb) swap.push([m, a, b]); else if (sb && !sa && !i.loose) enter.push([m, a, b]);
  }

  // a pasta do título
  const box = [], going = [], fresh = [], season = [], made = [];
  for (const [i, x] of T) {
    if (i.loose) { if (x.home !== i.id) fresh.push(x.home); }
    else if (x.home !== i.id) { if (base(x.home) !== base(i.id)) box.push([base(i.id), base(x.home)]); if (dirOf(x.home) !== dirOf(i.id)) going.push([dirOf(i.id) || 'pasta principal', dirOf(x.home), i]); }
    for (const b of [...x.will].sort(byName)) if (b && !x.was.has(b)) { const s = seasonOfFolder(b + '/x'), a = s && [...x.was].find(w => seasonOfFolder(w + '/x') === s && !/convert/i.test(w)); if (a) season.push([a, b]); else made.push(b); }
  }
  const one = titles.size < 2;
  if (whole) {
    if (!T.size && rev.length && rev.length === vids) say(one ? `Os vídeos do título vão para uma pasta "${REVIEW}", dentro da pasta em que estão.` : `${num(titles.size, 'título vai', 'títulos vão')} para uma pasta "${REVIEW}", dentro da própria pasta.`);
    if (fresh.length) say(one ? 'Cria uma pasta para o título e coloca o vídeo dentro.' : `Cria pasta para ${num(fresh.length, 'filme solto', 'filmes soltos')}.`, '', one ? fresh[0] : '');
    if (box.length) say(one ? 'A pasta do título muda de nome.' : `${num(box.length, 'pasta de título muda', 'pastas de títulos mudam')} de nome.`, ...box[0]);
    if (going.length) say(one ? `O título vai de "${going[0][0]}" para "${going[0][1]}".` : `${num(going.length, 'título muda', 'títulos mudam')} de categoria.`, ...(one ? [] : [`${going[0][0]}/${base(going[0][2].id)}`, going[0][1]]));
  }
  if (season.length) say(season.length === 1 ? 'A pasta da temporada muda de nome.' : `${season.length.toLocaleString('pt-BR')} pastas de temporada mudam de nome.`, ...season[0]);
  if (made.length) say(made.length === 1 ? (one ? `Cria a subpasta "${made[0]}".` : 'Cria 1 subpasta.') : one ? `Cria ${made.length} subpastas: ${names(made)}.` : `Cria ${made.length.toLocaleString('pt-BR')} subpastas de temporada.`);
  if (enter.length) say(`${num(enter.length, 'episódio entra', 'episódios entram')} na pasta da temporada certa.`, enter[0][1] || 'fora de temporada', enter[0][2]);
  if (swap.length) say(`${num(swap.length, 'episódio muda', 'episódios mudam')} de temporada.`, `${swap[0][1]}/${base(swap[0][0][0])}`, swap[0][2]);
  if (ren.length) say(`${num(ren.length, 'vídeo muda', 'vídeos mudam')} de nome.`, base(ren[0][0]), base(ren[0][1]));
  if (twins.length) say(`${num(twins.length, 'vídeo é outra versão', 'vídeos são outra versão')} de um episódio. As duas ficam, com nomes diferentes.`);
  if (subs) say(`${num(subs, 'legenda acompanha o vídeo dela', 'legendas acompanham os vídeos delas')}.`);
  if (dup.length) say(`${num(dup.length, 'duplicata vai', 'duplicatas vão')} para a pasta "${DUPS}".`);
  if (rev.length && (T.size || !whole || rev.length !== vids)) say(`${num(rev.length, 'vídeo vai', 'vídeos vão')} para "${REVIEW}".`, '', one ? base(rev[0][0]) : '');
  if (revSub.length) say(`${num(revSub.length, 'legenda sem vídeo vai', 'legendas sem vídeo vão')} para "${REVIEW}".`);
  if (other.length) say(`${num(other.length, 'arquivo que não é vídeo vai', 'arquivos que não são vídeo vão')} para "${REVIEW}".`, '', base(other[0][0]));
  const same = [...titles].reduce((a, i) => a + (still.get(i) || 0), 0);
  if (same) say(`${num(same, 'vídeo já está certo e não muda', 'vídeos já estão certos e não mudam')}.`);
  return { n, titles, old: box.length + going.length > 0, lines };
}
