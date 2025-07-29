# Design Document

## Overview

Aura Shield is designed as a modern web application using a decoupled architecture with FastAPI backend and React frontend. The system follows RESTful API principles and uses containerization for deployment flexibility. The design prioritizes security, usability, and maintainability while keeping the MVP scope focused on core functionality.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        A[React App<br/>Material-UI]
        B[Axios HTTP Client]
    end
    
    subgraph "Backend Layer"
        C[FastAPI Application]
        D[Pydantic Validation]
        E[SQLAlchemy ORM]
    end
    
    subgraph "Data Layer"
        F[SQLite Database]
        G[File Storage<br/>cookies.txt files]
    end
    
    subgraph "Infrastructure"
        H[Docker Containers]
        I[Docker Volumes]
    end
    
    A --> B
    B --> C
    C --> D
    C --> E
    E --> F
    C --> G
    H --> A
    H --> C
    I --> F
    I --> G
```

### Technology Stack

**Backend:**
- **FastAPI**: Modern, fast web framework with automatic API documentation
- **SQLAlchemy**: ORM for database operations with migration support
- **Pydantic**: Data validation and serialization
- **Uvicorn**: ASGI server for high performance
- **SQLite**: Lightweight database for MVP (easily migrable to PostgreSQL)

**Frontend:**
- **React 18+**: Modern UI library with hooks and functional components
- **Vite**: Fast build tool and development server
- **Material-UI (MUI)**: Professional UI component library
- **Axios**: HTTP client for API communication
- **React Context/Zustand**: State management for profile data

**Infrastructure:**
- **nerdctl**: Command line interface for containerd, used for building and running containers
- **Docker Compose**: Multi-container orchestration format. The `docker-compose.yml` file is fully compatible with `nerdctl compose`
- **Docker Volumes**: Data persistence for database and files, managed via nerdctl/Docker

## Components and Interfaces

### Backend Components

#### 1. API Layer (`main.py`)
- **Purpose**: HTTP request handling and routing
- **Responsibilities**:
  - Route definition and request validation
  - CORS configuration for frontend communication
  - Error handling and response formatting
  - File upload/download management

#### 2. Data Models (`models.py`)
- **Purpose**: Database schema definition
- **Responsibilities**:
  - SQLAlchemy model definitions
  - Database relationships and constraints
  - Automatic timestamp management

#### 3. Data Schemas (`schemas.py`)
- **Purpose**: Request/response validation
- **Responsibilities**:
  - Pydantic model definitions for API contracts
  - Input validation and serialization
  - Type safety and documentation

#### 4. Database Layer (`database.py`)
- **Purpose**: Database connection and session management
- **Responsibilities**:
  - SQLAlchemy engine configuration
  - Session lifecycle management
  - Database initialization

### Frontend Components

#### 1. Layout Components
- **Layout.jsx**: Main application shell with AppBar and Drawer
- **Navigation**: Sidebar with category filtering
- **AppBar**: Top navigation with application title

#### 2. Profile Components
- **ProfileCard.jsx**: Individual profile display card
- **ProfileForm.jsx**: Modal form for create/edit operations
- **ProfileDetails.jsx**: Detailed view modal for profile information

#### 3. Page Components
- **Dashboard.jsx**: Main page with profile grid and filtering
- **App.jsx**: Root component with routing and global state

#### 4. Service Layer
- **profileService.js**: API communication functions
- **fileService.js**: File upload/download utilities

### API Endpoints

| Method | Endpoint | Purpose | Request Body | Response |
|--------|----------|---------|--------------|----------|
| GET | `/api/profiles/` | List all profiles | Query params: category | Array of profiles |
| POST | `/api/profiles/` | Create new profile | ProfileCreate schema | Created profile |
| GET | `/api/profiles/{id}` | Get specific profile | None | Profile details |
| PUT | `/api/profiles/{id}` | Update profile | ProfileUpdate schema | Updated profile |
| DELETE | `/api/profiles/{id}` | Delete profile | None | Success message |
| PATCH | `/api/profiles/{id}/category` | Change category | `{"new_category": "string"}` | Updated profile |
| POST | `/api/profiles/{id}/upload-cookies` | Upload cookies file | Multipart file | File info |
| GET | `/api/profiles/{id}/download-cookies` | Download cookies file | None | File download |

## Data Models

### Profile Model

```python
class Profile(Base):
    __tablename__ = "profiles"
    
    # Primary identification
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String, nullable=False)
    main_email = Column(String, unique=True, index=True, nullable=False)
    
    # Authentication
    password = Column(String, nullable=False)  # WARNING: Plain text for MVP. Post-MVP: Hash using passlib
    
    # Categorization
    category = Column(String, index=True, default="Infiltered")
    
    # Contact information
    phone_number = Column(String)
    address = Column(Text)
    geo_coordinates = Column(String)
    
    # Personal data
    date_of_birth = Column(String)
    username = Column(String)
    user_agent = Column(Text)
    
    # Structured data (JSON fields)
    financial_data = Column(Text)  # JSON string. Post-MVP: Migrate to native JSON type for querying
    employment_data = Column(Text)  # JSON string. Post-MVP: Migrate to native JSON type for querying
    physical_data = Column(Text)  # JSON string. Post-MVP: Migrate to native JSON type for querying
    misc_data = Column(Text)  # JSON string. Post-MVP: Migrate to native JSON type for querying
    associated_services = Column(Text)  # JSON string. Post-MVP: Migrate to native JSON type for querying
    
    # File management
    cookies_path = Column(String)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
```

### Pydantic Schemas

```python
class ProfileBase(BaseModel):
    full_name: str
    main_email: EmailStr
    password: str
    category: str = "Infiltered"
    phone_number: Optional[str] = None
    # ... other fields

class ProfileCreate(ProfileBase):
    pass

class ProfileUpdate(BaseModel):
    # All fields optional for partial updates
    full_name: Optional[str] = None
    # ... other fields

class Profile(ProfileBase):
    id: int
    cookies_path: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True
```

## Error Handling

### Backend Error Handling
- **Validation Errors**: Pydantic automatically handles request validation
- **Database Errors**: SQLAlchemy exceptions caught and converted to HTTP errors
- **File Errors**: File operation errors handled with appropriate HTTP status codes
- **Custom Exceptions**: Application-specific errors with meaningful messages

### Frontend Error Handling
- **API Errors**: Axios interceptors for global error handling
- **Form Validation**: Real-time validation with MUI form components
- **User Feedback**: Toast notifications and error dialogs
- **Loading States**: Proper loading indicators during async operations

### HTTP Status Codes
- `200`: Successful operations
- `201`: Resource created
- `400`: Bad request/validation errors
- `404`: Resource not found
- `409`: Conflict (duplicate email)
- `422`: Unprocessable entity (validation errors)
- `500`: Internal server error

## Testing Strategy

### Backend Testing
- **Unit Tests**: Test individual functions and methods
- **Integration Tests**: Test API endpoints with test database
- **Schema Validation Tests**: Verify Pydantic model validation
- **File Operation Tests**: Test upload/download functionality

### Frontend Testing
- **Component Tests**: Test individual React components
- **Integration Tests**: Test component interactions
- **API Integration Tests**: Test frontend-backend communication
- **User Flow Tests**: Test complete user workflows

### Test Data Management
- **Test Database**: Separate SQLite database for testing
- **Mock Data**: Predefined test profiles and scenarios
- **File Mocking**: Mock file operations for testing

## Security Considerations

### Data Security
- **Password Storage**: Plain text for MVP (marked for future hashing)
- **Financial Data**: Stored as text (marked as high risk)
- **Input Validation**: Comprehensive validation on all inputs
- **SQL Injection**: Protected by SQLAlchemy ORM

### API Security
- **CORS Configuration**: Restricted to frontend domain
- **Input Sanitization**: Pydantic validation prevents malicious input
- **File Upload Security**: File type and size restrictions
- **Error Messages**: No sensitive information in error responses

### Infrastructure Security
- **Container Isolation**: Docker containers provide process isolation
- **Volume Permissions**: Proper file system permissions
- **Network Security**: Internal container networking

## Performance Considerations

### Database Performance
- **Indexing**: Indexes on frequently queried fields (email, category)
- **Query Optimization**: Efficient SQLAlchemy queries
- **Connection Pooling**: SQLAlchemy connection management

### Frontend Performance
- **Code Splitting**: Vite automatic code splitting
- **Lazy Loading**: Components loaded on demand
- **Caching**: Axios response caching for static data
- **Optimistic Updates**: Immediate UI updates with rollback on error

### File Handling
- **Streaming**: Large file uploads handled with streaming
- **Storage Optimization**: Unique file naming prevents conflicts
- **Cleanup**: Orphaned files cleaned up on profile deletion

## Deployment Architecture

The application is orchestrated using a `docker-compose.yml` file compatible with `nerdctl compose`.

### Container Structure
```mermaid
graph LR
    subgraph "nerdctl compose"
        A[Backend Container<br/>FastAPI + Uvicorn]
        C[Volume: aura_shield_db<br/>(SQLite DB)]
        D[Volume: aura_shield_data<br/>(Cookies Files)]
    end
    
    A -- mounts --> C
    A -- mounts --> D
    
    subgraph "User's Machine (Local)"
        E[Frontend Dev Server<br/>React + Vite]
    end
    
    E -- API calls --> A
```

### Volume Management
- **`aura_shield_db`**: A named volume that persists the SQLite database file (`/app/db/aura_shield.db`)
- **`aura_shield_data`**: A named volume that persists all uploaded `cookies.txt` files (`/app/uploads`)
- **Backup Strategy**: Regular backups of these named volumes are crucial for data protection

### Environment Configuration
- **Development**: Local development with hot reload for frontend, containerized backend
- **Production**: Optimized builds with proper caching
- **Environment Variables**: Configuration through environment variables and docker-compose