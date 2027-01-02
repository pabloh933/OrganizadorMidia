// Casos que já deram problema ou que não podem dar. Uso: node tests/casos.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { disk } from './servidor.mjs';
import { erase, folder, relocate } from '../disk.js';
globalThis.document = { getElementById: () => ({}) };
const { duplicate, match, seek } = await import('../backup.js');
const { sps } = await import('../hevc.js');
const { common, find, widen } = await import('../opening.js');
import { away, recount, remap, sane } from '../catalog.js';
import { barred, cleanName, epTitle, legal, safe, seasonDir, seasonOfFolder } from '../names.js';
import { moves, alike, pairs, aside, origin, trail } from '../tree.js';
import { buildCatalog } from '../scan.js';
import { study } from '../gaps.js';
import { BASE } from '../pattern.js';

const v = t => new Blob([t]), job = (from, to) => ({ from, to, mb: 0 }), T = [], test = (n, f) => T.push([n, f]);
const text = async (S, p) => { let d = S.node; for (const s of p.split('/')) d = d.ch.get(s.toLowerCase()); return d.data.text(); };
const cat = files => { const c = { v: 1, root: 'midia', cats: {}, items: [], extra: [], held: [], gaps: [], empty: [], same: [] }; for (const [id, k, L, n] of files) c.items.push({ id, top: id.split('/')[0], c: k, r: id.split('/').pop(), n: n || cleanName(id.split('/').pop()), d: k, loose: 0, j: 0, x: 0, files: L.map(e => [e, 500, 5, 1080, 22]) }); return c; };
const opt = { season: 'Temporada', ren: true, dir: true, sea: true, fmt: 'H265', k4: false, tpl: { ...BASE } }, cur = i => ({ s: 'ok', n: i.n, d: i.d }), label = c => ({ F: 'Filmes', S: 'Series', D: 'Desenhos' })[c];
const plan = c => moves(c.items, cur, label, opt, true, {}, c.extra).map(m => [m[0], m[1]]);

test('a intro é o trecho que se repete, mesmo em tempos diferentes', () => {
  let s = 7; const r = n => Array.from({ length: n }, () => [(s = Math.imul(s, 1103515245) + 12345 >>> 0) ^ s >>> 9, (s = Math.imul(s, 1103515245) + 12345 >>> 0) ^ s >>> 7].map(x => x >>> 0));
  const I = r(40), A = [...r(12), ...I, ...r(200)], B = [...r(31), ...I.map((x, k) => k === 9 ? null : [x[0] ^ 5, x[1]]), ...r(150)];
  const m = common(A, B, 10); assert.deepEqual(m.slice(0, 3), [12, 31, 40]); assert.equal(find(I, B), 31); assert.equal(find(I, r(200)), null); assert.equal(common(r(200), r(200), 10), null);
  const J = r(20), C = [...r(4), ...I, ...r(30), ...J, ...r(90)], E = [...r(9), ...I, ...r(30), ...J, ...r(90)], n = common(C, E, 10), w = widen(C, E, n); assert.deepEqual([w[0], w[1].length, w[1].filter(Boolean).length], [4, 90, 60]); assert.equal(find(w[1], E), 9);
});
test('cada máquina tem a sua pasta de convertidos, e todas acompanham o original', () => {
  const e = (n, k) => [n, 9, k, 1080, 20, ''], c = cat([['Desenhos/Casa', 'D', []]]), i = c.items[0], f = 'x/casa s01e02 Dia.mkv'; i.n = 'Casa';
  i.files = [e(f, 4), ...['Convertidos H265', 'Convertidos H265 (Windows)', 'Convertidos H265 (Windows 2)', 'Convertidos H265 (Mac)'].map(d => e(d + '/' + f, 5))];
  assert.deepEqual(pairs(i).map(x => x[0][0]), [f, f, f, f]);
  const M = moves([i], cur, label, opt, true, {}), to = M.map(m => m[1]), h = to[0].split('/').slice(0, 2).join('/');
  assert.equal(new Set(to).size, 5); for (const m of M.slice(1)) assert.ok(m[1].startsWith(h + '/' + m[0].split('/')[2] + '/'), m[1]);
});
test('o convertido acompanha o original e só entra no lugar dele quando ele sai', () => {
  const e = (n, k) => [n, 9, k, 1080, 20, ''], c = cat([['Desenhos/Casa', 'D', []]]), i = c.items[0]; i.n = 'Casa'; i.files = [e('Convertidos H265/x/casa s01e02 Dia.mkv', 5), e('x/casa s01e02 Dia.mkv', 4)];
  assert.equal(pairs(i).length, 1); const to = ov => new Map(moves([i], cur, label, opt, true, ov).map(m => [m[0], m[1]])), a = to({}), o = a.get('Desenhos/Casa/x/casa s01e02 Dia.mkv'), h = o.split('/').slice(0, 2).join('/');
  assert.equal(a.get('Desenhos/Casa/Convertidos H265/x/casa s01e02 Dia.mkv'), h + '/Convertidos H265' + o.slice(h.length));
  i.files = i.files.slice(0, 1); assert.match([...to({}).values()][0], /^Desenhos\/Casa[^/]*\/Temporada 01\/[^/]+\.mkv$/);
});
test('o começo do H.264 diz bits, entrelaçado e cor', () => {
  const read = h => sps(Uint8Array.from(h.match(/../g), x => parseInt(x, 16)));
  const a = read('0164001fffe100186764001facd9405005bb011000003e90000bb800f183196001000568ebecb22cfdf8f800'), i = read('01640020ffe1001967640020acd940500bbf2e022000007d2000177003e2c5b2c001000468febcb0fdf8f800'), t = read('016e001fffe10019676e001fa6cd9405005bb01100000303e90000bb800f18319601000468efbcb0fdfafa00'), c = read('0164001fffe1001b6764001facd9405005bb016e0a0a0a800001f480005dc0078c18cb01000468efbcb0fdf8f800');
  assert.deepEqual([a.w, a.h, a.depth, a.flat, a.colour], [1280, 720, 8, true, undefined]); assert.equal(i.flat, false); assert.equal(t.depth, 10); assert.deepEqual([c.full, c.colour], [1, [5, 5, 5]]);
});
test('pasta com vídeo que o Chrome esconde nunca sai', async () => {
  const S = disk({ 'Desenhos/Show/1/a.mkv': v('a'), 'Desenhos/Show/1/Quem é?.mkv': v('b') });
  const r = await relocate(S.root, [job('Desenhos/Show/1/a.mkv', 'Desenhos/Show Novo/Temporada 01/a.mkv')]);
  assert.deepEqual(S.list(), ['Desenhos/Show Novo/Temporada 01/a.mkv', 'Desenhos/Show/1/Quem é?.mkv']); assert.deepEqual(r.hidden, ['Desenhos/Show/1']);
  const E = await erase(S.root, [{ p: 'Desenhos/Show Novo/Temporada 01/a.mkv', mb: 0 }]); assert.deepEqual(E.dirs, ['Desenhos/Show Novo/Temporada 01', 'Desenhos/Show Novo']); assert.deepEqual(S.list(), ['Desenhos/Show/1/Quem é?.mkv']);
});
test('pasta que só muda maiúsculas ganha o nome novo', async () => {
  const S = disk({ 'Desenhos/Hora - h265/1/a.mkv': v('a'), 'Desenhos/Hora - h265/1/b.mkv': v('b'), 'Desenhos/Hora - h265/.DS_Store': v('x') });
  const r = await relocate(S.root, ['a', 'b'].map(x => job(`Desenhos/Hora - h265/1/${x}.mkv`, `Desenhos/Hora - H265/Temporada 01/${x}.mkv`)));
  assert.equal(r.bad.length, 0); assert.deepEqual(S.list(), ['Desenhos/Hora - H265/Temporada 01/a.mkv', 'Desenhos/Hora - H265/Temporada 01/b.mkv']);
});
test('não grava por cima quando não deu para conferir o destino', async () => {
  const S = disk({ 'Filmes/a.mkv': v('novo'), 'Filmes/X/a.mkv': v('antigo') }, { fail: (o, p) => o === 'file' && p === 'Filmes/X/a.mkv' ? 'UnknownError' : null });
  const r = await relocate(S.root, [job('Filmes/a.mkv', 'Filmes/X/a.mkv')]); assert.equal(r.bad.length, 1); assert.equal(await text(S, 'Filmes/X/a.mkv'), 'antigo'); assert.equal(await text(S, 'Filmes/a.mkv'), 'novo');
});
test('não grava por cima de um arquivo que existe, só de sobra vazia', async () => {
  const S = disk({ 'Filmes/a.mkv': v('novo'), 'Filmes/X/a.mkv': v('antigo'), 'Filmes/b.mkv': v('b'), 'Filmes/X/b.mkv': v('') });
  const r = await relocate(S.root, [job('Filmes/a.mkv', 'Filmes/X/a.mkv'), job('Filmes/b.mkv', 'Filmes/X/b.mkv')]); assert.equal(r.bad[0][1], 'já existe um arquivo com esse nome no destino'); assert.equal(await text(S, 'Filmes/X/a.mkv'), 'antigo'); assert.equal(await text(S, 'Filmes/X/b.mkv'), 'b');
});
test('troca de nomes entre dois arquivos', async () => {
  const S = disk({ 'S/1.mkv': v('um'), 'S/2.mkv': v('dois') }), r = await relocate(S.root, [job('S/1.mkv', 'S/2.mkv'), job('S/2.mkv', 'S/1.mkv')]);
  assert.equal(r.bad.length, 0); assert.equal(await text(S, 'S/1.mkv'), 'dois'); assert.equal(await text(S, 'S/2.mkv'), 'um'); assert.equal(S.list().length, 2);
});
test('disco cheio desfaz a cópia e mantém o original', async () => {
  const S = disk({ 'Filmes/a.mkv': v('a') }, { nomove: true, fail: o => o === 'write' ? 'QuotaExceededError' : null }), r = await relocate(S.root, [job('Filmes/a.mkv', 'Filmes/A/a.mkv')], null, null, true);
  assert.equal(r.bad[0][1], 'faltou espaço no servidor'); assert.deepEqual(S.list(), ['Filmes/a.mkv']);
});
test('arquivo volta para a pasta principal', async () => {
  const S = disk({ 'Duplicatas/Filme.mkv': v('f') }); await relocate(S.root, [job('Duplicatas/Filme.mkv', 'Filme.mkv')]); assert.deepEqual(S.list(), ['Filme.mkv']);
});
test('miniaturas do servidor saem com a pasta, vídeo dentro delas não', async () => {
  const S = disk({ 'Filmes/A/.@__thumb/s1.mkv': v('t'), 'Filmes/A/v.mkv': v('v'), 'Filmes/B/.@__thumb/filme.mkv': new Blob([new Uint8Array(3e6)]), 'Filmes/B/v.mkv': v('v') });
  await erase(S.root, ['A', 'B'].map(x => ({ p: `Filmes/${x}/v.mkv`, mb: 0 }))); assert.deepEqual(S.list(), ['Filmes/B/.@__thumb/filme.mkv']);
});
test('excluir uma cópia exige que a outra exista', async () => {
  const S = disk({ 'A/a.mkv': v('a') }), r = await erase(S.root, [{ p: 'A/a.mkv', mb: 0, keep: [['B/a.mkv', 0]] }]); assert.equal(r.ok.length, 0); assert.deepEqual(S.list(), ['A/a.mkv']);
});
test('nomes que o Chrome recusa', () => {
  for (const n of ['a?.mkv', 'a: b', 'fim ', 'fim.', ' ini', '~a', '..x', 'x\u200by', 'con', 'NUL.mkv', 'desktop.ini', 'a.url']) assert(barred(n), n);
  for (const n of ['.oculto', 'fim .mkv', 'p..mkv', 'a~b.mkv', 'conto.mkv', 'com10.mkv', '100% ok!.mkv']) assert(!barred(n), n);
  assert.equal(legal('Filmes/Quem é? /A: B.mkv'), 'Filmes/Quem é/A B.mkv');
});
test('outro disco: acha pelo conteúdo, copia o que falta e não troca o que existe', async () => {
  const big = k => new Blob([new Uint8Array(3e6).fill(k)]), A = disk({ 'Filmes/A/a.mkv': big(1), 'Filmes/B/b.mkv': big(2), 'Filmes/C/c.mkv': big(3), 'Filmes/D/d.mkv': big(4) }), B = disk({ 'Filmes/Velho/x.mkv': big(1), 'Filmes/C/c.mkv': v('outro'), 'Filmes/D/d.mkv': v(''), 'Filmes/Extra/e.mkv': big(9) });
  const files = [['Filmes/Velho/x.mkv', 3e6], ['Filmes/C/c.mkv', 5], ['Filmes/D/d.mkv', 0], ['Filmes/Extra/e.mkv', 3e6]], links = {}, M = 'ABCD'.split('').map(x => ({ p: `Filmes/${x}/${x.toLowerCase()}.mkv`, mb: 3 })), o = S => async p => (await folder(S.root).file(p)).h.getFile();
  await seek(match(M, files, links).miss, files, links, o(A), o(B)); assert.deepEqual(links, { 'Filmes/A/a.mkv': 'Filmes/Velho/x.mkv' });
  const r = match(M, files, links); assert.deepEqual(r.miss.map(x => x.p), ['Filmes/B/b.mkv', 'Filmes/D/d.mkv']); assert.deepEqual(r.more.map(f => f[0]), ['Filmes/Extra/e.mkv']); assert.equal(r.diff.length, 1);
  const q = await duplicate(A.root, B.root, M.map(x => ({ from: x.p, to: x.p }))); assert.deepEqual(q.ok.map(x => x[0]), ['Filmes/A/a.mkv', 'Filmes/B/b.mkv', 'Filmes/D/d.mkv']); assert.equal(await text(B, 'Filmes/C/c.mkv'), 'outro'); assert.equal(A.list().length, 4); assert.equal(B.size('Filmes/D/d.mkv'), 3e6);
});
test('outro disco cheio, com erro ou parado não deixa pedaço', async () => {
  for (const [fail, stop] of [[o => o === 'write' ? 'QuotaExceededError' : null], [o => o === 'close' ? 'UnknownError' : null], [() => null, (k => () => k++ > 0)(0)]]) { const A = disk({ 'Filmes/A/a.mkv': v('a') }), B = disk({ 'z.txt': v('z') }, { fail }), r = await duplicate(A.root, B.root, [{ from: 'Filmes/A/a.mkv', to: 'Filmes/A/a.mkv' }], null, stop); assert.equal(r.ok.length, 0); assert.deepEqual(B.list(), ['z.txt']); assert.deepEqual(A.list(), ['Filmes/A/a.mkv']); }
});
test('sinais que o Windows mostra trocados saem do nome novo', () => {
  assert.equal(safe('Quem Vai\uf025 1080p'), 'Quem Vai 1080p'); assert.equal(cleanName('Longa O Rei\uf028'), 'Longa O Rei'); assert.equal(epTitle(' - Jer\uf022 O Verme \uf020Amigo\uf020 1080P.mkv'), 'Jer O Verme Amigo'); assert.equal(legal('Filmes/A\uf022 B/c\uf025.mkv'), 'Filmes/A B/c.mkv');
  const c = sane({ v: 1, items: [{ id: 'Desenhos/Casa\uf028', c: 'D', n: 'Casa\uf028', files: [['Casa S01E01 - Quem\uf025 1080p.mkv', 500, 5, 1080, 22]] }] }); assert.equal(c.items[0].n, 'Casa'); assert.deepEqual(plan(c)[0], ['Desenhos/Casa\uf028/Casa S01E01 - Quem\uf025 1080p.mkv', 'Desenhos/Casa - 1080p - H265/Temporada 01/Casa - S01E01 - Quem.mkv']);
});
test('títulos de episódio sem pedaço de etiqueta', () => {
  assert.equal(epTitle(' [Bd 1080P][Dual Áudio].mkv'), ''); assert.equal(epTitle(' - Todos (Audio Tvrip).mkv'), 'Todos'); assert.equal(epTitle(' (2).mkv'), ''); assert.equal(epTitle(' - O Retorno (2).mkv'), 'O Retorno (2)'); assert.equal(epTitle(' - Fim (organizando).mkv'), 'Fim'); assert.equal(epTitle(' - Fim - AMZN.mkv'), 'Fim');
});
test('dois filmes de mesmo nome não caem na mesma pasta', () => {
  const c = cat([['Filmes/Lenda 1998 1080p', 'F', ['a.mkv']], ['Filmes/Lenda 2020', 'F', ['b.mkv']]]); opt.tpl = { ...BASE, F: '{nome}', M: '{nome}' };
  const P = plan(c); opt.tpl = { ...BASE }; assert.equal(alike(c.items, cur).size, 1); assert.deepEqual(P.map(x => x[1]), ['Filmes/Lenda (1998)/Lenda (1998).mkv', 'Filmes/Lenda (2020)/Lenda (2020).mkv']);
});
test('organizar duas vezes não muda mais nada, e o catálogo atualizado é igual ao de uma nova leitura', async () => {
  const c = cat([['Desenhos/Show - 1080p', 'D', ['1 Temporada/Show S01E01 - Um.mkv', '1 Temporada/Show S01E01 - Um 720p.mp4', '1 Temporada/S01E02.mkv', '2 Temporada/S01E03 - Tres.mkv', 'extra.mkv']], ['Filmes/Longa 2004 1080p', 'F', ['Longa.mkv']], ['Series/Casa', 'S', ['S01E01.mkv']]]);
  c.extra = ['Desenhos/Show - 1080p/1 Temporada/Show S01E01 - Um.pt-BR.srt', 'Desenhos/Show - 1080p/site.url']; remap(c, plan(c).filter(x => x[0] !== x[1]), [], new Map(c.items.map(i => [i.id, { n: i.n }])));
  const files = [...c.items.flatMap(i => i.files.map(e => [i.id + '/' + e[0], e[1] * 1e6])), ...c.extra.map(p => [p, 1]), ...c.held.map(h => [h[0], h[1] * 1e6])].map(([p, size]) => ({ webkitRelativePath: 'midia/' + p, size }));
  const { cat: d, work } = await buildCatalog({ files }, c, () => {}, () => false), see = x => x.items.map(i => [i.id, i.c, i.n, i.d, i.j, i.files]); assert.deepEqual(see(d), see(c)); assert.equal(work.length, 0); assert.deepEqual(plan(d).filter(x => x[0] !== x[1]), []);
});
test('pasta de temporada como "1 Temporada", e quem tinha outro jeito passa para ele', () => {
  const c = cat([['Desenhos/Show', 'D', ['Temporada 01/Show - S01E01 - Um.mkv', 'Season 02/Show - S02E01 - Dois.mkv', '3 Temporada/Show - S03E01 - Tres.mkv', '10ª Temporada/Show - S10E01 - Dez.mkv', 'Show - S11E01.mkv']]]); opt.season = '1'; const P = plan(c); opt.season = 'Temporada';
  assert.deepEqual(P.map(x => x[1].split('/')[2]), ['1 Temporada', '2 Temporada', '3 Temporada', '10 Temporada', '11 Temporada']); assert.deepEqual([1, 10, 0].map(n => seasonOfFolder(seasonDir('1', n) + '/x')), [1, 10, 0]);
  assert.deepEqual(['1', 'Temporada', 'Season'].map(k => seasonDir(k, 3)), ['3 Temporada', 'Temporada 03', 'Season 03']);
});
test('para revisar fica na pasta do arquivo e acompanha quando ela muda de nome', () => {
  const c = cat([['Series/Casa', 'S', ['S01/Casa - S01E01.mkv', 'S01/Casa - S01E02.mkv']]]), cur = i => ({ n: i.n, d: i.c, s: 'ok' }), go = F => new Map(moves(c.items, cur, k => ({ F: 'Filmes', S: 'Series', D: 'Desenhos' })[k], opt, true, F).map(m => [m[0], m[1]]));
  assert.equal(go({ 'Series/Casa/S01/Casa - S01E02.mkv': 'rev' }).get('Series/Casa/S01/Casa - S01E02.mkv'), 'Series/Casa/Temporada 01/Para revisar/Casa - S01E02.mkv');
  const skip = moves(c.items, i => ({ n: i.n, d: i.c, s: 'skip' }), k => k, opt, true, { 'Series/Casa/S01/Casa - S01E02.mkv': 'rev' }).map(m => m[1]); assert(skip.includes('Series/Casa/S01/Para revisar/Casa - S01E02.mkv'));
  assert.deepEqual([origin('Para revisar/F/A/x.mkv'), origin('F/A/Para revisar/x.mkv'), origin('Duplicatas/F/x.mkv'), aside('F/A/Para revisar.mkv'), away('F/Para Revisar/x.mkv')], ['F/A/x.mkv', 'F/A/x.mkv', 'F/x.mkv', '', true]);
  assert.deepEqual(trail([{ from: 'S/Casa/S02/b.mkv', to: 'S/Casa X/S02/b.mkv' }, { from: 'S/Casa/S01/a.mkv', to: 'S/Casa X/1 Temporada/a.mkv' }], [['S/Casa/S01/Para revisar/a.mkv', 5], ['S/Casa/S03/Para revisar/c.mkv', 6], ['S/Outra/Para revisar/d.mkv', 7]]).map(j => j.to), ['S/Casa X/1 Temporada/Para revisar/a.mkv', 'S/Casa X/S03/Para revisar/c.mkv']);
});
test('legenda não troca de dono', () => {
  const c = cat([['Series/Casa', 'S', ['S01E01.mkv', 'S01E10.mkv']]]); c.extra = ['Series/Casa/S01E10.srt', 'Series/Casa/S01E01.en.srt', 'Series/Casa/S01E1.srt']; const P = new Map(plan(c));
  assert.equal(P.get('Series/Casa/S01E10.srt'), 'Series/Casa/Temporada 01/Casa - S01E10.srt'); assert.equal(P.get('Series/Casa/S01E01.en.srt'), 'Series/Casa/Temporada 01/Casa - S01E01.en.srt'); assert.equal(P.get('Series/Casa/S01E1.srt'), 'Series/Casa/Temporada 01/Para revisar/S01E1.srt');
});
test('subpasta que não abre mantém a leitura anterior', async () => {
  const S = disk({ 'Series/Casa/1/S01E01.mkv': v('a'), 'Series/Casa/2/S02E01.mkv': v('b') }), first = await buildCatalog({ handle: S.root }, null, () => {}, () => false);
  assert.equal(first.cat.items[0].files.length, 2); const bad = disk({ 'Series/Casa/1/S01E01.mkv': v('a'), 'Series/Casa/2/S02E01.mkv': v('b') }, { fail: (o, p) => o === 'entries' && p === 'Series/Casa/2/' ? 'NotReadableError' : null });
  const again = await buildCatalog({ handle: bad.root }, first.cat, () => {}, () => false); assert.equal(again.cat.items[0].files.length, 2); assert.deepEqual(again.cat.lost, ['Series/Casa/2']);
});
test('episódio escondido não conta como faltando', () => {
  const i = { c: 'S', id: 'Series/Casa', files: [['S01E01.mkv'], ['S01E03.mkv']] }; assert.deepEqual(study(i).miss, [[1, [2]]]); assert.deepEqual(study({ ...i, hid: ['Series/Casa/S01E02 - Quem?.mkv'] }).miss, []);
});
test('título gravado e data continuam no catálogo depois de guardar e mover', () => {
  const c = sane(JSON.parse(JSON.stringify({ v: 1, items: [{ id: 'Filmes/A', c: 'F', files: [['a.mkv', 5, 5, 1080, 90, 'SITE', 1.7e9], ['b.mkv', 5, 5, 1080, 90, undefined, 1.6e9], ['c.mkv', 5, 5, 1080, 90, '']] }] })));
  assert.equal(c.items[0].files[0][5], 'SITE'); assert.equal(c.items[0].files[1][5], undefined); assert.equal(c.items[0].files[1][6], 1.6e9); assert.equal(c.items[0].files[2].length, 6);
  remap(c, [['Filmes/A/b.mkv', 'Filmes/B (2001)/B.mkv']]); assert.equal(c.items.find(i => i.id === 'Filmes/B (2001)').files[0][6], 1.6e9);
});
test('catálogo estranho não entra', () => {
  assert.throws(() => sane({ v: 1, items: [{ id: 5 }] })); assert.throws(() => sane(null)); assert.throws(() => sane({ v: 1, items: [] }));
  const c = sane({ v: 1, items: [{ id: 'Filmes/A', c: 'F', files: [['a.mkv', '<img>', null], 7, ['', 1]], tv: { s: { 1: '3', x: 2 } } }], extra: [1, 'b'], same: [['a']], held: 'x' }); assert.deepEqual(c.items[0].files, [['a.mkv', 0, 0, 0, 0]]); assert.deepEqual(c.items[0].tv.s, { 1: 3 }); assert.deepEqual(c.extra, ['b']); assert.deepEqual(c.held, []); recount(c);
});
test('todo módulo importado existe, com o nome pedido e a mesma versão', () => {
  const at = new URL('../', import.meta.url), read = f => fs.readFileSync(new URL(f, at), 'utf8'), page = read('index.html'), map = JSON.parse(page.match(/<script type="importmap">(.*?)<\/script>/)[1]).imports, L = fs.readdirSync(at).filter(f => f.endsWith('.js'));
  const out = Object.fromEntries(L.map(f => { const t = read(f), S = new Set(); for (const [, k, x] of t.matchAll(/^export (?:async )?(function\*?|const|let|class) ([^\n]*)/gm)) for (const m of x.matchAll(/^const|(?:^|, )([\w$]+)(?= =|\()/g)) { if (m[1]) S.add(m[1]); if (k !== 'const' && k !== 'let') break; } for (const m of t.matchAll(/^export \{([^}]*)\}/gm)) m[1].split(',').forEach(x => S.add(x.trim())); return [f, S]; }));
  for (const f of L) for (const [, names, from] of read(f).matchAll(/^import (?:\{([^}]*)\}|\* as \w+) from '\.\/([\w.]+)';/gm)) { assert(out[from], `${f} pede ${from}`); assert(map['./' + from], `${from} não está no index.html`); for (const n of (names || '').split(',').map(x => x.trim().split(' as ')[0]).filter(Boolean)) assert(out[from].has(n), `${f} pede ${n} de ${from}`); }
  assert.equal(new Set([...page.matchAll(/\?v=(\d+)/g)].map(m => m[1])).size, 1);
});

let bad = 0; for (const [n, f] of T) try { await f(); console.log('ok   ', n); } catch (e) { bad++; console.log('FALHOU', n, '\n', e.message); }
console.log(bad ? `${bad} falharam` : `${T.length} casos certos`); process.exitCode = bad ? 1 : 0;
