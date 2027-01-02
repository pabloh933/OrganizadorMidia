// Capas guardadas neste computador. Depois da primeira vez, nenhuma tela baixa capa de novo.
const open = new Promise(ok => { try { const r = indexedDB.open('organizador-midia-capas', 1); r.onupgradeneeded = () => r.result.createObjectStore('c'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch { ok(null); } });
const db = async (mode, fn) => { const d = await open; if (!d) return; return new Promise(ok => { try { const t = d.transaction('c', mode), r = fn(t.objectStore('c')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => ok(); } catch { ok(); } }); };
const mem = new Map(), dead = new Set(), bare = new Set(), asked = new Set(), queue = [], skip = new Set(); let c, run = 0, making = false;
export const setup = x => { c = x; };
const hold = (k, b) => { const old = mem.get(k); mem.set(k, URL.createObjectURL(b)); if (old) setTimeout(() => URL.revokeObjectURL(old), 5000); };
const isImg = b => b instanceof Blob && b.size > 200;
export const ready = (async () => { const [K, V] = await Promise.all([db('readonly', s => s.getAllKeys()), db('readonly', s => s.getAll())]); (K || []).forEach((k, n) => { if (isImg(V?.[n]) && !mem.has(k)) hold(k, V[n]); }); })();
const web = u => typeof u === 'string' && /^https:\/\//.test(u);

// endereço para a tela: a cópia daqui; sem ela, a letra aparece enquanto a cópia chega
export function src(id, u) {
  if (!web(u)) return mem.get('q:' + id) || '';
  if (mem.has(u)) return mem.get(u);
  if (dead.has(u)) return mem.get('q:' + id) || '';
  if (bare.has(u)) return u;
  if (!asked.has(u)) { asked.add(u); queue.push(u); while (run < 4 && run < queue.length) { run++; work(); } }
  return '';
}
async function work() {
  await ready;
  for (let u; (u = queue.shift());) {
    if (!mem.has(u)) try {
      const r = await fetch(u, { referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20000) }), b = r.ok ? await r.blob() : null;
      if (b && isImg(b) && /^image\//.test(b.type)) { hold(u, b); db('readwrite', s => s.put(b, u)); } else if (r.status === 404 || r.status === 410) dead.add(u); else bare.add(u);
    } catch { bare.add(u); } // site que não deixa copiar: a imagem vem direto dele
    c?.got(u);
  }
  run--;
}
export const broke = u => { if (web(u)) dead.add(u); };
addEventListener('online', () => { dead.clear(); bare.clear(); asked.clear(); });
// tira do computador o que nenhum título usa mais
export async function tidy(used, ids) { await ready; for (const k of [...mem.keys()]) if (k.startsWith('q:') ? !ids.has(k.slice(2)) : !used.has(k)) { URL.revokeObjectURL(mem.get(k)); mem.delete(k); db('readwrite', s => s.delete(k)); } }

// Título que não tem capa em lugar nenhum fica com um quadro do próprio vídeo. O quadro não sai deste computador.
const spread = w => { const k = new OffscreenCanvas(24, 24), x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(w, 0, 0, 24, 24); const d = x.getImageData(0, 0, 24, 24).data; let s = 0, q = 0; for (let n = 0; n < d.length; n += 4) { const y = (d[n] + d[n + 1] * 2 + d[n + 2]) / 4; s += y; q += y * y; } return q / 576 - (s / 576) ** 2; };
async function shot(f) {
  const M = await import('mediabunny'), I = new M.Input({ source: new M.BlobSource(f), formats: M.ALL_FORMATS });
  try {
    const t = await I.getPrimaryVideoTrack(); if (!t || !await t.canDecode()) return null;
    const len = await t.computeDuration(), S = new M.CanvasSink(t, { height: 450 }); let best = null, top = -1;
    for (const at of [.2, .35, .5]) { const w = await S.getCanvas(len * at); if (!w) continue; const v = spread(w.canvas); if (v > top) { top = v; best = w.canvas; } }
    if (!best) return null; const o = new OffscreenCanvas(300, 450), k = Math.max(300 / best.width, 450 / best.height), w = best.width * k, h = best.height * k;
    o.getContext('2d').drawImage(best, (300 - w) / 2, (450 - h) / 2, w, h); return await o.convertToBlob({ type: 'image/jpeg', quality: .8 });
  } finally { I.dispose?.(); }
}
export async function frames() {
  if (making) return; making = true;
  try {
    await ready;
    for (const i of c.items()) {
      if (c.busy()) return; if (web(c.url(i)) || c.url(i) === undefined || mem.has('q:' + i.id) || skip.has(i.id)) continue;
      const L = i.files.filter(e => e[2] >= 0 && /\.(mkv|mp4|m4v|mov|webm|ts)$/i.test(i.loose ? i.id : e[0])), e = L[L.length >> 1]; if (!e) { skip.add(i.id); continue; }
      let f; try { f = await c.peek(i.loose ? i.id : i.id + '/' + e[0]); } catch { f = null; } if (!f) { if (!await c.linked()) return; skip.add(i.id); continue; }
      let b = null; try { b = await shot(f); } catch { /* vídeo que o navegador não abre: fica a letra */ }
      if (!b) { skip.add(i.id); continue; } hold('q:' + i.id, b); db('readwrite', s => s.put(b, 'q:' + i.id)); c.paint(i);
    }
  } finally { making = false; }
}
