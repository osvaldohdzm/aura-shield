#!/usr/bin/env python3
"""
Debug script to understand the state capture result structure
"""
import requests
import json

def debug_state_capture():
    """Debug the state capture to understand the result structure"""
    base_url = "http://localhost:8000"  # Direct backend call
    
    print("🔍 Debugging State Capture Result Structure...")
    print("=" * 60)
    
    try:
        # Call the backend directly
        capture_data = {
            "url": "https://httpbin.org/html",
            "capture_type": "screenshot"
        }
        
        response = requests.post(f"{base_url}/api/state-capture/capture", json=capture_data)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            result = response.json()
            print("\n📊 Result Structure:")
            print(json.dumps(result, indent=2))
        else:
            print(f"\n❌ Error: {response.text}")
            
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    debug_state_capture()