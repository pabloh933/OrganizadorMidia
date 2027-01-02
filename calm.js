// Tela simples: o que é preciso para decidir fica à vista, e o resto abre com um clique.
// "Mais" é um menu, "fold" é um quadro que abre, e "?" mostra a explicação de um título.
const $ = i => document.getElementById(i), open = new Map();
let c = null;
export const full = () => !!c?.me.todo;
// key lembra se estava aberto, porque a tela é desenhada de novo a cada mudança
export const fold = (key, head, body, cls = '') => `<details class="fld ${cls}" data-fold="${key}"${open.get(key) ?? full() ? ' open' : ''}><summary>${head}</summary><div>${body}</div></details>`;
export const menu = (key, items, label = 'Mais') => { const L = items.filter(Boolean); return L.length ? `<details class="mn" data-mn="${key}"><summary>${label}</summary><div>${L.join('')}</div></details>` : ''; };
export const shut = but => document.querySelectorAll('.mn[open]').forEach(d => { if (d !== but) d.open = false; });

function paint() {
  document.body.classList.toggle('lite', !full());
  for (const b of document.querySelectorAll('[data-tela]')) b.setAttribute('aria-pressed', !!+b.dataset.tela === full());
}
// explicação logo depois de um título vira um "?" ao lado dele
function marks() {
  for (const p of document.querySelectorAll('main h2+p.sub')) {
    const h = p.previousElementSibling, no = p.id === 'bsub' || p.querySelector('button') || !p.textContent.trim();
    if (no || h.querySelector('.qm')) continue;
    p.classList.add('hp'); p.classList.remove('on'); h.insertAdjacentHTML('beforeend', ' <button class="qm" aria-expanded="false" aria-label="O que é isto" title="O que é isto">?</button>');
  }
}
// quantos filtros estão em uso
export function filters() {
  for (const b of document.querySelectorAll('[data-fil]')) {
    const s = $(b.dataset.fil), L = [...s.querySelectorAll('.bar select')].filter(x => !x.hidden && x.id !== 'ford'), n = L.filter(x => x.value).length, on = s.classList.contains('fon');
    const t = n ? `Filtros (${n})` : 'Filtros'; if (b.textContent !== t) b.textContent = t; b.setAttribute('aria-expanded', on); b.classList.toggle('on', !!n);
  }
}
export function setup(x) {
  c = x; paint(); marks(); filters();
  let due = 0; new MutationObserver(() => { cancelAnimationFrame(due); due = requestAnimationFrame(() => { marks(); filters(); }); }).observe(document.querySelector('main'), { childList: true, subtree: true });
  addEventListener('toggle', e => {
    const d = e.target; if (!d.matches?.('details')) return;
    if (d.dataset.fold && d.isConnected) open.set(d.dataset.fold, d.open);
    if (d.matches('.mn') && d.open) { shut(d); const b = d.lastElementChild; b.style.translate = ''; const r = b.getBoundingClientRect(), w = document.documentElement.clientWidth, m = r.left < 10 ? 10 - r.left : r.right > w - 10 ? w - 10 - r.right : 0; if (m) b.style.translate = `${m}px 0`; d.classList.toggle('up', r.bottom > innerHeight - 8 && r.top - r.height > 60); }
  }, true);
  addEventListener('click', e => {
    const q = e.target.closest?.('.qm'), f = e.target.closest?.('[data-fil]'), t = e.target.closest?.('[data-tela]'), g = e.target.closest?.('.gw');
    if (q) { const on = q.closest('h2').nextElementSibling.classList.toggle('on'); q.setAttribute('aria-expanded', on); }
    else if (f) { $(f.dataset.fil).classList.toggle('fon'); filters(); }
    else if (t) { c.me.todo = +t.dataset.tela; open.clear(); c.keep(); paint(); c.draw(); }
    else if (g) g.classList.toggle('on');
    // o menu fecha ao escolher uma opção ou ao clicar fora
    const m = e.target.closest?.('.mn'); shut(m && !e.target.closest('.mn>div button,.mn>div a') ? m : null);
  });
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; const m = document.querySelector('.mn[open]'); if (m) { m.open = false; m.querySelector('summary').focus(); } });
  // a barra da estante sob o ponteiro diz o nome do título
  const s = $('shelf'); let was = null; const back = () => { if (was) { was[0].textContent = was[1]; was = null; } };
  s.addEventListener('pointerover', e => { const b = e.target.closest('.sp button'), o = b?.closest('.sr').querySelector('.cat span'); if (was && was[0] !== o) back(); if (!o) return; was ||= [o, o.textContent]; o.textContent = b.title || b.dataset.t; });
  s.addEventListener('pointerleave', back);
}

// Clicar fora fecha a janela, como o Esc. Ficam de fora a que avisa da outra aba e as que têm trabalho marcado à mão, para um clique sem querer não apagar nada.
const HOLD = new Set(['two', 'opn', 'cut', 'dub', 'tgd']), out = (d, e) => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
let down = null; const hit = e => e.target.matches?.('dialog:modal') && !HOLD.has(e.target.id) && out(e.target, e) ? e.target : null;
addEventListener('pointerdown', e => { down = e.button ? null : hit(e); }, true);
addEventListener('click', e => { const d = hit(e), same = d && d === down; down = null; if (same && d.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close(); });
