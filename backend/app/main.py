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
import json
from pathlib import Path
from PIL import Image
import mimetypes
from datetime import datetime, timedelta
from .database import init_db, get_db
from .models import Profile as ProfileModel, ProfileCredential, ProfileImage as ProfileImageModel, ProfileDocument as ProfileDocumentModel, ProtectedProfile as ProtectedProfileModel, ReputationalThreat as ReputationalThreatModel, Screenshot as ScreenshotModel, ScheduledTask as ScheduledTaskModel, ResultStatus as ResultStatusModel, StateCapture as StateCaptureModel, EvidenceTimeline as EvidenceTimelineModel, WebClone as WebCloneModel
from .schemas import Profile, ProfileCreate, ProfileUpdate, ProfileList, CategoryUpdate, SuccessResponse, FileUploadResponse, Credential, CredentialCreate, CredentialUpdate, ProfileWithCredentials, ProfileImage, ProfileImageCreate, ProfileImageUpdate, ImageUploadResponse, ProfileWithImages, ProfileDocument, ProfileDocumentCreate, ProfileDocumentUpdate, DocumentUploadResponse, ProfileWithDocuments, ProtectedProfile, ProtectedProfileCreate, ProtectedProfileUpdate, ReputationalThreat, ReputationalThreatCreate, ReputationalThreatUpdate, Screenshot, ScreenshotCreate, ScreenshotResponse, ScheduledTask, ScheduledTaskCreate, ScheduledTaskUpdate
from .screenshot_service import screenshot_service, eyeshot_service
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

# Import routers
from .routers import result_status
from .routers.result_status import create_result_status_from_operation

# Create FastAPI application instance
app = FastAPI(
    title="Aura Shield API",
    description="API for managing sock puppet profiles for pentesting and OSINT operations",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc"
)

# Include routers
app.include_router(result_status.router)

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


# Image Management Endpoints

@app.post("/api/profiles/{profile_id}/images/", response_model=ImageUploadResponse, status_code=201)
async def upload_profile_image(
    profile_id: int, 
    file: UploadFile = File(...),
    description: Optional[str] = None,
    is_primary: str = "false",
    db: Session = Depends(get_db)
):
    """
    Upload an image for a profile
    """
    # Check if profile exists
    db_profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
    if not db_profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Validate file type
    allowed_types = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400, 
            detail=f"Invalid file type. Allowed types: {', '.join(allowed_types)}"
        )
    
    # Validate file size (max 10MB)
    if file.size and file.size > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size too large (max 10MB)")
    
    # Create images directory if it doesn't exist
    images_dir = "/app/uploads/images"
    os.makedirs(images_dir, exist_ok=True)
    
    # Generate unique filename
    file_extension = Path(file.filename).suffix.lower()
    unique_filename = f"profile_{profile_id}_image_{uuid.uuid4().hex}{file_extension}"
    file_path = os.path.join(images_dir, unique_filename)
    
    # Save file
    try:
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        # Get image dimensions using PIL
        try:
            with Image.open(file_path) as img:
                width, height = img.size
        except Exception:
            width = height = None
        
        # Get file info
        file_size = os.path.getsize(file_path)
        mime_type = file.content_type
        
        # If this is set as primary, update the profile's main image
        if is_primary.lower() == "true":
            # Remove primary flag from other images
            db.query(ProfileImageModel).filter(
                ProfileImageModel.profile_id == profile_id,
                ProfileImageModel.is_primary == "true"
            ).update({"is_primary": "false"})
            
            # Update profile's main image fields
            db_profile.profile_image_path = file_path
            db_profile.profile_image_filename = file.filename
        
        # Create image record
        db_image = ProfileImageModel(
            profile_id=profile_id,
            filename=file.filename,
            file_path=file_path,
            file_size=file_size,
            mime_type=mime_type,
            width=width,
            height=height,
            description=description,
            is_primary=is_primary.lower()
        )
        
        db.add(db_image)
        db.commit()
        db.refresh(db_image)
        
        return ImageUploadResponse(
            message="Image uploaded successfully",
            image=db_image
        )
        
    except Exception as e:
        # Clean up file if database operation fails
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=500, detail=f"Could not save image: {str(e)}")


@app.get("/api/profiles/{profile_id}/images/", response_model=List[ProfileImage])
async def get_profile_images(profile_id: int, db: Session = Depends(get_db)):
    """
    Get all images for a profile
    """
    # Check if profile exists
    db_profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
    if not db_profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    images = db.query(ProfileImageModel).filter(ProfileImageModel.profile_id == profile_id).all()
    return images


@app.get("/api/profiles/{profile_id}/images/{image_id}")
async def get_profile_image_file(profile_id: int, image_id: str, db: Session = Depends(get_db)):
    """
    Get the actual image file
    """
    try:
        # Try to parse image_id as integer (direct ID lookup)
        image_id_int = int(image_id)
        db_image = db.query(ProfileImageModel).filter(
            ProfileImageModel.id == image_id_int,
            ProfileImageModel.profile_id == profile_id
        ).first()
    except ValueError:
        # If not an integer, try to find by filename pattern
        db_image = db.query(ProfileImageModel).filter(
            ProfileImageModel.profile_id == profile_id,
            ProfileImageModel.file_path.like(f"%{image_id}%")
        ).first()
    
    if not db_image:
        raise HTTPException(status_code=404, detail="Image not found")
    
    if not os.path.exists(db_image.file_path):
        raise HTTPException(status_code=404, detail="Image file not found on disk")
    
    # Return image file
    return FileResponse(
        path=db_image.file_path,
        media_type=db_image.mime_type,
        filename=db_image.filename
    )


@app.put("/api/profiles/{profile_id}/images/{image_id}", response_model=ProfileImage)
async def update_profile_image(
    profile_id: int,
    image_id: int,
    image_update: ProfileImageUpdate,
    db: Session = Depends(get_db)
):
    """
    Update image metadata
    """
    db_image = db.query(ProfileImageModel).filter(
        ProfileImageModel.id == image_id,
        ProfileImageModel.profile_id == profile_id
    ).first()
    
    if not db_image:
        raise HTTPException(status_code=404, detail="Image not found")
    
    # Update fields if provided
    if image_update.description is not None:
        db_image.description = image_update.description
    
    if image_update.is_primary is not None:
        # If setting as primary, remove primary flag from other images
        if image_update.is_primary.lower() == "true":
            db.query(ProfileImageModel).filter(
                ProfileImageModel.profile_id == profile_id,
                ProfileImageModel.id != image_id,
                ProfileImageModel.is_primary == "true"
            ).update({"is_primary": "false"})
            
            # Update profile's main image fields
            db_profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
            if db_profile:
                db_profile.profile_image_path = db_image.file_path
                db_profile.profile_image_filename = db_image.filename
        
        db_image.is_primary = image_update.is_primary.lower()
    
    db.commit()
    db.refresh(db_image)
    
    return db_image


@app.delete("/api/profiles/{profile_id}/images/{image_id}", status_code=204)
async def delete_profile_image(
    profile_id: int,
    image_id: int,
    db: Session = Depends(get_db)
):
    """
    Delete an image
    """
    db_image = db.query(ProfileImageModel).filter(
        ProfileImageModel.id == image_id,
        ProfileImageModel.profile_id == profile_id
    ).first()
    
    if not db_image:
        raise HTTPException(status_code=404, detail="Image not found")
    
    # Delete file from disk
    if os.path.exists(db_image.file_path):
        try:
            os.remove(db_image.file_path)
        except OSError as e:
            logger.warning(f"Could not delete image file {db_image.file_path}: {e}")
    
    # If this was the primary image, clear profile's main image fields
    if db_image.is_primary == "true":
        db_profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
        if db_profile:
            db_profile.profile_image_path = None
            db_profile.profile_image_filename = None
    
    # Delete from database
    db.delete(db_image)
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


# Document Management Endpoints

@app.post("/api/profiles/{profile_id}/documents/", response_model=DocumentUploadResponse, status_code=201)
async def upload_profile_document(
    profile_id: int, 
    file: UploadFile = File(...),
    document_type: Optional[str] = None,
    description: Optional[str] = None,
    tags: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Upload a document for a profile
    """
    # Check if profile exists
    db_profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
    if not db_profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Validate file type - allow common document formats
    allowed_types = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'text/plain',
        'text/csv',
        'application/rtf',
        'application/zip',
        'application/x-zip-compressed'
    ]
    
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400, 
            detail=f"Invalid file type. Allowed types: PDF, Word, Excel, PowerPoint, TXT, CSV, RTF, ZIP"
        )
    
    # Validate file size (max 50MB for documents)
    if file.size and file.size > 50 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size too large (max 50MB)")
    
    # Create documents directory if it doesn't exist
    documents_dir = "/app/uploads/documents"
    os.makedirs(documents_dir, exist_ok=True)
    
    # Generate unique filename
    file_extension = Path(file.filename).suffix.lower()
    unique_filename = f"profile_{profile_id}_doc_{uuid.uuid4().hex}{file_extension}"
    file_path = os.path.join(documents_dir, unique_filename)
    
    # Save file
    try:
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        # Get file info
        file_size = os.path.getsize(file_path)
        mime_type = file.content_type
        
        # Create document record
        db_document = ProfileDocumentModel(
            profile_id=profile_id,
            filename=file.filename,
            file_path=file_path,
            file_size=file_size,
            mime_type=mime_type,
            document_type=document_type,
            description=description,
            tags=tags
        )
        
        db.add(db_document)
        db.commit()
        db.refresh(db_document)
        
        return DocumentUploadResponse(
            message="Document uploaded successfully",
            document=db_document
        )
        
    except Exception as e:
        # Clean up file if database operation fails
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=500, detail=f"Could not save document: {str(e)}")


@app.get("/api/profiles/{profile_id}/documents/", response_model=List[ProfileDocument])
async def get_profile_documents(
    profile_id: int, 
    document_type: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Get all documents for a profile, optionally filtered by document type
    """
    # Check if profile exists
    db_profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
    if not db_profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    query = db.query(ProfileDocumentModel).filter(ProfileDocumentModel.profile_id == profile_id)
    
    if document_type:
        query = query.filter(ProfileDocumentModel.document_type == document_type)
    
    documents = query.all()
    return documents


@app.get("/api/profiles/{profile_id}/documents/{document_id}")
async def get_profile_document_file(profile_id: int, document_id: int, db: Session = Depends(get_db)):
    """
    Get the actual document file
    """
    # Get document record
    db_document = db.query(ProfileDocumentModel).filter(
        ProfileDocumentModel.id == document_id,
        ProfileDocumentModel.profile_id == profile_id
    ).first()
    
    if not db_document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    if not os.path.exists(db_document.file_path):
        raise HTTPException(status_code=404, detail="Document file not found on disk")
    
    # Return document file
    return FileResponse(
        path=db_document.file_path,
        media_type=db_document.mime_type,
        filename=db_document.filename
    )


@app.put("/api/profiles/{profile_id}/documents/{document_id}", response_model=ProfileDocument)
async def update_profile_document(
    profile_id: int,
    document_id: int,
    document_update: ProfileDocumentUpdate,
    db: Session = Depends(get_db)
):
    """
    Update document metadata
    """
    db_document = db.query(ProfileDocumentModel).filter(
        ProfileDocumentModel.id == document_id,
        ProfileDocumentModel.profile_id == profile_id
    ).first()
    
    if not db_document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Update fields if provided
    if document_update.document_type is not None:
        db_document.document_type = document_update.document_type
    if document_update.description is not None:
        db_document.description = document_update.description
    if document_update.tags is not None:
        db_document.tags = document_update.tags
    
    db.commit()
    db.refresh(db_document)
    
    return db_document


@app.delete("/api/profiles/{profile_id}/documents/{document_id}", status_code=204)
async def delete_profile_document(
    profile_id: int,
    document_id: int,
    db: Session = Depends(get_db)
):
    """
    Delete a document
    """
    db_document = db.query(ProfileDocumentModel).filter(
        ProfileDocumentModel.id == document_id,
        ProfileDocumentModel.profile_id == profile_id
    ).first()
    
    if not db_document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Delete file from disk
    if os.path.exists(db_document.file_path):
        try:
            os.remove(db_document.file_path)
        except OSError as e:
            logger.warning(f"Could not delete document file {db_document.file_path}: {e}")
    
    # Delete from database
    db.delete(db_document)
    db.commit()
    
    return Response(status_code=204)


# Document Management Endpoints

# Allowed document MIME types
ALLOWED_DOCUMENT_TYPES = {
    # PDF
    "application/pdf": ".pdf",
    # Microsoft Office
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
    "application/msword": ".doc",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
    "application/vnd.ms-excel": ".xls",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation": ".pptx",
    "application/vnd.ms-powerpoint": ".ppt",
    # Text files
    "text/plain": ".txt",
    "text/csv": ".csv",
    "application/rtf": ".rtf",
    # Other common formats
    "application/zip": ".zip",
    "application/x-rar-compressed": ".rar",
    "application/json": ".json",
    "application/xml": ".xml",
    "text/xml": ".xml",
}

def validate_document_file(file: UploadFile) -> tuple[bool, str]:
    """Validate uploaded document file"""
    # Check file size (50MB limit)
    if file.size and file.size > 50 * 1024 * 1024:
        return False, "File size exceeds 50MB limit"
    
    # Check MIME type
    if file.content_type not in ALLOWED_DOCUMENT_TYPES:
        allowed_types = ", ".join(ALLOWED_DOCUMENT_TYPES.keys())
        return False, f"File type not allowed. Allowed types: {allowed_types}"
    
    return True, ""

@app.post("/api/profiles/{profile_id}/documents/", response_model=DocumentUploadResponse, status_code=201)
async def upload_profile_document(
    profile_id: int,
    file: UploadFile = File(...),
    document_type: Optional[str] = None,
    description: Optional[str] = None,
    tags: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Upload a new document for a profile"""
    # Verify profile exists
    db_profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
    if not db_profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Validate file
    is_valid, error_message = validate_document_file(file)
    if not is_valid:
        raise HTTPException(status_code=400, detail=error_message)
    
    try:
        # Create upload directory if it doesn't exist
        documents_dir = "/app/uploads/documents"
        os.makedirs(documents_dir, exist_ok=True)
        
        # Generate unique filename
        file_extension = ALLOWED_DOCUMENT_TYPES.get(file.content_type, "")
        unique_filename = f"profile_{profile_id}_doc_{uuid.uuid4()}{file_extension}"
        file_path = os.path.join(documents_dir, unique_filename)
        
        # Save file
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        # Create database record
        db_document = ProfileDocumentModel(
            profile_id=profile_id,
            filename=file.filename,
            file_path=file_path,
            file_size=len(content),
            mime_type=file.content_type,
            document_type=document_type,
            description=description,
            tags=tags
        )
        
        db.add(db_document)
        db.commit()
        db.refresh(db_document)
        
        logger.info(f"Document uploaded successfully: {file.filename} for profile {profile_id}")
        
        return DocumentUploadResponse(
            message="Document uploaded successfully",
            document=ProfileDocument.from_orm(db_document)
        )
        
    except Exception as e:
        # Clean up file if database operation fails
        if 'file_path' in locals() and os.path.exists(file_path):
            os.remove(file_path)
        logger.error(f"Failed to upload document: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to upload document: {str(e)}")

@app.get("/api/profiles/{profile_id}/documents/", response_model=List[ProfileDocument])
def get_profile_documents(
    profile_id: int,
    document_type: Optional[str] = Query(None, description="Filter by document type"),
    db: Session = Depends(get_db)
):
    """Get all documents for a profile"""
    # Verify profile exists
    db_profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
    if not db_profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Build query
    query = db.query(ProfileDocumentModel).filter(ProfileDocumentModel.profile_id == profile_id)
    
    if document_type:
        query = query.filter(ProfileDocumentModel.document_type == document_type)
    
    documents = query.order_by(ProfileDocumentModel.created_at.desc()).all()
    
    return [ProfileDocument.from_orm(doc) for doc in documents]

@app.get("/api/profiles/{profile_id}/documents/{document_id}")
def get_document_file(
    profile_id: int,
    document_id: int,
    db: Session = Depends(get_db)
):
    """Download a document file"""
    # Verify document exists and belongs to profile
    db_document = db.query(ProfileDocumentModel).filter(
        ProfileDocumentModel.id == document_id,
        ProfileDocumentModel.profile_id == profile_id
    ).first()
    
    if not db_document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check if file exists
    if not os.path.exists(db_document.file_path):
        raise HTTPException(status_code=404, detail="Document file not found on disk")
    
    return FileResponse(
        path=db_document.file_path,
        filename=db_document.filename,
        media_type=db_document.mime_type
    )

@app.put("/api/profiles/{profile_id}/documents/{document_id}", response_model=ProfileDocument)
def update_profile_document(
    profile_id: int,
    document_id: int,
    document_update: ProfileDocumentUpdate,
    db: Session = Depends(get_db)
):
    """Update document metadata"""
    # Verify document exists and belongs to profile
    db_document = db.query(ProfileDocumentModel).filter(
        ProfileDocumentModel.id == document_id,
        ProfileDocumentModel.profile_id == profile_id
    ).first()
    
    if not db_document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Update fields
    update_data = document_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_document, field, value)
    
    db.commit()
    db.refresh(db_document)
    
    logger.info(f"Document updated: {db_document.filename} for profile {profile_id}")
    
    return ProfileDocument.from_orm(db_document)

@app.delete("/api/profiles/{profile_id}/documents/{document_id}")
def delete_profile_document(
    profile_id: int,
    document_id: int,
    db: Session = Depends(get_db)
):
    """Delete a document"""
    # Verify document exists and belongs to profile
    db_document = db.query(ProfileDocumentModel).filter(
        ProfileDocumentModel.id == document_id,
        ProfileDocumentModel.profile_id == profile_id
    ).first()
    
    if not db_document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Delete file from disk
    if os.path.exists(db_document.file_path):
        try:
            os.remove(db_document.file_path)
            logger.info(f"Document file deleted: {db_document.file_path}")
        except OSError as e:
            logger.warning(f"Could not delete document file {db_document.file_path}: {e}")
    
    # Delete from database
    db.delete(db_document)
    db.commit()
    
    logger.info(f"Document deleted: {db_document.filename} for profile {profile_id}")
    
    return Response(status_code=204)

@app.get("/api/profiles/{profile_id}/documents/types/")
def get_document_types(
    profile_id: int,
    db: Session = Depends(get_db)
):
    """Get all document types used by a profile"""
    # Verify profile exists
    db_profile = db.query(ProfileModel).filter(ProfileModel.id == profile_id).first()
    if not db_profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Get distinct document types
    types = db.query(ProfileDocumentModel.document_type).filter(
        ProfileDocumentModel.profile_id == profile_id,
        ProfileDocumentModel.document_type.isnot(None)
    ).distinct().all()
    
    return {"document_types": [t[0] for t in types if t[0]]}


# Protected Profile Management Endpoints

@app.post("/api/protected-profiles/", response_model=ProtectedProfile, status_code=201)
async def create_protected_profile(profile: ProtectedProfileCreate, db: Session = Depends(get_db)):
    """Create a new protected profile"""
    db_profile = ProtectedProfileModel(**profile.dict())
    db.add(db_profile)
    db.commit()
    db.refresh(db_profile)
    return db_profile

@app.get("/api/protected-profiles/", response_model=List[ProtectedProfile])
async def get_protected_profiles(
    profile_type: Optional[str] = Query(None, description="Filter by profile type"),
    status: Optional[str] = Query(None, description="Filter by status"),
    db: Session = Depends(get_db)
):
    """Get all protected profiles with optional filtering"""
    query = db.query(ProtectedProfileModel)
    
    if profile_type:
        query = query.filter(ProtectedProfileModel.profile_type == profile_type)
    if status:
        query = query.filter(ProtectedProfileModel.status == status)
    
    return query.order_by(ProtectedProfileModel.created_at.desc()).all()

@app.get("/api/protected-profiles/{profile_id}", response_model=ProtectedProfile)
async def get_protected_profile(profile_id: int, db: Session = Depends(get_db)):
    """Get a specific protected profile by ID"""
    profile = db.query(ProtectedProfileModel).filter(ProtectedProfileModel.id == profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Protected profile not found")
    return profile

@app.put("/api/protected-profiles/{profile_id}", response_model=ProtectedProfile)
async def update_protected_profile(profile_id: int, profile_update: ProtectedProfileUpdate, db: Session = Depends(get_db)):
    """Update an existing protected profile"""
    db_profile = db.query(ProtectedProfileModel).filter(ProtectedProfileModel.id == profile_id).first()
    if not db_profile:
        raise HTTPException(status_code=404, detail="Protected profile not found")
    
    update_data = profile_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_profile, field, value)
    
    db.commit()
    db.refresh(db_profile)
    return db_profile

@app.delete("/api/protected-profiles/{profile_id}", status_code=204)
async def delete_protected_profile(profile_id: int, db: Session = Depends(get_db)):
    """Delete a protected profile"""
    db_profile = db.query(ProtectedProfileModel).filter(ProtectedProfileModel.id == profile_id).first()
    if not db_profile:
        raise HTTPException(status_code=404, detail="Protected profile not found")
    
    db.delete(db_profile)
    db.commit()
    return Response(status_code=204)

# Reputational Threat Management Endpoints

@app.post("/api/threats/", response_model=ReputationalThreat, status_code=201)
async def create_threat(threat: ReputationalThreatCreate, db: Session = Depends(get_db)):
    """Create a new reputational threat"""
    db_threat = ReputationalThreatModel(**threat.dict())
    db.add(db_threat)
    db.commit()
    db.refresh(db_threat)
    return db_threat

@app.get("/api/threats/", response_model=List[ReputationalThreat])
async def get_threats(
    threat_type: Optional[str] = Query(None, description="Filter by threat type"),
    severity: Optional[str] = Query(None, description="Filter by severity"),
    status: Optional[str] = Query(None, description="Filter by status"),
    protected_profile_id: Optional[int] = Query(None, description="Filter by protected profile"),
    db: Session = Depends(get_db)
):
    """Get all reputational threats with optional filtering"""
    query = db.query(ReputationalThreatModel)
    
    if threat_type:
        query = query.filter(ReputationalThreatModel.threat_type == threat_type)
    if severity:
        query = query.filter(ReputationalThreatModel.severity == severity)
    if status:
        query = query.filter(ReputationalThreatModel.status == status)
    if protected_profile_id:
        query = query.filter(ReputationalThreatModel.protected_profile_id == protected_profile_id)
    
    return query.order_by(ReputationalThreatModel.created_at.desc()).all()

@app.get("/api/threats/{threat_id}", response_model=ReputationalThreat)
async def get_threat(threat_id: int, db: Session = Depends(get_db)):
    """Get a specific threat by ID"""
    threat = db.query(ReputationalThreatModel).filter(ReputationalThreatModel.id == threat_id).first()
    if not threat:
        raise HTTPException(status_code=404, detail="Threat not found")
    return threat

@app.put("/api/threats/{threat_id}", response_model=ReputationalThreat)
async def update_threat(threat_id: int, threat_update: ReputationalThreatUpdate, db: Session = Depends(get_db)):
    """Update an existing threat"""
    db_threat = db.query(ReputationalThreatModel).filter(ReputationalThreatModel.id == threat_id).first()
    if not db_threat:
        raise HTTPException(status_code=404, detail="Threat not found")
    
    update_data = threat_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_threat, field, value)
    
    # Update resolved_at if status is being changed to resolved
    if threat_update.status == "resolved" and db_threat.resolved_at is None:
        from datetime import datetime
        db_threat.resolved_at = datetime.now()
    
    db.commit()
    db.refresh(db_threat)
    return db_threat

@app.delete("/api/threats/{threat_id}", status_code=204)
async def delete_threat(threat_id: int, db: Session = Depends(get_db)):
    """Delete a threat"""
    db_threat = db.query(ReputationalThreatModel).filter(ReputationalThreatModel.id == threat_id).first()
    if not db_threat:
        raise HTTPException(status_code=404, detail="Threat not found")
    
    # Delete associated files if they exist
    if db_threat.screenshot_path and os.path.exists(db_threat.screenshot_path):
        try:
            os.remove(db_threat.screenshot_path)
        except OSError as e:
            logger.warning(f"Could not delete screenshot file {db_threat.screenshot_path}: {e}")
    
    db.delete(db_threat)
    db.commit()
    return Response(status_code=204)


# Screenshot Management Endpoints

@app.post("/api/screenshots/take", response_model=ScreenshotResponse)
async def take_screenshot_endpoint(
    url: str,
    screenshot_type: str = "manual",
    threat_id: Optional[int] = None,
    protected_profile_id: Optional[int] = None,
    db: Session = Depends(get_db)
):
    """Take a screenshot of a URL on demand"""
    try:
        # Take screenshot using the service
        result = screenshot_service.take_screenshot(url)
        
        # Check if screenshot file actually exists and has content
        screenshot_exists = (
            result.get("screenshot_path") and 
            os.path.exists(result["screenshot_path"]) and 
            os.path.getsize(result["screenshot_path"]) > 0
        )
        
        # Determine actual success based on file existence, not just service response
        actual_success = result["success"] and screenshot_exists
        
        # Save screenshot info to database
        db_screenshot = ScreenshotModel(
            url=url,
            filename=result["filename"],
            file_path=result["screenshot_path"],
            file_size=os.path.getsize(result["screenshot_path"]) if screenshot_exists else 0,
            page_title=result.get("title", ""),
            page_description=result.get("description", ""),
            page_keywords=result.get("keywords", ""),
            status_code=result.get("status_code", 0),
            content_length=result.get("content_length", 0),
            page_width=result.get("page_dimensions", {}).get("width"),
            page_height=result.get("page_dimensions", {}).get("height"),
            screenshot_type=screenshot_type,
            threat_id=threat_id,
            protected_profile_id=protected_profile_id,
            success="true" if actual_success else "false",
            error_message=result.get("error") if not actual_success else None
        )
        
        db.add(db_screenshot)
        db.commit()
        db.refresh(db_screenshot)
        
        if actual_success:
            return ScreenshotResponse(
                message="Screenshot taken successfully",
                screenshot=db_screenshot,
                success=True
            )
        else:
            return ScreenshotResponse(
                message=f"Screenshot failed: {result.get('error', 'Unknown error')}",
                screenshot=db_screenshot,
                success=False
            )
            
    except Exception as e:
        logger.error(f"Error taking screenshot: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to take screenshot: {str(e)}")

@app.post("/api/screenshots/bulk", response_model=List[ScreenshotResponse])
async def take_bulk_screenshots(
    urls: List[str],
    screenshot_type: str = "manual",
    max_threads: int = 3,
    db: Session = Depends(get_db)
):
    """Take screenshots of multiple URLs"""
    try:
        # Take screenshots using the service
        results = screenshot_service.take_multiple_screenshots(urls, max_threads)
        
        responses = []
        for result in results:
            try:
                # Save screenshot info to database
                db_screenshot = ScreenshotModel(
                    url=result["url"],
                    filename=result["filename"],
                    file_path=result["screenshot_path"] if result["success"] else None,
                    file_size=os.path.getsize(result["screenshot_path"]) if result["success"] and os.path.exists(result["screenshot_path"]) else None,
                    page_title=result.get("title", ""),
                    page_description=result.get("description", ""),
                    page_keywords=result.get("keywords", ""),
                    status_code=result.get("status_code", 0),
                    content_length=result.get("content_length", 0),
                    page_width=result.get("page_dimensions", {}).get("width"),
                    page_height=result.get("page_dimensions", {}).get("height"),
                    screenshot_type=screenshot_type,
                    success="true" if result["success"] else "false",
                    error_message=result.get("error")
                )
                
                db.add(db_screenshot)
                db.commit()
                db.refresh(db_screenshot)
                
                responses.append(ScreenshotResponse(
                    message="Screenshot taken successfully" if result["success"] else f"Screenshot failed: {result.get('error', 'Unknown error')}",
                    screenshot=db_screenshot,
                    success=result["success"]
                ))
                
            except Exception as e:
                logger.error(f"Error saving screenshot result: {e}")
                responses.append(ScreenshotResponse(
                    message=f"Error saving screenshot: {str(e)}",
                    screenshot=None,
                    success=False
                ))
        
        return responses
        
    except Exception as e:
        logger.error(f"Error taking bulk screenshots: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to take bulk screenshots: {str(e)}")

@app.get("/api/screenshots/", response_model=List[Screenshot])
async def get_screenshots(
    threat_id: Optional[int] = Query(None, description="Filter by threat ID"),
    protected_profile_id: Optional[int] = Query(None, description="Filter by protected profile ID"),
    screenshot_type: Optional[str] = Query(None, description="Filter by screenshot type"),
    limit: int = Query(50, description="Maximum number of screenshots to return"),
    db: Session = Depends(get_db)
):
    """Get screenshots with optional filtering"""
    query = db.query(ScreenshotModel)
    
    if threat_id:
        query = query.filter(ScreenshotModel.threat_id == threat_id)
    if protected_profile_id:
        query = query.filter(ScreenshotModel.protected_profile_id == protected_profile_id)
    if screenshot_type:
        query = query.filter(ScreenshotModel.screenshot_type == screenshot_type)
    
    screenshots = query.order_by(ScreenshotModel.created_at.desc()).limit(limit).all()
    return screenshots

@app.get("/api/screenshots/{screenshot_id}")
async def get_screenshot_file(screenshot_id: int, db: Session = Depends(get_db)):
    """Get the actual screenshot file"""
    db_screenshot = db.query(ScreenshotModel).filter(ScreenshotModel.id == screenshot_id).first()
    
    if not db_screenshot:
        raise HTTPException(status_code=404, detail="Screenshot not found")
    
    if not db_screenshot.file_path or not os.path.exists(db_screenshot.file_path):
        raise HTTPException(status_code=404, detail="Screenshot file not found on disk")
    
    return FileResponse(
        path=db_screenshot.file_path,
        filename=db_screenshot.filename,
        media_type="image/png"
    )

@app.delete("/api/screenshots/{screenshot_id}", status_code=204)
async def delete_screenshot(screenshot_id: int, db: Session = Depends(get_db)):
    """Delete a screenshot"""
    db_screenshot = db.query(ScreenshotModel).filter(ScreenshotModel.id == screenshot_id).first()
    
    if not db_screenshot:
        raise HTTPException(status_code=404, detail="Screenshot not found")
    
    # Delete file from disk
    if db_screenshot.file_path and os.path.exists(db_screenshot.file_path):
        try:
            os.remove(db_screenshot.file_path)
        except OSError as e:
            logger.warning(f"Could not delete screenshot file {db_screenshot.file_path}: {e}")
    
    # Delete from database
    db.delete(db_screenshot)
    db.commit()
    
    return Response(status_code=204)

# Scheduled Screenshot Endpoints

@app.post("/api/scheduled-tasks/", response_model=ScheduledTask, status_code=201)
async def create_scheduled_task(task: ScheduledTaskCreate, db: Session = Depends(get_db)):
    """Create a new scheduled screenshot task"""
    try:
        # Create database record
        db_task = ScheduledTaskModel(**task.dict())
        db.add(db_task)
        db.commit()
        db.refresh(db_task)
        
        # Start the scheduled task
        if db_task.enabled == "true":
            identifier = f"task_{db_task.id}"
            schedule_id = screenshot_service.schedule_screenshot(
                url=db_task.url,
                interval_minutes=db_task.interval_minutes,
                identifier=identifier
            )
            
            # Update task with schedule ID
            db_task.schedule_id = schedule_id
            db.commit()
            db.refresh(db_task)
        
        return db_task
        
    except Exception as e:
        logger.error(f"Error creating scheduled task: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to create scheduled task: {str(e)}")

@app.get("/api/scheduled-tasks/", response_model=List[ScheduledTask])
async def get_scheduled_tasks(
    threat_id: Optional[int] = Query(None, description="Filter by threat ID"),
    protected_profile_id: Optional[int] = Query(None, description="Filter by protected profile ID"),
    enabled: Optional[str] = Query(None, description="Filter by enabled status"),
    db: Session = Depends(get_db)
):
    """Get all scheduled tasks with optional filtering"""
    query = db.query(ScheduledTaskModel)
    
    if threat_id:
        query = query.filter(ScheduledTaskModel.threat_id == threat_id)
    if protected_profile_id:
        query = query.filter(ScheduledTaskModel.protected_profile_id == protected_profile_id)
    if enabled:
        query = query.filter(ScheduledTaskModel.enabled == enabled)
    
    tasks = query.order_by(ScheduledTaskModel.created_at.desc()).all()
    return tasks

@app.put("/api/scheduled-tasks/{task_id}", response_model=ScheduledTask)
async def update_scheduled_task(
    task_id: int,
    task_update: ScheduledTaskUpdate,
    db: Session = Depends(get_db)
):
    """Update a scheduled task"""
    db_task = db.query(ScheduledTaskModel).filter(ScheduledTaskModel.id == task_id).first()
    
    if not db_task:
        raise HTTPException(status_code=404, detail="Scheduled task not found")
    
    # Stop current schedule if it exists
    if db_task.schedule_id:
        screenshot_service.stop_scheduled_screenshot(db_task.schedule_id)
    
    # Update fields
    update_data = task_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_task, field, value)
    
    # Restart schedule if enabled
    if db_task.enabled == "true":
        identifier = f"task_{db_task.id}"
        schedule_id = screenshot_service.schedule_screenshot(
            url=db_task.url,
            interval_minutes=db_task.interval_minutes,
            identifier=identifier
        )
        db_task.schedule_id = schedule_id
    else:
        db_task.schedule_id = None
    
    db.commit()
    db.refresh(db_task)
    
    return db_task

@app.delete("/api/scheduled-tasks/{task_id}", status_code=204)
async def delete_scheduled_task(task_id: int, db: Session = Depends(get_db)):
    """Delete a scheduled task"""
    db_task = db.query(ScheduledTaskModel).filter(ScheduledTaskModel.id == task_id).first()
    
    if not db_task:
        raise HTTPException(status_code=404, detail="Scheduled task not found")
    
    # Stop the scheduled task
    if db_task.schedule_id:
        screenshot_service.stop_scheduled_screenshot(db_task.schedule_id)
    
    # Delete from database
    db.delete(db_task)
    db.commit()
    
    return Response(status_code=204)

@app.get("/api/scheduled-tasks/active")
async def get_active_schedules():
    """Get information about currently active scheduled tasks"""
    return screenshot_service.get_active_schedules()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
# Eyeshot-style Screenshot Endpoints

@app.post("/api/screenshots/eyeshot/bulk", response_model=dict)
async def bulk_screenshot_eyeshot(
    urls: List[str],
    threads: int = Query(10, description="Number of threads to use"),
    include_codes: Optional[str] = Query(None, description="Status codes to include (e.g., '2xx,404,5xx')"),
    exclude_codes: Optional[str] = Query(None, description="Status codes to exclude (e.g., '5xx,302')"),
    collect_info: bool = Query(True, description="Collect page information"),
    use_firefox: bool = Query(False, description="Use Firefox instead of Chrome"),
    verbose: bool = Query(False, description="Verbose logging"),
    request_timeout: int = Query(60, description="Request timeout in seconds"),
    page_load_timeout: int = Query(90, description="Page load timeout in seconds"),
    max_retries: int = Query(3, description="Maximum retry attempts")
):
    """
    Take screenshots of multiple URLs with eyeshot-style filtering and processing
    """
    try:
        # Configure service settings
        eyeshot_service.configure_timeouts(request_timeout, page_load_timeout)
        eyeshot_service.configure_retries(max_retries)
        
        # Process URLs
        result = eyeshot_service.bulk_screenshot_eyeshot(
            urls=urls,
            threads=threads,
            include_codes=include_codes,
            exclude_codes=exclude_codes,
            collect_info=collect_info,
            use_firefox=use_firefox,
            verbose=verbose
        )
        
        return result
        
    except Exception as e:
        logger.error(f"Error in bulk eyeshot screenshots: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/screenshots/eyeshot/single", response_model=dict)
async def single_screenshot_eyeshot(
    url: str,
    include_codes: Optional[str] = Query(None, description="Status codes to include"),
    exclude_codes: Optional[str] = Query(None, description="Status codes to exclude"),
    collect_info: bool = Query(True, description="Collect page information"),
    use_firefox: bool = Query(False, description="Use Firefox instead of Chrome"),
    verbose: bool = Query(False, description="Verbose logging"),
    request_timeout: int = Query(60, description="Request timeout in seconds"),
    page_load_timeout: int = Query(90, description="Page load timeout in seconds"),
    max_retries: int = Query(3, description="Maximum retry attempts")
):
    """
    Take screenshot of a single URL with eyeshot-style filtering
    """
    try:
        # Configure service settings
        eyeshot_service.configure_timeouts(request_timeout, page_load_timeout)
        eyeshot_service.configure_retries(max_retries)
        
        # Parse status codes
        include_codes_list = eyeshot_service.parse_status_codes(include_codes) if include_codes else None
        exclude_codes_list = eyeshot_service.parse_status_codes(exclude_codes) if exclude_codes else None
        
        # Take screenshot
        result = eyeshot_service.take_eyeshot_screenshot(
            url=url,
            include_codes=include_codes_list,
            exclude_codes=exclude_codes_list,
            collect_info=collect_info,
            use_firefox=use_firefox,
            verbose=verbose
        )
        
        return result
        
    except Exception as e:
        logger.error(f"Error in single eyeshot screenshot: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/threats/{threat_id}/screenshots/on-demand", response_model=dict)
async def threat_screenshot_on_demand(
    threat_id: int,
    urls: List[str],
    db: Session = Depends(get_db)
):
    """
    Take on-demand screenshots for threat URLs
    """
    try:
        # Check if threat exists
        threat = db.query(ReputationalThreatModel).filter(ReputationalThreatModel.id == threat_id).first()
        if not threat:
            raise HTTPException(status_code=404, detail="Threat not found")
        
        # Take screenshots
        result = eyeshot_service.threat_screenshot_on_demand(urls, str(threat_id))
        
        # Save successful screenshots to database
        for screenshot_result in result.get("results", []):
            if screenshot_result.get("success"):
                db_screenshot = ScreenshotModel(
                    threat_id=threat_id,
                    url=screenshot_result["url"],
                    filename=screenshot_result["filename"],
                    file_path=screenshot_result["screenshot_path"],
                    page_title=screenshot_result.get("title", ""),
                    status_code=screenshot_result.get("status_code", 0),
                    file_size=os.path.getsize(screenshot_result["screenshot_path"]) if os.path.exists(screenshot_result["screenshot_path"]) else 0
                )
                db.add(db_screenshot)
        
        db.commit()
        
        return result
        
    except Exception as e:
        logger.error(f"Error in threat on-demand screenshots: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/threats/{threat_id}/screenshots/schedule", response_model=dict)
async def schedule_threat_monitoring(
    threat_id: int,
    urls: List[str],
    interval_minutes: int = Query(..., description="Screenshot interval in minutes"),
    db: Session = Depends(get_db)
):
    """
    Schedule periodic screenshots for threat monitoring
    """
    try:
        # Check if threat exists
        threat = db.query(ReputationalThreatModel).filter(ReputationalThreatModel.id == threat_id).first()
        if not threat:
            raise HTTPException(status_code=404, detail="Threat not found")
        
        # Schedule monitoring
        schedule_id = eyeshot_service.schedule_threat_monitoring(
            threat_urls=urls,
            interval_minutes=interval_minutes,
            threat_id=str(threat_id)
        )
        
        # Save scheduled task to database
        db_task = ScheduledTaskModel(
            threat_id=threat_id,
            task_type="threat_monitoring",
            schedule_id=schedule_id,
            interval_minutes=interval_minutes,
            is_active=True
        )
        db.add(db_task)
        db.commit()
        
        return {
            "message": "Threat monitoring scheduled successfully",
            "schedule_id": schedule_id,
            "threat_id": threat_id,
            "interval_minutes": interval_minutes,
            "urls_count": len(urls)
        }
        
    except Exception as e:
        logger.error(f"Error scheduling threat monitoring: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/protected-profiles/{profile_id}/screenshots/on-demand", response_model=dict)
async def protected_profile_screenshot_on_demand(
    profile_id: int,
    urls: List[str],
    db: Session = Depends(get_db)
):
    """
    Take on-demand screenshots for protected profile URLs
    """
    try:
        # Check if protected profile exists
        protected_profile = db.query(ProtectedProfileModel).filter(ProtectedProfileModel.id == profile_id).first()
        if not protected_profile:
            raise HTTPException(status_code=404, detail="Protected profile not found")
        
        # Take screenshots with optimized settings for social media
        result = eyeshot_service.bulk_screenshot_eyeshot(
            urls=urls,
            threads=3,  # Conservative for social media
            include_codes="2xx,3xx,4xx",  # Include most responses
            exclude_codes="5xx",  # Exclude server errors
            collect_info=True,
            verbose=True
        )
        
        # Save successful screenshots to database
        for screenshot_result in result.get("results", []):
            if screenshot_result.get("success"):
                db_screenshot = ScreenshotModel(
                    protected_profile_id=profile_id,
                    url=screenshot_result["url"],
                    filename=screenshot_result["filename"],
                    file_path=screenshot_result["screenshot_path"],
                    page_title=screenshot_result.get("title", ""),
                    status_code=screenshot_result.get("status_code", 0),
                    file_size=os.path.getsize(screenshot_result["screenshot_path"]) if os.path.exists(screenshot_result["screenshot_path"]) else 0
                )
                db.add(db_screenshot)
        
        db.commit()
        
        return result
        
    except Exception as e:
        logger.error(f"Error in protected profile on-demand screenshots: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/protected-profiles/{profile_id}/screenshots/schedule", response_model=dict)
async def schedule_protected_profile_monitoring(
    profile_id: int,
    urls: List[str],
    interval_minutes: int = Query(..., description="Screenshot interval in minutes"),
    db: Session = Depends(get_db)
):
    """
    Schedule periodic screenshots for protected profile monitoring
    """
    try:
        # Check if protected profile exists
        protected_profile = db.query(ProtectedProfileModel).filter(ProtectedProfileModel.id == profile_id).first()
        if not protected_profile:
            raise HTTPException(status_code=404, detail="Protected profile not found")
        
        # Schedule monitoring using generic schedule method
        schedule_id = eyeshot_service.schedule_screenshot(
            url=urls[0] if urls else "",  # Use first URL as primary
            interval_minutes=interval_minutes,
            identifier=f"protected_profile_{profile_id}"
        )
        
        # Save scheduled task to database
        db_task = ScheduledTaskModel(
            protected_profile_id=profile_id,
            task_type="profile_monitoring",
            schedule_id=schedule_id,
            interval_minutes=interval_minutes,
            is_active=True
        )
        db.add(db_task)
        db.commit()
        
        return {
            "message": "Protected profile monitoring scheduled successfully",
            "schedule_id": schedule_id,
            "profile_id": profile_id,
            "interval_minutes": interval_minutes,
            "urls_count": len(urls)
        }
        
    except Exception as e:
        logger.error(f"Error scheduling protected profile monitoring: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/screenshots/schedules", response_model=dict)
async def get_active_schedules():
    """
    Get information about active scheduled screenshot tasks
    """
    try:
        schedules = eyeshot_service.get_active_schedules()
        return {
            "active_schedules": schedules,
            "total_count": len(schedules)
        }
    except Exception as e:
        logger.error(f"Error getting active schedules: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/screenshots/schedules/{schedule_id}", response_model=dict)
async def stop_scheduled_screenshot(
    schedule_id: str,
    db: Session = Depends(get_db)
):
    """
    Stop a scheduled screenshot task
    """
    try:
        # Stop the service schedule
        success = eyeshot_service.stop_scheduled_screenshot(schedule_id)
        
        if success:
            # Update database record
            db_task = db.query(ScheduledTaskModel).filter(ScheduledTaskModel.schedule_id == schedule_id).first()
            if db_task:
                db_task.is_active = False
                db.commit()
            
            return {
                "message": "Scheduled screenshot stopped successfully",
                "schedule_id": schedule_id
            }
        else:
            raise HTTPException(status_code=404, detail="Schedule not found")
            
    except Exception as e:
        logger.error(f"Error stopping scheduled screenshot: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/screenshots/configure", response_model=dict)
async def configure_eyeshot_service(
    request_timeout: int = Query(60, description="Request timeout in seconds"),
    page_load_timeout: int = Query(90, description="Page load timeout in seconds"),
    max_retries: int = Query(3, description="Maximum retry attempts")
):
    """
    Configure eyeshot service settings
    """
    try:
        eyeshot_service.configure_timeouts(request_timeout, page_load_timeout)
        eyeshot_service.configure_retries(max_retries)
        
        return {
            "message": "Eyeshot service configured successfully",
            "settings": {
                "request_timeout": request_timeout,
                "page_load_timeout": page_load_timeout,
                "max_retries": max_retries
            }
        }
    except Exception as e:
        logger.error(f"Error configuring eyeshot service: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/screenshots/cleanup", response_model=dict)
async def cleanup_old_screenshots(
    days_old: int = Query(30, description="Delete screenshots older than this many days")
):
    """
    Clean up old screenshot files
    """
    try:
        cleaned_count = eyeshot_service.cleanup_old_screenshots(days_old)
        
        return {
            "message": f"Cleanup completed successfully",
            "files_deleted": cleaned_count,
            "days_old": days_old
        }
    except Exception as e:
        logger.error(f"Error cleaning up screenshots: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# State Capture Endpoints - Complete Evidence Collection

from .screenshot_service import state_capture_service, web_clone_service

@app.post("/api/state-capture/capture", response_model=dict)
async def capture_complete_state(
    request: dict,
    db: Session = Depends(get_db)
):
    """
    Capture complete state of a website (screenshot + web clone)
    """
    try:
        url = request.get("url")
        capture_type = request.get("capture_type", "both")  # screenshot, clone, both
        threat_id = request.get("threat_id")
        profile_id = request.get("profile_id")
        
        if not url:
            raise HTTPException(status_code=400, detail="URL is required")
        
        # Capture state
        result = state_capture_service.capture_complete_state(
            url=url,
            capture_type=capture_type,
            threat_id=threat_id,
            profile_id=profile_id
        )
        
        # Debug logging
        logger.info(f"State capture result type: {type(result)}")
        logger.info(f"State capture result: {result}")
        
        # Save to database if successful
        if result and result.get("success"):
            # Save screenshot to database if exists
            screenshot_id = None
            if result.get("screenshot", {}).get("success"):
                screenshot_data = result["screenshot"]
                db_screenshot = ScreenshotModel(
                    threat_id=threat_id,
                    protected_profile_id=profile_id,
                    url=url,
                    filename=screenshot_data.get("filename", ""),
                    file_path=screenshot_data.get("screenshot_path", ""),
                    page_title=screenshot_data.get("title", ""),
                    status_code=screenshot_data.get("status_code", 0),
                    file_size=os.path.getsize(screenshot_data["screenshot_path"]) if screenshot_data.get("screenshot_path") and os.path.exists(screenshot_data["screenshot_path"]) else 0
                )
                db.add(db_screenshot)
                db.flush()
                screenshot_id = db_screenshot.id
            
            # Save web clone to database if exists
            web_clone_id = None
            web_clone_result = result.get("web_clone")
            if web_clone_result and web_clone_result.get("success"):
                clone_data = result["web_clone"]
                db_clone = WebCloneModel(
                    clone_name=clone_data["clone_name"],
                    original_url=url,
                    clone_dir=clone_data["clone_dir"],
                    zip_file=clone_data.get("zip_file"),
                    title=clone_data.get("metadata", {}).get("title", ""),
                    description=clone_data.get("metadata", {}).get("description", ""),
                    status_code=clone_data.get("metadata", {}).get("status_code", 0),
                    files_downloaded=clone_data.get("files_downloaded", 0),
                    total_size=clone_data.get("total_size", 0),
                    zip_size=clone_data.get("zip_size", 0),
                    threat_id=threat_id,
                    protected_profile_id=profile_id
                )
                db.add(db_clone)
                db.flush()
                web_clone_id = db_clone.id
            
            # Save state capture record
            db_state_capture = StateCaptureModel(
                capture_id=result["capture_id"],
                url=url,
                capture_type=capture_type,
                success="true" if result["success"] else "false",
                errors=json.dumps(result.get("errors", [])),
                screenshot_id=screenshot_id,
                web_clone_id=web_clone_id,
                threat_id=threat_id,
                protected_profile_id=profile_id
            )
            db.add(db_state_capture)
            
            # Save to evidence timeline
            try:
                screenshot_data = result.get("screenshot") or {}
                web_clone_data = result.get("web_clone") or {}
                web_clone_metadata = web_clone_data.get("metadata", {}) if web_clone_data else {}
                
                # Add database IDs to the data for frontend access
                if screenshot_id and screenshot_data:
                    screenshot_data["id"] = screenshot_id
                if web_clone_id and web_clone_data:
                    web_clone_data["id"] = web_clone_id
            except Exception as e:
                logger.error(f"Error processing evidence timeline data: {e}")
                logger.error(f"Result type: {type(result)}")
                logger.error(f"Result content: {result}")
                screenshot_data = {}
                web_clone_data = {}
                web_clone_metadata = {}
            
            db_evidence = EvidenceTimelineModel(
                evidence_id=result["capture_id"],
                evidence_type="state_capture",
                url=url,
                title=screenshot_data.get("title") or web_clone_metadata.get("title", ""),
                description=web_clone_metadata.get("description", ""),
                status_code=screenshot_data.get("status_code") or web_clone_metadata.get("status_code", 0),
                file_size=(screenshot_data.get("file_size", 0) or 0) + (web_clone_data.get("total_size", 0) or 0),
                threat_id=threat_id,
                protected_profile_id=profile_id
            )
            db.add(db_evidence)
            
            db.commit()
            
            # Update evidence metadata with database IDs
            state_capture_service.update_evidence_metadata(
                capture_id=result["capture_id"],
                screenshot_id=screenshot_id,
                web_clone_id=web_clone_id
            )
        
        return result
        
    except Exception as e:
        logger.error(f"Error in state capture: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/threats/{threat_id}/state-capture", response_model=dict)
async def threat_state_capture(
    threat_id: int,
    request: dict,
    db: Session = Depends(get_db)
):
    """
    Capture complete state for a threat - Simplified version
    """
    try:
        # Check if threat exists
        threat = db.query(ReputationalThreatModel).filter(ReputationalThreatModel.id == threat_id).first()
        if not threat:
            raise HTTPException(status_code=404, detail="Threat not found")
        
        url = request.get("url")
        capture_type = request.get("capture_type", "both")
        
        if not url:
            raise HTTPException(status_code=400, detail="URL is required")
        
        # Generate capture ID
        import uuid
        from datetime import datetime
        capture_id = f"{uuid.uuid4().hex[:8]}_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        
        # Try to capture using the service
        try:
            result = state_capture_service.capture_complete_state(
                url=url,
                capture_type=capture_type,
                threat_id=threat_id,
                profile_id=None
            )
            
            # Return the result with additional metadata
            return {
                "capture_id": capture_id,
                "url": url,
                "timestamp": datetime.now().isoformat(),
                "capture_type": capture_type,
                "success": result.get("success", False),
                "errors": result.get("errors", []),
                "screenshot": result.get("screenshot"),
                "web_clone": result.get("web_clone"),
                "threat_id": threat_id,
                "profile_id": None
            }
            
        except Exception as service_error:
            logger.error(f"Service capture failed: {service_error}")
            
            # Return a basic error response instead of failing completely
            return {
                "capture_id": capture_id,
                "url": url,
                "timestamp": datetime.now().isoformat(),
                "capture_type": capture_type,
                "success": False,
                "errors": [f"Capture service error: {str(service_error)}"],
                "screenshot": None,
                "web_clone": None,
                "threat_id": threat_id,
                "profile_id": None
            }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in threat state capture: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/protected-profiles/{profile_id}/state-capture", response_model=dict)
async def protected_profile_state_capture(
    profile_id: int,
    request: dict,
    db: Session = Depends(get_db)
):
    """
    Capture complete state for a protected profile
    """
    try:
        # Check if protected profile exists
        protected_profile = db.query(ProtectedProfileModel).filter(ProtectedProfileModel.id == profile_id).first()
        if not protected_profile:
            raise HTTPException(status_code=404, detail="Protected profile not found")
        
        url = request.get("url")
        capture_type = request.get("capture_type", "both")
        
        if not url:
            raise HTTPException(status_code=400, detail="URL is required")
        
        # Use the main capture endpoint
        capture_request = {
            "url": url,
            "capture_type": capture_type,
            "profile_id": profile_id
        }
        
        return await capture_complete_state(capture_request, db)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in protected profile state capture: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/evidence-timeline", response_model=dict)
async def get_evidence_timeline(
    threat_id: Optional[int] = Query(None, description="Filter by threat ID"),
    profile_id: Optional[int] = Query(None, description="Filter by profile ID"),
    url: Optional[str] = Query(None, description="Filter by URL"),
    days_back: int = Query(30, description="Days to look back"),
    limit: int = Query(100, description="Maximum number of results"),
    offset: int = Query(0, description="Offset for pagination")
):
    """
    Get evidence timeline with filtering and pagination
    """
    try:
        timeline = state_capture_service.get_evidence_timeline(
            threat_id=threat_id,
            profile_id=profile_id,
            url=url,
            days_back=days_back
        )
        
        # Apply pagination
        total_count = len(timeline)
        paginated_timeline = timeline[offset:offset + limit]
        
        return {
            "timeline": paginated_timeline,
            "total_count": total_count,
            "limit": limit,
            "offset": offset,
            "filters_applied": {
                "threat_id": threat_id,
                "profile_id": profile_id,
                "url": url,
                "days_back": days_back
            }
        }
        
    except Exception as e:
        logger.error(f"Error getting evidence timeline: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/evidence-timeline/{capture_id}", response_model=dict)
async def delete_evidence(
    capture_id: str,
    db: Session = Depends(get_db)
):
    """
    Delete evidence from timeline (soft delete with cleanup)
    """
    try:
        logger.info(f"Attempting to delete evidence with capture_id: {capture_id}")
        
        deleted_items = {
            "service_deleted": False,
            "db_records_found": False,
            "files_cleaned": False
        }
        
        # Try to delete from service first (handles file cleanup)
        try:
            service_success = state_capture_service.delete_evidence(capture_id)
            if service_success:
                logger.info(f"Service successfully deleted evidence files for {capture_id}")
                deleted_items["service_deleted"] = True
                deleted_items["files_cleaned"] = True
            else:
                logger.warning(f"Service could not find evidence files for {capture_id}, continuing with database cleanup")
        except Exception as e:
            logger.warning(f"Service delete failed for {capture_id}: {e}, continuing with database cleanup")
        
        # Try to delete from database records
        try:
            # Mark state capture as deleted
            db_state_capture = db.query(StateCaptureModel).filter(StateCaptureModel.capture_id == capture_id).first()
            if db_state_capture:
                logger.info(f"Found and deleting state capture record for {capture_id}")
                db.delete(db_state_capture)
                deleted_items["db_records_found"] = True
            
            # Mark evidence timeline as deleted
            db_evidence = db.query(EvidenceTimelineModel).filter(EvidenceTimelineModel.evidence_id == capture_id).first()
            if db_evidence:
                logger.info(f"Found and marking evidence timeline as deleted for {capture_id}")
                db_evidence.is_active = "false"
                db_evidence.deleted_at = datetime.now()
                deleted_items["db_records_found"] = True
            
            # Also try to delete related result status records
            result_status = db.query(ResultStatusModel).filter(
                ResultStatusModel.result_id.like(f"%{capture_id}%")
            ).first()
            if result_status:
                logger.info(f"Found and deleting result status record for {capture_id}")
                db.delete(result_status)
                deleted_items["db_records_found"] = True
            
            # Commit database changes if any were made
            if deleted_items["db_records_found"]:
                db.commit()
                logger.info(f"Database records updated for {capture_id}")
                
        except Exception as db_error:
            logger.error(f"Database cleanup failed for {capture_id}: {db_error}")
            db.rollback()
        
        # Consider successful if we deleted anything OR if we tried (handles cases where evidence exists only in files)
        success = any(deleted_items.values()) or deleted_items["service_deleted"] is not None
        
        if success:
            return {
                "message": "Evidence deleted successfully",
                "capture_id": capture_id,
                **deleted_items
            }
        else:
            # Return success even if nothing was found (prevents UI errors)
            return {
                "message": "Evidence not found or already deleted",
                "capture_id": capture_id,
                **deleted_items
            }
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting evidence {capture_id}: {e}")
        # Return success to prevent UI errors
        return {
            "message": "Evidence deletion completed (with warnings)",
            "capture_id": capture_id,
            "error": str(e),
            "service_deleted": False,
            "db_records_found": False
        }


@app.get("/api/evidence-timeline/stats", response_model=dict)
async def get_evidence_stats(db: Session = Depends(get_db)):
    """
    Get statistics about evidence collection
    """
    try:
        # Try to get stats from service, fallback to basic stats if it fails
        try:
            stats = state_capture_service.get_evidence_stats()
            return stats
        except Exception as service_error:
            logger.warning(f"Service stats failed, using fallback: {service_error}")
            
            # Fallback: basic stats from database
            total_captures = db.query(StateCaptureModel).count()
            successful_captures = db.query(StateCaptureModel).filter(StateCaptureModel.success == "true").count()
            
            return {
                "total_captures": total_captures,
                "successful_captures": successful_captures,
                "screenshot_captures": 0,
                "clone_captures": 0,
                "total_storage_bytes": 0,
                "total_storage_formatted": "0 MB"
            }
        
    except Exception as e:
        logger.error(f"Error getting evidence stats: {e}")
        # Return empty stats instead of failing
        return {
            "total_captures": 0,
            "successful_captures": 0,
            "screenshot_captures": 0,
            "clone_captures": 0,
            "total_storage_bytes": 0,
            "total_storage_formatted": "0 MB"
        }


@app.get("/api/web-clones", response_model=dict)
async def list_web_clones():
    """
    List all web clones
    """
    try:
        clones = web_clone_service.list_clones()
        return {
            "clones": clones,
            "total_count": len(clones)
        }
        
    except Exception as e:
        logger.error(f"Error listing web clones: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/web-clones/{clone_name}", response_model=dict)
async def get_web_clone_info(clone_name: str):
    """
    Get information about a specific web clone
    """
    try:
        clone_info = web_clone_service.get_clone_info(clone_name)
        
        if not clone_info:
            raise HTTPException(status_code=404, detail="Web clone not found")
        
        return clone_info
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting web clone info: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/web-clones/{clone_name}", response_model=dict)
async def delete_web_clone(
    clone_name: str,
    db: Session = Depends(get_db)
):
    """
    Delete a web clone
    """
    try:
        success = web_clone_service.delete_clone(clone_name)
        
        if success:
            # Update database
            db_clone = db.query(WebCloneModel).filter(WebCloneModel.clone_name == clone_name).first()
            if db_clone:
                db.delete(db_clone)
                db.commit()
            
            return {
                "message": "Web clone deleted successfully",
                "clone_name": clone_name
            }
        else:
            raise HTTPException(status_code=404, detail="Web clone not found")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting web clone: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/web-clones/{clone_name}/download")
async def download_web_clone(clone_name: str):
    """
    Download web clone as ZIP file
    """
    try:
        clone_info = web_clone_service.get_clone_info(clone_name)
        
        if not clone_info:
            raise HTTPException(status_code=404, detail="Web clone not found")
        
        zip_file_path = f"{web_clone_service.clones_dir}/{clone_name}.zip"
        
        if not os.path.exists(zip_file_path):
            raise HTTPException(status_code=404, detail="ZIP file not found")
        
        from fastapi.responses import FileResponse
        
        return FileResponse(
            path=zip_file_path,
            filename=f"{clone_name}.zip",
            media_type="application/zip"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error downloading web clone: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/web-clones/{clone_name}/view/{file_path:path}")
async def view_cloned_file(clone_name: str, file_path: str):
    """
    View a file from a web clone
    """
    try:
        clone_dir = os.path.join(web_clone_service.clones_dir, clone_name)
        full_file_path = os.path.join(clone_dir, file_path)
        
        # Security check - ensure file is within clone directory
        if not os.path.abspath(full_file_path).startswith(os.path.abspath(clone_dir)):
            raise HTTPException(status_code=403, detail="Access denied")
        
        if not os.path.exists(full_file_path):
            raise HTTPException(status_code=404, detail="File not found")
        
        # Determine content type
        content_type = mimetypes.guess_type(full_file_path)[0] or "text/plain"
        
        from fastapi.responses import FileResponse
        
        return FileResponse(
            path=full_file_path,
            media_type=content_type
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error viewing cloned file: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/evidence-timeline/cleanup", response_model=dict)
async def cleanup_old_evidence(
    days_old: int = Query(30, description="Delete evidence older than this many days"),
    db: Session = Depends(get_db)
):
    """
    Clean up old evidence files and records
    """
    try:
        from datetime import datetime, timedelta
        
        # Cleanup screenshots
        screenshots_cleaned = eyeshot_service.cleanup_old_screenshots(days_old)
        
        # Cleanup web clones
        clones_cleaned = web_clone_service.cleanup_old_clones(days_old)
        
        # Update database records
        cutoff_date = datetime.now() - timedelta(days=days_old)
        
        # Mark old evidence as deleted
        old_evidence = db.query(EvidenceTimelineModel).filter(
            EvidenceTimelineModel.created_at < cutoff_date,
            EvidenceTimelineModel.is_active == "true"
        ).all()
        
        for evidence in old_evidence:
            evidence.is_active = "false"
            evidence.deleted_at = func.now()
        
        db.commit()
        
        return {
            "message": "Evidence cleanup completed",
            "screenshots_cleaned": screenshots_cleaned,
            "clones_cleaned": clones_cleaned,
            "evidence_records_marked": len(old_evidence),
            "days_old": days_old
        }
        
    except Exception as e:
        logger.error(f"Error cleaning up evidence: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/evidence-timeline/clean", response_model=dict)
async def clean_all_evidence():
    """
    Clean all evidence (screenshots and web clones)
    """
    try:
        logger.info("Starting cleanup of all evidence")
        
        # Use the service to clean all evidence
        result = state_capture_service.clean_all_evidence()
        
        if result.get("success"):
            return {
                "message": result.get("message", "All evidence cleaned successfully"),
                "total_items": result.get("total_items", 0),
                "deleted_screenshots": result.get("deleted_screenshots", 0),
                "deleted_clones": result.get("deleted_clones", 0),
                "deleted_files": result.get("deleted_files", 0),
                "success": True
            }
        else:
            raise HTTPException(status_code=500, detail=result.get("error", "Failed to clean evidence"))
        
    except Exception as e:
        logger.error(f"Error cleaning all evidence: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/evidence-timeline/screenshots", response_model=dict)
async def get_all_screenshots():
    """
    Get all screenshot images from evidence timeline
    """
    try:
        logger.info("Getting all screenshot images")
        
        # Get evidence timeline
        timeline = state_capture_service.get_evidence_timeline(days_back=365)
        
        screenshots = []
        for evidence in timeline:
            if evidence.get('screenshot') and evidence['screenshot'].get('screenshot_path'):
                screenshot_info = {
                    "capture_id": evidence.get('capture_id'),
                    "url": evidence.get('url'),
                    "timestamp": evidence.get('timestamp'),
                    "screenshot_path": evidence['screenshot']['screenshot_path'],
                    "filename": evidence['screenshot'].get('filename', 'screenshot.png'),
                    "title": evidence['screenshot'].get('title', 'Screenshot'),
                    "success": evidence['screenshot'].get('success', False),
                    "file_size": evidence['screenshot'].get('content_length', 0)
                }
                screenshots.append(screenshot_info)
        
        return {
            "screenshots": screenshots,
            "total_count": len(screenshots),
            "message": f"Found {len(screenshots)} screenshot images"
        }
        
    except Exception as e:
        logger.error(f"Error getting screenshot images: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/evidence-timeline/screenshots/{capture_id}")
async def get_evidence_screenshot_file(capture_id: str):
    """
    Get evidence screenshot file by capture_id
    """
    try:
        logger.info(f"Getting evidence screenshot file for capture_id: {capture_id}")
        
        # Get evidence timeline to find the screenshot
        timeline = state_capture_service.get_evidence_timeline(days_back=365)
        
        for evidence in timeline:
            if evidence.get('capture_id') == capture_id and evidence.get('screenshot') and evidence['screenshot'].get('screenshot_path'):
                screenshot_path = evidence['screenshot']['screenshot_path']
                
                if os.path.exists(screenshot_path):
                    return FileResponse(
                        path=screenshot_path,
                        filename=evidence['screenshot'].get('filename', 'screenshot.png'),
                        media_type="image/png"
                    )
                else:
                    logger.warning(f"Screenshot file not found: {screenshot_path}")
                    raise HTTPException(status_code=404, detail="Screenshot file not found")
        
        logger.warning(f"Evidence with capture_id {capture_id} not found")
        raise HTTPException(status_code=404, detail="Evidence not found")
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting evidence screenshot file: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/evidence-timeline/sync", response_model=dict)
async def sync_evidence_files(db: Session = Depends(get_db)):
    """
    Synchronize evidence files with database records
    """
    try:
        from .sync_evidence import sync_evidence_files_to_db, cleanup_orphaned_db_records
        
        # Sync files to database
        sync_result = sync_evidence_files_to_db()
        
        # Clean up orphaned records
        cleanup_result = cleanup_orphaned_db_records()
        
        return {
            "message": "Evidence synchronization completed",
            "sync_result": sync_result,
            "cleanup_result": cleanup_result
        }
        
    except Exception as e:
        logger.error(f"Error syncing evidence files: {e}")
        raise HTTPException(status_code=500, detail=str(e))