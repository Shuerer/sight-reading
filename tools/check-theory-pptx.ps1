$ErrorActionPreference = 'Stop'
$notebookDir = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../output/theory-notebook-v4'))
$notebookFont = Join-Path $notebookDir 'fonts/Xiaolai-Regular.ttf'
Add-Type @'
using System;
using System.Runtime.InteropServices;
public class NotebookFontResource {
  [DllImport("gdi32.dll", CharSet=CharSet.Unicode)] public static extern int AddFontResourceEx(string name, uint flags, IntPtr reserved);
  [DllImport("gdi32.dll", CharSet=CharSet.Unicode)] public static extern bool RemoveFontResourceEx(string name, uint flags, IntPtr reserved);
}
'@
$added = [NotebookFontResource]::AddFontResourceEx($notebookFont, 0, [IntPtr]::Zero)
if ($added -eq 0) { throw 'Could not load handwriting font.' }
$alreadyRunning = @(Get-Process POWERPNT -ErrorAction SilentlyContinue).Count -gt 0
$presentation = $null
$powerpoint = $null
try {
  $powerpoint = New-Object -ComObject PowerPoint.Application
  $sourceFile = Join-Path $notebookDir '乐理手札-学霸笔记-可编辑.pptx'
  $presentation = $powerpoint.Presentations.Open($sourceFile, 0, 0, 0)
  $checkDir = Join-Path $notebookDir 'pptx-check'
  New-Item -ItemType Directory -Path $checkDir -Force | Out-Null
  $presentation.SaveAs($sourceFile, 24, -1)
  foreach ($slide in $presentation.Slides) {
    $targetImage = Join-Path $checkDir ('{0:D2}.png' -f $slide.SlideIndex)
    $temporaryImage = Join-Path $checkDir ('{0:D2}.render-tmp.png' -f $slide.SlideIndex)
    $slide.Export($temporaryImage, 'PNG', 900, 1440)
    [IO.File]::Move($temporaryImage, $targetImage, $true)
  }
  Write-Output ('PowerPoint opened, saved, and rendered {0} slides.' -f $presentation.Slides.Count)
} finally {
  if ($presentation) { $presentation.Close() }
  if ($powerpoint -and -not $alreadyRunning) { $powerpoint.Quit() }
  [NotebookFontResource]::RemoveFontResourceEx($notebookFont, 0, [IntPtr]::Zero) | Out-Null
}
