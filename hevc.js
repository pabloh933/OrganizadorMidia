// Converte a imagem de um MKV de H.264 para H.265 na placa de vídeo, pelo próprio navegador.
// Só os quadros mudam: som, legendas, capítulos, fontes e nomes das faixas são copiados como estão.
import { EBML, SEG, SEEK, INFO, TRACKS, CLUSTER, CUES, bad, be, cat, el, elements, idAt, idb, kids, rd, sizeAt, uint } from './split.js';

const TAGS = 0x1254C367, VOID = 0xEC, CRC = 0xBF, ROOM = 300;
const small = v => { for (let n = 1; n < 8; n++) if (v < 2 ** (7 * n) - 1) { const o = be(v, n); o[0] |= 0x80 >> n - 1; return o; } return cat([[1], be(v, 7)]); };
const ascii = b => String.fromCharCode(...b).replace(/\0+$/, '');
const no = t => Object.assign(bad(t), { skip: true });
// alvo de cada formato de saída. avc só existe para os testes, porque nem todo computador grava H.265.
export const KIND = {
  hevc: { id: 'V_MPEGH/ISO/HEVC', codec: (w, h, fps, ten) => `hev1.${ten ? '2.4' : '1.6'}.L${w * h > 2.3e6 ? 153 : fps > 31 ? 123 : 120}.B0`, set: { hevc: { format: 'hevc' } }, q: n => ({ hevc: { quantizer: n } }) },
  avc: { id: 'V_MPEG4/ISO/AVC', codec: () => 'avc1.640028', set: { avc: { format: 'avc' } }, q: n => ({ avc: { quantizer: n } }) },
};
// Qualidade constante, como o RF do HandBrake: número menor, imagem melhor e arquivo maior. rate é o plano B, uma fração da taxa do original.
export const LEVEL = { alta: { q: 25, rate: .7 }, media: { q: 28, rate: .55 }, menor: { q: 31, rate: .4 } };

// O que o vídeo diz sobre si no começo do H.264: bits por cor, formato da cor e se é entrelaçado.
export function sps(c) {
  const n = uint(c, 6, 2), raw = c.subarray(8, 8 + n), b = []; for (let k = 0; k < raw.length; k++) { if (k > 1 && raw[k] === 3 && !raw[k - 1] && !raw[k - 2]) continue; b.push(raw[k]); }
  let p = 32; const bit = () => b[p >> 3] >> 7 - (p++ & 7) & 1, bits = k => { let v = 0; while (k--) v = v * 2 + bit(); return v; }, ue = () => { let z = 0; while (!bit() && z < 32) z++; return 2 ** z - 1 + bits(z); }, se = () => { const v = ue(); return v & 1 ? (v + 1) / 2 : -v / 2; };
  const profile = b[1], r = { profile, chroma: 1, depth: 8, flat: true }; ue();
  if ([100, 110, 122, 244, 44, 83, 86, 118, 128].includes(profile)) {
    r.chroma = ue(); if (r.chroma === 3) bit(); r.depth = 8 + ue(); ue(); bit();
    if (bit()) for (let i = 0; i < (r.chroma === 3 ? 12 : 8); i++) if (bit()) { let last = 8, next = 8; for (let j = 0; j < (i < 6 ? 16 : 64); j++) { if (next) next = (last + se() + 256) % 256; last = next || last; } }
  }
  ue(); const t = ue(); if (t === 0) ue(); else if (t === 1) { bit(); se(); se(); const k = ue(); for (let i = 0; i < k; i++) se(); }
  ue(); bit(); r.w = (ue() + 1) * 16; const h = ue() + 1; r.flat = !!bit(); r.h = h * 16 * (r.flat ? 1 : 2);
  if (!r.flat) bit(); bit(); if (bit()) for (let k = 0; k < 4; k++) ue();
  if (bit()) { if (bit() && bits(8) === 255) bits(32); if (bit()) bit(); if (bit()) { bits(3); r.full = bit(); if (bit()) r.colour = [bits(8), bits(8), bits(8)]; } }
  return r;
}

// Faixa de vídeo H.264 e o que é preciso para ler e regravar.
function video(b, d) {
  for (const k of kids(b, d)) {
    if (k.id !== 0xAE) continue; const v = { at: k, no: 0, uid: 0, pre: new Uint8Array(0), codec: '', priv: null, step: 0, type: 0, laced: false, crop: false, colour: false, dw: false };
    for (const x of kids(b, k.d, k.end)) {
      const D = b.subarray(x.d, x.end);
      if (x.id === 0xD7) v.no = uint(b, x.d, x.n); if (x.id === 0x73C5) v.uid = ascii(D); if (x.id === 0x83) v.type = uint(b, x.d, x.n); if (x.id === 0x86) v.codec = ascii(D); if (x.id === 0x63A2) v.priv = D; if (x.id === 0x23E383) v.step = uint(b, x.d, x.n);
      if (x.id === 0xE0) for (const y of kids(b, x.d, x.end)) { if (y.id === 0x9A && uint(b, y.d, y.n) === 1) v.laced = true; if (y.id === 0x55B0) v.colour = true; if (y.id === 0x54B0) v.dw = true; if (y.id === 0xB0) v.w = uint(b, y.d, y.n); if (y.id === 0xBA) v.h = uint(b, y.d, y.n); }
      // alguns arquivos guardam os primeiros bytes de cada quadro uma vez só, no cabeçalho
      if (x.id === 0x6D80) for (const e of kids(b, x.d, x.end)) if (e.id === 0x6240) for (const c of kids(b, e.d, e.end)) { if (c.id === 0x5035) throw no('o vídeo está protegido'); if (c.id === 0x5034) { let algo = 0, s = new Uint8Array(0); for (const y of kids(b, c.d, c.end)) { if (y.id === 0x4254) algo = uint(b, y.d, y.n); if (y.id === 0x4255) s = b.slice(y.d, y.end); } if (algo !== 3) throw no('o vídeo está compactado de um jeito que o site não abre'); v.pre = s; } }
    }
    if (v.type === 1 && !v.codec.includes('MJPEG')) return v;
  }
  throw no('não achei o vídeo dentro do arquivo');
}
const MATRIX = { bt709: 1, bt470bg: 5, smpte170m: 6, 'bt2020-ncl': 9, rgb: 0 }, TRANSFER = { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13, linear: 8 }, PRIM = { bt709: 1, bt470bg: 5, smpte170m: 6, bt2020: 9 };
// Cor gravada na faixa: a que o original declara ou, sem declaração, a que os programas supõem pelo tamanho. Assim o tom não muda.
const tone = (s, w, h) => (s.colour || [2, 2, 2]).map((x, k) => x && x !== 2 || k === 2 && x === 0 && s.colour ? x : w >= 1280 || h > 576 ? 1 : h === 576 && k !== 1 ? 5 : 6);
// Cabeçalho das faixas, só com a de vídeo trocada.
function tracks(b, d, v, kind, priv, look) {
  const DROP = [0x86, 0x63A2, 0x258688, 0x3A9697, 0x6D80, 0x6DE7, 0x6DF8, 0x55EE, 0x41E4, CRC, VOID], out = [];
  for (const k of kids(b, d)) {
    if (k.id === CRC || k.id === VOID) continue; if (k.at !== v.at.at) { out.push(b.subarray(k.at, k.end)); continue; }
    const L = [];
    for (const x of kids(b, k.d, k.end)) {
      if (DROP.includes(x.id)) continue; if (x.id !== 0xE0) { L.push(b.subarray(x.at, x.end)); continue; }
      const [prim, trans, matrix] = tone(v.sps, look.w, look.h), C = v.colour ? [] : [el(0x55B1, be(matrix, 1)), el(0x55B9, [v.sps.full ? 2 : 1]), el(0x55BA, be(trans, 1)), el(0x55BB, be(prim, 1))];
      L.push(el(0xE0, b.subarray(x.d, x.end), ...(!v.dw && look.dw !== look.w ? [el(0x54B0, be(look.dw, 4)), el(0x54BA, be(look.dh, 4))] : []), ...(C.length ? [el(0x55B0, ...C)] : [])));
    }
    out.push(el(0xAE, ...L, el(0x86, new TextEncoder().encode(kind.id)), el(0x63A2, priv)));
  }
  return el(TRACKS, ...out);
}
// As contas antigas da faixa de vídeo (taxa, tamanho) não valem mais, e o Jellyfin acreditaria nelas.
function tags(b, d, uid) {
  const out = [];
  for (const k of kids(b, d)) {
    if (k.id === CRC || k.id === VOID) continue; if (k.id !== 0x7373) { out.push(b.subarray(k.at, k.end)); continue; }
    const K = [...kids(b, k.d, k.end)], mine = K.some(x => x.id === 0x63C0 && [...kids(b, x.d, x.end)].some(y => y.id === 0x63C5 && ascii(b.subarray(y.d, y.end)) === uid)); if (!mine) { out.push(b.subarray(k.at, k.end)); continue; }
    const L = K.filter(x => x.id !== CRC && !(x.id === 0x67C8 && [...kids(b, x.d, x.end)].some(y => y.id === 0x45A3 && /^(BPS|NUMBER_OF_|_STATISTICS|ENCODER)/.test(ascii(b.subarray(y.d, y.end))))));
    if (L.some(x => x.id === 0x67C8)) out.push(el(0x7373, ...L.map(x => b.subarray(x.at, x.end))));
  }
  return out.length ? el(TAGS, ...out) : null;
}

// miniatura para conferir depois se a imagem gravada é a mesma
const TW = 48, TH = 27; let cv = null;
const thumb = f => { cv ||= new OffscreenCanvas(TW, TH).getContext('2d', { willReadFrequently: true }); cv.drawImage(f, 0, 0, TW, TH); return cv.getImageData(0, 0, TW, TH).data; };
const apart = (a, b) => { let s = 0; for (let k = 0; k < a.length; k++) if (k % 4 < 3) s += Math.abs(a[k] - b[k]); return s / (TW * TH * 3); };
const once = (t, ...names) => new Promise(ok => { const go = () => { for (const n of names) t.removeEventListener(n, go); ok(); }; for (const n of names) t.addEventListener(n, go); });

export async function able(kind = KIND.hevc) {
  if (!self.VideoEncoder || !self.VideoDecoder) return false;
  try { return (await VideoEncoder.isConfigSupported({ codec: kind.codec(1920, 1080, 24), width: 1920, height: 1080, bitrate: 3e6, framerate: 24, ...kind.set })).supported; } catch { return false; }
}

// w é o arquivo aberto para gravar. Devolve o que serve para conferir. Erros com skip são motivos para deixar o vídeo como está.
export async function convert(file, w, { level = LEVEL.media, kind = KIND.hevc, on, stop, limit = 1, lanes = 1 } = {}) {
  const h = await rd(file, 0, 4096), [i0, n0] = idAt(h, 0); if (i0 !== EBML) throw no('não é um MKV');
  const [s0, m0] = sizeAt(h, n0), e0 = n0 + m0 + s0, [i1, n1] = idAt(h, e0), [s1, m1] = sizeAt(h, e0 + n1); if (i1 !== SEG) throw no('a estrutura do arquivo é desconhecida');
  const seg = e0 + n1 + m1, end = s1 < 0 ? file.size : seg + s1; if (end > file.size + 1) throw no('o arquivo está incompleto');

  /* gravação em pedaços grandes, com a posição dentro do segmento para o índice */
  let parts = [], held = 0, pos = 0; const base = e0 + 12, where = [], cues = [];
  const flush = async () => { if (!held) return; const b = new Blob(parts); parts = []; held = 0; await w.write(b); };
  const put = async b => { parts.push(b); held += b.length; pos += b.length; if (held > 8e6) await flush(); };

  let v = null, track = null, scale = 1e6, conf = null, read_ = null, fail = null, priv = null, look = null, fed = 0, got = 0, made = 0, seen = -Infinity, ready = [], ten = false, wake = [];
  // O vídeo vai em trechos que começam em um quadro independente. Cada via tem o próprio leitor e gravador na placa,
  // e os trechos prontos voltam para a ordem antes de ir para o arquivo.
  const line = [], ways = [];
  const pre = [], late = [], queue = [], T = new Map(), marks = [], us = t => Math.round(t * scale / 1000);
  const ring = () => { const L = wake; wake = []; L.forEach(f => f()); }, quiet = () => new Promise(ok => wake.push(ok));
  const die = e => { fail ||= e.skip || e.mkv ? e : Object.assign(bad('a placa de vídeo recusou este vídeo'), { cause: e, gpu: true }); ring(); };
  let quant = true;

  async function begin() {
    for (const p of pre) if (p.id === INFO) for (const k of kids(p.b, p.d)) if (k.id === 0x2AD7B1) scale = uint(p.b, k.d, k.n);
    track = pre.find(p => p.id === TRACKS); if (!track) throw no('não achei o vídeo dentro do arquivo'); v = video(track.b, track.d);
    if (v.codec !== 'V_MPEG4/ISO/AVC' || !v.priv || v.priv.length < 12) throw no('o vídeo não está em H.264'); const s = v.sps = sps(v.priv);
    if (v.laced || !s.flat) throw no('a imagem é entrelaçada, e converter estragaria o movimento'); if (s.chroma !== 1 || s.depth > 10) throw no('o formato de cor não é aceito pela placa');
    ten = s.depth > 8; const fps = v.step ? Math.min(120, 1e9 / v.step) : 24, width = v.w, height = v.h, hex = k => v.priv[k].toString(16).padStart(2, '0');
    const [prim, trans, matrix] = tone(s, width, height), named = (o, n) => Object.keys(o).find(k => o[k] === n);
    // sem isto, o navegador marcaria todo vídeo antigo com a cor de alta definição
    const read = { colorSpace: { primaries: named(PRIM, prim), transfer: named(TRANSFER, trans), matrix: named(MATRIX, matrix), fullRange: !!s.full }, codec: `avc1.${hex(1)}${hex(2)}${hex(3)}`, description: v.priv.slice(), codedWidth: s.w, codedHeight: s.h };
    if (!(await VideoDecoder.isConfigSupported(read)).supported) throw no('este navegador não abre o vídeo');
    const mins = Math.max(.1, (dur() || 60) / 60), rate = file.size * 8 / (mins * 60);
    const best = { codec: kind.codec(width, height, fps, ten), width, height, framerate: fps, latencyMode: 'quality', hardwareAcceleration: kind === KIND.hevc ? 'prefer-hardware' : 'no-preference', ...kind.set };
    conf = { ...best, bitrateMode: 'quantizer' }; quant = (await VideoEncoder.isConfigSupported(conf).catch(() => ({}))).supported;
    if (!quant) { conf = { ...best, bitrateMode: 'variable', bitrate: Math.round(rate * level.rate) }; if (!(await VideoEncoder.isConfigSupported(conf)).supported) throw no('a placa de vídeo não grava este tamanho em H.265'); }
    read_ = read;
  }
  const same = (a, b) => a.length === b.length && a.every((x, k) => x === b[k]);
  function way() {
    const o = { seg: null, busy: false, lastKey: -Infinity };
    o.enc = new VideoEncoder({ error: die, output: (c, m) => {
      const D = m?.decoderConfig?.description, seg = o.seg; if (D) { const x = new Uint8Array(ArrayBuffer.isView(D) ? D.buffer.slice(D.byteOffset, D.byteOffset + D.byteLength) : D.slice(0)); if (!priv) priv = x; else if (!same(priv, x)) { die(Object.assign(bad('as vias da placa não combinaram'), { single: true })); return; } }
      const t = T.get(c.timestamp); if (t === undefined || t <= seg.last) { die(bad('os quadros saíram fora de ordem')); return; } T.delete(c.timestamp); seg.last = t; made++;
      const d = new Uint8Array(c.byteLength); c.copyTo(d); seg.out.push({ t, key: c.type === 'key', d }); ring();
    } }); o.enc.configure(conf);
    o.dec = new VideoDecoder({ error: die, output: f => {
      try {
        if (fail) return; const r = f.visibleRect;
        if (!look) look = { w: r.width, h: r.height, dw: f.displayWidth, dh: f.displayHeight };
        if (r.width !== v.w || r.height !== v.h) { die(no('a imagem muda de tamanho no meio do vídeo')); return; }
        const key = f.timestamp - o.lastKey >= 5e6; if (key) { o.lastKey = f.timestamp; if (!marks.some(m => Math.abs(m.us - f.timestamp) < 2e7)) marks.push({ us: f.timestamp, px: thumb(f) }); }
        got++; o.enc.encode(f, { keyFrame: key, ...(quant ? kind.q(Math.max(1, level.q - (key ? 3 : 0))) : {}) });
      } catch (e) { die(e); } finally { f.close(); }
    } }); o.dec.configure(read_); ways.push(o); return o;
  }
  async function run(o, seg) {
    o.busy = true; o.seg = seg; o.lastKey = -Infinity;
    try {
      while (!fail && !stop?.() && (!seg.full || seg.todo.length)) {
        if (!seg.todo.length) { await quiet(); continue; }
        o.dec.decode(new EncodedVideoChunk(seg.todo.shift())); ring();
        while (!fail && !stop?.() && (o.dec.decodeQueueSize > 30 || o.enc.encodeQueueSize > 12)) await once(o.dec.decodeQueueSize > 30 ? o.dec : o.enc, 'dequeue');
      }
      if (!fail && !stop?.()) { await o.dec.flush(); if (!fail) await o.enc.flush(); }
    } catch (e) { die(e); }
    seg.done = true; o.busy = false; deal(); ring();
  }
  // o próximo trecho sem dono vai para uma via livre
  function deal() { for (const seg of line) if (!seg.own && !fail) { const o = ways.find(w => !w.busy) || (ways.length < lanes ? way() : null); if (!o) return; seg.own = o; run(o, seg); } }
  function collect() { while (line.length) { const s = line[0]; if (s.out.length) { ready = ready.concat(s.out); s.out = []; seen = ready.at(-1).t; } if (!s.done) return; line.shift(); } }
  const idr = b => { const z = (v.priv[4] & 3) + 1; for (let p = 0; p + z < b.length;) { const n = uint(b, p, z), t = b[p + z] & 31; if (t === 5) return true; if (t === 1) return false; p += z + n; } return false; };
  const dur = () => { for (const p of pre) if (p.id === INFO) for (const k of kids(p.b, p.d)) if (k.id === 0x4489) { const x = new DataView(p.b.buffer, p.b.byteOffset + k.d); return (k.n === 8 ? x.getFloat64(0) : x.getFloat32(0)) * scale / 1e9; } return 0; };
  async function head() {
    await put(h.slice(0, e0)); await put(cat([idb(SEG), [1, 255, 255, 255, 255, 255, 255, 255]])); await put(new Uint8Array(ROOM));
    for (const p of pre) await item(p);
  }
  async function item(p) {
    let b = p.b; if (p.id === TRACKS) b = tracks(p.b, p.d, v, kind, priv, look); if (p.id === TAGS) b = tags(p.b, p.d, v.uid); if (!b) return;
    if (!where.some(x => x[0] === p.id)) where.push([p.id, pos - base]); await put(b.slice());
  }
  // grava os grupos cuja imagem já saiu inteira da placa. all: o vídeo acabou.
  async function drain(all) {
    collect();
    while (queue.length && (all || queue.length > 1 && seen >= queue[1].t)) {
      if (!priv) { if (!all) return; throw bad('a placa não devolveu o vídeo'); } if (!pos) await head();
      const c = queue.shift(), next = queue.length ? queue[0].t : Infinity, V = []; while (V.length < ready.length && ready[V.length].t < next && (ready[V.length].t - c.t <= 32767 || !queue.length)) V.push(ready[V.length]); ready = ready.slice(V.length);
      const L = []; let k = 0; const at = pos - base, frame = x => { const r = x.t - c.t; if (r > 32767 || r < -32768) throw bad('há um intervalo grande demais no vídeo'); if (x.key) cues.push([x.t, at]); const n = small(v.no); L.push([0xA3], small(n.length + 3 + x.d.length), n, be((r + 65536) % 65536, 2), [x.key ? 0x80 : 0], x.d); };
      for (const e of c.L) { while (k < V.length && V[k].t <= e.t) frame(V[k++]); L.push(e.b); } while (k < V.length) frame(V[k++]);
      if (L.length) { const body = cat([el(0xE7, be(c.t, 8)), ...L]); await put(cat([idb(CLUSTER), small(body.length), body])); }
      if (c.end > (end - seg) * .15 && pos > c.end * limit) throw Object.assign(no('não ficaria menor'), { vain: true });
    }
  }
  try {
    let read = seg;
    for await (const c of elements(file, seg, end)) {
      if (stop?.()) throw Error('parado'); if (fail) throw fail; read = c.pos + c.len;
      if (c.id !== CLUSTER) { if ([SEEK, CUES, VOID, CRC].includes(c.id)) continue; (v ? late : pre).push({ id: c.id, b: c.b.slice(), d: c.d }); continue; }
      if (!v) await begin();
      const q = { t: 0, L: [], end: read - seg }; let any = false;
      for (const k of kids(c.b, c.d)) {
        if (k.id === 0xE7) { q.t = uint(c.b, k.d, k.n); any = true; } if (k.id !== 0xA3 && k.id !== 0xA0) continue; if (!any) throw no('a estrutura do arquivo é desconhecida');
        let d = k.d, z = k.end, key = false; if (k.id === 0xA0) { let ref = false; d = -1; for (const x of kids(c.b, k.d, k.end)) { if (x.id === 0xA1) { d = x.d; z = x.end; } if (x.id === 0xFB) ref = true; } if (d < 0) continue; key = !ref; }
        const [n, l] = sizeAt(c.b, d), r = d + l; let rel = uint(c.b, r, 2); if (rel > 32767) rel -= 65536; const f = c.b[r + 2], t = q.t + rel;
        if (n !== v.no) { q.L.push({ t, b: c.b.slice(k.at, k.end) }); continue; }
        if (f & 6) throw no('os quadros estão agrupados de um jeito que o site não abre'); if (k.id === 0xA3) key = !!(f & 0x80);
        if (!fed && !key) continue; const s = us(t); if (T.has(s)) throw no('há quadros com o mesmo tempo'); T.set(s, t); fed++;
        const part = c.b.subarray(r + 3, z), body = v.pre.length ? cat([v.pre, part]) : part.slice();
        let seg = line.at(-1); if (!seg || seg.full || lanes > 1 && key && s - seg.from >= 2e7 && idr(body)) { if (seg) seg.full = true; seg = { from: s, todo: [], out: [], last: -Infinity, full: false, done: false, own: null }; line.push(seg); deal(); ring(); }
        seg.todo.push({ type: key ? 'key' : 'delta', timestamp: s, data: body });
        if (seg.todo.length % 8 === 1) ring();
        // lê só um pouco na frente das vias, para não encher a memória
        while (!fail && !stop?.() && (line.length > lanes + 1 || line.length === ways.length && seg.own && seg.todo.length > 60 && lanes === 1)) { ring(); await quiet(); collect(); }
        if (fail) throw fail; if (fed % 48 === 0) { on?.((c.pos + k.at - seg) / (end - seg), fed); if (stop?.()) throw Error('parado'); }
      }
      queue.push(q); await drain();
    }
    if (!v) throw no('não achei o vídeo dentro do arquivo'); if (end - read > 1 && file.size - read > 1) throw no('o arquivo está incompleto');
    if (line.length) line.at(-1).full = true; ring(); while (line.length && !fail && !stop?.()) { await quiet(); collect(); } if (fail) throw fail; if (stop?.()) throw Error('parado');
    // dois ou três quadros quebrados no começo ou no fim são comuns; mais do que isso é imagem perdida
    if (fed - made > Math.max(3, fed * .0002) || got !== made) throw no(`o navegador não conseguiu ler ${fed - made} quadros`);
    await drain(1);
    for (const p of late) await item(p);
    where.push([CUES, pos - base]); await put(el(CUES, ...cues.map(([t, p]) => el(0xBB, el(0xB3, be(t, 8)), el(0xB7, el(0xF7, be(v.no, 2)), el(0xF1, be(p, 8)))))));
    await flush(); const size = pos, seek = el(SEEK, ...where.map(([i, p]) => el(0x4DBB, el(0x53AB, idb(i)), el(0x53AC, be(p, 8))))), gap = ROOM - seek.length; if (gap < 2) throw bad('índice grande demais');
    const fill = new Uint8Array(gap); fill[0] = VOID; fill.set(gap < 100 ? [0x80 | gap - 2] : [0x40 | gap - 3 >> 8, gap - 3 & 255], 1);
    await w.write({ type: 'write', position: e0 + 4, data: cat([[1], be(size - base, 7), seek, fill]) });
    marks.sort((a, b) => a.us - b.us); return { size, frames: made, lost: fed - made, marks, quant, secs: us(seen) / 1e6, ten };
  } finally { fail ||= Error('fim'); ring(); for (const o of ways) for (const x of [o.dec, o.enc]) if (x.state !== 'closed') x.close(); }
}

// Abre o arquivo gravado com outro leitor e compara a imagem em vários pontos com a do original.
export async function verify(file, r, orig, on) {
  const M = await import('mediabunny'), open = f => new M.Input({ source: new M.BlobSource(f), formats: M.ALL_FORMATS }), a = open(orig), b = open(file);
  try {
    const [va, vb, A, B] = [await a.getPrimaryVideoTrack(), await b.getPrimaryVideoTrack(), await a.getAudioTracks(), await b.getAudioTracks()];
    if (file.size !== r.size || !vb || A.length !== B.length || va.displayWidth !== vb.displayWidth || va.displayHeight !== vb.displayHeight) throw bad('o vídeo gravado não confere com o original');
    const n = Math.min(8, r.marks.length), sink = new M.VideoSampleSink(vb); let worst = 0;
    for (let k = 0; k < n; k++) {
      const m = r.marks[Math.round(k * (r.marks.length - 1) / Math.max(1, n - 1))], s = await sink.getSample(m.us / 1e6 + .0005); if (!s || Math.abs(s.timestamp - m.us / 1e6) > .02) { s?.close(); throw bad('faltou um pedaço no vídeo gravado'); }
      const f = s.toVideoFrame(); try { worst = Math.max(worst, apart(thumb(f), m.px)); } finally { f.close(); s.close(); } on?.((k + 1) / n);
    }
    if (worst > 9) throw bad('a imagem gravada ficou diferente da original'); return worst;
  } finally { a.dispose?.(); b.dispose?.(); }
}
