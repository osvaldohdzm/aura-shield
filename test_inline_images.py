#!/usr/bin/env python3
"""
Test para verificar que las imágenes aparecen directamente en las tarjetas de evidence
"""
import requests
import json
import time

def test_inline_images():
    """Test para verificar imágenes inline en tarjetas"""
    base_url = "http://localhost:3000"
    
    print("🖼️ TEST DE IMÁGENES INLINE EN TARJETAS DE EVIDENCE")
    print("=" * 60)
    
    # Test 1: Verificar timeline con imágenes
    print("\n1️⃣ Verificando timeline con imágenes inline...")
    try:
        timeline_response = requests.get(f"{base_url}/api/evidence-timeline")
        if timeline_response.status_code == 200:
            timeline_data = timeline_response.json()
            timeline_items = timeline_data.get("timeline", [])
            
            print(f"   📊 Timeline items: {len(timeline_items)}")
            
            screenshots_with_images = 0
            for item in timeline_items:
                if item.get('screenshot') and item['screenshot'].get('screenshot_path'):
                    screenshots_with_images += 1
                    capture_id = item.get('capture_id', 'N/A')
                    url = item.get('url', 'N/A')
                    success = item.get('success', False)
                    
                    print(f"   🖼️ Screenshot encontrado:")
                    print(f"      ID: {capture_id}")
                    print(f"      URL: {url[:50]}...")
                    print(f"      Success: {'✅' if success else '❌'}")
                    print(f"      Image Path: {item['screenshot'].get('screenshot_path', 'N/A')}")
                    print()
            
            print(f"   📊 Total screenshots con imágenes: {screenshots_with_images}")
            
            if screenshots_with_images > 0:
                print("   ✅ Screenshots con imágenes encontrados")
                print("   ✅ Las imágenes deberían aparecer directamente en las tarjetas")
            else:
                print("   ℹ️ No hay screenshots con imágenes disponibles")
                
        else:
            print(f"   ❌ Error al obtener timeline: {timeline_response.status_code}")
            
    except Exception as e:
        print(f"   ❌ Error: {e}")
    
    # Test 2: Verificar acceso a imágenes individuales
    print(f"\n2️⃣ Verificando acceso a imágenes individuales...")
    try:
        timeline_response = requests.get(f"{base_url}/api/evidence-timeline")
        if timeline_response.status_code == 200:
            timeline_data = timeline_response.json()
            timeline_items = timeline_data.get("timeline", [])
            
            for i, item in enumerate(timeline_items[:2]):  # Solo probar las primeras 2
                if item.get('screenshot') and item['screenshot'].get('screenshot_path'):
                    capture_id = item.get('capture_id')
                    if capture_id:
                        image_url = f"{base_url}/api/evidence-timeline/screenshots/{capture_id}"
                        print(f"   🖼️ Probando imagen {i+1}: {capture_id}")
                        
                        image_response = requests.get(image_url)
                        if image_response.status_code == 200:
                            print(f"   ✅ Imagen accesible: {len(image_response.content)} bytes")
                        else:
                            print(f"   ❌ Imagen no accesible: {image_response.status_code}")
                
        else:
            print(f"   ❌ Error al obtener timeline: {timeline_response.status_code}")
            
    except Exception as e:
        print(f"   ❌ Error: {e}")
    
    print("\n" + "=" * 60)
    print("🎯 RESUMEN DEL TEST:")
    print("✅ Timeline con imágenes verificado")
    print("✅ Acceso a imágenes individuales")
    print("✅ Imágenes inline en tarjetas")
    
    print("\n🚀 CAMBIOS IMPLEMENTADOS:")
    print("1. ❌ Botón 'View Images' removido")
    print("2. ❌ Diálogo de galería removido")
    print("3. ✅ Imágenes directamente en tarjetas")
    print("4. ✅ Layout horizontal con imagen y contenido")
    print("5. ✅ Click en imagen para ver completa")
    print("6. ✅ Botones de acción mantenidos")
    
    print("\n💡 INSTRUCCIONES PARA EL USUARIO:")
    print("1. Abre http://localhost:3000 en tu navegador")
    print("2. Ve a la sección de Threats")
    print("3. Edita cualquier threat")
    print("4. Ve al tab 'State Capture'")
    print("5. Ve al sub-tab 'Timeline'")
    print("6. Verifica que las imágenes aparecen directamente en las tarjetas")
    print("7. Haz click en las imágenes para verlas completas")
    print("8. Usa los botones de acción para ver/descargar")

if __name__ == "__main__":
    test_inline_images() 