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
// Sem um original para comparar, há duas contas. As duas saíram de 295 medições VMAF, com trechos de uns 20 vídeos (desenhos, séries e filmes)
// gravados em várias compressões e comparados com o 1080p de origem. Nota = 101 - e^(...).
// RATE: só pelo formato, pela resolução e pela taxa de dados. Erro médio: 5 a 7 pontos, e 10 em 480p.
// SEEN: lendo no arquivo o nível de compressão (QP) e a taxa real da imagem. Em H.265 o erro médio cai para 3 a 5 pontos; em H.264 fica em 6 a 7.
const RATE = { 4: { 1080: [2.711, -.427], 720: [2.749, -.307], 480: [3.042, -.226] }, 5: { 1080: [2.449, -.237], 720: [2.768, -.246], 480: [3.197, -.233] } };
const SEEN = { 4: { 1080: [1.3935, .0442, -.3106], 720: [1.9531, .0315, -.2467], 480: [2.3699, .0292, -.1768] }, 5: { 1080: [-1.1465, .1019, .0416], 720: [-.5028, .0991, .1301], 480: [.4952, .0875, .1864] } };
const OFF = { 4: { 1080: 6, 720: 6, 480: 7 }, 5: { 1080: 3, 720: 4, 480: 6 } }, SOUND = { 2160: .6, 1080: .4, 720: .25, 480: .15 }, TOP = 98.5, size = res => res >= 2160 ? 2160 : res >= 1080 ? 1080 : res >= 720 ? 720 : 480, clamp = v => Math.max(20, Math.min(TOP, v));
// e[7]: nota do arquivo analisado, vezes 10
export function guess(e) {
  const [, mb, cod, res, min] = e; if (!(mb > 0 && cod > 0 && res > 0)) return null; const h = size(res), all = min > 0 ? mb * 8 / min / 60 : 0; if (e[7] > 0) return { v: e[7] / 10, h, all, cod, seen: true }; if (!all) return null;
  // tira o som da conta; formato antigo precisa de mais dados para a mesma imagem; 4K é visto como numa TV 1080p
  const r = Math.max(all * .5, all - SOUND[h]) * (cod < 4 ? .6 : 1) / (h === 2160 ? 1.6 : 1), [a, b] = RATE[cod >= 5 && cod < 8 ? 5 : 4][Math.min(h, 1080)]; return { v: clamp(101 - Math.exp(a + b * Math.log(r))), h, all, cod };
}
// x: o que foi lido no arquivo, { q, r }. Compressão mais leve que a dos testes não sobe a nota: um arquivo regravado pode ser leve e já vir ruim.
export const note = (e, x) => { const h = size(e[3]), [a, b, d] = SEEN[e[2]][Math.min(h, 1080)]; return clamp(101 - Math.exp(a + b * Math.max(e[2] === 5 ? 27 : 15, x.q - (h === 2160 ? 3 : 0)) + d * Math.log(Math.max(.05, x.r) / (h === 2160 ? 1.6 : 1)))); };
const show = q => Math.round(q.v / TOP * (q.seen ? 100 : 20)) * (q.seen ? 1 : 5), tint = n => n >= 90 ? 'g' : n >= 80 ? 'm' : 'r', LOOK = n => n >= 90 ? 'Imagem boa' : n >= 80 ? 'Imagem razoável' : 'Imagem fraca', mbs = x => x.toFixed(1).replace('.', ',') + ' Mb/s';
const soft = (q, long) => { const n = show(q); return `<em class="ql ql-${tint(n)} ${q.seen ? 'seen' : 'est'}" title="${q.seen ? 'Analisado: nível de compressão lido dentro do arquivo' : 'Estimativa rápida, sem abrir o arquivo'}. ${LOOK(n)}.">${long ? q.seen ? 'Qualidade ' : 'Qualidade cerca de ' : '≈ '}${n}%</em>`; };
// selo da linha do vídeo: a nota medida, se houver, a analisada ou a estimada
export const mark = (p, e) => { const g = pill(p, e); if (g) return g; const q = guess(e); return q ? soft(q) : ''; };
// nota para comparar e listar: t é a faixa (g, m ou r), e sure diz se foi medida ou analisada
export const rank = (p, e) => { const r = of(p, e); if (r) return { v: pct(r), t: tone(r.n), sure: true }; const q = guess(e); return q && { v: show(q), t: tint(show(q)), sure: !!q.seen }; };
export const badge = (v, sure) => soft({ v: v / 100 * TOP, seen: sure });
// topo da página do título: o que foi medido e, para o resto, a nota analisada ou estimada
export const head = i => {
  const G = i.files.filter(e => !of(from(i, e), e)).map(guess).filter(Boolean), done = title(i); if (!G.length) return done; const mid = L => ({ v: L.reduce((s, q) => s + q.v, 0) / L.length, seen: L.every(q => q.seen) }), m = mid(G), low = G.reduce((a, q) => q.v < a.v ? q : a), n = G.filter(q => q.seen).length;
  return `${done ? done + '<br>' : ''}${soft(m, 1)} <small>${LOOK(show(m))}. ${n === G.length ? G.length > 1 ? `Média de ${vids(n)} analisados` : 'Analisado' : n ? `${n} de ${vids(G.length)} analisados, o resto é estimativa` : 'Estimativa rápida, ainda sem analisar'}${G.length > 1 && show(low) < show(m) - 5 ? `. O mais fraco tem ${low.seen ? '' : 'cerca de '}${show(low)}%` : ''}.</small>${G.some(q => q.cod === 4 || q.cod === 5) ? ` <button class="lk" data-u="grade">${n === G.length ? 'Analisar de novo' : 'Analisar agora'}</button>` : ''}`;
};
export const line = (p, e) => { const r = of(p, e); return r ? `${pill(p, e).replace('>Qualidade ', '>')} do original. Nota VMAF ${dec(r.n)}. ${WORD(r.n)}.` : ''; };
// linha da janela de comparar: o selo e de onde ele veio, porque nota medida e estimativa não se comparam
export const tag = (p, e) => { if (of(p, e)) return `${pill(p, e)}<small>do original, medido</small>`; const q = guess(e); return q ? `${soft(q, 1)}<small>${q.seen ? 'analisada no arquivo' : 'estimada, ainda sem medir'}</small>` : ''; };
// linha para a ficha do vídeo
export const sheet = (p, e) => { const m = line(p, e); if (m) return m; const q = guess(e); return q ? `${soft(q)} ${LOOK(show(q))}. ${q.seen ? `Analisado no arquivo: pode variar uns ${OFF[q.cod]?.[Math.min(q.h, 1080)] || 6} pontos.` : `Estimativa rápida: pode variar uns ${q.h >= 1080 ? 6 : q.h === 720 ? 7 : 10} pontos.`}${q.h < 1080 ? ` A resolução ${q.h === 480 ? 'baixa' : '720p'} também pesa.` : ''}` : ''; };

// pares que fazem sentido medir: o corte da intro e outras versões têm tempos diferentes
export const fit = L => L.filter(([, b]) => b.k === undefined || b.k === 'hevc');

/* ---------- analisar o que não tem original ---------- */
const able = e => (e[2] === 4 || e[2] === 5) && e[3] > 0;
export const can = able;
// L: [caminho, dados]. Só lê: pega o nível de compressão de uns 240 quadros, em 10 pontos do vídeo.
export async function grade(L, after) {
  const R = L.filter(([, e]) => able(e)), out = L.length - R.length; if (!R.length) { c.tell('A análise só serve para vídeos em H.264 e H.265.'); return; } if (c.busy()) { c.tell('Espere terminar, ou clique em Parar.'); return; }
  let n = 0, ok = 0, bad = 0, halt = false; const t0 = Date.now();
  await c.task(async (say, stop) => {
    const dark = lamp(); say('Abrindo os vídeos', 0);
    try {
      if (!await c.file(R[0][0]) && !c.linked()) { halt = true; return; } const M = await import('mediabunny'), { probe } = await import('./grade.js'); let next = 0, saved = Date.now();
      await Promise.all(Array.from({ length: Math.min(6, R.length) }, async () => {
        while (next < R.length && !stop()) {
          const [p, e] = R[next++]; let x = null; try { const f = await c.file(p); if (f) { let t; x = await Promise.race([probe(M, f, stop), new Promise((_, no) => { t = setTimeout(() => no(Error('demorou')), 60000); })]).finally(() => clearTimeout(t)); } } catch (z) { console.warn('análise', p, z); } if (stop()) return;
          if (x) { e[7] = Math.round(note(e, x) * 10); ok++; } else bad++; n++;
          const left = (Date.now() - t0) / n * (R.length - n) / 1000; say(`Analisando a qualidade: ${n.toLocaleString('pt-BR')} de ${R.length.toLocaleString('pt-BR')}${n > 8 && left > 5 ? `. Faltam uns ${left < 90 ? Math.round(left / 5) * 5 + ' s' : left < 5400 ? Math.round(left / 60) + ' min' : dec(left / 3600) + ' h'}` : ''}`, n / R.length);
          if (Date.now() - saved > 30000) { saved = Date.now(); c.store(); }
        }
      }));
      if (stop()) await new Promise(r => setTimeout(r, 50));
    } finally { dark(); if (ok) c.store(); }
  });
  if (halt) return; if (ok) { c.redraw(); after?.(); } const N = x => x.toLocaleString('pt-BR');
  c.tell(`${n < R.length ? `Parado. ${N(ok)} ${ok === 1 ? 'vídeo analisado ficou salvo' : 'vídeos analisados ficaram salvos'}, e você pode continuar depois.` : ok === 1 && !bad ? `Analisado: qualidade ${show(guess(R[0][1]))}%.` : `${N(ok)} ${ok === 1 ? 'vídeo analisado' : 'vídeos analisados'}.`}${bad ? ` ${N(bad)} não ${bad === 1 ? 'pôde ser lido e continua' : 'puderam ser lidos e continuam'} com a estimativa.` : ''}${out ? ` ${N(out)} ${out === 1 ? 'está' : 'estão'} em outro formato e ${out === 1 ? 'fica' : 'ficam'} com a estimativa.` : ''}`);
}
// quadro da pasta toda, na aba Formatos
const every = () => c.items().flatMap(i => i.files.map(e => [from(i, e), e, i]));
export function board() {
  const L = every().filter(x => able(x[1])), n = L.filter(x => x[1][7] > 0).length, K = { g: 0, m: 0, r: 0 }, N = x => x.toLocaleString('pt-BR');
  for (const [p, e] of every()) { const r = of(p, e), q = r ? null : guess(e); if (!r && !q) continue; K[r ? tone(r.n) : tint(show(q))]++; }
  const all = K.g + K.m + K.r;
  $('qbd').innerHTML = `<p class="sub">${n ? `${N(n)} de ${N(L.length)} vídeos analisados.${n < L.length ? ' Os outros têm só a estimativa rápida.' : ''}` : 'Por enquanto, as notas são uma estimativa rápida, feita sem abrir os vídeos.'} A análise lê dentro de cada arquivo quanto ele foi comprimido. Não muda nada na pasta.</p>${all ? `<div class="qsp" role="img" aria-label="${N(K.g)} bons, ${N(K.m)} razoáveis, ${N(K.r)} fracos">${['g', 'm', 'r'].map(k => K[k] ? `<i class="ql-${k}" data-wt="${k}" style="flex:${K[k]}"></i>` : '').join('')}</div><p class="qsl">${[['g', 'bons'], ['m', 'razoáveis'], ['r', 'fracos']].map(([k, t]) => `<button class="ql ql-${k}" data-wt="${k}" title="Ver a lista">${N(K[k])} ${t}</button>`).join(' ')}</p>` : ''}<p class="act"><button class="pri" data-grall>${!n ? 'Analisar a pasta toda' : n < L.length ? `Continuar: faltam ${N(L.length - n)}` : 'Analisar tudo de novo'}</button></p>`; c.listed();
}
export function gradeAll() { const L = every().filter(x => able(x[1])), R = L.filter(x => !(x[1][7] > 0)); return grade((R.length ? R : L).map(x => [x[0], x[1]]), board); }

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
