// Envio de um título organizado para um grupo do Telegram com tópicos: cria o tópico, manda a capa com a sinopse, o sticker de cada temporada e os vídeos em ordem.
// Usa um robô do próprio usuário. As chaves ficam só no navegador. Só lê a pasta.
import { VIDEO, episodeOf, nm, yearOf } from './names.js';
import { CONV, from } from './tree.js';
import { folder } from './disk.js';
import { get, tvdb } from './online.js';
import { isSub } from './clean.js';
import { lamp } from './mend.js';

const $ = i => document.getElementById(i), base = p => p.split('/').pop(), dirOf = p => p.slice(0, Math.max(0, p.lastIndexOf('/'))), num = n => n.toLocaleString('pt-BR'), vids = n => `${num(n)} ${n === 1 ? 'vídeo' : 'vídeos'}`;
// 4.000 pedaços de 512 KB é o que o Telegram aceita de um robô
export const MAX = 4000 * 524288, CAPTION = 1024;

/* ---------- contas, sem tela ---------- */
// Endereço de grupo, tópico ou mensagem: t.me/c/123/45/67, t.me/grupo/45 ou o número do grupo. Devolve { chat, topic }.
export function parse(t) {
  t = t.trim(); let m = t.match(/t\.me\/c\/(\d+)(?:\/(\d+))?/i); if (m) return { chat: Number('-100' + m[1]), topic: +m[2] || 0 };
  m = t.match(/^(-100\d{6,})$/) || t.match(/web\.telegram\.org\/\w+\/?#(-100\d{6,})/i); if (m) return { chat: +m[1], topic: 0 };
  m = t.match(/web\.telegram\.org\/\w+\/?#-(\d{6,})(?:[_/](\d+))?/i); if (m) return { chat: Number('-100' + m[1]), topic: +m[2] || 0 };
  m = t.match(/(?:t\.me\/|^@)([a-z]\w{3,})(?:\/(\d+))?/i); return m && !/^(addstickers|joinchat|c)$/i.test(m[1]) ? { chat: m[1], topic: +m[2] || 0 } : null;
}
export const pack = t => (t.trim().match(/(?:addstickers\/|^)(\w{3,})\/?$/i) || [])[1] || '';
// Os vídeos por temporada, na ordem de envio. Os convertidos que ainda esperam decisão ficam de fora.
export function order(i) {
  const S = new Map(); for (const e of i.files) {
    if (e[0].startsWith(CONV + '/') || !e[1]) continue; const q = i.c === 'F' ? null : episodeOf(e[0]), s = i.c === 'F' ? -1 : q ? q.s : 0;
    (S.get(s) || S.set(s, []).get(s)).push({ p: from(i, e), e, n: q ? q.e[0] : 1e6, l: q?.l || '' });
  }
  for (const L of S.values()) L.sort((a, b) => a.n - b.n || (a.l < b.l ? -1 : a.l > b.l ? 1 : 0) || a.p.localeCompare(b.p, 'pt', { numeric: true }));
  // especiais e extras vão no fim
  return [...S].sort((a, b) => (a[0] || 1e6) - (b[0] || 1e6)).map(([s, L]) => ({ s, L }));
}
// Título, anos e sinopse, cortada em fim de frase para caber na legenda da foto.
export function caption(name, years, plot) {
  const head = [name.replace(/\s*\(\d{4}\)\s*$/, '').toUpperCase(), years].filter(Boolean).join('\n'), room = CAPTION - head.length - 2; let t = (plot || '').replace(/\s+/g, ' ').trim();
  if (t.length > Math.min(room, 800)) { t = t.slice(0, Math.min(room, 800)); const k = Math.max(t.lastIndexOf('. '), t.lastIndexOf('! '), t.lastIndexOf('? ')); t = k > 80 ? t.slice(0, k + 1) : t.slice(0, t.lastIndexOf(' ')) + '…'; }
  return t ? `${head}\n\n${t}` : head;
}
const left = (i, r) => order(i).flatMap(x => x.L).filter(x => !r?.f?.[x.p]);

/* ---------- sinopse e anos ---------- */
async function about(i, name) {
  const n = name.replace(/\s*\([^)]*\)/g, '').trim(), y = yearOf(name) || '', r = { plot: '', years: String(y), img: '' };
  const safe = async f => { try { return await f(); } catch { return null; } };
  if (i.tv?.id) await safe(async () => { const s = await get(`https://api.tvmaze.com/shows/${i.tv.id}`), a = s?.premiered?.slice(0, 4), b = s?.ended?.slice(0, 4); if (a) r.years = !b ? `${a} - hoje` : a === b ? a : `${a} - ${b}`; r.img = (s?.image?.original || '').replace(/^http:/, 'https:'); });
  if (tvdb.token) await safe(async () => { const j = await get(`https://api4.thetvdb.com/v4/search?limit=5&type=${i.c === 'F' ? 'movie' : 'series'}&query=${encodeURIComponent(n)}${y ? '&year=' + y : ''}`, { headers: { Authorization: 'Bearer ' + tvdb.token } }), d = j?.data?.find(d => [d.name, ...Object.values(d.translations || {})].some(t => t && nm(t) === nm(n))) || j?.data?.[0]; r.plot = d?.overviews?.por || d?.overviews?.pt || ''; if (!r.years && d?.year) r.years = d.year; });
  if (!r.plot) await safe(async () => {
    const j = await get(`https://pt.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=6&prop=extracts&exintro=1&explaintext=1&exlimit=max&gsrsearch=${encodeURIComponent(`${n} ${i.c === 'F' ? 'filme' : i.c === 'D' ? 'série animada' : 'série'} ${y}`.trim())}`);
    const P = Object.values(j?.query?.pages || {}).filter(p => nm(p.title.replace(/\s*\([^)]*\)/g, '')) === nm(n) && p.extract).sort((a, b) => a.index - b.index); r.plot = P[0]?.extract || '';
  });
  return r;
}

/* ---------- conexão ---------- */
// K: chaves e grupos. R: o que já foi enviado de cada título: { g: grupo, t: tópico, h: capa enviada, s: última temporada anunciada, end, f: { caminho: MB } }
let c = null, K = { id: '', hash: '', token: '', F: '', S: '', D: '', seasons: '', final: '' }, R = {}, tg = null, key = '', sets = new Map(), make = null;
const store = () => c.put('telegram', { K, R });
export const ready = () => !!(K.id && K.hash && K.token);
const room = i => parse(K[i.c] || ''), KIND = { D: 'desenhos', S: 'séries', F: 'filmes' };
async function client() {
  const k = [K.id, K.hash, K.token].join('|'); if (tg && key === k) return tg; if (tg) { try { await tg.destroy?.(); } catch { /* já estava fora */ } tg = null; }
  if (make) { tg = await make(K); key = k; return tg; }
  const M = await import('./lib/mtcute.min.mjs'), x = new M.TelegramClient({ apiId: +K.id, apiHash: K.hash, storage: 'telegram-' + K.token.split(':')[0], disableUpdates: true });
  await x.start({ botToken: K.token }); x.Media = M.InputMedia; tg = x; key = k; return x;
}
const SAY = [[/ACCESS_TOKEN|BOT_TOKEN|TOKEN_INVALID/, 'o Telegram não aceitou o token do robô'], [/API_ID|API_HASH/, 'o api_id ou o api_hash não confere'], [/CHAT_ADMIN_REQUIRED|RIGHT_FORBIDDEN|CHAT_WRITE_FORBIDDEN|NOT_MODIFIED_RIGHTS/, 'o robô não tem permissão no grupo: coloque como administrador, podendo gerenciar tópicos e fixar mensagens'], [/CHANNEL_INVALID|CHANNEL_PRIVATE|PEER_ID_INVALID|CHAT_ID_INVALID|PEER|USERNAME/, 'o robô não achou o grupo: confira o link e se ele já foi colocado lá'], [/FORUM|TOPIC/, 'o grupo não está com os tópicos ligados, ou o tópico foi apagado'], [/STICKERSET/, 'não achei o pacote de stickers'], [/too large|PARTS_INVALID/i, 'o arquivo passa do limite do Telegram'], [/network|WebSocket|connect|timeout/i, 'a conexão com o Telegram caiu']];
export const why = e => { const t = `${e?.text || ''} ${e?.message || ''} ${e?.name || ''}`; return (SAY.find(x => x[0].test(t)) || [0, e?.said ? e.message : 'o Telegram devolveu um erro'])[1]; };
// Espera o tempo que o Telegram pede quando há mensagens demais.
async function calm(f, stop, say) {
  for (let k = 0; ; k++) try { return await f(); } catch (e) {
    const s = e?.seconds || +(`${e?.text || e?.message}`.match(/WAIT_(\d+)/) || [])[1]; if (!s || s > 1800 || k > 5) throw e;
    for (let z = s + 1; z > 0; z--) { if (stop()) throw Error('parado'); say?.(z); await new Promise(ok => setTimeout(ok, 1000)); }
  }
}
async function sticker(t, n) { const k = pack(t); if (!k) return null; if (!sets.has(k)) sets.set(k, await (await client()).getStickerSet(k)); return sets.get(k).stickers[n - 1]?.sticker || null; }

/* ---------- envio ---------- */
// o: { topic, name, text, img, pin, subs, end }. Cada passo é anotado assim que dá certo, então parar não repete nada.
async function send(i, o, say, stop) {
  const t = await client(), g = room(i), r = R[i.id] ||= { g: g.chat, t: 0, h: 0, s: null, end: 0, f: {} }, chat = r.g, to = () => ({ replyTo: r.t || undefined }), wait = s => say(`O Telegram pediu para esperar ${s} s`), keep = () => store(), go = f => calm(f, stop, wait);
  const text = s => s === -1 ? '' : s === 0 ? 'ESPECIAIS' : s >= 100 ? String(s) : `${s}ª TEMPORADA`, out = { ok: 0, bad: [], big: 0, note: '' };
  if (!r.t) { if (o.topic) { r.t = o.topic; r.h = 1; } else { say('Criando o tópico'); const m = await go(() => t.createForumTopic({ chatId: chat, title: o.name.slice(0, 120) })); r.t = m.id; } await keep(); }
  if (!r.h) {
    say('Mandando a capa'); let m = null;
    for (const u of new Set([o.img, o.img && o.img2].filter(Boolean))) { try { m = await go(() => t.sendMedia(chat, t.Media.photo(u, { caption: o.text }), to())); break; } catch (e) { if (e.message === 'parado') throw e; console.warn(e); } } if (o.img && !m) out.note = 'A capa não foi aceita, então mandei só o texto. ';
    if (!m && o.text) m = await go(() => t.sendText(chat, o.text, to())); r.h = 1; await keep();
    if (m && o.pin) try { await go(() => t.pinMessage({ message: m, chatId: chat, messageId: m.id })); } catch (e) { console.warn(e); out.note += 'Não consegui fixar a capa: falta essa permissão ao robô. '; }
  }
  const W = left(i, r), sum = W.reduce((a, x) => a + x.e[1], 0) || 1, t0 = Date.now(); let past = 0, row = 0, n = 0;
  const root = await c.reach('read'); if (!root) throw Object.assign(Error('a pasta não está disponível'), { said: true }); const F = folder(root);
  for (const { s, L } of order(i)) for (const x of L) {
    if (r.f[x.p]) continue; if (stop()) throw Object.assign(Error('parado'), { out }); n++;
    const tell = part => { const done = past + part * x.e[1], m = done > 30 ? (Date.now() - t0) / done * (sum - done) / 60000 : 0, sp = done / Math.max(1, (Date.now() - t0) / 1000); say(`Enviando ${num(n)} de ${num(W.length)}: ${base(x.p)}, ${Math.round(part * 100)}%${done > 10 ? `. ${sp.toFixed(1).replace('.', ',')} MB por segundo` : ''}${m > 90 ? `. Faltam umas ${Math.round(m / 60)} h` : m > 1 ? `. Faltam uns ${Math.ceil(m)} min` : ''}. Deixe esta aba aberta`, done / sum); };
    try {
      const h = await F.file(x.p); if (!h) throw Object.assign(Error('não foi encontrado na pasta'), { said: true }); const f = await h.h.getFile(); if (f.size > MAX) { out.big++; past += x.e[1]; continue; }
      if (s !== -1 && r.s !== s) { const k = s > 0 ? await sticker(K.seasons, s).catch(() => null) : null; await go(() => k ? t.sendMedia(chat, k.inputMedia || k, to()) : t.sendText(chat, text(s), to())); r.s = s; await keep(); }
      tell(0); const ab = new AbortController(), eye = setInterval(() => { if (stop()) ab.abort(); }, 300); let up = null;
      try { up = await t.uploadFile({ file: f, fileName: f.name, abortSignal: ab.signal, progressCallback: p => tell(p / f.size) }); } catch (e) { throw stop() ? Error('parado') : e; } finally { clearInterval(eye); }
      await go(() => t.sendMedia(chat, t.Media.document(up, { fileName: base(x.p) }), to())); r.f[x.p] = x.e[1]; out.ok++; row = 0; await keep();
      if (o.subs) for (const q of c.subs(x.p)) { const z = await F.file(q); if (z) { const sf = await z.h.getFile(); await go(() => t.sendMedia(chat, t.Media.document(sf, { fileName: base(q) }), to())); } }
    } catch (e) { if (e.message === 'parado' || stop()) throw Object.assign(Error('parado'), { out }); console.error(e); out.bad.push(why(e)); if (++row >= 3) break; }
    past += x.e[1]; if (row >= 3) break;
  }
  if (o.end && !r.end && !out.bad.length && !out.big && !left(i, r).length) { const k = await sticker(K.final, 1).catch(() => null); await go(() => k ? t.sendMedia(chat, k.inputMedia || k, to()) : t.sendText(chat, 'FINALIZADO', to())); r.end = 1; await keep(); }
  return out;
}

/* ---------- tela ---------- */
export async function setup(x) { c = x; make = x.fake || null; const o = await c.take('telegram'); if (o) { K = { ...K, ...o.K }; R = o.R || {}; } fill(); c.redraw(); }
function fill() { for (const k of ['id', 'hash', 'token', 'D', 'S', 'F', 'seasons', 'final']) $('tg_' + k).value = K[k] || ''; $('tgt').textContent = ''; steps(true); }
// marca o que já foi preenchido e deixa aberto só o próximo passo
function steps(go) {
  const v = k => $('tg_' + k).value.trim(), ok = { 1: v('token'), 2: v('id') && v('hash'), 3: v('D') || v('S') || v('F'), 4: v('seasons') || v('final') }, D = [...document.querySelectorAll('.tgs')]; for (const d of D) d.classList.toggle('ok', !!ok[d.dataset.ts]);
  const next = D.find(d => !ok[d.dataset.ts] && d.dataset.ts !== '4'); if (go) for (const d of D) d.open = d === next;
  $('tgp').textContent = next ? 'Leva uns 10 minutos e é uma vez só. Faça os passos em ordem e, no fim, clique em Salvar e testar.' : 'Tudo preenchido. Clique em Salvar e testar para conferir. Os passos continuam aqui se precisar.';
}
// o que dizer no botão da página do título
export const state = i => { const r = R[i.id]; if (!r?.t) return { t: 'Enviar para o Telegram', n: 0 }; const n = left(i, r).length; return n ? { t: 'Continuar no Telegram', n } : { t: 'No Telegram', n: 0, all: true }; };
// os arquivos mudaram de lugar ou de nome pelo site: a conta do que já subiu vai junto
export function moved(ok, went) {
  if (!Object.keys(R).length) return; const M = new Map(ok);
  for (const r of Object.values(R)) for (const p of Object.keys(r.f)) if (M.has(p)) { const v = r.f[p]; delete r.f[p]; r.f[M.get(p)] = v; }
  for (const [a, b, whole] of went) if (whole && a !== b && R[a] && !R[b]) { R[b] = R[a]; delete R[a]; } store();
}
let now = null, turn = 0;
export async function open(i) {
  if (c.busy()) { c.tell('Espere terminar, ou clique em Parar.'); return; } if (!ready() || !room(i)) { c.config('tg'); $('tgt').textContent = (ready() ? `Falta o link do grupo de ${KIND[i.c]}. Pode ser o mesmo dos outros.` : ''); return; }
  now = i; const me = ++turn, r = R[i.id], name = c.cur(i).n, S = order(i), all = S.flatMap(x => x.L), W = left(i, r), big = W.filter(x => x.e[1] * 1e6 > MAX), { E } = c, fresh = !r?.t;
  $('tgh').textContent = fresh ? `Enviar "${name}" para o Telegram` : `"${name}" no Telegram`; $('tgnew').hidden = !fresh; $('tgold').hidden = true; for (const b of $('tgm').querySelectorAll('[data-tm]')) b.setAttribute('aria-pressed', b.dataset.tm === 'new'); $('tgm').hidden = !fresh; $('tglink').value = '';
  $('tgname').value = (i.loose ? name : base(i.id)).slice(0, 120); $('tgtext').value = caption(name, String(yearOf(name) || ''), ''); pic(c.img(i));
  $('tgupto').innerHTML = '<option value="">Nenhum</option>' + S.map(({ s, L }) => `<optgroup label="${s === -1 ? 'Filme' : s ? `${s}ª temporada` : 'Especiais'}">${L.map(x => `<option value="${E(x.p)}">${E(base(x.p))}</option>`).join('')}</optgroup>`).join('');
  const subs = W.reduce((a, x) => a + c.subs(x.p).length, 0); $('tgsubl').hidden = !subs; $('tgend').checked = !i.f?.includes('fal'); $('tgendl').hidden = !!r?.end;
  const mb = W.reduce((a, x) => a + x.e[1], 0) - big.reduce((a, x) => a + x.e[1], 0), k = W.length - big.length;
  $('tgsum').innerHTML = [k ? `${vids(k)}, ${c.vol(mb)}${all.length > W.length ? `. Já enviados: ${num(all.length - W.length)}` : ''}.` : W.length ? '' : 'Tudo já foi enviado.', big.length ? `<b class="mis2">${vids(big.length)} ${big.length === 1 ? 'passa' : 'passam'} de 2 GB e ${big.length === 1 ? 'fica' : 'ficam'} de fora:</b> ${big.slice(0, 4).map(x => E(base(x.p))).join('; ')}${big.length > 4 ? ` e mais ${big.length - 4}` : ''}.` : '', c.done(i) ? '' : 'Este título ainda não está todo no padrão. Os nomes vão como estão agora.'].filter(Boolean).map(t => `<p>${t}</p>`).join('');
  $('tgy').disabled = !k; $('tgforget').hidden = fresh; $('tgd').showModal(); $('tgd').scrollTop = 0; if (!fresh) return;
  $('tgw').textContent = 'Procurando a sinopse…'; const a = await about(i, name); if (me !== turn || !$('tgd').open) return; $('tgw').textContent = a.plot ? 'Confira o texto antes de enviar. Dá para editar.' : 'Não achei a sinopse. Escreva ou deixe só o nome.';
  if ($('tgtext').dataset.own !== '1') $('tgtext').value = caption(name, a.years, a.plot); if (a.img && !c.own(i)) pic(a.img);
}
const pic = u => { $('tgimg').hidden = !u; $('tgimg').src = u || ''; $('tgimg').dataset.u = u || ''; };
$('tgtext').oninput = () => { $('tgtext').dataset.own = '1'; };
$('tgd').onclose = () => { turn++; $('tgtext').dataset.own = ''; };
$('tgm').onclick = e => { const m = e.target.dataset.tm; if (!m) return; for (const b of $('tgm').querySelectorAll('[data-tm]')) b.setAttribute('aria-pressed', b === e.target); $('tgnew').hidden = m !== 'new'; $('tgold').hidden = m !== 'old'; };
$('tgn').onclick = () => $('tgd').close();
$('tgforget').onclick = async () => { if (!confirm('Esquecer o que já foi enviado deste título? Nada é apagado no Telegram. Um novo envio cria outro tópico.')) return; delete R[now.id]; await store(); $('tgd').close(); c.redraw(); };
$('tgy').onclick = async () => {
  const i = now, old = !$('tgold').hidden, o = { name: $('tgname').value.trim(), text: $('tgtext').value.trim().slice(0, CAPTION), img: $('tgimg').dataset.u, img2: c.img(i), pin: $('tgpin').checked, subs: !$('tgsubl').hidden && $('tgsub').checked, end: $('tgend').checked && !$('tgendl').hidden, topic: 0 };
  if (old) {
    const l = parse($('tglink').value); if (!l?.topic) { $('tgw2').textContent = 'Cole o link do tópico ou de uma mensagem dele. No Telegram: botão direito na mensagem, Copiar link.'; return; } o.topic = l.topic;
    const upto = $('tgupto').value, r = R[i.id] = { g: l.chat, t: l.topic, h: 1, s: null, end: 0, f: {} }; if (upto) for (const { s, L } of order(i)) { let hit = false; for (const x of L) { r.f[x.p] = x.e[1]; r.s = s; if (x.p === upto) { hit = true; break; } } if (hit) break; } await store();
  } else if (!R[i.id]?.t && !o.name) { $('tgw').textContent = 'Escreva o nome do tópico.'; return; }
  $('tgd').close(); let out = null, err = null; const dark = lamp();
  await c.task(async (say, stop) => { say('Conectando ao Telegram'); try { out = await send(i, o, say, stop); } catch (e) { out = e.out || null; err = e; if (e.message !== 'parado') console.error(e); } });
  dark(); c.redraw(); const r = R[i.id], n = r ? left(i, r).length - (out?.big || 0) : 0, ok = out?.ok || 0, halt = err?.message === 'parado';
  c.tell((ok ? `${vids(ok)} ${ok === 1 ? 'enviado' : 'enviados'} para o Telegram. ` : halt ? 'Parado. ' : 'Nenhum vídeo foi enviado. ') + (out?.note || '') + (out?.bad.length ? `${num(out.bad.length)} não ${out.bad.length === 1 ? 'deu' : 'deram'} certo: ${[...new Set(out.bad)].join('; ')}. ` : '') + (err && !halt ? `Parei porque ${why(err)}. ` : '') + (out?.big ? `${vids(out.big)} acima de 2 GB ${out.big === 1 ? 'ficou' : 'ficaram'} de fora. ` : '') + (n > 0 ? `Faltam ${num(n)}: clique em "Continuar no Telegram".` : ''));
};
// Ajustes
$('tgf').oninput = () => steps();
// um campo que falta dentro de um passo fechado precisa aparecer
const show = n => { for (const d of document.querySelectorAll('.tgs')) d.open = +d.dataset.ts === n; };
$('tgf').onsubmit = async e => {
  e.preventDefault(); const v = k => $('tg_' + k).value.trim(), say = t => { $('tgt').textContent = t; }, N = { id: v('id').replace(/\D/g, ''), hash: v('hash'), token: v('token'), D: v('D'), S: v('S'), F: v('F'), seasons: v('seasons'), final: v('final') };
  if (!/^\d+:[\w-]{30,}$/.test(N.token)) { show(1); say('O token do robô tem este jeito: 123456789:AAE… Copie inteiro do @BotFather.'); return; }
  if (!N.id || !/^[0-9a-f]{32}$/i.test(N.hash)) { show(2); say('Confira o api_id, que só tem números, e o api_hash, que tem 32 letras e números.'); return; }
  for (const k of 'DSF') if (N[k] && !parse(N[k])) { show(3); say('O link do grupo não está certo. Copie o link de uma mensagem do grupo: ele tem este jeito, https://t.me/c/1234567890/5'); return; } if (!N.D && !N.S && !N.F) { show(3); say('Falta o link do grupo.'); return; }
  for (const k of ['seasons', 'final']) if (N[k] && !pack(N[k])) { show(4); say('O link dos stickers tem este jeito: https://t.me/addstickers/NomeDoPacote'); return; }
  K = N; await store(); sets.clear(); c.redraw(); $('tgsave').disabled = true; say('Conectando ao Telegram…');
  try {
    const t = await client(), u = await t.getMe(), L = [`Robô @${u.username} conectado.`];
    for (const [k, n] of Object.entries(KIND)) if (N[k]) { const g = await t.getChat(parse(N[k]).chat); L.push(`Grupo de ${n}: "${g.title}"${g.isForum ? '' : ', mas sem tópicos ligados'}.`); }
    for (const [k, n] of [['seasons', 'temporadas'], ['final', 'finalizado']]) if (N[k]) try { const s = await t.getStickerSet(pack(N[k])); L.push(`Stickers de ${n}: "${s.title}", ${s.stickers.length}.`); } catch (x) { L.push(`Stickers de ${n}: ${why(x)}.`); }
    steps(true); say(L.join(' '));
  } catch (x) { console.error(x); say(`Salvo, mas não conectou: ${why(x)}.`); } finally { $('tgsave').disabled = false; }
};
$('tgx').onclick = async () => { if (!confirm('Apagar deste navegador as chaves do robô? O que já foi enviado continua anotado.')) return; const t = tg; tg = null; key = ''; K = { id: '', hash: '', token: '', F: '', S: '', D: '', seasons: '', final: '' }; await store(); try { await t?.destroy?.(); } catch { /* já estava fora */ } for (const d of await indexedDB.databases?.() || []) if (/telegram-\d+/.test(d.name)) indexedDB.deleteDatabase(d.name); fill(); c.redraw(); };
