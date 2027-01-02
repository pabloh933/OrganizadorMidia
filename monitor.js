// Uso do computador: placa de vídeo, processador e memória. Nenhum site consegue ler isso sozinho,
// então um comando no PowerShell mede e entrega os números só para este endereço, dentro do próprio computador.
const $ = i => document.getElementById(i), PORT = 48265, URL_ = `http://127.0.0.1:${PORT}/`;
let c = null, on = false, miss = 0, timer = 0;

// Só lê contadores do Windows. Termina ao fechar a janela. Sem acentos, para sobreviver a qualquer terminal.
export const script = origin => String.raw`& {
$site = '${origin}'; $porta = ${PORT}; $smi = (Get-Command nvidia-smi -ErrorAction SilentlyContinue).Source; $usa = [bool]$smi; $m = @{ video = $true }
# temperaturas do Libre Hardware Monitor, quando ele estiver aberto com o Remote Web Server ligado
function Sensores {
  $k = New-Object System.Net.Sockets.TcpClient
  try { $w = $k.BeginConnect('127.0.0.1', 8085, $null, $null); if (-not ($w.AsyncWaitHandle.WaitOne(250) -and $k.Connected)) { return '' } } catch { return '' } finally { $k.Close() }
  try {
    $q = [System.Net.WebRequest]::Create('http://127.0.0.1:8085/data.json'); $q.Timeout = 1500; $q.Proxy = $null; $a = $q.GetResponse()
    try { $l = New-Object System.IO.StreamReader($a.GetResponseStream(), [Text.Encoding]::UTF8); return $l.ReadToEnd().Trim() } finally { $a.Close() }
  } catch { return '' }
}
function Mede {
  $r = @{ v = 2 }
  try { $p = Get-CimInstance Win32_PerfFormattedData_Counters_ProcessorInformation -Filter "Name='_Total'" -ErrorAction Stop; $r.cpu = [math]::Min(100, [int]$p.PercentProcessorUtility) } catch { }
  try { $o = Get-CimInstance Win32_OperatingSystem -ErrorAction Stop; $r.mem = [int](($o.TotalVisibleMemorySize - $o.FreePhysicalMemory) / 1024); $r.memT = [int]($o.TotalVisibleMemorySize / 1024) } catch { }
  if ($usa) {
    $base = 'utilization.gpu,memory.used,memory.total,temperature.gpu,name,fan.speed,power.draw'; $q = $base; if ($m.video) { $q += ',utilization.encoder,utilization.decoder' }
    $l = @(& $smi "--query-gpu=$q" '--format=csv,noheader,nounits' 2>$null)[0]
    if ($LASTEXITCODE -ne 0 -and $m.video) { $m.video = $false; $l = @(& $smi "--query-gpu=$base" '--format=csv,noheader,nounits' 2>$null)[0] }
    $a = @("$l".Split(',') | ForEach-Object { $_.Trim() }); $k = 'gpu', 'vram', 'vramT', 'temp', 'nome', 'fan', 'watt', 'enc', 'dec'
    for ($i = 0; $i -lt $a.Count; $i++) { if ($i -eq 4) { $r.nome = $a[4] } elseif ($a[$i] -match '^\d+(\.\d+)?$') { $r[$k[$i]] = [int][double]::Parse($a[$i], [Globalization.CultureInfo]::InvariantCulture) } }
  } else {
    try {
      $s = @{}; Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine -ErrorAction Stop | ForEach-Object { if ($_.Name -match 'engtype_(\w+)') { $s[$Matches[1]] += [int]$_.UtilizationPercentage } }
      if ($s.Count) { $r.gpu = [math]::Min(100, [int](($s.Values | Measure-Object -Maximum).Maximum)); if ($s.ContainsKey('VideoEncode')) { $r.enc = [math]::Min(100, $s['VideoEncode']) } }
    } catch { }
  }
  $j = [string]($r | ConvertTo-Json -Compress); $s = [string](Sensores); if ($s.StartsWith('{') -and $s.EndsWith('}')) { $j = $j.Substring(0, $j.Length - 1) + ',"s":' + $s + '}' }
  return $j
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

// Temperaturas do Libre Hardware Monitor: a do processador, a dos discos e o ponto mais quente da placa.
export function heat(tree) {
  const cpu = [], disks = []; let spot = null;
  const walk = (n, hw) => {
    if (!n || typeof n !== 'object') return; if (n.HardwareId || !n.SensorId && n.Children?.some?.(x => x?.Children?.some?.(y => y?.SensorId))) hw = n.Text || hw;
    if (n.SensorId && n.Type === 'Temperature') {
      const v = Number.isFinite(n.RawValue) ? n.RawValue : parseFloat(String(n.Value).replace(',', '.')), id = String(n.SensorId).toLowerCase(), t = String(n.Text || '');
      if (v > 0 && v < 150) {
        if (/^\/[a-z]*cpu\//.test(id)) { if (!/distance|tjmax/i.test(t)) cpu.push([t, v]); }
        else if (/^\/gpu/.test(id)) { if (/hot ?spot/i.test(t)) spot = Math.max(spot || 0, v); }
        else if (!/^\/(lpc|motherboard|memory|ram|psu|battery|ec|embedded|cooler|nic)/.test(id) && /^(composite )?temperature( #?1)?$/i.test(t) && !disks.some(d => d.id === id.replace(/\/temperature.*/, ''))) disks.push({ id: id.replace(/\/temperature.*/, ''), name: String(hw || 'Disco'), v });
      }
    }
    for (const k of Array.isArray(n.Children) ? n.Children : []) walk(k, hw);
  };
  walk(tree, ''); const main = cpu.find(([t]) => /package|tctl|tdie/i.test(t)) || cpu.reduce((a, x) => !a || x[1] > a[1] ? x : a, null);
  return { cpu: main ? Math.round(main[1]) : null, spot: spot ? Math.round(spot) : null, disks: disks.slice(0, 6).map(d => ({ name: d.name, v: Math.round(d.v) })) };
}
// a partir de quantos graus está quente e muito quente
const HOT = { gpu: [80, 87], spot: [95, 105], cpu: [85, 95], disk: [60, 70] };
const deg = (t, v, k) => { const h = v >= HOT[k][1] ? 2 : v >= HOT[k][0] ? 1 : 0; return `<div class="deg h${h}"><span>${t}</span><b>${v} °C</b><small>${['normal', 'quente', 'muito quente'][h]}</small></div>`; };
const esc = t => t.replace(/[&<>"]/g, x => `&#${x.charCodeAt(0)};`);
function heats(r) {
  const has = k => Number.isFinite(r[k]), s = r.s ? heat(r.s) : null, L = [];
  if (has('temp')) L.push(deg('Placa de vídeo', r.temp, 'gpu')); if (s?.spot) L.push(deg('Ponto mais quente da placa', s.spot, 'spot'));
  if (s?.cpu) L.push(deg('Processador', s.cpu, 'cpu')); for (const d of s?.disks || []) L.push(deg(esc(d.name), d.v, 'disk'));
  const full = s && (s.cpu || s.disks.length);
  return `<section class="tmps"><h3>Temperaturas</h3>${L.join('')}${full && s.cpu ? '' : `<button type="button" class="lk" data-heat>${full ? 'Falta a do processador' : 'Ver também processador e SSD'}</button>`}</section>`;
}
// passo a passo das temperaturas que o Windows não mostra sozinho
export function guide() {
  let d = $('hgd'); if (!d) {
    d = document.createElement('dialog'); d.id = 'hgd'; d.setAttribute('aria-labelledby', 'hgt'); document.body.append(d);
    d.innerHTML = `<h2 id="hgt">Temperatura do processador e do SSD</h2><p>A da placa de vídeo já aparece sozinha. As outras, o Windows não entrega direto. Quem lê é o Libre Hardware Monitor, um programa gratuito e de código aberto.</p>
<ol><li><b>Baixe</b> o arquivo .zip na <a href="https://github.com/LibreHardwareMonitor/LibreHardwareMonitor/releases/latest" target="_blank" rel="noopener">página oficial, no GitHub</a>, e extraia. Não use o site librehardwaremonitor.com: ele não é do projeto.</li><li>Clique com o botão direito em <b>LibreHardwareMonitor.exe</b> e escolha <b>Executar como administrador</b>. Se ele pedir para instalar o PawnIO, é a peça que lê o sensor do processador.</li><li>No menu dele, abra <b>Options</b>, <b>Remote Web Server</b> e clique em <b>Run</b>.</li><li>Feche a janela do PowerShell do medidor, se estiver aberta. Copie o comando de novo, cole no PowerShell e tecle Enter.</li></ol>
<p class="sub">Deixe o programa aberto enquanto quiser ver as temperaturas. Se o Windows perguntar sobre acesso à rede, pode negar: o site lê só dentro deste computador.</p><p id="hgm" role="status"></p><div class="go"><button data-hx>Fechar</button><button data-hc class="pri">Copiar comando</button></div>`;
    d.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if ('hx' in b.dataset) { d.close(); return; } try { await navigator.clipboard.writeText(script(location.origin)); $('hgm').textContent = 'Comando copiado. Cole no PowerShell e tecle Enter.'; } catch { c.save(new Blob([script(location.origin)], { type: 'text/plain' }), 'medidor.txt'); } };
  }
  $('hgm').textContent = ''; d.showModal();
}
addEventListener('click', e => { if (e.target.closest?.('[data-heat]')) guide(); });

const gig = mb => (mb / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
function bars(r) {
  const has = k => Number.isFinite(r[k]), L = [];
  if (has('gpu')) L.push(['Placa de vídeo', r.gpu, `${r.gpu}%`]);
  if (has('enc')) L.push(['Gravação H.265', r.enc, `${r.enc}%`]);
  if (has('dec')) L.push(['Leitura do vídeo', r.dec, `${r.dec}%`]);
  if (has('vram') && r.vramT) L.push(['Memória da placa', r.vram / r.vramT * 100, `${gig(r.vram)} de ${gig(r.vramT)} GB`, true]);
  if (has('fan')) L.push(['Ventoinha da placa', r.fan, `${r.fan}%`]);
  if (has('watt')) L.push(['Consumo da placa', null, `${r.watt} W`]);
  if (has('cpu')) L.push(['Processador', r.cpu, `${r.cpu}%`]);
  if (has('mem') && r.memT) L.push(['Memória do PC', r.mem / r.memT * 100, `${gig(r.mem)} de ${gig(r.memT)} GB`, true]);
  return L.map(([t, p, v, full]) => `<div><span>${t}</span><b>${v}</b>${p === null ? '' : `<i><u class="${full && p > 90 ? 'hi' : ''}" style="width:${Math.max(0, Math.min(100, p))}%"></u></i>`}</div>`).join('') + heats(r);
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
  if (!c.win) { c.tell('O medidor e as temperaturas funcionam só no Windows. No Mac, abra o Monitor de Atividade.'); return; }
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
