<#
.SYNOPSIS
  Renders each Inspiration's template.pptx in PowerPoint and compares it with the HTML renders (slides/<id>.png).
  Writes a side-by-side sheet per Inspiration to -OutDir and prints a difference score per slide (0 = identical; under 3 is a close twin).
.EXAMPLE
  powershell -File scripts/check-templates.ps1 -Only consulting-slate
#>
param([string[]]$Only, [string]$OutDir = (Join-Path $env:TEMP 'deckspec-template-check'))
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$lib = Join-Path $root 'skills\deckspec\library\inspirations'
New-Item -ItemType Directory -Force $OutDir | Out-Null
$Only = @($Only | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
foreach ($d in Get-ChildItem $lib -Directory | Where-Object { -not $Only -or $Only -contains $_.Name }) {
  $pptx = Join-Path $d.FullName 'template.pptx'
  if (-not (Test-Path $pptx)) { continue }
  $meta = Get-Content (Join-Path $d.FullName 'inspiration.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  $ids = ($meta.slides | ForEach-Object { $_.id }) -join ','
  $ppt = Join-Path $OutDir $d.Name
  if (Test-Path $ppt) { Remove-Item $ppt -Recurse -Force }
  & powershell -NoProfile -File (Join-Path $PSScriptRoot 'render-pptx.ps1') -Pptx $pptx -OutDir $ppt | Out-Null
  $score = & python (Join-Path $PSScriptRoot 'lib\compare.py') (Join-Path $d.FullName 'slides') $ppt (Join-Path $OutDir "$($d.Name).png") $ids
  "$($d.Name): $score"
}
"sheets: $OutDir"
