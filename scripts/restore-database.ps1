# Aura Shield Database Restore Script (PowerShell)
# Este script restaura un backup de la base de datos SQLite y los archivos de cookies

param(
    [Parameter(Mandatory=$true)]
    [string]$BackupFile
)

$BackupDir = "./backups"
$TempDir = Join-Path $env:TEMP "aura_restore_$(Get-Random)"

# Verificar que el archivo de backup existe
if (!(Test-Path $BackupFile)) {
    # Intentar buscar en el directorio de backups
    $BackupInDir = Join-Path $BackupDir $BackupFile
    if (Test-Path $BackupInDir) {
        $BackupFile = $BackupInDir
    } else {
        Write-Host "❌ Error: Archivo de backup no encontrado: $BackupFile" -ForegroundColor Red
        Write-Host "📁 Backups disponibles:" -ForegroundColor Gray
        Get-ChildItem -Path $BackupDir -Filter "aura_shield_backup_*.zip" -ErrorAction SilentlyContinue | 
            ForEach-Object { Write-Host "   $($_.Name)" -ForegroundColor Gray }
        exit 1
    }
}

Write-Host "🔄 Iniciando restauración de Aura Shield..." -ForegroundColor Cyan
Write-Host "📦 Archivo de backup: $BackupFile" -ForegroundColor Gray

# Crear directorio temporal
New-Item -ItemType Directory -Path $TempDir -Force | Out-Null

# Extraer backup
Write-Host "📦 Extrayendo backup..." -ForegroundColor Yellow
try {
    Expand-Archive -Path $BackupFile -DestinationPath $TempDir -Force
    Write-Host "✅ Backup extraído exitosamente" -ForegroundColor Green
} catch {
    Write-Host "❌ Error al extraer el backup: $($_.Exception.Message)" -ForegroundColor Red
    Remove-Item $TempDir -Recurse -Force -ErrorAction SilentlyContinue
    exit 1
}

# Encontrar el directorio del backup extraído
$BackupExtracted = Get-ChildItem -Path $TempDir -Directory -Filter "aura_shield_backup_*" | Select-Object -First 1
if (!$BackupExtracted) {
    Write-Host "❌ Error: No se encontró el directorio del backup en el archivo extraído" -ForegroundColor Red
    Remove-Item $TempDir -Recurse -Force -ErrorAction SilentlyContinue
    exit 1
}

$BackupExtractedPath = $BackupExtracted.FullName
Write-Host "✅ Backup extraído en: $BackupExtractedPath" -ForegroundColor Green

# Mostrar información del backup
$BackupInfoPath = Join-Path $BackupExtractedPath "backup_info.txt"
if (Test-Path $BackupInfoPath) {
    Write-Host ""
    Write-Host "📋 Información del backup:" -ForegroundColor Cyan
    Get-Content $BackupInfoPath | Write-Host -ForegroundColor Gray
    Write-Host ""
}

# Confirmar restauración
$Confirmation = Read-Host "⚠️  ¿Está seguro de que desea restaurar este backup? Esto sobrescribirá los datos actuales. (y/N)"
if ($Confirmation -notmatch '^[Yy]$') {
    Write-Host "❌ Restauración cancelada" -ForegroundColor Yellow
    Remove-Item $TempDir -Recurse -Force -ErrorAction SilentlyContinue
    exit 0
}

# Detener contenedores
Write-Host "🛑 Deteniendo contenedores..." -ForegroundColor Yellow
try {
    & nerdctl stop aura_shield_frontend aura_shield_backend 2>$null
} catch {
    Write-Host "⚠️  Contenedores no estaban ejecutándose" -ForegroundColor Yellow
}

# Crear directorios de datos si no existen
if (!(Test-Path "./data/db")) {
    New-Item -ItemType Directory -Path "./data/db" -Force | Out-Null
}
if (!(Test-Path "./data/uploads")) {
    New-Item -ItemType Directory -Path "./data/uploads" -Force | Out-Null
}

# Restaurar base de datos
Write-Host "💾 Restaurando base de datos..." -ForegroundColor Yellow
$BackupDbPath = Join-Path $BackupExtractedPath "aura_shield.db"
if (Test-Path $BackupDbPath) {
    Copy-Item $BackupDbPath -Destination "./data/db/aura_shield.db" -Force
    Write-Host "✅ Base de datos restaurada" -ForegroundColor Green
} else {
    Write-Host "⚠️  Base de datos no encontrada en el backup" -ForegroundColor Yellow
}

# Restaurar archivos de cookies
Write-Host "🍪 Restaurando archivos de cookies..." -ForegroundColor Yellow
$BackupUploadsPath = Join-Path $BackupExtractedPath "uploads"
if (Test-Path $BackupUploadsPath) {
    # Limpiar directorio de uploads actual
    Get-ChildItem "./data/uploads" -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force
    # Copiar archivos del backup
    Copy-Item "$BackupUploadsPath\*" -Destination "./data/uploads/" -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host "✅ Archivos de cookies restaurados" -ForegroundColor Green
} else {
    Write-Host "⚠️  Directorio de uploads no encontrado en el backup" -ForegroundColor Yellow
}

# Restaurar configuración (opcional)
$BackupConfigPath = Join-Path $BackupExtractedPath "docker-compose.yml"
if (Test-Path $BackupConfigPath) {
    $ConfigRestore = Read-Host "🔧 ¿Desea restaurar también la configuración docker-compose.yml? (y/N)"
    if ($ConfigRestore -match '^[Yy]$') {
        Copy-Item $BackupConfigPath -Destination "./docker-compose.yml.backup" -Force
        Write-Host "✅ Configuración guardada como docker-compose.yml.backup" -ForegroundColor Green
    }
}

# Limpiar directorio temporal
Remove-Item $TempDir -Recurse -Force -ErrorAction SilentlyContinue

# Reiniciar contenedores
Write-Host "🚀 Reiniciando contenedores..." -ForegroundColor Yellow
& nerdctl compose up -d

# Verificar que los contenedores estén funcionando
Start-Sleep -Seconds 5
Write-Host "🔍 Verificando estado de los servicios..." -ForegroundColor Yellow

# Verificar backend
try {
    $BackendResponse = Invoke-WebRequest -Uri "http://localhost:8000/api/health" -TimeoutSec 10 -ErrorAction Stop
    if ($BackendResponse.StatusCode -eq 200) {
        Write-Host "✅ Backend funcionando correctamente" -ForegroundColor Green
    }
} catch {
    Write-Host "⚠️  Backend no responde, verificar logs: nerdctl logs aura_shield_backend" -ForegroundColor Yellow
}

# Verificar frontend
try {
    $FrontendResponse = Invoke-WebRequest -Uri "http://localhost:3000/api/health" -TimeoutSec 10 -ErrorAction Stop
    if ($FrontendResponse.StatusCode -eq 200) {
        Write-Host "✅ Frontend funcionando correctamente" -ForegroundColor Green
    }
} catch {
    Write-Host "⚠️  Frontend no responde, verificar logs: nerdctl logs aura_shield_frontend" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "🎉 Restauración completada!" -ForegroundColor Green
Write-Host "🌐 Aplicación disponible en: http://localhost:3000" -ForegroundColor Cyan
Write-Host "📊 API disponible en: http://localhost:8000" -ForegroundColor Cyan
Write-Host ""
Write-Host "💡 Comandos útiles:" -ForegroundColor Gray
Write-Host "   - Ver logs del backend: nerdctl logs aura_shield_backend" -ForegroundColor Gray
Write-Host "   - Ver logs del frontend: nerdctl logs aura_shield_frontend" -ForegroundColor Gray
Write-Host "   - Verificar perfiles: curl http://localhost:3000/api/profiles/" -ForegroundColor Gray