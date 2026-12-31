// Mensagem no início do vídeo: procura, mostra e tira, na página de um título e em Limpeza.
import { barred, catOf } from './names.js';
import { LABEL, foreign, kin, read, wipe } from './intro.js';
import { HIDE, folder, oops, stopped, why } from './disk.js';
import { intro } from './server.js';
import { pool } from './scan.js';
import { from } from './tree.js';

const $ = i => document.getElementById(i), num = n => n.toLocaleString('pt-BR'), vids = n => `${num(n)} ${n === 1 ? 'vídeo' : 'vídeos'}`, base = p => p.split('/').pop();
let c = null, now = null, shown = 15;
export const setup = x => { c = x; };

const brief = t => t.length > 90 ? t.slice(0, 88) + '…' : t;

// Vídeos que podem trazer mensagem. Em e[5] fica o texto: vazio quando não há, e nada quando ainda não foi lido.
const rows = L => L.flatMap(i => i.files.filter(e => LABEL.test(e[0])).map(e => ({ i, e, p: from(i, e) })));
const loud = R => R.filter(x => foreign(x.e[5], x.p));
const weight = R => R.reduce((a, x) => a + x.e[1], 0);
const groups = R => { const G = new Map(); for (const x of R) { const k = kin(x.e[5]); (G.get(k) || G.set(k, []).get(k)).push(x); } return [...G].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'pt')); };
const time = (t0, done, all) => { const m = done ? (Date.now() - t0) / done * (all - done) / 60000 : 0; return m > 1 ? `. Faltam uns ${Math.ceil(m)} min` : ''; };
// quantos têm mensagem, ou null quando já se sabe que nenhum tem
export const count = (i, only) => { const R = rows([i]).filter(x => !only || only.has(x.p)), n = loud(R).length; return n || (R.some(x => x.e[5] === undefined) ? 0 : null); };

// Lê o começo de cada arquivo. Nada muda na pasta.
async function find(R) {
  if (!R.length) return true;
  const h = await c.reach('read'); if (!h) return false;
  return c.task(async (say, stop) => {
    const F = folder(h), t0 = Date.now(); let n = 0;
    await pool(R, 12, async x => {
      try { const f = await F.file(x.p); if (f) x.e[5] = (await read(await f.h.getFile())).t; } catch { /* continua como não lido */ }
      if (++n % 10 === 0 || n === R.length) say(`Procurando mensagens: ${num(n)} de ${num(R.length)}${time(t0, n, R.length)}`, n / R.length);
    }, stop);
    c.saved(); return !stop();
  });
}

// O comando do servidor vale para a menor pasta que contém todos os vídeos.
const common = P => { let a = P[0].split('/'); if (P.length > 1) a.pop(); for (const p of P) { const b = p.split('/'); let k = 0; while (k < a.length && a[k] === b[k]) k++; a = a.slice(0, k); } return a.join('/'); };
const command = (only, key) => { const cat = c.cat(), pre = catOf(cat.root) ? cat.root + '/' : ''; return intro(cat.root, pre ? [] : Object.values(cat.cats).slice(0, 3), pre && (only + '/').startsWith(pre) ? only.slice(pre.length) : only, key); };

// where: de quem são os vídeos, para a frase. key: só uma das mensagens, na pasta toda.
export async function open(L, where, { only, key } = {}) {
  const mine = R => R.filter(x => (!only || only.has(x.p)) && (key === undefined || kin(x.e[5] || '') === key)), R = mine(rows(L));
  if (!R.length) { c.tell('Só vídeos MKV, WebM, MP4 e MOV guardam esse tipo de mensagem.'); return; }
  // quem já foi lido e não tinha nada não precisa de outra leitura
  if (!await find(R.filter(x => x.e[5] !== ''))) return;
  const X = loud(mine(rows(L))), blind = R.filter(x => x.e[5] === undefined).length, { E, gb } = c; c.say('');
  if (!X.length) { c.tell(blind ? `${vids(blind)} não ${blind === 1 ? 'abriu' : 'abriram'}. Releia a pasta e tente de novo.` : 'Nenhum destes vídeos tem mensagem gravada no arquivo. Se um texto aparece mesmo assim, ele faz parte da imagem, e só sai cortando o começo.'); return; }
  now = { X, cmd: command(key === undefined ? common(X.map(x => x.p)) : '', key) };
  $('np').textContent = `${vids(X.length)} ${where} ${X.length === 1 ? 'começa' : 'começam'} com um texto gravado dentro do arquivo. Só esse texto sai: imagem, som, legendas e nome do arquivo ficam iguais.`;
  $('nl').innerHTML = groups(X).map(([, G]) => `<details><summary><b>${E(brief(G[0].e[5]))}</b><span>${vids(G.length)}</span></summary>${G.slice(0, 200).map(x => `<p>${E(base(x.p))}</p>`).join('')}${G.length > 200 ? `<p>e mais ${num(G.length - 200)}</p>` : ''}</details>`).join('');
  $('ng').textContent = gb(weight(X)); $('nb').hidden = !blind; $('nb').textContent = blind ? `${vids(blind)} não ${blind === 1 ? 'abriu e ficou' : 'abriram e ficaram'} de fora.` : '';
  $('ny').textContent = X.length === 1 ? 'Tirar agora' : `Tirar de ${num(X.length)} agora`; $('ntc').showModal(); $('nx').focus();
}
$('nx').onclick = () => $('ntc').close();
$('nk').onclick = () => { $('ntc').close(); c.copy(now.cmd, 'tirar-mensagem-no-servidor.txt'); };
$('ny').onclick = async () => {
  const { X } = now; $('ntc').close();
  const h = await c.reach('readwrite'); if (!h) return;
  c.begin('tirar mensagens'); const F = folder(h), t0 = Date.now(), all = weight(X) || 1, bad = []; let ok = 0, row = 0, past = 0, denied = false, halt = false;
  try {
    for (let k = 0; k < X.length && !halt && !c.stopped(); k++) {
      const x = X[k]; c.say(`Tirando a mensagem: ${num(k + 1)} de ${num(X.length)}${time(t0, past, all)}. Deixe esta aba aberta.`, past / all, true);
      try {
        const f = await F.file(x.p); if (!f) throw oops(barred(x.p) ? HIDE : 'não foi encontrado na pasta');
        await wipe(f.h); x.e[5] = ''; ok++; row = 0;
      } catch (e) { bad.push(why(e)); denied ||= stopped(e); halt = e.halt || e.name === 'QuotaExceededError' || ++row >= (stopped(e) ? 2 : 5); }
      past += x.e[1];
    }
  } finally { c.end(false); }
  c.saved(); const left = X.length - ok - bad.length;
  c.tell((ok ? `Mensagem tirada de ${vids(ok)}. No VLC, agora aparece o nome do arquivo. ` : 'Nada mudou. ') + (left ? `Parei antes de ${vids(left)}. ` : '') + (bad.length ? `${num(bad.length)} não ${bad.length === 1 ? 'deu' : 'deram'} certo: ${[...new Set(bad)].join('; ')}. ` : '') + (denied ? 'Confira se o seu usuário pode gravar nessa pasta de rede.' : ''));
};

/* ---------- em Limpeza ---------- */
export function draw() {
  const cat = c.cat(); if (!cat) return;
  const R = rows(cat.items), X = loud(R), ask = R.filter(x => x.e[5] === undefined).length, G = groups(X), { E, gb } = c;
  $('itn').textContent = X.length ? num(X.length) : '';
  $('itl').innerHTML = (ask ? `<p class="act"><button class="pri" data-nfind>Procurar em ${ask === R.length ? 'todos os vídeos' : `${vids(ask)} que ${ask === 1 ? 'falta' : 'faltam'}`}</button></p><p class="sub">Lê só o começo de cada arquivo. Nada muda na pasta.</p>` : X.length ? '' : '<p class="sub">Nenhum vídeo com mensagem.</p>') +
    (X.length ? `<p class="sub"><b>${vids(X.length)} com mensagem, ${gb(weight(X))} no total.</b> Para tirar de todos, o jeito rápido é no próprio servidor, em poucos minutos:</p>
<ol class="sub"><li>Clique em "Copiar comando".</li><li>No TrueNAS, abra <b>System</b> (ou System Settings), depois <b>Shell</b>. Cole e tecle Enter.</li><li>Ele mostra o que achou e só tira se você digitar <b>sim</b>. Dá para desfazer.</li><li>Volte aqui e clique em "Reler a pasta".</li></ol>
<p class="act"><button class="pri" data-ncopy>Copiar comando</button></p>
${G.slice(0, shown).map(([, L], k) => { const T = [...new Set(L.map(x => x.i.n))]; return `<div class="cp"><div><b>${E(brief(L[0].e[5]))}</b><small>${E(T.slice(0, 3).join(', '))}${T.length > 3 ? ` e mais ${num(T.length - 3)}` : ''}</small><span>${vids(L.length)}, ${gb(weight(L))}</span></div><button data-ngo="${k}">Tirar</button></div>`; }).join('')}${G.length > shown ? `<button class="more" data-nmore>Mostrar mais ${Math.min(40, G.length - shown)}</button>` : ''}` : '');
}
$('itl').onclick = async e => {
  const d = e.target.dataset, cat = c.cat();
  if ('nmore' in d) { shown += 40; draw(); }
  else if ('nfind' in d) { if (await find(rows(cat.items).filter(x => x.e[5] === undefined))) { const n = loud(rows(cat.items)).length; c.tell(n ? `Achei mensagem em ${vids(n)}.` : 'Nenhum vídeo com mensagem.'); } }
  else if ('ncopy' in d) c.copy(command('', undefined), 'tirar-mensagens-no-servidor.txt');
  else if (d.ngo) { const [key, L] = groups(loud(rows(cat.items)))[d.ngo] || []; if (L) open([...new Set(L.map(x => x.i))], 'da pasta', { key }); }
};
