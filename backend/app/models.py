"""
SQLAlchemy models for Aura Shield
"""

from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .database import Base

class Profile(Base):
    """
    Profile model for storing sock puppet identity data
    Used for pentesting and OSINT operations
    """
    __tablename__ = "profiles"

    # Primary identification
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(255), nullable=False, comment="Full name of the persona")
    main_email = Column(String(255), unique=True, index=True, nullable=False, comment="Primary email address")

    # Authentication - WARNING: Plain text for MVP. Post-MVP: Hash using passlib
    password = Column(String(255), nullable=False, comment="Password in plain text (MVP only)")

    # Categorization
    category = Column(String(50), index=True, default="Infiltered", comment="Profile category: Infiltered, Impostor, or Archived")

    # Contact information
    phone_number = Column(String(50), comment="Primary phone number")
    address = Column(Text, comment="Physical address")
    geo_coordinates = Column(String(100), comment="Geographic coordinates (lat, lng)")
    facebook_link = Column(String(255), nullable=True, comment="Facebook profile URL")
    twitter_link = Column(String(255), nullable=True, comment="Twitter profile URL")
    instagram_link = Column(String(255), nullable=True, comment="Instagram profile URL")

    # Personal data
    date_of_birth = Column(String(20), comment="Date of birth")
    username = Column(String(100), comment="Generic username")
    user_agent = Column(Text, comment="Browser user agent string")

    # Structured data (JSON fields) - Post-MVP: Migrate to native JSON type for querying
    financial_data = Column(Text, comment="Financial information as JSON string")
    employment_data = Column(Text, comment="Employment information as JSON string")
    physical_data = Column(Text, comment="Physical characteristics as JSON string")
    misc_data = Column(Text, comment="Miscellaneous data as JSON string")
    associated_services = Column(Text, comment="Associated services and accounts as JSON string")

    # File management
    cookies_path = Column(String(500), comment="Path to cookies.txt file")
    
    # Image management
    profile_image_path = Column(String(500), comment="Path to main profile image")
    profile_image_filename = Column(String(255), comment="Original filename of profile image")

    # Timestamps - automatically managed
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    credentials = relationship("ProfileCredential", back_populates="profile", cascade="all, delete-orphan")
    images = relationship("ProfileImage", back_populates="profile", cascade="all, delete-orphan")
    documents = relationship("ProfileDocument", back_populates="profile", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Profile(id={self.id}, name='{self.full_name}', email='{self.main_email}', category='{self.category}')>"

    def to_dict(self):
        """
        Convert model instance to dictionary
        Useful for JSON serialization
        """
        return {
            "id": self.id,
            "full_name": self.full_name,
            "main_email": self.main_email,
            "password": self.password,
            "category": self.category,
            "phone_number": self.phone_number,
            "address": self.address,
            "geo_coordinates": self.geo_coordinates,
            "facebook_link": self.facebook_link,
            "twitter_link": self.twitter_link,
            "instagram_link": self.instagram_link,
            "date_of_birth": self.date_of_birth,
            "username": self.username,
            "user_agent": self.user_agent,
            "financial_data": self.financial_data,
            "employment_data": self.employment_data,
            "physical_data": self.physical_data,
            "misc_data": self.misc_data,
            "associated_services": self.associated_services,
            "cookies_path": self.cookies_path,
            "profile_image_path": self.profile_image_path,
            "profile_image_filename": self.profile_image_filename,
            "created_at": self.created_at,
            "updated_at": self.updated_at
        }


class ProfileImage(Base):
    """
    Model for storing additional images associated with a profile
    Each image is linked to a specific profile
    """
    __tablename__ = "profile_images"

    # Primary key
    id = Column(Integer, primary_key=True, index=True)
    
    # Foreign key to the profile
    profile_id = Column(Integer, ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False)
    
    # Image details
    filename = Column(String(255), nullable=False, comment="Original filename of the image")
    file_path = Column(String(500), nullable=False, comment="Path to the stored image file")
    file_size = Column(Integer, comment="File size in bytes")
    mime_type = Column(String(100), comment="MIME type of the image (image/jpeg, image/png, etc.)")
    width = Column(Integer, comment="Image width in pixels")
    height = Column(Integer, comment="Image height in pixels")
    description = Column(Text, comment="Optional description of the image")
    is_primary = Column(String(10), default="false", comment="Whether this is the primary profile image")
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    
    # Relationship
    profile = relationship("Profile", back_populates="images")
    
    def __repr__(self):
        return f"<ProfileImage(id={self.id}, profile_id={self.profile_id}, filename='{self.filename}')>"
    
    def to_dict(self):
        """Convert model instance to dictionary for JSON serialization"""
        return {
            "id": self.id,
            "profile_id": self.profile_id,
            "filename": self.filename,
            "file_path": self.file_path,
            "file_size": self.file_size,
            "mime_type": self.mime_type,
            "width": self.width,
            "height": self.height,
            "description": self.description,
            "is_primary": self.is_primary,
            "created_at": self.created_at,
            "updated_at": self.updated_at
        }


class ProfileCredential(Base):
    """
    Model for storing credentials associated with a profile
    Each credential is linked to a specific profile and platform
    """
    __tablename__ = "profile_credentials"

    # Primary key
    id = Column(Integer, primary_key=True, index=True)
    
    # Foreign key to the profile
    profile_id = Column(Integer, ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False)
    
    # Credential details
    platform = Column(String(50), nullable=False, comment="Platform name (e.g., facebook, twitter, instagram)")
    username = Column(String(255), nullable=False, comment="Username or email for the platform")
    password = Column(String(255), nullable=False, comment="Password for the platform (encrypted in production)")
    notes = Column(Text, nullable=True, comment="Additional notes about these credentials")
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    
    # Relationship
    profile = relationship("Profile", back_populates="credentials")
    
    def __repr__(self):
        return f"<ProfileCredential(id={self.id}, platform='{self.platform}', username='{self.username}')>"
    
    def to_dict(self):
        """Convert model instance to dictionary for JSON serialization"""
        return {
            "id": self.id,
            "profile_id": self.profile_id,
            "platform": self.platform,
            "username": self.username,
            "password": self.password,
            "notes": self.notes,
            "created_at": self.created_at,
            "updated_at": self.updated_at
        }


class ProfileDocument(Base):
    """
    Model for storing documents associated with a profile
    Supports various document types: PDF, Word, Excel, PowerPoint, TXT, etc.
    """
    __tablename__ = "profile_documents"

    # Primary key
    id = Column(Integer, primary_key=True, index=True)
    
    # Foreign key to the profile
    profile_id = Column(Integer, ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False)
    
    # Document details
    filename = Column(String(255), nullable=False, comment="Original filename of the document")
    file_path = Column(String(500), nullable=False, comment="Path to the stored document file")
    file_size = Column(Integer, comment="File size in bytes")
    mime_type = Column(String(100), comment="MIME type of the document")
    document_type = Column(String(50), comment="Type of document (resume, contract, id, certificate, etc.)")
    description = Column(Text, comment="Optional description of the document")
    tags = Column(String(500), comment="Comma-separated tags for the document")
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    
    # Relationship
    profile = relationship("Profile", back_populates="documents")
    
    def __repr__(self):
        return f"<ProfileDocument(id={self.id}, profile_id={self.profile_id}, filename='{self.filename}')>"
    
    def to_dict(self):
        """Convert model instance to dictionary for JSON serialization"""
        return {
            "id": self.id,
            "profile_id": self.profile_id,
            "filename": self.filename,
            "file_path": self.file_path,
            "file_size": self.file_size,
            "mime_type": self.mime_type,
            "document_type": self.document_type,
            "description": self.description,
            "tags": self.tags,
            "created_at": self.created_at,
            "updated_at": self.updated_at
        }


class ProtectedProfile(Base):
    """
    Model for storing protected profiles (assets to monitor and protect)
    These are different from regular profiles - they represent digital assets to protect
    """
    __tablename__ = "protected_profiles"

    # Primary key
    id = Column(Integer, primary_key=True, index=True)
    
    # Profile details
    name = Column(String(255), nullable=False, comment="Name of the protected profile/asset")
    profile_type = Column(String(50), nullable=False, comment="Type: social_media, company, politician, brand, etc.")
    platform = Column(String(100), comment="Platform: Facebook, Twitter, Instagram, LinkedIn, Website, etc.")
    url = Column(String(500), comment="URL of the profile/page")
    username = Column(String(255), comment="Username or handle")
    description = Column(Text, comment="Description of what this profile represents")
    
    # Monitoring settings
    monitoring_enabled = Column(String(10), default="true", comment="Whether monitoring is active")
    alert_level = Column(String(20), default="medium", comment="Alert level: low, medium, high, critical")
    keywords = Column(Text, comment="Keywords to monitor (comma-separated)")
    
    # Status and priority
    status = Column(String(20), default="active", comment="Status: active, inactive, compromised, under_review")
    priority = Column(String(20), default="medium", comment="Priority: low, medium, high, critical")
    
    # Contact information
    contact_person = Column(String(255), comment="Person responsible for this profile")
    contact_email = Column(String(255), comment="Contact email")
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    last_checked = Column(DateTime(timezone=True), comment="Last time this profile was checked")
    
    # Relationships
    threats = relationship("ReputationalThreat", back_populates="protected_profile", cascade="all, delete-orphan")
    screenshots = relationship("Screenshot", back_populates="protected_profile", cascade="all, delete-orphan")
    web_clones = relationship("WebClone", back_populates="protected_profile", cascade="all, delete-orphan")
    state_captures = relationship("StateCapture", back_populates="protected_profile", cascade="all, delete-orphan")
    evidence_timeline = relationship("EvidenceTimeline", back_populates="protected_profile", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<ProtectedProfile(id={self.id}, name='{self.name}', platform='{self.platform}')>"
    
    def to_dict(self):
        """Convert model instance to dictionary for JSON serialization"""
        return {
            "id": self.id,
            "name": self.name,
            "profile_type": self.profile_type,
            "platform": self.platform,
            "url": self.url,
            "username": self.username,
            "description": self.description,
            "monitoring_enabled": self.monitoring_enabled,
            "alert_level": self.alert_level,
            "keywords": self.keywords,
            "status": self.status,
            "priority": self.priority,
            "contact_person": self.contact_person,
            "contact_email": self.contact_email,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
            "last_checked": self.last_checked
        }


class ReputationalThreat(Base):
    """
    Model for storing reputational threats
    These are malicious or harmful content that could affect protected profiles
    """
    __tablename__ = "reputational_threats"

    # Primary key
    id = Column(Integer, primary_key=True, index=True)
    
    # Foreign key to protected profile (optional)
    protected_profile_id = Column(Integer, ForeignKey("protected_profiles.id", ondelete="SET NULL"), nullable=True)
    
    # Threat details
    title = Column(String(255), nullable=False, comment="Title or brief description of the threat")
    threat_type = Column(String(50), nullable=False, comment="Type: phishing, impersonation, defamation, fake_news, etc.")
    platform = Column(String(100), comment="Platform where the threat was found")
    url = Column(String(500), comment="URL of the threatening content")
    description = Column(Text, comment="Detailed description of the threat")
    
    # Threat assessment
    severity = Column(String(20), default="medium", comment="Severity: low, medium, high, critical")
    status = Column(String(20), default="open", comment="Status: open, investigating, resolved, false_positive")
    impact_assessment = Column(Text, comment="Assessment of potential impact")
    
    # Evidence and documentation
    screenshot_path = Column(String(500), comment="Path to screenshot evidence")
    evidence_files = Column(Text, comment="Paths to additional evidence files (JSON array)")
    
    # Response tracking
    action_taken = Column(Text, comment="Actions taken to address the threat")
    reported_to_platform = Column(String(10), default="false", comment="Whether reported to the platform")
    legal_action = Column(String(10), default="false", comment="Whether legal action was taken")
    
    # Assignment and tracking
    assigned_to = Column(String(255), comment="Person assigned to handle this threat")
    due_date = Column(DateTime(timezone=True), comment="Due date for resolution")
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    discovered_at = Column(DateTime(timezone=True), server_default=func.now(), comment="When the threat was first discovered")
    resolved_at = Column(DateTime(timezone=True), comment="When the threat was resolved")
    
    # Relationships
    protected_profile = relationship("ProtectedProfile", back_populates="threats")
    screenshots = relationship("Screenshot", back_populates="threat", cascade="all, delete-orphan")
    web_clones = relationship("WebClone", back_populates="threat", cascade="all, delete-orphan")
    state_captures = relationship("StateCapture", back_populates="threat", cascade="all, delete-orphan")
    evidence_timeline = relationship("EvidenceTimeline", back_populates="threat", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<ReputationalThreat(id={self.id}, title='{self.title}', severity='{self.severity}')>"
    
    def to_dict(self):
        """Convert model instance to dictionary for JSON serialization"""
        return {
            "id": self.id,
            "protected_profile_id": self.protected_profile_id,
            "title": self.title,
            "threat_type": self.threat_type,
            "platform": self.platform,
            "url": self.url,
            "description": self.description,
            "severity": self.severity,
            "status": self.status,
            "impact_assessment": self.impact_assessment,
            "screenshot_path": self.screenshot_path,
            "evidence_files": self.evidence_files,
            "action_taken": self.action_taken,
            "reported_to_platform": self.reported_to_platform,
            "legal_action": self.legal_action,
            "assigned_to": self.assigned_to,
            "due_date": self.due_date,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
            "discovered_at": self.discovered_at,
            "resolved_at": self.resolved_at
        }


class Screenshot(Base):
    """
    Model for storing screenshots of threats and protected profiles
    """
    __tablename__ = "screenshots"

    # Primary key
    id = Column(Integer, primary_key=True, index=True)
    
    # Foreign keys (optional - can be associated with threat or protected profile)
    threat_id = Column(Integer, ForeignKey("reputational_threats.id", ondelete="CASCADE"), nullable=True)
    protected_profile_id = Column(Integer, ForeignKey("protected_profiles.id", ondelete="CASCADE"), nullable=True)
    
    # Screenshot details
    url = Column(String(500), nullable=False, comment="URL that was screenshotted")
    filename = Column(String(255), nullable=False, comment="Screenshot filename")
    file_path = Column(String(500), nullable=False, comment="Full path to screenshot file")
    file_size = Column(Integer, comment="File size in bytes")
    
    # Page information
    page_title = Column(String(500), comment="Title of the webpage")
    page_description = Column(Text, comment="Meta description of the webpage")
    page_keywords = Column(Text, comment="Meta keywords of the webpage")
    status_code = Column(Integer, comment="HTTP status code when accessing the page")
    content_length = Column(Integer, comment="Length of page content")
    page_width = Column(Integer, comment="Page width in pixels")
    page_height = Column(Integer, comment="Page height in pixels")
    
    # Screenshot metadata
    screenshot_type = Column(String(50), default="manual", comment="Type: manual, scheduled, automatic")
    schedule_id = Column(String(100), comment="ID of the schedule if this is a scheduled screenshot")
    interval_minutes = Column(Integer, comment="Interval in minutes for scheduled screenshots")
    
    # Status and processing
    success = Column(String(10), default="true", comment="Whether screenshot was successful")
    error_message = Column(Text, comment="Error message if screenshot failed")
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    taken_at = Column(DateTime(timezone=True), server_default=func.now(), comment="When the screenshot was actually taken")
    
    # Relationships
    threat = relationship("ReputationalThreat", back_populates="screenshots")
    protected_profile = relationship("ProtectedProfile", back_populates="screenshots")
    state_captures = relationship("StateCapture", back_populates="screenshot")
    
    def __repr__(self):
        return f"<Screenshot(id={self.id}, url='{self.url}', filename='{self.filename}')>"
    
    def to_dict(self):
        """Convert model instance to dictionary for JSON serialization"""
        return {
            "id": self.id,
            "threat_id": self.threat_id,
            "protected_profile_id": self.protected_profile_id,
            "url": self.url,
            "filename": self.filename,
            "file_path": self.file_path,
            "file_size": self.file_size,
            "page_title": self.page_title,
            "page_description": self.page_description,
            "page_keywords": self.page_keywords,
            "status_code": self.status_code,
            "content_length": self.content_length,
            "page_width": self.page_width,
            "page_height": self.page_height,
            "screenshot_type": self.screenshot_type,
            "schedule_id": self.schedule_id,
            "interval_minutes": self.interval_minutes,
            "success": self.success,
            "error_message": self.error_message,
            "created_at": self.created_at,
            "taken_at": self.taken_at
        }


class ScheduledTask(Base):
    """
    Model for storing scheduled screenshot tasks
    """
    __tablename__ = "scheduled_tasks"

    # Primary key
    id = Column(Integer, primary_key=True, index=True)
    
    # Foreign keys (optional)
    threat_id = Column(Integer, ForeignKey("reputational_threats.id", ondelete="CASCADE"), nullable=True)
    protected_profile_id = Column(Integer, ForeignKey("protected_profiles.id", ondelete="CASCADE"), nullable=True)
    
    # Task details
    task_type = Column(String(50), default="screenshot", comment="Type of scheduled task")
    url = Column(String(500), nullable=False, comment="URL to monitor")
    interval_minutes = Column(Integer, nullable=False, comment="Interval in minutes")
    
    # Task configuration
    enabled = Column(String(10), default="true", comment="Whether the task is enabled")
    max_screenshots = Column(Integer, comment="Maximum number of screenshots to keep")
    
    # Task status
    schedule_id = Column(String(100), comment="Internal schedule ID")
    last_run = Column(DateTime(timezone=True), comment="Last time the task was executed")
    next_run = Column(DateTime(timezone=True), comment="Next scheduled execution time")
    run_count = Column(Integer, default=0, comment="Number of times the task has been executed")
    
    # Error tracking
    last_error = Column(Text, comment="Last error message")
    error_count = Column(Integer, default=0, comment="Number of consecutive errors")
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    
    def __repr__(self):
        return f"<ScheduledTask(id={self.id}, url='{self.url}', interval={self.interval_minutes}min)>"
    
    def to_dict(self):
        """Convert model instance to dictionary for JSON serialization"""
        return {
            "id": self.id,
            "threat_id": self.threat_id,
            "protected_profile_id": self.protected_profile_id,
            "task_type": self.task_type,
            "url": self.url,
            "interval_minutes": self.interval_minutes,
            "enabled": self.enabled,
            "max_screenshots": self.max_screenshots,
            "schedule_id": self.schedule_id,
            "last_run": self.last_run,
            "next_run": self.next_run,
            "run_count": self.run_count,
            "last_error": self.last_error,
            "error_count": self.error_count,
            "created_at": self.created_at,
            "updated_at": self.updated_at
        }


class WebClone(Base):
    """
    Web Clone model for storing complete website clones (HTTrack style)
    """
    __tablename__ = "web_clones"
    
    id = Column(Integer, primary_key=True, index=True)
    clone_name = Column(String(255), unique=True, nullable=False, index=True)
    original_url = Column(Text, nullable=False)
    clone_dir = Column(String(500), nullable=False)
    zip_file = Column(String(500))
    
    # Metadata
    title = Column(String(500))
    description = Column(Text)
    status_code = Column(Integer)
    files_downloaded = Column(Integer, default=0)
    total_size = Column(Integer, default=0)
    zip_size = Column(Integer, default=0)
    
    # Relationships
    threat_id = Column(Integer, ForeignKey("reputational_threats.id"), nullable=True)
    protected_profile_id = Column(Integer, ForeignKey("protected_profiles.id"), nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    threat = relationship("ReputationalThreat", back_populates="web_clones")
    protected_profile = relationship("ProtectedProfile", back_populates="web_clones")
    state_captures = relationship("StateCapture", back_populates="web_clone")


class StateCapture(Base):
    """
    State Capture model for comprehensive evidence collection
    Combines screenshots and web clones with timeline tracking
    """
    __tablename__ = "state_captures"
    
    id = Column(Integer, primary_key=True, index=True)
    capture_id = Column(String(255), unique=True, nullable=False, index=True)
    url = Column(Text, nullable=False)
    capture_type = Column(String(50), nullable=False)  # screenshot, clone, both
    
    # Status
    success = Column(String(10), default="false")  # "true", "false", "partial"
    errors = Column(Text)  # JSON string of errors
    
    # File references
    screenshot_id = Column(Integer, ForeignKey("screenshots.id"), nullable=True)
    web_clone_id = Column(Integer, ForeignKey("web_clones.id"), nullable=True)
    
    # Relationships
    threat_id = Column(Integer, ForeignKey("reputational_threats.id"), nullable=True)
    protected_profile_id = Column(Integer, ForeignKey("protected_profiles.id"), nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    screenshot = relationship("Screenshot", back_populates="state_captures")
    web_clone = relationship("WebClone", back_populates="state_captures")
    threat = relationship("ReputationalThreat", back_populates="state_captures")
    protected_profile = relationship("ProtectedProfile", back_populates="state_captures")


class EvidenceTimeline(Base):
    """
    Evidence Timeline model for tracking historical evidence
    Provides audit trail and timeline view of all evidence collection
    """
    __tablename__ = "evidence_timeline"
    
    id = Column(Integer, primary_key=True, index=True)
    evidence_id = Column(String(255), unique=True, nullable=False, index=True)
    evidence_type = Column(String(50), nullable=False)  # screenshot, web_clone, state_capture
    url = Column(Text, nullable=False)
    
    # Evidence metadata
    title = Column(String(500))
    description = Column(Text)
    status_code = Column(Integer)
    file_size = Column(Integer, default=0)
    file_path = Column(String(500))
    
    # Context
    threat_id = Column(Integer, ForeignKey("reputational_threats.id"), nullable=True)
    protected_profile_id = Column(Integer, ForeignKey("protected_profiles.id"), nullable=True)
    
    # Status tracking
    is_active = Column(String(10), default="true")  # "true", "false"
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    threat = relationship("ReputationalThreat", back_populates="evidence_timeline")
    protected_profile = relationship("ProtectedProfile", back_populates="evidence_timeline")


class ResultStatus(Base):
    """
    Model for tracking and managing result statuses
    Allows manual editing of success/failure states for various operations
    """
    __tablename__ = "result_statuses"
    
    id = Column(Integer, primary_key=True, index=True)
    result_id = Column(String(255), unique=True, nullable=False, index=True)
    result_type = Column(String(50), nullable=False)  # screenshot, web_clone, state_capture, threat_scan, etc.
    
    # Status information
    original_status = Column(String(20), nullable=False)  # success, failed, error, partial
    current_status = Column(String(20), nullable=False)   # success, failed, error, partial
    manual_override = Column(String(10), default="false") # "true", "false"
    
    # Error and success details
    original_error = Column(Text, nullable=True)
    current_error = Column(Text, nullable=True)
    success_reason = Column(Text, nullable=True)
    
    # Context and metadata
    url = Column(Text, nullable=True)
    operation_details = Column(Text, nullable=True)  # JSON string with operation details
    
    # Relationships
    threat_id = Column(Integer, ForeignKey("reputational_threats.id"), nullable=True)
    protected_profile_id = Column(Integer, ForeignKey("protected_profiles.id"), nullable=True)
    screenshot_id = Column(Integer, ForeignKey("screenshots.id"), nullable=True)
    web_clone_id = Column(Integer, ForeignKey("web_clones.id"), nullable=True)
    state_capture_id = Column(Integer, ForeignKey("state_captures.id"), nullable=True)
    
    # Audit trail
    modified_by = Column(String(255), nullable=True)
    modification_reason = Column(Text, nullable=True)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    modified_at = Column(DateTime(timezone=True), nullable=True)
    
    # Relationships
    threat = relationship("ReputationalThreat")
    protected_profile = relationship("ProtectedProfile")
    screenshot = relationship("Screenshot")
    web_clone = relationship("WebClone")
    state_capture = relationship("StateCapture")
    
    def __repr__(self):
        return f"<ResultStatus(id={self.id}, result_id='{self.result_id}', type='{self.result_type}', status='{self.current_status}')>"
    
    def to_dict(self):
        """Convert model instance to dictionary for JSON serialization"""
        return {
            "id": self.id,
            "result_id": self.result_id,
            "result_type": self.result_type,
            "original_status": self.original_status,
            "current_status": self.current_status,
            "manual_override": self.manual_override,
            "original_error": self.original_error,
            "current_error": self.current_error,
            "success_reason": self.success_reason,
            "url": self.url,
            "operation_details": self.operation_details,
            "threat_id": self.threat_id,
            "protected_profile_id": self.protected_profile_id,
            "screenshot_id": self.screenshot_id,
            "web_clone_id": self.web_clone_id,
            "state_capture_id": self.state_capture_id,
            "modified_by": self.modified_by,
            "modification_reason": self.modification_reason,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
            "modified_at": self.modified_at
        }


# Update existing models to include new relationships
# Add these to the existing ReputationalThreat model
# web_clones = relationship("WebClone", back_populates="threat")
# state_captures = relationship("StateCapture", back_populates="threat")
# evidence_timeline = relationship("EvidenceTimeline", back_populates="threat")

# Add these to the existing ProtectedProfile model
# web_clones = relationship("WebClone", back_populates="protected_profile")
# state_captures = relationship("StateCapture", back_populates="protected_profile")
# evidence_timeline = relationship("EvidenceTimeline", back_populates="protected_profile")

# Add this to the existing Screenshot model
# state_captures = relationship("StateCapture", back_populates="screenshot")