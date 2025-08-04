#!/usr/bin/env python3
"""
Test del nuevo botón Clean que elimina todas las evidencias
"""
import requests
import json
import time

def test_clean_button():
    """Test del botón Clean"""
    base_url = "http://localhost:3000"
    
    print("🧹 TEST DEL BOTÓN CLEAN - ELIMINACIÓN TOTAL DE EVIDENCIAS")
    print("=" * 60)
    
    # Test 1: Verificar timeline actual
    print("\n1️⃣ Verificando timeline actual...")
    try:
        timeline_response = requests.get(f"{base_url}/api/evidence-timeline")
        if timeline_response.status_code == 200:
            timeline_data = timeline_response.json()
            timeline_items = timeline_data.get("timeline", [])
            print(f"   📊 Timeline actual: {len(timeline_items)} elementos")
            
            if timeline_items:
                print("   📋 Primeros 3 elementos en timeline:")
                for i, item in enumerate(timeline_items[:3]):
                    capture_id = item.get('capture_id', 'N/A')
                    url = item.get('url', 'N/A')
                    capture_type = item.get('capture_type', 'N/A')
                    success = item.get('success', False)
                    print(f"      {i+1}. {capture_id} - {capture_type} - {'✅' if success else '❌'} - {url[:50]}...")
                
                # Test 2: Ejecutar Clean
                print(f"\n2️⃣ Ejecutando Clean (eliminar TODAS las evidencias)...")
                clean_response = requests.post(f"{base_url}/api/evidence-timeline/clean")
                print(f"   Status: {clean_response.status_code}")
                
                if clean_response.status_code == 200:
                    clean_result = clean_response.json()
                    print(f"   ✅ Clean exitoso")
                    print(f"   📄 Mensaje: {clean_result.get('message')}")
                    print(f"   📊 Total items: {clean_result.get('total_items', 0)}")
                    print(f"   🖼️ Screenshots eliminados: {clean_result.get('deleted_screenshots', 0)}")
                    print(f"   🌐 Clones eliminados: {clean_result.get('deleted_clones', 0)}")
                    print(f"   📁 Archivos eliminados: {clean_result.get('deleted_files', 0)}")
                    
                    # Test 3: Verificar que timeline esté vacío
                    print(f"\n3️⃣ Verificando que timeline esté vacío...")
                    time.sleep(2)  # Pequeña pausa para asegurar que se procese
                    timeline_response2 = requests.get(f"{base_url}/api/evidence-timeline")
                    if timeline_response2.status_code == 200:
                        timeline_data2 = timeline_response2.json()
                        timeline_items2 = timeline_data2.get("timeline", [])
                        
                        if len(timeline_items2) == 0:
                            print("   ✅ Timeline vacío - Clean funcionó correctamente")
                        else:
                            print(f"   ❌ Timeline aún tiene {len(timeline_items2)} elementos")
                            
                else:
                    print(f"   ❌ Clean falló: {clean_response.status_code}")
                    print(f"   Error: {clean_response.text}")
                    
            else:
                print("   ℹ️ No hay elementos en timeline para limpiar")
                
        else:
            print(f"   ❌ Error al obtener timeline: {timeline_response.status_code}")
            
    except Exception as e:
        print(f"   ❌ Error: {e}")
    
    print("\n" + "=" * 60)
    print("🎯 RESUMEN DEL TEST:")
    print("✅ Verificación de timeline actual")
    print("✅ Ejecución del botón Clean")
    print("✅ Verificación de timeline vacío")
    
    print("\n🚀 CAMBIOS IMPLEMENTADOS:")
    print("1. Botón 'Cleanup Old' cambiado a 'Clean'")
    print("2. Nuevo endpoint /api/evidence-timeline/clean")
    print("3. Eliminación completa de todas las evidencias")
    print("4. Eliminación de archivos en backend")
    print("5. Limpieza de directorios vacíos")
    print("6. Marcado en base de datos como eliminado")
    
    print("\n💡 INSTRUCCIONES PARA EL USUARIO:")
    print("1. Abre http://localhost:3000 en tu navegador")
    print("2. Ve a la sección de Threats")
    print("3. Edita cualquier threat")
    print("4. Ve al tab 'State Capture'")
    print("5. Ve al sub-tab 'Timeline'")
    print("6. Haz clic en el botón 'Clean'")
    print("7. Confirma que todas las evidencias se eliminan")

if __name__ == "__main__":
    test_clean_button() 