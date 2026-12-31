// Mensagem do início: o texto que quem distribuiu gravou dentro do arquivo (o título interno) e que o VLC mostra nos primeiros segundos.
// Para tirar, só o lugar desse título vira um elemento vazio, que os programas pulam. O tamanho do arquivo não muda.
import { VIDEO, fold } from './names.js';
import { moov, part, vint } from './media.js';

// formatos que guardam um título dentro do arquivo
export const LABEL = /\.(mkv|webm|mp4|m4v|mov)$/i;
const SEG = 0x18538067, INFO = 0x1549A966, CLUSTER = 0x1F43B675, TITLE = 0x7BA9, CRC = 0xBF, NONE = { t: '', fix: [] };
const utf = b => new TextDecoder().decode(b).replace(/\0+$/, '').trim();

// Elementos de um MKV: [id, começo, começo dos dados, fim]. O fim pode passar do pedaço lido.
function* kids(b, i, e) {
  while (i < e) {
    let id, size, open, d; const at = i;
    try { [id, d] = vint(b, i, true); [size, d, open] = vint(b, d, false); } catch { return; }
    const end = open ? Infinity : d + size; yield [id, at, d, end]; i = end;
  }
}
const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc32 = b => { let c = 0xFFFFFFFF; for (const x of b) c = TABLE[(c ^ x) & 255] ^ c >>> 8; return (c ^ 0xFFFFFFFF) >>> 0; };
// elemento vazio que ocupa exatamente n bytes
const hole = n => { const v = new Uint8Array(n); v[0] = 0xEC; if (n - 2 < 127) v[1] = 0x80 | n - 2; else { v[1] = 0x40 | n - 3 >> 8; v[2] = n - 3 & 255; } return v; };

// null quer dizer que o pedaço lido acabou antes do título
export function mkvText(b) {
  for (const [id, , d] of kids(b, 0, b.length)) {
    if (id !== SEG) continue;
    for (const [c, , x, z] of kids(b, d, b.length)) {
      if (c === CLUSTER) return NONE; if (c !== INFO) continue;
      if (z > b.length) return null;
      const L = [...kids(b, x, z)], T = L.filter(k => k[0] === TITLE && k[3] - k[1] < 16000), t = T.map(k => utf(b.subarray(k[2], k[3]))).filter(Boolean).join(' / ');
      if (!t) return NONE;
      const fix = T.map(k => [k[1], hole(k[3] - k[1])]), s = L[0];
      // alguns arquivos trazem uma soma de conferência desse bloco: ela é refeita junto
      if (s[0] === CRC && s[3] - s[2] === 4) { const n = b.slice(s[3], z); for (const [p, v] of fix) n.set(v, p - s[3]); const v = new Uint8Array(4); new DataView(v.buffer).setUint32(0, crc32(n), true); fix.push([s[2], v]); }
      return { t, fix };
    }
    return null;
  }
  return NONE;
}
// Blocos de um MP4: [tipo, começo, começo dos dados, fim].
function* boxes(b, i, e) {
  const v = new DataView(b.buffer, b.byteOffset, b.length);
  while (i + 8 <= e) { const n = v.getUint32(i), t = String.fromCharCode(...b.subarray(i + 4, i + 8)); if (n < 8 || i + n > e) return; yield [t, i, i + 8, i + n]; i += n; }
}
// b é o índice inteiro do MP4, que começa na posição at do arquivo
export function mp4Text(b, at) {
  const T = [], fix = [], name = ([, i, d, e], apple) => {
    let t = ''; if (apple) { for (const [q, , x, z] of boxes(b, d, e)) if (q === 'data') t = utf(b.subarray(x + 8, z)); } else t = utf(b.subarray(d + 4, e));
    if (t) { T.push(t); fix.push([at + i + 4, new TextEncoder().encode('free')]); }
  };
  const meta = ([, , d, e]) => { const s = b[d + 4 + 4] >= 32 && b[d + 4 + 5] >= 32 && b[d + 4] === 0 ? d + 4 : d; for (const x of boxes(b, s, e)) if (x[0] === 'ilst') for (const y of boxes(b, x[2], x[3])) if (y[0] === '\xA9nam') name(y, true); };
  for (const x of boxes(b, 8, b.length)) {
    if (x[0] === 'meta') meta(x);
    if (x[0] === 'udta') for (const y of boxes(b, x[2], x[3])) { if (y[0] === 'meta') meta(y); if (y[0] === '\xA9nam') name(y, false); }
  }
  return T.length ? { t: T[0], fix } : NONE;
}
// Lê o texto e prepara a troca: fix são pares [posição, bytes novos].
export async function read(file) {
  const n = file.name.toLowerCase();
  if (/\.(mkv|webm)$/.test(n)) return mkvText(await part(file, 0, 65536)) || mkvText(await part(file, 0, 4 << 20)) || NONE;
  if (/\.(mp4|m4v|mov)$/.test(n)) { const m = await moov(file); return m ? mp4Text(m.b, m.at) : NONE; }
  return NONE;
}

// O título interno pode ser o nome do próprio episódio: esse fica. O resto é mensagem de quem distribuiu.
export const SITE = /https?:|www\.|\b[\w-]+\.(?:com|net|org|tv|ru|to|me|cc|la|info|site|online|xyz|club|vip|biz)\b|torrent|bludv|starck|comando|\brmz\b|encoder|uploader|release by/i;
const words = t => fold(t).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export function foreign(t, path) {
  if (!t) return false; if (SITE.test(t)) return true;
  const a = words(t.replace(/^\s*(?:s\d+\s*e\d+|\d+\s*x\s*\d+|e?\d+)\s*[-–.:]*\s*/i, '')), b = words(path.split('/').pop().replace(VIDEO, ''));
  return !a || !` ${b} `.includes(` ${a} `);
}
// mensagens iguais, a menos do número do episódio
export const kin = t => t.replace(/\d+/g, '#');

// amostras do arquivo inteiro, já com a troca aplicada quando fix vem preenchido
async function print(file, fix) {
  const all = []; for (let k = 0; k < 24; k++) { const o = Math.floor(Math.max(0, file.size - 65536) * k / 23), b = await part(file, o, o + 65536); for (const [p, v] of fix) for (let z = 0; z < v.length; z++) if (p + z >= o && p + z < o + b.length) b[p + z - o] = v[z]; all.push(b); }
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', await new Blob(all).arrayBuffer()))].join();
}
// Tira a mensagem pelo navegador. O Chrome trabalha em uma cópia e só troca no fim, então parar no meio não estraga o original.
export async function wipe(h) {
  const file = await h.getFile(), r = await read(file); if (!r.t) return false;
  const want = await print(file, r.fix), size = file.size, w = await h.createWritable({ keepExistingData: true });
  try { for (const [position, data] of r.fix) await w.write({ type: 'write', position, data }); await w.close(); } catch (e) { await w.abort().catch(() => {}); throw e; }
  const c = await h.getFile(); if (c.size !== size || (await read(c)).t || await print(c, []) !== want) throw Object.assign(Error('a gravação não conferiu, então parei: assista a este vídeo antes de seguir'), { said: true, halt: true });
  return true;
}
