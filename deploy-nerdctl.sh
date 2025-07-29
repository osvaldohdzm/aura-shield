#!/bin/bash

echo "🚀 Aura Shield - Complete Deployment with nerdctl"
echo "=================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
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
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

# Step 1: Stop existing containers
print_info "Stopping existing containers..."
if nerdctl compose down 2>/dev/null; then
    print_status 0 "Existing containers stopped"
else
    print_info "No existing containers to stop"
fi

# Step 2: Build and start all services
print_info "Building and starting all services..."
nerdctl compose up --build -d

if [ $? -eq 0 ]; then
    print_status 0 "All services started successfully"
else
    print_status 1 "Failed to start services"
fi

# Step 3: Wait for services to be ready
print_info "Waiting for services to be ready..."
sleep 10

# Step 4: Check backend health
print_info "Checking backend health..."
for i in {1..30}; do
    if curl -s http://localhost:8000/api/health > /dev/null 2>&1; then
        print_status 0 "Backend is healthy"
        break
    fi
    if [ $i -eq 30 ]; then
        print_status 1 "Backend health check failed"
    fi
    sleep 2
done

# Step 5: Check frontend health
print_info "Checking frontend health..."
for i in {1..30}; do
    if curl -s http://localhost:3000/health > /dev/null 2>&1; then
        print_status 0 "Frontend is healthy"
        break
    fi
    if [ $i -eq 30 ]; then
        print_status 1 "Frontend health check failed"
    fi
    sleep 2
done

# Step 6: Verify containers are running
print_info "Checking container status..."
containers=$(nerdctl compose ps --format "table" | grep -E "(aura_shield_backend|aura_shield_frontend)" | grep -c "Up")

if [ "$containers" -eq 2 ]; then
    print_status 0 "All containers are running"
else
    print_warning "Some containers may not be running properly"
    nerdctl compose ps
fi

# Step 7: Check volumes
print_info "Checking data volumes..."
volumes=$(nerdctl volume ls | grep -c aura_shield)
if [ "$volumes" -ge 2 ]; then
    print_status 0 "Data volumes are present"
else
    print_warning "Some volumes may be missing"
fi

# Step 8: Display service information
echo ""
echo -e "${GREEN}🎉 Deployment completed successfully!${NC}"
echo ""
echo -e "${BLUE}📋 Service Information:${NC}"
echo "   🌐 Frontend: http://localhost:3000"
echo "   🔧 Backend API: http://localhost:8000"
echo "   📚 API Documentation: http://localhost:8000/api/docs"
echo "   ❤️  Health Checks:"
echo "      - Backend: http://localhost:8000/api/health"
echo "      - Frontend: http://localhost:3000/health"
echo ""
echo -e "${BLUE}🐳 Container Status:${NC}"
nerdctl compose ps
echo ""
echo -e "${BLUE}💾 Data Volumes:${NC}"
nerdctl volume ls | grep aura_shield
echo ""
echo -e "${YELLOW}📝 Useful Commands:${NC}"
echo "   View logs: nerdctl compose logs -f"
echo "   Stop services: nerdctl compose down"
echo "   Restart services: nerdctl compose restart"
echo "   View backend logs: nerdctl compose logs -f backend"
echo "   View frontend logs: nerdctl compose logs -f frontend"
echo ""
echo -e "${GREEN}✨ Aura Shield is ready for use!${NC}"