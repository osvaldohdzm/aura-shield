import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CardActions,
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
  Alert,
  CircularProgress,
  Tooltip,
  Avatar,
  Switch,
  FormControlLabel,
} from '@mui/material'
import {
  CameraAlt as CameraIcon,
  Schedule as ScheduleIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  Close as CloseIcon,

  Error as ErrorIcon,
  Timer as TimerIcon,
} from '@mui/icons-material'
import { Screenshot, ScheduledTask, ScheduledTaskCreate } from '../types/Profile'
import {
  takeScreenshot,
  getScreenshots,
  deleteScreenshot,
  getScreenshotUrl,
  createScheduledTask,
  getScheduledTasks,
  updateScheduledTask,
  deleteScheduledTask,
  formatFileSize,
  formatDate,
  getScreenshotTypeDisplayName,
  getScreenshotTypeColor,
  getStatusColor,
  INTERVAL_OPTIONS,
} from '../services/screenshotService'

interface ScreenshotManagerProps {
  threatId?: number
  protectedProfileId?: number
  url?: string
  onScreenshotUpdate?: () => void
}

const ScreenshotManager: React.FC<ScreenshotManagerProps> = ({
  threatId,
  protectedProfileId,
  url,
  onScreenshotUpdate
}) => {
  const [screenshots, setScreenshots] = useState<Screenshot[]>([])
  const [scheduledTasks, setScheduledTasks] = useState<ScheduledTask[]>([])
  const [loading, setLoading] = useState(false)
  const [screenshotDialogOpen, setScreenshotDialogOpen] = useState(false)
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false)
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false)
  const [selectedScreenshot, setSelectedScreenshot] = useState<Screenshot | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Screenshot form state
  const [screenshotUrl, setScreenshotUrl] = useState(url || '')

  // Schedule form state
  const [scheduleData, setScheduleData] = useState<ScheduledTaskCreate>({
    url: url || '',
    interval_minutes: 60,
    task_type: 'screenshot',
    enabled: 'true',
    max_screenshots: 10,
    threat_id: threatId,
    protected_profile_id: protectedProfileId,
  })

  useEffect(() => {
    loadScreenshots()
    loadScheduledTasks()
  }, [threatId, protectedProfileId])

  const loadScreenshots = async () => {
    try {
      setLoading(true)
      const data = await getScreenshots(threatId, protectedProfileId)
      setScreenshots(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load screenshots')
    } finally {
      setLoading(false)
    }
  }

  const loadScheduledTasks = async () => {
    try {
      const data = await getScheduledTasks(threatId, protectedProfileId)
      setScheduledTasks(data)
    } catch (err) {
      console.error('Failed to load scheduled tasks:', err)
    }
  }

  const handleTakeScreenshot = async () => {
    if (!screenshotUrl) return

    try {
      setLoading(true)
      const result = await takeScreenshot({
        url: screenshotUrl,
        screenshot_type: 'manual',
        threat_id: threatId,
        protected_profile_id: protectedProfileId,
      })

      if (result.success) {
        setSuccess('Screenshot taken successfully!')
        setScreenshotDialogOpen(false)
        loadScreenshots()
        onScreenshotUpdate?.()
      } else {
        setError(result.message)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to take screenshot')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSchedule = async () => {
    if (!scheduleData.url) return

    try {
      setLoading(true)
      await createScheduledTask(scheduleData)
      setSuccess('Scheduled task created successfully!')
      setScheduleDialogOpen(false)
      loadScheduledTasks()
      onScreenshotUpdate?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create scheduled task')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteScreenshot = async (screenshot: Screenshot) => {
    if (!window.confirm(`Are you sure you want to delete this screenshot?`)) {
      return
    }

    try {
      setLoading(true)
      await deleteScreenshot(screenshot.id)
      setSuccess('Screenshot deleted successfully!')
      loadScreenshots()
      onScreenshotUpdate?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete screenshot')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteScheduledTask = async (task: ScheduledTask) => {
    if (!window.confirm(`Are you sure you want to delete this scheduled task?`)) {
      return
    }

    try {
      setLoading(true)
      await deleteScheduledTask(task.id)
      setSuccess('Scheduled task deleted successfully!')
      loadScheduledTasks()
      onScreenshotUpdate?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete scheduled task')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleSchedule = async (task: ScheduledTask) => {
    try {
      setLoading(true)
      const newEnabled = task.enabled === 'true' ? 'false' : 'true'
      await updateScheduledTask(task.id, { enabled: newEnabled })
      setSuccess(`Scheduled task ${newEnabled === 'true' ? 'enabled' : 'disabled'}!`)
      loadScheduledTasks()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update scheduled task')
    } finally {
      setLoading(false)
    }
  }

  const handlePreviewScreenshot = (screenshot: Screenshot) => {
    setSelectedScreenshot(screenshot)
    setPreviewDialogOpen(true)
  }

  return (
    <Box>
      {/* Header - Compact for sub-tab integration */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Chip 
            label={`${screenshots.length} screenshots`} 
            color="primary" 
            variant="outlined" 
            size="small"
          />
          {scheduledTasks.length > 0 && (
            <Chip 
              label={`${scheduledTasks.length} scheduled`} 
              color="secondary" 
              variant="outlined" 
              size="small"
            />
          )}
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<ScheduleIcon />}
            onClick={() => setScheduleDialogOpen(true)}
            disabled={loading}
            size="small"
          >
            Schedule
          </Button>
          <Button
            variant="contained"
            startIcon={<CameraIcon />}
            onClick={() => setScreenshotDialogOpen(true)}
            disabled={loading}
            size="small"
          >
            Take Screenshot
          </Button>
        </Box>
      </Box>

      {/* Alerts */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      {/* Scheduled Tasks */}
      {scheduledTasks.length > 0 && (
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle1" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
            <ScheduleIcon />
            Scheduled Tasks ({scheduledTasks.length})
          </Typography>
          <Grid container spacing={2}>
            {scheduledTasks.map((task) => (
              <Grid item xs={12} sm={6} md={4} key={task.id}>
                <Card variant="outlined">
                  <CardContent sx={{ pb: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                      <Avatar sx={{ mr: 1, bgcolor: task.enabled === 'true' ? 'success.main' : 'grey.500', width: 32, height: 32 }}>
                        <TimerIcon sx={{ fontSize: 16 }} />
                      </Avatar>
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          Every {task.interval_minutes} min
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {task.run_count} runs
                        </Typography>
                      </Box>
                    </Box>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                      {task.url.length > 40 ? task.url.substring(0, 40) + '...' : task.url}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Chip
                        label={task.enabled === 'true' ? 'Active' : 'Inactive'}
                        color={task.enabled === 'true' ? 'success' : 'default'}
                        size="small"
                      />
                      {task.last_error && (
                        <Tooltip title={task.last_error}>
                          <ErrorIcon color="error" sx={{ fontSize: 16 }} />
                        </Tooltip>
                      )}
                    </Box>
                  </CardContent>
                  <CardActions sx={{ pt: 0 }}>
                    <Switch
                      checked={task.enabled === 'true'}
                      onChange={() => handleToggleSchedule(task)}
                      size="small"
                    />
                    <IconButton
                      size="small"
                      onClick={() => handleDeleteScheduledTask(task)}
                      color="error"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* Loading */}
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {/* Screenshots Grid with Enhanced Preview */}
      {!loading && (
        <Box>
          {screenshots.length === 0 ? (
            <Card variant="outlined">
              <CardContent sx={{ textAlign: 'center', py: 6 }}>
                <CameraIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  No screenshots taken
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  Take your first screenshot to start monitoring this threat
                </Typography>
                <Button variant="contained" startIcon={<CameraIcon />} onClick={() => setScreenshotDialogOpen(true)}>
                  Take Screenshot
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Grid container spacing={2}>
              {screenshots.map((screenshot) => (
                <Grid item xs={12} sm={6} md={4} key={screenshot.id}>
                  <Card 
                    sx={{ 
                      height: '100%',
                      transition: 'all 0.2s ease-in-out',
                      '&:hover': {
                        transform: 'translateY(-2px)',
                        boxShadow: 3
                      }
                    }}
                  >
                    <Box sx={{ position: 'relative' }}>
                      <img
                        src={getScreenshotUrl(screenshot.id!)}
                        alt={screenshot.page_title || 'Screenshot'}
                        loading="lazy"
                        style={{ 
                          width: '100%', 
                          height: '200px', 
                          objectFit: 'cover',
                          cursor: 'pointer',
                          borderTopLeftRadius: '4px',
                          borderTopRightRadius: '4px'
                        }}
                        onClick={() => handlePreviewScreenshot(screenshot)}
                      />
                      <Box sx={{ 
                        position: 'absolute', 
                        top: 8, 
                        right: 8, 
                        display: 'flex', 
                        gap: 0.5 
                      }}>
                        <Tooltip title="View Full Size">
                          <IconButton
                            size="small"
                            sx={{ 
                              bgcolor: 'rgba(0, 0, 0, 0.6)', 
                              color: 'white',
                              '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.8)' }
                            }}
                            onClick={(e) => {
                              e.stopPropagation()
                              handlePreviewScreenshot(screenshot)
                            }}
                          >
                            <VisibilityIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete Screenshot">
                          <IconButton
                            size="small"
                            sx={{ 
                              bgcolor: 'rgba(0, 0, 0, 0.6)', 
                              color: 'white',
                              '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.8)' }
                            }}
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeleteScreenshot(screenshot)
                            }}
                          >
                            <DeleteIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </Tooltip>
                      </Box>
                      <Box sx={{ 
                        position: 'absolute', 
                        top: 8, 
                        left: 8 
                      }}>
                        {screenshot.success === 'true' ? (
                          <Chip
                            label="Success"
                            color="success"
                            size="small"
                            sx={{ bgcolor: 'rgba(76, 175, 80, 0.9)', color: 'white' }}
                          />
                        ) : (
                          <Chip
                            label="Failed"
                            color="error"
                            size="small"
                            sx={{ bgcolor: 'rgba(244, 67, 54, 0.9)', color: 'white' }}
                          />
                        )}
                      </Box>
                    </Box>
                    <CardContent sx={{ p: 2 }}>
                      <Typography 
                        variant="subtitle2" 
                        sx={{ 
                          fontWeight: 600, 
                          mb: 1,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {screenshot.page_title || 'No title'}
                      </Typography>
                      <Typography 
                        variant="caption" 
                        color="text.secondary" 
                        sx={{ display: 'block', mb: 1 }}
                      >
                        {formatDate(screenshot.taken_at)}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Chip
                          label={getScreenshotTypeDisplayName(screenshot.screenshot_type)}
                          color={getScreenshotTypeColor(screenshot.screenshot_type) as any}
                          size="small"
                          variant="outlined"
                        />
                        <Typography variant="caption" color="text.secondary">
                          {formatFileSize(screenshot.file_size || 0)}
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Box>
      )}

      {/* Take Screenshot Dialog */}
      <Dialog open={screenshotDialogOpen} onClose={() => setScreenshotDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Take Screenshot
          <IconButton
            onClick={() => setScreenshotDialogOpen(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <TextField
              fullWidth
              label="URL"
              value={screenshotUrl}
              onChange={(e) => setScreenshotUrl(e.target.value)}
              placeholder="https://example.com"
              required
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setScreenshotDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleTakeScreenshot}
            variant="contained"
            disabled={!screenshotUrl || loading}
          >
            {loading ? <CircularProgress size={20} /> : 'Take Screenshot'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Schedule Dialog */}
      <Dialog open={scheduleDialogOpen} onClose={() => setScheduleDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Schedule Screenshots
          <IconButton
            onClick={() => setScheduleDialogOpen(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="URL"
                  value={scheduleData.url}
                  onChange={(e) => setScheduleData({ ...scheduleData, url: e.target.value })}
                  placeholder="https://example.com"
                  required
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Interval</InputLabel>
                  <Select
                    value={scheduleData.interval_minutes}
                    onChange={(e) => setScheduleData({ ...scheduleData, interval_minutes: Number(e.target.value) })}
                    label="Interval"
                  >
                    {INTERVAL_OPTIONS.map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Max Screenshots"
                  type="number"
                  value={scheduleData.max_screenshots || ''}
                  onChange={(e) => setScheduleData({ ...scheduleData, max_screenshots: Number(e.target.value) || undefined })}
                  placeholder="10"
                  helperText="Maximum number of screenshots to keep"
                />
              </Grid>
              <Grid item xs={12}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={scheduleData.enabled === 'true'}
                      onChange={(e) => setScheduleData({ ...scheduleData, enabled: e.target.checked ? 'true' : 'false' })}
                    />
                  }
                  label="Enable immediately"
                />
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setScheduleDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleCreateSchedule}
            variant="contained"
            disabled={!scheduleData.url || loading}
          >
            {loading ? <CircularProgress size={20} /> : 'Create Schedule'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog 
        open={previewDialogOpen} 
        onClose={() => setPreviewDialogOpen(false)} 
        maxWidth="lg" 
        fullWidth
        PaperProps={{ sx: { height: '90vh' } }}
      >
        <DialogTitle>
          Screenshot Preview
          <IconButton
            onClick={() => setPreviewDialogOpen(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {selectedScreenshot && (
            <Box>
              <Box sx={{ mb: 2 }}>
                <Typography variant="h6" gutterBottom>
                  {selectedScreenshot.page_title || 'No title'}
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  {selectedScreenshot.url}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                  <Chip
                    label={getScreenshotTypeDisplayName(selectedScreenshot.screenshot_type)}
                    color={getScreenshotTypeColor(selectedScreenshot.screenshot_type) as any}
                    size="small"
                  />
                  <Chip
                    label={selectedScreenshot.success === 'true' ? 'Success' : 'Failed'}
                    color={getStatusColor(selectedScreenshot.success) as any}
                    size="small"
                  />
                  <Chip
                    label={formatDate(selectedScreenshot.taken_at)}
                    variant="outlined"
                    size="small"
                  />
                </Box>
              </Box>
              <Box sx={{ textAlign: 'center' }}>
                <img
                  src={getScreenshotUrl(selectedScreenshot.id!)}
                  alt={selectedScreenshot.page_title || 'Screenshot'}
                  style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain' }}
                />
              </Box>
              {selectedScreenshot.page_description && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Description:</strong> {selectedScreenshot.page_description}
                  </Typography>
                </Box>
              )}
              {selectedScreenshot.file_size && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    <strong>File Size:</strong> {formatFileSize(selectedScreenshot.file_size)}
                  </Typography>
                </Box>
              )}
              {selectedScreenshot.page_width && selectedScreenshot.page_height && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Dimensions:</strong> {selectedScreenshot.page_width} × {selectedScreenshot.page_height}
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  )
}

export default ScreenshotManager