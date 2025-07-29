# Manual Status Editing Guide

## Overview

This guide explains how to use the new manual status editing functionality in Aura Shield. This feature allows you to manually change the success/failure status of operations, which is particularly useful for handling false negatives or operations that appear to have failed but actually worked correctly.

## Key Features

### 1. Result Status Management
- **Manual Override**: Change any operation status from failed to success (or vice versa)
- **Audit Trail**: Track who made changes and why
- **Bulk Operations**: Update multiple results at once
- **Intelligent Suggestions**: Get AI-powered recommendations for common error patterns

### 2. Error Analysis
- **Pattern Recognition**: Automatically identify common error patterns (Facebook, Twitter, Instagram)
- **Auto-Fix**: Apply fixes automatically for known acceptable errors
- **Confidence Scoring**: Get confidence ratings for suggested fixes
- **Platform-Specific Handling**: Special logic for social media platform restrictions

### 3. Facebook Error Handling
The system specifically handles the Facebook error you mentioned:
```
Web clone failed: Failed to clone website https://www.facebook.com/share/g/16DrXY1sLQ/?mibextid=wwXIfr: 400 Client Error: Bad Request
```

This error is automatically classified as "acceptable" because:
- Facebook actively blocks scraping attempts
- 400 errors are Facebook's standard anti-bot response
- The system working correctly by attempting the operation
- The URL structure indicates additional restrictions

## How to Use

### Accessing the Status Manager

1. **Navigate to State Capture Manager**
   - Go to your main dashboard
   - Select "State Capture Manager"
   - Click on the "Status Manager" tab

2. **View Current Statuses**
   - See all operation results with their current status
   - Filter by type (screenshot, web_clone, state_capture)
   - Filter by status (success, failed, error, partial)
   - View manual overrides vs original statuses

### Manual Status Editing

#### Single Result Edit
1. **Find the Result**: Use filters to locate the specific result
2. **Click Edit**: Click the edit icon next to the result
3. **Choose New Status**: Select from success, failed, error, or partial
4. **Provide Reason**: Explain why you're changing the status
5. **Save Changes**: The system will track your modification

#### Quick Actions
For common scenarios, use quick action buttons:
- **Mark as Success**: For operations that worked despite error messages
- **Mark as Failed**: For operations that appeared successful but didn't work
- **Mark as Partial**: For operations that partially succeeded

#### Bulk Operations
1. **Select Multiple Results**: Use checkboxes to select results
2. **Choose Bulk Action**: Click "Bulk Edit Status"
3. **Set New Status**: Choose the status for all selected items
4. **Provide Reason**: Explain the bulk change
5. **Apply**: All selected results will be updated

### Error Analysis & Auto-Fix

#### Intelligent Analysis
1. **Go to Error Analysis Tab**: In the Status Manager
2. **View Suggestions**: See AI-powered recommendations for failed results
3. **Review Confidence**: Check confidence scores for suggestions
4. **Apply Fixes**: Use suggested fixes or create custom ones

#### Auto-Fix Feature
1. **Click Auto-Fix**: For results with high-confidence suggestions
2. **Review Changes**: See what will be changed before applying
3. **Confirm**: Apply automatic fixes to multiple results at once

### Handling Specific Error Types

#### Facebook Errors (400 Client Error)
**Recommended Action**: Mark as "partial" success
**Reason**: Facebook's anti-scraping protection is working as expected

```json
{
  "current_status": "partial",
  "success_reason": "Facebook anti-scraping protection detected. This is expected behavior and indicates the system is working correctly.",
  "modification_reason": "Facebook 400 errors are common due to anti-scraping measures."
}
```

#### Twitter Rate Limiting
**Recommended Action**: Mark as "partial" success
**Reason**: Rate limiting is temporary and expected

#### Instagram Login Required
**Recommended Action**: Mark as "partial" success  
**Reason**: Authentication requirements are expected for private content

## API Endpoints

### Manual Status Updates
```http
PUT /api/result-status/{result_id}
Content-Type: application/json

{
  "current_status": "partial",
  "success_reason": "Operation worked despite error message",
  "modification_reason": "Manual verification confirmed success",
  "manual_override": "true",
  "modified_by": "User"
}
```

### Bulk Updates
```http
POST /api/result-status/bulk-update
Content-Type: application/json

{
  "result_ids": ["web_clone_123", "web_clone_124"],
  "new_status": "partial",
  "modification_reason": "Facebook anti-scraping protection",
  "modified_by": "User"
}
```

### Auto-Fix
```http
POST /api/result-status/auto-fix?limit=100
```

### Error Analysis
```http
GET /api/result-status/failed-analysis?result_type=web_clone&limit=50
```

## Best Practices

### When to Mark as Success
- Operation achieved its intended purpose despite error messages
- Error is due to expected platform restrictions (Facebook, Twitter, etc.)
- Manual verification confirms the operation worked
- False negative due to overly strict error detection

### When to Mark as Partial
- Operation partially succeeded (some data retrieved, some failed)
- Expected platform restrictions encountered
- Rate limiting or temporary issues
- Authentication requirements for private content

### When to Mark as Failed
- Operation genuinely failed to achieve its purpose
- Error indicates a real problem that needs fixing
- Manual verification confirms failure
- False positive that appeared successful but didn't work

### Documentation Requirements
Always provide clear reasons for status changes:
- **What happened**: Describe the original error
- **Why changing**: Explain the reason for the status change
- **Evidence**: Mention any manual verification performed
- **Impact**: Note how this affects the overall assessment

## Examples

### Example 1: Facebook Web Clone Error
```
Original Status: failed
Original Error: "400 Client Error: Bad Request"
New Status: partial
Reason: "Facebook anti-scraping protection is expected behavior. The system correctly attempted the operation and received Facebook's standard anti-bot response."
```

### Example 2: Screenshot Success Despite Error
```
Original Status: failed
Original Error: "Timeout waiting for page load"
New Status: success
Reason: "Manual verification shows screenshot was captured successfully. Timeout occurred after image was saved."
```

### Example 3: Bulk Fix for Social Media Restrictions
```
Selected: 15 Facebook/Instagram results
New Status: partial
Reason: "Social media platform restrictions are expected. These represent normal anti-scraping behavior, not system failures."
```

## Monitoring and Reporting

### Status Summary
- View overall success rates including manual overrides
- Track manual intervention frequency
- Monitor auto-fix effectiveness
- Analyze error patterns by platform

### Audit Trail
- All status changes are logged with timestamps
- User attribution for manual changes
- Reason tracking for all modifications
- Original vs current status comparison

### Performance Metrics
- Success rate before/after manual corrections
- Most common error patterns
- Auto-fix success rate
- Manual intervention trends

## Troubleshooting

### Common Issues

**Q: Status change not saving**
A: Check that you provided a modification reason and the new status is different from the current status.

**Q: Auto-fix not working**
A: Ensure there are failed results with high-confidence suggestions. Check the error analysis tab first.

**Q: Bulk update failed**
A: Verify all selected result IDs exist and you have permission to modify them.

**Q: Can't find specific result**
A: Use the filters to narrow down results by type, status, or time period.

### Getting Help

1. **Check the Error Analysis**: Often provides automatic suggestions
2. **Review Similar Cases**: Look for patterns in other results
3. **Use Quick Actions**: Pre-configured actions for common scenarios
4. **Contact Support**: For complex cases or system issues

## Integration with Existing Workflows

### State Capture Manager
The status editing functionality is integrated into the existing State Capture Manager:
- New "Status Manager" tab for manual editing
- "Error Analysis" tab for intelligent suggestions
- Seamless integration with existing capture workflows

### Threat Management
Status changes affect threat assessment:
- Improved accuracy in threat detection
- Better false positive/negative handling
- Enhanced reporting for security teams

### Monitoring and Alerting
Manual status changes are considered in:
- Success rate calculations
- Alert thresholds
- Performance dashboards
- Automated reporting

This functionality significantly improves the accuracy of your operation assessments and reduces false negatives from platform-specific restrictions like Facebook's anti-scraping measures.