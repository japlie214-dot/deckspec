<#
.SYNOPSIS
  Renders each Inspiration's source deck (specimens/<id>/sample-deck.html, kept in the repo but never read by the plugin) into library/inspirations/<id>/thumb.png (a 1280x720 contact sheet of four slides)
  and slides/s<N>.png (one 960x540 image per slide, returned by the deckspec MCP tools).
.DESCRIPTION
  Dev-only script; nothing here ships as runtime code. Uses headless Microsoft Edge or Google Chrome.
  -Full also writes a half-scale render of every slide to -OutDir for visual review.
.EXAMPLE
  powershell -File scripts/render-thumbs.ps1
  powershell -File scripts/render-thumbs.ps1 -Full -OutDir $env:TEMP\deckspec-renders
#>
param(
  [string]$Browser,
  [string[]]$Slides = @('s1', 's2', 's3', 's5'),
  [switch]$Full,
  [switch]$NoSlides,
  [string[]]$Only,
  [string]$OutDir = (Join-Path $env:TEMP 'deckspec-renders')
)
$ErrorActionPreference = 'Stop'

$root  = Split-Path -Parent $PSScriptRoot
$looks = Join-Path $root 'specimens'
$library = Join-Path $root 'skills\deckspec\library\inspirations'

if (-not $Browser) {
  $candidates = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe"
  )
  $Browser = $candidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
}
if (-not $Browser -or -not (Test-Path $Browser)) {
  Write-Error "No Edge or Chrome found (looked for '$Browser'). Pass -Browser <path to msedge.exe or chrome.exe>."
  exit 1
}

$work = Join-Path ([IO.Path]::GetTempPath()) ('deckspec-thumbs-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force $work | Out-Null
if ($Full) { New-Item -ItemType Directory -Force $OutDir | Out-Null }

function Invoke-Shot([string]$url, [string]$png, [int]$w, [int]$h, [double]$scale) {
  # A fresh profile per shot: a shared one lets a lingering headless process swallow the next launch.
  $profile = Join-Path $work ('profile-' + [guid]::NewGuid().ToString('N'))
  if (Test-Path $png) { Remove-Item $png -Force }
  $argv = @('--headless=new', '--disable-gpu', '--hide-scrollbars', "--user-data-dir=$profile",
            "--force-device-scale-factor=$scale", "--window-size=$w,$h", "--screenshot=$png",
            '--virtual-time-budget=3000', $url)
  $p = Start-Process -FilePath $Browser -ArgumentList $argv -PassThru -WindowStyle Hidden
  $deadline = (Get-Date).AddSeconds(60)
  while ((Get-Date) -lt $deadline -and -not ((Test-Path $png) -and (Get-Item $png).Length -gt 0 -and $p.HasExited)) {
    Start-Sleep -Milliseconds 500
  }
  # Stop only processes that use this shot's private profile.
  Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($profile) } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  if (-not (Test-Path $png) -or (Get-Item $png).Length -eq 0) { throw "Render failed or timed out for $url" }
}

$count = 0
try {
  $Only = @($Only | ForEach-Object { $_ -split "," } | Where-Object { $_ })
  foreach ($dir in Get-ChildItem $looks -Directory | Where-Object { -not $Only -or $Only -contains $_.Name }) {
    $deck = Join-Path $dir.FullName 'sample-deck.html'
    if (-not (Test-Path $deck)) { continue }
    $deckUrl = 'file:///' + ($deck -replace '\\', '/')

    $cells = ($Slides | ForEach-Object {
      "<div class='c'><iframe scrolling='no' src='$deckUrl#$_'></iframe></div>"
    }) -join "`n"
    $sheet = @"
<!DOCTYPE html><html><head><meta charset='utf-8'><style>
*{margin:0;padding:0;box-sizing:border-box}
body{width:1280px;height:720px;display:grid;grid-template-columns:640px 640px;grid-template-rows:360px 360px;background:#000;overflow:hidden}
.c{width:640px;height:360px;overflow:hidden;position:relative}
iframe{border:0;width:1920px;height:1080px;transform:scale(0.33334);transform-origin:0 0;position:absolute;left:0;top:0}
</style></head><body>
$cells
</body></html>
"@
    $sheetPath = Join-Path $work "$($dir.Name).html"
    Set-Content -Path $sheetPath -Value $sheet -Encoding utf8
    Invoke-Shot ('file:///' + ($sheetPath -replace '\\', '/')) (Join-Path (Join-Path $library $dir.Name) 'thumb.png') 1280 720 1
    Write-Output "thumb  $($dir.Name)"

    if (-not $NoSlides) {
      $slideDir = Join-Path (Join-Path $library $dir.Name) 'slides'
      New-Item -ItemType Directory -Force $slideDir | Out-Null
      $ids = [regex]::Matches((Get-Content $deck -Raw), 'class="slide[^"]*" id="(s\d+)"') | ForEach-Object { $_.Groups[1].Value }
      foreach ($id in $ids) {
        # The slide in an iframe at its anchor, like the contact sheet: headless capture does not scroll a top-level page to a hash.
        $one = Join-Path $work "$($dir.Name)-$id.html"
        Set-Content -Path $one -Encoding utf8 -Value "<!DOCTYPE html><html><head><meta charset='utf-8'><style>*{margin:0;padding:0}body{width:1920px;height:1080px;overflow:hidden;background:#000}iframe{border:0;width:1920px;height:1080px;display:block}</style></head><body><iframe scrolling='no' src='$deckUrl#$id'></iframe></body></html>"
        Invoke-Shot ('file:///' + ($one -replace '\\', '/')) (Join-Path $slideDir "$id.png") 1920 1080 0.5
      }
      Write-Output "slides $($dir.Name) ($($ids.Count))"
    }

    if ($Full) {
      $n = ([regex]::Matches((Get-Content $deck -Raw), 'class="slide')).Count
      Invoke-Shot $deckUrl (Join-Path $OutDir "$($dir.Name).png") 1920 (96 + $n * 1128) 0.5
      Write-Output "full   $($dir.Name) ($n slides)"
    }
    $count++
  }
} finally {
  Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue
}
if ($count -eq 0) { Write-Error "No sample decks found under $looks"; exit 1 }
Write-Output "Rendered $count inspiration(s)."
