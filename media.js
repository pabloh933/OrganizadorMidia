// Lê o começo de um vídeo e diz codec, resolução, duração e o título gravado dentro dele. Nada é decodificado nem alterado.
import { mkvText, mp4Text } from './intro.js';
const MKV = { 'V_MPEGH/ISO/HEVC': 5, 'V_MPEG4/ISO/AVC': 4, 'V_AV1': 6, 'V_VP9': 7, 'V_VP8': 8, 'V_MPEG2': 2, 'V_MPEG1': 2 };
const FOUR = { HVC1: 5, HEV1: 5, HEVC: 5, H265: 5, X265: 5, AVC1: 4, AVC3: 4, H264: 4, X264: 4, AV01: 6, VP09: 7, XVID: 3, DIVX: 3, DX50: 3, FMP4: 3, MP4V: 3, DIV3: 3, MP43: 3, MP42: 3 };
export const CODEC = { 5: 'H.265', 4: 'H.264', 3: 'MPEG-4 antigo', 2: 'MPEG-2', 6: 'AV1', 7: 'VP9', 8: 'VP8', 1: 'Outro', 0: 'Não lido' };

const res = (w, h) => w > 2600 ? 2160 : w > 1300 || h >= 1000 ? 1080 : w > 1000 || h >= 700 ? 720 : w ? 480 : 0;
const four = (b, i) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
const uint = (b, i, e) => { let v = 0; for (; i < e; i++) v = v * 256 + b[i]; return v; };

export function vint(b, i, id) {
  const f = b[i];
  if (!f) throw Error('ebml');
  const n = Math.clz32(f) - 23, top = (1 << (8 - n)) - 1;
  let v = id ? f : f & top, ones = !id && v === top;
  for (let k = 1; k < n; k++) { const x = b[i + k]; if (x === undefined) throw Error('fim'); v = v * 256 + x; if (x !== 255) ones = false; }
  return [v, i + n, ones];
}
function* els(b, i, e) {
  while (i < e) {
    let id, size, open;
    try { [id, i] = vint(b, i, true); [size, i, open] = vint(b, i, false); } catch { return; }
    const end = open ? e : i + size;
    yield [id, i, Math.min(end, e)];
    i = end;
  }
}
function mkv(b) {
  let codec = '', cc = '', w = 0, h = 0, dur = 0, scale = 1e6;
  for (const [a, i, e] of els(b, 0, b.length)) {
    if (a !== 0x18538067) continue;
    for (const [c, j, f] of els(b, i, e)) {
      if (c === 0x1549A966) for (const [d, x, y] of els(b, j, f)) {
        if (d === 0x2AD7B1) scale = uint(b, x, y);
        if (d === 0x4489 && (y - x === 4 || y - x === 8)) { const v = new DataView(b.buffer, b.byteOffset + x, y - x); dur = y - x === 4 ? v.getFloat32(0) : v.getFloat64(0); }
      }
      if (c === 0x1654AE6B) for (const [d, x, y] of els(b, j, f)) {
        if (d !== 0xAE) continue;
        let k = '', p = '', ww = 0, hh = 0;
        for (const [q, m, n] of els(b, x, y)) {
          if (q === 0x86) k = String.fromCharCode(...b.subarray(m, n)).replace(/\0/g, '');
          if (q === 0x63A2 && n - m >= 20) p = four(b, m + 16).toUpperCase();
          if (q === 0xE0) for (const [r, o, z] of els(b, m, n)) { if (r === 0xB0) ww = uint(b, o, z); if (r === 0xBA) hh = uint(b, o, z); }
        }
        if (k.startsWith('V_') && !codec && !k.includes('MJPEG')) { codec = k; cc = p; w = ww; h = hh; }
      }
    }
  }
  if (!codec) return null;
  const c = codec === 'V_MS/VFW/FOURCC' ? FOUR[cc] || 1 : MKV[codec] || (codec.startsWith('V_MPEG4') ? 3 : 1);
  return [c, res(w, h), dur * scale / 6e10];
}
const find = (b, tag, i = 0) => {
  const t = [...tag].map(c => c.charCodeAt(0));
  for (let k = b.indexOf(t[0], i); k >= 0; k = b.indexOf(t[0], k + 1)) if (b[k + 1] === t[1] && b[k + 2] === t[2] && b[k + 3] === t[3]) return k;
  return -1;
};
function mp4(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.length);
  let c = 0, w = 0, h = 0, dur = 0;
  for (let k = find(b, 'stsd'); k >= 0 && k + 48 < b.length; k = find(b, 'stsd', k + 4)) {
    const x = FOUR[four(b, k + 16).toUpperCase()];
    if (x) { c = x; w = v.getUint16(k + 44); h = v.getUint16(k + 46); break; }
  }
  const k = find(b, 'mvhd');
  if (k >= 0 && k + 36 < b.length) {
    const long = b[k + 4] === 1, ts = v.getUint32(k + (long ? 24 : 16)), d = long ? v.getUint32(k + 28) * 2 ** 32 + v.getUint32(k + 32) : v.getUint32(k + 20);
    if (ts) dur = d / ts / 60;
  }
  return c ? [c, res(w, h), dur] : null;
}
function avi(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.length), k = find(b, 'avih'), s = find(b, 'vids');
  if (k < 0 || s < 0) return null;
  return [FOUR[four(b, s + 4).toUpperCase()] || 1, res(v.getUint32(k + 40, true), v.getUint32(k + 44, true)), v.getUint32(k + 8, true) * v.getUint32(k + 24, true) / 6e7];
}
export const part = async (f, a, z) => new Uint8Array(await f.slice(a, z).arrayBuffer());
// Acha o índice de um MP4 pulando de bloco em bloco. Em filme longo ele fica no fim e pode ser grande.
export async function moov(f) {
  for (let p = 0, n = 0; p < f.size - 16 && n < 60; n++) {
    const b = await part(f, p, p + 16), v = new DataView(b.buffer), s = v.getUint32(0), size = s === 1 ? v.getUint32(8) * 2 ** 32 + v.getUint32(12) : s;
    if (four(b, 4) === 'moov') return { at: p, b: await part(f, p, p + Math.min(size || f.size, 24e6)) };
    if (size < 8) break; p += size;
  }
  return null;
}

export async function probe(file) {
  const n = file.name.toLowerCase();
  let r = null, t = '';
  if (/\.(mkv|webm)$/.test(n)) { let b = await part(file, 0, 262144); r = mkv(b) || mkv(b = await part(file, 0, 4 << 20)); t = mkvText(b)?.t; }
  else if (/\.(mp4|m4v|mov)$/.test(n)) { const m = await moov(file); r = m && mp4(m.b) || mp4(await part(file, 0, 1 << 20)) || mp4(await part(file, Math.max(0, file.size - (6 << 20)), file.size)); t = m ? mp4Text(m.b, m.at).t : ''; }
  else if (n.endsWith('.avi')) r = avi(await part(file, 0, 65536));
  else return [1, 0, 0, ''];
  return r ? [r[0], r[1], Math.round(r[2]) || 0, t] : [0, 0, 0, t];
}

// Impressão digital por amostras: três trechos de 64 KB do meio do arquivo.
// O começo fica de fora porque a mesma cópia pode ter só o cabeçalho diferente.
// Para conferir uma cópia, n pede mais trechos, e aí entram o começo e o fim.
export async function sample(file, n = 0) {
  const at = n ? Array.from({ length: n }, (_, k) => Math.floor(Math.max(0, file.size - 65536) * k / (n - 1))) : [1, 2, 3].map(k => Math.floor(file.size * k / 4)), L = [];
  for (const o of at) L.push(await part(file, o, o + 65536));
  const all = new Uint8Array(L.reduce((a, x) => a + x.length, 0)); let z = 0; for (const x of L) { all.set(x, z); z += x.length; }
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', all))].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
}

// Faixas de som e legenda. Só para MKV e WebM; nos outros o player usa a biblioteca.
export async function tracks(file) {
  const read = b => {
    const T = [];
    for (const [a, i, e] of els(b, 0, b.length)) if (a === 0x18538067) for (const [c, j, f] of els(b, i, e)) if (c === 0x1654AE6B) for (const [d, x, y] of els(b, j, f)) {
      if (d !== 0xAE) continue;
      const t = { type: 0, codec: '', lang: '', name: '', ch: 0 }, str = (m, n) => new TextDecoder().decode(b.subarray(m, n)).replace(/\0/g, '');
      for (const [q, m, n] of els(b, x, y)) {
        if (q === 0x83) t.type = b[m]; else if (q === 0x86) t.codec = str(m, n); else if (q === 0x22B59C) t.lang ||= str(m, n); else if (q === 0x22B59D) t.lang = str(m, n); else if (q === 0x536E) t.name = str(m, n);
        else if (q === 0xE1) for (const [r, o, z] of els(b, m, n)) if (r === 0x9F) t.ch = uint(b, o, z);
      }
      T.push(t);
    }
    return T;
  };
  let T = read(await part(file, 0, 262144));
  if (!T.length) T = read(await part(file, 0, 4 << 20));
  return { audio: T.filter(t => t.type === 2), subs: T.filter(t => t.type === 17) };
}
