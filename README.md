# Aura Shield

A web application for managing "sock puppet" profiles used in penetration testing (pentesting) and OSINT operations.

## Features

- ✅ Create and manage detailed sock puppet profiles
- ✅ Categorize profiles (Infiltered, Impostor, Archived)
- ✅ Store comprehensive identity data in structured formats
- ✅ Upload and download cookies.txt files for session management
- ✅ RESTful API with automatic documentation
- ✅ Containerized deployment with nerdctl/Docker

## Quick Start

### Prerequisites

- [nerdctl](https://github.com/containerd/nerdctl) installed
- [containerd](https://containerd.io/) running
- [Node.js](https://nodejs.org/) 18+ (for frontend development)

### Running the Full Application (Containerized)

1. Clone the repository and navigate to the project directory:
```bash
cd aura-shield
```

2. Deploy both frontend and backend with nerdctl (recommended):
```bash
# Option 1: Use the deployment script
./deploy-nerdctl.sh

# Option 2: Manual deployment
nerdctl compose up --build -d
```

3. The application will be available at:
- **Frontend**: http://localhost:3000 (Nginx + React)
- **API Backend**: http://localhost:8000 (FastAPI)
- **API Documentation**: http://localhost:8000/api/docs
- **Health Check**: http://localhost:8000/api/health

### Development Mode (Optional)

If you prefer to run the frontend in development mode:

```bash
# Start only backend in container
nerdctl compose up backend -d

# Run frontend in development mode
cd frontend
npm install
npm run dev
```

### Stopping the Application

```bash
nerdctl compose down
```

### Viewing Logs

```bash
nerdctl compose logs -f backend
```

## API Endpoints

### Profile Management
- `GET /api/profiles/` - List all profiles (with optional category filtering)
- `POST /api/profiles/` - Create a new profile
- `GET /api/profiles/{id}` - Get specific profile
- `PUT /api/profiles/{id}` - Update profile
- `DELETE /api/profiles/{id}` - Delete profile
- `PATCH /api/profiles/{id}/category` - Change profile category

### File Management
- `POST /api/profiles/{id}/upload-cookies` - Upload cookies.txt file
- `GET /api/profiles/{id}/download-cookies` - Download cookies.txt file

### System
- `GET /` - API status
- `GET /api/health` - Health check

## Data Persistence

The application uses Docker volumes for data persistence:

- **`aura_shield_db`**: SQLite database storage
- **`aura_shield_data`**: Uploaded cookies.txt files

Data persists between container restarts and rebuilds.

## Profile Categories

- **Infiltered**: Active profiles - Type A
- **Impostor**: Active profiles - Type B  
- **Archived**: Archived/inactive profiles

## Example Usage

### Create a Profile
```bash
curl -X POST http://localhost:8000/api/profiles/ \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "John Doe",
    "main_email": "john.doe@example.com",
    "password": "securepass123",
    "category": "Infiltered",
    "phone_number": "+1-555-0123"
  }'
```

### Upload Cookies File
```bash
curl -X POST http://localhost:8000/api/profiles/1/upload-cookies \
  -F "file=@cookies.txt"
```

### Filter by Category
```bash
curl "http://localhost:8000/api/profiles/?category=Infiltered"
```

## Development

### Project Structure
```
aura-shield/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI application
│   │   ├── models.py        # SQLAlchemy models
│   │   ├── schemas.py       # Pydantic schemas
│   │   └── database.py      # Database configuration
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/          # Page components
│   │   ├── api/            # API service layer
│   │   ├── hooks/          # Custom React hooks
│   │   └── types/          # TypeScript definitions
│   ├── package.json
│   └── vite.config.ts
├── docker-compose.yml
└── README.md
```

### Technology Stack
- **Backend**: FastAPI + SQLAlchemy + SQLite
- **Frontend**: React 18 + TypeScript + Material-UI + Vite
- **API Communication**: Axios with custom hooks
- **Containerization**: nerdctl/Docker
- **API Documentation**: Automatic with FastAPI

## Security Notes

⚠️ **This is an MVP version with the following security considerations:**

- Passwords are stored in plain text (marked for future hashing with passlib)
- Financial data is stored as text (marked as high risk)
- Designed for development/testing environments

## License

This project is for educational and testing purposes only.