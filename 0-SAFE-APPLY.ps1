#requires -Version 5.1
[CmdletBinding(SupportsShouldProcess=$true)]
param([string]$Target='G:\accounting')
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$source=[IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\')
$dest=[IO.Path]::GetFullPath($Target).TrimEnd('\')
if ($dest -ine 'G:\accounting') {throw 'المسار الوحيد المسموح G:\accounting'}
if ($source -ieq $dest -or $dest.StartsWith($source+'\',[StringComparison]::OrdinalIgnoreCase)) {throw 'استخرج الحزمة إلى مجلد مستقل أولاً'}
if (-not (Test-Path -LiteralPath (Join-Path $dest '.git'))) {throw 'يجب أن يوجد مستودع Git الأصلي'}
$manifest=Get-Content -LiteralPath (Join-Path $source 'APPLY-MANIFEST.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$backup=Join-Path (Split-Path -Parent $dest) ('accounting-backup-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'-'+[Guid]::NewGuid().ToString('N'))
$files=@($manifest.files)
foreach ($item in $files) {
 $rel=[string]$item.path
 if ($rel -match '(^|/)(\.git|node_modules|\.env[^/]*)(/|$)' -or $rel -match '(^|/)\.\.(/|$)' -or [IO.Path]::IsPathRooted($rel)) {throw "مسار محظور: $rel"}
 $src=Join-Path $source ($rel.Replace('/','\'))
 if (-not (Test-Path -LiteralPath $src -PathType Leaf)) {throw "مفقود: $rel"}
 if ((Get-FileHash -LiteralPath $src -Algorithm SHA256).Hash -ine $item.sha256) {throw "فشلت البصمة: $rel"}
 $dst=Join-Path $dest ($rel.Replace('/','\'))
 $parent=Split-Path -Parent $dst
 while ($parent -and $parent -ine $dest) {
  if (Test-Path -LiteralPath $parent) {if ((Get-Item -LiteralPath $parent -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) {throw "مجلد رابط غير مسموح: $parent"}}
  $parent=Split-Path -Parent $parent
 }
 if (Test-Path -LiteralPath $dst) {if ((Get-Item -LiteralPath $dst -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) {throw "ملف رابط غير مسموح: $dst"}}
}
if (-not $PSCmdlet.ShouldProcess($dest,'نسخ احتياطي ثم استبدال الملفات المدرجة فقط')) {return}
New-Item -ItemType Directory -Path $backup | Out-Null
$existing=New-Object 'System.Collections.Generic.List[string]'
$new=New-Object 'System.Collections.Generic.List[string]'
foreach ($item in $files) {
 $rel=([string]$item.path).Replace('/','\')
 $dst=Join-Path $dest $rel
 if (Test-Path -LiteralPath $dst -PathType Leaf) {
  $b=Join-Path $backup $rel
  New-Item -ItemType Directory -Path (Split-Path -Parent $b) -Force | Out-Null
  Copy-Item -LiteralPath $dst -Destination $b -Force
  $existing.Add($rel)
 } elseif (Test-Path -LiteralPath $dst) {throw "تعارض مجلد: $dst"} else {$new.Add($rel)}
}
$manifestDest=Join-Path $dest 'APPLY-MANIFEST.json'
if(Test-Path -LiteralPath $manifestDest -PathType Leaf){
 Copy-Item -LiteralPath $manifestDest -Destination (Join-Path $backup 'APPLY-MANIFEST.json') -Force
 $existing.Add('APPLY-MANIFEST.json')
} else {$new.Add('APPLY-MANIFEST.json')}
$utf8=New-Object System.Text.UTF8Encoding($false)
$info=@{target=$dest;existing=@($existing.ToArray());new=@($new.ToArray());createdAt=(Get-Date).ToString('o')}
[IO.File]::WriteAllText((Join-Path $backup 'rollback.json'),($info|ConvertTo-Json -Depth 6),$utf8)
try {
 foreach ($item in $files) {
  $rel=([string]$item.path).Replace('/','\')
  $dst=Join-Path $dest $rel
  New-Item -ItemType Directory -Path (Split-Path -Parent $dst) -Force | Out-Null
  Copy-Item -LiteralPath (Join-Path $source $rel) -Destination $dst -Force
  if ((Get-FileHash -LiteralPath $dst -Algorithm SHA256).Hash -ine $item.sha256) {throw "فشل تحقق النسخ: $rel"}
 }
 Copy-Item -LiteralPath (Join-Path $source 'APPLY-MANIFEST.json') -Destination (Join-Path $backup 'incoming-manifest.json') -Force
 Copy-Item -LiteralPath (Join-Path $source 'APPLY-MANIFEST.json') -Destination (Join-Path $dest 'APPLY-MANIFEST.json') -Force
} catch {
 foreach ($rel in $existing) {Copy-Item -LiteralPath (Join-Path $backup $rel) -Destination (Join-Path $dest $rel) -Force}
 foreach ($rel in $new) {if(Test-Path -LiteralPath (Join-Path $dest $rel) -PathType Leaf){Remove-Item -LiteralPath (Join-Path $dest $rel) -Force}}
 throw
}
Write-Host "اكتمل النسخ. احتفظ بنسخة الاسترجاع: $backup"
Write-Host 'شغّل 1-VERIFY-AND-BUILD.ps1 في المشروع، ثم اعتمد النشر بعد المراجعة.'
