// Limpar a pasta: o que veio junto com o download e não faz parte do título. O que o Chrome mostra sai por aqui.
// Atalhos (.url, .lnk) o Chrome esconde de todos os sites e não deixa apagar: para esses, um comando do próprio computador.
import { VIDEO, catOf } from './names.js';
import { isSub, kindOf } from './clean.js';
import { from } from './tree.js';

const $ = i => document.getElementById(i), base = p => p.split('/').pop(), WIN = /Win/.test(navigator.platform);
let c = null, now = null;
export const setup = x => { c = x; };
// capas e textos que o Jellyfin usa, e o que ainda pode estar sendo baixado ou copiado, não entram no botão
const ART = /(^|[\/ ._-])(poster|folder|cover|capa|fanart|backdrop|background|banner|logo|clearlogo|clearart|landscape|thumb|disc|season[\w -]*)\d*\.(jpe?g|png|webp|gif|svg)$/i, LIVE = /\.(part|!qb|fdmdownload|crdownload|aria2|crswap)$/i, INFO = /(^|\/)(tvshow|movie|season|album)\.nfo$/i;
export function stray(extra, videos) {
  const stem = new Set(videos.map(p => p.replace(VIDEO, '').toLowerCase()));
  return extra.filter(p => { if (isSub(p) || LIVE.test(p) || ART.test(p) || INFO.test(p)) return false; const [k] = kindOf('/' + p); return ['exe', 'sob', 'img'].includes(k) && !stem.has(p.replace(/\.[^.\/]+$/, '').toLowerCase()); });
}
const q = s => s.replace(/'/g, "'\\''"), q2 = s => s.replace(/['‘’‚‛]/g, x => x + x);

// Terminal do Mac (serve também no servidor). Mostra a lista e só apaga depois de um "sim". Só atalhos.
export const mac = (root, tops, sub) => `sh -c '
B=
for b in "/Volumes/$1" /Volumes/*/"$1" /Volumes/* /mnt/*/"$1" /mnt/*/*/"$1"; do if [ -d "$b/$2" ] && [ -d "$b/$3" ]; then B=$b; break; fi; done
if [ -z "$B" ]; then echo; echo "Nao achei a pasta $1/$3. Abra a pasta no Finder e cole o comando de novo."; exit; fi
T=$(mktemp); find "$B${sub ? '/$3' : ''}" \\( -name .organizador -o -name "#recycle" -o -name "@eaDir" \\) -prune -o -type f \\( -iname "*.url" -o -iname "*.lnk" -o -iname "*.website" -o -iname "*.webloc" \\) -print > "$T"
N=$(grep -c . "$T"); echo; sed "s/^/  /" "$T"; echo; echo "Atalhos encontrados: $N"
if [ "$N" -gt 0 ]; then printf "Digite sim e tecle Enter para apagar: "; read r < /dev/tty
if [ "$r" = sim ]; then while IFS= read -r f; do rm -f "$f" || echo "Nao deu: $f"; done < "$T"; K=0; while IFS= read -r f; do if [ -e "$f" ]; then K=$((K+1)); fi; done < "$T"; echo "Pronto: $((N-K)) apagados. Volte ao site e clique em Ja rodei."; else echo "Nada mudou."; fi; fi
rm -f "$T"' limpar '${q(root)}' '${q(tops[0] || sub || '.')}' '${q(sub || tops[0] || '.')}'`;

export const win = (root, tops, sub, at) => String.raw`& {
$raiz = '${q2(root)}'; $ender = '${q2(at)}'; $topo = '${q2(tops[0] || '')}'; $sub = '${q2(sub)}'; $sep = [string][IO.Path]::DirectorySeparatorChar
function Junta($a, $b) { if ($b) { return [IO.Path]::Combine($a, $b.Replace('/', $sep)) }; return $a }
function Acha($b) { $b = ([string]$b).Trim().Trim('"').TrimEnd('\', '/'); if (-not $b) { return '' }; if ($b -match '^[A-Za-z]:$') { $b += '\' }; foreach ($x in $b, [IO.Path]::Combine($b, $raiz)) { try { if ((-not $topo -or [IO.Directory]::Exists((Junta $x $topo))) -and ($topo -or [IO.Path]::GetFileName($x) -eq $raiz) -and [IO.Directory]::Exists((Junta $x $sub))) { return $x } } catch { } }; return '' }
$base = ''; try { $base = Acha ([string](Get-Item 'HKCU:\Software\OrganizadorMidia' -ErrorAction Stop).GetValue($raiz)) } catch { }
if (-not $base) { $base = Acha $ender }
if (-not $base) { foreach ($d in [IO.DriveInfo]::GetDrives()) { try { if ($d.IsReady) { $base = Acha $d.RootDirectory.FullName } } catch { }; if ($base) { break } } }
for ($n = 0; $n -lt 3 -and -not $base; $n++) { Write-Host "Abra a pasta $raiz no Explorador, clique na barra de endereco, copie e cole aqui."; $base = Acha (Read-Host 'Endereco da pasta') }
if (-not $base) { Write-Host 'Nao achei a pasta. Nada mudou.'; return }
$l = @(Get-ChildItem -LiteralPath (Junta $base $sub) -Recurse -File -Force -ErrorAction SilentlyContinue | Where-Object { $_.Extension -in '.url', '.lnk', '.website', '.webloc' -and $_.FullName -notmatch '[\\/](\.organizador|#recycle|@eaDir)[\\/]' })
Write-Host ''; foreach ($f in $l) { Write-Host "  $($f.FullName)" }; Write-Host ''; Write-Host "Atalhos encontrados: $($l.Count)"
if ($l.Count) { if ((Read-Host 'Digite sim e tecle Enter para apagar').Trim() -eq 'sim') { $k = 0; foreach ($f in $l) { try { [IO.File]::Delete($f.FullName); $k++ } catch { Write-Host "Nao deu: $($f.FullName)" } }; Write-Host "Pronto: $k apagados. Volte ao site e clique em Ja rodei." } else { Write-Host 'Nada mudou.' } }
}`;

/* ---------- site ---------- */
export const list = i => { const pre = i && i.id + '/', cat = c.cat(), E = (cat.extra || []).filter(p => !i || !i.loose && p.startsWith(pre)); return stray(E, (i ? [i] : c.items()).flatMap(x => x.files.map(e => from(x, e)))); };
export function open(i) {
  const cat = c.cat(); if (!cat) return; if (i?.loose) i = null; const L = list(i), { E } = c, n = L.length; now = { i, L };
  $('swpt').textContent = i ? `Limpar a pasta de "${c.cur(i).n}"` : 'Limpar a pasta toda';
  $('swpl').innerHTML = n ? `<p><b>${n === 1 ? '1 arquivo não faz parte' : `${n.toLocaleString('pt-BR')} arquivos não fazem parte`}</b> ${i ? 'deste título' : 'dos títulos'}.</p><div class="wl">${L.slice(0, 200).map(p => `<div><b>${E(base(p))}</b> <small>${E(kindOf('/' + p)[1])}</small></div>`).join('')}${n > 200 ? `<div>e mais ${n - 200}</div>` : ''}</div>` : '<p class="sub">Dos arquivos que o Chrome mostra, nenhum está sobrando. Capas e textos do Jellyfin não entram aqui.</p>';
  $('swpd').hidden = !n; $('swpd').textContent = n === 1 ? 'Excluir este arquivo' : `Excluir os ${n.toLocaleString('pt-BR')}`;
  $('swpal').hidden = !i; $('swpa').checked = !i; if (!$('swp_').open) $('swp_').showModal();
}
$('swpz').onclick = () => $('swp_').close();
$('swpd').onclick = () => { const { L } = now; $('swp_').close(); c.ask(L.length === 1 ? `Excluir "${base(L[0])}"?` : 'Excluir o que não faz parte da pasta?', L); };
$('swpc').onclick = async () => {
  const cat = c.cat(), tops = catOf(cat.root) ? [] : Object.values(cat.cats), sub = now.i && !$('swpa').checked ? now.i.id : '', t = WIN ? win(cat.root, tops, sub, c.at()) : mac(cat.root, tops, sub);
  let ok = true; try { await navigator.clipboard.writeText(t); } catch { ok = false; } $('swpm').hidden = ok; if (!ok) { $('swpm').value = t; $('swpm').select(); }
  c.tell(ok ? `Comando copiado. Cole no ${WIN ? 'PowerShell' : 'Terminal'} e tecle Enter.` : 'Não consegui copiar sozinho. Copie o texto que apareceu na janela.');
};
$('swpr').onclick = () => { const all = $('swpa').checked || !now.i; $('swp_').close(); all ? c.all() : c.reread(now.i); };
$('swph').innerHTML = WIN ? '<b>PowerShell</b> (menu Iniciar, digite powershell)' : '<b>Terminal</b> (Command + Espaço, digite Terminal)'; $('swpx2').hidden = WIN;
