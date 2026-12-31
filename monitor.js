// Uso do computador: placa de vídeo, processador e memória. Nenhum site consegue ler isso sozinho,
// então um comando no PowerShell mede e entrega os números só para este endereço, dentro do próprio computador.
const $ = i => document.getElementById(i), PORT = 48265, URL_ = `http://127.0.0.1:${PORT}/`;
let c = null, on = false, miss = 0, timer = 0;

// Só lê contadores do Windows. Termina ao fechar a janela. Sem acentos, para sobreviver a qualquer terminal.
export const script = origin => String.raw`& {
$site = '${origin}'; $porta = ${PORT}; $smi = (Get-Command nvidia-smi -ErrorAction SilentlyContinue).Source; $usa = [bool]$smi; $m = @{ video = $true }
function Mede {
  $r = @{ v = 1 }
  try { $p = Get-CimInstance Win32_PerfFormattedData_Counters_ProcessorInformation -Filter "Name='_Total'" -ErrorAction Stop; $r.cpu = [math]::Min(100, [int]$p.PercentProcessorUtility) } catch { }
  try { $o = Get-CimInstance Win32_OperatingSystem -ErrorAction Stop; $r.mem = [int](($o.TotalVisibleMemorySize - $o.FreePhysicalMemory) / 1024); $r.memT = [int]($o.TotalVisibleMemorySize / 1024) } catch { }
  if ($usa) {
    $q = 'utilization.gpu,memory.used,memory.total,temperature.gpu,name'; if ($m.video) { $q += ',utilization.encoder,utilization.decoder' }
    $l = @(& $smi "--query-gpu=$q" '--format=csv,noheader,nounits' 2>$null)[0]
    if ($LASTEXITCODE -ne 0 -and $m.video) { $m.video = $false; $l = @(& $smi '--query-gpu=utilization.gpu,memory.used,memory.total,temperature.gpu,name' '--format=csv,noheader,nounits' 2>$null)[0] }
    $a = @("$l".Split(',') | ForEach-Object { $_.Trim() }); $k = 'gpu', 'vram', 'vramT', 'temp', 'nome', 'enc', 'dec'
    for ($i = 0; $i -lt $a.Count; $i++) { if ($i -eq 4) { $r.nome = $a[4] } elseif ($a[$i] -match '^\d+$') { $r[$k[$i]] = [int]$a[$i] } }
  } else {
    try {
      $s = @{}; Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -ErrorAction Stop | ForEach-Object { if ($_.Name -match 'engtype_(\w+)') { $s[$Matches[1]] += [int]$_.UtilizationPercentage } }
      if ($s.Count) { $r.gpu = [math]::Min(100, [int](($s.Values | Measure-Object -Maximum).Maximum)); if ($s.ContainsKey('VideoEncode')) { $r.enc = [math]::Min(100, $s['VideoEncode']) } }
    } catch { }
  }
  $r | ConvertTo-Json -Compress
}
$t = New-Object System.Net.Sockets.TcpListener ([System.Net.IPAddress]::Loopback, $porta)
try { $t.Start() } catch { Write-Host 'O medidor ja esta aberto em outra janela.'; return }
Write-Host 'Medidor ligado. Deixe esta janela aberta e volte ao site. Para desligar, feche a janela.'
$guarda = ''; $hora = [DateTime]::MinValue
try {
  while ($true) {
    if (-not $t.Pending()) { Start-Sleep -Milliseconds 80; continue }
    $x = $t.AcceptTcpClient()
    try {
      $x.ReceiveTimeout = 1000; $n = $x.GetStream(); $b = New-Object byte[] 8192; $z = $n.Read($b, 0, 8192); $h = [Text.Encoding]::ASCII.GetString($b, 0, $z)
      $bom = $h -match "(?im)^Origin: $([regex]::Escape($site))\s*$" -and $h -match "(?im)^Host: 127\.0\.0\.1:$porta\s*$"
      if (-not $bom) { $e = '403 Forbidden'; $corpo = '' }
      elseif ($h.StartsWith('OPTIONS')) { $e = '204 No Content'; $corpo = '' }
      else { $e = '200 OK'; if (([DateTime]::Now - $hora).TotalMilliseconds -gt 900) { $guarda = Mede; $hora = [DateTime]::Now }; $corpo = $guarda }
      $f = -join [char[]](13, 10); $c = [Text.Encoding]::UTF8.GetBytes($corpo)
      $w = [Text.Encoding]::ASCII.GetBytes("HTTP/1.1 $e$($f)Access-Control-Allow-Origin: $site$($f)Access-Control-Allow-Private-Network: true$($f)Content-Type: application/json$($f)Cache-Control: no-store$($f)Content-Length: $($c.Length)$($f)Connection: close$f$f")
      $n.Write($w, 0, $w.Length); if ($c.Length) { $n.Write($c, 0, $c.Length) }; $n.Flush()
    } catch { } finally { $x.Close() }
  }
} finally { $t.Stop() }
}
`;

const gig = mb => (mb / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
function bars(r) {
  const has = k => Number.isFinite(r[k]), L = [];
  if (has('gpu')) L.push(['Placa de vídeo', r.gpu, `${r.gpu}%`]);
  if (has('enc')) L.push(['Gravação H.265', r.enc, `${r.enc}%`]);
  if (has('dec')) L.push(['Leitura do vídeo', r.dec, `${r.dec}%`]);
  if (has('vram') && r.vramT) L.push(['Memória da placa', r.vram / r.vramT * 100, `${gig(r.vram)} de ${gig(r.vramT)} GB`, true]);
  if (has('cpu')) L.push(['Processador', r.cpu, `${r.cpu}%`]);
  if (has('mem') && r.memT) L.push(['Memória do PC', r.mem / r.memT * 100, `${gig(r.mem)} de ${gig(r.memT)} GB`, true]);
  return L.map(([t, p, v, full]) => `<div><span>${t}</span><b>${v}</b><i><u class="${full && p > 90 ? 'hi' : ''}" style="width:${Math.max(0, Math.min(100, p))}%"></u></i></div>`).join('') + (has('temp') ? `<div class="deg"><span>Temperatura da placa</span><b>${r.temp} °C</b></div>` : '');
}
async function read() {
  const r = await fetch(URL_, { signal: AbortSignal.timeout(6000), cache: 'no-store' }); if (!r.ok) throw Error('recusado'); return r.json();
}
async function loop() {
  clearTimeout(timer); if (!on) return;
  try { const r = await read(); miss = 0; if (on) { $('usel').innerHTML = bars(r); $('uset').textContent = r.nome || 'Uso do computador'; $('use').hidden = false; } }
  catch { if (++miss > 3) { on = false; $('use').hidden = true; c.tell('O medidor foi desligado. Para ver o uso de novo, clique em "Uso do PC".'); return; } }
  if (on) timer = setTimeout(loop, 2000);
}
const start = () => { on = true; miss = 0; loop(); };
export async function open() {
  if (on) { stop(); return; }
  if (!c.win) { c.tell('O medidor funciona só no Windows. No Mac, abra o Monitor de Atividade.'); return; }
  // se já estiver ligado, nem mostra a explicação. Só pergunta quando a permissão existe, para o aviso do Chrome não surgir do nada.
  if (await granted()) try { await read(); start(); return; } catch { /* ainda desligado */ }
  $('usm').textContent = ''; $('usd').showModal();
}
const granted = async () => { for (const name of ['loopback-network', 'local-network-access']) try { return (await navigator.permissions.query({ name })).state === 'granted'; } catch { /* nome que este Chrome não conhece */ } return false; };
export function stop() { on = false; clearTimeout(timer); $('use').hidden = true; }
export async function setup(x) {
  c = x; if (c.win && await granted()) try { await read(); start(); } catch { /* desligado */ }
}
$('usc').onclick = async () => { try { await navigator.clipboard.writeText(script(location.origin)); $('usm').textContent = 'Comando copiado. Agora cole no PowerShell e tecle Enter.'; } catch { c.save(new Blob([script(location.origin)], { type: 'text/plain' }), 'medidor.txt'); } };
$('usy').onclick = async () => {
  $('usm').textContent = 'Procurando o medidor…';
  try { await read(); $('usd').close(); start(); } catch { $('usm').textContent = 'Não achei o medidor. Confira se a janela do PowerShell está aberta e diz "Medidor ligado". Se o Chrome perguntar sobre acesso a apps ou à rede deste computador, escolha Permitir.'; }
};
$('usn').onclick = () => $('usd').close();
$('usx').onclick = stop;
