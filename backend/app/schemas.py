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
    profile_image_path: Optional[str] = Field(None, description="Path to main profile image")
    profile_image_filename: Optional[str] = Field(None, description="Original filename of profile image")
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

# Image schemas
class ProfileImageBase(BaseModel):
    """Base schema for profile images"""
    filename: str = Field(..., description="Original filename of the image")
    description: Optional[str] = Field(None, description="Optional description of the image")
    is_primary: str = Field(default="false", description="Whether this is the primary profile image")

class ProfileImageCreate(ProfileImageBase):
    """Schema for creating new profile images"""
    pass

class ProfileImageUpdate(BaseModel):
    """Schema for updating profile images"""
    description: Optional[str] = Field(None, description="Optional description of the image")
    is_primary: Optional[str] = Field(None, description="Whether this is the primary profile image")

class ProfileImage(ProfileImageBase):
    """Schema for returning profile image data"""
    id: int = Field(..., description="Unique image identifier")
    profile_id: int = Field(..., description="ID of the profile this image belongs to")
    file_path: str = Field(..., description="Path to the stored image file")
    file_size: Optional[int] = Field(None, description="File size in bytes")
    mime_type: Optional[str] = Field(None, description="MIME type of the image")
    width: Optional[int] = Field(None, description="Image width in pixels")
    height: Optional[int] = Field(None, description="Image height in pixels")
    created_at: datetime = Field(..., description="Image creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")

    class Config:
        from_attributes = True

class ImageUploadResponse(BaseModel):
    """Schema for image upload responses"""
    message: str = Field(..., description="Upload status message")
    image: ProfileImage = Field(..., description="Uploaded image data")

class ProfileWithImages(Profile):
    """Extended profile schema that includes images"""
    images: List[ProfileImage] = Field(default_factory=list, description="List of images for this profile")

# Document schemas
class ProfileDocumentBase(BaseModel):
    """Base schema for profile documents"""
    filename: str = Field(..., description="Original filename of the document")
    document_type: Optional[str] = Field(None, description="Document category (resume, contract, id_document, etc.)")
    description: Optional[str] = Field(None, description="Optional description of the document")
    tags: Optional[str] = Field(None, description="Comma-separated tags for organization")

class ProfileDocumentCreate(ProfileDocumentBase):
    """Schema for creating new profile documents"""
    pass

class ProfileDocumentUpdate(BaseModel):
    """Schema for updating profile documents"""
    document_type: Optional[str] = Field(None, description="Document category")
    description: Optional[str] = Field(None, description="Optional description of the document")
    tags: Optional[str] = Field(None, description="Comma-separated tags for organization")

class ProfileDocument(ProfileDocumentBase):
    """Schema for returning profile document data"""
    id: int = Field(..., description="Unique document identifier")
    profile_id: int = Field(..., description="ID of the profile this document belongs to")
    file_path: str = Field(..., description="Path to the stored document file")
    file_size: Optional[int] = Field(None, description="File size in bytes")
    mime_type: Optional[str] = Field(None, description="MIME type of the document")
    created_at: datetime = Field(..., description="Document creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")

    class Config:
        from_attributes = True

class DocumentUploadResponse(BaseModel):
    """Schema for document upload responses"""
    message: str = Field(..., description="Upload status message")
    document: ProfileDocument = Field(..., description="Uploaded document data")

class ProfileWithDocuments(Profile):
    """Extended profile schema that includes documents"""
    documents: List[ProfileDocument] = Field(default_factory=list, description="List of documents for this profile")

# Screenshot schemas
class ScreenshotBase(BaseModel):
    """Base schema for screenshots"""
    url: str = Field(..., description="URL that was screenshotted")
    screenshot_type: str = Field(default="manual", description="Type: manual, scheduled, automatic")
    threat_id: Optional[int] = Field(None, description="ID of the threat this screenshot belongs to")
    protected_profile_id: Optional[int] = Field(None, description="ID of the protected profile this screenshot belongs to")

class ScreenshotCreate(ScreenshotBase):
    """Schema for creating new screenshots"""
    pass

class ScreenshotUpdate(BaseModel):
    """Schema for updating screenshots"""
    screenshot_type: Optional[str] = Field(None, description="Type: manual, scheduled, automatic")

class Screenshot(ScreenshotBase):
    """Schema for returning screenshot data"""
    id: int = Field(..., description="Unique screenshot identifier")
    filename: str = Field(..., description="Screenshot filename")
    file_path: str = Field(..., description="Full path to screenshot file")
    file_size: Optional[int] = Field(None, description="File size in bytes")
    page_title: Optional[str] = Field(None, description="Title of the webpage")
    page_description: Optional[str] = Field(None, description="Meta description of the webpage")
    page_keywords: Optional[str] = Field(None, description="Meta keywords of the webpage")
    status_code: Optional[int] = Field(None, description="HTTP status code when accessing the page")
    content_length: Optional[int] = Field(None, description="Length of page content")
    page_width: Optional[int] = Field(None, description="Page width in pixels")
    page_height: Optional[int] = Field(None, description="Page height in pixels")
    schedule_id: Optional[str] = Field(None, description="ID of the schedule if this is a scheduled screenshot")
    interval_minutes: Optional[int] = Field(None, description="Interval in minutes for scheduled screenshots")
    success: str = Field(default="true", description="Whether screenshot was successful")
    error_message: Optional[str] = Field(None, description="Error message if screenshot failed")
    created_at: datetime = Field(..., description="Screenshot creation timestamp")
    taken_at: datetime = Field(..., description="When the screenshot was actually taken")

    class Config:
        from_attributes = True

class ScreenshotResponse(BaseModel):
    """Schema for screenshot operation responses"""
    message: str = Field(..., description="Operation status message")
    screenshot: Optional[Screenshot] = Field(None, description="Screenshot data if successful")
    success: bool = Field(..., description="Whether the operation was successful")

# Scheduled Task schemas
class ScheduledTaskBase(BaseModel):
    """Base schema for scheduled tasks"""
    url: str = Field(..., description="URL to monitor")
    interval_minutes: int = Field(..., description="Interval in minutes")
    task_type: str = Field(default="screenshot", description="Type of scheduled task")
    enabled: str = Field(default="true", description="Whether the task is enabled")
    max_screenshots: Optional[int] = Field(None, description="Maximum number of screenshots to keep")
    threat_id: Optional[int] = Field(None, description="ID of the threat this task belongs to")
    protected_profile_id: Optional[int] = Field(None, description="ID of the protected profile this task belongs to")

class ScheduledTaskCreate(ScheduledTaskBase):
    """Schema for creating new scheduled tasks"""
    pass

class ScheduledTaskUpdate(BaseModel):
    """Schema for updating scheduled tasks"""
    url: Optional[str] = Field(None, description="URL to monitor")
    interval_minutes: Optional[int] = Field(None, description="Interval in minutes")
    enabled: Optional[str] = Field(None, description="Whether the task is enabled")
    max_screenshots: Optional[int] = Field(None, description="Maximum number of screenshots to keep")

class ScheduledTask(ScheduledTaskBase):
    """Schema for returning scheduled task data"""
    id: int = Field(..., description="Unique task identifier")
    schedule_id: Optional[str] = Field(None, description="Internal schedule ID")
    last_run: Optional[datetime] = Field(None, description="Last time the task was executed")
    next_run: Optional[datetime] = Field(None, description="Next scheduled execution time")
    run_count: int = Field(default=0, description="Number of times the task has been executed")
    last_error: Optional[str] = Field(None, description="Last error message")
    error_count: int = Field(default=0, description="Number of consecutive errors")
    created_at: datetime = Field(..., description="Task creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")

    class Config:
        from_attributes = True

# Protected Profile schemas
class ProtectedProfileBase(BaseModel):
    """Base schema for protected profiles"""
    name: str = Field(..., description="Name of the protected profile/asset")
    profile_type: str = Field(..., description="Type: social_media, company, politician, brand, etc.")
    platform: Optional[str] = Field(None, description="Platform: Facebook, Twitter, Instagram, LinkedIn, Website, etc.")
    url: Optional[str] = Field(None, description="URL of the profile/page")
    username: Optional[str] = Field(None, description="Username or handle")
    description: Optional[str] = Field(None, description="Description of what this profile represents")
    monitoring_enabled: str = Field(default="true", description="Whether monitoring is active")
    alert_level: str = Field(default="medium", description="Alert level: low, medium, high, critical")
    keywords: Optional[str] = Field(None, description="Keywords to monitor (comma-separated)")
    status: str = Field(default="active", description="Status: active, inactive, compromised, under_review")
    priority: str = Field(default="medium", description="Priority: low, medium, high, critical")
    contact_person: Optional[str] = Field(None, description="Person responsible for this profile")
    contact_email: Optional[str] = Field(None, description="Contact email")

class ProtectedProfileCreate(ProtectedProfileBase):
    """Schema for creating new protected profiles"""
    pass

class ProtectedProfileUpdate(BaseModel):
    """Schema for updating protected profiles"""
    name: Optional[str] = Field(None, description="Name of the protected profile/asset")
    profile_type: Optional[str] = Field(None, description="Type: social_media, company, politician, brand, etc.")
    platform: Optional[str] = Field(None, description="Platform: Facebook, Twitter, Instagram, LinkedIn, Website, etc.")
    url: Optional[str] = Field(None, description="URL of the profile/page")
    username: Optional[str] = Field(None, description="Username or handle")
    description: Optional[str] = Field(None, description="Description of what this profile represents")
    monitoring_enabled: Optional[str] = Field(None, description="Whether monitoring is active")
    alert_level: Optional[str] = Field(None, description="Alert level: low, medium, high, critical")
    keywords: Optional[str] = Field(None, description="Keywords to monitor (comma-separated)")
    status: Optional[str] = Field(None, description="Status: active, inactive, compromised, under_review")
    priority: Optional[str] = Field(None, description="Priority: low, medium, high, critical")
    contact_person: Optional[str] = Field(None, description="Person responsible for this profile")
    contact_email: Optional[str] = Field(None, description="Contact email")

class ProtectedProfile(ProtectedProfileBase):
    """Schema for returning protected profile data"""
    id: int = Field(..., description="Unique protected profile identifier")
    created_at: datetime = Field(..., description="Profile creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")
    last_checked: Optional[datetime] = Field(None, description="Last time this profile was checked")

    class Config:
        from_attributes = True

# Reputational Threat schemas
class ReputationalThreatBase(BaseModel):
    """Base schema for reputational threats"""
    title: str = Field(..., description="Title or brief description of the threat")
    threat_type: str = Field(..., description="Type: phishing, impersonation, defamation, fake_news, etc.")
    platform: Optional[str] = Field(None, description="Platform where the threat was found")
    url: Optional[str] = Field(None, description="URL of the threatening content")
    description: Optional[str] = Field(None, description="Detailed description of the threat")
    severity: str = Field(default="medium", description="Severity: low, medium, high, critical")
    status: str = Field(default="open", description="Status: open, investigating, resolved, false_positive")
    impact_assessment: Optional[str] = Field(None, description="Assessment of potential impact")
    action_taken: Optional[str] = Field(None, description="Actions taken to address the threat")
    reported_to_platform: str = Field(default="false", description="Whether reported to the platform")
    legal_action: str = Field(default="false", description="Whether legal action was taken")
    assigned_to: Optional[str] = Field(None, description="Person assigned to handle this threat")
    due_date: Optional[datetime] = Field(None, description="Due date for resolution")
    protected_profile_id: Optional[int] = Field(None, description="ID of the protected profile this threat affects")

class ReputationalThreatCreate(ReputationalThreatBase):
    """Schema for creating new reputational threats"""
    pass

class ReputationalThreatUpdate(BaseModel):
    """Schema for updating reputational threats"""
    title: Optional[str] = Field(None, description="Title or brief description of the threat")
    threat_type: Optional[str] = Field(None, description="Type: phishing, impersonation, defamation, fake_news, etc.")
    platform: Optional[str] = Field(None, description="Platform where the threat was found")
    url: Optional[str] = Field(None, description="URL of the threatening content")
    description: Optional[str] = Field(None, description="Detailed description of the threat")
    severity: Optional[str] = Field(None, description="Severity: low, medium, high, critical")
    status: Optional[str] = Field(None, description="Status: open, investigating, resolved, false_positive")
    impact_assessment: Optional[str] = Field(None, description="Assessment of potential impact")
    action_taken: Optional[str] = Field(None, description="Actions taken to address the threat")
    reported_to_platform: Optional[str] = Field(None, description="Whether reported to the platform")
    legal_action: Optional[str] = Field(None, description="Whether legal action was taken")
    assigned_to: Optional[str] = Field(None, description="Person assigned to handle this threat")
    due_date: Optional[datetime] = Field(None, description="Due date for resolution")
    protected_profile_id: Optional[int] = Field(None, description="ID of the protected profile this threat affects")

class ReputationalThreat(ReputationalThreatBase):
    """Schema for returning reputational threat data"""
    id: int = Field(..., description="Unique threat identifier")
    screenshot_path: Optional[str] = Field(None, description="Path to screenshot evidence")
    evidence_files: Optional[str] = Field(None, description="Paths to additional evidence files (JSON array)")
    created_at: datetime = Field(..., description="Threat creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")
    discovered_at: datetime = Field(..., description="When the threat was first discovered")
    resolved_at: Optional[datetime] = Field(None, description="When the threat was resolved")

    class Config:
        from_attributes = True


# Web Clone Schemas
class WebCloneBase(BaseModel):
    clone_name: str
    original_url: str
    title: Optional[str] = None
    description: Optional[str] = None

class WebCloneCreate(WebCloneBase):
    threat_id: Optional[int] = None
    protected_profile_id: Optional[int] = None

class WebClone(WebCloneBase):
    id: int
    clone_dir: str
    zip_file: Optional[str] = None
    status_code: Optional[int] = None
    files_downloaded: int = 0
    total_size: int = 0
    zip_size: int = 0
    threat_id: Optional[int] = None
    protected_profile_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# Result Status Schemas
class ResultStatusBase(BaseModel):
    result_id: str = Field(..., description="Unique identifier for the result")
    result_type: str = Field(..., description="Type of result: screenshot, web_clone, state_capture, etc.")
    original_status: str = Field(..., description="Original status: success, failed, error, partial")
    current_status: str = Field(..., description="Current status: success, failed, error, partial")
    manual_override: str = Field(default="false", description="Whether status was manually overridden")
    original_error: Optional[str] = Field(None, description="Original error message if any")
    current_error: Optional[str] = Field(None, description="Current error message if any")
    success_reason: Optional[str] = Field(None, description="Reason for success if manually set")
    url: Optional[str] = Field(None, description="URL associated with the result")
    operation_details: Optional[str] = Field(None, description="JSON string with operation details")
    threat_id: Optional[int] = Field(None, description="Associated threat ID")
    protected_profile_id: Optional[int] = Field(None, description="Associated protected profile ID")
    screenshot_id: Optional[int] = Field(None, description="Associated screenshot ID")
    web_clone_id: Optional[int] = Field(None, description="Associated web clone ID")
    state_capture_id: Optional[int] = Field(None, description="Associated state capture ID")
    modified_by: Optional[str] = Field(None, description="User who modified the status")
    modification_reason: Optional[str] = Field(None, description="Reason for status modification")

    @validator('original_status', 'current_status')
    def validate_status(cls, v):
        """Validate that status is one of the allowed values"""
        allowed_statuses = ["success", "failed", "error", "partial"]
        if v not in allowed_statuses:
            raise ValueError(f'Status must be one of: {", ".join(allowed_statuses)}')
        return v

    @validator('result_type')
    def validate_result_type(cls, v):
        """Validate that result type is one of the allowed values"""
        allowed_types = ["screenshot", "web_clone", "state_capture", "threat_scan", "profile_scan", "monitoring"]
        if v not in allowed_types:
            raise ValueError(f'Result type must be one of: {", ".join(allowed_types)}')
        return v

    @validator('manual_override')
    def validate_manual_override(cls, v):
        """Validate that manual_override is true or false"""
        if v not in ["true", "false"]:
            raise ValueError('manual_override must be "true" or "false"')
        return v

class ResultStatusCreate(ResultStatusBase):
    """Schema for creating new result status"""
    pass

class ResultStatusUpdate(BaseModel):
    """Schema for updating result status - focused on manual editing"""
    current_status: Optional[str] = Field(None, description="New status: success, failed, error, partial")
    current_error: Optional[str] = Field(None, description="New error message")
    success_reason: Optional[str] = Field(None, description="Reason for success if manually set")
    manual_override: Optional[str] = Field(None, description="Set to 'true' for manual override")
    modified_by: Optional[str] = Field(None, description="User making the modification")
    modification_reason: Optional[str] = Field(None, description="Reason for the modification")

    @validator('current_status')
    def validate_current_status(cls, v):
        """Validate current status if provided"""
        if v is not None:
            allowed_statuses = ["success", "failed", "error", "partial"]
            if v not in allowed_statuses:
                raise ValueError(f'Status must be one of: {", ".join(allowed_statuses)}')
        return v

    @validator('manual_override')
    def validate_manual_override(cls, v):
        """Validate manual_override if provided"""
        if v is not None and v not in ["true", "false"]:
            raise ValueError('manual_override must be "true" or "false"')
        return v

class ResultStatus(ResultStatusBase):
    """Schema for returning result status data"""
    id: int = Field(..., description="Unique result status identifier")
    created_at: datetime = Field(..., description="Status creation timestamp")
    updated_at: datetime = Field(..., description="Last update timestamp")
    modified_at: Optional[datetime] = Field(None, description="Last modification timestamp")

    class Config:
        from_attributes = True

class ResultStatusList(BaseModel):
    """Schema for result status list responses"""
    statuses: List[ResultStatus] = Field(..., description="List of result statuses")
    total: int = Field(..., description="Total number of statuses")
    result_type_filter: Optional[str] = Field(None, description="Applied result type filter")
    status_filter: Optional[str] = Field(None, description="Applied status filter")

class StatusUpdateResponse(BaseModel):
    """Schema for status update responses"""
    message: str = Field(..., description="Update status message")
    result_status: ResultStatus = Field(..., description="Updated result status")
    previous_status: str = Field(..., description="Previous status before update")

class StatusSummary(BaseModel):
    """Schema for status summary statistics"""
    total_results: int = Field(..., description="Total number of results")
    success_count: int = Field(..., description="Number of successful results")
    failed_count: int = Field(..., description="Number of failed results")
    error_count: int = Field(..., description="Number of error results")
    partial_count: int = Field(..., description="Number of partial results")
    manual_override_count: int = Field(..., description="Number of manually overridden results")
    success_rate: float = Field(..., description="Success rate percentage")
    by_type: dict = Field(..., description="Breakdown by result type")

class BulkStatusUpdate(BaseModel):
    """Schema for bulk status updates"""
    result_ids: List[str] = Field(..., description="List of result IDs to update")
    new_status: str = Field(..., description="New status to apply")
    modification_reason: str = Field(..., description="Reason for bulk update")
    modified_by: Optional[str] = Field(None, description="User making the bulk update")

    @validator('new_status')
    def validate_new_status(cls, v):
        """Validate new status"""
        allowed_statuses = ["success", "failed", "error", "partial"]
        if v not in allowed_statuses:
            raise ValueError(f'Status must be one of: {", ".join(allowed_statuses)}')
        return v

class BulkStatusUpdateResponse(BaseModel):
    """Schema for bulk status update responses"""
    message: str = Field(..., description="Bulk update status message")
    updated_count: int = Field(..., description="Number of statuses updated")
    failed_count: int = Field(..., description="Number of updates that failed")
    updated_ids: List[str] = Field(..., description="List of successfully updated result IDs")
    failed_ids: List[str] = Field(..., description="List of result IDs that failed to update")


# State Capture Schemas
class StateCaptureBase(BaseModel):
    capture_id: str
    url: str
    capture_type: str  # screenshot, clone, both

class StateCaptureCreate(StateCaptureBase):
    threat_id: Optional[int] = None
    protected_profile_id: Optional[int] = None

class StateCapture(StateCaptureBase):
    id: int
    success: str = "false"
    errors: Optional[str] = None
    screenshot_id: Optional[int] = None
    web_clone_id: Optional[int] = None
    threat_id: Optional[int] = None
    protected_profile_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# Evidence Timeline Schemas
class EvidenceTimelineBase(BaseModel):
    evidence_id: str
    evidence_type: str  # screenshot, web_clone, state_capture
    url: str
    title: Optional[str] = None
    description: Optional[str] = None

class EvidenceTimelineCreate(EvidenceTimelineBase):
    threat_id: Optional[int] = None
    protected_profile_id: Optional[int] = None
    status_code: Optional[int] = None
    file_size: int = 0
    file_path: Optional[str] = None

class EvidenceTimeline(EvidenceTimelineBase):
    id: int
    status_code: Optional[int] = None
    file_size: int = 0
    file_path: Optional[str] = None
    threat_id: Optional[int] = None
    protected_profile_id: Optional[int] = None
    is_active: str = "true"
    deleted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# Request/Response Schemas for State Capture
class StateCaptureRequest(BaseModel):
    url: str
    capture_type: str = "both"  # screenshot, clone, both
    threat_id: Optional[int] = None
    profile_id: Optional[int] = None

class StateCaptureResponse(BaseModel):
    capture_id: str
    url: str
    timestamp: str
    capture_type: str
    success: bool
    errors: List[str] = []
    screenshot: Optional[dict] = None
    web_clone: Optional[dict] = None
    threat_id: Optional[int] = None
    profile_id: Optional[int] = None

class EvidenceTimelineResponse(BaseModel):
    timeline: List[dict]
    total_count: int
    filters_applied: dict

class EvidenceStatsResponse(BaseModel):
    total_captures: int
    successful_captures: int
    screenshot_captures: int
    clone_captures: int
    total_storage_bytes: int
    total_storage_formatted: str

class WebCloneListResponse(BaseModel):
    clones: List[dict]
    total_count: int