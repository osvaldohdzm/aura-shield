"""
Database configuration and session management for Aura Shield
"""

import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# Database URL from environment variable or default SQLite path
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./db/aura_shield.db")

# Create SQLAlchemy engine
# For SQLite, we need to enable foreign key constraints and use check_same_thread=False for FastAPI
if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False},
        echo=False  # Set to True for SQL query debugging
    )
else:
    # For PostgreSQL or other databases in the future
    engine = create_engine(DATABASE_URL, echo=False)

# Create SessionLocal class for database sessions
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create Base class for declarative models
Base = declarative_base()

def get_db():
    """
    Dependency function to get database session
    Used with FastAPI's Depends() for dependency injection
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    """
    Initialize database - create all tables
    This should be called when the application starts
    """
    # Import all models here to ensure they are registered with Base
    from . import models
    
    # Create all tables
    Base.metadata.create_all(bind=engine)
    print("Database initialized successfully")

def get_db_info():
    """
    Get database connection information for debugging
    """
    return {
        "database_url": DATABASE_URL,
        "engine": str(engine.url),
        "tables": list(Base.metadata.tables.keys())
    }