// Abrir o Explorador de Arquivos do Windows com um clique. Nenhum site consegue isso sozinho: um comando colado uma vez no PowerShell
// registra, só para o usuário, um tipo de link (organizadormidia:) que abre a pasta. O link leva só o caminho dentro da pasta principal.
const q = s => String(s).replace(/'/g, "''");
// Lê o link, recusa qualquer caminho que saia da pasta escolhida e só abre o Explorador. Nunca executa um arquivo.
const OPEN = String.raw`param([string]$u)
$h = @{}; foreach ($x in ($u -replace '^[^?]*\?', '').Split('&')) { $k, $v = $x.Split([char[]]'=', 2); if ($k) { $h[$k] = [Uri]::UnescapeDataString([string]$v) } }
$reg = Get-Item 'HKCU:\Software\OrganizadorMidia' -ErrorAction SilentlyContinue; if (-not $reg) { return }
$b = [string]$reg.GetValue([string]$h['r']); if (-not $b) { return }
$p = ([string]$h['p']).Replace('/', '\').Trim('\')
if ($p -match '(^|\\)\.\.?(\\|$)' -or $p -match '[:*?"<>|\x00-\x1f]') { return }
$b = $b.TrimEnd('\'); $f = if ($p) { $b + '\' + $p } else { $b + '\' }
while ($p -and -not (Test-Path -LiteralPath $f)) { $k = $p.LastIndexOf('\'); $p = if ($k -gt 0) { $p.Substring(0, $k) } else { '' }; $f = $b + '\' + $p }
$t = if (Test-Path -LiteralPath $f -PathType Leaf) { '/select,"' + $f + '"' } elseif ($f.TrimEnd('\') -match '^[A-Za-z]:$') { $f.TrimEnd('\') + '\' } else { '"' + $f.TrimEnd('\') + '"' }
Start-Process -FilePath "$env:SystemRoot\explorer.exe" -ArgumentList $t`;
// Sem acentos fora do nome da pasta, para sobreviver a qualquer terminal.
export const script = (root, at) => String.raw`& {
$raiz = '${q(root)}'; $base = '${q(at)}'
if (-not $base -or -not (Test-Path -LiteralPath $base)) {
  Add-Type -AssemblyName System.Windows.Forms; $f = New-Object System.Windows.Forms.FolderBrowserDialog; $f.Description = "Escolha a pasta $raiz"
  if ($f.ShowDialog() -ne 'OK') { Write-Host 'Nada foi mudado.'; return }; $base = $f.SelectedPath
}
$dir = Join-Path $env:LOCALAPPDATA 'OrganizadorMidia'; New-Item -ItemType Directory -Path $dir -Force | Out-Null
@'
${OPEN}
'@ | Set-Content -LiteralPath "$dir\abrir.ps1" -Encoding UTF8
$c = 'HKCU:\Software\Classes\organizadormidia'; New-Item -Path "$c\shell\open\command" -Force | Out-Null
Set-Item -Path $c -Value 'URL:Organizador da midia'; Set-ItemProperty -Path $c -Name 'URL Protocol' -Value ''
Set-Item -Path "$c\shell\open\command" -Value "${'`'}"$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe${'`'}" -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ${'`'}"$dir\abrir.ps1${'`'}" ${'`'}"%1${'`'}""
$s = 'HKCU:\Software\OrganizadorMidia'; if (-not (Test-Path $s)) { New-Item -Path $s -Force | Out-Null }; Set-ItemProperty -Path $s -Name $raiz -Value $base
Write-Host "Pronto: $base"; Write-Host 'Pode fechar esta janela e voltar ao site.'
}
`;
export const undo = String.raw`Remove-Item 'HKCU:\Software\Classes\organizadormidia', 'HKCU:\Software\OrganizadorMidia', "$env:LOCALAPPDATA\OrganizadorMidia" -Recurse -ErrorAction SilentlyContinue; Write-Host 'Removido.'
`;
export const link = (root, p) => `organizadormidia:?r=${encodeURIComponent(root)}&p=${encodeURIComponent(p)}`;
