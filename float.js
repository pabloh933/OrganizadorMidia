// Avisos que flutuam no pé da tela: aparecem onde a pessoa estiver, também por cima das janelas abertas.
const $ = id => document.getElementById(id), air = $('air'), msg = $('msg'), use = $('use');
let left = 0;

const sync = () => { const on = !msg.hidden || !use.hidden, now = air.matches(':popover-open'); if (on && !now) air.showPopover?.(); else if (!on && now) air.hidePopover(); };
new MutationObserver(sync).observe(air, { attributes: true, attributeFilter: ['hidden'], subtree: true });

function host(box) { if (air.matches(':popover-open')) air.hidePopover(); if (air.parentNode !== box) box.append(air); sync(); }
addEventListener('close', e => { if (e.target.contains?.(air)) host(document.body); }, true);
// o clique no aviso não é um clique na janela
air.addEventListener('click', e => e.stopPropagation());

// t: texto. wait: trabalho em andamento, que fica até terminar e não salta na frente de uma janela. bg: busca em segundo plano, que aparece por alguns segundos
export function flag(t, wait, bg) {
  if (bg) { if (!left) start(6000); return; }
  if (!t || wait) { start(0); return; }
  start(Math.min(15000, 5000 + t.length * 60));
  // quem abriu por último fica na frente, então reabre. Com uma janela aberta, só o que está dentro dela recebe cliques.
  host(document.activeElement?.closest('dialog:modal') || [...document.querySelectorAll('dialog:modal')].pop() || document.body); msg.classList.remove('pop'); void msg.offsetWidth; msg.classList.add('pop');
}
// a barra mostra quanto falta para o aviso sumir. O tempo só para com a aba escondida, para a pessoa não perder o aviso.
const line = $('mst'); let full = 0, last = 0;
function start(ms) { left = full = ms; last = performance.now(); line.hidden = !ms; draw(); }
const draw = () => { line.style.transform = `scaleX(${full ? left / full : 0})`; };
setInterval(() => { const now = performance.now(), d = now - last; last = now; if (!left || document.hidden) return; left = Math.max(0, left - Math.min(d, 1000)); draw(); if (!left) { line.hidden = true; msg.hidden = true; } }, 50);
