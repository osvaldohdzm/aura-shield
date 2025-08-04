#!/usr/bin/env python3
import requests
import json

def check_timeline():
    """Verificar el estado actual del timeline"""
    base_url = "http://localhost:3000"
    
    try:
        response = requests.get(f"{base_url}/api/evidence-timeline")
        if response.status_code == 200:
            data = response.json()
            timeline = data.get("timeline", [])
            
            print(f"📊 Timeline actual: {len(timeline)} elementos")
            print("=" * 60)
            
            for i, item in enumerate(timeline[:10]):  # Mostrar solo los primeros 10
                capture_id = item.get('capture_id', 'N/A')
                url = item.get('url', 'N/A')
                capture_type = item.get('capture_type', 'N/A')
                success = item.get('success', False)
                timestamp = item.get('timestamp', 'N/A')
                
                print(f"{i+1:2d}. {capture_id}")
                print(f"     URL: {url}")
                print(f"     Type: {capture_type}")
                print(f"     Success: {'✅' if success else '❌'}")
                print(f"     Time: {timestamp}")
                print()
                
        else:
            print(f"❌ Error: {response.status_code}")
            
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    check_timeline() 