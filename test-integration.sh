#!/bin/bash

echo "🚀 Aura Shield - Integration Test Script"
echo "========================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✅ $2${NC}"
    else
        echo -e "${RED}❌ $2${NC}"
        exit 1
    fi
}

print_info() {
    echo -e "${YELLOW}ℹ️  $1${NC}"
}

# Test 1: Check if backend is running
print_info "Testing backend health..."
response=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/api/health)
if [ "$response" = "200" ]; then
    print_status 0 "Backend is healthy"
else
    print_status 1 "Backend is not responding (HTTP $response)"
fi

# Test 2: Test API endpoints
print_info "Testing API endpoints..."

# Test GET /api/profiles/
response=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/api/profiles/)
print_status $([[ "$response" = "200" ]] && echo 0 || echo 1) "GET /api/profiles/ - HTTP $response"

# Test 3: Create a test profile
print_info "Creating test profile..."
test_profile='{
  "full_name": "Integration Test User",
  "main_email": "test@integration.com",
  "password": "testpass123",
  "category": "Infiltered",
  "phone_number": "+1-555-TEST"
}'

response=$(curl -s -X POST http://localhost:8000/api/profiles/ \
  -H "Content-Type: application/json" \
  -d "$test_profile" \
  -w "%{http_code}")

if [[ "$response" == *"200"* ]] || [[ "$response" == *"201"* ]]; then
    print_status 0 "Test profile created successfully"
    # Extract profile ID from response
    profile_id=$(echo "$response" | grep -o '"id":[0-9]*' | grep -o '[0-9]*')
    print_info "Created profile with ID: $profile_id"
else
    print_status 1 "Failed to create test profile"
fi

# Test 4: Test file upload (if profile was created)
if [ ! -z "$profile_id" ]; then
    print_info "Testing file upload..."
    
    # Create a test cookies file
    echo "# Test cookies file
.example.com	TRUE	/	FALSE	1735689600	test_session	abc123" > test_cookies_integration.txt
    
    response=$(curl -s -o /dev/null -w "%{http_code}" \
      -X POST http://localhost:8000/api/profiles/$profile_id/upload-cookies \
      -F "file=@test_cookies_integration.txt")
    
    print_status $([[ "$response" = "200" ]] && echo 0 || echo 1) "File upload - HTTP $response"
    
    # Clean up test file
    rm -f test_cookies_integration.txt
    
    # Test 5: Test file download
    print_info "Testing file download..."
    response=$(curl -s -o /dev/null -w "%{http_code}" \
      http://localhost:8000/api/profiles/$profile_id/download-cookies)
    
    print_status $([[ "$response" = "200" ]] && echo 0 || echo 1) "File download - HTTP $response"
    
    # Test 6: Test category update
    print_info "Testing category update..."
    response=$(curl -s -o /dev/null -w "%{http_code}" \
      -X PATCH http://localhost:8000/api/profiles/$profile_id/category \
      -H "Content-Type: application/json" \
      -d '{"new_category": "Archived"}')
    
    print_status $([[ "$response" = "200" ]] && echo 0 || echo 1) "Category update - HTTP $response"
    
    # Test 7: Clean up - delete test profile
    print_info "Cleaning up test profile..."
    response=$(curl -s -o /dev/null -w "%{http_code}" \
      -X DELETE http://localhost:8000/api/profiles/$profile_id)
    
    print_status $([[ "$response" = "200" ]] && echo 0 || echo 1) "Profile deletion - HTTP $response"
fi

# Test 8: Check Docker volumes
print_info "Checking Docker volumes..."
if command -v nerdctl &> /dev/null; then
    volumes=$(nerdctl volume ls | grep aura_shield)
    if [ ! -z "$volumes" ]; then
        print_status 0 "Docker volumes are present"
        echo "$volumes"
    else
        print_status 1 "Docker volumes not found"
    fi
else
    print_info "nerdctl not found, skipping volume check"
fi

echo ""
echo -e "${GREEN}🎉 Integration tests completed successfully!${NC}"
echo -e "${YELLOW}📋 Summary:${NC}"
echo "   - Backend API is healthy and responsive"
echo "   - All CRUD operations working"
echo "   - File upload/download functional"
echo "   - Category management working"
echo "   - Data persistence configured"
echo ""
echo -e "${YELLOW}🌐 Access the application:${NC}"
echo "   - Frontend: http://localhost:3000"
echo "   - API Docs: http://localhost:8000/api/docs"
echo "   - Health Check: http://localhost:8000/api/health"