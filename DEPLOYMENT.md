# Aura Shield - Deployment Guide

## Prerequisites

- **nerdctl** installed and configured
- **containerd** running
- **Node.js** 18+ (for frontend development)
- **Git** (for cloning the repository)

```bash
 nerdctl stop aura_shield_frontend aura_shield_backend; nerdctl rm aura_shield_frontend aura_shield_backend ; nerdctl compose -f .\docker-compose.yml up --build -d


 nerdctl logs aura_shield_backend
```

## Quick Deployment

### 1. Clone and Setup

```bash
git clone <repository-url>
cd aura-shield
```

### 2. Start Backend Services

```bash
# Build and start backend with nerdctl
nerdctl compose up --build -d

# Verify backend is running
curl http://localhost:8000/api/health
```

### 3. Setup and Start Frontend

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

### 4. Access the Application

- **Frontend**: http://localhost:3000
- **API Documentation**: http://localhost:8000/api/docs
- **API Health Check**: http://localhost:8000/api/health

## Production Deployment

### Backend Production Build

```bash
# Build optimized backend image
nerdctl compose -f docker-compose.prod.yml up --build -d
```

onwindows

nerdctl compose -f .\docker-compose.yml up --build -d


### Frontend Production Build

```bash
cd frontend

# Build for production
npm run build

# Serve with a static server (example with serve)
npm install -g serve
serve -s dist -l 3000
```

## Data Persistence

The application uses Docker volumes for data persistence:

- **`aura_shield_db`**: SQLite database storage
- **`aura_shield_data`**: Uploaded cookies.txt files

### Backup Data

```bash
# Backup database volume
nerdctl run --rm -v aura_shield_db:/data -v $(pwd):/backup alpine tar czf /backup/db-backup.tar.gz -C /data .

# Backup data volume
nerdctl run --rm -v aura_shield_data:/data -v $(pwd):/backup alpine tar czf /backup/data-backup.tar.gz -C /data .
```

### Restore Data

```bash
# Restore database volume
nerdctl run --rm -v aura_shield_db:/data -v $(pwd):/backup alpine tar xzf /backup/db-backup.tar.gz -C /data

# Restore data volume
nerdctl run --rm -v aura_shield_data:/data -v $(pwd):/backup alpine tar xzf /backup/data-backup.tar.gz -C /data
```

## Monitoring and Logs

### View Logs

```bash
# View backend logs
nerdctl compose logs -f backend

# View all logs
nerdctl compose logs -f
```

### Health Monitoring

```bash
# Check backend health
curl http://localhost:8000/api/health

# Check container status
nerdctl compose ps
```

## Troubleshooting

### Common Issues

1. **Backend not starting**
   ```bash
   # Check container logs
   nerdctl compose logs backend
   
   # Rebuild containers
   nerdctl compose down
   nerdctl compose up --build -d
   ```

2. **Frontend can't connect to backend**
   - Verify backend is running on port 8000
   - Check CORS configuration in backend
   - Ensure proxy configuration in vite.config.ts

3. **Data not persisting**
   ```bash
   # Check volumes exist
   nerdctl volume ls | grep aura_shield
   
   # Recreate volumes if needed
   nerdctl compose down -v
   nerdctl compose up --build -d
   ```

4. **File upload issues**
   - Check volume mounts in docker-compose.yml
   - Verify upload directory permissions
   - Check file size limits (max 10MB)

### Performance Optimization

1. **Backend**
   - Use production ASGI server (Gunicorn + Uvicorn)
   - Enable database connection pooling
   - Implement caching for frequent queries

2. **Frontend**
   - Build for production (`npm run build`)
   - Use CDN for static assets
   - Implement service worker for caching

## Security Considerations

### Development vs Production

**Development (Current MVP):**
- Passwords stored in plain text
- Basic CORS configuration
- SQLite database

**Production Recommendations:**
- Hash passwords with bcrypt/passlib
- Use PostgreSQL database
- Implement HTTPS/TLS
- Add authentication/authorization
- Use environment variables for secrets
- Implement rate limiting
- Add input sanitization

### Network Security

```bash
# Create custom network for containers
nerdctl network create aura-shield-network

# Update docker-compose.yml to use custom network
# This isolates containers from other applications
```

## Scaling

### Horizontal Scaling

1. **Database**: Migrate to PostgreSQL
2. **Backend**: Use multiple backend instances with load balancer
3. **Frontend**: Serve from CDN
4. **Files**: Use object storage (S3, MinIO)

### Vertical Scaling

```yaml
# In docker-compose.yml, add resource limits
services:
  backend:
    deploy:
      resources:
        limits:
          cpus: '2.0'
          memory: 1G
        reservations:
          cpus: '0.5'
          memory: 512M
```

## Integration Testing

Run the integration test script to verify deployment:

```bash
# On Linux/Mac
./test-integration.sh

# On Windows
bash test-integration.sh
```

## Support

For issues and questions:
1. Check logs first
2. Verify all prerequisites are installed
3. Ensure ports 3000 and 8000 are available
4. Check Docker/nerdctl configuration




## Detener

Como nerdctl compose down te está fallando, y los contenedores ya están corriendo (según nerdctl ps), puedes eliminarlos manualmente:

✅ Opción A: Eliminar contenedores manualmente
powershell
Copy
Edit


nerdctl stop aura_shield_frontend aura_shield_backend
nerdctl rm aura_shield_frontend aura_shield_backend



✅ Opción B: Limpiar todos los contenedores activos
powershell
Copy
Edit
nerdctl ps -aq | ForEach-Object { nerdctl stop $_; nerdctl rm $_ }
🧹 Limpiar también volúmenes (si lo deseas)
powershell
Copy
Edit
nerdctl volume ls -q | ForEach-Object { nerdctl volume rm $_ }
Solo haz esto si quieres eliminar todos los volúmenes, incluyendo base de datos y archivos subidos.





he user is reporting a 500 Internal Server Error when trying to access the profiles API endpoint. This suggests there might be an issue with the backend after our recent changes. I need to check the backend logs or examine the backend code to identify the cause of the error.

backend\app\main.py :( 1 - 100 )

I need to check the database model and schema to understand why we're getting a 500 error. Let's look at the database.py file to see how the database is configured and if there might be any migration issues.

backend\app\database.py :( 1 - 50 )

I need to check the logs of the running containers to see what's causing the 500 error. Let's run a command to view the logs of the backend container.

Aura Project Terminal

nerdctl logs aura_shield_backend

The logs show a SQL error, but they're truncated. Let's get more detailed logs to see the full error message.

Aura Project Terminal

nerdctl logs --tail 100 aura_shield_backend

The logs are still truncated. Let's try to get the full error message by using a different approach. I'll check if we can see the error in the container's stdout.

Aura Project Terminal

nerdctl exec aura_shield_backend cat /var/log/app.log

Let's try to see what's in the container's filesystem to locate any log files.

Aura Project Terminal

nerdctl exec aura_shield_backend ls -la /app

Let's check the database directory to see if there are any issues with the database file.