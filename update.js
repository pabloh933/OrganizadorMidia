// Versão nova: confere no próprio site, e o clique recarrega a página já com ela.
const $ = id => document.getElementById(id), now = +new URL(import.meta.url).searchParams.get('v') || 0, KEY = 'organizador-midia:versao';
let c, next = 0, last = 0;

const page = cache => fetch(location.pathname + (cache === 'reload' ? '' : '?t=' + Date.now()), { cache });
// devolve o número da versão que está no ar, ou 0 se não deu para saber
async function look() {
  last = Date.now(); let n = 0;
  try { const r = await page('no-store'); if (r.ok) n = +(await r.text()).match(/app\.js\?v=(\d+)/)?.[1] || 0; } catch { return 0; }
  if (n > now) next = n; draw(); return n;
}
function draw() {
  const b = $('ver'); b.textContent = next ? 'Atualizar' : `versão ${now || 'de teste'}`; b.classList.toggle('new', !!next);
  b.title = next ? `Saiu a versão ${next}. Recarrega a página com ela` : 'Ver o que mudou em cada versão';
  $('upt').textContent = next ? `Você está na ${now}. Saiu a ${next}.` : `Você está na versão ${now}.`; $('upb').textContent = next ? `Atualizar para a ${next}` : 'Procurar atualização';
}
async function go() {
  if (c.busy()) { c.tell('Espere o trabalho terminar para atualizar, ou clique em Parar.'); return; }
  $('ver').disabled = $('upb').disabled = true; $('ver').textContent = 'Atualizando…';
  // troca a cópia da página guardada no navegador antes de recarregar
  try { await page('reload'); sessionStorage.setItem(KEY, next); } catch { /* recarrega assim mesmo */ }
  location.reload();
}
export function setup(x) {
  c = x; draw();
  try { const w = +sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); if (w) setTimeout(() => c.tell(now >= w ? `Atualizado. Você está na versão ${now}.` : `A versão ${w} ainda não chegou a este navegador. Tente de novo em um minuto.`), 400); } catch { /* sem memória da aba */ }
  // vem antes do clique que abre a lista de versões
  $('ver').addEventListener('click', e => { if (next) { e.stopPropagation(); go(); } });
  $('upb').onclick = async () => { if (next) { go(); return; } $('upb').disabled = true; const n = await look(); $('upb').disabled = false; if (!next) $('upt').textContent = n ? `Você está na versão ${now}, a mais nova.` : 'Não consegui conferir. Veja se a internet está funcionando.'; };
  setTimeout(look, 4000); setInterval(() => { if (!document.hidden && !next) look(); }, 300000);
  addEventListener('visibilitychange', () => { if (!document.hidden && !next && Date.now() - last > 60000) look(); });
}
