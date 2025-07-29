import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  IconButton,
  Switch,
  FormControlLabel,
  Alert,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Tooltip
} from '@mui/material'
import {
  PhotoCamera,
  Schedule,
  Settings,
  Visibility,
  Stop,
  PlayArrow,
  FilterList,
  Warning,
  CheckCircle,
  Error as ErrorIcon,
  Refresh,
  CleaningServices
} from '@mui/icons-material'
import { eyeshotService, EyeshotBulkResult, EyeshotResult, ActiveSchedulesResponse } from '../services/screenshotService'

interface EyeshotScreenshotManagerProps {
  threatId?: number
  profileId?: number
  initialUrls?: string[]
  onScreenshotTaken?: (result: EyeshotBulkResult) => void
}

const EyeshotScreenshotManager: React.FC<EyeshotScreenshotManagerProps> = ({
  threatId,
  profileId,
  initialUrls = [],
  onScreenshotTaken
}) => {
  // State management
  const [urls, setUrls] = useState<string[]>(initialUrls)
  const [urlInput, setUrlInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [results, setResults] = useState<EyeshotBulkResult | null>(null)
  const [activeSchedules, setActiveSchedules] = useState<ActiveSchedulesResponse | null>(null)
  
  // Configuration state
  const [threads, setThreads] = useState(10)
  const [includeCodes, setIncludeCodes] = useState('2xx,3xx,4xx')
  const [excludeCodes, setExcludeCodes] = useState('5xx')
  const [collectInfo, setCollectInfo] = useState(true)
  const [useFirefox, setUseFirefox] = useState(false)
  const [verbose, setVerbose] = useState(false)
  const [requestTimeout, setRequestTimeout] = useState(60)
  const [pageLoadTimeout, setPageLoadTimeout] = useState(90)
  const [maxRetries, setMaxRetries] = useState(3)
  
  // Dialog states
  const [configDialogOpen, setConfigDialogOpen] = useState(false)
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false)
  const [schedulesDialogOpen, setSchedulesDialogOpen] = useState(false)
  const [intervalMinutes, setIntervalMinutes] = useState(60)
  
  // Load active schedules on component mount
  useEffect(() => {
    loadActiveSchedules()
  }, [])

  const loadActiveSchedules = async () => {
    try {
      const schedules = await eyeshotService.getActiveSchedules()
      setActiveSchedules(schedules)
    } catch (error) {
      console.error('Failed to load active schedules:', error)
    }
  }

  const handleAddUrl = () => {
    if (urlInput.trim() && !urls.includes(urlInput.trim())) {
      setUrls([...urls, urlInput.trim()])
      setUrlInput('')
    }
  }

  const handleRemoveUrl = (index: number) => {
    setUrls(urls.filter((_, i) => i !== index))
  }

  const handleBulkScreenshot = async () => {
    if (urls.length === 0) return

    setIsLoading(true)
    try {
      const result = await eyeshotService.bulkScreenshotEyeshot({
        urls,
        threads,
        includeCodes: includeCodes || undefined,
        excludeCodes: excludeCodes || undefined,
        collectInfo,
        useFirefox,
        verbose,
        requestTimeout,
        pageLoadTimeout,
        maxRetries
      })
      
      setResults(result)
      onScreenshotTaken?.(result)
    } catch (error) {
      console.error('Failed to take bulk screenshots:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleThreatScreenshotOnDemand = async () => {
    if (!threatId || urls.length === 0) return

    setIsLoading(true)
    try {
      const result = await eyeshotService.threatScreenshotOnDemand(threatId, urls)
      setResults(result)
      onScreenshotTaken?.(result)
    } catch (error) {
      console.error('Failed to take threat screenshots:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleProfileScreenshotOnDemand = async () => {
    if (!profileId || urls.length === 0) return

    setIsLoading(true)
    try {
      const result = await eyeshotService.protectedProfileScreenshotOnDemand(profileId, urls)
      setResults(result)
      onScreenshotTaken?.(result)
    } catch (error) {
      console.error('Failed to take profile screenshots:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleScheduleMonitoring = async () => {
    if (urls.length === 0) return

    try {
      let result
      if (threatId) {
        result = await eyeshotService.scheduleThreatMonitoring(threatId, urls, intervalMinutes)
      } else if (profileId) {
        result = await eyeshotService.scheduleProtectedProfileMonitoring(profileId, urls, intervalMinutes)
      }
      
      if (result) {
        setScheduleDialogOpen(false)
        loadActiveSchedules()
      }
    } catch (error) {
      console.error('Failed to schedule monitoring:', error)
    }
  }

  const handleStopSchedule = async (scheduleId: string) => {
    try {
      await eyeshotService.stopScheduledScreenshot(scheduleId)
      loadActiveSchedules()
    } catch (error) {
      console.error('Failed to stop schedule:', error)
    }
  }

  const handleConfigureService = async () => {
    try {
      await eyeshotService.configureService({
        requestTimeout,
        pageLoadTimeout,
        maxRetries
      })
      setConfigDialogOpen(false)
    } catch (error) {
      console.error('Failed to configure service:', error)
    }
  }

  const handleCleanupScreenshots = async () => {
    try {
      await eyeshotService.cleanupOldScreenshots(30)
      // Show success message
    } catch (error) {
      console.error('Failed to cleanup screenshots:', error)
    }
  }

  const getStatusCodePresets = () => eyeshotService.getStatusCodePresets()
  const getIntervalPresets = () => eyeshotService.getIntervalPresets()

  const getResultStatusIcon = (result: EyeshotResult) => {
    if (result.success) {
      return <CheckCircle color="success" />
    } else if (result.reason === 'filtered_by_status_code') {
      return <FilterList color="warning" />
    } else {
      return <ErrorIcon color="error" />
    }
  }

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Eyeshot Screenshot Manager
      </Typography>

      {/* URL Management */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="subtitle1" gutterBottom>
            URLs to Screenshot
          </Typography>
          
          <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
            <TextField
              fullWidth
              label="Add URL"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddUrl()}
              placeholder="https://example.com"
            />
            <Button variant="outlined" onClick={handleAddUrl}>
              Add
            </Button>
          </Box>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {urls.map((url, index) => (
              <Chip
                key={index}
                label={url}
                onDelete={() => handleRemoveUrl(index)}
                variant="outlined"
              />
            ))}
          </Box>
        </CardContent>
      </Card>

      {/* Quick Filters */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="subtitle1" gutterBottom>
            Quick Configuration
          </Typography>
          
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth>
                <InputLabel>Include Status Codes</InputLabel>
                <Select
                  value={includeCodes}
                  onChange={(e) => setIncludeCodes(e.target.value)}
                >
                  {Object.entries(getStatusCodePresets()).map(([label, value]) => (
                    <MenuItem key={label} value={value}>
                      {label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                label="Threads"
                type="number"
                value={threads}
                onChange={(e) => setThreads(Number(e.target.value))}
                inputProps={{ min: 1, max: 20 }}
              />
            </Grid>
            
            <Grid item xs={12} sm={6} md={3}>
              <FormControlLabel
                control={
                  <Switch
                    checked={collectInfo}
                    onChange={(e) => setCollectInfo(e.target.checked)}
                  />
                }
                label="Collect Info"
              />
            </Grid>
            
            <Grid item xs={12} sm={6} md={3}>
              <FormControlLabel
                control={
                  <Switch
                    checked={verbose}
                    onChange={(e) => setVerbose(e.target.checked)}
                  />
                }
                label="Verbose"
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <Button
          variant="contained"
          startIcon={<PhotoCamera />}
          onClick={handleBulkScreenshot}
          disabled={isLoading || urls.length === 0}
        >
          Take Screenshots
        </Button>
        
        {threatId && (
          <Button
            variant="contained"
            color="warning"
            startIcon={<Warning />}
            onClick={handleThreatScreenshotOnDemand}
            disabled={isLoading || urls.length === 0}
          >
            Threat Screenshots
          </Button>
        )}
        
        {profileId && (
          <Button
            variant="contained"
            color="info"
            startIcon={<Visibility />}
            onClick={handleProfileScreenshotOnDemand}
            disabled={isLoading || urls.length === 0}
          >
            Profile Screenshots
          </Button>
        )}
        
        <Button
          variant="outlined"
          startIcon={<Schedule />}
          onClick={() => setScheduleDialogOpen(true)}
          disabled={urls.length === 0}
        >
          Schedule
        </Button>
        
        <Button
          variant="outlined"
          startIcon={<Settings />}
          onClick={() => setConfigDialogOpen(true)}
        >
          Configure
        </Button>
        
        <Button
          variant="outlined"
          startIcon={<PlayArrow />}
          onClick={() => setSchedulesDialogOpen(true)}
        >
          Schedules ({activeSchedules?.total_count || 0})
        </Button>
        
        <Button
          variant="outlined"
          startIcon={<CleaningServices />}
          onClick={handleCleanupScreenshots}
        >
          Cleanup
        </Button>
      </Box>

      {/* Loading Progress */}
      {isLoading && (
        <Box sx={{ mb: 2 }}>
          <LinearProgress />
          <Typography variant="body2" sx={{ mt: 1 }}>
            Taking screenshots...
          </Typography>
        </Box>
      )}

      {/* Results */}
      {results && (
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Screenshot Results
            </Typography>
            
            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid item xs={3}>
                <Alert severity="info">
                  Total: {results.total_urls}
                </Alert>
              </Grid>
              <Grid item xs={3}>
                <Alert severity="success">
                  Success: {results.successful}
                </Alert>
              </Grid>
              <Grid item xs={3}>
                <Alert severity="error">
                  Failed: {results.failed}
                </Alert>
              </Grid>
              <Grid item xs={3}>
                <Alert severity="info">
                  Threads: {results.threads_used}
                </Alert>
              </Grid>
            </Grid>

            <TableContainer component={Paper}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Status</TableCell>
                    <TableCell>URL</TableCell>
                    <TableCell>Status Code</TableCell>
                    <TableCell>Title</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {results.results.map((result, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <Tooltip title={result.success ? 'Success' : result.reason || result.error}>
                          {getResultStatusIcon(result)}
                        </Tooltip>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" noWrap>
                          {result.url}
                        </Typography>
                      </TableCell>
                      <TableCell>{result.status_code}</TableCell>
                      <TableCell>
                        <Typography variant="body2" noWrap>
                          {result.title || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {result.success && result.filename && (
                          <IconButton
                            size="small"
                            onClick={() => window.open(`/api/screenshots/file/${result.filename}`, '_blank')}
                          >
                            <Visibility />
                          </IconButton>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      )}

      {/* Configuration Dialog */}
      <Dialog open={configDialogOpen} onClose={() => setConfigDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Advanced Configuration</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Request Timeout (seconds)"
                type="number"
                value={requestTimeout}
                onChange={(e) => setRequestTimeout(Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Page Load Timeout (seconds)"
                type="number"
                value={pageLoadTimeout}
                onChange={(e) => setPageLoadTimeout(Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Max Retries"
                type="number"
                value={maxRetries}
                onChange={(e) => setMaxRetries(Number(e.target.value))}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Exclude Status Codes"
                value={excludeCodes}
                onChange={(e) => setExcludeCodes(e.target.value)}
                placeholder="5xx,502,503"
              />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={useFirefox}
                    onChange={(e) => setUseFirefox(e.target.checked)}
                  />
                }
                label="Use Firefox (instead of Chrome)"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfigDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleConfigureService} variant="contained">
            Apply Configuration
          </Button>
        </DialogActions>
      </Dialog>

      {/* Schedule Dialog */}
      <Dialog open={scheduleDialogOpen} onClose={() => setScheduleDialogOpen(false)}>
        <DialogTitle>Schedule Monitoring</DialogTitle>
        <DialogContent>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Interval</InputLabel>
            <Select
              value={intervalMinutes}
              onChange={(e) => setIntervalMinutes(Number(e.target.value))}
            >
              {Object.entries(getIntervalPresets()).map(([label, value]) => (
                <MenuItem key={label} value={value}>
                  {label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setScheduleDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleScheduleMonitoring} variant="contained">
            Schedule
          </Button>
        </DialogActions>
      </Dialog>

      {/* Active Schedules Dialog */}
      <Dialog open={schedulesDialogOpen} onClose={() => setSchedulesDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Active Schedules
          <IconButton onClick={loadActiveSchedules} sx={{ float: 'right' }}>
            <Refresh />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {activeSchedules && Object.keys(activeSchedules.active_schedules).length > 0 ? (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Schedule ID</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Interval</TableCell>
                    <TableCell>Started</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {Object.entries(activeSchedules.active_schedules).map(([scheduleId, schedule]) => (
                    <TableRow key={scheduleId}>
                      <TableCell>
                        <Typography variant="body2" noWrap>
                          {scheduleId}
                        </Typography>
                      </TableCell>
                      <TableCell>{schedule.type || 'Screenshot'}</TableCell>
                      <TableCell>{schedule.interval_minutes} min</TableCell>
                      <TableCell>
                        {new Date(schedule.started_at).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleStopSchedule(scheduleId)}
                        >
                          <Stop />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Typography>No active schedules</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSchedulesDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default EyeshotScreenshotManager