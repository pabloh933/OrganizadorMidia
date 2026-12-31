// Arquivos que o Chrome esconde dos sites por causa do nome: acha, mostra e prepara o comando que renomeia no servidor.
import { VIDEO, barred, catOf } from './names.js';
import { isSub } from './clean.js';
import { allNames } from './scan.js';

const $ = i => document.getElementById(i);
let c = null;
export const setup = x => { c = x; };

// O servidor grava esses nomes, mas o Mac nem sempre consegue abrir. Por isso a troca é feita lá.
// Mostra a lista, pede confirmação, não sobrescreve nada e guarda os nomes antigos em um arquivo.
export const command = (root, tops) => String.raw`python3 -c "$(cat <<'FIM'
import os, re
PASTA, DENTRO = ${JSON.stringify(root)}, ${JSON.stringify(tops)}
some = r'?*"<>|\x00-\x1f\x7f\xad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff\uf001-\uf07f'
ruim = re.compile('[' + some + r':\\]|^[\s~]|[\s.~]$')
def certo(n):
    n = re.sub('[' + some + ']', '', re.sub(r'[\t\r\n]', ' ', n))
    return re.sub(r'\s+', ' ', re.sub(r'[\\:]', ' ', n)).strip(' .~')
def serve(p, igual): return (not igual or os.path.basename(p) == PASTA) and all(os.path.isdir(os.path.join(p, d)) for d in DENTRO)
def procura(lugar, fundo, igual):
    try: L = sorted(e.path for e in os.scandir(lugar) if e.is_dir(follow_symlinks=False) and not e.name.startswith('.'))
    except OSError: return None
    for p in L:
        if serve(p, igual): return p
    if fundo:
        for p in L:
            r = procura(p, fundo - 1, igual)
            if r: return r
base = os.getcwd() if DENTRO and serve(os.getcwd(), False) else None
# primeiro uma pasta com este nome; se nao houver, qualquer uma que tenha as mesmas subpastas
for igual in ((True, False) if DENTRO else (True,)):
    for lugar in ('/mnt', '/volume1', '/share', '/srv'): base = base or procura(lugar, 3, igual)
if not base: raise SystemExit('Nao achei a pasta ' + PASTA + '. Entre nela com cd e rode de novo.')
troca, repete = [], 0
for d, ds, fs in os.walk(base, topdown=False):
    if '/.' in d[len(base):] or '#recycle' in d: continue
    for n in fs + ds:
        if n.startswith('.') or n.startswith('#') or not ruim.search(n) or re.search(r'\.(url|lnk|scf)$', n, re.I): continue
        novo = certo(n)
        if not novo: continue
        if os.path.lexists(os.path.join(d, novo)): repete += 1; print('JA EXISTE, fica como esta:', os.path.join(d, n)); continue
        troca.append((d, n, novo))
for d, n, novo in troca: print(os.path.relpath(d, base) + '/\n   ' + repr(n) + '\n   ' + repr(novo))
print('\nPasta:', base, '\nNomes para corrigir:', len(troca))
if troca and input('Digite sim para renomear: ').strip().lower() == 'sim':
    log = os.path.expanduser('~/nomes-antigos.tsv'); feito = negado = 0
    with open(log, 'a', encoding='utf-8', errors='surrogateescape') as f:
        for d, n, novo in troca:
            if os.path.lexists(os.path.join(d, novo)): print('JA EXISTE:', novo); continue
            try: os.rename(os.path.join(d, n), os.path.join(d, novo))
            except OSError as e: negado += isinstance(e, PermissionError); print('NAO DEU:', n, e.strerror); continue
            f.write(os.path.join(d, n) + '\t' + novo + '\n'); feito += 1
    print('Pronto:', feito, 'renomeados. Nomes antigos em', log)
    if negado: print('Sem permissao em', negado, 'deles. Digite sudo, um espaco, cole o comando de novo e tecle Enter.')
else: print('Nada mudou.')
FIM
)"`;

export function draw() {
  const cat = c.cat(), H = cat?.hid || [], { E } = c; if (!cat) return;
  $('hdn').textContent = H.length ? `${H.length}` : '';
  $('hdr').textContent = cat.root;
  $('hdl').innerHTML = H.length ? `<p class="sub"><b>${H.length === 1 ? '1 arquivo existe no servidor, mas o Chrome não mostra' : `${H.length} arquivos existem no servidor, mas o Chrome não mostra`}.</b> Eles não contam como episódio que falta. Para o site poder organizar, corrija os nomes no servidor.</p>
<ol class="sub"><li>Clique em "Copiar comando".</li><li>No TrueNAS, abra <b>System</b> (ou System Settings), depois <b>Shell</b>. Cole e tecle Enter.</li><li>Ele mostra a lista e só renomeia se você digitar <b>sim</b>. Nada é apagado nem sobrescrito.</li><li>Volte aqui e clique em "Reler a pasta".</li></ol>
<p class="act"><button class="pri" data-hcopy>Copiar comando</button><button data-hclear>Limpar esta lista</button></p>
${H.slice(0, 200).map(p => `<div class="cp"><div><b>${E(p.split('/').pop())}</b><small>${E(p.slice(0, p.lastIndexOf('/') + 1))}</small></div></div>`).join('')}${H.length > 200 ? `<p class="sub">E mais ${H.length - 200}.</p>` : ''}` : `<p class="sub">Se preferir, vá direto ao servidor: <button class="lk" data-hcopy>copie o comando</button>, abra o Shell do TrueNAS (em System), cole e tecle Enter. Ele mostra a lista e só renomeia se você digitar <b>sim</b>. Depois, clique em "Reler a pasta".</p>`;
}
$('hdl').onclick = async e => {
  const d = e.target.dataset, cat = c.cat();
  if ('hclear' in d) { cat.hid = []; c.redo(); }
  if (!('hcopy' in d)) return;
  const t = command(cat.root, catOf(cat.root) ? [] : Object.values(cat.cats).slice(0, 3));
  try { await navigator.clipboard.writeText(t); c.tell('Comando copiado. Cole no Shell do TrueNAS.'); } catch { c.save(new Blob([t], { type: 'text/plain' }), 'renomear-no-servidor.txt'); }
};
const z = $('hdz');
z.ondragover = e => { e.preventDefault(); z.classList.add('over'); };
z.ondragleave = () => z.classList.remove('over');
z.ondrop = async e => {
  e.preventDefault(); z.classList.remove('over');
  const en = e.dataTransfer.items?.[0]?.webkitGetAsEntry?.(), cat = c.cat(), same = (a, b) => a.normalize('NFC') === b.normalize('NFC');
  if (!en?.isDirectory || !same(en.name, cat.root)) { c.tell(`Solte aqui a pasta "${cat.root}", a mesma deste catálogo.`); return; }
  await c.work(async (say, stop) => {
    const L = await allNames(en, (d, f) => say(`Conferindo os nomes: ${d.toLocaleString('pt-BR')} pastas, ${f.toLocaleString('pt-BR')} arquivos`), stop); if (stop()) return;
    const pre = catOf(cat.root) ? cat.root + '/' : '';
    cat.hid = L.map(p => pre + p).filter(p => barred(p) && (VIDEO.test(p) || isSub(p)) && !/\/\.unwanted\//.test(p) && !/^(duplicatas|para revisar)\//i.test(p)).sort((a, b) => a.localeCompare(b, 'pt', { numeric: true }));
    c.redo(); c.tell(cat.hid.length ? `Achei ${cat.hid.length} ${cat.hid.length === 1 ? 'arquivo escondido' : 'arquivos escondidos'}. Veja como corrigir em Limpeza.` : L.length ? 'Nenhum arquivo escondido: o Chrome mostra todos os vídeos desta pasta.' : 'Não consegui ler os nomes. Tente de novo.');
  });
};
// soltar fora da área não pode trocar a página pelo arquivo
for (const k of ['dragover', 'drop']) addEventListener(k, e => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); });
