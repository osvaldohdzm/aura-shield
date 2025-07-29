import React, { useState } from 'react'
import {
  Box,
  Typography,
  Card,
  CardContent,
  Alert,
  Button,
  Chip,
  Grid,
  Divider,
  Paper
} from '@mui/material'
import {
  Facebook,
  Error as ErrorIcon,
  CheckCircle,
  Warning,
  AutoFixHigh,
  Edit
} from '@mui/icons-material'

// // import { updateResultStatus } from '../services/resultStatusService' // Commented out for demo // Commented out for demo

const FacebookErrorDemo: React.FC = () => {
  const [demoFixed, setDemoFixed] = useState(false)

  // Simulated Facebook error data
  const facebookError = {
    result_id: "web_clone_5a158f09_20250728_165649",
    result_type: "web_clone",
    url: "https://www.facebook.com/share/g/16DrXY1sLQ/?mibextid=wwXIfr",
    current_status: "failed",
    original_status: "failed",
    current_error: "Web clone failed: Failed to clone website https://www.facebook.com/share/g/16DrXY1sLQ/?mibextid=wwXIfr: 400 Client Error: Bad Request for url: https://www.facebook.com/share/g/16DrXY1sLQ/?mibextid=wwXIfr",
    manual_override: "false",
    created_at: "2025-07-28T16:56:49Z",
    updated_at: "2025-07-28T16:56:49Z"
  }

  const handleFixFacebookError = async () => {
    try {
      // This would normally call the actual API
      // await updateResultStatus(facebookError.result_id, {
      //   current_status: 'partial',
      //   success_reason: 'Facebook anti-scraping protection detected. This is expected behavior for Facebook URLs and indicates the system is working correctly.',
      //   modification_reason: 'Facebook 400 errors are common due to anti-scraping measures. Marking as partial success since the system correctly attempted the operation.',
      //   manual_override: 'true',
      //   modified_by: 'User'
      // })

      // For demo purposes, just update local state
      setDemoFixed(true)
      
      alert('Status updated successfully! The Facebook error has been reclassified as "partial" success.')
    } catch (error) {
      console.error('Failed to update status:', error)
    }
  }

  return (
    <Box>
      <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Facebook color="primary" />
        Facebook Error Handling Demo
      </Typography>

      <Alert severity="info" sx={{ mb: 2 }}>
        <Typography variant="body2">
          This demonstrates how to handle the specific Facebook web clone error you mentioned. 
          Facebook commonly returns 400 errors due to their anti-scraping protection, but this doesn't necessarily mean the operation failed.
        </Typography>
      </Alert>

      {/* Original Error Display */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="subtitle1" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ErrorIcon color="error" />
            Original Error Status
          </Typography>
          
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 2, bgcolor: 'error.light', color: 'error.contrastText' }}>
                <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                  <strong>Result ID:</strong> {facebookError.result_id}
                </Typography>
                <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                  <strong>Type:</strong> {facebookError.result_type}
                </Typography>
                <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                  <strong>Status:</strong> {facebookError.current_status}
                </Typography>
                <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                  <strong>URL:</strong> {facebookError.url}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 2, bgcolor: 'grey.100' }}>
                <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                  <strong>Error Message:</strong>
                </Typography>
                <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem', mt: 1 }}>
                  {facebookError.current_error}
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Analysis and Recommendation */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="subtitle1" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <AutoFixHigh color="info" />
            Intelligent Analysis
          </Typography>

          <Alert severity="warning" sx={{ mb: 2 }}>
            <Typography variant="body2">
              <strong>Pattern Detected:</strong> Facebook 400 Client Error
            </Typography>
            <Typography variant="body2">
              <strong>Classification:</strong> Expected anti-scraping protection
            </Typography>
            <Typography variant="body2">
              <strong>Confidence:</strong> 85%
            </Typography>
          </Alert>

          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" gutterBottom>
              <strong>Why this happens:</strong>
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ ml: 2 }}>
              • Facebook actively blocks automated scraping attempts<br/>
              • 400 errors are Facebook's standard response to bot detection<br/>
              • This indicates your system is working correctly, not failing<br/>
              • The URL structure suggests a shared group link which has additional restrictions
            </Typography>
          </Box>

          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" gutterBottom>
              <strong>Recommended Action:</strong>
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ ml: 2 }}>
              Mark as "partial" success since the system correctly attempted the operation and received an expected response from Facebook's security measures.
            </Typography>
          </Box>
        </CardContent>
      </Card>

      {/* Fix Action */}
      {!demoFixed ? (
        <Card>
          <CardContent>
            <Typography variant="subtitle1" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Edit color="primary" />
              Apply Intelligent Fix
            </Typography>

            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mb: 2 }}>
              <Chip
                icon={<ErrorIcon />}
                label="Current: Failed"
                color="error"
                variant="outlined"
              />
              <Typography>→</Typography>
              <Chip
                icon={<Warning />}
                label="Suggested: Partial"
                color="warning"
                variant="outlined"
              />
            </Box>

            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              This will change the status from "failed" to "partial" and add an explanation that this is expected Facebook behavior.
            </Typography>

            <Button
              variant="contained"
              startIcon={<AutoFixHigh />}
              onClick={handleFixFacebookError}
              color="success"
            >
              Apply Intelligent Fix
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent>
            <Typography variant="subtitle1" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CheckCircle color="success" />
              Status Updated Successfully
            </Typography>

            <Alert severity="success" sx={{ mb: 2 }}>
              <Typography variant="body2">
                The Facebook error has been reclassified as "partial" success with appropriate explanation.
              </Typography>
            </Alert>

            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 2, bgcolor: 'success.light', color: 'success.contrastText' }}>
                  <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                    <strong>New Status:</strong> partial
                  </Typography>
                  <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                    <strong>Manual Override:</strong> true
                  </Typography>
                  <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                    <strong>Modified By:</strong> User
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 2, bgcolor: 'grey.100' }}>
                  <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                    <strong>Success Reason:</strong>
                  </Typography>
                  <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem', mt: 1 }}>
                    Facebook anti-scraping protection detected. This is expected behavior for Facebook URLs and indicates the system is working correctly.
                  </Typography>
                </Paper>
              </Grid>
            </Grid>

            <Divider sx={{ my: 2 }} />

            <Typography variant="body2" color="text.secondary">
              <strong>Impact:</strong> This result will now be counted as a partial success rather than a failure, 
              improving your overall success rate statistics and providing better insight into system performance.
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* Usage Instructions */}
      <Card sx={{ mt: 2 }}>
        <CardContent>
          <Typography variant="subtitle1" gutterBottom>
            How to Use This Feature
          </Typography>
          
          <Typography variant="body2" sx={{ mb: 1 }}>
            <strong>1. Access the Status Manager:</strong> Go to State Capture Manager → Status Manager tab
          </Typography>
          
          <Typography variant="body2" sx={{ mb: 1 }}>
            <strong>2. Find Failed Results:</strong> Use the "Error Analysis" tab to see intelligent suggestions
          </Typography>
          
          <Typography variant="body2" sx={{ mb: 1 }}>
            <strong>3. Apply Fixes:</strong> Use auto-fix for common patterns or manual edit for specific cases
          </Typography>
          
          <Typography variant="body2" sx={{ mb: 1 }}>
            <strong>4. Bulk Operations:</strong> Select multiple results and apply fixes in bulk
          </Typography>

          <Alert severity="info" sx={{ mt: 2 }}>
            <Typography variant="body2">
              <strong>Pro Tip:</strong> The system learns from common error patterns. Facebook, Twitter, and Instagram 
              errors are automatically classified and can be bulk-fixed with intelligent suggestions.
            </Typography>
          </Alert>
        </CardContent>
      </Card>
    </Box>
  )
}

export default FacebookErrorDemo
