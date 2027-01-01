// Nota de qualidade do vídeo convertido, pelo VMAF da Netflix: compara com o original, quadro a quadro, em trechos espalhados.
import { from } from './tree.js';
import { lamp } from './mend.js';

const $ = i => document.getElementById(i), base = p => p.split('/').pop(), dec = n => n.toFixed(1).replace('.', ','), vids = n => `${n} ${n === 1 ? 'vídeo' : 'vídeos'}`;
const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const CLIPS = 12, LONG = 3, V = new URL(import.meta.url).search; let c = null, last = null;
export const setup = x => { c = x; $('hvqa').checked = !!c.me.qa; $('hvqa').onchange = e => { c.me.qa = e.target.checked; c.keep(); }; };

/* ---------- o que já foi medido ---------- */
// me.A[caminho do convertido] = { n: nota, m: nota máxima possível, w: pior trecho, t: onde ele começa, b: tamanho, o: tamanho do original, d: dia }
const fine = r => r && r.n >= 0 && r.m > 0 && r.b > 0;
// vale enquanto o arquivo for o mesmo
export const of = (p, e) => { const r = c?.me.A?.[p]; return fine(r) && r.b === e[1] ? r : null; };
const keep = r => Math.min(100, r.n / r.m * 100), pct = r => Math.round(keep(r)), tone = n => n >= 93 ? 'g' : n >= 86 ? 'm' : 'r';
const WORD = n => n >= 93 ? 'Difícil notar diferença' : n >= 86 ? 'Pequena diferença, mais visível em TV grande' : n >= 75 ? 'Dá para notar a perda' : 'Perda bem visível';
export const pill = (p, e) => { const r = of(p, e); return r ? `<em class="ql ql-${tone(r.n)}" title="Nota VMAF ${dec(r.n)} de ${dec(r.m)}. ${WORD(r.n)}.">Qualidade ${pct(r)}%</em>` : ''; };
const sum = L => { const k = (f, w = 0) => L.reduce((a, r) => a + f(r), w) / L.length; return { n: k(r => r.n), m: k(r => r.m) }; };
const all = i => i.files.map(e => of(from(i, e), e)).filter(Boolean);
export const title = i => { const L = all(i); if (!L.length) return ''; const s = sum(L), bad = Math.min(...L.map(r => r.n)); return `<em class="ql ql-${tone(s.n)}" title="Nota VMAF média ${dec(s.n)} de ${dec(s.m)}">Qualidade ${pct(s)}%</em>${L.length > 1 ? ` <small>média de ${vids(L.length)}${bad < 86 && s.n >= 86 ? `, o pior com ${dec(bad)}` : ''}</small>` : ''}`; };
// Sem um original para comparar, a nota é estimada pelo formato, pela resolução e pela taxa de dados. As curvas saíram de 164 medições VMAF
// com trechos de 11 vídeos (desenhos e filmes), gravados em várias taxas e comparados com o 1080p de origem. Erro típico: 4 pontos em 1080p, 7 em 480p.
const CURVE = { 4: { 1080: [100, 12.2, .5], 720: [100, 13.7, .3], 480: [100, 20, .25] }, 5: { 1080: [100, 10.7, .35], 720: [98.5, 11.9, .35], 480: [84.5, 2.9, 1.1] } }, SOUND = { 2160: .6, 1080: .4, 720: .25, 480: .15 }, TOP = 98.5;
export function guess(e) {
  const [, mb, cod, res, min] = e; if (!(mb > 0 && cod > 0 && res > 0 && min > 0)) return null; const h = res >= 2160 ? 2160 : res >= 1080 ? 1080 : res >= 720 ? 720 : 480, all = mb * 8 / min / 60;
  // tira o som da conta; formato antigo precisa de mais dados para a mesma imagem; 4K é visto como numa TV 1080p
  const r = Math.max(all * .5, all - SOUND[h]) * (cod < 4 ? .6 : 1) / (h === 2160 ? 1.6 : 1), [cap, a, b] = CURVE[cod >= 5 && cod < 8 ? 5 : 4][Math.min(h, 1080)];
  return { v: Math.max(20, Math.min(TOP, cap - a * r ** -b)), h, all };
}
const near5 = v => Math.round(v / TOP * 20) * 5, tint = v => near5(v) >= 90 ? 'g' : near5(v) >= 80 ? 'm' : 'r', LOOK = v => near5(v) >= 90 ? 'Imagem boa' : near5(v) >= 80 ? 'Imagem razoável' : 'Imagem fraca', mbs = x => x.toFixed(1).replace('.', ',') + ' Mb/s';
const soft = (v, long) => `<em class="ql ql-${tint(v)} est" title="Estimativa pelo formato, pela resolução e pela taxa de dados. ${LOOK(v)}.">${long ? 'Qualidade cerca de ' : '≈ '}${near5(v)}%</em>`;
// selo da linha do vídeo: a nota medida, se houver, ou a estimada
export const mark = (p, e) => { const g = pill(p, e); if (g) return g; const q = guess(e); return q ? soft(q.v) : ''; };
// topo da página do título: o que foi medido e, para o resto, a estimativa
export const head = i => {
  const G = i.files.filter(e => !of(from(i, e), e)).map(guess).filter(Boolean), done = title(i); if (!G.length) return done; const v = G.reduce((s, q) => s + q.v, 0) / G.length, low = Math.min(...G.map(q => q.v)), R = [...new Set(G.map(q => q.h))], all = G.reduce((s, q) => s + q.all, 0) / G.length;
  return `${done ? done + '<br>' : ''}${soft(v, 1)} <small>${LOOK(v)}. Estimada ${done || G.length > 1 ? `em ${vids(G.length)}` : ''} pela taxa de ${mbs(all)}${R.length === 1 ? ` em ${R[0] === 480 ? '480p ou menos' : R[0] === 2160 ? '4K' : R[0] + 'p'}` : ''}${near5(low) < near5(v) - 5 ? `. O mais fraco tem cerca de ${near5(low)}%` : ''}.</small>`;
};
// linha para a ficha do vídeo
export const sheet = (p, e) => { const m = line(p, e); if (m) return m; const q = guess(e); return q ? `${soft(q.v)} ${LOOK(q.v)}. É uma estimativa por ${mbs(q.all)}: pode variar uns ${q.h >= 1080 ? 5 : 10} pontos.${q.h < 1080 ? ` Aqui ${q.h === 480 ? 'a resolução baixa' : 'a resolução 720p'} também pesa.` : ''}` : ''; };
export const line = (p, e) => { const r = of(p, e); return r ? `${pill(p, e).replace('>Qualidade ', '>')} do original. Nota VMAF ${dec(r.n)}. ${WORD(r.n)}.` : ''; };
// pares que fazem sentido medir: o corte da intro e outras versões têm tempos diferentes
export const fit = L => L.filter(([, b]) => b.k === undefined || b.k === 'hevc');

/* ---------- medir ---------- */
let prog = null;
const load = () => prog ||= (async () => { const r = await fetch(new URL('./lib/vmaf.wasm' + V, import.meta.url)); if (!r.ok) throw Error('não consegui baixar o medidor'); return WebAssembly.compile(await r.arrayBuffer()); })().catch(e => { prog = null; throw e; });
async function crew(n) {
  const mod = await load();
  const W = []; let dead = null; const fail = e => { dead ||= e; for (const w of W) w.bad?.(dead); };
  for (let k = 0; k < n; k++) { const w = new Worker(new URL('./vmaf.js' + V, import.meta.url), { type: 'module' }); w.onerror = e => { e.preventDefault(); fail(Error('o medidor não abriu neste navegador')); }; w.postMessage({ mod }); W.push(w); }
  const ask = (w, m, beat) => new Promise((ok, no) => { if (dead) { no(dead); return; } w.bad = no; w.onmessage = e => { if (e.data.beat) beat(e.data.beat); else ok(e.data); }; w.postMessage(m); });
  return { W, ask, fail, end: () => W.forEach(w => w.terminate()) };
}
let turn = 0;
async function measure(team, a, b, secs, on, stop) {
  const n = Math.max(1, Math.min(CLIPS, Math.floor(secs / (LONG * 1.5)))), d = Math.min(LONG, secs), J = Array.from({ length: n }, (_, k) => ({ k: 0, top: k % 4 === 0, t: Math.max(0, Math.round((secs * (k + .5) / n - d / 2) * 1000) / 1000) })), R = [], k = ++turn;
  let next = 0, seen = Date.now(); const show = () => on(J.reduce((s, j) => s + Math.min(1, j.k), 0) / n); let halt; const watch = setInterval(() => { if (stop()) halt(Error('parado')); else if (Date.now() - seen > 120000) halt(Error('o vídeo parou de responder')); }, 300);
  const end = new Promise((_, no) => { halt = no; }); end.catch(() => {});
  try {
    await Promise.race([end, Promise.all(team.W.map(async w => {
      while (next < n && !stop()) {
        const j = J[next++], r = await team.ask(w, { id: k, a, b, k, t: j.t, d, top: j.top }, q => { j.k = q / (d * 24); seen = Date.now(); show(); }); seen = Date.now(); j.k = 1; show();
        if (r.bad) throw Error(r.bad === 'codec' ? 'este navegador não abre um dos dois vídeos' : r.bad === 'size' ? 'os dois têm tamanhos de imagem diferentes' : 'o medidor não conseguiu ler o vídeo'); if (r.S.length) R.push({ t: j.t, ...r });
      }
    }))]);
  } finally { clearInterval(watch); }
  if (stop()) throw Error('parado'); const F = R.flatMap(r => r.S), T = R.flatMap(r => r.T || []), lost = R.reduce((s, r) => s + r.lost, 0);
  if (F.length < 12 || !T.length || lost > F.length * .2) throw Error('os quadros dos dois não batem'); const avg = L => L.reduce((s, x) => s + x, 0) / L.length, bad = R.map(r => [avg(r.S), r.t]).sort((x, y) => x[0] - y[0])[0], r1 = x => Math.round(x * 10) / 10;
  return { n: r1(avg(F)), m: r1(Math.max(avg(F), avg(T))), w: r1(bad[0]), t: Math.round(bad[1]) };
}
// L: pares [original, convertido]
export async function run(L) {
  L = fit(L); if (!L.length) { c.tell('Para medir, é preciso ter o original e o convertido. Aqui só há um deles.'); return; }
  if (!self.Worker || !self.VideoDecoder) { c.tell('Para medir, use o Chrome ou o Edge de um computador.'); return; }
  if (c.busy()) { c.tell('Espere terminar, ou clique em Parar.'); return; }
  const bad = [], ok = [], t0 = Date.now();
  await c.task(async (say, stop) => {
    const dark = lamp(); let team = null; say('Abrindo os vídeos', 0);
    try {
      for (let n = 0; n < L.length && !stop(); n++) {
        const [a, b] = L[n], name = base(b.p), show = k => { const q = (n + k) / L.length, left = q > .04 ? (Date.now() - t0) / q * (1 - q) / 1000 : 0; say(`Medindo a qualidade${L.length > 1 ? ` ${n + 1} de ${L.length}` : ''}: ${name}, ${Math.round(k * 100)}%${left > 5 ? `. Faltam uns ${left < 90 ? Math.round(left / 5) * 5 + ' s' : Math.round(left / 60) + ' min'}` : ''}`, q); }; show(0);
        try {
          const x = await c.file(a.p), y = x && await c.file(b.p); if (!x || !y) { if (!c.linked()) return; throw Error('não foi encontrado na pasta'); }
          const M = await import('mediabunny'), secs = Math.min(...await Promise.all([x, y].map(f => new M.Input({ source: new M.BlobSource(f), formats: M.ALL_FORMATS }).computeDuration())));
          team ||= await crew(Math.max(2, Math.min(CLIPS, (navigator.hardwareConcurrency || 4) - 3)));
          const r = await measure(team, x, y, secs, show, stop); (c.me.A ||= {})[b.p] = { ...r, b: b.e[1], o: a.e[1], d: new Date().toLocaleDateString('sv') }; c.keep(); ok.push([a, b]); c.redraw();
        } catch (e) { if (e.message === 'parado' || stop()) break; console.error(e); bad.push([name, e.name === 'Error' ? e.message : 'não consegui ler o vídeo']); team?.end(); team = null; }
      }
    } finally { team?.end(); dark(); }
  });
  if (!ok.length && !bad.length) return;
  if (ok.length) panel(ok, bad); else c.tell(`Não deu para medir: ${[...new Set(bad.map(x => x[1]))].join('; ')}.`);
}

/* ---------- resultado ---------- */
export function panel(L, bad = []) {
  const { E } = c, R = L.map(([a, b]) => [a, b, of(b.p, b.e)]).filter(x => x[2]); if (!R.length) return; last = R; const s = sum(R.map(x => x[2])), was = R.reduce((t, x) => t + x[0].e[1], 0), is = R.reduce((t, x) => t + x[1].e[1], 0), k = pct(s), worst = R.reduce((x, y) => y[2].w < x[2].w ? y : x);
  $('qln').innerHTML = `<div class="qbig ql-${tone(s.n)}"><strong>${k}%</strong><span>da qualidade do original</span></div><div><b>${WORD(s.n)}</b><p>Perdeu ${100 - k}% da qualidade e ficou ${Math.round((1 - is / Math.max(1, was)) * 100)}% menor: ${c.gb(was)} para ${c.gb(is)}.</p><p class="sub">Nota VMAF ${dec(s.n)}. O máximo possível ${R.length > 1 ? 'nestes vídeos' : 'neste vídeo'} é ${dec(s.m)}.</p></div>`;
  $('qll').innerHTML = R.map(([a, b, r], n) => `<div class="cp"><div><b>${E(base(b.p))}</b><span>${c.gb(a.e[1])} <i>→</i> ${c.gb(b.e[1])}. Nota ${dec(r.n)}. Pior trecho: ${dec(r.w)}, em ${clock(r.t)}</span></div>${pill(b.p, b.e)}<button data-qw="${n}">Ver o pior trecho</button></div>`).join('') + bad.map(([n, w]) => `<div class="cp"><div><b>${E(n)}</b><span>Não deu para medir: ${E(w)}.</span></div></div>`).join('');
  $('qlw').textContent = worst[2].w < 86 && worst[2].n >= 86 ? `Antes de apagar ${R.length > 1 ? 'os originais' : 'o original'}, veja o trecho de ${clock(worst[2].t)}${R.length > 1 ? ` de "${base(worst[1].p)}"` : ''}: foi o que mais perdeu.` : ''; $('qlw').hidden = !$('qlw').textContent;
  if (!$('qld').open) $('qld').showModal(); $('qld').scrollTop = 0;
}
$('qlz').onclick = () => $('qld').close();
$('qll').onclick = e => { const n = e.target.dataset.qw; if (n === undefined) return; const [a, b, r] = last[n]; $('qld').close(); c.face(a, { ...b, start: r.t }); };
