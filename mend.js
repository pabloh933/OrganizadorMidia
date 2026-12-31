// Rede de segurança: anota cada troca antes de começar e desfaz, na volta, a que parou no meio porque a aba fechou ou a rede caiu.
import { folder, oops, relocate } from './disk.js';

const dirOf = p => p.slice(0, Math.max(0, p.lastIndexOf('/'))), base = p => p.split('/').pop();
// Deixa a tela ligada durante um trabalho longo, também depois de trocar de aba e voltar. Devolve como apagar.
export function lamp() {
  let w = null, off = false; const on = async () => { try { if (!off && document.visibilityState === 'visible' && (!w || w.released)) { const x = await navigator.wakeLock?.request('screen'); if (off) x?.release(); else w = x; } } catch { /* o computador pode dormir */ } };
  on(); document.addEventListener('visibilitychange', on);
  return () => { off = true; document.removeEventListener('visibilitychange', on); w?.release?.().catch(() => {}); };
}

// q é a anotação. Troca: { p, out, tmp, mb }, em que mb é o tamanho do original, p o lugar dele, out onde ele espera e tmp o nome provisório do vídeo novo.
// Arquivos novos: { src, mb, outs }, que só ficam se o trabalho terminou.
// O original sempre ganha: nada é apagado sem ele estar inteiro no lugar. Devolve o que dizer. Se o servidor falhar, o erro sobe e a anotação continua.
export async function mend(root, q) {
  const F = folder(root), mb = async p => { const f = await F.file(p); return f ? Math.round((await f.h.getFile()).size / 1e6) : -1; };
  const drop = async p => {
    const f = await F.file(p), d = f?.up || await F.dir(dirOf(p)); if (f) await f.up.removeEntry(f.name); if (!d) return;
    // o Chrome grava em uma cópia ao lado, com .crswap no fim
    const L = []; for await (const [n, h] of d.entries()) if (h.kind === 'file' && n.startsWith(base(p)) && n.endsWith('.crswap')) L.push(n); for (const n of L) await d.removeEntry(n).catch(() => {});
  };
  if (q.outs) {
    if (await mb(q.src) !== q.mb) return 'O vídeo original não está mais no lugar, então deixei tudo como estava.';
    for (const p of q.outs) await drop(p); await F.tidy([...new Set(q.outs.map(dirOf))]); return 'Tirei as partes que ficaram incompletas. O original está inteiro, no lugar.';
  }
  let here = await mb(q.p); const move = async (from, size) => { const r = await relocate(root, [{ from, to: q.p, mb: size }]); if (!r.ok.length) throw oops(r.bad[0]?.[1] || 'o vídeo não pôde voltar para o lugar'); };
  if (here < 0) {
    if (await mb(q.out) === q.mb) { await move(q.out, q.mb); here = q.mb; }
    else { const t = await mb(q.tmp); if (t > 0) { await move(q.tmp, t); return 'O vídeo novo voltou para o nome certo.'; } return 'Não achei o vídeo no lugar nem em "Para revisar". Confira a pasta no servidor.'; }
  }
  if (here === q.mb) await drop(q.tmp);
  return here === q.mb ? 'O original está inteiro, no lugar, e o vídeo provisório saiu.' : 'A troca já tinha terminado.';
}
