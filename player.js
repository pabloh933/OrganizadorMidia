// Player para conferir e comparar vídeos da pasta. Imagem pelo navegador; o som que ele não toca passa pela biblioteca Mediabunny.
import { tracks } from './media.js';

const $ = i => document.getElementById(i), E = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const LANG = { por: 'Português', pt: 'Português', 'pt-br': 'Português', 'pt-pt': 'Português (PT)', pob: 'Português', eng: 'Inglês', en: 'Inglês', 'en-us': 'Inglês', spa: 'Espanhol', es: 'Espanhol', 'es-419': 'Espanhol', 'es-mx': 'Espanhol', jpn: 'Japonês', ja: 'Japonês', ita: 'Italiano', fra: 'Francês', fre: 'Francês', fr: 'Francês', deu: 'Alemão', ger: 'Alemão', de: 'Alemão', kor: 'Coreano', ko: 'Coreano', zho: 'Chinês', chi: 'Chinês', zh: 'Chinês' };
const lang = l => LANG[l.toLowerCase()] || (l && l !== 'und' ? l : 'Idioma não informado');
const SND = [[/^(A_AAC|aac)/, 'AAC'], [/^(A_EAC3|eac3)/, 'E-AC-3'], [/^(A_AC3|ac3)/, 'AC-3'], [/^(A_OPUS|opus)/, 'Opus'], [/^(A_MPEG\/L3|mp3)/, 'MP3'], [/^(A_DTS|dts)/, 'DTS'], [/^(A_FLAC|flac)/, 'FLAC'], [/^(A_VORBIS|vorbis)/, 'Vorbis'], [/^A_TRUEHD/, 'TrueHD'], [/^A_PCM|^pcm/, 'PCM']];
const snd = c => (SND.find(([r]) => r.test(c)) || [0, c || 'som'])[1];
const chan = n => n === 6 ? '5.1' : n === 8 ? '7.1' : n === 2 ? 'estéreo' : n === 1 ? 'mono' : '';
const EASY = new Set(['AAC', 'MP3', 'Opus', 'Vorbis', 'FLAC']);
const clock = t => { t = Math.max(0, Math.floor(t || 0)); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
const nap = t => new Promise(r => setTimeout(r, t));

let libs = null;
const lib = () => libs ??= Promise.all([import('mediabunny'), import('@mediabunny/ac3')]).then(([m, a]) => { a.registerAc3Decoder(); return m; }).catch(e => { libs = null; throw e; });
let ctx = null, gain = null;

// Toca uma faixa de som em sincronia com o vídeo.
class Sound {
  constructor(v) { this.v = v; this.gen = 0; this.nodes = new Set(); }
  async open(file, n) {
    this.close();
    const m = await lib();
    this.input = new m.Input({ source: new m.BlobSource(file), formats: m.ALL_FORMATS });
    const t = (await this.input.getAudioTracks())[n];
    if (!t || !await t.canDecode()) return false;
    this.sink = new m.AudioBufferSink(t);
    return true;
  }
  halt() { this.gen++; for (const s of this.nodes) { try { s.stop(); } catch { /* já parou */ } } this.nodes.clear(); clearInterval(this.watch); }
  close() { this.halt(); this.sink = null; this.input?.dispose?.(); this.input = null; }
  async go() {
    this.halt(); if (!this.sink) return;
    const g = this.gen, v = this.v;
    if (!ctx) { ctx = new AudioContext(); gain = ctx.createGain(); gain.connect(ctx.destination); }
    await ctx.resume(); if (g !== this.gen) return;
    const t0 = v.currentTime, c0 = ctx.currentTime;
    this.watch = setInterval(() => { if (!v.paused && Math.abs(v.currentTime - t0 - (ctx.currentTime - c0)) > .15) this.go(); }, 1500);
    try {
      for await (const { buffer, timestamp, duration } of this.sink.buffers(t0)) {
        if (g !== this.gen) break;
        const at = c0 + timestamp - t0, late = ctx.currentTime - at;
        if (late < duration) {
          const s = ctx.createBufferSource(); s.buffer = buffer; s.connect(gain); s.onended = () => this.nodes.delete(s); this.nodes.add(s);
          if (late > 0) s.start(0, late); else s.start(at);
        }
        while (g === this.gen && at - ctx.currentTime > 1.5) await nap(150);
      }
    } catch (e) { if (g === this.gen) console.warn('som', e); }
  }
}

let S = null;

export const playing = () => !!S;
export function close() { if ($('ply').open) $('ply').close(); }
function wipe() { if (!S) return; clearInterval(S.tick); for (const p of S.panes) { p.sound.close(); p.v.pause(); p.v.removeAttribute('src'); p.v.load(); if (p.url) URL.revokeObjectURL(p.url); } S = null; $('pg').innerHTML = ''; }

// list: [{p, name, dir, info}]. api: {get(p), kept(), keep(x), kill(p), step(n), title, count}
export async function show(list, api) {
  const fresh = !$('ply').open; wipe();
  const me = S = { panes: [], act: 0, sync: true, api, list, at: null };
  $('pt').textContent = api.title; $('pw').textContent = api.count || '';
  $('pp').hidden = $('pnx').hidden = !api.step; $('pqm').hidden = !api.rate; $('pqm').textContent = api.rate?.t || ''; $('pqm').onclick = () => api.rate?.go(); $('psl').hidden = list.length < 2; $('psy').checked = true;
  $('pg').className = list.length > 1 ? 'many' : ''; $('pzo').setAttribute('aria-pressed', false);
  $('pg').innerHTML = list.map((x, n) => `<div class="pane" data-n="${n}"><div class="vw"><video playsinline preload="auto"></video><p>Abrindo…</p></div><b>${E(x.name)}</b><small>${E(x.dir)}</small><span>${x.info}</span>${x.q ? `<p class="pq">${x.q}</p>` : ''}<div class="snd"><button data-hear aria-pressed="false">Ouvir</button><select aria-label="Faixa de som" hidden></select><span></span></div><div class="yn">${api.keep ? '<button data-pick aria-pressed="false">Ficar com esta</button>' : ''}<button class="kil" data-kill>Excluir</button></div></div>`).join('');
  if (fresh) $('ply').showModal();
  marks(); draw();
  me.tick = setInterval(draw, 250);
  me.panes = [...$('pg').children].map((el, n) => ({ el, n, x: list[n], v: el.querySelector('video'), note: el.querySelector('.vw p'), sound: null }));
  for (const p of me.panes) p.sound = new Sound(p.v);
  await Promise.all(me.panes.map(async p => {
    let f = null;
    try { f = await api.get(p.x.p); } catch { /* tratado abaixo */ }
    if (S !== me) return;
    if (!f) { p.note.textContent = 'Não consegui abrir este arquivo.'; p.dead = true; return; }
    p.file = f; p.url = URL.createObjectURL(f);
    const v = p.v, bad = () => { p.dead = true; p.note.hidden = false; p.note.textContent = 'O navegador não toca a imagem deste formato. Para ver, abra o arquivo no VLC.'; };
    v.muted = true;
    v.onerror = () => { if (S === me) bad(); };
    v.onloadedmetadata = () => { if (!v.videoWidth) bad(); else p.note.hidden = true; };
    v.onplaying = () => { if (S === me && S.act === p.n && p.own) p.sound.go(); };
    v.onpause = v.onseeking = v.onwaiting = v.onended = () => p.sound.halt();
    v.src = p.url;
    await new Promise(ok => { v.addEventListener('loadedmetadata', ok, { once: true }); v.addEventListener('error', ok, { once: true }); setTimeout(ok, 12000); });
    if (S !== me) return;
    try { p.t = await faixas(f); } catch { p.t = { audio: [], subs: [] }; }
    if (S !== me) return;
    const sel = p.el.querySelector('select'), A = p.t.audio;
    sel.innerHTML = A.map((a, k) => `<option value="${k}">${E([lang(a.lang), snd(a.codec), chan(a.ch)].filter(Boolean).join(', '))}</option>`).join(''); sel.hidden = !A.length;
    const br = A.findIndex(a => lang(a.lang) === 'Português'); if (br > 0) sel.value = br;
    p.el.querySelector('.snd span').textContent = (A.length ? '' : 'Sem som. ') + (p.t.subs.length ? `Legendas: ${[...new Set(p.t.subs.map(s => lang(s.lang)))].join(', ')}` : '');
  }));
  if (S !== me) return;
  const d = master()?.v.duration || 0;
  seek(api.start ?? Math.min(90, d * .1)); await hear(me.panes.find(p => !p.dead)?.n ?? 0); play();
}
async function faixas(f) {
  if (/\.(mkv|webm)$/i.test(f.name)) return tracks(f);
  const m = await lib(), i = new m.Input({ source: new m.BlobSource(f), formats: m.ALL_FORMATS });
  try { return { audio: await Promise.all((await i.getAudioTracks()).map(async t => ({ codec: await t.getCodec() || '', lang: await t.getLanguageCode() || '', ch: t.numberOfChannels }))), subs: [] }; } finally { i.dispose?.(); }
}

const master = () => S && (S.panes.find(p => p.n === S.act && !p.dead) || S.panes.find(p => !p.dead));
const group = () => S.sync ? S.panes.filter(p => !p.dead) : [master()].filter(Boolean);
function play() { if (S) for (const p of group()) p.v.play().catch(() => {}); }
function halt() { if (S) for (const p of group()) p.v.pause(); }
function seek(t) { if (S) for (const p of group()) p.v.currentTime = Math.max(0, Math.min(t, (p.v.duration || 1) - .2)); }
const toggle = () => { const m = master(); if (m) m.v.paused ? play() : halt(); };

// Escolhe qual vídeo dá som. Uma faixa só, em formato comum, sai pelo navegador; o resto passa pela biblioteca.
async function hear(n) {
  const me = S; if (!me) return; me.act = n;
  for (const p of me.panes) { p.v.muted = true; p.own = false; p.sound.halt(); p.el.querySelector('[data-hear]')?.setAttribute('aria-pressed', p.n === n); }
  const p = me.panes[n]; if (!p?.file || !p.t?.audio.length) return;
  const k = +p.el.querySelector('select').value || 0, note = p.el.querySelector('.snd span'), a = p.t.audio[k];
  if (p.t.audio.length === 1 && EASY.has(snd(a.codec)) && !p.dead) { p.v.muted = false; return; }
  const was = note.textContent; note.textContent = 'Preparando o som…';
  let ok = false; try { ok = await p.sound.open(p.file, k); } catch (e) { console.warn(e); }
  if (S !== me || me.act !== n) return;
  note.textContent = ok ? was.replace('Preparando o som…', '') : `O navegador não toca ${snd(a.codec)}. A imagem funciona normalmente.`;
  if (ok) { p.own = true; if (!p.v.paused) p.sound.go(); }
}

function marks() { if (!S?.api.keep) return; const k = S.api.kept(); $('pg').querySelectorAll('.pane').forEach((el, n) => { const x = S.list[n], on = k === x.p; el.classList.toggle('yes', on); el.classList.toggle('no', !!k && !on); el.querySelector('[data-pick]').setAttribute('aria-pressed', on); }); }
function draw() {
  if (!S) return; const m = master(), v = m?.v, d = v?.duration || 0;
  if (!S.drag) { $('psk').max = d || 1; $('psk').value = v?.currentTime || 0; }
  $('ptm').textContent = `${clock(S.drag ? +$('psk').value : v?.currentTime)} / ${clock(d)}`;
  $('ppl').textContent = v && !v.paused ? 'Pausar' : 'Tocar';
  if (S.sync && v && !v.paused) for (const p of S.panes) if (p !== m && !p.dead && !p.v.seeking && Math.abs(p.v.currentTime - v.currentTime) > .3 && v.currentTime < p.v.duration - 1) p.v.currentTime = v.currentTime;
}

$('ply').addEventListener('close', wipe);
$('px').onclick = close;
$('ppl').onclick = toggle;
$('pbk').onclick = () => seek((master()?.v.currentTime || 0) - 10);
$('pfw').onclick = () => seek((master()?.v.currentTime || 0) + 10);
$('psk').oninput = () => { if (S) { S.drag = true; draw(); } };
$('psk').onchange = () => { if (S) { S.drag = false; seek(+$('psk').value); } };
$('pjp').onclick = e => { const k = e.target.dataset.j; if (k) seek((master()?.v.duration || 0) * k / 100); };
$('psy').onchange = () => { if (!S) return; S.sync = $('psy').checked; if (S.sync) { const m = master(); if (m) { seek(m.v.currentTime); if (!m.v.paused) play(); } } };
$('pzo').onclick = () => { const on = $('pg').classList.toggle('zoom'); $('pzo').setAttribute('aria-pressed', on); };
$('pp').onclick = () => S?.api.step(-1);
$('pnx').onclick = () => S?.api.step(1);
$('pvl').oninput = () => { const x = +$('pvl').value; if (gain) gain.gain.value = x; if (S) for (const p of S.panes) p.v.volume = x; };
$('pg').onclick = e => {
  const el = e.target.closest('.pane'); if (!el || !S) return; const n = +el.dataset.n, x = S.list[n];
  if (e.target.matches('video')) { if (!S.sync) hear(n); toggle(); }
  else if ('hear' in e.target.dataset) hear(n);
  else if ('pick' in e.target.dataset) { S.api.keep(x.p); marks(); }
  else if ('kill' in e.target.dataset) { halt(); S.api.kill(x.p); }
};
$('pg').ondblclick = e => { if (e.target.matches('video')) e.target.requestFullscreen?.(); };
$('pg').onchange = e => { const el = e.target.closest('.pane'); if (el && e.target.matches('select')) hear(+el.dataset.n); };
$('ply').onkeydown = e => {
  if (e.target.matches('select,input:not([type=range])')) return;
  if (e.key === ' ' && !e.target.matches('button')) { e.preventDefault(); toggle(); }
  else if (e.key === 'ArrowLeft' && !e.target.matches('input')) $('pbk').click(); else if (e.key === 'ArrowRight' && !e.target.matches('input')) $('pfw').click();
};
