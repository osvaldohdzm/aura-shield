#!/usr/bin/env python3
"""
Complete integration test for web clone deletion and screenshot integration
"""
import requests
import json
import time

def test_complete_integration():
    """Test both web clone deletion and screenshot integration"""
    base_url = "http://localhost:3000"
    
    print("🧪 Testing Complete Integration...")
    print("=" * 50)
    
    # Test 1: Web Clone Deletion
    print("\n1️⃣ Testing Web Clone Deletion...")
    try:
        response = requests.get(f"{base_url}/api/web-clones")
        if response.status_code == 200:
            clones = response.json().get("clones", [])
            print(f"   Found {len(clones)} web clones")
            
            if clones:
                clone_name = clones[0]["clone_name"]
                print(f"   Attempting to delete: {clone_name}")
                
                delete_response = requests.delete(f"{base_url}/api/web-clones/{clone_name}")
                if delete_response.status_code == 200:
                    print("   ✅ Web clone deletion: SUCCESS")
                else:
                    print(f"   ❌ Web clone deletion: FAILED ({delete_response.status_code})")
                    print(f"   Error: {delete_response.text}")
            else:
                print("   ℹ️ No web clones found to test deletion")
        else:
            print(f"   ❌ Failed to list web clones: {response.status_code}")
    except Exception as e:
        print(f"   ❌ Web clone test error: {e}")
    
    # Test 2: State Capture with Screenshot
    print("\n2️⃣ Testing State Capture with Screenshot...")
    try:
        capture_data = {
            "url": "https://httpbin.org/html",
            "capture_type": "screenshot"
        }
        
        response = requests.post(f"{base_url}/api/state-capture/capture", json=capture_data)
        if response.status_code == 200:
            result = response.json()
            print("   ✅ State capture: SUCCESS")
            
            # Check if screenshot has ID
            if result.get("screenshot", {}).get("id"):
                screenshot_id = result["screenshot"]["id"]
                print(f"   ✅ Screenshot ID found: {screenshot_id}")
                
                # Test screenshot endpoint
                screenshot_response = requests.get(f"{base_url}/api/screenshots/{screenshot_id}")
                if screenshot_response.status_code == 200:
                    print("   ✅ Screenshot endpoint: SUCCESS")
                else:
                    print(f"   ❌ Screenshot endpoint: FAILED ({screenshot_response.status_code})")
            else:
                print("   ❌ Screenshot ID not found in result")
        else:
            print(f"   ❌ State capture: FAILED ({response.status_code})")
            print(f"   Error: {response.text}")
    except Exception as e:
        print(f"   ❌ State capture test error: {e}")
    
    # Test 3: Evidence Timeline
    print("\n3️⃣ Testing Evidence Timeline...")
    try:
        response = requests.get(f"{base_url}/api/evidence-timeline")
        if response.status_code == 200:
            timeline = response.json().get("timeline", [])
            print(f"   Found {len(timeline)} timeline items")
            
            # Check if any timeline items have screenshot IDs
            screenshot_items = [item for item in timeline if item.get("screenshot", {}).get("id")]
            print(f"   Timeline items with screenshot IDs: {len(screenshot_items)}")
            
            if screenshot_items:
                print("   ✅ Evidence timeline integration: SUCCESS")
            else:
                print("   ⚠️ No timeline items with screenshot IDs found")
        else:
            print(f"   ❌ Evidence timeline: FAILED ({response.status_code})")
    except Exception as e:
        print(f"   ❌ Evidence timeline test error: {e}")
    
    print("\n" + "=" * 50)
    print("🎯 Integration test completed!")
    print("\nNext steps:")
    print("1. Open http://localhost:3000 in your browser")
    print("2. Navigate to a threat and go to the 'STATE CAPTURE' tab")
    print("3. Try the 'CAPTURE' functionality")
    print("4. Check that screenshots are viewable in the timeline")
    print("5. Test web clone deletion from the 'WEB CLONES' tab")

if __name__ == "__main__":
    test_complete_integration()