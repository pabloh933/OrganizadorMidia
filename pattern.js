// Modelo dos nomes: "{nome} ({ano}) - {qualidade} - {formato}" vira "Death Note (2006) - 1080p - H265".
export const BASE = {
  D: '{nome} ({ano}) - {qualidade} - {formato}', S: '{nome} ({ano})', F: '{nome} ({ano})',
  T: '{temporada}', E: '{nome} ({ano}) - {episodio} - {titulo}', M: '{nome} ({ano})',
};
export const NEED = { D: 'nome', S: 'nome', F: 'nome', T: 'temporada', E: 'episodio', M: 'nome' };
export const WORDS = { H265: ['H265', 'H264'], 'H.265': ['H.265', 'H.264'], HEVC: ['HEVC', 'AVC'], x265: ['x265', 'x264'] };

const ORIGIN = [[/\bamzn\b/i, 'AMZN'], [/\bhmax\b/i, 'HMAX'], [/\bdsnp\b|\bdnsp\b/i, 'DSNP'], [/\bnf\b|\bnetflix\b/i, 'NF'], [/\bglbo\b/i, 'GLBO'], [/\bblu-?ray\b|\bb[rd]-?rip\b/i, 'BluRay'], [/\bweb[-_. ]?dl\b/i, 'WEB-DL'], [/\bweb[-_. ]?rip\b/i, 'WEBRip'], [/\bdvd(?:-?rip)?\b/i, 'DVD'], [/\bhdtv\b|\btv-?rip\b|[-–[]\s*TV\]?(?:\.\w+)?$/i, 'TV']];
const originOf = t => (ORIGIN.find(([r]) => r.test(t)) || [])[1] || '';
export const split = n => { const m = n.match(/^(.*\S)\s*\((\d{4}(?:\s?-\s?\d{4})?)\)$/); return m ? [m[1], m[2]] : [n, '']; };

// Valores que aparecem em pelo menos 10% dos arquivos, do menor para o maior.
function shares(files, at) {
  const n = new Map(); let all = 0;
  for (const e of files) if (e[at]) { n.set(e[at], (n.get(e[at]) || 0) + 1); all++; }
  return [...n].filter(x => x[1] >= all * .1).map(x => x[0]).sort((a, b) => a - b);
}
// raw é o nome atual, de onde sai a origem (AMZN, BluRay...).
export function facts(files, name, raw, opt) {
  const [nome, ano] = split(name), w = WORDS[opt.fmt] || WORDS.H265;
  return {
    nome, ano, origem: originOf(raw),
    qualidade: shares(files, 3).map(q => q === 2160 && opt.k4 ? '4K' : q + 'p').join('-'),
    formato: shares(files, 2).map(c => c === 5 ? w[0] : c === 4 ? w[1] : c === 3 ? 'MPEG4' : '').filter(Boolean).reverse().join('-'),
  };
}

// Troca as peças pelos valores. Peça sem valor sai junto com o traço ou os parênteses dela.
export function fill(t, v) {
  return t.replace(/\{(\w+)\}/g, (_, k) => v[k] || '\0')
    .replace(/[([][\s\0,.–-]*\0[\s\0,.–-]*[)\]]/g, '\0')
    .replace(/\s*(?:[-–_,+]\s*)?\0/g, '\0').replace(/^\0+\s*(?:[-–_,+]\s*)?/, '').replace(/\0/g, '')
    .replace(/\s{2,}/g, ' ').replace(/^[\s\-–_,]+|[\s\-–_,]+$/g, '');
}
export const has = (t, k) => t.includes(`{${k}}`);
export const drop = (t, k) => fill(t, new Proxy({}, { get: (_, x) => x === k ? '' : `{${String(x)}}` }));
const ORDER = ['temporada', 'nome', 'ano', 'episodio', 'titulo', 'qualidade', 'formato', 'origem'];
export function add(t, k) {
  if (has(t, k)) return t;
  if (k === 'ano') return t.replace(/\{(nome|temporada)\}/, '{$1} ({ano})');
  const box = /\[\{/.test(t) && ORDER.indexOf(k) > 4, me = box ? ` [{${k}}]` : ` - {${k}}`;
  // entra antes da próxima peça da ordem de costume
  for (const n of ORDER.slice(ORDER.indexOf(k) + 1)) { const m = t.match(new RegExp(`\\s*(?:[-–]\\s*)?[[(]?\\{${n}\\}`)); if (m?.index > 0) return t.slice(0, m.index) + me + t.slice(m.index); }
  return t + me;
}
export const brackets = (t, on) => on ? t.replace(/\s*[-–]\s*\{(qualidade|formato|origem)\}/g, ' [{$1}]') : t.replace(/\s*\[\{(qualidade|formato|origem)\}\]/g, ' - {$1}');

// Que modelo a pasta já segue hoje? Devolve '' se sobrar algo que não dá para reconhecer.
export function guess(raw, name) {
  const b = split(name)[0], n = raw.normalize('NFC').trim();
  if (!n.toLowerCase().startsWith(b.toLowerCase())) return '';
  const rest = n.slice(b.length).replace(/\b(?:2160p?|1080p?|720p?|576p?|540p?|480p?|4k)\b/gi, '{qualidade}').replace(/\b(?:[hx]\.? ?26[45]|h256|hevc|avc)\b/gi, '{formato}').replace(/\b(?:19|20)\d\d\b/g, '{ano}').replace(/\b(?:amzn|hmax|dsnp|nf|web-?dl|web-?rip|blu-?ray|b[rd]-?rip|dvd(?:-?rip)?)\b/gi, '{origem}').replace(/\s+/g, ' ').trimEnd();
  if (/[a-zà-ú\d]/i.test(rest.replace(/\{\w+\}/g, '')) || /(\{\w+\}).*\1/.test(rest)) return '';
  return '{nome}' + (rest && !/^[\s([]/.test(rest) ? ' ' : '') + rest;
}
