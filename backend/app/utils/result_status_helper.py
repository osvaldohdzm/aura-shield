"""
Helper functions for managing result statuses
Automatically creates and updates result status records for operations
"""

import json
from datetime import datetime
from sqlalchemy.orm import Session
from ..models import ResultStatus as ResultStatusModel

def create_or_update_result_status(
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
) -> bool:
    """
    Create or update a result status record for an operation
    
    Args:
        db: Database session
        result_id: Unique identifier for the result (e.g., "screenshot_123", "web_clone_456")
        result_type: Type of operation (screenshot, web_clone, state_capture, etc.)
        status: Status of the operation (success, failed, error, partial)
        url: URL associated with the operation
        error_message: Error message if operation failed
        operation_details: Dictionary with additional operation details
        threat_id: Associated threat ID
        protected_profile_id: Associated protected profile ID
        screenshot_id: Associated screenshot ID
        web_clone_id: Associated web clone ID
        state_capture_id: Associated state capture ID
    
    Returns:
        bool: True if successful, False otherwise
    """
    try:
        # Check if record already exists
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
            if url:
                existing.url = url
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

def create_screenshot_result_status(
    db: Session,
    screenshot_id: int,
    url: str,
    success: bool,
    error_message: str = None,
    page_title: str = None,
    status_code: int = None,
    threat_id: int = None,
    protected_profile_id: int = None
) -> bool:
    """
    Create result status for a screenshot operation
    """
    result_id = f"screenshot_{screenshot_id}"
    status = "success" if success else "failed"
    
    operation_details = {
        "screenshot_id": screenshot_id,
        "page_title": page_title,
        "status_code": status_code,
        "timestamp": datetime.utcnow().isoformat()
    }
    
    return create_or_update_result_status(
        db=db,
        result_id=result_id,
        result_type="screenshot",
        status=status,
        url=url,
        error_message=error_message,
        operation_details=operation_details,
        threat_id=threat_id,
        protected_profile_id=protected_profile_id,
        screenshot_id=screenshot_id
    )

def create_web_clone_result_status(
    db: Session,
    web_clone_id: int,
    clone_name: str,
    url: str,
    success: bool,
    error_message: str = None,
    files_downloaded: int = 0,
    total_size: int = 0,
    status_code: int = None,
    threat_id: int = None,
    protected_profile_id: int = None
) -> bool:
    """
    Create result status for a web clone operation
    """
    result_id = f"web_clone_{web_clone_id}"
    
    # Determine status based on success flag and files downloaded
    if success and files_downloaded > 0:
        status = "success"
    elif success and files_downloaded == 0:
        status = "partial"  # Clone succeeded but no files downloaded
    else:
        status = "failed"
    
    operation_details = {
        "web_clone_id": web_clone_id,
        "clone_name": clone_name,
        "files_downloaded": files_downloaded,
        "total_size": total_size,
        "status_code": status_code,
        "timestamp": datetime.utcnow().isoformat()
    }
    
    return create_or_update_result_status(
        db=db,
        result_id=result_id,
        result_type="web_clone",
        status=status,
        url=url,
        error_message=error_message,
        operation_details=operation_details,
        threat_id=threat_id,
        protected_profile_id=protected_profile_id,
        web_clone_id=web_clone_id
    )

def create_state_capture_result_status(
    db: Session,
    state_capture_id: int,
    capture_id: str,
    url: str,
    capture_type: str,
    success: bool,
    errors: list = None,
    screenshot_id: int = None,
    web_clone_id: int = None,
    threat_id: int = None,
    protected_profile_id: int = None
) -> bool:
    """
    Create result status for a state capture operation
    """
    result_id = f"state_capture_{state_capture_id}"
    
    # Determine status based on success and errors
    if success and not errors:
        status = "success"
    elif success and errors:
        status = "partial"  # Some parts succeeded, some failed
    else:
        status = "failed"
    
    error_message = "; ".join(errors) if errors else None
    
    operation_details = {
        "state_capture_id": state_capture_id,
        "capture_id": capture_id,
        "capture_type": capture_type,
        "screenshot_id": screenshot_id,
        "web_clone_id": web_clone_id,
        "errors": errors,
        "timestamp": datetime.utcnow().isoformat()
    }
    
    return create_or_update_result_status(
        db=db,
        result_id=result_id,
        result_type="state_capture",
        status=status,
        url=url,
        error_message=error_message,
        operation_details=operation_details,
        threat_id=threat_id,
        protected_profile_id=protected_profile_id,
        state_capture_id=state_capture_id,
        screenshot_id=screenshot_id,
        web_clone_id=web_clone_id
    )

def handle_facebook_clone_error(
    db: Session,
    web_clone_id: int,
    clone_name: str,
    url: str,
    error_message: str,
    threat_id: int = None,
    protected_profile_id: int = None
) -> bool:
    """
    Special handler for Facebook clone errors
    Facebook often returns 400 errors but the clone might still be partially successful
    """
    result_id = f"web_clone_{web_clone_id}"
    
    # Check if this is a Facebook-related error that might be acceptable
    facebook_acceptable_errors = [
        "400 Client Error",
        "403 Forbidden",
        "Rate limit",
        "Access denied"
    ]
    
    is_facebook_url = "facebook.com" in url.lower()
    is_acceptable_error = any(error in error_message for error in facebook_acceptable_errors)
    
    if is_facebook_url and is_acceptable_error:
        # Mark as partial success with explanation
        status = "partial"
        enhanced_error = f"Facebook access restriction (common): {error_message}. This may be expected due to Facebook's anti-scraping measures."
    else:
        status = "failed"
        enhanced_error = error_message
    
    operation_details = {
        "web_clone_id": web_clone_id,
        "clone_name": clone_name,
        "is_facebook_url": is_facebook_url,
        "is_acceptable_error": is_acceptable_error,
        "original_error": error_message,
        "enhanced_error": enhanced_error,
        "timestamp": datetime.utcnow().isoformat(),
        "auto_classification": "Facebook anti-scraping protection detected"
    }
    
    return create_or_update_result_status(
        db=db,
        result_id=result_id,
        result_type="web_clone",
        status=status,
        url=url,
        error_message=enhanced_error,
        operation_details=operation_details,
        threat_id=threat_id,
        protected_profile_id=protected_profile_id,
        web_clone_id=web_clone_id
    )

def get_result_status_summary(db: Session, result_type: str = None) -> dict:
    """
    Get a summary of result statuses
    """
    query = db.query(ResultStatusModel)
    
    if result_type:
        query = query.filter(ResultStatusModel.result_type == result_type)
    
    total = query.count()
    success = query.filter(ResultStatusModel.current_status == "success").count()
    failed = query.filter(ResultStatusModel.current_status == "failed").count()
    error = query.filter(ResultStatusModel.current_status == "error").count()
    partial = query.filter(ResultStatusModel.current_status == "partial").count()
    manual_override = query.filter(ResultStatusModel.manual_override == "true").count()
    
    return {
        "total": total,
        "success": success,
        "failed": failed,
        "error": error,
        "partial": partial,
        "manual_override": manual_override,
        "success_rate": (success / total * 100) if total > 0 else 0
    }

def mark_result_as_manually_fixed(
    db: Session,
    result_id: str,
    new_status: str,
    reason: str,
    modified_by: str = "User"
) -> bool:
    """
    Mark a result as manually fixed/corrected
    """
    try:
        result = db.query(ResultStatusModel).filter(
            ResultStatusModel.result_id == result_id
        ).first()
        
        if not result:
            return False
        
        result.current_status = new_status
        result.manual_override = "true"
        result.modification_reason = reason
        result.modified_by = modified_by
        result.modified_at = datetime.utcnow()
        
        # Clear error if marking as success
        if new_status == "success":
            result.current_error = None
            result.success_reason = reason
        
        db.commit()
        return True
        
    except Exception as e:
        db.rollback()
        print(f"Failed to mark result as manually fixed: {str(e)}")
        return False

# Common error patterns and their suggested status changes
ERROR_PATTERNS = {
    "facebook.com": {
        "400 Client Error": {
            "suggested_status": "partial",
            "reason": "Facebook anti-scraping protection - may be expected",
            "auto_fix": True
        },
        "403 Forbidden": {
            "suggested_status": "partial", 
            "reason": "Facebook access restriction - common for public pages",
            "auto_fix": True
        }
    },
    "twitter.com": {
        "Rate limit": {
            "suggested_status": "partial",
            "reason": "Twitter rate limiting - temporary issue",
            "auto_fix": False
        }
    },
    "instagram.com": {
        "Login required": {
            "suggested_status": "partial",
            "reason": "Instagram requires authentication - expected for private content",
            "auto_fix": True
        }
    }
}

def auto_classify_error(url: str, error_message: str) -> dict:
    """
    Automatically classify errors and suggest status changes
    """
    for domain, patterns in ERROR_PATTERNS.items():
        if domain in url.lower():
            for pattern, classification in patterns.items():
                if pattern.lower() in error_message.lower():
                    return {
                        "domain": domain,
                        "pattern": pattern,
                        "suggested_status": classification["suggested_status"],
                        "reason": classification["reason"],
                        "auto_fix": classification["auto_fix"],
                        "confidence": 0.8
                    }
    
    return {
        "domain": "unknown",
        "pattern": "unknown",
        "suggested_status": "failed",
        "reason": "Unclassified error",
        "auto_fix": False,
        "confidence": 0.1
    }

def apply_auto_fixes(db: Session, limit: int = 100) -> dict:
    """
    Apply automatic fixes to known error patterns
    """
    fixed_count = 0
    processed_count = 0
    
    # Get failed results that haven't been manually overridden
    failed_results = db.query(ResultStatusModel).filter(
        ResultStatusModel.current_status.in_(["failed", "error"]),
        ResultStatusModel.manual_override == "false"
    ).limit(limit).all()
    
    for result in failed_results:
        processed_count += 1
        
        if result.url and result.current_error:
            classification = auto_classify_error(result.url, result.current_error)
            
            if classification["auto_fix"] and classification["confidence"] > 0.7:
                # Apply automatic fix
                result.current_status = classification["suggested_status"]
                result.manual_override = "true"
                result.modification_reason = f"Auto-classified: {classification['reason']}"
                result.modified_by = "System"
                result.modified_at = datetime.utcnow()
                
                if classification["suggested_status"] == "success":
                    result.success_reason = classification["reason"]
                
                fixed_count += 1
    
    db.commit()
    
    return {
        "processed": processed_count,
        "fixed": fixed_count,
        "success_rate": (fixed_count / processed_count * 100) if processed_count > 0 else 0
    }