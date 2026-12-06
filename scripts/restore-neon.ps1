# Restores the local e-benTAU backup into a Neon PostgreSQL database.
# Usage:
#   powershell -ExecutionPolicy Bypass -File .\scripts\restore-neon.ps1

param(
  [string]$BackupFile = "C:\Users\Kentlee\AppData\Local\Temp\opencode\ebentau-backup-clean.sql",
  [string]$Psql = "C:\Program Files\PostgreSQL\18\bin\psql.exe"
)

if (-not (Test-Path $Psql)) {
  Write-Error "psql.exe not found at: $Psql"
  exit 1
}
if (-not (Test-Path $BackupFile)) {
  Write-Error "Backup file not found at: $BackupFile"
  exit 1
}

$secure = Read-Host "Paste your Neon connection URL" -AsSecureString
$bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
$db = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
[System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)

Write-Host "`nRestoring backup into Neon..." -ForegroundColor Green
& $Psql $db -v ON_ERROR_STOP=1 -f $BackupFile
if ($LASTEXITCODE -ne 0) {
  Write-Error "Restore failed. See the error above."
  exit $LASTEXITCODE
}

Write-Host "`nVerifying SafeSpot table..." -ForegroundColor Green
& $Psql $db -c 'SELECT count(*) FROM "SafeSpot";'
