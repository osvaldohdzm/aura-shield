"""
Document management endpoints for profiles
Handles upload, retrieval, update, and deletion of documents
"""

import os
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from sqlalchemy import and_

from ..database import get_db
from ..models import Profile, ProfileDocument
from ..schemas import ProfileDocument as ProfileDocumentSchema, DocumentUploadResponse, ProfileDocumentUpdate

router = APIRouter(prefix="/api/profiles", tags=["documents"])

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

UPLOAD_DIR = "/app/uploads/documents"

def validate_document_file(file: UploadFile) -> tuple[bool, str]:
    """
    Validate uploaded document file
    Returns (is_valid, error_message)
    """
    # Check file size (50MB limit)
    if file.size and file.size > 50 * 1024 * 1024:
        return False, "File size exceeds 50MB limit"
    
    # Check MIME type
    if file.content_type not in ALLOWED_DOCUMENT_TYPES:
        allowed_types = ", ".join(ALLOWED_DOCUMENT_TYPES.keys())
        return False, f"File type not allowed. Allowed types: {allowed_types}"
    
    return True, ""

def get_file_extension(mime_type: str) -> str:
    """Get file extension from MIME type"""
    return ALLOWED_DOCUMENT_TYPES.get(mime_type, "")

@router.post("/{profile_id}/documents/", response_model=DocumentUploadResponse)
async def upload_document(
    profile_id: int,
    file: UploadFile = File(...),
    document_type: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    tags: Optional[str] = Form(None),
    db: Session = Depends(get_db)
):
    """
    Upload a new document for a profile
    """
    # Verify profile exists
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Validate file
    is_valid, error_message = validate_document_file(file)
    if not is_valid:
        raise HTTPException(status_code=400, detail=error_message)
    
    try:
        # Create upload directory if it doesn't exist
        os.makedirs(UPLOAD_DIR, exist_ok=True)
        
        # Generate unique filename
        file_extension = get_file_extension(file.content_type)
        unique_filename = f"profile_{profile_id}_doc_{uuid.uuid4()}{file_extension}"
        file_path = os.path.join(UPLOAD_DIR, unique_filename)
        
        # Save file
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        
        # Create database record
        db_document = ProfileDocument(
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
        
        return DocumentUploadResponse(
            message="Document uploaded successfully",
            document=ProfileDocumentSchema.from_orm(db_document)
        )
        
    except Exception as e:
        # Clean up file if database operation fails
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=500, detail=f"Failed to upload document: {str(e)}")

@router.get("/{profile_id}/documents/", response_model=List[ProfileDocumentSchema])
def get_profile_documents(
    profile_id: int,
    document_type: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Get all documents for a profile, optionally filtered by document type
    """
    # Verify profile exists
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Build query
    query = db.query(ProfileDocument).filter(ProfileDocument.profile_id == profile_id)
    
    if document_type:
        query = query.filter(ProfileDocument.document_type == document_type)
    
    documents = query.order_by(ProfileDocument.created_at.desc()).all()
    
    return [ProfileDocumentSchema.from_orm(doc) for doc in documents]

@router.get("/{profile_id}/documents/{document_id}")
def get_document_file(
    profile_id: int,
    document_id: int,
    db: Session = Depends(get_db)
):
    """
    Download a document file
    """
    # Verify document exists and belongs to profile
    document = db.query(ProfileDocument).filter(
        and_(
            ProfileDocument.id == document_id,
            ProfileDocument.profile_id == profile_id
        )
    ).first()
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check if file exists
    if not os.path.exists(document.file_path):
        raise HTTPException(status_code=404, detail="Document file not found on disk")
    
    return FileResponse(
        path=document.file_path,
        filename=document.filename,
        media_type=document.mime_type
    )

@router.put("/{profile_id}/documents/{document_id}", response_model=ProfileDocumentSchema)
def update_document(
    profile_id: int,
    document_id: int,
    document_update: ProfileDocumentUpdate,
    db: Session = Depends(get_db)
):
    """
    Update document metadata
    """
    # Verify document exists and belongs to profile
    document = db.query(ProfileDocument).filter(
        and_(
            ProfileDocument.id == document_id,
            ProfileDocument.profile_id == profile_id
        )
    ).first()
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Update fields
    update_data = document_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(document, field, value)
    
    db.commit()
    db.refresh(document)
    
    return ProfileDocumentSchema.from_orm(document)

@router.delete("/{profile_id}/documents/{document_id}")
def delete_document(
    profile_id: int,
    document_id: int,
    db: Session = Depends(get_db)
):
    """
    Delete a document
    """
    # Verify document exists and belongs to profile
    document = db.query(ProfileDocument).filter(
        and_(
            ProfileDocument.id == document_id,
            ProfileDocument.profile_id == profile_id
        )
    ).first()
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Delete file from disk
    if os.path.exists(document.file_path):
        try:
            os.remove(document.file_path)
        except OSError:
            pass  # File might already be deleted
    
    # Delete from database
    db.delete(document)
    db.commit()
    
    return {"message": "Document deleted successfully"}

@router.get("/{profile_id}/documents/types/")
def get_document_types(
    profile_id: int,
    db: Session = Depends(get_db)
):
    """
    Get all document types used by a profile
    """
    # Verify profile exists
    profile = db.query(Profile).filter(Profile.id == profile_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Get distinct document types
    types = db.query(ProfileDocument.document_type).filter(
        and_(
            ProfileDocument.profile_id == profile_id,
            ProfileDocument.document_type.isnot(None)
        )
    ).distinct().all()
    
    return {"document_types": [t[0] for t in types if t[0]]}