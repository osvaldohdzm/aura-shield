"""
Aura Shield - Main FastAPI Application
A web application for managing sock puppet profiles used in pentesting and OSINT operations.
"""

from fastapi import FastAPI, Depends, HTTPException, Query, UploadFile, File, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from sqlalchemy.orm import Session
from typing import Optional, List
import os
import uuid
from pathlib import Path
from .database import init_db, get_db
from .models import Profile as ProfileModel, ProfileCredential
from .schemas import Profile, ProfileCreate, ProfileUpdate, ProfileList, CategoryUpdate, SuccessResponse, FileUploadResponse, Credential, CredentialCreate, CredentialUpdate, ProfileWithCredentials
import logging
import sys

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

# Create FastAPI application instance
app = FastAPI(
    title="Aura Shield API",
    description="API for managing sock puppet profiles for pentesting and OSINT operations",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc"
)

# Add middleware to log requests
@app.middleware("http")
async def log_requests(request: Request, call_next):
    logger.info(f"Request: {request.method} {request.url}")
    try:
        response = await call_next(request)
        logger.info(f"Response: {response.status_code}")
        return response
    except Exception as e:
        logger.error(f"Error processing request: {str(e)}", exc_info=True)
        raise

# Configure CORS for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],  # React dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create uploads directory if it doesn't exist
uploads_dir = "/app/uploads"
os.makedirs(uploads_dir, exist_ok=True)

# Create database directory if it doesn't exist
db_dir = "/app/db"
os.makedirs(db_dir, exist_ok=True)

# Initialize database on startup
@app.on_event("startup")
async def startup_event():
    """Initialize database when application starts"""
    logger.info("Starting up Aura Shield API")
    init_db()
    logger.info("Database initialized")

@app.get("/")
async def root():
    """Root endpoint - API health check"""
    logger.info("Root endpoint accessed")
    return {
        "message": "Aura Shield API is running",
        "version": "1.0.0",
        "status": "healthy"
    }

@app.get("/api/health")
async def health_check():
    """Health check endpoint for monitoring"""
    logger.info("Health check endpoint accessed")
    return {
        "status": "healthy",
        "service": "aura-shield-api"
    }

# Profile CRUD Endpoints

@app.post("/api/profiles/", response_model=Profile, status_code=201)
async def create_profile(profile: ProfileCreate, db: Session = Depends(get_db)):
    """Create a new profile"""
    # Check if email already exists
    existing_profile = db.query(ProfileModel).filter(ProfileModel.main_email == profile.main_email).first()
    if existing_profile:
        raise HTTPException(status_code=409, detail="Email already registered")
    
    # Create new profile
    db_profile = ProfileModel(**profile.dict())
    db.add(db_profile)
    db.commit()
    db.refresh(db_profile)
    
    return db_profile

@app.get("/api/profiles/", response_model=ProfileList)
async def get_profiles(
    category: Optional[str] = Query(None, description="Filter by category"),
    db: Session = Depends(get_db)
):
    """Get all profiles with optional category filtering"""
    logger.info(f"Fetching profiles with category filter: {category}")
    
    try:
        query = db.query(ProfileModel)
        logger.debug(f"Initial query: {query}")
        
        # Apply category filter if provided
        if category:
            logger.debug(f"Applying category filter: {category}")
            if category not in ["Infiltered", "Impostor", "Archived"]:
                logger.error(f"Invalid category provided: {category}")
                raise HTTPException(status_code=400, detail="Invalid category")
            query = query.filter(ProfileModel.category == category)
        
        logger.debug("Executing database query")
        profiles = query.all()
        logger.info(f"Retrieved {len(profiles)} profiles from database")
        
        # Log profile details at debug level
        for i, profile in enumerate(profiles, 1):
            logger.debug(f"Profile {i}: ID={profile.id}, Name={profile.full_name}, Email={profile.main_email}, Category={profile.category}")
        
        response = ProfileList(
            profiles=profiles,
            total=len(profiles),
            category_filter=category
        )
        
        logger.info(f"Returning {len(profiles)} profiles in response")
        return response
        
    except HTTPException as he:
        # Re-raise HTTP exceptions as they are
        logger.warning(f"Client error in get_profiles: {str(he)}")
        raise
    except Exception as e:
        logger.error(f"Error in get_profiles: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/profiles/{profile_id}", response_model=Profile)
async def get_profile(profile_id: int, db: Session = Depends(get_db)):
    """Get a specific profile by ID"""
    profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    return profile

@app.put("/api/profiles/{profile_id}", response_model=Profile)
async def update_profile(profile_id: int, profile_update: ProfileUpdate, db: Session = Depends(get_db)):
    """Update an existing profile"""
    # Get existing profile
    db_profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
    if not db_profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Check if email is being updated and if it already exists
    if profile_update.main_email and profile_update.main_email != db_profile.main_email:
        existing_email = db.query(ProfileModel).filter(
            ProfileModel.main_email == profile_update.main_email,
            ProfileModel.id != profile_id
        ).first()
        if existing_email:
            raise HTTPException(status_code=409, detail="Email already registered")
    
    # Update profile fields
    update_data = profile_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_profile, field, value)
    
    db.commit()
    db.refresh(db_profile)
    
    return db_profile

@app.delete("/api/profiles/{profile_id}", response_model=SuccessResponse)
async def delete_profile(profile_id: int, db: Session = Depends(get_db)):
    """Delete a profile and its associated cookies file"""
    # Get existing profile
    db_profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
    if not db_profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Delete associated cookies file if it exists
    if db_profile.cookies_path and os.path.exists(db_profile.cookies_path):
        try:
            os.remove(db_profile.cookies_path)
        except OSError as e:
            # Log the error but don't fail the deletion
            print(f"Warning: Could not delete cookies file {db_profile.cookies_path}: {e}")
    
    # Delete profile from database
    db.delete(db_profile)
    db.commit()
    
    return SuccessResponse(
        message=f"Profile '{db_profile.full_name}' deleted successfully",
        data={"deleted_profile_id": profile_id}
    )

@app.patch("/api/profiles/{profile_id}/category", response_model=Profile)
async def update_profile_category(profile_id: int, category_update: CategoryUpdate, db: Session = Depends(get_db)):
    """Update profile category"""
    # Get existing profile
    db_profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
    if not db_profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Update category
    old_category = db_profile.category
    db_profile.category = category_update.new_category
    
    db.commit()
    db.refresh(db_profile)
    
    return db_profile

# Credential Management Endpoints

@app.post("/api/profiles/{profile_id}/credentials/", response_model=Credential, status_code=201)
async def add_credential(
    profile_id: int, 
    credential: CredentialCreate, 
    db: Session = Depends(get_db)
):
    """
    Add new credentials for a profile
    """
    # Check if profile exists
    db_profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
    if not db_profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Create new credential
    db_credential = ProfileCredential(
        profile_id=profile_id,
        platform=credential.platform,
        username=credential.username,
        password=credential.password,
        notes=credential.notes
    )
    
    db.add(db_credential)
    db.commit()
    db.refresh(db_credential)
    
    return db_credential


@app.get("/api/profiles/{profile_id}/credentials/", response_model=List[Credential])
async def get_credentials(
    profile_id: int,
    platform: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Get all credentials for a profile, optionally filtered by platform
    """
    # Check if profile exists
    db_profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
    if not db_profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    query = db.query(ProfileCredential).filter(ProfileCredential.profile_id == profile_id)
    
    if platform:
        query = query.filter(ProfileCredential.platform == platform.lower())
    
    return query.all()


@app.get("/api/profiles/{profile_id}/credentials/{credential_id}", response_model=Credential)
async def get_credential(
    profile_id: int,
    credential_id: int,
    db: Session = Depends(get_db)
):
    """
    Get a specific credential by ID
    """
    db_credential = db.query(ProfileCredential).filter(
        ProfileCredential.id == credential_id,
        ProfileCredential.profile_id == profile_id
    ).first()
    
    if not db_credential:
        raise HTTPException(status_code=404, detail="Credential not found")
    
    return db_credential


@app.put("/api/profiles/{profile_id}/credentials/{credential_id}", response_model=Credential)
async def update_credential(
    profile_id: int,
    credential_id: int,
    credential_update: CredentialUpdate,
    db: Session = Depends(get_db)
):
    """
    Update an existing credential
    """
    db_credential = db.query(ProfileCredential).filter(
        ProfileCredential.id == credential_id,
        ProfileCredential.profile_id == profile_id
    ).first()
    
    if not db_credential:
        raise HTTPException(status_code=404, detail="Credential not found")
    
    # Update fields if provided
    if credential_update.username is not None:
        db_credential.username = credential_update.username
    if credential_update.password is not None:
        db_credential.password = credential_update.password
    if credential_update.notes is not None:
        db_credential.notes = credential_update.notes
    
    db.commit()
    db.refresh(db_credential)
    
    return db_credential


@app.delete("/api/profiles/{profile_id}/credentials/{credential_id}", status_code=204)
async def delete_credential(
    profile_id: int,
    credential_id: int,
    db: Session = Depends(get_db)
):
    """
    Delete a credential
    """
    db_credential = db.query(ProfileCredential).filter(
        ProfileCredential.id == credential_id,
        ProfileCredential.profile_id == profile_id
    ).first()
    
    if not db_credential:
        raise HTTPException(status_code=404, detail="Credential not found")
    
    db.delete(db_credential)
    db.commit()
    
    return Response(status_code=204)


# File Management Endpoints

@app.post("/api/profiles/{profile_id}/upload-cookies", response_model=FileUploadResponse)
async def upload_cookies_file(profile_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Upload cookies.txt file for a profile"""
    # Get existing profile
    db_profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
    if not db_profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Validate file type
    if not file.filename.endswith('.txt'):
        raise HTTPException(status_code=400, detail="Only .txt files are allowed")
    
    # Validate file size (max 10MB)
    if file.size and file.size > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size too large (max 10MB)")
    
    # Generate unique filename
    file_extension = Path(file.filename).suffix
    unique_filename = f"profile_{profile_id}_cookies_{uuid.uuid4().hex}{file_extension}"
    file_path = os.path.join(uploads_dir, unique_filename)
    
    # Delete old cookies file if it exists
    if db_profile.cookies_path and os.path.exists(db_profile.cookies_path):
        try:
            os.remove(db_profile.cookies_path)
        except OSError as e:
            print(f"Warning: Could not delete old cookies file {db_profile.cookies_path}: {e}")
    
    # Save new file
    try:
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Could not save file: {str(e)}")
    
    # Update profile with new file path
    db_profile.cookies_path = file_path
    db.commit()
    db.refresh(db_profile)
    
    return FileUploadResponse(
        message="Cookies file uploaded successfully",
        filename=unique_filename,
        file_path=file_path,
        profile_id=profile_id
    )

@app.get("/api/profiles/{profile_id}/download-cookies")
async def download_cookies_file(profile_id: int, db: Session = Depends(get_db)):
    """Download cookies.txt file for a profile"""
    # Get existing profile
    db_profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
    if not db_profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Check if cookies file exists
    if not db_profile.cookies_path:
        raise HTTPException(status_code=404, detail="No cookies file found for this profile")
    
    if not os.path.exists(db_profile.cookies_path):
        raise HTTPException(status_code=404, detail="Cookies file not found on disk")
    
    # Return file
    filename = f"profile_{profile_id}_cookies.txt"
    return FileResponse(
        path=db_profile.cookies_path,
        filename=filename,
        media_type='text/plain'
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)