import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  Alert,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  FormControl,
  InputLabel,
  Select,
  MenuItem
} from '@mui/material'
import {
  AutoFixHigh,
  BugReport,
  CheckCircle,
  Error as ErrorIcon,
  Warning,
  ExpandMore,
  Refresh,
  Psychology,
  Facebook,
  Twitter,
  Instagram,
  Language,
  Edit,
  PlayArrow
} from '@mui/icons-material'

import { updateResultStatus } from '../services/resultStatusService'

interface FailedAnalysis {
  result_id: string
  result_type: string
  url: string
  current_error: string
  classification: {
    domain: string
    pattern: string
    suggested_status: string
    reason: string
    auto_fix: boolean
    confidence: number
  }
  suggested_fix: {
    new_status: string
    reason: string
    confidence: number
    auto_applicable: boolean
  }
}

interface AnalysisResponse {
  total_analyzed: number
  auto_fixable: number
  high_confidence_suggestions: number
  analysis: FailedAnalysis[]
  summary: {
    facebook_errors: number
    twitter_errors: number
    instagram_errors: number
    other_errors: number
  }
}

interface FailedResultsAnalyzerProps {
  threatId?: number
  protectedProfileId?: number
  onStatusUpdated?: () => void
}

const FailedResultsAnalyzer: React.FC<FailedResultsAnalyzerProps> = ({
  threatId: _threatId,
  protectedProfileId: _protectedProfileId,
  onStatusUpdated
}) => {
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [autoFixing, setAutoFixing] = useState(false)
  const [selectedResultType, setSelectedResultType] = useState('')
  const [fixDialog, setFixDialog] = useState<{
    open: boolean
    item: FailedAnalysis | null
  }>({
    open: false,
    item: null
  })

  useEffect(() => {
    loadAnalysis()
  }, [selectedResultType])

  const loadAnalysis = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (selectedResultType) params.append('result_type', selectedResultType)
      params.append('limit', '100')

      const response = await fetch(`/api/result-status/failed-analysis?${params}`)
      if (response.ok) {
        const data = await response.json()
        setAnalysis(data)
      }
    } catch (error) {
      console.error('Failed to load analysis:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAutoFix = async () => {
    setAutoFixing(true)
    try {
      const response = await fetch('/api/result-status/auto-fix', {
        method: 'POST'
      })
      
      if (response.ok) {
        const result = await response.json()
        alert(`Auto-fix completed: ${result.fixed} out of ${result.processed} results fixed`)
        loadAnalysis()
        if (onStatusUpdated) {
          onStatusUpdated()
        }
      }
    } catch (error) {
      console.error('Failed to apply auto-fix:', error)
    } finally {
      setAutoFixing(false)
    }
  }

  const handleManualFix = async (item: FailedAnalysis) => {
    try {
      await updateResultStatus(item.result_id, {
        current_status: item.suggested_fix.new_status,
        modification_reason: `Applied suggested fix: ${item.suggested_fix.reason}`,
        manual_override: 'true',
        modified_by: 'User'
      })

      setFixDialog({ open: false, item: null })
      loadAnalysis()
      if (onStatusUpdated) {
        onStatusUpdated()
      }
    } catch (error) {
      console.error('Failed to apply manual fix:', error)
    }
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'success'
    if (confidence >= 0.6) return 'warning'
    return 'error'
  }

  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 0.8) return 'High'
    if (confidence >= 0.6) return 'Medium'
    return 'Low'
  }

  const getDomainIcon = (domain: string) => {
    switch (domain.toLowerCase()) {
      case 'facebook.com':
        return <Facebook color="primary" />
      case 'twitter.com':
        return <Twitter color="info" />
      case 'instagram.com':
        return <Instagram color="secondary" />
      default:
        return <Language />
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle color="success" />
      case 'partial':
        return <Warning color="warning" />
      case 'failed':
      case 'error':
        return <ErrorIcon color="error" />
      default:
        return <BugReport />
    }
  }

  if (!analysis && !loading) {
    return (
      <Card>
        <CardContent>
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <BugReport sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              Failed Results Analyzer
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Analyze failed operations and get intelligent suggestions for fixes
            </Typography>
            <Button
              variant="contained"
              startIcon={<Psychology />}
              onClick={loadAnalysis}
            >
              Start Analysis
            </Button>
          </Box>
        </CardContent>
      </Card>
    )
  }

  return (
    <Box>
      <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <BugReport />
        Failed Results Analyzer
      </Typography>

      {/* Controls */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <FormControl fullWidth size="small">
                <InputLabel>Filter by Type</InputLabel>
                <Select
                  value={selectedResultType}
                  onChange={(e) => setSelectedResultType(e.target.value)}
                >
                  <MenuItem value="">All Types</MenuItem>
                  <MenuItem value="screenshot">Screenshots</MenuItem>
                  <MenuItem value="web_clone">Web Clones</MenuItem>
                  <MenuItem value="state_capture">State Captures</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={8}>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  startIcon={<Refresh />}
                  onClick={loadAnalysis}
                  disabled={loading}
                  size="small"
                >
                  Refresh
                </Button>
                <Button
                  startIcon={<AutoFixHigh />}
                  onClick={handleAutoFix}
                  disabled={autoFixing || !analysis?.auto_fixable}
                  variant="contained"
                  color="success"
                  size="small"
                >
                  Auto-Fix ({analysis?.auto_fixable || 0})
                </Button>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Loading */}
      {(loading || autoFixing) && (
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <LinearProgress sx={{ mb: 1 }} />
            <Typography variant="body2">
              {loading ? 'Analyzing failed results...' : 'Applying automatic fixes...'}
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* Summary */}
      {analysis && (
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Total Analyzed
                </Typography>
                <Typography variant="h4">
                  {analysis.total_analyzed}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Auto-Fixable
                </Typography>
                <Typography variant="h4" color="success.main">
                  {analysis.auto_fixable}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  High Confidence
                </Typography>
                <Typography variant="h4" color="info.main">
                  {analysis.high_confidence_suggestions}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Facebook Errors
                </Typography>
                <Typography variant="h4" color="primary.main">
                  {analysis.summary.facebook_errors}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Error Breakdown */}
      {analysis && analysis.summary && (
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Error Breakdown by Platform
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={6} sm={3}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Facebook color="primary" />
                  <Box>
                    <Typography variant="body2">Facebook</Typography>
                    <Typography variant="h6">{analysis.summary.facebook_errors}</Typography>
                  </Box>
                </Box>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Twitter color="info" />
                  <Box>
                    <Typography variant="body2">Twitter</Typography>
                    <Typography variant="h6">{analysis.summary.twitter_errors}</Typography>
                  </Box>
                </Box>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Instagram color="secondary" />
                  <Box>
                    <Typography variant="body2">Instagram</Typography>
                    <Typography variant="h6">{analysis.summary.instagram_errors}</Typography>
                  </Box>
                </Box>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Language />
                  <Box>
                    <Typography variant="body2">Other</Typography>
                    <Typography variant="h6">{analysis.summary.other_errors}</Typography>
                  </Box>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Analysis Results */}
      {analysis && analysis.analysis.length > 0 && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Detailed Analysis & Suggestions
            </Typography>

            {/* Special Alert for Facebook Errors */}
            {analysis.summary.facebook_errors > 0 && (
              <Alert severity="info" sx={{ mb: 2 }}>
                <Typography variant="body2">
                  <strong>Facebook Errors Detected:</strong> {analysis.summary.facebook_errors} Facebook-related errors found. 
                  These are often due to Facebook's anti-scraping protection and may be acceptable. 
                  Consider marking them as "partial" success if the operation achieved its intended purpose.
                </Typography>
              </Alert>
            )}

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {analysis.analysis.map((item) => (
                <Accordion key={item.result_id}>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {getDomainIcon(item.classification.domain)}
                        <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                          {item.result_id}
                        </Typography>
                      </Box>
                      <Chip
                        size="small"
                        label={`${getConfidenceLabel(item.classification.confidence)} Confidence`}
                        color={getConfidenceColor(item.classification.confidence)}
                        variant="outlined"
                      />
                      {item.suggested_fix.auto_applicable && (
                        <Chip
                          size="small"
                          label="Auto-Fixable"
                          color="success"
                          variant="outlined"
                        />
                      )}
                      <Box sx={{ flexGrow: 1 }} />
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {getStatusIcon(item.suggested_fix.new_status)}
                        <Typography variant="body2">
                          → {item.suggested_fix.new_status}
                        </Typography>
                      </Box>
                    </Box>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Grid container spacing={2}>
                      <Grid item xs={12} md={6}>
                        <Typography variant="subtitle2" gutterBottom>
                          Current Error:
                        </Typography>
                        <Alert severity="error" sx={{ mb: 2 }}>
                          <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                            {item.current_error}
                          </Typography>
                        </Alert>
                        
                        <Typography variant="subtitle2" gutterBottom>
                          URL:
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 2, wordBreak: 'break-all' }}>
                          {item.url}
                        </Typography>
                      </Grid>
                      
                      <Grid item xs={12} md={6}>
                        <Typography variant="subtitle2" gutterBottom>
                          Suggested Fix:
                        </Typography>
                        <Alert severity="success" sx={{ mb: 2 }}>
                          <Typography variant="body2">
                            <strong>New Status:</strong> {item.suggested_fix.new_status}
                          </Typography>
                          <Typography variant="body2">
                            <strong>Reason:</strong> {item.suggested_fix.reason}
                          </Typography>
                          <Typography variant="body2">
                            <strong>Confidence:</strong> {Math.round(item.classification.confidence * 100)}%
                          </Typography>
                        </Alert>

                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Button
                            size="small"
                            startIcon={<Edit />}
                            onClick={() => setFixDialog({ open: true, item })}
                            variant="contained"
                          >
                            Apply Fix
                          </Button>
                          {item.suggested_fix.auto_applicable && (
                            <Chip
                              label="Recommended for Auto-Fix"
                              color="success"
                              size="small"
                            />
                          )}
                        </Box>
                      </Grid>
                    </Grid>
                  </AccordionDetails>
                </Accordion>
              ))}
            </Box>
          </CardContent>
        </Card>
      )}

      {/* No Results */}
      {analysis && analysis.analysis.length === 0 && (
        <Alert severity="success">
          <Typography variant="body2">
            Great! No failed results found that need attention. All operations appear to be working correctly.
          </Typography>
        </Alert>
      )}

      {/* Fix Confirmation Dialog */}
      <Dialog
        open={fixDialog.open}
        onClose={() => setFixDialog({ open: false, item: null })}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Apply Suggested Fix
        </DialogTitle>
        <DialogContent>
          {fixDialog.item && (
            <Box>
              <Typography variant="body2" sx={{ mb: 2 }}>
                <strong>Result ID:</strong> {fixDialog.item.result_id}
              </Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
                <strong>URL:</strong> {fixDialog.item.url}
              </Typography>
              
              <Alert severity="info" sx={{ mb: 2 }}>
                <Typography variant="body2">
                  This will change the status from <strong>failed</strong> to <strong>{fixDialog.item.suggested_fix.new_status}</strong>
                </Typography>
              </Alert>

              <Typography variant="subtitle2" gutterBottom>
                Reason for Change:
              </Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
                {fixDialog.item.suggested_fix.reason}
              </Typography>

              <Typography variant="subtitle2" gutterBottom>
                Original Error:
              </Typography>
              <Alert severity="error">
                <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                  {fixDialog.item.current_error}
                </Typography>
              </Alert>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFixDialog({ open: false, item: null })}>
            Cancel
          </Button>
          <Button
            onClick={() => fixDialog.item && handleManualFix(fixDialog.item)}
            variant="contained"
            startIcon={<PlayArrow />}
          >
            Apply Fix
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default FailedResultsAnalyzer
