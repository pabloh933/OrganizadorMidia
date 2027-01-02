// Conversão fora do navegador: o site grava a fila em .organizador e um comando no PowerShell converte com o ffmpeg,
// na placa NVIDIA, dois vídeos por vez. O comando é sempre o mesmo e curto; a lista de vídeos vem do arquivo da fila.
import { folder, why } from './disk.js';

const $ = i => document.getElementById(i), HOME = '.organizador', QUEUE = 'fila-ffmpeg.txt', STATE = 'estado-ffmpeg.txt', num = n => n.toLocaleString('pt-BR'), base = p => p.split('/').pop(), vids = n => `${num(n)} ${n === 1 ? 'vídeo' : 'vídeos'}`, q = s => String(s).replace(/'/g, "''");
// qualidade do ffmpeg para cada nível do site: menor é melhor
const CQ = { alta: 25, media: 28, menor: 31 }, LEVELS = { alta: 'Alta', media: 'Equilibrada', menor: 'Menor arquivo' };

// Sem acentos, para sobreviver a qualquer terminal. Nunca apaga nem troca um vídeo pronto: só os provisórios que ele mesmo criou.
// Cada caminho da fila é conferido: tem que ficar dentro da pasta principal e, na saída, em uma pasta de convertidos.
export const script = (root, at) => String.raw`& {
$raiz = '${q(root)}'; $ender = '${q(at)}'; $sep = [string][IO.Path]::DirectorySeparatorChar; $u8 = New-Object System.Text.UTF8Encoding $false
function Novo($exe, $a) { $i = New-Object System.Diagnostics.ProcessStartInfo; $i.FileName = $exe; $i.Arguments = $a; $i.UseShellExecute = $false; $i.CreateNoWindow = $true; $i.RedirectStandardError = $true; $i.RedirectStandardOutput = $true; return [System.Diagnostics.Process]::Start($i) }
function Ouve($exe, $a) { $p = Novo $exe $a; $e = $p.StandardError.ReadToEndAsync(); $o = $p.StandardOutput.ReadToEnd(); $p.WaitForExit(); return @{ ok = ($p.ExitCode -eq 0); out = $o; err = $e.Result } }
# o winget as vezes instala sem por o programa no caminho do PowerShell: procura tambem onde ele costuma ficar
function Serve($f) { try { return ($f -and [IO.File]::Exists($f) -and (Ouve $f '-version').ok) } catch { return $false } }
function Onde($n, $perto) {
  $exe = if ($env:OS -eq 'Windows_NT') { "$n.exe" } else { $n }; $l = @(); if ($perto) { $l += $perto }
  $c = (Get-Command $n -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source; if (-not $perto -and (Serve $c)) { return $c }
  foreach ($k in 'User', 'Machine') { try { $l += ([string][Environment]::GetEnvironmentVariable('Path', $k)).Split(';') } catch { } }
  $l += "$env:LOCALAPPDATA\Microsoft\WinGet\Links", "$env:ProgramFiles\WinGet\Links", "$env:ProgramFiles\ffmpeg\bin", 'C:\ffmpeg\bin', "$env:USERPROFILE\scoop\shims", "$env:ProgramData\chocolatey\bin"
  foreach ($d in $l) { if (-not $d) { continue }; $f = [Environment]::ExpandEnvironmentVariables($d.Trim().Trim('"').TrimEnd('\', '/')).Replace('\', $sep) + $sep + $exe; if (Serve $f) { return $f } }
  foreach ($b in $env:LOCALAPPDATA, $env:ProgramFiles) { if (-not $b) { continue }; $w = [IO.Path]::Combine($b, 'Microsoft', 'WinGet', 'Packages'); if ($b -eq $env:ProgramFiles) { $w = [IO.Path]::Combine($b, 'WinGet', 'Packages') }
    foreach ($g in @(Get-ChildItem -LiteralPath $w -Filter '*FFmpeg*' -Directory -ErrorAction SilentlyContinue)) { foreach ($x in @(Get-ChildItem -LiteralPath $g.FullName -Recurse -Filter $exe -File -ErrorAction SilentlyContinue)) { if (Serve $x.FullName) { return $x.FullName } } } }
  if ($perto -and (Serve $c)) { return $c }
  return ''
}
$ff = Onde 'ffmpeg' ''; $fp = if ($ff) { Onde 'ffprobe' ([IO.Path]::GetDirectoryName($ff)) } else { '' }; if ($ff) { Write-Host "ffmpeg: $ff" }
if (-not $ff -or -not $fp) { Write-Host 'Nao achei o ffmpeg neste computador. Cole esta linha e tecle Enter:'; Write-Host ''; Write-Host '  winget install --id Gyan.FFmpeg -e'; Write-Host ''; Write-Host 'Depois feche esta janela, abra outra e cole o comando do site de novo.'; return }
function Acha($b) { if (-not $b) { return '' }; $b = ([string]$b).TrimEnd('\', '/'); if ($b -match '^[A-Za-z]:$') { $b += '\' }; try { if ([IO.File]::Exists([IO.Path]::Combine($b, '.organizador', '${QUEUE}'))) { return $b } } catch { }; return '' }
$reg = 'HKCU:\Software\OrganizadorMidia'; $g = ''; try { $g = [string](Get-Item $reg -ErrorAction Stop).GetValue($raiz) } catch { }
# aceita a pasta certa, uma de dentro dela ou a que fica por cima
function Perto($b) { $x = ([string]$b).Trim().Trim('"'); for ($n = 0; $n -lt 4 -and $x; $n++) { $a = Acha $x; if (-not $a) { try { $a = Acha ([IO.Path]::Combine($x, $raiz)) } catch { } }; if ($a) { return $a }; try { $x = [IO.Path]::GetDirectoryName($x.TrimEnd('\', '/')) } catch { $x = '' } }; return '' }
$base = Acha $g; if (-not $base) { $base = Perto $ender }
if (-not $base) { foreach ($d in [IO.DriveInfo]::GetDrives()) { try { if ($d.IsReady) { $base = Acha $d.RootDirectory.FullName; if (-not $base) { $base = Acha ([IO.Path]::Combine($d.RootDirectory.FullName, $raiz)) } } } catch { }; if ($base) { break } } }
if (-not $base) {
  try { Add-Type -AssemblyName System.Windows.Forms; $d = New-Object System.Windows.Forms.FolderBrowserDialog; $d.Description = "Escolha a pasta $raiz, a que tem Filmes, Series e Desenhos dentro"; if ($d.ShowDialog() -eq 'OK') { $base = Perto $d.SelectedPath; if (-not $base) { Write-Host "Nao achei a fila em: $($d.SelectedPath)" } } } catch { }
  for ($n = 0; $n -lt 3 -and -not $base; $n++) { Write-Host ''; Write-Host "Abra a pasta $raiz no Explorador, clique na barra de endereco, copie e cole aqui."; $r = Read-Host 'Endereco da pasta'; if (-not $r) { continue }; $base = Perto $r; if (-not $base) { Write-Host "Nao achei a fila em: $r" } }
  if (-not $base) { Write-Host 'Parei sem mudar nada. Confira se a pasta abre no Explorador e cole o comando de novo.'; return }
}
if ($base -ne $g) { try { if (-not (Test-Path $reg)) { New-Item -Path $reg -Force | Out-Null }; Set-ItemProperty -Path $reg -Name $raiz -Value $base } catch { } }
$casa = [IO.Path]::Combine($base, '.organizador'); $estado = [IO.Path]::Combine($casa, '${STATE}')
try { $fila = [IO.File]::ReadAllText([IO.Path]::Combine($casa, '${QUEUE}'), $u8) | ConvertFrom-Json } catch { Write-Host 'Nao consegui ler a fila. Volte ao site e clique em Copiar comando de novo.'; return }
$cq = [int]$fila.cq; if ($cq -lt 15 -or $cq -gt 40) { $cq = 28 }
function Cheio($p) { return [IO.Path]::Combine($base, ([string]$p).Replace('/', $sep)) }
function Bom($p) { return ($p -is [string] -and $p -and $p -notmatch '(^|/)\.\.?(/|$)' -and $p -notmatch '^/' -and $p -notmatch '[:*?"<>|\\\x00-\x1f]') }
function Dados($f) { $r = Ouve $fp "-v error -select_streams v:0 -show_entries stream=codec_name,field_order:format=duration -of default=nw=1 ${'`'}"$f${'`'}""; $h = @{}; foreach ($l in $r.out -split '\r?\n') { $k, $v = $l.Split([char[]]'=', 2); if ($k) { $h[$k] = $v } }; $h.seg = 0.0; if ($h.duration -match '^[\d.]+$') { $h.seg = [double]::Parse($h.duration, [Globalization.CultureInfo]::InvariantCulture) }; return $h }
# capas embutidas: saem para um arquivo provisorio e voltam como anexo, para nao virarem uma segunda faixa de video
function Capas($f) {
  $r = Ouve $fp "-v error -show_entries stream=index,codec_name,codec_type:stream_disposition=attached_pic:stream_tags=filename -of json ${'`'}"$f${'`'}""; $l = @(); $a = ''; $n = 0
  try { $z = @(($r.out | ConvertFrom-Json).streams); $n = @($z | Where-Object { $_.codec_type -eq 'attachment' }).Count
    foreach ($s in $z) { if ($s.disposition.attached_pic -eq 1 -and $s.codec_name -in 'mjpeg', 'png' -and $l.Count -lt 4) {
      $e = if ($s.codec_name -eq 'png') { 'png' } else { 'jpg' }; $c = [IO.Path]::Combine([IO.Path]::GetTempPath(), "org-$([Guid]::NewGuid().ToString('N')).$e"); $x = Ouve $ff "-nostdin -loglevel error -i ${'`'}"$f${'`'}" -map 0:$($s.index) -frames:v 1 -c copy -f image2 -update 1 -y ${'`'}"$c${'`'}""
      if ($x.ok -and [IO.File]::Exists($c)) { $l += $c; $m = if ($e -eq 'png') { 'image/png' } else { 'image/jpeg' }; $w = [string]$s.tags.filename; if (-not $w -or $w -match '["\\]') { $w = "cover.$e" }; $a += " -attach ${'`'}"$c${'`'}" -metadata:s:t:$n mimetype=$m -metadata:s:t:$n ${'`'}"filename=$w${'`'}""; $n++ }
    } } } catch { }
  return @{ arq = $l; arg = $a }
}
function MB($f) { return [int][math]::Round((New-Object IO.FileInfo $f).Length / 1e6, 0, [MidpointRounding]::AwayFromZero) }
$t = Ouve $ff '-hide_banner -loglevel error -f lavfi -i color=black:s=640x360:r=24:d=0.5 -c:v hevc_nvenc -f null -'
if (-not $t.ok) { Write-Host 'A placa de video nao gravou H.265 pelo ffmpeg. Precisa ser uma NVIDIA, com o driver atualizado.'; Write-Host (($t.err -split '\r?\n')[0]); return }
try { $x = Add-Type -Name P -Namespace Org -PassThru -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint f);'; $null = $x::SetThreadExecutionState([uint32]2147483649) } catch { }
$feitos = New-Object System.Collections.ArrayList; $ruins = New-Object System.Collections.ArrayList; $vivos = New-Object System.Collections.ArrayList; $todos = @($fila.jobs); $prox = 0; $gravou = [DateTime]::MinValue
function Conta($fim, $parou) {
  $now = @($vivos | ForEach-Object { @{ p = $_.j.p; k = $_.k; fps = $_.fps } })
  $s = @{ v = 1; id = [string]$fila.id; at = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds(); of = $todos.Count; now = $now; ok = @($feitos); bad = @($ruins); end = [bool]$fim; stop = [bool]$parou }
  try { [IO.File]::WriteAllText($estado, ($s | ConvertTo-Json -Depth 6 -Compress), $u8) } catch { }
}
function Ruim($j, $t, $vao) { $null = $ruins.Add(@{ p = [string]$j.p; why = $t; vain = [bool]$vao }); Write-Host ("${'`'}r  PULADO   {0}: {1}" -f ([string]$j.p).Split('/')[-1], $t).PadRight(110) }
function Limpa($f) { try { if ([IO.File]::Exists($f)) { [IO.File]::Delete($f) } } catch { } }
function Liga($v) {
  $entra = if ($v.modo -eq 0) { '-hwaccel cuda -hwaccel_output_format cuda ' } else { '' }; $fino = if ($v.modo -lt 2) { ' -bf 3 -b_ref_mode middle -rc-lookahead 16' } else { '' }
  Limpa $v.prog
  $a = "-hide_banner -nostdin -loglevel error -progress ${'`'}"$($v.prog)${'`'}" $($entra)-i ${'`'}"$($v.src)${'`'}" -map 0:V:0 -map 0:a? -map 0:s? -map 0:t? -ignore_unknown -map_metadata 0 -map_chapters 0 -c copy -c:v:0 hevc_nvenc -preset p5 -tune hq -rc vbr -cq $cq -b:v 0 -spatial-aq 1 -g 120$fino -fps_mode passthrough -metadata:s:v:0 BPS= -metadata:s:v:0 BPS-eng= -metadata:s:v:0 NUMBER_OF_BYTES= -metadata:s:v:0 NUMBER_OF_BYTES-eng= -max_muxing_queue_size 9999$($v.capas.arg) -y ${'`'}"$($v.tmp)${'`'}""
  $v.proc = Novo $ff $a; $v.err = $v.proc.StandardError.ReadToEndAsync(); $v.nada = $v.proc.StandardOutput.ReadToEndAsync(); $v.k = 0; $v.fps = 0
}
function Abre($j) {
  if (-not (Bom $j.p) -or -not (Bom $j.to) -or $j.to -notmatch '(^|/)(Convertidos H265( \([^/]*\))?|[^/]+ - H265)/' -or $j.to -notmatch '\.mkv$') { Ruim $j 'caminho recusado'; return }
  $src = Cheio $j.p; $dst = Cheio $j.to
  if (-not [IO.File]::Exists($src)) { Ruim $j 'nao encontrei o original'; return }
  if ([IO.File]::Exists($dst)) { if ((New-Object IO.FileInfo $dst).Length -gt 0) { $null = $feitos.Add(@{ p = [string]$j.p; to = [string]$j.to; mb = (MB $dst); subs = @(); s = 0 }); return } else { Limpa $dst } }
  if ((MB $src) -ne [int]$j.mb) { Ruim $j 'mudou desde a ultima leitura'; return }
  $h = Dados $src; if ($h.codec_name -ne 'h264') { Ruim $j 'nao esta em H.264'; return }; if ($h.field_order -in 'tt', 'bb', 'tb', 'bt') { Ruim $j 'video entrelacado, que perderia imagem'; return }; if ($h.seg -le 0) { Ruim $j 'nao consegui ler a duracao'; return }
  $dir = [IO.Path]::GetDirectoryName($dst); try { $null = [IO.Directory]::CreateDirectory($dir) } catch { Ruim $j 'nao consegui criar a pasta'; return }
  $tmp = $dst.Substring(0, $dst.Length - 4) + ' (convertendo).mkv'; Limpa $tmp
  $v = @{ j = $j; src = $src; dst = $dst; tmp = $tmp; seg = $h.seg; modo = 0; prog = [IO.Path]::Combine([IO.Path]::GetTempPath(), "org-$([Guid]::NewGuid().ToString('N')).txt"); t0 = [DateTime]::Now; capas = (Capas $src) }; Liga $v; $null = $vivos.Add($v)
}
function Le($v) {
  try { $s = New-Object IO.FileStream($v.prog, 'Open', 'Read', 'ReadWrite'); try { $null = $s.Seek([math]::Max(0, $s.Length - 900), 'Begin'); $x = (New-Object IO.StreamReader $s).ReadToEnd() } finally { $s.Close() }
    $a = [regex]::Matches($x, 'out_time_us=(\d+)'); if ($a.Count) { $v.k = [int][math]::Min(99, [double]$a[$a.Count - 1].Groups[1].Value / 1e4 / $v.seg) }; $b = [regex]::Matches($x, 'fps=\s*(\d+)'); if ($b.Count) { $v.fps = [int]$b[$b.Count - 1].Groups[1].Value } } catch { }
}
function Fecha($v) {
  $ok = $v.proc.ExitCode -eq 0 -and [IO.File]::Exists($v.tmp); Limpa $v.prog
  if (-not $ok -and $v.modo -lt 2) { Limpa $v.tmp; $v.modo++; Liga $v; return $false }
  if (-not $ok) { Limpa $v.tmp; $m = (($v.err.Result -split '\r?\n') | Where-Object { $_ } | Select-Object -First 1); Ruim $v.j ("o ffmpeg parou: $m"); return $true }
  $n = (New-Object IO.FileInfo $v.tmp).Length; $o = (New-Object IO.FileInfo $v.src).Length; $max = if ($v.j.force) { 1.0 } else { 0.9 }
  $h = Dados $v.tmp; if ($h.codec_name -ne 'hevc' -or [math]::Abs($h.seg - $v.seg) -gt [math]::Max(2, $v.seg * 0.005)) { Limpa $v.tmp; Ruim $v.j 'o video novo saiu incompleto'; return $true }
  if ($n -gt $o * $max) { Limpa $v.tmp; $q = if ($v.j.force) { 'ficaria maior que o original' } else { 'nao ficaria 10% menor' }; Ruim $v.j $q $true; return $true }
  try { [IO.File]::Move($v.tmp, $v.dst) } catch { Limpa $v.tmp; Ruim $v.j 'nao consegui gravar o nome final'; return $true }
  $l = @(); foreach ($s in @($v.j.subs)) { if ($s -and (Bom $s[0]) -and (Bom $s[1]) -and $s[1] -match '\.(srt|ass|ssa|sub|idx|vtt)$') { try { [IO.File]::Copy((Cheio $s[0]), (Cheio $s[1]), $false); $l += [string]$s[1] } catch { } } }
  $seg = [int]([DateTime]::Now - $v.t0).TotalSeconds; $null = $feitos.Add(@{ p = [string]$v.j.p; to = [string]$v.j.to; mb = (MB $v.dst); subs = $l; s = $seg })
  Write-Host ("${'`'}r  PRONTO   {0}: de {1} para {2} MB, em {3}:{4:00}" -f ([string]$v.j.p).Split('/')[-1], (MB $v.src), (MB $v.dst), [math]::Floor($seg / 60), ($seg % 60)).PadRight(110); return $true
}
Write-Host "Convertendo $($todos.Count) video(s) em $base"; Write-Host 'Deixe esta janela aberta. Para parar, tecle Ctrl+C. Colando o comando de novo, continua de onde parou.'; Write-Host ''
$fim = $false
try {
  while ($prox -lt $todos.Count -or $vivos.Count) {
    while ($vivos.Count -lt 2 -and $prox -lt $todos.Count) { Abre $todos[$prox]; $prox++ }
    Start-Sleep -Milliseconds 400
    foreach ($v in @($vivos)) { if ($v.proc.HasExited) { $v.proc.WaitForExit(); if (Fecha $v) { $vivos.Remove($v); foreach ($c in $v.capas.arq) { Limpa $c } } } else { Le $v } }
    if (([DateTime]::Now - $gravou).TotalSeconds -ge 2) { Conta $false; $gravou = [DateTime]::Now }
    if ($vivos.Count) { $r = ($vivos | ForEach-Object { "$($_.k)% ($($_.fps) fps)" }) -join '  e  '; Write-Host ("${'`'}r  $($feitos.Count + $ruins.Count) de $($todos.Count)   agora: $r").PadRight(100) -NoNewline }
  }
  $fim = $true
} finally {
  foreach ($v in @($vivos)) { try { if (-not $v.proc.HasExited) { $v.proc.Kill(); $v.proc.WaitForExit(5000) | Out-Null } } catch { }; Start-Sleep -Milliseconds 200; Limpa $v.tmp; Limpa $v.prog; foreach ($c in $v.capas.arq) { Limpa $c } }; $vivos.Clear(); Conta $fim (-not $fim)
  try { $null = $x::SetThreadExecutionState([uint32]2147483648) } catch { }
}
Write-Host ''; Write-Host "Terminou: $($feitos.Count) pronto(s), $($ruins.Count) pulado(s). Volte ao site para comparar."
}
`;

/* ---------- site ---------- */
// me.ff é a fila desta máquina: { id, of, dirs: pastas dos títulos, got: quantos já entraram na lista }
let c = null, X = [], one = true, ready = false, last = null, timer = 0, word = '';
const from_ = p => { for (const i of c.items()) for (const e of i.files) if ((i.loose ? i.id : i.id + '/' + e[0]) === p) return { i, e, p }; return null; };
const mine = () => last && c.me.ff && last.id === c.me.ff.id ? last : null;
export const live = () => { const s = mine(); return !!s && !s.end && !s.stop && Date.now() - s.at < 30000; };
// mexer na pasta de um título que está sendo convertido quebraria a conversão
export const holds = P => live() && c.me.ff.dirs.some(d => P.some(p => p === d || p.startsWith(d + '/') || d.startsWith(p + '/')));
const SAY = { 'video entrelacado, que perderia imagem': 'o vídeo é entrelaçado e perderia imagem', 'mudou desde a ultima leitura': 'mudou desde a última leitura: releia a pasta', 'nao encontrei o original': 'não achei o original', 'nao ficaria 10% menor': 'não ficaria 10% menor', 'ficaria maior que o original': 'ficaria maior que o original', 'o video novo saiu incompleto': 'o vídeo novo saiu incompleto e foi descartado', 'nao esta em H.264': 'não está em H.264', 'nao consegui ler a duracao': 'não consegui ler o vídeo', 'nao consegui criar a pasta': 'não consegui criar a pasta', 'nao consegui gravar o nome final': 'não consegui gravar o arquivo', 'caminho recusado': 'o nome tem um sinal que não dá para usar' };
const tell = t => SAY[t] || String(t);

export function open(list) {
  if (live()) { $('ffd').showModal(); draw(); return; }
  X = list; one = !c.me.fft && X.length > 1 || X.length === 1; ready = false; word = ''; draw(); if (!$('ffd').open) $('ffd').showModal();
}
function draw() {
  const s = mine(), on = live(), L = one ? X.slice(0, 1) : X, { E } = c; $('ffn').hidden = on || X.length < 2; $('ffh').hidden = on || !X.length && !c.me.ff; $('ffc').hidden = $('ffh').hidden; $('ffk').hidden = !c.me.ff || on;
  for (const b of $('ffn').querySelectorAll('button')) b.setAttribute('aria-pressed', (b.dataset.fn === '1') === one); $('ffall').textContent = `Todos os ${num(X.length)}`;
  $('ffp').textContent = on || !X.length ? '' : `${vids(L.length)}, ${c.gb(L.reduce((a, x) => a + x.e[1], 0))}, qualidade ${LEVELS[c.me.hq] || LEVELS.media}. Vai para "${base(c.spot(L[0]).split('/').slice(0, c.depth(L[0])).join('/'))}", e o original não é tocado.`;
  const t = !c.me.ff ? '' : on ? `Convertendo: ${num(s.ok.length + s.bad.length)} de ${num(s.of)} prontos` : s && !s.end ? 'O PowerShell parou no meio. Cole o comando de novo para continuar de onde parou.' : `Esperando o PowerShell começar: ${vids(c.me.ff.of)} na fila.`;
  $('ffs').innerHTML = `${word ? `<p><b>${E(word)}</b></p>` : ''}${t ? `<p>${t}</p>` : ''}${on ? s.now.map(x => `<div class="ffv"><span>${E(base(x.p))}</span><b>${x.k}%${x.fps ? `, ${num(x.fps)} FPS` : ''}</b><i><u style="width:${Math.max(0, Math.min(100, +x.k || 0))}%"></u></i></div>`).join('') : ''}${s?.bad?.length ? `<details class="fld wd"><summary><b>${num(s.bad.length)} ${s.bad.length === 1 ? 'pulado' : 'pulados'}</b></summary><div>${s.bad.slice(0, 60).map(x => `<p>${E(base(String(x.p)))}: ${E(tell(x.why))}</p>`).join('')}</div></details>` : ''}`;
  $('ffb').hidden = !c.me.ff; $('ffb').textContent = on ? `Convertendo com o ffmpeg: ${num(s.ok.length + s.bad.length)} de ${num(s.of)}` : 'Conversão com o ffmpeg esperando'; $('ffb').classList.toggle('on', on);
}
// grava a fila na pasta. O comando só lê este arquivo.
async function queue() {
  const root = await c.reach('readwrite'); if (!root) return false; const F = folder(root), L = one ? X.slice(0, 1) : X, jobs = [], extra = c.cat().extra || [];
  for (const x of L) {
    x.k = 1; let to = c.spot(x); if (x.again && !x.i.loose) while (await F.file(to)) { if (++x.k > 20) break; to = c.spot(x); }
    const a = x.p.replace(/\.\w+$/, ''), b = to.replace(/\.\w+$/, ''); jobs.push({ p: x.p, to, mb: x.e[1], force: !!x.force, subs: extra.filter(p => c.isSub(p) && p.startsWith(a) && !/^[\p{L}\d/]/u.test(p.slice(a.length))).map(p => [p, b + p.slice(a.length)]) });
  }
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), d = await root.getDirectoryHandle(HOME, { create: true }), w = await (await d.getFileHandle(QUEUE, { create: true })).createWritable();
  await w.write(JSON.stringify({ v: 1, id, cq: CQ[c.me.hq] || CQ.media, jobs })); await w.close();
  c.me.ff = { id, of: jobs.length, dirs: [...new Set(L.map(x => x.i.id))], got: 0 }; last = null; c.keep(); return true;
}
$('ffc').onclick = async () => {
  if (c.busy()) { word = 'Espere terminar o que está em andamento.'; draw(); return; } if (live()) return;
  try { if (!ready) { word = 'Gravando a fila…'; draw(); ready = await queue(); if (!ready) { word = ''; draw(); return; } } } catch (e) { console.error(e); word = `Não deu para gravar a fila: ${why(e)}.`; draw(); return; }
  try { await navigator.clipboard.writeText(script(c.cat().root, c.at())); word = 'Comando copiado. Cole no PowerShell e tecle Enter.'; } catch { word = 'A fila está pronta. Clique em "Copiar comando" mais uma vez.'; }
  draw(); watch();
};
$('ffn').onclick = e => { const k = e.target.closest('[data-fn]')?.dataset.fn; if (!k) return; one = k === '1'; ready = false; word = ''; draw(); };
$('ffi').onclick = async () => { try { await navigator.clipboard.writeText('winget install --id Gyan.FFmpeg -e'); $('ffi').querySelector('em').textContent = 'Copiado'; } catch { /* dá para copiar à mão */ } };
$('ffx').onclick = () => $('ffd').close();
$('ffk').onclick = () => { delete c.me.ff; last = null; ready = false; word = ''; c.keep(); draw(); if (!X.length) $('ffd').close(); };
// a fila já está gravada: daqui o botão só copia o comando de novo
$('ffb').onclick = () => { X = []; ready = true; word = ''; draw(); $('ffd').showModal(); };

async function look() {
  const root = await c.root(); if (!root) return; let s; try { const d = await root.getDirectoryHandle(HOME); s = JSON.parse(await (await (await d.getFileHandle(STATE)).getFile()).text()); } catch { return; /* ainda não começou, ou está sendo gravado agora */ }
  const ff = c.me.ff; if (s?.v !== 1 || s.id !== ff?.id || !Array.isArray(s.ok) || !Array.isArray(s.bad)) return; s.now = Array.isArray(s.now) ? s.now : []; last = s; if (c.busy()) return;
  let n = 0; for (const r of s.ok.slice(ff.got)) { ff.got++; const x = from_(r.p); if (x && !from_(r.to)) { c.add(x, { at: r.to, mb: +r.mb || 0, subs: Array.isArray(r.subs) ? r.subs : [] }); n++; } if (x && c.me.K?.[r.p]) delete c.me.K[r.p]; }
  for (const r of s.bad) if (r.vain) { const x = from_(r.p); if (x) (c.me.K ||= {})[r.p] = x.e[1]; } if (n) { c.fresh(); c.keep(); }
  if (!s.end) return;
  const r = s.ok[0], x = r && from_(r.p), fast = s.ok.length === 1 && r.s > 0 && x?.e[4] ? ` Levou ${r.s < 90 ? `${r.s} s` : `${Math.round(r.s / 60)} min`}, ${Math.round(x.e[4] * 60 / r.s)}x a velocidade de assistir.` : '';
  delete c.me.ff; c.me.fft = 1; X = []; c.keep(); if ($('ffd').open) $('ffd').close();
  c.tell(`O ffmpeg terminou: ${vids(s.ok.length)} ${s.ok.length === 1 ? 'pronto' : 'prontos'}${s.bad.length ? ` e ${num(s.bad.length)} ${s.bad.length === 1 ? `pulado (${tell(s.bad[0].why)})` : 'pulados'}` : ''}.${fast}${s.ok.length ? ' Compare e meça a qualidade na página do título.' : ''}`);
  if (s.ok.length === 1 && s.of === 1) c.both(r.to, r.p);
}
function watch() { clearTimeout(timer); if (!c.me.ff) { draw(); return; } timer = setTimeout(async () => { try { await look(); } catch (e) { console.warn('ffmpeg', e); } draw(); watch(); }, 3000); }
export function setup(x) { c = x; draw(); if (c.me.ff) watch(); }
