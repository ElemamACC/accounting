#requires -Version 5.1
[CmdletBinding()]
param([switch]$Commit,[switch]$SkipBrowserTests)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
Set-Location -LiteralPath $PSScriptRoot
function Invoke-Checked([string]$Exe,[string[]]$Arguments){
 & $Exe @Arguments
 $code=$LASTEXITCODE
 if($code -ne 0){throw "$Exe failed ($code): $Arguments"}
}
Invoke-Checked 'node.exe' @('--version')
Invoke-Checked 'npm.cmd' @('ci','--no-audit','--no-fund')
Invoke-Checked 'npm.cmd' @('run','check')
Invoke-Checked 'npm.cmd' @('run','budget')
if(-not $SkipBrowserTests) {
 Invoke-Checked 'npx.cmd' @('playwright','install','chromium')
 Invoke-Checked 'npm.cmd' @('run','test:e2e')
} else {
 if($Commit){throw 'لا يسمح بعمل commit مع تخطي اختبار المتصفح'}
 Write-Warning 'تم تخطي المتصفح: لا تعتمد الإنتاج'
}
Invoke-Checked 'npm.cmd' @('run','build')
if($Commit) {
 if(-not (Test-Path -LiteralPath '.git')){throw 'Git الأصلي غير موجود'}
 Invoke-Checked 'git.exe' @('status','--short')
 $approval=Read-Host 'راجع التغييرات واحفظها. اكتب COMMIT-ELEMAMACC للمتابعة'
 if($approval -cne 'COMMIT-ELEMAMACC'){throw 'لم يتم اعتماد الالتزام'}
 $manifestPath=Join-Path $PSScriptRoot 'APPLY-MANIFEST.json'
 if(-not(Test-Path -LiteralPath $manifestPath)){throw 'Manifest مفقود'}
 $manifest=Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8|ConvertFrom-Json
 $staged=& git.exe diff --cached --name-only
 $code=$LASTEXITCODE
 if($code -ne 0 -or @($staged).Count -gt 0){throw 'يوجد staging سابق. لا يتم تعديله'}
 foreach($item in $manifest.files){
  $path=[string]$item.path
  if($path -notmatch '(^dist/|^audit-output/|^APPLY-MANIFEST)' -and (Test-Path -LiteralPath $path)){Invoke-Checked 'git.exe' @('add','--',$path)}
 }
 Invoke-Checked 'git.exe' @('diff','--cached','--check')
 Invoke-Checked 'git.exe' @('diff','--cached','--stat')
 $approval=Read-Host 'اكتب CONFIRM بعد مراجعة الملفات staged'
 if($approval -cne 'CONFIRM'){throw 'أوقف الالتزام؛ راجع ملفات staging يدوياً'}
 Invoke-Checked 'git.exe' @('commit','-m','release(elemamacc): v4.0 verified build')
}
Write-Host 'نجح البناء والتحقق المحدد. مجلد النشر dist؛ راجع سجل الإصدار.'
