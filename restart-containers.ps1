<#
.SYNOPSIS
    Script unificado para limpiar y reconstruir completamente el entorno de Aura Shield.
    Combina la limpieza profunda (imágenes, redes) con la reconstrucción de toda la pila de contenedores.

.DESCRIPTION
    Este script realiza las siguientes acciones en orden:
    1.  Detiene y elimina forzosamente todos los contenedores de Aura Shield.
    2.  Elimina todas las imágenes de Docker relacionadas para garantizar una reconstrucción limpia.
    3.  Limpia redes y volúmenes huérfanos del sistema.
    4.  Verifica y corrige la configuración de 'nginx.conf' para apuntar al backend correcto.
    5.  Reconstruye y despliega toda la pila de servicios desde 'docker-compose.yml'.
    6.  Verifica el estado y la conectividad de los contenedores desplegados.
    7.  Muestra logs de diagnóstico si algún contenedor falla.
#>

Write-Host "🚀 INICIANDO LIMPIEZA Y RECONSTRUCCIÓN TOTAL DEL ENTORNO AURA SHIELD 🚀" -ForegroundColor Magenta
Write-Host "======================================================================" -ForegroundColor Magenta

# --- Función para ejecutar comandos con timeout ---
function Invoke-CommandWithTimeout {
    param(
        [string]$Command,
        [int]$TimeoutSeconds = 30,
        [string]$Description = "Comando"
    )
    
    Write-Host "⏳ Ejecutando: $Description..." -ForegroundColor Yellow
    
    try {
        $job = Start-Job -ScriptBlock { 
            param($cmd)
            # Redirigir stderr a stdout para capturar todo
            Invoke-Expression "$cmd 2>&1"
        } -ArgumentList $Command
        
        $completed = Wait-Job $job -Timeout $TimeoutSeconds
        
        if ($completed) {
            Receive-Job $job # Recibir salida para verificar errores
            $jobState = $job.State
            Remove-Job $job
            if ($jobState -eq 'Completed') {
                Write-Host "✅ $Description completado." -ForegroundColor Green
                return $true
            } else {
                Write-Host "⚠️ $Description falló o fue detenido." -ForegroundColor Yellow
                return $false
            }
        } else {
            Write-Host "❌ $Description tardó más de $TimeoutSeconds segundos (Timeout). Forzando detención." -ForegroundColor Red
            Stop-Job $job
            Remove-Job $job
            return $false
        }
    } catch {
        Write-Host "❌ Error crítico en $Description : $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

# --- Verificación de prerrequisitos ---
if (-not (Test-Path "./docker-compose.yml")) {
    Write-Host "❌ Error Crítico: No se encontró docker-compose.yml en el directorio actual." -ForegroundColor Red
    Write-Host "📁 Directorio actual: $(Get-Location)" -ForegroundColor Yellow
    exit 1
}

# Verificar que nerdctl esté disponible
try {
    $null = nerdctl version
    Write-Host "✅ nerdctl está disponible" -ForegroundColor Green
} catch {
    Write-Host "❌ Error Crítico: nerdctl no está disponible o no funciona." -ForegroundColor Red
    Write-Host "💡 Asegúrate de que nerdctl esté instalado y configurado correctamente." -ForegroundColor Yellow
    exit 1
}

# ======================================================================
## 1. Detención y Limpieza Profunda del Entorno Anterior
# ======================================================================
Write-Host "`n🧹 Iniciando fase de limpieza profunda..." -ForegroundColor Cyan

# --- Detener y eliminar contenedores ---
Write-Host "🔍 Buscando contenedores existentes de Aura Shield..." -ForegroundColor Cyan
try {
    $containers = nerdctl ps -a --format "{{.Names}}" | Where-Object { $_ -match "aura_shield" }
    
    if ($containers) {
        Write-Host "📋 Contenedores encontrados: $($containers -join ', ')" -ForegroundColor Yellow
        
        foreach ($container in $containers) {
            Write-Host "🛑 Deteniendo contenedor: $container" -ForegroundColor Yellow
            $stopped = Invoke-CommandWithTimeout -Command "nerdctl stop $container" -TimeoutSeconds 20 -Description "Detener $container"
            if (-not $stopped) {
                Write-Host "⚡ Forzando detención de $container" -ForegroundColor Red
                Invoke-CommandWithTimeout -Command "nerdctl kill $container" -TimeoutSeconds 10 -Description "Forzar detención (kill) de $container"
            }
            Invoke-CommandWithTimeout -Command "nerdctl rm -f $container" -TimeoutSeconds 10 -Description "Eliminar $container"
        }
    } else {
        Write-Host "ℹ️ No se encontraron contenedores de Aura Shield para detener." -ForegroundColor Blue
    }
} catch {
    Write-Host "⚠️ Error al buscar contenedores: $($_.Exception.Message)" -ForegroundColor Yellow
}

# --- Eliminar imágenes para forzar reconstrucción ---
Write-Host "🗑️ Eliminando imágenes antiguas de Aura Shield..." -ForegroundColor Cyan
try {
    # Buscar imágenes de diferentes formas para asegurar que se encuentren
    $auraImages = @()
    
    # Buscar por nombre de repositorio
    $images1 = nerdctl images --format "{{.Repository}}:{{.Tag}}" | Where-Object { $_ -match "aura" -or $_ -match "auraproject" -or $_ -match "aura_shield" }
    $auraImages += $images1
    
    # Buscar por nombre de imagen
    $images2 = nerdctl images --format "{{.Repository}}" | Where-Object { $_ -match "aura" -or $_ -match "auraproject" -or $_ -match "aura_shield" }
    $auraImages += $images2
    
    # Eliminar duplicados
    $auraImages = $auraImages | Sort-Object -Unique
    
    if ($auraImages) {
        Write-Host "📋 Imágenes encontradas: $($auraImages -join ', ')" -ForegroundColor Yellow
        foreach ($image in $auraImages) {
            if ($image -and $image -ne "<none>") {
                Invoke-CommandWithTimeout -Command "nerdctl rmi -f $image" -Description "Eliminar imagen $image"
            }
        }
    } else {
         Write-Host "ℹ️ No se encontraron imágenes de Aura Shield para eliminar." -ForegroundColor Blue
    }
} catch {
    Write-Host "⚠️ No se pudieron eliminar todas las imágenes: $($_.Exception.Message)" -ForegroundColor Yellow
}

# --- Limpiar redes y recursos del sistema ---
Write-Host "🌐 Eliminando redes antiguas..." -ForegroundColor Cyan
try {
    $networks = nerdctl network ls --format "{{.Name}}" | Where-Object { $_ -match "aura" -or $_ -match "aura_shield" }
    foreach ($network in $networks) {
        Invoke-CommandWithTimeout -Command "nerdctl network rm $network" -Description "Eliminar red $network"
    }
} catch {
    Write-Host "⚠️ Error al eliminar redes: $($_.Exception.Message)" -ForegroundColor Yellow
}

Write-Host "🧹 Purgando recursos huérfanos del sistema (volúmenes, etc.)..." -ForegroundColor Cyan
Invoke-CommandWithTimeout -Command "nerdctl system prune -f --volumes" -Description "Limpieza del sistema"

# ======================================================================
## 2. Verificación y Corrección de Configuración
# ======================================================================
Write-Host "`n🔧 Verificando configuración de Nginx..." -ForegroundColor Cyan
if (Test-Path "./frontend/nginx.conf") {
    $nginxContent = Get-Content "./frontend/nginx.conf" -Raw
    # Corregir la verificación para usar el nombre correcto del servicio backend
    if ($nginxContent -match "http://aura_shield_backend:8000") {
        Write-Host "✅ nginx.conf ya está configurado correctamente." -ForegroundColor Green
    } else {
        Write-Host "⚠️ nginx.conf tiene una configuración incorrecta. Corrigiendo..." -ForegroundColor Yellow
        # Reemplazar cualquier configuración incorrecta con la correcta
        $nginxContent = $nginxContent -replace "http://backend:8000", "http://aura_shield_backend:8000"
        $nginxContent = $nginxContent -replace "http://aura_backend_v2:8000", "http://aura_shield_backend:8000"
        $nginxContent = $nginxContent -replace "http://aura_backend:8000", "http://aura_shield_backend:8000"
        $nginxContent | Set-Content "./frontend/nginx.conf"
        Write-Host "✅ Configuración de nginx.conf corregida." -ForegroundColor Green
    }
} else {
    Write-Host "❌ Error: No se encontró el archivo './frontend/nginx.conf'. No se puede continuar." -ForegroundColor Red
    exit 1
}

# ======================================================================
## 3. Reconstrucción y Despliegue del Entorno
# ======================================================================
Write-Host "`n🏗️ Reconstruyendo y desplegando toda la pila de servicios..." -ForegroundColor Cyan
try {
    # Usar --build y --force-recreate para asegurar que todo se cree desde cero
    Write-Host "🔨 Ejecutando nerdctl compose up..." -ForegroundColor Yellow
    $composeOutput = nerdctl compose -f ./docker-compose.yml up --build --force-recreate -d 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Entorno desplegado exitosamente." -ForegroundColor Green
    } else {
        Write-Host "❌ Error crítico al ejecutar 'nerdctl compose up'." -ForegroundColor Red
        Write-Host "📋 Salida del comando:" -ForegroundColor Yellow
        Write-Host $composeOutput
        Write-Host "`n🔍 Verificando logs de los contenedores..." -ForegroundColor Cyan
        nerdctl compose logs --tail 20
        exit 1
    }
} catch {
    Write-Host "❌ Error catastrófico al desplegar contenedores: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# ======================================================================
## 4. Verificación del Estado del Entorno
# ======================================================================
Write-Host "`n📊 Verificando el estado del nuevo entorno..." -ForegroundColor Cyan
Write-Host "⏳ Esperando a que los contenedores se estabilicen..." -ForegroundColor Yellow
Start-Sleep -Seconds 15 # Aumentar el tiempo de espera para contenedores más lentos

# --- Verificar estado final ---
Write-Host "📊 Estado final de los contenedores:" -ForegroundColor Cyan
try {
    nerdctl ps --filter "name=aura_shield" --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}"
} catch {
    Write-Host "⚠️ Error al mostrar el estado de los contenedores: $($_.Exception.Message)" -ForegroundColor Yellow
}

# --- Verificar conectividad ---
Write-Host "🌐 Verificando conectividad a los servicios..." -ForegroundColor Cyan
try {
    $frontendTest = Test-NetConnection -ComputerName localhost -Port 3000 -InformationLevel Quiet -WarningAction SilentlyContinue
    $backendTest = Test-NetConnection -ComputerName localhost -Port 8000 -InformationLevel Quiet -WarningAction SilentlyContinue
    
    if ($frontendTest) {
        Write-Host "✅ Frontend accesible en http://localhost:3000" -ForegroundColor Green
    } else {
        Write-Host "⚠️ Frontend NO responde en el puerto 3000." -ForegroundColor Yellow
        Write-Host "🔍 Verificando logs del frontend..." -ForegroundColor Cyan
        nerdctl logs aura_shield_frontend --tail 10
    }
    
    if ($backendTest) {
        Write-Host "✅ Backend accesible en http://localhost:8000" -ForegroundColor Green
    } else {
        Write-Host "⚠️ Backend NO responde en el puerto 8000." -ForegroundColor Yellow
        Write-Host "🔍 Verificando logs del backend..." -ForegroundColor Cyan
        nerdctl logs aura_shield_backend --tail 10
    }
} catch {
    Write-Host "ℹ️ No se pudo verificar la conectividad automáticamente (Test-NetConnection no disponible)." -ForegroundColor Blue
    Write-Host "🔍 Verificando logs de todos los contenedores..." -ForegroundColor Cyan
    nerdctl compose logs --tail 10
}

# ======================================================================
## 5. Diagnóstico y Finalización
# ======================================================================
# --- Mostrar logs de contenedores que hayan fallado ---
try {
    $failedContainers = nerdctl ps -a --filter "status=exited" --filter "name=aura_shield" --format "{{.Names}}"

    if ($failedContainers) {
        Write-Host "`n🚨 ¡ATENCIÓN! Se detectaron contenedores que fallaron al iniciar." -ForegroundColor Red
        foreach ($container in $failedContainers) {
            Write-Host "📋 Logs recientes de '$container' (contenedor fallido):" -ForegroundColor Yellow
            nerdctl logs --tail 20 $container
            Write-Host "--------------------------------------------------------" -ForegroundColor Gray
        }
    } else {
        Write-Host "✅ Todos los contenedores están ejecutándose correctamente." -ForegroundColor Green
    }
} catch {
    Write-Host "⚠️ Error al verificar contenedores fallidos: $($_.Exception.Message)" -ForegroundColor Yellow
}

Write-Host "`n🎉 ¡Proceso de Reconstrucción Total Completado! 🎉" -ForegroundColor Green
Write-Host "🌐 Accede a la aplicación en: http://localhost:3000" -ForegroundColor Cyan
Write-Host "📚 La documentación de la API debería estar en: http://localhost:8000/api/docs" -ForegroundColor Cyan
Write-Host "🔧 Si hay problemas, ejecuta: nerdctl compose logs" -ForegroundColor Yellow