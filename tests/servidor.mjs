// Servidor de mentira na memória, com a interface de pastas do Chrome.
// ci: não diferencia maiúsculas (como o SMB). hide: esconde nomes como o Chrome. fail(op, path, n): devolve um erro ou nada.
export const BAD = /[?*"<>|:\\\u0000-\u001f\u007f\u200b\u00ad\u202e]|^\s|\s$|\.$/, DROP = /\.(url|lnk|scf|local)$|^(thumbs\.db|desktop\.ini)$|^(con|nul|aux|prn)(\.|$)/i;
const err = (n, m = n) => Object.assign(new Error(m), { name: n });
export function disk(files, { ci = true, hide = true, fail = () => null, nomove = false } = {}) {
  const ops = [], root = { kind: 'directory', ch: new Map() }, k = n => ci ? n.normalize('NFC').toLowerCase() : n;
  const put = (p, v) => { const a = p.split('/'), n = a.pop(); let d = root; for (const s of a) { if (!d.ch.has(k(s))) d.ch.set(k(s), { kind: 'directory', name: s, ch: new Map() }); d = d.ch.get(k(s)); } if (n) d.ch.set(k(n), { kind: 'file', name: n, data: v }); };
  for (const [p, v] of Object.entries(files)) put(p, v);
  const tick = (op, p) => { ops.push(op + ' ' + p); const e = fail(op, p, ops.length); if (e) throw err(e); };
  const barred = n => hide && (BAD.test(n) || DROP.test(n));
  const file = (node, up, at) => ({ kind: 'file', name: node.name,
    async getFile() { tick('getFile', at + node.name); if (up.ch.get(k(node.name)) !== node && ![...up.ch.values()].includes(node)) throw err('NotFoundError'); return new File([node.data], node.name); },
    ...(nomove ? {} : { async move(d, n) { tick('move', at + node.name + ' > ' + d.at + n); if (barred(n)) throw err('TypeError'); up.ch.delete(k(node.name)); node.name = n; d.node.ch.set(k(n), node); up = d.node; at = d.at; this.name = n; } }),
    async createWritable() { tick('createWritable', at + node.name); let L = [], n = 0; const w = new WritableStream({ write(c) { n += c.byteLength ?? c.size ?? c.length; tick('write', at + node.name); L.push(c); }, close() { tick('close', at + node.name); node.data = new Blob(L); }, abort() { L = []; } }); w.write = async c => { const q = w.getWriter(); try { await q.write(c); } finally { q.releaseLock(); } }; const cl = w.close.bind(w); w.close = async () => cl(); return w; } });
  const dir = (node, at) => ({ kind: 'directory', name: node.name ?? 'midia', node, at,
    async *entries() { tick('entries', at); for (const c of [...node.ch.values()]) if (!barred(c.name)) yield [c.name, c.kind === 'file' ? file(c, node, at) : dir(c, at + c.name + '/')]; },
    async getDirectoryHandle(n, o) { tick('dir', at + n); if (barred(n)) throw err('TypeError'); let c = node.ch.get(k(n)); if (c && c.kind !== 'directory') throw err('TypeMismatchError'); if (!c) { if (!o?.create) throw err('NotFoundError'); tick('mkdir', at + n); node.ch.set(k(n), c = { kind: 'directory', name: n, ch: new Map() }); } const h = dir(c, at + c.name + '/'); h.name = n; return h; },
    async getFileHandle(n, o) { tick('file', at + n); if (barred(n)) throw err('TypeError'); let c = node.ch.get(k(n)); if (c && c.kind !== 'file') throw err('TypeMismatchError'); if (!c) { if (!o?.create) throw err('NotFoundError'); node.ch.set(k(n), c = { kind: 'file', name: n, data: new Blob([]) }); } return file(c, node, at); },
    async removeEntry(n, o) { tick('remove', at + n); const c = node.ch.get(k(n)); if (!c) throw err('NotFoundError'); if (c.kind === 'directory' && c.ch.size && !o?.recursive) throw err('InvalidModificationError'); node.ch.delete(k(n)); },
    async requestPermission() { return 'granted'; } });
  const list = (d = root, at = '') => [...d.ch.values()].flatMap(c => c.kind === 'file' ? [at + c.name] : c.ch.size ? list(c, at + c.name + '/') : [at + c.name + '/']).sort();
  return { root: dir(root, ''), list, ops, node: root, size: p => { let d = root; for (const s of p.split('/')) d = d.ch.get(k(s)); return d.data.size; } };
}
