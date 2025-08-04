import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  IconButton,
  Alert,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Tabs,
  Tab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material'
import {
  PhotoCamera,
  Timeline as TimelineIcon,
  Delete,
  Visibility,
  Download,
  Folder,
  Image,
  Web,
  CheckCircle,
  Error as ErrorIcon,
  Refresh,
  CleaningServices,
  Assessment,
  Archive,
  Launch,
  ManageAccounts
} from '@mui/icons-material'

import ResultStatusManager from './ResultStatusManager'
import ScreenshotManager from './ScreenshotManager'
import { getScreenshotUrl, getEvidenceScreenshotUrl } from '../services/screenshotService'

interface StateCaptureManagerProps {
  threatId?: number
  profileId?: number
  initialUrl?: string
}

interface StateCaptureResult {
  capture_id: string
  url: string
  timestamp: string
  capture_type: string
  success: boolean
  errors: string[]
  screenshot?: any
  web_clone?: any
  threat_id?: number
  profile_id?: number
}

interface EvidenceTimelineItem {
  capture_id: string
  url: string
  timestamp: string
  capture_type: string
  success: boolean
  screenshot?: any
  web_clone?: any
  title?: string
  description?: string
}

interface WebClone {
  clone_name: string
  original_url: string
  title: string
  files_downloaded: number
  total_size: number
  zip_size: number
  created_at: string
}

const StateCaptureManager: React.FC<StateCaptureManagerProps> = ({
  threatId,
  profileId,
  initialUrl = ''
}) => {
  // State management
  const [activeTab, setActiveTab] = useState(0)
  const [url, setUrl] = useState(initialUrl)
  const [captureType, setCaptureType] = useState('both')
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<StateCaptureResult | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isCleaningUp, setIsCleaningUp] = useState(false)
  const [evidenceTimeline, setEvidenceTimeline] = useState<EvidenceTimelineItem[]>([])
  const [webClones, setWebClones] = useState<WebClone[]>([])
  const [stats, setStats] = useState<any>(null)
  const [previewDialog, setPreviewDialog] = useState(false)
  const [selectedScreenshot, setSelectedScreenshot] = useState<any>(null)

  // Filters
  const [timelineFilters] = useState({
    daysBack: 30,
    url: '',
    limit: 50
  })

  useEffect(() => {
    loadEvidenceTimeline()
    loadWebClones()
    loadStats()
  }, [threatId, profileId])

  const loadEvidenceTimeline = async () => {
    setIsRefreshing(true)
    try {
      const params = new URLSearchParams()
      if (threatId) params.append('threat_id', threatId.toString())
      if (profileId) params.append('profile_id', profileId.toString())
      params.append('days_back', timelineFilters.daysBack.toString())
      params.append('limit', timelineFilters.limit.toString())
      if (timelineFilters.url) params.append('url', timelineFilters.url)

      const response = await fetch(`/api/evidence-timeline?${params}`)
      if (response.ok) {
        const data = await response.json()
        setEvidenceTimeline(data.timeline)
      }
    } catch (error) {
      console.error('Failed to load evidence timeline:', error)
    } finally {
      setIsRefreshing(false)
    }
  }

  const loadWebClones = async () => {
    setIsRefreshing(true)
    try {
      const response = await fetch('/api/web-clones')
      if (response.ok) {
        const data = await response.json()
        setWebClones(data.clones)
      }
    } catch (error) {
      console.error('Failed to load web clones:', error)
    } finally {
      setIsRefreshing(false)
    }
  }

  const loadStats = async () => {
    try {
      const response = await fetch('/api/evidence-timeline/stats')
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Failed to load stats:', error)
    }
  }

  const handleStateCapture = async () => {
    if (!url.trim()) return

    setIsLoading(true)
    try {
      const endpoint = threatId
        ? `/api/threats/${threatId}/state-capture`
        : profileId
          ? `/api/protected-profiles/${profileId}/state-capture`
          : '/api/state-capture/capture'

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url: url.trim(),
          capture_type: captureType
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setResult(data)

        // Reload timeline and stats
        loadEvidenceTimeline()
        loadStats()

        if (captureType === 'clone' || captureType === 'both') {
          loadWebClones()
        }
      } else {
        throw new Error('Failed to capture state')
      }
    } catch (error) {
      console.error('State capture failed:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteEvidence = async (captureId: string) => {
    try {
      // Using the correct evidence timeline delete endpoint
      const response = await fetch(`/api/evidence-timeline/${captureId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        const result = await response.json()
        console.log('Evidence deleted:', result)
        loadEvidenceTimeline()
        loadStats()
      } else {
        const errorData = await response.json().catch(() => ({ detail: 'Failed to delete evidence' }))
        console.error('Delete failed:', errorData)
        alert(`Failed to delete evidence: ${errorData.detail || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Failed to delete evidence:', error)
      alert('Failed to delete evidence. Please try again.')
    }
  }

  const handleDeleteWebClone = async (cloneName: string) => {
    try {
      const response = await fetch(`/api/web-clones/${cloneName}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        loadWebClones()
        loadStats()
      }
    } catch (error) {
      console.error('Failed to delete web clone:', error)
    }
  }

  const handleDownloadClone = (cloneName: string) => {
    window.open(`/api/web-clones/${cloneName}/download`, '_blank')
  }

  const handleViewClone = (cloneName: string) => {
    window.open(`/api/web-clones/${cloneName}/view/index.html`, '_blank')
  }

  const handleCleanupEvidence = async () => {
    setIsCleaningUp(true)
    try {
      const response = await fetch('/api/evidence-timeline/clean', {
        method: 'POST'
      })

      if (response.ok) {
        const result = await response.json()
        alert(`Clean completed! Removed ${result.total_items || 0} evidence items (${result.deleted_screenshots || 0} screenshots, ${result.deleted_clones || 0} clones, ${result.deleted_files || 0} files).`)
        loadEvidenceTimeline()
        loadWebClones()
        loadStats()
      } else {
        alert('Clean failed. Please try again.')
      }
    } catch (error) {
      console.error('Failed to clean evidence:', error)
      alert('Clean failed. Please try again.')
    } finally {
      setIsCleaningUp(false)
    }
  }

  const handlePreviewScreenshot = (item: EvidenceTimelineItem) => {
    setSelectedScreenshot(item)
    setPreviewDialog(true)
  }



  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleString()
  }

  const getCaptureTypeIcon = (type: string) => {
    switch (type) {
      case 'screenshot':
        return <PhotoCamera color="primary" />
      case 'clone':
        return <Web color="secondary" />
      case 'both':
        return <Archive color="action" />
      default:
        return <Folder />
    }
  }

  const getStatusIcon = (success: boolean) => {
    return success ? <CheckCircle color="success" /> : <ErrorIcon color="error" />
  }

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        State Capture Manager
      </Typography>

      <Tabs value={activeTab} onChange={(_, newValue) => setActiveTab(newValue)} sx={{ mb: 2 }}>
        <Tab label="Capture" icon={<PhotoCamera />} />
        <Tab label="Timeline" icon={<TimelineIcon />} />
        <Tab label="Web Clones" icon={<Web />} />
        <Tab label="Screenshots" icon={<Image />} />
        <Tab label="Statistics" icon={<Assessment />} />
        <Tab label="Status Manager" icon={<ManageAccounts />} />
      </Tabs>

      {/* Capture Tab */}
      {activeTab === 0 && (
        <Box>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Capture Website State
              </Typography>

              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={12} md={8}>
                  <TextField
                    fullWidth
                    label="Website URL"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://example.com"
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <FormControl fullWidth>
                    <InputLabel>Capture Type</InputLabel>
                    <Select
                      value={captureType}
                      onChange={(e) => setCaptureType(e.target.value)}
                    >
                      <MenuItem value="screenshot">Screenshot Only</MenuItem>
                      <MenuItem value="clone">Web Clone Only</MenuItem>
                      <MenuItem value="both">Both (Complete State)</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>

              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <Button
                  variant="contained"
                  startIcon={getCaptureTypeIcon(captureType)}
                  onClick={handleStateCapture}
                  disabled={isLoading || !url.trim()}
                  size="large"
                >
                  Capture State
                </Button>

                <Chip
                  label={`${captureType === 'both' ? 'Complete' : captureType === 'screenshot' ? 'Screenshot' : 'Web Clone'} Capture`}
                  color="primary"
                  variant="outlined"
                />
              </Box>
            </CardContent>
          </Card>

          {/* Loading Progress */}
          {isLoading && (
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <LinearProgress sx={{ mb: 1 }} />
                <Typography variant="body2">
                  Capturing website state... This may take a few minutes for complete captures.
                </Typography>
              </CardContent>
            </Card>
          )}

          {/* Results */}
          {result && (
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Capture Results
                </Typography>

                <Grid container spacing={2} sx={{ mb: 2 }}>
                  <Grid item xs={12} sm={6} md={3}>
                    <Alert severity={result.success ? "success" : "error"}>
                      Status: {result.success ? "Success" : "Failed"}
                    </Alert>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Alert severity="info">
                      Type: {result.capture_type}
                    </Alert>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Alert severity="info">
                      ID: {result.capture_id}
                    </Alert>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Alert severity="info">
                      Time: {formatDate(result.timestamp)}
                    </Alert>
                  </Grid>
                </Grid>

                {result.errors.length > 0 && (
                  <Alert severity="warning" sx={{ mb: 2 }}>
                    Errors: {result.errors.join(', ')}
                  </Alert>
                )}

                <Grid container spacing={2}>
                  {result.screenshot && (
                    <Grid item xs={12} md={6}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="subtitle1" gutterBottom>
                            Screenshot
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Status: {result.screenshot.success ? 'Success' : 'Failed'}
                          </Typography>
                          {result.screenshot.id && (
                            <Button
                              size="small"
                              startIcon={<Visibility />}
                              onClick={() => window.open(getScreenshotUrl(result.screenshot.id), '_blank')}
                              sx={{ mt: 1 }}
                            >
                              View Screenshot
                            </Button>
                          )}
                        </CardContent>
                      </Card>
                    </Grid>
                  )}

                  {result.web_clone && (
                    <Grid item xs={12} md={6}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="subtitle1" gutterBottom>
                            Web Clone
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Status: {result.web_clone.success ? 'Success' : 'Failed'}
                          </Typography>
                          {result.web_clone.success && (
                            <Box sx={{ mt: 1 }}>
                              <Typography variant="body2">
                                Files: {result.web_clone.files_downloaded}
                              </Typography>
                              <Typography variant="body2">
                                Size: {formatFileSize(result.web_clone.total_size)}
                              </Typography>
                              <Box sx={{ mt: 1, display: 'flex', gap: 1 }}>
                                <Button
                                  size="small"
                                  startIcon={<Launch />}
                                  onClick={() => handleViewClone(result.web_clone.clone_name)}
                                >
                                  View
                                </Button>
                                <Button
                                  size="small"
                                  startIcon={<Download />}
                                  onClick={() => handleDownloadClone(result.web_clone.clone_name)}
                                >
                                  Download
                                </Button>
                              </Box>
                            </Box>
                          )}
                        </CardContent>
                      </Card>
                    </Grid>
                  )}
                </Grid>
              </CardContent>
            </Card>
          )}
        </Box>
      )}

      {/* Timeline Tab */}
      {activeTab === 1 && (
        <Box>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">
                  Evidence Timeline
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button
                    startIcon={<Refresh />}
                    onClick={loadEvidenceTimeline}
                    size="small"
                    disabled={isRefreshing}
                  >
                    {isRefreshing ? 'Refreshing...' : 'Refresh'}
                  </Button>
                  <Button
                    startIcon={<CleaningServices />}
                    onClick={handleCleanupEvidence}
                    size="small"
                    color="warning"
                    disabled={isCleaningUp}
                  >
                    {isCleaningUp ? 'Cleaning...' : 'Clean'}
                  </Button>
                </Box>
              </Box>

              {evidenceTimeline.length > 0 ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {evidenceTimeline.map((item) => (
                    <Card key={item.capture_id} variant="outlined">
                      <CardContent>
                        <Box sx={{ display: 'flex', gap: 2 }}>
                          {/* Screenshot Image */}
                          {item.screenshot && item.screenshot.screenshot_path && (
                            <Box sx={{ flexShrink: 0 }}>
                              <img
                                src={getEvidenceScreenshotUrl(item.capture_id)}
                                alt={item.title || 'Screenshot'}
                                style={{
                                  width: '200px',
                                  height: '150px',
                                  objectFit: 'cover',
                                  borderRadius: '4px',
                                  cursor: 'pointer'
                                }}
                                onClick={() => handlePreviewScreenshot(item)}
                              />
                            </Box>
                          )}
                          
                          {/* Content */}
                          <Box sx={{ flexGrow: 1 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                              <Box sx={{ flexGrow: 1 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                  {getCaptureTypeIcon(item.capture_type)}
                                  <Typography variant="subtitle1">
                                    {item.title || 'Website Capture'}
                                  </Typography>
                                </Box>
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                  {item.url}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
                                  {formatDate(item.timestamp)}
                                </Typography>
                                <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                                  <Chip
                                    size="small"
                                    label={item.capture_type}
                                    color="primary"
                                    variant="outlined"
                                  />
                                  <Chip
                                    size="small"
                                    icon={getStatusIcon(item.success)}
                                    label={item.success ? 'Success' : 'Failed'}
                                    color={item.success ? 'success' : 'error'}
                                    variant="outlined"
                                  />
                                </Box>
                              </Box>
                              
                              {/* Action Buttons */}
                              <Box sx={{ display: 'flex', gap: 1 }}>
                                {item.screenshot && item.screenshot.screenshot_path && (
                                  <>
                                    <Tooltip title="View Screenshot">
                                      <IconButton
                                        size="small"
                                        onClick={() => handlePreviewScreenshot(item)}
                                      >
                                        <Visibility />
                                      </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Download Screenshot">
                                      <IconButton
                                        size="small"
                                        onClick={() => {
                                          const link = document.createElement('a');
                                          link.href = getEvidenceScreenshotUrl(item.capture_id);
                                          link.download = item.screenshot.filename || 'screenshot.png';
                                          link.click();
                                        }}
                                      >
                                        <Download />
                                      </IconButton>
                                    </Tooltip>
                                  </>
                                )}
                                {item.web_clone && (
                                  <>
                                    <Tooltip title="View Clone">
                                      <IconButton
                                        size="small"
                                        onClick={() => handleViewClone(item.web_clone.clone_name)}
                                      >
                                        <Launch />
                                      </IconButton>
                                    </Tooltip>
                                    <Tooltip title="Download Clone">
                                      <IconButton
                                        size="small"
                                        onClick={() => handleDownloadClone(item.web_clone.clone_name)}
                                      >
                                        <Download />
                                      </IconButton>
                                    </Tooltip>
                                  </>
                                )}
                                <Tooltip title="Delete Evidence">
                                  <IconButton
                                    size="small"
                                    color="error"
                                    onClick={() => handleDeleteEvidence(item.capture_id)}
                                  >
                                    <Delete />
                                  </IconButton>
                                </Tooltip>
                              </Box>
                            </Box>
                          </Box>
                        </Box>
                      </CardContent>
                    </Card>
                  ))}
                </Box>
              ) : (
                <Alert severity="info">
                  No evidence found. Start by capturing some website states.
                </Alert>
              )}
            </CardContent>
          </Card>
        </Box>
      )}

      {/* Web Clones Tab */}
      {activeTab === 2 && (
        <Box>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">
                  Web Clones Archive
                </Typography>
                <Button
                  startIcon={<Refresh />}
                  onClick={loadWebClones}
                  size="small"
                  disabled={isRefreshing}
                >
                  {isRefreshing ? 'Refreshing...' : 'Refresh'}
                </Button>
              </Box>

              {webClones.length > 0 ? (
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Clone Name</TableCell>
                        <TableCell>Original URL</TableCell>
                        <TableCell>Title</TableCell>
                        <TableCell>Files</TableCell>
                        <TableCell>Size</TableCell>
                        <TableCell>Created</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {webClones.map((clone) => (
                        <TableRow key={clone.clone_name}>
                          <TableCell>
                            <Typography variant="body2" noWrap>
                              {clone.clone_name}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" noWrap>
                              {clone.original_url}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" noWrap>
                              {clone.title || '-'}
                            </Typography>
                          </TableCell>
                          <TableCell>{clone.files_downloaded}</TableCell>
                          <TableCell>{formatFileSize(clone.total_size)}</TableCell>
                          <TableCell>{formatDate(clone.created_at)}</TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', gap: 1 }}>
                              <Tooltip title="View Clone">
                                <IconButton
                                  size="small"
                                  onClick={() => handleViewClone(clone.clone_name)}
                                >
                                  <Launch />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Download ZIP">
                                <IconButton
                                  size="small"
                                  onClick={() => handleDownloadClone(clone.clone_name)}
                                >
                                  <Download />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Delete Clone">
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={() => handleDeleteWebClone(clone.clone_name)}
                                >
                                  <Delete />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : (
                <Alert severity="info">
                  No web clones found. Create some by capturing website states with clone option.
                </Alert>
              )}
            </CardContent>
          </Card>
        </Box>
      )}

      {/* Screenshots Tab */}
      {activeTab === 3 && (
        <Box>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Image color="primary" />
                Screenshot Management
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Capture, manage, and view screenshots for this threat. Screenshots are automatically integrated with the evidence timeline.
              </Typography>
            </CardContent>
          </Card>
          
          <ScreenshotManager
            threatId={threatId}
            protectedProfileId={profileId}
            url={initialUrl}
            onScreenshotUpdate={() => {
              // Refresh timeline and stats when screenshots are updated
              loadEvidenceTimeline()
              loadStats()
            }}
          />
        </Box>
      )}

      {/* Statistics Tab */}
      {activeTab === 4 && (
        <Box>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Evidence Collection Statistics
              </Typography>

              {stats ? (
                <Grid container spacing={3}>
                  <Grid item xs={12} sm={6} md={3}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography color="textSecondary" gutterBottom>
                          Total Captures
                        </Typography>
                        <Typography variant="h4">
                          {stats.total_captures}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography color="textSecondary" gutterBottom>
                          Successful
                        </Typography>
                        <Typography variant="h4" color="success.main">
                          {stats.successful_captures}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography color="textSecondary" gutterBottom>
                          Screenshots
                        </Typography>
                        <Typography variant="h4" color="primary.main">
                          {stats.screenshot_captures}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography color="textSecondary" gutterBottom>
                          Web Clones
                        </Typography>
                        <Typography variant="h4" color="secondary.main">
                          {stats.clone_captures}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                  <Grid item xs={12}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography color="textSecondary" gutterBottom>
                          Total Storage Used
                        </Typography>
                        <Typography variant="h4">
                          {stats.total_storage_formatted}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          ({stats.total_storage_bytes.toLocaleString()} bytes)
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                </Grid>
              ) : (
                <Alert severity="info">Loading statistics...</Alert>
              )}
            </CardContent>
          </Card>
        </Box>
      )}

      {/* Status Manager Tab */}
      {activeTab === 5 && (
        <Box>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <ManageAccounts />
                Manual Status Editor
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Edit the success/failure status of operations manually. This is useful for correcting false negatives 
                or marking operations as successful when they appear to have failed but actually worked.
              </Typography>
              
              <Alert severity="info" sx={{ mb: 2 }}>
                <Typography variant="body2">
                  <strong>Example:</strong> The Facebook web clone error you mentioned 
                  ("Web clone failed: Failed to clone website https://www.facebook.com/share/g/16DrXY1sLQ/?mibextid=wwXIfr: 400 Client Error") 
                  can be manually changed from "failed" to "success" if you determine the operation actually worked or if the error is acceptable.
                </Typography>
              </Alert>

              <ResultStatusManager
                threatId={threatId}
                protectedProfileId={profileId}
                showSummary={true}
              />
            </CardContent>
          </Card>
        </Box>
      )}

      {/* Screenshot Preview Dialog */}
      <Dialog
        open={previewDialog}
        onClose={() => setPreviewDialog(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">
              Screenshot Preview
            </Typography>
            <Button onClick={() => setPreviewDialog(false)}>
              Close
            </Button>
          </Box>
        </DialogTitle>
        <DialogContent>
          {selectedScreenshot && (
            <Box>
              {/* Screenshot Image */}
              <Box sx={{ textAlign: 'center', mb: 2 }}>
                <img
                  src={getEvidenceScreenshotUrl(selectedScreenshot.capture_id)}
                  alt={selectedScreenshot.title || 'Screenshot'}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '70vh',
                    objectFit: 'contain',
                    borderRadius: '8px',
                    boxShadow: '0 4px 8px rgba(0,0,0,0.1)'
                  }}
                />
              </Box>
              
              {/* Screenshot Details */}
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    {selectedScreenshot.title || 'Website Capture'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    <strong>URL:</strong> {selectedScreenshot.url}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    <strong>Captured:</strong> {formatDate(selectedScreenshot.timestamp)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    <strong>Type:</strong> {selectedScreenshot.capture_type}
                  </Typography>
                  
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Chip
                      size="small"
                      label={selectedScreenshot.capture_type}
                      color="primary"
                      variant="outlined"
                    />
                    <Chip
                      size="small"
                      icon={getStatusIcon(selectedScreenshot.success)}
                      label={selectedScreenshot.success ? 'Success' : 'Failed'}
                      color={selectedScreenshot.success ? 'success' : 'error'}
                      variant="outlined"
                    />
                  </Box>
                </CardContent>
              </Card>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPreviewDialog(false)}>
            Close
          </Button>
          {selectedScreenshot && selectedScreenshot.screenshot && selectedScreenshot.screenshot.screenshot_path && (
            <>
              <Button
                startIcon={<Visibility />}
                onClick={() => window.open(getEvidenceScreenshotUrl(selectedScreenshot.capture_id), '_blank')}
              >
                Open Full Size
              </Button>
              <Button
                startIcon={<Download />}
                onClick={() => {
                  const link = document.createElement('a');
                  link.href = getEvidenceScreenshotUrl(selectedScreenshot.capture_id);
                  link.download = selectedScreenshot.screenshot.filename || 'screenshot.png';
                  link.click();
                }}
              >
                Download
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default StateCaptureManager
