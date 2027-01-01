// Avisos que flutuam no pé da tela: aparecem onde a pessoa estiver, também por cima das janelas abertas.
const $ = id => document.getElementById(id), air = $('air'), msg = $('msg'), use = $('use');
let left = 0;

const sync = () => { const on = !msg.hidden || !use.hidden, now = air.matches(':popover-open'); if (on && !now) air.showPopover?.(); else if (!on && now) air.hidePopover(); };
new MutationObserver(sync).observe(air, { attributes: true, attributeFilter: ['hidden'], subtree: true });

function host(box) { if (air.matches(':popover-open')) air.hidePopover(); if (air.parentNode !== box) box.append(air); sync(); }
addEventListener('close', e => { if (e.target.contains?.(air)) host(document.body); }, true);
// o clique no aviso não é um clique na janela
air.addEventListener('click', e => e.stopPropagation());

// t: texto. wait: trabalho em andamento, que não some sozinho nem salta na frente de uma janela
export function flag(t, wait) {
  left = t && !wait ? Math.max(9000, t.length * 90) : 0;
  if (!t || wait) return;
  // quem abriu por último fica na frente, então reabre. Com uma janela aberta, só o que está dentro dela recebe cliques.
  host(document.activeElement?.closest('dialog:modal') || [...document.querySelectorAll('dialog:modal')].pop() || document.body); msg.classList.remove('pop'); void msg.offsetWidth; msg.classList.add('pop');
}
// só conta o tempo com a aba à vista e o ponteiro fora do aviso
setInterval(() => { if (left > 0 && !document.hidden && !msg.matches(':hover,:focus-within') && (left -= 500) <= 0) msg.hidden = true; }, 500);
