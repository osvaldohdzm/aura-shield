#!/bin/bash
# Script para reiniciar los contenedores de Aura Shield
# Este script detiene, elimina y recrea los contenedores para asegurar una conexión correcta

echo -e "\e[36m🔄 Reiniciando contenedores de Aura Shield...\e[0m"

# Detener los contenedores
echo -e "\e[33m⏹️ Deteniendo contenedores...\e[0m"
nerdctl stop aura_shield_frontend aura_shield_backend

# Eliminar los contenedores
echo -e "\e[33m🗑️ Eliminando contenedores...\e[0m"
nerdctl rm aura_shield_frontend aura_shield_backend

# Eliminar la red (opcional, para asegurar que se recrea correctamente)
echo -e "\e[33m🌐 Eliminando red...\e[0m"
nerdctl network rm auraproject_aura_shield_network

# Recrear los contenedores
echo -e "\e[32m🚀 Recreando contenedores...\e[0m"
nerdctl compose -f ./docker-compose.yml up --build -d

# Esperar a que los contenedores estén listos
echo -e "\e[36m⏳ Esperando a que los contenedores estén listos...\e[0m"
sleep 5

# Verificar que los contenedores están funcionando
echo -e "\e[32m✅ Verificando estado de los contenedores...\e[0m"
nerdctl ps | grep "aura_shield"

echo -e "\e[32m🎉 Reinicio completado. Accede a la aplicación en http://localhost:3000\e[0m"