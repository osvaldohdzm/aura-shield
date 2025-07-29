# Script para reconstruir completamente el frontend con la nueva configuración
# Fuerza la reconstrucción de la imagen para aplicar cambios en nginx.conf

Write-Host "🔄 Reconstruyendo Frontend con Nueva Configuración..." -ForegroundColor Cyan

# Detener y eliminar contenedor frontend
Write-Host "⏹️ Deteniendo contenedor frontend..." -ForegroundColor Yellow
try {
    nerdctl stop aura_shield_frontend 2>$null
    Write-Host "✅ Contenedor frontend detenido" -ForegroundColor Green
} catch {
    Write-Host "ℹ️ Contenedor frontend no estaba corriendo" -ForegroundColor Blue
}

Write-Host "🗑️ Eliminando contenedor frontend..." -ForegroundColor Yellow
try {
    nerdctl rm -f aura_shield_frontend 2>$null
    Write-Host "✅ Contenedor frontend eliminado" -ForegroundColor Green
} catch {
    Write-Host "ℹ️ Contenedor frontend no existía" -ForegroundColor Blue
}

# Eliminar imagen frontend para forzar reconstrucción
Write-Host "🗑️ Eliminando imagen frontend antigua..." -ForegroundColor Yellow
try {
    $frontendImages = nerdctl images --format "{{.Repository}}:{{.Tag}}" | Where-Object { $_ -match "auraproject.*frontend" }
    foreach ($image in $frontendImages) {
        nerdctl rmi -f $image 2>$null
        Write-Host "✅ Imagen eliminada: $image" -ForegroundColor Green
    }
} catch {
    Write-Host "ℹ️ No se encontraron imágenes frontend para eliminar" -ForegroundColor Blue
}

# Verificar que nginx.conf tiene la configuración correcta
Write-Host "🔍 Verificando configuración de nginx..." -ForegroundColor Cyan
if (Test-Path "./frontend/nginx.conf") {
    $nginxContent = Get-Content "./frontend/nginx.conf" -Raw
    if ($nginxContent -match "http://backend:8000") {
        Write-Host "✅ nginx.conf configurado correctamente (backend:8000)" -ForegroundColor Green
    } else {
        Write-Host "❌ nginx.conf aún tiene configuración incorrecta" -ForegroundColor Red
        Write-Host "🔧 Corrigiendo configuración..." -ForegroundColor Yellow
        
        # Corregir la configuración si es necesario
        $nginxContent = $nginxContent -replace "http://aura_backend_v2:8000", "http://backend:8000"
        $nginxContent | Set-Content "./frontend/nginx.conf"
        Write-Host "✅ Configuración corregida" -ForegroundColor Green
    }
} else {
    Write-Host "❌ No se encontró nginx.conf" -ForegroundColor Red
    exit 1
}

# Reconstruir solo el frontend
Write-Host "🏗️ Reconstruyendo imagen frontend..." -ForegroundColor Green
try {
    nerdctl compose -f ./docker-compose.yml build --no-cache frontend
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Imagen frontend reconstruida exitosamente" -ForegroundColor Green
    } else {
        Write-Host "❌ Error al reconstruir imagen frontend" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "❌ Error crítico al reconstruir frontend: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Iniciar el frontend
Write-Host "🚀 Iniciando contenedor frontend..." -ForegroundColor Green
try {
    nerdctl compose -f ./docker-compose.yml up -d frontend
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Contenedor frontend iniciado" -ForegroundColor Green
    } else {
        Write-Host "❌ Error al iniciar contenedor frontend" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "❌ Error crítico al iniciar frontend: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# Esperar a que el contenedor esté listo
Write-Host "⏳ Esperando a que el frontend esté listo..." -ForegroundColor Cyan
$maxWaitTime = 60
$waitTime = 0
$frontendReady = $false

while ($waitTime -lt $maxWaitTime -and -not $frontendReady) {
    Start-Sleep -Seconds 3
    $waitTime += 3
    
    try {
        $containerStatus = nerdctl ps --filter "name=aura_shield_frontend" --format "{{.Status}}"
        if ($containerStatus -match "Up") {
            $frontendReady = $true
            Write-Host "✅ Frontend está funcionando" -ForegroundColor Green
        } else {
            Write-Host "⏳ Esperando... ($waitTime/$maxWaitTime segundos) - Estado: $containerStatus" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "⏳ Esperando... ($waitTime/$maxWaitTime segundos)" -ForegroundColor Yellow
    }
}

if (-not $frontendReady) {
    Write-Host "⚠️ El frontend tardó más de lo esperado en iniciarse" -ForegroundColor Yellow
    Write-Host "📋 Verificando logs..." -ForegroundColor Cyan
    nerdctl logs --tail 10 aura_shield_frontend
}

# Verificar estado final
Write-Host "📊 Estado final:" -ForegroundColor Cyan
nerdctl ps --filter "name=aura_shield" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

# Verificar conectividad
Write-Host "🌐 Verificando conectividad..." -ForegroundColor Cyan
try {
    $frontendTest = Test-NetConnection -ComputerName localhost -Port 3000 -InformationLevel Quiet -WarningAction SilentlyContinue
    
    if ($frontendTest) {
        Write-Host "✅ Frontend accesible en http://localhost:3000" -ForegroundColor Green
    } else {
        Write-Host "⚠️ Frontend no responde en puerto 3000" -ForegroundColor Yellow
    }
} catch {
    Write-Host "ℹ️ No se pudo verificar conectividad automáticamente" -ForegroundColor Blue
}

# Mostrar logs recientes del frontend
Write-Host "📋 Logs recientes del frontend:" -ForegroundColor Cyan
nerdctl logs --tail 15 aura_shield_frontend

Write-Host "`n🎉 Reconstrucción del frontend completada!" -ForegroundColor Green
Write-Host "🌐 Accede a la aplicación en: http://localhost:3000" -ForegroundColor Cyan
Write-Host "📚 Si hay problemas, revisa los logs arriba" -ForegroundColor Yellow