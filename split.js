// Corta um MKV em partes sem converter: copia os blocos de vídeo, som e legenda e refaz só o cabeçalho e o índice.
// Cada parte termina no ponto pedido e começa no quadro-chave anterior a ele, para não perder nada.
export const EBML = 0x1A45DFA3, SEG = 0x18538067, SEEK = 0x114D9B74, INFO = 0x1549A966, TRACKS = 0x1654AE6B, CLUSTER = 0x1F43B675, CUES = 0x1C53BB6B, ATT = 0x1941A469, CHAP = 0x1043A770;
export const bad = t => Object.assign(Error(t), { mkv: true });
export const rd = async (f, a, b) => new Uint8Array(await f.slice(a, Math.min(b, f.size)).arrayBuffer());
export const uint = (b, o, n) => { let v = 0; for (let k = 0; k < n; k++) v = v * 256 + b[o + k]; return v; };
export function idAt(b, o) { const f = b[o], n = f & 0x80 ? 1 : f & 0x40 ? 2 : f & 0x20 ? 3 : f & 0x10 ? 4 : 0; if (!n || o + n > b.length) throw bad('estrutura desconhecida'); return [uint(b, o, n), n]; }
export function sizeAt(b, o) {
  const f = b[o]; let n = 1, m = 0x80; while (n <= 8 && !(f & m)) { n++; m >>= 1; } if (n > 8 || o + n > b.length) throw bad('estrutura desconhecida');
  let v = f & (m - 1), all = v === m - 1; for (let k = 1; k < n; k++) { v = v * 256 + b[o + k]; all &&= b[o + k] === 255; } return [all ? -1 : v, n];
}
export function* kids(b, o = 0, end = b.length) { while (o < end) { const [i, n] = idAt(b, o), [s, m] = sizeAt(b, o + n), d = o + n + m; if (s < 0) throw bad('tamanho desconhecido'); yield { id: i, at: o, d, end: d + s, n: s }; o = d + s; } }

/* escrever */
export const cat = L => { const o = new Uint8Array(L.reduce((a, x) => a + x.length, 0)); let p = 0; for (const x of L) { o.set(x, p); p += x.length; } return o; };
export const be = (v, n) => { const o = new Uint8Array(n); for (let k = n - 1; k >= 0; k--) { o[k] = v % 256; v = Math.floor(v / 256); } return o; };
export const idb = i => be(i, i > 0xFFFFFF ? 4 : i > 0xFFFF ? 3 : i > 0xFF ? 2 : 1);
const sz = v => { const o = be(v, 8); o[0] = 1; return o; };
export const el = (i, ...L) => { const p = cat(L); return cat([idb(i), sz(p.length), p]); };
const f64 = v => { const o = new Uint8Array(8); new DataView(o.buffer).setFloat64(0, v); return o; };

/* ler elementos inteiros em sequência, em pedaços grandes, porque a pasta pode estar na rede */
export async function* elements(f, from, to, step = 8e6) {
  let pos = from, buf = new Uint8Array(0);
  const fill = async need => { if (buf.length < need) { const more = await rd(f, pos + buf.length, Math.min(to, pos + Math.max(need, step))); buf = buf.length ? cat([buf, more]) : more; } };
  while (pos < to - 1) {
    await fill(Math.min(16, to - pos));
    const [i, n] = idAt(buf, 0), [s, m] = sizeAt(buf, n); if (s < 0) throw bad('tamanho desconhecido');
    const len = n + m + s; if (pos + len > to) return;
    await fill(len); if (buf.length < len) return;
    yield { id: i, b: buf.subarray(0, len), d: n + m, pos, len }; buf = buf.subarray(len); pos += len;
  }
}
function parse(c) { // blocos de um cluster
  const L = []; let ts = 0;
  for (const k of kids(c.b, c.d)) {
    if (k.id === 0xE7) ts = uint(c.b, k.d, k.n);
    if (k.id !== 0xA3 && k.id !== 0xA0) continue;
    let d = k.d, key = false, end = k.end;
    if (k.id === 0xA0) { let ref = false, ok = false; for (const x of kids(c.b, k.d, k.end)) { if (x.id === 0xA1) { d = x.d; end = x.end; ok = true; } if (x.id === 0xFB) ref = true; } if (!ok) continue; key = !ref; }
    const [t, tl] = sizeAt(c.b, d), r = d + tl; let rel = uint(c.b, r, 2); if (rel > 32767) rel -= 65536;
    if (k.id === 0xA3) key = !!(c.b[r + 2] & 0x80);
    L.push({ at: k.at, end: k.end, r, track: t, abs: ts + rel, key, size: end - r - 3 });
  }
  return { ts, L };
}
function rebuild(c, L, base) { // cluster novo só com os blocos escolhidos
  const ts = Math.max(0, parse(c).ts - base), out = [el(0xE7, be(ts, 8))];
  for (const k of L) { const b = c.b.slice(k.at, k.end), rel = k.abs - base - ts; if (rel < -32768 || rel > 32767) throw bad('tempo fora do limite'); b.set(be((rel + 65536) % 65536, 2), k.r - k.at); out.push(b); }
  return el(CLUSTER, ...out);
}
function shift(c, base) { // cluster inteiro, só com o tempo corrigido. O tamanho não muda.
  const b = c.b;
  if (c.id !== CLUSTER) { b[0] = 0xEC; if (c.len >= 9) b.set(sz(c.len - 9), 1); else b[1] = 0x80 | (c.len - 2); return b; }
  for (const k of kids(b, c.d)) { if (k.id === 0xE7) { const t = uint(b, k.d, k.n) - base; if (t < 0) throw bad('blocos fora de ordem'); b.set(be(t, k.n), k.d); break; } if (k.id === 0xBF || k.id === 0xA7) b[k.at] = 0xEC; else if (k.id !== 0xAB && k.id !== 0xEC) break; }
  return b;
}

export async function open(file) {
  const h = await rd(file, 0, 4096), [i0, n0] = idAt(h, 0); if (i0 !== EBML) throw bad('não é MKV');
  const [s0, m0] = sizeAt(h, n0), e0 = n0 + m0 + s0, [i1, n1] = idAt(h, e0); if (i1 !== SEG) throw bad('estrutura desconhecida');
  const [s1, m1] = sizeAt(h, e0 + n1), seg = e0 + n1 + m1, stop = s1 < 0 ? file.size : Math.min(file.size, seg + s1);
  const m = { file, ebml: h.slice(0, e0), seg, stop, scale: 1e6, dur: 0, chapters: [], cues: [], att: null, tracks: null, info: null, first: 0, video: 0, kinds: new Map() }, at = new Map();
  const load = async (id, pos, d, end) => {
    if (id === ATT) { m.att = [pos, end]; return; }
    if (![SEEK, INFO, TRACKS, CUES, CHAP].includes(id)) return;
    const b = await rd(file, pos, end); at.delete(id);
    if (id === SEEK) for (const k of kids(b, d)) if (k.id === 0x4DBB) { let i = 0, p = 0; for (const x of kids(b, k.d, k.end)) { if (x.id === 0x53AB) i = uint(b, x.d, x.n); if (x.id === 0x53AC) p = uint(b, x.d, x.n); } at.set(i, seg + p); }
    if (id === INFO) { m.info = b.slice(d); for (const k of kids(b, d)) { if (k.id === 0x2AD7B1) m.scale = uint(b, k.d, k.n); if (k.id === 0x4489) m.dur = k.n === 8 ? new DataView(b.buffer, b.byteOffset + k.d).getFloat64(0) : new DataView(b.buffer, b.byteOffset + k.d).getFloat32(0); } }
    if (id === TRACKS) { m.tracks = b; for (const k of kids(b, d)) if (k.id === 0xAE) { let n = 0, t = 0; for (const x of kids(b, k.d, k.end)) { if (x.id === 0xD7) n = uint(b, x.d, x.n); if (x.id === 0x83) t = uint(b, x.d, x.n); } m.kinds.set(n, t); if (t === 1 && !m.video) m.video = n; } }
    if (id === CHAP) for (const e of kids(b, d)) if (e.id === 0x45B9) for (const k of kids(b, e.d, e.end)) if (k.id === 0xB6) for (const x of kids(b, k.d, k.end)) if (x.id === 0x91) m.chapters.push(uint(b, x.d, x.n) / 1e9);
    if (id === CUES) for (const k of kids(b, d)) if (k.id === 0xBB) { let t = 0; const P = []; for (const x of kids(b, k.d, k.end)) { if (x.id === 0xB3) t = uint(b, x.d, x.n); if (x.id === 0xB7) { let q = 0, p = -1; for (const y of kids(b, x.d, x.end)) { if (y.id === 0xF7) q = uint(b, y.d, y.n); if (y.id === 0xF1) p = uint(b, y.d, y.n); } P.push([q, p]); } } for (const [q, p] of P) if (q === m.video && p >= 0) m.cues.push({ t, pos: seg + p }); }
  };
  const head = async p => { const b = await rd(file, p, p + 16), [i, n] = idAt(b, 0), [s, q] = sizeAt(b, n); return { i, d: n + q, end: s < 0 ? -1 : p + n + q + s }; };
  for (let p = seg; p < stop - 2;) { const x = await head(p); if (x.i === CLUSTER) { m.first = p; break; } if (x.end < 0) throw bad('tamanho desconhecido'); await load(x.i, p, x.d, x.end); p = x.end; }
  if (!m.first || !m.tracks || !m.info || !m.video) throw bad('não achei o vídeo dentro do arquivo');
  // o índice do começo pode estar velho: só vale a posição onde o elemento está de verdade
  for (const [i, p] of [...at]) { let ok = false; try { ok = p > m.first && p < stop && (await head(p)).i === i; } catch { /* posição errada */ } if (!ok) at.delete(i); }
  const late = [...at.values()];
  for (const id of [CUES, CHAP, ATT]) if (at.has(id) && at.get(id) > m.first && at.get(id) < stop) { const p = at.get(id); try { const x = await head(p); if (x.i === id) await load(id, p, x.d, x.end); } catch { /* sem esse trecho */ } }
  m.cues = m.cues.filter(c => c.pos >= m.first && c.pos < stop).sort((a, b) => a.t - b.t);
  const lastCue = m.cues.length ? Math.max(...m.cues.map(c => c.pos)) : m.first;
  m.end = Math.min(stop, ...late.filter(p => p > lastCue));
  if (!m.cues.length) { let pos = -1; for await (const c of elements(file, m.first, m.end)) if (c.id === CLUSTER) for (const k of parse(c).L) if (k.track === m.video && k.key && pos !== c.pos) { m.cues.push({ t: k.abs, pos: c.pos }); pos = c.pos; } }
  if (!m.cues.length) throw bad('não achei os quadros-chave');
  m.sec = t => t * m.scale / 1e9; m.tick = s => Math.round(s * 1e9 / m.scale);
  m.keys = m.cues.map(c => m.sec(c.t));
  // sem duração no cabeçalho, vale o último quadro
  if (!(m.dur > 0)) m.dur = m.tick(await last(m)) + m.tick(.04);
  m.seconds = m.sec(m.dur); return m;
}
// Segundo do último quadro de vídeo que está mesmo no arquivo. Serve para saber se ele está inteiro.
export async function last(m) {
  let t = 0; const from = m.cues.reduce((a, c) => Math.max(a, c.pos), m.first);
  for await (const c of elements(m.file, from, m.end)) if (c.id === CLUSTER) for (const k of parse(c).L) if (k.track === m.video) t = Math.max(t, k.abs);
  return m.sec(t);
}
export const startOf = (m, t) => { let k = m.keys[0]; for (const x of m.keys) { if (x > t + .02) break; k = x; } return k; };

// Trechos calmos (tela parada ou preta) entre a e b segundos: quadros muito pequenos em sequência.
export async function pauses(m, a, b, on) {
  const cue = s => [...m.cues].reverse().find(c => c.t <= m.tick(s)) || m.cues[0], from = cue(a).pos, last = m.tick(b), V = [], A = [], sound = [...m.kinds].find(k => k[1] === 2)?.[0];
  for await (const c of elements(m.file, from, m.end)) { if (c.id !== CLUSTER) continue; const p = parse(c); if (p.ts > last) break; for (const k of p.L) if (k.track === m.video) V.push([k.abs, k.size]); else if (k.track === sound) A.push([k.abs, k.size]); on?.((m.sec(p.ts) - a) / (b - a)); }
  V.sort((x, y) => x[0] - y[0]); const mid = L => L.map(x => x[1]).sort((x, y) => x - y)[L.length >> 1] || 1, mv = mid(V), ma = mid(A), low = Math.max(90, mv * .12), out = [];
  for (let i = 0; i < V.length;) {
    if (V[i][1] > low) { i++; continue; }
    let j = i, miss = 0, sum = 0; while (j < V.length && (V[j][1] <= low || miss < 1 && V[j + 1]?.[1] <= low && V[j][1] < mv)) { if (V[j][1] > low) miss++; sum += V[j][1]; j++; }
    const s = m.sec(V[i][0]), e = m.sec((V[j] || V[j - 1])[0]);
    if (e - s >= .15) { const w = A.filter(x => x[0] >= V[i][0] && x[0] <= V[j - 1][0]), hush = w.length ? w.reduce((q, x) => q + x[1], 0) / w.length / ma : 1; out.push({ from: s, to: e, len: e - s, hush, thin: sum / (j - i) / mv }); }
    i = j;
  }
  return out;
}

// cuts em segundos. Devolve as partes, prontas para gravar.
// leads: em que tempo cada parte começa no arquivo novo, quando elas vão ser emendadas.
export async function plan(m, cuts, leads = []) {
  const T = [...cuts].sort((a, b) => a - b).map(m.tick), out = [], cueAt = t => [...m.cues].reverse().find(c => c.t <= t + m.tick(.02)) || m.cues[0], sec1 = m.tick(1);
  for (let j = 0; j <= T.length; j++) {
    const s = j ? cueAt(T[j - 1]) : null, end = j < T.length ? T[j] : null, base = s ? s.t : 0, zero = base - (leads[j] || 0); let top = 0; const headC = [], tailC = [], cues = [];
    let a = m.first, b = m.end, at = 0;
    if (s) {
      let hit = false; a = s.pos;
      for await (const c of elements(m.file, s.pos, m.end, 2e6)) {
        if (c.id !== CLUSTER) { a = c.pos + c.len; continue; }
        const p = parse(c); if (hit && p.ts >= base + sec1) { a = c.pos; break; }
        const L = p.L.filter(k => { if (k.track === m.video && !hit) { if (!(k.key && k.abs === base)) return false; hit = true; } return k.abs >= base; });
        a = c.pos + c.len; if (!L.length) { if (p.ts > base + sec1 * 20) throw bad('não achei o quadro do corte'); continue; }
        const x = rebuild(c, L, zero); if (L.some(k => k.track === m.video && k.key)) cues.push([L.find(k => k.track === m.video && k.key).abs - zero, at]); headC.push(x); at += x.length;
      }
      if (!hit) throw bad('não achei o quadro do corte');
    }
    if (end !== null) {
      const e = cueAt(end), C = []; b = e.pos; if (b < a) throw bad('partes curtas demais');
      for await (const c of elements(m.file, e.pos, m.end, 4e6)) { if (c.id !== CLUSTER) continue; const p = parse(c); if (p.ts > end + sec1) break; C.push([c, p.L]); }
      // o vídeo vai até o último quadro exibido antes do corte, na ordem em que é decodificado
      let lastV = -1, n = 0; for (const [, L] of C) for (const k of L) { k.n = n++; if (k.track === m.video && k.abs < end) lastV = k.n; }
      for (const [, L] of C) for (const k of L) if (k.track === m.video && k.n <= lastV) top = Math.max(top, k.abs - zero);
      let z = 0; for (const [c, L] of C) { const K = L.filter(k => k.track === m.video ? k.n <= lastV : k.abs < end); if (!K.length) continue; const x = rebuild(c, K, zero), v = K.find(k => k.track === m.video && k.key); if (v) cues.push([v.abs - zero, at + (b - a) + z]); tailC.push(x); z += x.length; }
    }
    for (const c of m.cues) if (c.pos >= a && c.pos < b) cues.push([c.t - zero, at + c.pos - a]);
    cues.sort((x, y) => x[0] - y[0]);
    const dur = (end ?? m.dur) - base, body = at + (b - a) + tailC.reduce((q, x) => q + x.length, 0);
    out.push({ m, base, zero, top, cues, dur, a, b, headC, tailC, head: header(m, dur, cues), size: 0, from: m.sec(base), to: m.sec(end ?? m.dur), seconds: m.sec(dur), body });
    const p = out.at(-1); p.size = p.head.reduce((q, x) => q + (x.length ?? x.size), 0) + body; p.head[1] = cat([idb(SEG), sz(p.size - m.ebml.length - 12)]);
  }
  return out;
}
// Tira o trecho entre a e b segundos e emenda o resto, sem converter. O que vem depois recomeça no quadro-chave de b.
export async function without(m, a, b) {
  const cut0 = a > .3, cut1 = b < m.seconds - .5; if (!cut0 && !cut1) throw bad('não sobraria nada do vídeo');
  if (cut0 && cut1 && startOf(m, b) <= a) throw bad('o trecho é curto demais para tirar sem converter');
  if (!cut0) { const p = (await plan(m, [b]))[1]; return { ...p, joint: 0, next: p.from }; }
  if (!cut1) return { ...(await plan(m, [a]))[0], joint: null };
  // alguns quadros são gravados antes de aparecer e passam um pouco de a: a emenda espera por eles
  const p = (await plan(m, [a]))[0], D = Math.max(m.tick(a), p.top + m.tick(.042)), q = (await plan(m, [b], [0, D]))[1], dur = D + q.dur, cues = [...p.cues, ...q.cues.map(([t, o]) => [t, o + p.body])], body = p.body + q.body, head = header(m, dur, cues), size = head.reduce((n, x) => n + (x.length ?? x.size), 0) + body;
  head[1] = cat([idb(SEG), sz(size - m.ebml.length - 12)]); return { m, list: [p, q], head, size, seconds: m.sec(dur), joint: m.sec(D), next: q.from };
}
function header(m, dur, cues) {
  const DROP = [0x4489, 0x73A4, 0x7384, 0x3CB923, 0x3C83AB, 0x3EB923, 0x3E83BB, 0x4444, 0x6924, 0x7BA9, 0xBF, 0xEC];
  const info = el(INFO, ...[...kids(m.info)].filter(k => !DROP.includes(k.id)).map(k => m.info.subarray(k.at, k.end)), el(0x4489, f64(dur)));
  const att = m.att ? m.file.slice(m.att[0], m.att[1]) : null, al = att ? att.size : 0, seek = L => el(SEEK, ...L.map(([i, p]) => el(0x4DBB, el(0x53AB, idb(i)), el(0x53AC, be(p, 8)))));
  const names = [INFO, TRACKS, ...(att ? [ATT] : []), CUES], sl = seek(names.map(i => [i, 0])).length, pos = [sl, sl + info.length, ...(att ? [sl + info.length + m.tracks.length] : []), sl + info.length + m.tracks.length + al];
  const index = o => el(CUES, ...cues.map(([t, p]) => el(0xBB, el(0xB3, be(t, 8)), el(0xB7, el(0xF7, be(m.video, 2)), el(0xF1, be(p + o, 8)))))), first = pos.at(-1) + index(0).length;
  return [m.ebml, new Uint8Array(12), seek(names.map((i, n) => [i, pos[n]])), info, m.tracks, ...(att ? [att] : []), index(first)];
}
// Grava uma parte. sink.write recebe os pedaços em ordem.
export async function save(p, sink, on, stop) {
  let n = 0; const put = async b => { if (stop?.()) throw Error('parado'); await sink.write(b); n += b.length ?? b.size; on?.(n / p.size); };
  for (const h of p.head) await put(h);
  for (const q of p.list || [p]) { for (const c of q.headC) await put(c); for await (const c of elements(q.m.file, q.a, q.b)) await put(shift(c, q.zero)); for (const c of q.tailC) await put(c); }
  if (n !== p.size) throw bad('o arquivo de origem mudou durante a cópia');
}
