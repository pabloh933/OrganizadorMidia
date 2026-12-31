// Regras de nome: limpar títulos, achar temporada e episódio, descobrir a categoria da pasta.
export const nm = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export const yearOf = t => (t.match(/\((?:[^)]*?)(\d{4})\)/) || [])[1];
export const VIDEO = /\.(mkv|mp4|m4v|avi|mov|wmv|ts|webm|mpg|mpeg)$/i;

export function catOf(folder) {
  const n = nm(folder);
  if (/desenho|anime|cartoon|animac|infantil|kids/.test(n)) return 'D';
  if (/filme|movie|cinema/.test(n)) return 'F';
  if (/serie|\btv\b|shows?\b|novela/.test(n)) return 'S';
  return '';
}

// O Chrome esconde dos sites, e se recusa a criar, nomes com estes sinais. Vale para cada pasta do caminho.
const SIGN = /[?*"<>|:\\\p{Cc}\p{Cf}\p{Noncharacter_Code_Point}]|^\.?[\s~]|^\.\.|[\s.~]$/u, TAKEN = /^(?:con|prn|aux|nul|clock\$|com[1-9]|lpt[1-9])(?:\.|$)|^(?:desktop\.ini|thumbs\.db)$|\.(?:lnk|url|scf)$/i;
export const barred = p => p.split('/').some(n => SIGN.test(n) || TAKEN.test(n));
// nome provisório de uma mudança que parou no meio, colchete que ficou aberto depois de cortar as etiquetas, e a origem que o próprio site põe no fim do nome
const HALF = /\s*\((?:organizando|convertendo)\)|\s*\((?:sem intro|trocando)\)\.tmp/gi, OPEN = /\s*[[({][^\])}]*$/, MADE = /\s+[-–]\s+(?:AMZN|HMAX|DSNP|NF|GLBO|TV|DVD|BluRay|WEB-DL|WEBRip)\s*$|\s*\[(?:AMZN|HMAX|DSNP|NF|GLBO|TV|DVD|BluRay|WEB-DL|WEBRip)\]\s*$/;

const CUT = /[\s([{-]+(?:s\d{2}(?:e\d+)?|\d{4}-\d{4}|(?:480|720|1080|2160)|\d{3,4}p|4k|web-?dl|web-?rip|b[rd]-?rip|blu-?ray|hdr\w*|hdtv|x26[45]|h[ .]?26[45]|h256|hevc|avc|mpeg4|dual|dublado|legendado|nacional|fullscreen|imax|repack|remux|finalizado|codificar|vers[aã]o estendida|www|\[?torrent\w*|dvd-?rip|tvrip)(?![a-zà-ú])/i;

// Pelo Windows, os sinais que o Mac gravou no nome (" * : < > ? \ | e espaço ou ponto no fim) chegam como caracteres de uso privado, de U+F020 a U+F029.
// Aqui eles voltam a ser o sinal, para sair do nome novo como os outros.
const SIGNS = '"*:<>?\\| .';
export const plain = t => t.replace(/[\uf001-\uf07f]/g, c => SIGNS[c.charCodeAt(0) - 0xf020] ?? '');

export function cleanName(raw) {
  let s = plain(raw).replace(VIDEO, '').replace(HALF, '').replace(MADE, '');
  if (!s.includes(' ') || (s.match(/\./g) || []).length > 3) s = s.replace(/[._]+/g, ' ');
  s = s.replace(/_/g, ' ').normalize('NFC');
  const group = /cole[cç][aã]o|trilogia|saga|franquia|quadrilogia/i.test(s);
  const max = new Date().getFullYear() + 1;
  const years = [...s.matchAll(/(?<!\d|\d[-–])(19|20)\d{2}(?!\d|p| ?[-–] ?\d{4}(?!\d|p))/gi)].filter(m => m.index > 0 && +m[0] <= max);
  const cut = s.search(CUT);
  const inside = years.filter(m => /[([]/.test(s[m.index - 1] || ''));
  const y = group ? null : (inside[0] || years.at(-1));
  let end = s.length;
  if (cut > 0) end = cut;
  if (y && y.index < end) end = y.index;
  let n = s.slice(0, end).replace(OPEN, '').replace(/[\s([{\-–,.]+$/, '').replace(/^[\s\-–.]+/, '').replace(/\s{2,}/g, ' ').replace(/[\/\\:*?"<>|]/g, '').trim();
  if (!n) n = s.trim() || raw;
  return y ? `${n} (${y[0]})` : n;
}

export function seasonOfFolder(path) {
  const dirs = path.split('/').slice(0, -1).reverse();
  for (const d of dirs) {
    const m = d.match(/(\d{1,2})\s*[ªaº]?\s*temporada/i) || d.match(/temporada\s*(\d{1,2})/i) || d.match(/season\s*(\d{1,2})/i) || d.match(/^s(\d{1,2})\b/i);
    if (m) return +m[1];
  }
  return 0;
}

// Nome da pasta de uma temporada, em um destes jeitos: "1 Temporada", "Temporada 01" ou "Season 01". O Jellyfin entende os três.
export const seasonDir = (kind, n) => ['Temporada', 'Season'].includes(kind) ? `${kind} ${String(n).padStart(2, '0')}` : `${n} Temporada`;

// Para buscar sem depender de acento nem de maiúsculas.
export const fold = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Devolve {s, e:[números], own} ou null. own=true quando a temporada está no próprio nome do arquivo.
export function episodeOf(path) {
  const file = path.split('/').pop();
  let m = file.match(/(?:^|[^a-z])[ST](\d{1,4})[\s._-]*EP?\.?(\d{1,4})([a-d](?![a-z]))?(.*)$/i);
  if (!m) m = file.match(/(?:^|[^\d])(\d{1,2})x(\d{1,3})(?!\d)([a-d](?![a-z]))?(.*)$/i);
  if (m) {
    const e = [+m[2]], r = m[4].match(/^(?:\s*[-_+&]?\s*E|[-_+&])(\d{2,3})(?!\d|p)/i);
    if (r && +r[1] > e[0] && +r[1] <= e[0] + 4) for (let k = e[0] + 1; k <= +r[1]; k++) e.push(k);
    return { s: +m[1], e, own: true, l: (m[3] || '').toLowerCase(), t: m[4] };
  }
  m = file.match(/^S(\d{1,2})[\s._-]+(\d{1,3})(?=[\s._-])(.*)$/i);
  if (m) return { s: +m[1], e: [+m[2]], own: true, l: '', t: m[3] };
  const s = seasonOfFolder(path), k = file.match(/^(\d{1,3})(?=[\s._-])/);
  return s && k ? { s, e: [+k[1]], own: false, l: '', t: file.slice(k[1].length) } : null;
}

// Título do episódio, sem etiquetas de qualidade: "S01E05 - O Resgate 1080p.mkv" vira "O Resgate".
export function epTitle(rest) {
  let t = plain(rest).replace(VIDEO, '').replace(HALF, '').replace(MADE, '').replace(/^\s*(?:[-_+&]\s*)?E?\d{2,3}(?!\d|p)/i, x => /e/i.test(x) || /^\s*[-_+&]\d/.test(x) ? '' : x);
  if ((t.match(/[._]/g) || []).length > 1 && (t.match(/ /g) || []).length < 2) t = t.replace(/[._]+/g, ' ');
  t = ' ' + t.trim();
  const c = t.search(CUT);
  if (c >= 0) t = t.slice(0, c).replace(OPEN, '');
  // "(2)" sozinho não é título: é a marca de outra versão
  return safe(t.replace(/\[[^\]]*\]|\((?:19|20)\d{2}\)/g, ' ').replace(/^[\s\-–:.,_]+|[\s\-–:,_([{]+$/g, '')).replace(/^\(\d{1,2}\)$/, '');
}
export const safe = t => { const n = plain(t).normalize('NFC').replace(/[\t\r\n]/g, ' ').replace(/[?*"<>|\p{Cc}\p{Cf}\p{Noncharacter_Code_Point}]/gu, '').replace(/[\\/:]/g, ' ').replace(/\s{2,}/g, ' ').replace(/^[\s.~]+|[\s.~]+$/g, ''); return TAKEN.test(n) ? '_' + n : n; };
// o mesmo caminho, só com as partes que o Chrome recusa corrigidas
export const legal = p => p.split('/').map(n => barred(n) || plain(n) !== n ? safe(n) || '_' : n).join('/');
