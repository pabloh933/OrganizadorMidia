// Trabalhador: abre o original e o convertido, acerta os quadros pelo tempo e dá a nota VMAF de um trecho. Roda fora da página, para ela não travar.
import * as M from './lib/mediabunny.min.mjs';

let mod = null, pair = null, key = '';
// a libvmaf só pede ao sistema o que não precisa de verdade: arquivos, ambiente e relógio
async function engine() {
  mod ||= await WebAssembly.compileStreaming(fetch(new URL('./lib/vmaf.wasm', import.meta.url))).catch(async () => WebAssembly.compile(await (await fetch(new URL('./lib/vmaf.wasm', import.meta.url))).arrayBuffer()));
  let x; const wasi = new Proxy({}, { get: (_, k) => k === 'proc_exit' ? n => { throw Error('vmaf parou: ' + n); } : k === 'fd_write' ? (fd, io, n, out) => { const d = new DataView(x.memory.buffer); let t = 0; for (let i = 0; i < n; i++) t += d.getUint32(io + 8 * i + 4, true); d.setUint32(out, t, true); return 0; } : () => 8 });
  x = (await WebAssembly.instantiate(mod, { wasi_snapshot_preview1: wasi })).exports; x._initialize?.(); return x;
}
async function files(a, b, k) {
  if (key === k) return pair; for (const x of pair || []) x.input.dispose?.(); pair = null;
  const open = async f => { const input = new M.Input({ source: new M.BlobSource(f), formats: M.ALL_FORMATS }), t = await input.getPrimaryVideoTrack(); if (!t) throw Error('sem vídeo'); if (!await t.canDecode()) throw Object.assign(Error('codec'), { codec: true }); return { input, sink: new M.VideoSampleSink(t) }; };
  pair = [await open(a), await open(b)]; key = k; return pair;
}
// Só o brilho da imagem, um quadro em seguida do outro. O VMAF não olha as cores.
async function luma(s) {
  const f = s.toVideoFrame(); try {
    const r = f.visibleRect, w = r.width & ~1, h = r.height & ~1, rect = { x: r.x, y: r.y, width: w, height: h }, two = /P1[02]$/.test(f.format || '');
    if (/^(I4|NV)/.test(f.format || '')) {
      const b = two ? 2 : 1, half = /^I444/.test(f.format) ? 1 : 2, tall = /^I42?0|^NV12/.test(f.format) ? 2 : 1, n = f.format.startsWith('NV') ? 1 : 2, cs = f.format.startsWith('NV') ? w : w / half * b, ch = h / tall, L = [{ offset: 0, stride: w * b }];
      let at = w * h * b; for (let k = 0; k < n + (/A/.test(f.format) ? 1 : 0); k++) { const st = k < n ? cs : w * b, hh = k < n ? ch : h; L.push({ offset: at, stride: st }); at += st * hh; }
      const d = new Uint8Array(at); await f.copyTo(d, { rect, layout: L }); return { w, h, b, d: d.subarray(0, w * h * b) };
    }
    // imagem que só existe na placa: passa por RGB, igual para os dois
    const d = new Uint8Array(w * h * 4), o = new Uint8Array(w * h); await f.copyTo(d, { rect, format: 'RGBA', layout: [{ offset: 0, stride: w * 4 }] });
    for (let k = 0, p = 0; k < o.length; k++, p += 4) o[k] = 16.5 + .1826 * d[p] + .6142 * d[p + 1] + .062 * d[p + 2]; return { w, h, b: 1, d: o };
  } finally { f.close(); }
}
const wide = y => { const o = new Uint16Array(y.w * y.h); for (let k = 0; k < o.length; k++) o[k] = y.d[k] << 2; return { ...y, b: 2, d: new Uint8Array(o.buffer) }; };
const feed = (x, p, q) => { new Uint8Array(x.memory.buffer, x.plane(0), p.d.length).set(p.d); new Uint8Array(x.memory.buffer, x.plane(1), q.d.length).set(q.d); const e = x.feed(); if (e) throw Error('vmaf ' + e); };
const close = (x, n) => { x.finish(); const S = Array.from({ length: n }, (_, k) => x.score(k)); x.close_(); return S; };

let free = []; // motores prontos para usar de novo
async function clip({ a, b, k, t, d, top }) {
  const [A, B] = await files(a, b, k), ia = A.sink.samples(t, t + d)[Symbol.asyncIterator](), ib = B.sink.samples(t, t + d)[Symbol.asyncIterator](), take = async i => (await i.next()).value || null;
  let p = await take(ia), q = await take(ib), x = null, z = null, n = 0, lost = 0, shape = '';
  try {
    while (p && q) {
      const g = p.timestamp - q.timestamp;
      if (Math.abs(g) > .012) { lost++; if (g < 0) { p.close(); p = null; p = await take(ia); } else { q.close(); q = null; q = await take(ib); } continue; }
      let y = await luma(p), u = await luma(q); p.close(); q.close(); p = q = null; if (y.w !== u.w || y.h !== u.h) throw Object.assign(Error('tamanho'), { size: true }); if (y.b !== u.b) { if (y.b < 2) y = wide(y); else u = wide(u); }
      if (!x) {
        // quem é menor que 1080p é aumentado, como a TV faz
        shape = y.w + 'x' + y.h + 'x' + y.b; const s = Math.min(1920 / y.w, 1080 / y.h), ow = s > 1.02 ? Math.round(y.w * s / 2) * 2 : y.w, oh = s > 1.02 ? Math.round(y.h * s / 2) * 2 : y.h;
        x = free.pop() || await engine(); if (x.open_(y.w, y.h, ow, oh, y.b)) throw Error('vmaf não abriu'); if (top) { z = free.pop() || await engine(); if (z.open_(y.w, y.h, ow, oh, y.b)) throw Error('vmaf não abriu'); }
      } else if (shape !== y.w + 'x' + y.h + 'x' + y.b) throw Object.assign(Error('tamanho'), { size: true });
      feed(x, y, u); if (z) feed(z, y, y); n++; if (n % 6 === 0) postMessage({ beat: n });
      p = await take(ia); q = await take(ib);
    }
  } finally { p?.close(); q?.close(); await ia.return?.(); await ib.return?.(); }
  if (!n) return { S: [], lost }; const S = close(x, n); free.push(x); let T = null; if (z) { T = close(z, n); free.push(z); } return { S, T, lost };
}
onmessage = async e => { try { postMessage({ id: e.data.id, ...await clip(e.data) }); } catch (x) { console.error(x); postMessage({ id: e.data.id, bad: x.codec ? 'codec' : x.size ? 'size' : 'erro', text: String(x?.message || x) }); } };
