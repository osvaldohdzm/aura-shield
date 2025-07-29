# Script de diagnóstico para contenedores de Aura Shield
# Ayuda a identificar problemas de conectividad y configuración

Write-Host "🔍 Diagnóstico de Contenedores Aura Shield" -ForegroundColor Cyan
Write-Host "=" * 50 -ForegroundColor Gray

# 1. Verificar estado de contenedores
Write-Host "`n📊 Estado de Contenedores:" -ForegroundColor Yellow
try {
    $containers = nerdctl ps -a --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}\t{{.Image}}"
    if ($containers) {
        Write-Host $containers -ForegroundColor White
    } else {
        Write-Host "❌ No se encontraron contenedores" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Error al obtener estado de contenedores: $($_.Exception.Message)" -ForegroundColor Red
}

# 2. Verificar contenedores específicos de Aura Shield
Write-Host "`n🎯 Contenedores Aura Shield:" -ForegroundColor Yellow
$auraContainers = @("aura_shield_frontend", "aura_shield_backend")
foreach ($container in $auraContainers) {
    try {
        $status = nerdctl ps -a --filter "name=$container" --format "{{.Status}}"
        if ($status) {
            Write-Host "✅ $container : $status" -ForegroundColor Green
        } else {
            Write-Host "❌ $container : No encontrado" -ForegroundColor Red
        }
    } catch {
        Write-Host "❌ $container : Error al verificar" -ForegroundColor Red
    }
}

# 3. Verificar puertos
Write-Host "`n🌐 Verificación de Puertos:" -ForegroundColor Yellow
$ports = @(
    @{Port=3000; Service="Frontend"},
    @{Port=8000; Service="Backend API"}
)

foreach ($portInfo in $ports) {
    try {
        $connection = Test-NetConnection -ComputerName localhost -Port $portInfo.Port -InformationLevel Quiet -WarningAction SilentlyContinue
        if ($connection) {
            Write-Host "✅ Puerto $($portInfo.Port) ($($portInfo.Service)): Accesible" -ForegroundColor Green
        } else {
            Write-Host "❌ Puerto $($portInfo.Port) ($($portInfo.Service)): No accesible" -ForegroundColor Red
        }
    } catch {
        Write-Host "❌ Puerto $($portInfo.Port) ($($portInfo.Service)): Error al verificar" -ForegroundColor Red
    }
}

# 4. Verificar logs del backend
Write-Host "`n📋 Logs del Backend (últimas 20 líneas):" -ForegroundColor Yellow
try {
    $backendLogs = nerdctl logs --tail 20 aura_shield_backend 2>&1
    if ($backendLogs) {
        Write-Host $backendLogs -ForegroundColor Gray
    } else {
        Write-Host "❌ No se pudieron obtener logs del backend" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Error al obtener logs del backend: $($_.Exception.Message)" -ForegroundColor Red
}

# 5. Verificar logs del frontend
Write-Host "`n📋 Logs del Frontend (últimas 10 líneas):" -ForegroundColor Yellow
try {
    $frontendLogs = nerdctl logs --tail 10 aura_shield_frontend 2>&1
    if ($frontendLogs) {
        Write-Host $frontendLogs -ForegroundColor Gray
    } else {
        Write-Host "❌ No se pudieron obtener logs del frontend" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Error al obtener logs del frontend: $($_.Exception.Message)" -ForegroundColor Red
}

# 6. Verificar redes
Write-Host "`n🌐 Redes de Docker:" -ForegroundColor Yellow
try {
    $networks = nerdctl network ls --format "table {{.Name}}\t{{.Driver}}"
    Write-Host $networks -ForegroundColor White
} catch {
    Write-Host "❌ Error al obtener redes: $($_.Exception.Message)" -ForegroundColor Red
}

# 7. Verificar docker-compose.yml
Write-Host "`n📄 Verificación de docker-compose.yml:" -ForegroundColor Yellow
if (Test-Path "./docker-compose.yml") {
    Write-Host "✅ docker-compose.yml encontrado" -ForegroundColor Green
    
    # Verificar configuración de puertos
    $composeContent = Get-Content "./docker-compose.yml" -Raw
    if ($composeContent -match "3000:3000") {
        Write-Host "✅ Puerto 3000 configurado para frontend" -ForegroundColor Green
    } else {
        Write-Host "⚠️ Puerto 3000 no encontrado en configuración" -ForegroundColor Yellow
    }
    
    if ($composeContent -match "8000:8000") {
        Write-Host "✅ Puerto 8000 configurado para backend" -ForegroundColor Green
    } else {
        Write-Host "⚠️ Puerto 8000 no encontrado en configuración" -ForegroundColor Yellow
    }
} else {
    Write-Host "❌ docker-compose.yml no encontrado" -ForegroundColor Red
}

# 8. Verificar recursos del sistema
Write-Host "`n💻 Recursos del Sistema:" -ForegroundColor Yellow
try {
    $memory = Get-WmiObject -Class Win32_OperatingSystem
    $totalMemGB = [math]::Round($memory.TotalVisibleMemorySize / 1MB, 2)
    $freeMemGB = [math]::Round($memory.FreePhysicalMemory / 1MB, 2)
    $usedMemGB = $totalMemGB - $freeMemGB
    
    Write-Host "💾 Memoria: $usedMemGB GB usado / $totalMemGB GB total" -ForegroundColor White
    
    if ($freeMemGB -lt 1) {
        Write-Host "⚠️ Poca memoria disponible, esto puede afectar los contenedores" -ForegroundColor Yellow
    }
} catch {
    Write-Host "❌ No se pudo obtener información de memoria" -ForegroundColor Red
}

# 9. Verificar procesos de nerdctl/docker
Write-Host "`n🔧 Procesos de Contenedores:" -ForegroundColor Yellow
try {
    $processes = Get-Process | Where-Object { $_.ProcessName -match "nerdctl|docker|containerd" } | Select-Object ProcessName, Id, CPU
    if ($processes) {
        $processes | Format-Table -AutoSize | Out-String | Write-Host -ForegroundColor White
    } else {
        Write-Host "❌ No se encontraron procesos de contenedores activos" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Error al verificar procesos: $($_.Exception.Message)" -ForegroundColor Red
}

# 10. Sugerencias de solución
Write-Host "`n💡 Sugerencias de Solución:" -ForegroundColor Cyan
Write-Host "1. Si los contenedores no están corriendo:" -ForegroundColor White
Write-Host "   .\restart-containers.ps1" -ForegroundColor Gray

Write-Host "2. Si hay problemas de puerto:" -ForegroundColor White
Write-Host "   netstat -an | findstr :3000" -ForegroundColor Gray
Write-Host "   netstat -an | findstr :8000" -ForegroundColor Gray

Write-Host "3. Si hay problemas de memoria:" -ForegroundColor White
Write-Host "   nerdctl system prune -f" -ForegroundColor Gray

Write-Host "4. Para reinicio completo:" -ForegroundColor White
Write-Host "   nerdctl kill `$(nerdctl ps -aq)" -ForegroundColor Gray
Write-Host "   nerdctl rm -f `$(nerdctl ps -aq)" -ForegroundColor Gray
Write-Host "   .\restart-containers.ps1" -ForegroundColor Gray

Write-Host "5. Para verificar logs en tiempo real:" -ForegroundColor White
Write-Host "   nerdctl logs -f aura_shield_backend" -ForegroundColor Gray
Write-Host "   nerdctl logs -f aura_shield_frontend" -ForegroundColor Gray

Write-Host "`n🎯 URLs de Acceso:" -ForegroundColor Cyan
Write-Host "Frontend: http://localhost:3000" -ForegroundColor Green
Write-Host "Backend API: http://localhost:8000" -ForegroundColor Green
Write-Host "API Docs: http://localhost:8000/api/docs" -ForegroundColor Green

Write-Host "`n" + "=" * 50 -ForegroundColor Gray
Write-Host "🔍 Diagnóstico completado" -ForegroundColor Cyan