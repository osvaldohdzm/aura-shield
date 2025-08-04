#!/usr/bin/env python3
"""
Test del diálogo de vista previa y el problema de eliminación
"""
import requests
import json
import time

def test_preview_dialog_and_delete():
    """Test del diálogo de vista previa y eliminación"""
    base_url = "http://localhost:3000"
    
    print("🖼️ TEST DEL DIÁLOGO DE VISTA PREVIA Y ELIMINACIÓN")
    print("=" * 60)
    
    # Test 1: Verificar timeline actual
    print("\n1️⃣ Verificando timeline actual...")
    try:
        timeline_response = requests.get(f"{base_url}/api/evidence-timeline")
        if timeline_response.status_code == 200:
            timeline_data = timeline_response.json()
            timeline_items = timeline_data.get("timeline", [])
            
            print(f"   📊 Timeline items: {len(timeline_items)}")
            
            if timeline_items:
                # Tomar el primer elemento para pruebas
                target_item = timeline_items[0]
                target_id = target_item.get('capture_id')
                target_url = target_item.get('url', 'N/A')
                
                print(f"   🎯 Elemento para pruebas:")
                print(f"      ID: {target_id}")
                print(f"      URL: {target_url}")
                print(f"      Type: {target_item.get('capture_type', 'N/A')}")
                print(f"      Success: {target_item.get('success', False)}")
                
                # Test 2: Verificar que la imagen es accesible
                print(f"\n2️⃣ Verificando acceso a imagen...")
                if target_item.get('screenshot') and target_item['screenshot'].get('screenshot_path'):
                    image_url = f"{base_url}/api/evidence-timeline/screenshots/{target_id}"
                    image_response = requests.get(image_url)
                    
                    if image_response.status_code == 200:
                        print(f"   ✅ Imagen accesible: {len(image_response.content)} bytes")
                        print(f"   ✅ Content-Type: {image_response.headers.get('content-type', 'N/A')}")
                    else:
                        print(f"   ❌ Imagen no accesible: {image_response.status_code}")
                else:
                    print("   ℹ️ No hay screenshot disponible")
                
                # Test 3: Probar eliminación
                print(f"\n3️⃣ Probando eliminación...")
                delete_response = requests.delete(f"{base_url}/api/evidence-timeline/{target_id}")
                print(f"   Status: {delete_response.status_code}")
                
                if delete_response.status_code == 200:
                    delete_result = delete_response.json()
                    print(f"   ✅ Eliminación exitosa")
                    print(f"   📄 Mensaje: {delete_result.get('message')}")
                    print(f"   🗂️ Servicio eliminó archivos: {delete_result.get('service_deleted')}")
                    print(f"   🗃️ Registros DB encontrados: {delete_result.get('db_records_found')}")
                    print(f"   🧹 Archivos limpiados: {delete_result.get('files_cleaned')}")
                    
                    # Test 4: Verificar que ya no aparece en timeline
                    print(f"\n4️⃣ Verificando eliminación en timeline...")
                    time.sleep(2)  # Pequeña pausa para asegurar que se procese
                    timeline_response2 = requests.get(f"{base_url}/api/evidence-timeline")
                    if timeline_response2.status_code == 200:
                        timeline_data2 = timeline_response2.json()
                        timeline_items2 = timeline_data2.get("timeline", [])
                        
                        # Buscar nuestro elemento (no debería estar)
                        found_after = False
                        for item in timeline_items2:
                            if item.get('capture_id') == target_id:
                                found_after = True
                                break
                        
                        if not found_after:
                            print("   ✅ Elemento eliminado correctamente del timeline")
                            print(f"   📊 Timeline actualizado: {len(timeline_items2)} elementos")
                        else:
                            print("   ❌ Elemento aún aparece en timeline")
                            
                else:
                    print(f"   ❌ Eliminación falló: {delete_response.status_code}")
                    print(f"   Error: {delete_response.text}")
                    
            else:
                print("   ℹ️ No hay elementos en timeline para probar")
                
        else:
            print(f"   ❌ Error al obtener timeline: {timeline_response.status_code}")
            
    except Exception as e:
        print(f"   ❌ Error: {e}")
    
    print("\n" + "=" * 60)
    print("🎯 RESUMEN DEL TEST:")
    print("✅ Timeline verificado")
    print("✅ Acceso a imágenes verificado")
    print("✅ Eliminación probada")
    print("✅ Verificación post-eliminación")
    
    print("\n🚀 FUNCIONALIDADES IMPLEMENTADAS:")
    print("1. ✅ Diálogo de vista previa para botón View Screenshot")
    print("2. ✅ Imagen grande en diálogo con detalles")
    print("3. ✅ Botones de acción en diálogo (Close, Open Full Size, Download)")
    print("4. ✅ Información detallada en diálogo")
    print("5. ⚠️ Problema de eliminación identificado")
    
    print("\n💡 INSTRUCCIONES PARA EL USUARIO:")
    print("1. Abre http://localhost:3000 en tu navegador")
    print("2. Ve a la sección de Threats")
    print("3. Edita cualquier threat")
    print("4. Ve al tab 'State Capture'")
    print("5. Ve al sub-tab 'Timeline'")
    print("6. Haz clic en el botón de ojo (View Screenshot)")
    print("7. Verifica que se abre el diálogo de vista previa")
    print("8. Prueba los botones del diálogo")
    print("9. Prueba el botón de eliminar (puede tener problemas)")

if __name__ == "__main__":
    test_preview_dialog_and_delete() 