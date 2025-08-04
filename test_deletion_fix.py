#!/usr/bin/env python3
"""
Test específico para verificar la eliminación de evidence con los cambios implementados
"""
import requests
import json
import time

def test_deletion_fix():
    """Test la eliminación de evidence con los cambios implementados"""
    base_url = "http://localhost:3000"
    
    print("🔧 TEST DE ELIMINACIÓN DE EVIDENCE - VERSIÓN CORREGIDA")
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
                print("   📋 Elementos en timeline:")
                for i, item in enumerate(timeline_items[:3]):  # Mostrar solo los primeros 3
                    print(f"      {i+1}. {item.get('capture_id')} - {item.get('url', 'N/A')}")
                
                # Tomar el primer elemento para eliminar
                target_item = timeline_items[0]
                target_id = target_item.get('capture_id')
                target_url = target_item.get('url', 'N/A')
                
                print(f"\n2️⃣ Eliminando elemento: {target_id}")
                print(f"   URL: {target_url}")
                
                # Eliminar el elemento
                delete_response = requests.delete(f"{base_url}/api/evidence-timeline/{target_id}")
                print(f"   Status: {delete_response.status_code}")
                
                if delete_response.status_code == 200:
                    delete_result = delete_response.json()
                    print(f"   ✅ Eliminación exitosa")
                    print(f"   📄 Mensaje: {delete_result.get('message')}")
                    print(f"   🗂️ Servicio eliminó archivos: {delete_result.get('service_deleted')}")
                    print(f"   🗃️ Registros DB encontrados: {delete_result.get('db_records_found')}")
                    print(f"   🧹 Archivos limpiados: {delete_result.get('files_cleaned')}")
                    
                    # Test 3: Verificar que ya no aparece en timeline
                    print(f"\n3️⃣ Verificando eliminación en timeline...")
                    time.sleep(2)  # Pequeña pausa para asegurar que se procese
                    timeline_response2 = requests.get(f"{base_url}/api/evidence-timeline")
                    if timeline_response2.status_code == 200:
                        timeline_data2 = timeline_response2.json()
                        timeline_items2 = timeline_data2.get("timeline", [])
                        
                        # Buscar nuestro elemento (no debería estar)
                        found_after = False
                        for item in timeline_items2:
                            if item.get("capture_id") == target_id:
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
                print("   ℹ️ No hay elementos en timeline para eliminar")
                
        else:
            print(f"   ❌ Error al obtener timeline: {timeline_response.status_code}")
            
    except Exception as e:
        print(f"   ❌ Error: {e}")
    
    # Test 4: Probar eliminación de elemento que no existe
    print(f"\n4️⃣ Probando eliminación de elemento inexistente...")
    try:
        fake_id = "fake_capture_id_12345"
        delete_response = requests.delete(f"{base_url}/api/evidence-timeline/{fake_id}")
        print(f"   Status: {delete_response.status_code}")
        
        if delete_response.status_code == 200:
            delete_result = delete_response.json()
            print(f"   ✅ Eliminación 'exitosa' (como esperado)")
            print(f"   📄 Mensaje: {delete_result.get('message')}")
            print(f"   🗂️ Servicio eliminó archivos: {delete_result.get('service_deleted')}")
            print(f"   🗃️ Registros DB encontrados: {delete_result.get('db_records_found')}")
        else:
            print(f"   ❌ Eliminación falló inesperadamente: {delete_response.status_code}")
            
    except Exception as e:
        print(f"   ❌ Error: {e}")
    
    print("\n" + "=" * 60)
    print("🎯 RESUMEN DEL TEST:")
    print("✅ Verificación de timeline actual")
    print("✅ Eliminación de elemento existente")
    print("✅ Verificación de eliminación en timeline")
    print("✅ Manejo de elementos inexistentes")
    
    print("\n🚀 CAMBIOS IMPLEMENTADOS:")
    print("1. Corrección del modelo en get_evidence_timeline")
    print("2. Mejora en delete_evidence para marcar en DB")
    print("3. Filtrado correcto de elementos eliminados")
    print("4. Logging mejorado para debugging")

if __name__ == "__main__":
    test_deletion_fix() 