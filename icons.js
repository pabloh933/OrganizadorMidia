// Um desenho para cada ação, o mesmo em todas as telas. Só decora: o texto do botão continua dizendo o que ele faz.
const P = {
  play: '<path d="M7 5v14l12-7z"/>', face: '<path d="M3 5h7v14H3zM14 5h7v14h-7z"/>', gauge: '<path d="M4 18a8.500 8.500 0 1 1 16 0M12 16l3.500-5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/>', turn: '<path d="M4 9a8 8 0 0 1 14-3l2 2M20 4v4h-4M20 15a8 8 0 0 1-14 3l-2-2M4 20v-4h4"/>', skip: '<path d="M4 5v14l9-7zM13 5v14l7-7zM21 5v14"/>',
  cut: '<circle cx="6" cy="6.500" r="2.500"/><circle cx="6" cy="17.500" r="2.500"/><path d="M8 8.500 20 18M8 15.500 20 6"/>', msg: '<path d="M8 5h12v11h-6M4 8v8h4v4l4-4M3 3l18 18"/>', dir: '<path d="M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  bin: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>', dup: '<path d="M8 8h12v12H8zM16 8V4H4v12h4"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>', plus: '<path d="M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM12 11v5M9.500 13.500h5"/>', say: '<path d="M3 6h10M8 4v2M11 6c-1 4-4 7-7 8M5.500 9c1 2 3 4 6 5M12 20l4.500-10L21 20M13.500 17h6"/>',
  sweep: '<path d="M13.500 10.500 20 4M9 9.500l5.500 5.500-3 5.500c-3.500 0-6.500-1.500-8.500-4.500 2-.5 4-2.500 6-6.500zM7 17l2-2M10 19.500l1.500-2"/>',
  send: '<path d="M21 4 3 11l6 2.500L18 7l-6.500 8 6.500 4z"/><path d="M9 13.500V20l2.800-3"/>', pic: '<path d="M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 4"/><circle cx="15.500" cy="9" r="1.300"/>', back: '<path d="M9 6 4 11l5 5M4 11h10a5 5 0 0 1 0 10h-3"/>', again: '<path d="M20 12a8 8 0 1 1-2.500-5.800L20 8.500M20 4v4.500h-4.500"/>',
};
const ACT = { see: 'play', face: 'face', rate: 'gauge', grade: 'gauge', title: 'layers', hevc: 'turn', vin: 'skip', cut: 'cut', msg: 'msg', dir: 'dir', del: 'bin', win: 'ok', lose: 'back' };
const U = { ...ACT, apply: 'ok', redo: 'turn', rated: 'gauge', season: 'plus', dub: 'say', intro: 'msg', tg: 'send', olds: 'bin', again: 'again', sweep: 'sweep' };
const B = { hevc: 'turn', intro: 'skip', dup: 'dup', undup: 'dup', rev: 'eye', unrev: 'eye', orig: 'back', del: 'bin' };
const MK = { '': 'ok', dup: 'dup', rev: 'eye' };
export const icon = k => P[k] ? `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>` : '';
export const act = k => icon(ACT[k]);
const of = d => d.act !== undefined ? ACT[d.act] : d.u !== undefined ? U[d.u] : d.b !== undefined ? B[d.b] : d.mk !== undefined ? MK[d.mk] : 'c' in d ? 'pic' : 'delt' in d ? 'bin' : 'nofim' in d ? 'back' : 'refim' in d ? 'ok' : '';
// põe o desenho nos botões que ainda não têm
export function dress(root, sel) { for (const b of root.querySelectorAll(sel)) if (!b.querySelector('svg')) b.insertAdjacentHTML('afterbegin', icon(of(b.dataset))); }
