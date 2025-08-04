#!/usr/bin/env python3
"""
Evidence Synchronization Script
Synchronizes evidence files with database records to fix deletion issues
"""

import os
import json
import logging
from datetime import datetime
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import EvidenceTimeline, StateCapture

logger = logging.getLogger(__name__)

def sync_evidence_files_to_db():
    """
    Synchronize evidence files with database records
    """
    try:
        db = next(get_db())
        
        # Path to evidence timeline files
        evidence_dir = "/app/uploads/state_captures/evidence_timeline"
        
        if not os.path.exists(evidence_dir):
            logger.warning(f"Evidence directory not found: {evidence_dir}")
            return {"message": "Evidence directory not found", "synced": 0}
        
        synced_count = 0
        error_count = 0
        
        for filename in os.listdir(evidence_dir):
            if not filename.endswith('.json'):
                continue
                
            capture_id = filename.replace('.json', '')
            file_path = os.path.join(evidence_dir, filename)
            
            try:
                # Load evidence data from file
                with open(file_path, 'r') as f:
                    evidence_data = json.load(f)
                
                # Check if record already exists in database
                existing_record = db.query(EvidenceTimeline).filter(
                    EvidenceTimeline.evidence_id == capture_id
                ).first()
                
                if existing_record:
                    logger.info(f"Evidence record already exists for {capture_id}")
                    continue
                
                # Create new database record
                db_evidence = EvidenceTimeline(
                    evidence_id=capture_id,
                    evidence_type="state_capture",
                    url=evidence_data.get('url', ''),
                    title=evidence_data.get('web_clone', {}).get('metadata', {}).get('title', ''),
                    description=evidence_data.get('web_clone', {}).get('metadata', {}).get('description', ''),
                    status_code=evidence_data.get('web_clone', {}).get('metadata', {}).get('status_code', 0),
                    file_size=evidence_data.get('web_clone', {}).get('total_size', 0),
                    threat_id=evidence_data.get('threat_id'),
                    protected_profile_id=evidence_data.get('profile_id'),
                    is_active="true"
                )
                
                db.add(db_evidence)
                synced_count += 1
                logger.info(f"Synced evidence {capture_id} to database")
                
            except Exception as e:
                error_count += 1
                logger.error(f"Error syncing evidence {capture_id}: {e}")
        
        # Commit all changes
        db.commit()
        
        return {
            "message": f"Evidence synchronization completed",
            "synced": synced_count,
            "errors": error_count
        }
        
    except Exception as e:
        logger.error(f"Error in evidence synchronization: {e}")
        return {"message": f"Error: {str(e)}", "synced": 0, "errors": 1}

def cleanup_orphaned_db_records():
    """
    Remove database records that don't have corresponding files
    """
    try:
        db = next(get_db())
        
        evidence_dir = "/app/uploads/state_captures/evidence_timeline"
        existing_files = set()
        
        if os.path.exists(evidence_dir):
            for filename in os.listdir(evidence_dir):
                if filename.endswith('.json'):
                    capture_id = filename.replace('.json', '')
                    existing_files.add(capture_id)
        
        # Find database records without files
        db_records = db.query(EvidenceTimeline).all()
        orphaned_count = 0
        
        for record in db_records:
            if record.evidence_id not in existing_files:
                logger.info(f"Removing orphaned database record: {record.evidence_id}")
                db.delete(record)
                orphaned_count += 1
        
        db.commit()
        
        return {
            "message": f"Cleaned up orphaned database records",
            "removed": orphaned_count
        }
        
    except Exception as e:
        logger.error(f"Error cleaning up orphaned records: {e}")
        return {"message": f"Error: {str(e)}", "removed": 0}

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    
    print("Starting evidence synchronization...")
    
    # Sync files to database
    sync_result = sync_evidence_files_to_db()
    print(f"Sync result: {sync_result}")
    
    # Clean up orphaned records
    cleanup_result = cleanup_orphaned_db_records()
    print(f"Cleanup result: {cleanup_result}")
    
    print("Evidence synchronization completed!") 