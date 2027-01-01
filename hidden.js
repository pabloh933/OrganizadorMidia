// Arquivos que o Chrome esconde dos sites por causa do nome: acha, mostra e prepara o comando que renomeia no servidor.
import { VIDEO, barred, catOf } from './names.js';
import { isSub } from './clean.js';
import { allNames } from './scan.js';
import { names } from './server.js';

const $ = i => document.getElementById(i);
let c = null;
export const setup = x => { c = x; };

export function draw() {
  const cat = c.cat(), H = cat?.hid || [], { E } = c; if (!cat) return;
  $('hdn').textContent = H.length ? `${H.length}` : '';
  $('hdr').textContent = cat.root;
  $('hdl').innerHTML = H.length ? `<p class="sub"><b>${H.length === 1 ? '1 arquivo existe no servidor, mas o Chrome não mostra' : `${H.length} arquivos existem no servidor, mas o Chrome não mostra`}.</b> Eles não contam como episódio que falta. Para o site poder organizar, corrija os nomes no servidor.</p>
<ol class="sub"><li>Clique em "Copiar comando".</li><li>No TrueNAS, abra <b>System</b> (ou System Settings), depois <b>Shell</b>. Cole e tecle Enter.</li><li>Ele mostra a lista e só renomeia se você digitar <b>sim</b>. Nada é apagado nem sobrescrito.</li><li>Volte aqui e clique em "Reler a pasta".</li></ol>
<p class="act"><button class="pri" data-hcopy>Copiar comando</button><button data-hclear>Limpar esta lista</button></p>
${H.slice(0, 200).map(p => `<div class="cp"><div><b>${E(p.split('/').pop())}</b><small>${E(p.slice(0, p.lastIndexOf('/') + 1))}</small></div></div>`).join('')}${H.length > 200 ? `<p class="sub">E mais ${H.length - 200}.</p>` : ''}` : `<p class="sub">Se preferir, vá direto ao servidor: <button class="lk" data-hcopy>copie o comando</button>, abra o Shell do TrueNAS (em System), cole e tecle Enter. Ele mostra a lista e só renomeia se você digitar <b>sim</b>. Depois, clique em "Reler a pasta".</p>`;
}
$('hdl').onclick = e => {
  const d = e.target.dataset, cat = c.cat();
  if ('hclear' in d) { cat.hid = []; c.redo(); }
  if (!('hcopy' in d)) return;
  c.copy(names(cat.root, catOf(cat.root) ? [] : Object.values(cat.cats).slice(0, 3)), 'renomear-no-servidor.txt');
};
const z = $('hdz');
z.ondragover = e => { e.preventDefault(); z.classList.add('over'); };
z.ondragleave = () => z.classList.remove('over');
z.ondrop = async e => {
  e.preventDefault(); z.classList.remove('over');
  const en = e.dataTransfer.items?.[0]?.webkitGetAsEntry?.(), cat = c.cat(), same = (a, b) => a.normalize('NFC') === b.normalize('NFC');
  if (!en?.isDirectory || !same(en.name, cat.root)) { c.tell(`Solte aqui a pasta "${cat.root}", a mesma deste catálogo.`); return; }
  await c.task(async (say, stop) => {
    const L = await allNames(en, (d, f) => say(`Conferindo os nomes: ${d.toLocaleString('pt-BR')} pastas, ${f.toLocaleString('pt-BR')} arquivos`), stop); if (stop()) return;
    const pre = catOf(cat.root) ? cat.root + '/' : '';
    cat.hid = L.map(p => pre + p).filter(p => barred(p) && (VIDEO.test(p) || isSub(p)) && !/\/\.unwanted\//.test(p) && !/^duplicatas\/|(^|\/)para revisar\//i.test(p)).sort((a, b) => a.localeCompare(b, 'pt', { numeric: true }));
    c.redo(); c.tell(cat.hid.length ? `Achei ${cat.hid.length} ${cat.hid.length === 1 ? 'arquivo escondido' : 'arquivos escondidos'}. Veja como corrigir em Limpeza.` : L.length ? 'Nenhum arquivo escondido: o Chrome mostra todos os vídeos desta pasta.' : 'Não consegui ler os nomes. Tente de novo.');
  });
};
// soltar fora da área não pode trocar a página pelo arquivo
for (const k of ['dragover', 'drop']) addEventListener(k, e => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); });
