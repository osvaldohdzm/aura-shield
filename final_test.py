#!/usr/bin/env python3
import requests
import json
import time

def final_test():
    """Test final de eliminación"""
    base_url = "http://localhost:3000"
    
    print("🎯 TEST FINAL - ELIMINACIÓN DE EVIDENCE")
    print("=" * 60)
    
    # Obtener timeline actual
    response = requests.get(f"{base_url}/api/evidence-timeline")
    if response.status_code == 200:
        data = response.json()
        timeline = data.get("timeline", [])
        
        if timeline:
            # Tomar el primer elemento
            target_item = timeline[0]
            target_id = target_item.get('capture_id')
            target_url = target_item.get('url', 'N/A')
            
            print(f"📊 Timeline actual: {len(timeline)} elementos")
            print(f"🎯 Eliminando: {target_id}")
            print(f"   URL: {target_url}")
            
            # Eliminar el elemento
            delete_response = requests.delete(f"{base_url}/api/evidence-timeline/{target_id}")
            
            if delete_response.status_code == 200:
                delete_result = delete_response.json()
                print(f"✅ Eliminación exitosa")
                print(f"   Mensaje: {delete_result.get('message')}")
                print(f"   DB encontrados: {delete_result.get('db_records_found')}")
                
                # Verificar que ya no aparece
                time.sleep(2)
                response2 = requests.get(f"{base_url}/api/evidence-timeline")
                if response2.status_code == 200:
                    data2 = response2.json()
                    timeline2 = data2.get("timeline", [])
                    
                    # Buscar el elemento eliminado
                    found = False
                    for item in timeline2:
                        if item.get('capture_id') == target_id:
                            found = True
                            break
                    
                    if not found:
                        print(f"✅ Elemento eliminado correctamente")
                        print(f"📊 Timeline actualizado: {len(timeline2)} elementos")
                        print("🎉 ¡PROBLEMA RESUELTO!")
                    else:
                        print("❌ Elemento aún aparece en timeline")
                else:
                    print(f"❌ Error al verificar timeline: {response2.status_code}")
            else:
                print(f"❌ Error en eliminación: {delete_response.status_code}")
        else:
            print("ℹ️ No hay elementos en timeline")
    else:
        print(f"❌ Error al obtener timeline: {response.status_code}")

if __name__ == "__main__":
    final_test() 