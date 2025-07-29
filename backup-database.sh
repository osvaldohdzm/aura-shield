#!/bin/bash

# Aura Shield Database Backup Script
# Este script crea un backup de la base de datos SQLite y los archivos de cookies

# Configuración
BACKUP_DIR="./backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_NAME="aura_shield_backup_${TIMESTAMP}"

# Crear directorio de backup si no existe
mkdir -p "$BACKUP_DIR"

echo "🔄 Iniciando backup de Aura Shield..."
echo "📅 Timestamp: $TIMESTAMP"
echo "📁 Directorio de backup: $BACKUP_DIR"

# Crear directorio específico para este backup
BACKUP_PATH="$BACKUP_DIR/$BACKUP_NAME"
mkdir -p "$BACKUP_PATH"

# Backup de la base de datos
echo "💾 Copiando base de datos..."
if [ -f "./data/db/aura_shield.db" ]; then
    cp "./data/db/aura_shield.db" "$BACKUP_PATH/aura_shield.db"
    echo "✅ Base de datos copiada exitosamente"
else
    echo "⚠️  Base de datos no encontrada en ./data/db/aura_shield.db"
fi

# Backup de archivos de cookies
echo "🍪 Copiando archivos de cookies..."
if [ -d "./data/uploads" ]; then
    cp -r "./data/uploads" "$BACKUP_PATH/uploads"
    echo "✅ Archivos de cookies copiados exitosamente"
else
    echo "⚠️  Directorio de uploads no encontrado"
fi

# Backup de configuración
echo "⚙️  Copiando configuración..."
cp "docker-compose.yml" "$BACKUP_PATH/docker-compose.yml" 2>/dev/null || echo "⚠️  docker-compose.yml no encontrado"
cp -r "backend/app" "$BACKUP_PATH/backend_app" 2>/dev/null || echo "⚠️  Backend app no encontrado"

# Crear archivo de información del backup
cat > "$BACKUP_PATH/backup_info.txt" << EOF
Aura Shield Backup Information
==============================
Backup Date: $(date)
Backup Name: $BACKUP_NAME
Database File: aura_shield.db
Uploads Directory: uploads/
Configuration: docker-compose.yml, backend_app/

Restore Instructions:
1. Stop containers: nerdctl stop aura_shield_frontend aura_shield_backend
2. Remove containers: nerdctl rm aura_shield_frontend aura_shield_backend
3. Copy database: cp $BACKUP_NAME/aura_shield.db ./data/db/
4. Copy uploads: cp -r $BACKUP_NAME/uploads/* ./data/uploads/
5. Start containers: nerdctl compose up -d

EOF

# Comprimir backup (opcional)
echo "📦 Comprimiendo backup..."
cd "$BACKUP_DIR"
tar -czf "${BACKUP_NAME}.tar.gz" "$BACKUP_NAME"
if [ $? -eq 0 ]; then
    echo "✅ Backup comprimido exitosamente: ${BACKUP_NAME}.tar.gz"
    # Opcional: eliminar directorio sin comprimir
    # rm -rf "$BACKUP_NAME"
else
    echo "⚠️  Error al comprimir backup"
fi
cd ..

# Mostrar información del backup
echo ""
echo "🎉 Backup completado exitosamente!"
echo "📁 Ubicación: $BACKUP_DIR/${BACKUP_NAME}.tar.gz"
echo "📊 Tamaño del backup:"
ls -lh "$BACKUP_DIR/${BACKUP_NAME}.tar.gz" 2>/dev/null || ls -lh "$BACKUP_DIR/$BACKUP_NAME"

# Limpiar backups antiguos (mantener solo los últimos 5)
echo ""
echo "🧹 Limpiando backups antiguos..."
cd "$BACKUP_DIR"
ls -t aura_shield_backup_*.tar.gz 2>/dev/null | tail -n +6 | xargs -r rm
echo "✅ Limpieza completada (manteniendo los 5 backups más recientes)"

echo ""
echo "✨ Backup de Aura Shield completado exitosamente!"
echo "💡 Para restaurar: ./restore-database.sh ${BACKUP_NAME}.tar.gz"