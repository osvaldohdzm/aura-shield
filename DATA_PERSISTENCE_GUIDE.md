# 💾 Guía de Persistencia de Datos - Aura Shield

## ✅ **CONFIRMACIÓN: TUS DATOS ESTÁN SEGUROS**

La configuración actual de Aura Shield **GARANTIZA** la persistencia completa de datos entre reinicios, interrupciones y recreación de contenedores.

---

## 📊 **Datos que se mantienen permanentemente:**

### 🗄️ **Base de Datos (SQLite)**
- **Ubicación**: `./data/db/aura_shield.db`
- **Contiene**: 
  - Todos los perfiles de usuarios
  - Credenciales asociadas
  - Metadatos de imágenes y documentos
  - Historial de cambios y timestamps

### 🖼️ **Imágenes de Perfil**
- **Ubicación**: `./data/uploads/images/`
- **Contiene**:
  - Fotos de perfil principales
  - Imágenes adicionales de la galería
  - Archivos con nombres únicos (UUID)

### 📄 **Documentos**
- **Ubicación**: `./data/uploads/documents/`
- **Contiene**:
  - PDFs, Word, Excel, PowerPoint
  - Documentos de texto y otros formatos
  - Archivos organizados por perfil

---

## 🔒 **Operaciones SEGURAS (no pierdes datos):**

✅ **Puedes hacer esto sin problemas:**
```powershell
# Detener contenedores
nerdctl stop aura_shield_frontend aura_shield_backend

# Eliminar contenedores
nerdctl rm aura_shield_frontend aura_shield_backend

# Reiniciar con el script
.\restart-containers.ps1

# Reconstruir imágenes
nerdctl compose up --build -d

# Reiniciar el servidor/computadora completa
```

✅ **Incluso si:**
- Se corta la luz
- Se reinicia Windows
- Se actualiza Docker
- Se cambia la configuración de contenedores
- Se mueve el proyecto a otra carpeta (llevando la carpeta `data/`)

---

## ⚠️ **Únicas formas de perder datos:**

❌ **Solo perderías datos si haces esto:**
```powershell
# PELIGRO: Eliminar la carpeta de datos
Remove-Item -Recurse -Force ./data/

# PELIGRO: Eliminar archivos específicos
Remove-Item ./data/db/aura_shield.db
Remove-Item -Recurse ./data/uploads/
```

---

## 🧪 **Prueba realizada y exitosa:**

**Fecha**: 24 de julio de 2025  
**Procedimiento**:
1. ✅ Verificamos datos existentes (perfil "Guillermina Rojas Godoy")
2. ✅ Ejecutamos reinicio completo con `restart-containers.ps1`
3. ✅ Eliminamos contenedores y red completamente
4. ✅ Recreamos todo desde cero
5. ✅ Verificamos que los datos siguen intactos

**Resultado**: ✅ **TODOS LOS DATOS SE MANTUVIERON**

---

## 📋 **Configuración técnica que garantiza la persistencia:**

```yaml
# En docker-compose.yml
services:
  backend:
    volumes:
      - ./data/uploads:/app/uploads  # Archivos en el host
      - ./data/db:/app/db           # Base de datos en el host
    environment:
      - DATABASE_URL=sqlite:///./db/aura_shield.db  # Apunta al volumen persistente
```

**Explicación**:
- Los datos se guardan en tu disco duro (host), NO dentro del contenedor
- Los contenedores solo "montan" estas carpetas como si fueran propias
- Al eliminar contenedores, las carpetas del host permanecen intactas

---

## 🔄 **Respaldo recomendado (opcional):**

Para mayor seguridad, puedes crear respaldos periódicos:

```powershell
# Crear respaldo completo
$fecha = Get-Date -Format "yyyyMMdd_HHmmss"
Compress-Archive -Path "./data" -DestinationPath "./backup_aura_shield_$fecha.zip"

# Restaurar respaldo (si fuera necesario)
Expand-Archive -Path "./backup_aura_shield_YYYYMMDD_HHMMSS.zip" -DestinationPath "./"
```

---

## 🎯 **Conclusión:**

**Tu configuración actual es PERFECTA para persistencia de datos.**

Puedes reiniciar, detener, eliminar contenedores y hasta reiniciar el servidor completo sin preocuparte. Todos tus perfiles, imágenes, documentos y configuraciones se mantendrán seguros en la carpeta `./data/`.

**¡Tus datos están completamente protegidos! 🛡️**