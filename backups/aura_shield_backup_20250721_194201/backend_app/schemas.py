"""
Pydantic schemas for request/response validation in Aura Shield API
"""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field, validator, HttpUrl

class ProfileBase(BaseModel):
    """Base schema with common profile fields"""
    full_name: str = Field(..., min_length=1, max_length=255, description="Full name of the persona")
    main_email: EmailStr = Field(..., description="Primary email address (must be unique)")
    password: str = Field(..., min_length=1, max_length=255, description="Password (plain text for MVP)")
    category: str = Field(default="Infiltered", description="Profile category")
    phone_number: Optional[str] = Field(None, max_length=50, description="Primary phone number")
    address: Optional[str] = Field(None, description="Physical address")
    geo_coordinates: Optional[str] = Field(None, max_length=100, description="Geographic coordinates")
    facebook_link: Optional[str] = Field(None, max_length=255, description="Facebook profile URL")
    twitter_link: Optional[str] = Field(None, max_length=255, description="Twitter profile URL")
    instagram_link: Optional[str] = Field(None, max_length=255, description="Instagram profile URL")
    date_of_birth: Optional[str] = Field(None, max_length=20, description="Date of birth")
    username: Optional[str] = Field(None, max_length=100, description="Generic username")
    user_agent: Optional[str] = Field(None, description="Browser user agent string")
    financial_data: Optional[str] = Field(None, description="Financial information as JSON string")
    employment_data: Optional[str] = Field(None, description="Employment information as JSON string")
    physical_data: Optional[str] = Field(None, description="Physical characteristics as JSON string")
    misc_data: Optional[str] = Field(None, description="Miscellaneous data as JSON string")
    associated_services: Optional[str] = Field(None, description="Associated services as JSON string")

    @validator('category')
    def validate_category(cls, v):
        """Validate that category is one of the allowed values"""
        allowed_categories = ["Infiltered", "Impostor", "Archived"]
        if v not in allowed_categories:
            raise ValueError(f'Category must be one of: {", ".join(allowed_categories)}')
        return v

    @validator('financial_data', 'employment_data', 'physical_data', 'misc_data', 'associated_services')
    def validate_json_fields(cls, v):
        """Validate JSON fields - basic validation for MVP"""
        if v is not None and v.strip():
            # For MVP, we just check it's not empty if provided
            # Post-MVP: Add proper JSON validation
            return v.strip()
        return v

class ProfileCreate(ProfileBase):
    """Schema for creating a new profile"""
    pass

class ProfileUpdate(BaseModel):
    """Schema for updating an existing profile - all fields optional"""
    full_name: Optional[str] = Field(None, min_length=1, max_length=255)
    main_email: Optional[EmailStr] = Field(None)
    password: Optional[str] = Field(None, min_length=1, max_length=255)
    category: Optional[str] = Field(None)
    phone_number: Optional[str] = Field(None, max_length=50)
    address: Optional[str] = Field(None)
    geo_coordinates: Optional[str] = Field(None, max_length=100)
    facebook_link: Optional[str] = Field(None, max_length=255)
    twitter_link: Optional[str] = Field(None, max_length=255)
    instagram_link: Optional[str] = Field(None, max_length=255)
    date_of_birth: Optional[str] = Field(None, max_length=20)
    username: Optional[str] = Field(None, max_length=100)
    user_agent: Optional[str] = Field(None)
    financial_data: Optional[str] = Field(None)
    employment_data: Optional[str] = Field(None)
    physical_data: Optional[str] = Field(None)
    misc_data: Optional[str] = Field(None)
    associated_services: Optional[str] = Field(None)

    @validator('category')
    def validate_category(cls, v):
        """Validate category if provided"""
        if v is not None:
            allowed_categories = ["Infiltered", "Impostor", "Archived"]
            if v not in allowed_categories:
                raise ValueError(f'Category must be one of: {", ".join(allowed_categories)}')
        return v

class Profile(ProfileBase):
    """Schema for returning profile data (includes database fields)"""
    id: int = Field(..., description="Unique profile identifier")
    cookies_path: Optional[str] = Field(None, description="Path to cookies.txt file")
    created_at: datetime = Field(..., description="Profile creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")

    class Config:
        from_attributes = True  # Allows creation from SQLAlchemy models

class CategoryUpdate(BaseModel):
    """Schema for updating profile category"""
    new_category: str = Field(..., description="New category for the profile")

    @validator('new_category')
    def validate_new_category(cls, v):
        """Validate that new category is allowed"""
        allowed_categories = ["Infiltered", "Impostor", "Archived"]
        if v not in allowed_categories:
            raise ValueError(f'Category must be one of: {", ".join(allowed_categories)}')
        return v

class ProfileList(BaseModel):
    """Schema for profile list responses"""
    profiles: list[Profile] = Field(..., description="List of profiles")
    total: int = Field(..., description="Total number of profiles")
    category_filter: Optional[str] = Field(None, description="Applied category filter")

class FileUploadResponse(BaseModel):
    """Schema for file upload responses"""
    message: str = Field(..., description="Upload status message")
    filename: str = Field(..., description="Uploaded filename")
    file_path: str = Field(..., description="File storage path")
    profile_id: int = Field(..., description="Associated profile ID")

class ErrorResponse(BaseModel):
    """Schema for error responses"""
    detail: str = Field(..., description="Error message")
    error_type: Optional[str] = Field(None, description="Type of error")

class SuccessResponse(BaseModel):
    """Schema for success responses"""
    message: str = Field(..., description="Success message")
    data: Optional[dict] = Field(None, description="Additional response data")

# Credentials schemas
class CredentialBase(BaseModel):
    """Base schema for profile credentials"""
    platform: str = Field(..., description="Social media platform (e.g., facebook, twitter, instagram)")
    username: str = Field(..., description="Username/email for the platform")
    password: str = Field(..., description="Password for the platform")
    notes: Optional[str] = Field(None, description="Additional notes about the credentials")

    @validator('platform')
    def validate_platform(cls, v):
        """Validate that platform is one of the allowed values"""
        allowed_platforms = ["facebook", "twitter", "instagram", "other"]
        if v.lower() not in allowed_platforms:
            raise ValueError(f'Platform must be one of: {", ".join(allowed_platforms)}')
        return v.lower()

class CredentialCreate(CredentialBase):
    """Schema for creating new credentials"""
    pass

class CredentialUpdate(BaseModel):
    """Schema for updating credentials"""
    username: Optional[str] = Field(None, description="Username/email for the platform")
    password: Optional[str] = Field(None, description="Password for the platform")
    notes: Optional[str] = Field(None, description="Additional notes about the credentials")

class Credential(CredentialBase):
    """Schema for returning credential data"""
    id: int = Field(..., description="Unique credential identifier")
    profile_id: int = Field(..., description="ID of the profile this credential belongs to")
    created_at: datetime = Field(..., description="Credential creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")

    class Config:
        from_attributes = True

class ProfileWithCredentials(Profile):
    """Extended profile schema that includes credentials"""
    credentials: List[Credential] = Field(default_factory=list, description="List of credentials for this profile")