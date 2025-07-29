# Aura Shield Database Backup Script (PowerShell)
# Este script crea un backup de la base de datos SQLite y los archivos de cookies

param(
    [string]$BackupDir = "./backups"
)

# Configuración
$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$BackupName = "aura_shield_backup_$Timestamp"

# Crear directorio de backup si no existe
if (!(Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null
}

Write-Host "🔄 Iniciando backup de Aura Shield..." -ForegroundColor Cyan
Write-Host "📅 Timestamp: $Timestamp" -ForegroundColor Gray
Write-Host "📁 Directorio de backup: $BackupDir" -ForegroundColor Gray

# Crear directorio específico para este backup
$BackupPath = Join-Path $BackupDir $BackupName
New-Item -ItemType Directory -Path $BackupPath -Force | Out-Null

# Backup de la base de datos
Write-Host "💾 Copiando base de datos..." -ForegroundColor Yellow
$DbPath = "./data/db/aura_shield.db"
if (Test-Path $DbPath) {
    Copy-Item $DbPath -Destination (Join-Path $BackupPath "aura_shield.db")
    Write-Host "✅ Base de datos copiada exitosamente" -ForegroundColor Green
} else {
    Write-Host "⚠️  Base de datos no encontrada en $DbPath" -ForegroundColor Yellow
}

# Backup de archivos de cookies
Write-Host "🍪 Copiando archivos de cookies..." -ForegroundColor Yellow
$UploadsPath = "./data/uploads"
if (Test-Path $UploadsPath) {
    Copy-Item $UploadsPath -Destination (Join-Path $BackupPath "uploads") -Recurse
    Write-Host "✅ Archivos de cookies copiados exitosamente" -ForegroundColor Green
} else {
    Write-Host "⚠️  Directorio de uploads no encontrado" -ForegroundColor Yellow
}

# Backup de configuración
Write-Host "⚙️  Copiando configuración..." -ForegroundColor Yellow
if (Test-Path "docker-compose.yml") {
    Copy-Item "docker-compose.yml" -Destination (Join-Path $BackupPath "docker-compose.yml")
}
if (Test-Path "backend/app") {
    Copy-Item "backend/app" -Destination (Join-Path $BackupPath "backend_app") -Recurse
}

# Crear archivo de información del backup
$BackupInfo = @"
Aura Shield Backup Information
==============================
Backup Date: $(Get-Date)
Backup Name: $BackupName
Database File: aura_shield.db
Uploads Directory: uploads/
Configuration: docker-compose.yml, backend_app/

Restore Instructions:
1. Stop containers: nerdctl stop aura_shield_frontend aura_shield_backend
2. Remove containers: nerdctl rm aura_shield_frontend aura_shield_backend
3. Copy database: Copy-Item $BackupName/aura_shield.db ./data/db/
4. Copy uploads: Copy-Item $BackupName/uploads/* ./data/uploads/ -Recurse
5. Start containers: nerdctl compose up -d

"@

$BackupInfo | Out-File -FilePath (Join-Path $BackupPath "backup_info.txt") -Encoding UTF8

# Comprimir backup
Write-Host "📦 Comprimiendo backup..." -ForegroundColor Yellow
$ZipPath = Join-Path $BackupDir "$BackupName.zip"
try {
    Compress-Archive -Path $BackupPath -DestinationPath $ZipPath -Force
    Write-Host "✅ Backup comprimido exitosamente: $BackupName.zip" -ForegroundColor Green
    
    # Opcional: eliminar directorio sin comprimir
    # Remove-Item $BackupPath -Recurse -Force
} catch {
    Write-Host "⚠️  Error al comprimir backup: $($_.Exception.Message)" -ForegroundColor Yellow
}

# Mostrar información del backup
Write-Host ""
Write-Host "🎉 Backup completado exitosamente!" -ForegroundColor Green
Write-Host "📁 Ubicación: $ZipPath" -ForegroundColor Gray

if (Test-Path $ZipPath) {
    $BackupSize = (Get-Item $ZipPath).Length
    $BackupSizeMB = [math]::Round($BackupSize / 1MB, 2)
    Write-Host "📊 Tamaño del backup: $BackupSizeMB MB" -ForegroundColor Gray
}

# Limpiar backups antiguos (mantener solo los últimos 5)
Write-Host ""
Write-Host "🧹 Limpiando backups antiguos..." -ForegroundColor Yellow
$OldBackups = Get-ChildItem -Path $BackupDir -Filter "aura_shield_backup_*.zip" | 
              Sort-Object LastWriteTime -Descending | 
              Select-Object -Skip 5

if ($OldBackups) {
    $OldBackups | Remove-Item -Force
    Write-Host "✅ Limpieza completada (manteniendo los 5 backups más recientes)" -ForegroundColor Green
} else {
    Write-Host "✅ No hay backups antiguos para limpiar" -ForegroundColor Green
}

Write-Host ""
Write-Host "✨ Backup de Aura Shield completado exitosamente!" -ForegroundColor Cyan
Write-Host "💡 Para restaurar: .\restore-database.ps1 $BackupName.zip" -ForegroundColor Gray