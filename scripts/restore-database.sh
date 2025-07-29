#!/bin/bash

# Aura Shield Database Restore Script
# Este script restaura un backup de la base de datos SQLite y los archivos de cookies

# Verificar que se proporcione el archivo de backup
if [ $# -eq 0 ]; then
    echo "❌ Error: Debe proporcionar el archivo de backup"
    echo "💡 Uso: $0 <archivo_backup.tar.gz>"
    echo "📁 Backups disponibles:"
    ls -la ./backups/aura_shield_backup_*.tar.gz 2>/dev/null || echo "   No hay backups disponibles"
    exit 1
fi

BACKUP_FILE="$1"
BACKUP_DIR="./backups"
TEMP_DIR="/tmp/aura_restore_$$"

# Verificar que el archivo de backup existe
if [ ! -f "$BACKUP_FILE" ]; then
    # Intentar buscar en el directorio de backups
    if [ -f "$BACKUP_DIR/$BACKUP_FILE" ]; then
        BACKUP_FILE="$BACKUP_DIR/$BACKUP_FILE"
    else
        echo "❌ Error: Archivo de backup no encontrado: $BACKUP_FILE"
        exit 1
    fi
fi

echo "🔄 Iniciando restauración de Aura Shield..."
echo "📦 Archivo de backup: $BACKUP_FILE"

# Crear directorio temporal
mkdir -p "$TEMP_DIR"

# Extraer backup
echo "📦 Extrayendo backup..."
tar -xzf "$BACKUP_FILE" -C "$TEMP_DIR"
if [ $? -ne 0 ]; then
    echo "❌ Error al extraer el backup"
    rm -rf "$TEMP_DIR"
    exit 1
fi

# Encontrar el directorio del backup extraído
BACKUP_EXTRACTED=$(find "$TEMP_DIR" -name "aura_shield_backup_*" -type d | head -1)
if [ -z "$BACKUP_EXTRACTED" ]; then
    echo "❌ Error: No se encontró el directorio del backup en el archivo extraído"
    rm -rf "$TEMP_DIR"
    exit 1
fi

echo "✅ Backup extraído en: $BACKUP_EXTRACTED"

# Mostrar información del backup
if [ -f "$BACKUP_EXTRACTED/backup_info.txt" ]; then
    echo ""
    echo "📋 Información del backup:"
    cat "$BACKUP_EXTRACTED/backup_info.txt"
    echo ""
fi

# Confirmar restauración
read -p "⚠️  ¿Está seguro de que desea restaurar este backup? Esto sobrescribirá los datos actuales. (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Restauración cancelada"
    rm -rf "$TEMP_DIR"
    exit 1
fi

# Detener contenedores
echo "🛑 Deteniendo contenedores..."
nerdctl stop aura_shield_frontend aura_shield_backend 2>/dev/null || echo "⚠️  Contenedores no estaban ejecutándose"

# Crear directorios de datos si no existen
mkdir -p "./data/db"
mkdir -p "./data/uploads"

# Restaurar base de datos
echo "💾 Restaurando base de datos..."
if [ -f "$BACKUP_EXTRACTED/aura_shield.db" ]; then
    cp "$BACKUP_EXTRACTED/aura_shield.db" "./data/db/aura_shield.db"
    echo "✅ Base de datos restaurada"
else
    echo "⚠️  Base de datos no encontrada en el backup"
fi

# Restaurar archivos de cookies
echo "🍪 Restaurando archivos de cookies..."
if [ -d "$BACKUP_EXTRACTED/uploads" ]; then
    # Limpiar directorio de uploads actual
    rm -rf "./data/uploads/*" 2>/dev/null
    # Copiar archivos del backup
    cp -r "$BACKUP_EXTRACTED/uploads/"* "./data/uploads/" 2>/dev/null
    echo "✅ Archivos de cookies restaurados"
else
    echo "⚠️  Directorio de uploads no encontrado en el backup"
fi

# Restaurar configuración (opcional)
if [ -f "$BACKUP_EXTRACTED/docker-compose.yml" ]; then
    read -p "🔧 ¿Desea restaurar también la configuración docker-compose.yml? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        cp "$BACKUP_EXTRACTED/docker-compose.yml" "./docker-compose.yml.backup"
        echo "✅ Configuración guardada como docker-compose.yml.backup"
    fi
fi

# Limpiar directorio temporal
rm -rf "$TEMP_DIR"

# Reiniciar contenedores
echo "🚀 Reiniciando contenedores..."
nerdctl compose up -d

# Verificar que los contenedores estén funcionando
sleep 5
echo "🔍 Verificando estado de los servicios..."

# Verificar backend
if curl -s http://localhost:8000/api/health > /dev/null; then
    echo "✅ Backend funcionando correctamente"
else
    echo "⚠️  Backend no responde, verificar logs: nerdctl logs aura_shield_backend"
fi

# Verificar frontend
if curl -s http://localhost:3000/api/health > /dev/null; then
    echo "✅ Frontend funcionando correctamente"
else
    echo "⚠️  Frontend no responde, verificar logs: nerdctl logs aura_shield_frontend"
fi

echo ""
echo "🎉 Restauración completada!"
echo "🌐 Aplicación disponible en: http://localhost:3000"
echo "📊 API disponible en: http://localhost:8000"
echo ""
echo "💡 Comandos útiles:"
echo "   - Ver logs del backend: nerdctl logs aura_shield_backend"
echo "   - Ver logs del frontend: nerdctl logs aura_shield_frontend"
echo "   - Verificar perfiles: curl http://localhost:3000/api/profiles/"