#!/usr/bin/env python3
"""
Test script to verify WebClone delete functionality
"""
import requests
import json

def test_delete_webclone():
    """Test deleting a web clone"""
    base_url = "http://localhost:3000"
    
    # First, list existing clones
    try:
        response = requests.get(f"{base_url}/api/web-clones")
        if response.status_code == 200:
            clones = response.json().get("clones", [])
            print(f"Found {len(clones)} web clones")
            
            if clones:
                # Try to delete the first clone
                clone_name = clones[0]["clone_name"]
                print(f"Attempting to delete clone: {clone_name}")
                
                delete_response = requests.delete(f"{base_url}/api/web-clones/{clone_name}")
                print(f"Delete response status: {delete_response.status_code}")
                print(f"Delete response: {delete_response.text}")
                
                if delete_response.status_code == 200:
                    print("✅ Delete successful!")
                else:
                    print("❌ Delete failed!")
                    print(f"Error: {delete_response.text}")
            else:
                print("No clones found to delete")
        else:
            print(f"Failed to list clones: {response.status_code}")
            print(response.text)
            
    except requests.exceptions.ConnectionError:
        print("❌ Cannot connect to backend. Make sure the server is running on localhost:3000")
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    test_delete_webclone()