# 🔄 Guía de Reinicio de Contenedores

## 📋 Problema

Cuando se detienen y reinician los contenedores de Aura Shield usando comandos como `nerdctl stop` y `nerdctl start`, puede ocurrir un problema de conectividad entre el frontend y el backend. Esto se debe a que las direcciones IP internas de los contenedores cambian al reiniciarlos, pero la configuración de red no se actualiza correctamente.

El síntoma principal es que al acceder a la aplicación después de reiniciar los contenedores, aparece un error 502 Bad Gateway y no se pueden cargar los perfiles ni otros datos.

## 🛠️ Solución

Para solucionar este problema, hemos creado scripts que automatizan el proceso de reinicio de los contenedores de manera correcta. Estos scripts:

1. Detienen los contenedores
2. Eliminan los contenedores
3. Eliminan la red de Docker
4. Recrean los contenedores y la red desde cero

Este enfoque garantiza que la red se configure correctamente y que los contenedores puedan comunicarse entre sí.

## 📝 Instrucciones de Uso

### Para usuarios de Windows:

```powershell
# Ejecutar el script de reinicio
.\restart-containers.ps1
```

### Para usuarios de Linux:

```bash
# Dar permisos de ejecución al script (solo la primera vez)
chmod +x restart-containers.sh

# Ejecutar el script de reinicio
./restart-containers.sh
```

## 🔍 Verificación

Después de ejecutar el script, puedes verificar que todo funciona correctamente accediendo a:

- Interfaz web: http://localhost:3000
- API de salud: http://localhost:3000/api/health

Si todo está funcionando correctamente, deberías ver la interfaz de usuario y poder interactuar con los perfiles.

## 🧩 Detalles Técnicos

El problema ocurre porque el contenedor frontend utiliza el nombre del host `aura_shield_backend` para comunicarse con el backend. Cuando se reinician los contenedores, la resolución de nombres puede fallar temporalmente.

La solución implementada en los scripts:

1. Elimina completamente los contenedores en lugar de solo detenerlos
2. Elimina y recrea la red de Docker
3. Configura una subred fija para la red de Docker (172.28.0.0/16)
4. Espera a que los contenedores estén completamente iniciados antes de verificar su estado

Esta solución garantiza que la resolución de nombres funcione correctamente después del reinicio.

## 🚨 Solución de Problemas

Si después de ejecutar el script sigues teniendo problemas:

1. Verifica los logs de los contenedores:
   ```
   nerdctl logs aura_shield_frontend
   nerdctl logs aura_shield_backend
   ```

2. Asegúrate de que ambos contenedores estén en ejecución:
   ```
   nerdctl ps | grep aura_shield
   ```

3. Verifica la configuración de red:
   ```
   nerdctl network inspect auraproject_aura_shield_network
   ```

4. Si persisten los problemas, intenta reiniciar Docker completamente y volver a ejecutar el script.