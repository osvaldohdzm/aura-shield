#!/bin/bash

# Entrypoint script for Aura Shield Backend
# Ensures proper permissions for database and uploads directories

echo "🚀 Starting Aura Shield Backend..."

# Ensure directories exist with proper permissions
mkdir -p /app/db /app/uploads

# Fix permissions for bind-mounted directories
# This is important when using bind mounts from Windows/host systems
if [ -d "/app/db" ]; then
    echo "📁 Setting permissions for database directory..."
    chmod 755 /app/db
    if [ -f "/app/db/aura_shield.db" ]; then
        chmod 664 /app/db/aura_shield.db
    fi
fi

if [ -d "/app/uploads" ]; then
    echo "📁 Setting permissions for uploads directory..."
    chmod 755 /app/uploads
    
    # Ensure subdirectories exist with proper permissions
    mkdir -p /app/uploads/images /app/uploads/documents
    chmod -R 755 /app/uploads/images /app/uploads/documents
    
    # Set permissions for existing files
    find /app/uploads -type f -exec chmod 644 {} \; 2>/dev/null || true
fi

# Change ownership to app user if running as root
if [ "$(id -u)" = "0" ]; then
    echo "👤 Changing ownership to app user..."
    chown -R app:app /app/db /app/uploads 2>/dev/null || true
    echo "🔄 Switching to app user..."
    exec gosu app "$@"
fi

echo "✅ Permissions configured successfully"
echo "🌐 Starting FastAPI application..."

# Execute the main command
exec "$@"