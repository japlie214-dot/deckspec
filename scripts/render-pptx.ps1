<#
.SYNOPSIS
  Renders every slide of a .pptx to PNG with Microsoft PowerPoint (Windows), for checking templates against their HTML source.
.EXAMPLE
  powershell -File scripts/render-pptx.ps1 -Pptx skills\deckspec\library\inspirations\granary\template.pptx -OutDir $env:TEMP\granary-ppt
.NOTES
  Opens the file read-only and without a window, closes only that file, and quits PowerPoint only if this script started it.
#>
param(
  [Parameter(Mandatory)] [string]$Pptx,
  [Parameter(Mandatory)] [string]$OutDir,
  [int]$Width = 1920,
  [int]$Height = 1080
)
$ErrorActionPreference = 'Stop'
$Pptx = (Resolve-Path $Pptx).Path
New-Item -ItemType Directory -Force $OutDir | Out-Null
$OutDir = (Resolve-Path $OutDir).Path
$wasRunning = [bool](Get-Process POWERPNT -ErrorAction SilentlyContinue)
$app = New-Object -ComObject PowerPoint.Application
try {
  # Open(FileName, ReadOnly, Untitled, WithWindow)
  $pres = $app.Presentations.Open($Pptx, -1, 0, 0)
  try {
    $i = 0
    foreach ($s in $pres.Slides) {
      $i++
      $s.Export((Join-Path $OutDir "s$i.png"), 'PNG', $Width, $Height)
    }
    Write-Output "$i slides -> $OutDir"
  } finally { $pres.Close() }
} finally {
  if (-not $wasRunning -and $app.Presentations.Count -eq 0) { $app.Quit() }
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($app)
}
