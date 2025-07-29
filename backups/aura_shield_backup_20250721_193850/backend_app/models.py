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

    # Timestamps - automatically managed
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    credentials = relationship("ProfileCredential", back_populates="profile", cascade="all, delete-orphan")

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