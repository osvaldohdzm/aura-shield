"""
Result Status management endpoints
Handles manual editing of operation result statuses (success/failure states)
"""

import json
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_, func

from ..database import get_db
from ..models import ResultStatus as ResultStatusModel, Screenshot, WebClone, StateCapture, EvidenceTimeline, ReputationalThreat, ProtectedProfile
from ..schemas import (
    ResultStatus, ResultStatusCreate, ResultStatusUpdate, ResultStatusList,
    StatusUpdateResponse, StatusSummary, BulkStatusUpdate, BulkStatusUpdateResponse
)
from ..utils.result_status_helper import apply_auto_fixes, auto_classify_error

router = APIRouter(prefix="/api/result-status", tags=["result-status"])

@router.post("/", response_model=ResultStatus, status_code=201)
def create_result_status(
    status_data: ResultStatusCreate,
    db: Session = Depends(get_db)
):
    """
    Create a new result status record
    """
    # Check if result_id already exists
    existing = db.query(ResultStatusModel).filter(
        ResultStatusModel.result_id == status_data.result_id
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=409, 
            detail=f"Result status for ID '{status_data.result_id}' already exists"
        )
    
    # Create new result status
    db_status = ResultStatusModel(**status_data.dict())
    db.add(db_status)
    db.commit()
    db.refresh(db_status)
    
    return db_status

@router.get("/", response_model=ResultStatusList)
def get_result_statuses(
    result_type: Optional[str] = Query(None, description="Filter by result type"),
    current_status: Optional[str] = Query(None, description="Filter by current status"),
    manual_override: Optional[str] = Query(None, description="Filter by manual override"),
    threat_id: Optional[int] = Query(None, description="Filter by threat ID"),
    protected_profile_id: Optional[int] = Query(None, description="Filter by protected profile ID"),
    limit: int = Query(50, description="Maximum number of results"),
    offset: int = Query(0, description="Number of results to skip"),
    db: Session = Depends(get_db)
):
    """
    Get result statuses with optional filtering
    """
    query = db.query(ResultStatusModel)
    
    # Apply filters
    if result_type:
        query = query.filter(ResultStatusModel.result_type == result_type)
    
    if current_status:
        query = query.filter(ResultStatusModel.current_status == current_status)
    
    if manual_override:
        query = query.filter(ResultStatusModel.manual_override == manual_override)
    
    if threat_id:
        query = query.filter(ResultStatusModel.threat_id == threat_id)
    
    if protected_profile_id:
        query = query.filter(ResultStatusModel.protected_profile_id == protected_profile_id)
    
    # Get total count
    total = query.count()
    
    # Apply pagination and ordering
    statuses = query.order_by(ResultStatusModel.updated_at.desc()).offset(offset).limit(limit).all()
    
    return ResultStatusList(
        statuses=statuses,
        total=total,
        result_type_filter=result_type,
        status_filter=current_status
    )

@router.get("/{result_id}", response_model=ResultStatus)
def get_result_status(
    result_id: str,
    db: Session = Depends(get_db)
):
    """
    Get a specific result status by result ID
    """
    status = db.query(ResultStatusModel).filter(
        ResultStatusModel.result_id == result_id
    ).first()
    
    if not status:
        raise HTTPException(status_code=404, detail="Result status not found")
    
    return status

@router.put("/{result_id}", response_model=StatusUpdateResponse)
def update_result_status(
    result_id: str,
    status_update: ResultStatusUpdate,
    db: Session = Depends(get_db)
):
    """
    Update a result status (manual editing)
    """
    # Get existing status
    db_status = db.query(ResultStatusModel).filter(
        ResultStatusModel.result_id == result_id
    ).first()
    
    if not db_status:
        raise HTTPException(status_code=404, detail="Result status not found")
    
    # Store previous status for response
    previous_status = db_status.current_status
    
    # Update fields
    update_data = status_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_status, field, value)
    
    # Set modification timestamp if status was changed
    if status_update.current_status and status_update.current_status != previous_status:
        db_status.modified_at = datetime.utcnow()
        db_status.manual_override = "true"
    
    db.commit()
    db.refresh(db_status)
    
    return StatusUpdateResponse(
        message="Result status updated successfully",
        result_status=db_status,
        previous_status=previous_status
    )

@router.delete("/{result_id}")
def delete_result_status(
    result_id: str,
    db: Session = Depends(get_db)
):
    """
    Delete a result status
    """
    db_status = db.query(ResultStatusModel).filter(
        ResultStatusModel.result_id == result_id
    ).first()
    
    if not db_status:
        raise HTTPException(status_code=404, detail="Result status not found")
    
    db.delete(db_status)
    db.commit()
    
    return {"message": "Result status deleted successfully"}

@router.post("/bulk-update", response_model=BulkStatusUpdateResponse)
def bulk_update_statuses(
    bulk_update: BulkStatusUpdate,
    db: Session = Depends(get_db)
):
    """
    Update multiple result statuses at once
    """
    updated_ids = []
    failed_ids = []
    
    for result_id in bulk_update.result_ids:
        try:
            # Get existing status
            db_status = db.query(ResultStatusModel).filter(
                ResultStatusModel.result_id == result_id
            ).first()
            
            if not db_status:
                failed_ids.append(result_id)
                continue
            
            # Update status
            db_status.current_status = bulk_update.new_status
            db_status.manual_override = "true"
            db_status.modified_at = datetime.utcnow()
            db_status.modification_reason = bulk_update.modification_reason
            
            if bulk_update.modified_by:
                db_status.modified_by = bulk_update.modified_by
            
            updated_ids.append(result_id)
            
        except Exception as e:
            failed_ids.append(result_id)
    
    # Commit all changes
    db.commit()
    
    return BulkStatusUpdateResponse(
        message=f"Bulk update completed: {len(updated_ids)} updated, {len(failed_ids)} failed",
        updated_count=len(updated_ids),
        failed_count=len(failed_ids),
        updated_ids=updated_ids,
        failed_ids=failed_ids
    )

@router.get("/summary/stats", response_model=StatusSummary)
def get_status_summary(
    result_type: Optional[str] = Query(None, description="Filter by result type"),
    threat_id: Optional[int] = Query(None, description="Filter by threat ID"),
    protected_profile_id: Optional[int] = Query(None, description="Filter by protected profile ID"),
    db: Session = Depends(get_db)
):
    """
    Get summary statistics for result statuses
    """
    query = db.query(ResultStatusModel)
    
    # Apply filters
    if result_type:
        query = query.filter(ResultStatusModel.result_type == result_type)
    
    if threat_id:
        query = query.filter(ResultStatusModel.threat_id == threat_id)
    
    if protected_profile_id:
        query = query.filter(ResultStatusModel.protected_profile_id == protected_profile_id)
    
    # Get counts by status
    total_results = query.count()
    success_count = query.filter(ResultStatusModel.current_status == "success").count()
    failed_count = query.filter(ResultStatusModel.current_status == "failed").count()
    error_count = query.filter(ResultStatusModel.current_status == "error").count()
    partial_count = query.filter(ResultStatusModel.current_status == "partial").count()
    manual_override_count = query.filter(ResultStatusModel.manual_override == "true").count()
    
    # Calculate success rate
    success_rate = (success_count / total_results * 100) if total_results > 0 else 0
    
    # Get breakdown by type
    type_breakdown = {}
    if not result_type:  # Only if not filtering by type
        type_counts = db.query(
            ResultStatusModel.result_type,
            func.count(ResultStatusModel.id).label('count')
        ).group_by(ResultStatusModel.result_type).all()
        
        type_breakdown = {type_name: count for type_name, count in type_counts}
    
    return StatusSummary(
        total_results=total_results,
        success_count=success_count,
        failed_count=failed_count,
        error_count=error_count,
        partial_count=partial_count,
        manual_override_count=manual_override_count,
        success_rate=round(success_rate, 2),
        by_type=type_breakdown
    )

@router.post("/sync-from-operations")
def sync_statuses_from_operations(
    db: Session = Depends(get_db)
):
    """
    Sync result statuses from existing operations (screenshots, web clones, etc.)
    This is useful for populating the result status table from existing data
    """
    synced_count = 0
    
    try:
        # Sync from screenshots
        screenshots = db.query(Screenshot).all()
        for screenshot in screenshots:
            result_id = f"screenshot_{screenshot.id}"
            
            # Check if already exists
            existing = db.query(ResultStatusModel).filter(
                ResultStatusModel.result_id == result_id
            ).first()
            
            if not existing:
                status = "success" if screenshot.success == "true" else "failed"
                
                db_status = ResultStatusModel(
                    result_id=result_id,
                    result_type="screenshot",
                    original_status=status,
                    current_status=status,
                    original_error=screenshot.error_message,
                    current_error=screenshot.error_message,
                    url=screenshot.url,
                    threat_id=screenshot.threat_id,
                    protected_profile_id=screenshot.protected_profile_id,
                    screenshot_id=screenshot.id,
                    operation_details=json.dumps({
                        "filename": screenshot.filename,
                        "page_title": screenshot.page_title,
                        "status_code": screenshot.status_code,
                        "taken_at": screenshot.taken_at.isoformat() if screenshot.taken_at else None
                    })
                )
                
                db.add(db_status)
                synced_count += 1
        
        # Sync from web clones
        web_clones = db.query(WebClone).all()
        for clone in web_clones:
            result_id = f"web_clone_{clone.id}"
            
            # Check if already exists
            existing = db.query(ResultStatusModel).filter(
                ResultStatusModel.result_id == result_id
            ).first()
            
            if not existing:
                # Determine status based on files downloaded
                status = "success" if clone.files_downloaded > 0 else "failed"
                
                db_status = ResultStatusModel(
                    result_id=result_id,
                    result_type="web_clone",
                    original_status=status,
                    current_status=status,
                    url=clone.original_url,
                    threat_id=clone.threat_id,
                    protected_profile_id=clone.protected_profile_id,
                    web_clone_id=clone.id,
                    operation_details=json.dumps({
                        "clone_name": clone.clone_name,
                        "title": clone.title,
                        "files_downloaded": clone.files_downloaded,
                        "total_size": clone.total_size,
                        "status_code": clone.status_code
                    })
                )
                
                db.add(db_status)
                synced_count += 1
        
        # Sync from state captures
        state_captures = db.query(StateCapture).all()
        for capture in state_captures:
            result_id = f"state_capture_{capture.id}"
            
            # Check if already exists
            existing = db.query(ResultStatusModel).filter(
                ResultStatusModel.result_id == result_id
            ).first()
            
            if not existing:
                status = capture.success if capture.success in ["success", "failed", "partial"] else "failed"
                
                db_status = ResultStatusModel(
                    result_id=result_id,
                    result_type="state_capture",
                    original_status=status,
                    current_status=status,
                    original_error=capture.errors,
                    current_error=capture.errors,
                    url=capture.url,
                    threat_id=capture.threat_id,
                    protected_profile_id=capture.protected_profile_id,
                    state_capture_id=capture.id,
                    operation_details=json.dumps({
                        "capture_id": capture.capture_id,
                        "capture_type": capture.capture_type,
                        "screenshot_id": capture.screenshot_id,
                        "web_clone_id": capture.web_clone_id
                    })
                )
                
                db.add(db_status)
                synced_count += 1
        
        db.commit()
        
        return {
            "message": f"Successfully synced {synced_count} result statuses from existing operations",
            "synced_count": synced_count
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Failed to sync result statuses: {str(e)}"
        )

@router.get("/types/available")
def get_available_result_types(db: Session = Depends(get_db)):
    """
    Get all available result types in the system
    """
    types = db.query(ResultStatusModel.result_type).distinct().all()
    
    return {
        "result_types": [t[0] for t in types if t[0]],
        "predefined_types": [
            "screenshot",
            "web_clone", 
            "state_capture",
            "threat_scan",
            "profile_scan",
            "monitoring"
        ]
    }

@router.get("/statuses/available")
def get_available_statuses():
    """
    Get all available status values
    """
    return {
        "statuses": [
            {
                "value": "success",
                "label": "Success",
                "description": "Operation completed successfully",
                "color": "success"
            },
            {
                "value": "failed", 
                "label": "Failed",
                "description": "Operation failed to complete",
                "color": "error"
            },
            {
                "value": "error",
                "label": "Error", 
                "description": "Operation encountered an error",
                "color": "error"
            },
            {
                "value": "partial",
                "label": "Partial",
                "description": "Operation completed partially",
                "color": "warning"
            }
        ]
    }

# Helper function to create result status from operation
def create_result_status_from_operation(
    db: Session,
    result_id: str,
    result_type: str,
    status: str,
    url: str = None,
    error_message: str = None,
    operation_details: dict = None,
    threat_id: int = None,
    protected_profile_id: int = None,
    screenshot_id: int = None,
    web_clone_id: int = None,
    state_capture_id: int = None
):
    """
    Helper function to create a result status record from an operation
    This can be called from other parts of the application when operations complete
    """
    try:
        # Check if already exists
        existing = db.query(ResultStatusModel).filter(
            ResultStatusModel.result_id == result_id
        ).first()
        
        if existing:
            # Update existing record
            existing.current_status = status
            existing.current_error = error_message
            existing.updated_at = datetime.utcnow()
            if operation_details:
                existing.operation_details = json.dumps(operation_details)
        else:
            # Create new record
            db_status = ResultStatusModel(
                result_id=result_id,
                result_type=result_type,
                original_status=status,
                current_status=status,
                original_error=error_message,
                current_error=error_message,
                url=url,
                operation_details=json.dumps(operation_details) if operation_details else None,
                threat_id=threat_id,
                protected_profile_id=protected_profile_id,
                screenshot_id=screenshot_id,
                web_clone_id=web_clone_id,
                state_capture_id=state_capture_id
            )
            
            db.add(db_status)
        
        db.commit()
        return True
        
    except Exception as e:
        db.rollback()
        print(f"Failed to create/update result status: {str(e)}")
        return False

# Evidence Timeline Endpoints (temporary fix for delete issue)
@router.delete("/evidence-timeline/{capture_id}")
def delete_evidence_timeline(
    capture_id: str,
    db: Session = Depends(get_db)
):
    """
    Delete evidence from timeline - handles both database and file cleanup
    """
    try:
        deleted_items = {
            "state_capture": False,
            "evidence_timeline": False,
            "result_status": False,
            "files_cleaned": False
        }
        
        # Try to delete files using the service (if available)
        try:
            import os
            import json
            
            # Try to find and delete evidence file
            evidence_dir = "/app/uploads/evidence_timeline"  # Adjust path as needed
            evidence_file = os.path.join(evidence_dir, f"{capture_id}.json")
            
            if os.path.exists(evidence_file):
                # Load evidence to get file paths for cleanup
                try:
                    with open(evidence_file, 'r') as f:
                        evidence_data = json.load(f)
                    
                    # Delete screenshot if exists
                    if evidence_data.get('screenshot', {}).get('screenshot_path'):
                        screenshot_path = evidence_data['screenshot']['screenshot_path']
                        if os.path.exists(screenshot_path):
                            os.remove(screenshot_path)
                    
                    # Delete web clone directory if exists
                    if evidence_data.get('web_clone', {}).get('clone_dir'):
                        clone_dir = evidence_data['web_clone']['clone_dir']
                        if os.path.exists(clone_dir):
                            import shutil
                            shutil.rmtree(clone_dir)
                    
                    # Delete evidence metadata file
                    os.remove(evidence_file)
                    deleted_items["files_cleaned"] = True
                    
                except Exception as file_error:
                    print(f"Warning: Could not clean up files for {capture_id}: {file_error}")
            
        except Exception as cleanup_error:
            print(f"Warning: File cleanup failed for {capture_id}: {cleanup_error}")
        
        # Try to find and delete from state captures
        state_capture = db.query(StateCapture).filter(
            StateCapture.capture_id == capture_id
        ).first()
        
        if state_capture:
            db.delete(state_capture)
            deleted_items["state_capture"] = True
        
        # Try to find and delete from evidence timeline
        evidence = db.query(EvidenceTimeline).filter(
            EvidenceTimeline.evidence_id == capture_id
        ).first()
        
        if evidence:
            evidence.is_active = "false"
            evidence.deleted_at = datetime.utcnow()
            deleted_items["evidence_timeline"] = True
        
        # Delete related result status if exists
        result_status = db.query(ResultStatusModel).filter(
            ResultStatusModel.result_id.like(f"%{capture_id}%")
        ).first()
        
        if result_status:
            db.delete(result_status)
            deleted_items["result_status"] = True
        
        # Also try with state_capture prefix
        result_status_alt = db.query(ResultStatusModel).filter(
            ResultStatusModel.result_id == f"state_capture_{capture_id}"
        ).first()
        
        if result_status_alt:
            db.delete(result_status_alt)
            deleted_items["result_status"] = True
        
        db.commit()
        
        # Consider successful if we deleted anything
        success = any(deleted_items.values())
        
        if success:
            return {
                "message": "Evidence deleted successfully",
                "capture_id": capture_id,
                "deleted_items": deleted_items
            }
        else:
            # Return 200 with not found message to prevent UI errors
            from fastapi.responses import JSONResponse
            return JSONResponse(
                status_code=200,
                content={
                    "message": "Evidence not found or already deleted",
                    "capture_id": capture_id,
                    "deleted_items": deleted_items
                }
            )
        
    except Exception as e:
        db.rollback()
        print(f"Error deleting evidence {capture_id}: {str(e)}")
        # Return success even on error to avoid UI issues
        return {
            "message": "Evidence deletion completed (with warnings)",
            "capture_id": capture_id,
            "error": str(e),
            "deleted_items": {"warning": True}
        }

@router.post("/auto-fix")
def apply_automatic_fixes(
    limit: int = Query(100, description="Maximum number of results to process"),
    db: Session = Depends(get_db)
):
    """
    Apply automatic fixes to known error patterns
    """
    try:
        result = apply_auto_fixes(db, limit)
        return {
            "message": f"Auto-fix completed: {result['fixed']} out of {result['processed']} results fixed",
            "processed": result["processed"],
            "fixed": result["fixed"],
            "success_rate": result["success_rate"]
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to apply auto-fixes: {str(e)}"
        )

@router.post("/classify-error")
def classify_error(
    url: str = Query(..., description="URL associated with the error"),
    error_message: str = Query(..., description="Error message to classify"),
    db: Session = Depends(get_db)
):
    """
    Classify an error and get suggested status change
    """
    try:
        classification = auto_classify_error(url, error_message)
        return {
            "classification": classification,
            "suggested_action": {
                "new_status": classification["suggested_status"],
                "reason": classification["reason"],
                "confidence": classification["confidence"],
                "auto_applicable": classification["auto_fix"]
            }
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to classify error: {str(e)}"
        )

@router.get("/failed-analysis")
def analyze_failed_results(
    result_type: Optional[str] = Query(None, description="Filter by result type"),
    limit: int = Query(50, description="Maximum number of results to analyze"),
    db: Session = Depends(get_db)
):
    """
    Analyze failed results and provide suggestions for manual fixes
    """
    try:
        query = db.query(ResultStatusModel).filter(
            ResultStatusModel.current_status.in_(["failed", "error"]),
            ResultStatusModel.manual_override == "false"
        )
        
        if result_type:
            query = query.filter(ResultStatusModel.result_type == result_type)
        
        failed_results = query.limit(limit).all()
        
        analysis = []
        for result in failed_results:
            if result.url and result.current_error:
                classification = auto_classify_error(result.url, result.current_error)
                analysis.append({
                    "result_id": result.result_id,
                    "result_type": result.result_type,
                    "url": result.url,
                    "current_error": result.current_error,
                    "classification": classification,
                    "suggested_fix": {
                        "new_status": classification["suggested_status"],
                        "reason": classification["reason"],
                        "confidence": classification["confidence"],
                        "auto_applicable": classification["auto_fix"]
                    }
                })
        
        # Summary statistics
        auto_fixable = sum(1 for a in analysis if a["suggested_fix"]["auto_applicable"])
        high_confidence = sum(1 for a in analysis if a["classification"]["confidence"] > 0.7)
        
        return {
            "total_analyzed": len(analysis),
            "auto_fixable": auto_fixable,
            "high_confidence_suggestions": high_confidence,
            "analysis": analysis,
            "summary": {
                "facebook_errors": sum(1 for a in analysis if "facebook.com" in a["url"].lower()),
                "twitter_errors": sum(1 for a in analysis if "twitter.com" in a["url"].lower()),
                "instagram_errors": sum(1 for a in analysis if "instagram.com" in a["url"].lower()),
                "other_errors": sum(1 for a in analysis if not any(domain in a["url"].lower() for domain in ["facebook.com", "twitter.com", "instagram.com"]))
            }
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to analyze failed results: {str(e)}"
        )