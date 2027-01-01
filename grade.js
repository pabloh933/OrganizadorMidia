// Nível de compressão que o vídeo usa de verdade: lê o cabeçalho de alguns quadros, em pontos espalhados, sem tocar o vídeo.
// Cada quadro diz quanto detalhe foi jogado fora (QP: quanto maior, mais perda). Só H.264 e H.265.

/* ---------- leitor de bits ---------- */
// tira os bytes 03 que o formato põe no meio dos dados. Só o começo interessa.
function clean(d, from, max = 600) { const o = []; for (let i = from, z = 0; i < d.length && o.length < max; i++) { if (z >= 2 && d[i] === 3) { z = 0; continue; } o.push(d[i]); z = d[i] ? 0 : z + 1; } return o; }
function bits(a) {
  let p = 0; const b = () => { if (p >= a.length * 8) throw Error('fim'); const v = a[p >> 3] >> (7 - (p & 7)) & 1; p++; return v; }, u = n => { let v = 0; while (n--) v = v * 2 + b(); return v; };
  const ue = () => { let n = 0; while (!b()) if (++n > 32) throw Error('bits'); return 2 ** n - 1 + u(n); }, se = () => { const v = ue(); return v & 1 ? (v + 1) / 2 : -v / 2; }; return { b, u, ue, se };
}
const lg = n => Math.ceil(Math.log2(n));

/* ---------- H.264 ---------- */
function sps4(a) {
  const r = bits(a), pr = r.u(8); r.u(16); const id = r.ue(), o = { chroma: 1, sep: 0 };
  if ([100, 110, 122, 244, 44, 83, 86, 118, 128, 138, 139, 134, 135].includes(pr)) { o.chroma = r.ue(); if (o.chroma === 3) o.sep = r.b(); r.ue(); r.ue(); r.b(); if (r.b()) for (let i = 0; i < (o.chroma !== 3 ? 8 : 12); i++) if (r.b()) { let last = 8, next = 8; for (let j = 0; j < (i < 6 ? 16 : 64); j++) { if (next) next = (last + r.se() + 256) % 256; last = next || last; } } }
  o.fn = r.ue() + 4; o.poc = r.ue(); if (o.poc === 0) o.lsb = r.ue() + 4; else if (o.poc === 1) { o.zero = r.b(); r.se(); r.se(); const n = r.ue(); for (let i = 0; i < n; i++) r.se(); }
  r.ue(); r.b(); r.ue(); r.ue(); o.frame = r.b(); return [id, o];
}
function pps4(a) { const r = bits(a), id = r.ue(), o = { sps: r.ue(), cabac: r.b(), bot: r.b() }; if (r.ue()) throw Error('grupos'); o.n0 = r.ue() + 1; o.n1 = r.ue() + 1; o.wp = r.b(); o.wb = r.u(2); o.qp = 26 + r.se(); r.se(); r.se(); r.b(); r.b(); o.red = r.b(); return [id, o]; }
function slice4(nal, S) {
  const h = nal[0], kind = h & 31, ref = h >> 5 & 3; if (kind !== 1 && kind !== 5) return null; const r = bits(clean(nal, 1)); r.ue(); const t = r.ue() % 5, P = S.pps[r.ue()], s = S.sps[P.sps]; if (s.sep) r.u(2); r.u(s.fn);
  let field = 0; if (!s.frame) { field = r.b(); if (field) r.b(); } if (kind === 5) r.ue(); if (s.poc === 0) { r.u(s.lsb); if (P.bot && !field) r.se(); } else if (s.poc === 1 && !s.zero) { r.se(); if (P.bot && !field) r.se(); } if (P.red) r.ue();
  const B = t === 1, I = t === 2 || t === 4; if (B) r.b(); let n0 = P.n0, n1 = P.n1; if (!I && r.b()) { n0 = r.ue() + 1; if (B) n1 = r.ue() + 1; }
  if (!I) for (let l = 0; l < (B ? 2 : 1); l++) if (r.b()) for (let k = r.ue(), g = 0; k !== 3; k = r.ue()) { r.ue(); if (++g > 66) throw Error('lista'); }
  const col = s.sep ? 0 : s.chroma; if (P.wp && (t === 0 || t === 3) || P.wb === 1 && B) { r.ue(); if (col) r.ue(); for (const n of B ? [n0, n1] : [n0]) for (let i = 0; i < n; i++) { if (r.b()) { r.se(); r.se(); } if (col && r.b()) for (let k = 0; k < 4; k++) r.se(); } }
  if (ref) { if (kind === 5) r.u(2); else if (r.b()) for (let k = r.ue(), g = 0; k; k = r.ue()) { if (k !== 5) r.ue(); if (k === 3) r.ue(); if (++g > 66) throw Error('marcas'); } }
  if (P.cabac && !I) r.ue(); return P.qp + r.se();
}

/* ---------- H.265 ---------- */
function rps(r, idx, n, sets) {
  let inter = 0; if (idx) inter = r.b();
  if (inter) { const d = idx === n ? r.ue() + 1 : 1; r.b(); r.ue(); const k = sets[idx - d]; if (!k) throw Error('rps'); let c = 0, used = 0; for (let j = 0; j <= k.n; j++) { const u = r.b(); let f = 1; if (!u) f = r.b(); if (u) used++; if (u || f) c++; } return { n: c, used }; }
  const a = r.ue(), b = r.ue(); if (a + b > 32) throw Error('rps'); let used = 0; for (let i = 0; i < a + b; i++) { r.ue(); used += r.b(); } return { n: a + b, used };
}
function scale5(r) { for (let s = 0; s < 4; s++) for (let m = 0; m < 6; m += s === 3 ? 3 : 1) if (!r.b()) r.ue(); else { if (s > 1) r.se(); for (let i = 0; i < Math.min(64, 1 << 4 + (s << 1)); i++) r.se(); } }
function sps5(a) {
  const r = bits(a); r.u(4); const sub = r.u(3); r.b(); r.u(32); r.u(32); r.u(24); r.u(8); const f = []; for (let i = 0; i < sub; i++) f.push([r.b(), r.b()]); if (sub) for (let i = sub; i < 8; i++) r.u(2); for (const [p, l] of f) { if (p) { r.u(32); r.u(32); r.u(24); } if (l) r.u(8); }
  const id = r.ue(), o = { chroma: r.ue(), sep: 0 }; if (o.chroma === 3) o.sep = r.b(); o.w = r.ue(); o.h = r.ue(); if (r.b()) for (let i = 0; i < 4; i++) r.ue(); r.ue(); r.ue(); o.lsb = r.ue() + 4; for (let i = r.b() ? 0 : sub; i <= sub; i++) { r.ue(); r.ue(); r.ue(); }
  for (let i = 0; i < 6; i++) r.ue(); if (r.b() && r.b()) scale5(r); r.b(); o.sao = r.b(); if (r.b()) { r.u(8); r.ue(); r.ue(); r.b(); }
  const n = r.ue(); if (n > 64) throw Error('rps'); o.sets = []; for (let i = 0; i < n; i++) o.sets.push(rps(r, i, n, o.sets)); o.lt = r.b(); o.ltn = 0; if (o.lt) { o.ltn = r.ue(); o.ltu = []; for (let i = 0; i < o.ltn; i++) { r.u(o.lsb); o.ltu.push(r.b()); } } o.mvp = r.b(); return [id, o];
}
function pps5(a) {
  const r = bits(a), id = r.ue(), o = { sps: r.ue(), dep: r.b(), out: r.b(), extra: r.u(3) }; r.b(); o.cabac = r.b(); o.n0 = r.ue() + 1; o.n1 = r.ue() + 1; o.qp = 26 + r.se(); r.b(); r.b(); if (r.b()) r.ue(); r.se(); r.se(); r.b(); o.wp = r.b(); o.wb = r.b(); r.b(); const tiles = r.b(); r.b();
  if (tiles) { const c = r.ue(), w = r.ue(); if (!r.b()) for (let i = 0; i < c + w; i++) r.ue(); r.b(); } r.b(); if (r.b()) { r.b(); if (!r.b()) { r.se(); r.se(); } } if (r.b()) scale5(r); o.mod = r.b(); return [id, o];
}
function slice5(nal, S) {
  const kind = nal[0] >> 1 & 63; if (kind > 21 || kind > 9 && kind < 16) return null; const r = bits(clean(nal, 2)); if (!r.b()) return null; if (kind >= 16) r.b(); const P = S.pps[r.ue()], s = S.sps[P.sps]; r.u(P.extra); const t = r.ue(), B = t === 0; if (P.out) r.b(); if (s.sep) r.u(2);
  let cur = 0, mvp = 0; if (kind !== 19 && kind !== 20) {
    r.u(s.lsb); let k; const n = s.sets.length; if (!r.b()) k = rps(r, n, n, s.sets); else k = s.sets[n > 1 ? r.u(lg(n)) : 0]; cur = k.used;
    if (s.lt) { const a = s.ltn ? r.ue() : 0, b = r.ue(); for (let i = 0; i < a + b; i++) { if (i < a) cur += s.ltu[s.ltn > 1 ? r.u(lg(s.ltn)) : 0]; else { r.u(s.lsb); cur += r.b(); } if (r.b()) r.ue(); } } if (s.mvp) mvp = r.b();
  }
  const col = s.sep ? 0 : s.chroma; if (s.sao) { r.b(); if (col) r.b(); }
  if (t !== 2) {
    let n0 = P.n0, n1 = P.n1; if (r.b()) { n0 = r.ue() + 1; if (B) n1 = r.ue() + 1; } if (P.mod && cur > 1) { const w = lg(cur); for (const n of B ? [n0, n1] : [n0]) if (r.b()) for (let i = 0; i < n; i++) r.u(w); }
    if (B) r.b(); if (P.cabac) r.b(); if (mvp) { const l0 = B ? r.b() : 1; if ((l0 ? n0 : n1) > 1) r.ue(); }
    if (P.wp && t === 1 || P.wb && B) { r.ue(); if (col) r.se(); for (const n of B ? [n0, n1] : [n0]) { const y = [], c = []; for (let i = 0; i < n; i++) y.push(r.b()); if (col) for (let i = 0; i < n; i++) c.push(r.b()); for (let i = 0; i < n; i++) { if (y[i]) { r.se(); r.se(); } if (c[i]) for (let k = 0; k < 4; k++) r.se(); } } }
    r.ue();
  }
  return P.qp + r.se();
}

/* ---------- arquivo ---------- */
function head(desc, hevc) {
  const d = new Uint8Array(desc.buffer || desc, desc.byteOffset || 0, desc.byteLength), S = { sps: {}, pps: {}, len: 4 }, put = n => { add(n, S, hevc); }; let p;
  if (hevc) { S.len = (d[21] & 3) + 1; p = 23; for (let k = d[22]; k--;) { const n = d[p + 1] << 8 | d[p + 2]; p += 3; for (let i = 0; i < n; i++) { const l = d[p] << 8 | d[p + 1]; put(d.subarray(p + 2, p + 2 + l)); p += 2 + l; } } }
  else { S.len = (d[4] & 3) + 1; p = 6; for (let k = d[5] & 31; k--;) { const l = d[p] << 8 | d[p + 1]; put(d.subarray(p + 2, p + 2 + l)); p += 2 + l; } for (let k = d[p++]; k--;) { const l = d[p] << 8 | d[p + 1]; put(d.subarray(p + 2, p + 2 + l)); p += 2 + l; } }
  return S;
}
function add(n, S, hevc) { const k = hevc ? n[0] >> 1 & 63 : n[0] & 31; if (k === (hevc ? 33 : 7)) { const [i, o] = (hevc ? sps5 : sps4)(clean(n, hevc ? 2 : 1, 4000)); S.sps[i] = o; } else if (k === (hevc ? 34 : 8)) { const [i, o] = (hevc ? pps5 : pps4)(clean(n, hevc ? 2 : 1, 4000)); S.pps[i] = o; } }
// QP do primeiro pedaço do quadro
export function qpOf(data, S, hevc) {
  for (let p = 0; p + S.len < data.length;) { let l = 0; for (let i = 0; i < S.len; i++) l = l * 256 + data[p + i]; p += S.len; if (l < 1 || p + l > data.length) return null; const n = data.subarray(p, p + l); add(n, S, hevc); const q = (hevc ? slice5 : slice4)(n, S); if (q !== null) return q; p += l; }
  return null;
}
// média de alguns trechos. Devolve { q: QP médio, n: quadros lidos, r: Mb/s da imagem nesses trechos } ou null, se o formato não serve
export async function probe(M, file, stop = () => false, spots = 10, span = 24) {
  const input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
  try {
    const t = await input.getPrimaryVideoTrack(), conf = t && await t.getDecoderConfig(), hevc = /^h[ev][cv]1/.test(conf?.codec || ''); if (!conf || !hevc && !/^avc[13]/.test(conf.codec) || !conf.description) return null;
    const S = head(conf.description, hevc), sink = new M.EncodedPacketSink(t), secs = await input.computeDuration(); let sum = 0, n = 0, bad = 0, size = 0, time = 0;
    for (let k = 0; k < spots; k++) {
      if (stop()) return null; let p = await sink.getPacket(secs * (k + .5) / spots);
      for (let i = 0; p && i < span; i++) { let q = null; try { q = qpOf(p.data, S, hevc); } catch { /* quadro com uma parte que este leitor não conhece */ } if (q > -20 && q <= 51 && q !== null) { sum += q; n++; } else bad++; size += p.byteLength; time += p.duration; if (i < span - 1) p = await sink.getNextPacket(p); }
    }
    return n >= 12 && bad <= n * .2 ? { q: sum / n, n, r: time ? size * 8 / time / 1e6 : 0 } : null;
  } finally { input.dispose?.(); }
}
