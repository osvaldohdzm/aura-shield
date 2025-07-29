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
  Divider,
  Avatar,
  Link,
  Tabs,
  Tab,
} from '@mui/material'
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Link as LinkIcon,
  Warning as WarningIcon,
  Close as CloseIcon,
  Report as ReportIcon,
  Gavel as GavelIcon,
  Person as PersonIcon,
  Schedule as ScheduleIcon,
} from '@mui/icons-material'
import { ReputationalThreat, ReputationalThreatCreate, ProtectedProfile } from '../types/Profile'
import {
  getThreats,
  createThreat,
  updateThreat,
  deleteThreat,
  getThreatTypeDisplayName,
  getSeverityColor,
  getStatusColor,
  getThreatTypeIcon,
  formatDate,
  THREAT_TYPES,
  SEVERITY_OPTIONS,
  STATUS_OPTIONS,
  PLATFORM_OPTIONS,
} from '../services/threatService'
import { getProtectedProfiles } from '../services/protectedProfileService'
import ScreenshotManager from '../components/ScreenshotManager'
import StateCaptureManager from '../components/StateCaptureManager'

const Threats: React.FC = () => {
  const [threats, setThreats] = useState<ReputationalThreat[]>([])
  const [protectedProfiles, setProtectedProfiles] = useState<ProtectedProfile[]>([])
  const [loading, setLoading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingThreat, setEditingThreat] = useState<ReputationalThreat | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState(0)

  // Form state
  const [formData, setFormData] = useState<ReputationalThreatCreate>({
    title: '',
    threat_type: '',
    platform: '',
    url: '',
    description: '',
    severity: 'medium',
    status: 'open',
    impact_assessment: '',
    action_taken: '',
    reported_to_platform: 'false',
    legal_action: 'false',
    assigned_to: '',
    due_date: '',
    protected_profile_id: undefined,
  })

  useEffect(() => {
    loadThreats()
    loadProtectedProfiles()
  }, [])

  const loadThreats = async () => {
    try {
      setLoading(true)
      const data = await getThreats()
      setThreats(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load threats')
    } finally {
      setLoading(false)
    }
  }

  const loadProtectedProfiles = async () => {
    try {
      const data = await getProtectedProfiles()
      setProtectedProfiles(data)
    } catch (err) {
      console.error('Failed to load protected profiles:', err)
    }
  }

  const handleCreate = () => {
    setEditingThreat(null)
    setFormData({
      title: '',
      threat_type: '',
      platform: '',
      url: '',
      description: '',
      severity: 'medium',
      status: 'open',
      impact_assessment: '',
      action_taken: '',
      reported_to_platform: 'false',
      legal_action: 'false',
      assigned_to: '',
      due_date: '',
      protected_profile_id: undefined,
    })
    setDialogOpen(true)
  }

  const handleEdit = (threat: ReputationalThreat) => {
    setEditingThreat(threat)
    setFormData({
      title: threat.title,
      threat_type: threat.threat_type,
      platform: threat.platform || '',
      url: threat.url || '',
      description: threat.description || '',
      severity: threat.severity,
      status: threat.status,
      impact_assessment: threat.impact_assessment || '',
      action_taken: threat.action_taken || '',
      reported_to_platform: threat.reported_to_platform,
      legal_action: threat.legal_action,
      assigned_to: threat.assigned_to || '',
      due_date: threat.due_date ? threat.due_date.split('T')[0] : '',
      protected_profile_id: threat.protected_profile_id,
    })
    setDialogOpen(true)
  }

  const handleSubmit = async () => {
    try {
      setLoading(true)
      const submitData = {
        ...formData,
        due_date: formData.due_date ? new Date(formData.due_date).toISOString() : undefined,
      }

      if (editingThreat) {
        await updateThreat(editingThreat.id, submitData)
        setSuccess('Threat updated successfully!')
      } else {
        await createThreat(submitData)
        setSuccess('Threat created successfully!')
      }
      setDialogOpen(false)
      loadThreats()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save threat')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (threat: ReputationalThreat) => {
    if (!window.confirm(`Are you sure you want to delete "${threat.title}"?`)) {
      return
    }

    try {
      setLoading(true)
      await deleteThreat(threat.id)
      setSuccess('Threat deleted successfully!')
      loadThreats()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete threat')
    } finally {
      setLoading(false)
    }
  }

  const getProtectedProfileName = (id?: number) => {
    if (!id) return 'N/A'
    const profile = protectedProfiles.find(p => p.id === id)
    return profile ? profile.name : 'Unknown'
  }

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <WarningIcon />
            Amenazas Reputacionales
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Gestiona y monitorea amenazas que pueden afectar la reputación digital
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreate}
          disabled={loading}
        >
          Nueva Amenaza
        </Button>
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

      {/* Loading */}
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {/* Threats Grid */}
      {!loading && (
        <Grid container spacing={2}>
          {threats.length === 0 ? (
            <Grid item xs={12}>
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <WarningIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  No threats found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  Create your first threat report to start tracking reputational risks
                </Typography>
                <Button variant="contained" startIcon={<AddIcon />} onClick={handleCreate}>
                  Create Threat Report
                </Button>
              </Box>
            </Grid>
          ) : (
            threats.map((threat) => (
              <Grid item xs={12} sm={6} lg={4} xl={3} key={threat.id}>
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'all 0.2s ease-in-out',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: 3
                    }
                  }}
                >
                  <CardContent sx={{ flexGrow: 1, p: 2 }}>
                    {/* Header with Avatar and Title */}
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 2 }}>
                      <Avatar
                        sx={{
                          mr: 1.5,
                          bgcolor: getSeverityColor(threat.severity) + '.main',
                          width: 40,
                          height: 40
                        }}
                      >
                        <Typography variant="h6" sx={{ fontSize: '1.2rem' }}>
                          {getThreatTypeIcon(threat.threat_type)}
                        </Typography>
                      </Avatar>
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Tooltip title={threat.title} placement="top">
                          <Typography
                            variant="subtitle1"
                            sx={{
                              fontWeight: 600,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              lineHeight: 1.2,
                              mb: 0.5
                            }}
                          >
                            {threat.title}
                          </Typography>
                        </Tooltip>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{
                            display: 'block',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {getThreatTypeDisplayName(threat.threat_type)}
                        </Typography>
                      </Box>
                    </Box>

                    {/* Status Chips */}
                    <Box sx={{ mb: 2, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      <Chip
                        label={threat.severity.toUpperCase()}
                        color={getSeverityColor(threat.severity) as any}
                        size="small"
                        sx={{
                          fontWeight: 600,
                          fontSize: '0.7rem',
                          height: 24
                        }}
                      />
                      <Chip
                        label={threat.status.toUpperCase()}
                        color={getStatusColor(threat.status) as any}
                        size="small"
                        variant="outlined"
                        sx={{
                          fontWeight: 500,
                          fontSize: '0.7rem',
                          height: 24
                        }}
                      />
                    </Box>

                    {/* Platform */}
                    {threat.platform && (
                      <Box sx={{ mb: 1.5 }}>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            fontSize: '0.8rem'
                          }}
                        >
                          <Box
                            component="span"
                            sx={{
                              fontWeight: 600,
                              minWidth: 'fit-content',
                              mr: 1
                            }}
                          >
                            Platform:
                          </Box>
                          <Box
                            component="span"
                            sx={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {threat.platform}
                          </Box>
                        </Typography>
                      </Box>
                    )}

                    {/* Protected Profile */}
                    {threat.protected_profile_id && (
                      <Box sx={{ mb: 1.5 }}>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            fontSize: '0.8rem'
                          }}
                        >
                          <Box
                            component="span"
                            sx={{
                              fontWeight: 600,
                              minWidth: 'fit-content',
                              mr: 1
                            }}
                          >
                            Affects:
                          </Box>
                          <Box
                            component="span"
                            sx={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {getProtectedProfileName(threat.protected_profile_id)}
                          </Box>
                        </Typography>
                      </Box>
                    )}

                    {/* URL with better handling */}
                    {threat.url && (
                      <Box sx={{ mb: 1.5 }}>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{
                            fontSize: '0.8rem',
                            mb: 0.5
                          }}
                        >
                          <Box component="span" sx={{ fontWeight: 600 }}>URL:</Box>
                        </Typography>
                        <Box
                          sx={{
                            p: 1,
                            bgcolor: 'grey.50',
                            borderRadius: 1,
                            border: '1px solid',
                            borderColor: 'grey.200'
                          }}
                        >
                          <Tooltip title={threat.url} placement="top">
                            <Link
                              href={threat.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              sx={{
                                display: 'block',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                fontSize: '0.75rem',
                                textDecoration: 'none',
                                color: 'primary.main',
                                '&:hover': {
                                  textDecoration: 'underline'
                                }
                              }}
                            >
                              {threat.url}
                            </Link>
                          </Tooltip>
                        </Box>
                      </Box>
                    )}

                    {/* Description */}
                    {threat.description && (
                      <Box sx={{ mb: 1.5 }}>
                        <Tooltip title={threat.description} placement="top">
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{
                              fontSize: '0.8rem',
                              overflow: 'hidden',
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              lineHeight: 1.3
                            }}
                          >
                            {threat.description}
                          </Typography>
                        </Tooltip>
                      </Box>
                    )}

                    {/* Assignment and Due Date */}
                    <Box sx={{ mt: 'auto' }}>
                      {threat.assigned_to && (
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
                          <PersonIcon sx={{ mr: 0.5, fontSize: 14, color: 'text.secondary' }} />
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{
                              fontSize: '0.7rem',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {threat.assigned_to}
                          </Typography>
                        </Box>
                      )}

                      {threat.due_date && (
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
                          <ScheduleIcon sx={{ mr: 0.5, fontSize: 14, color: 'text.secondary' }} />
                          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                            Due: {formatDate(threat.due_date)}
                          </Typography>
                        </Box>
                      )}

                      {/* Action Icons */}
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 1 }}>
                        <Box sx={{ display: 'flex', gap: 0.5 }}>
                          {threat.reported_to_platform === 'true' && (
                            <Tooltip title="Reported to Platform">
                              <ReportIcon color="primary" sx={{ fontSize: 16 }} />
                            </Tooltip>
                          )}
                          {threat.legal_action === 'true' && (
                            <Tooltip title="Legal Action Taken">
                              <GavelIcon color="secondary" sx={{ fontSize: 16 }} />
                            </Tooltip>
                          )}
                        </Box>

                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ fontSize: '0.65rem' }}
                        >
                          {formatDate(threat.discovered_at)}
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>

                  <Divider />

                  <CardActions sx={{ p: 1, justifyContent: 'space-between' }}>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      {threat.url && (
                        <Tooltip title="Visit URL">
                          <IconButton
                            size="small"
                            onClick={() => window.open(threat.url, '_blank')}
                            color="primary"
                            sx={{ p: 0.5 }}
                          >
                            <LinkIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip title="Edit">
                        <IconButton
                          size="small"
                          onClick={() => handleEdit(threat)}
                          color="primary"
                          sx={{ p: 0.5 }}
                        >
                          <EditIcon sx={{ fontSize: 18 }} />
                        </IconButton>
                      </Tooltip>
                    </Box>

                    <Tooltip title="Delete">
                      <IconButton
                        size="small"
                        onClick={() => handleDelete(threat)}
                        color="error"
                        sx={{ p: 0.5 }}
                      >
                        <DeleteIcon sx={{ fontSize: 18 }} />
                      </IconButton>
                    </Tooltip>
                  </CardActions>
                </Card>
              </Grid>
            ))
          )}
        </Grid>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          {editingThreat ? 'Edit Threat' : 'Create Threat'}
          <IconButton
            onClick={() => setDialogOpen(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {editingThreat ? (
            <Box sx={{ mt: 2 }}>
              <Tabs value={activeTab} onChange={(_, newValue) => setActiveTab(newValue)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
                <Tab label="Threat Details" />                
                <Tab label="Screenshots" />
                <Tab label="State Capture" />
            
              </Tabs>

              {/* Threat Details Tab */}
              {activeTab === 0 && (
                <Box sx={{ mt: 2 }}>
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Title"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        required
                        placeholder="Brief description of the threat"
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <FormControl fullWidth required>
                        <InputLabel>Threat Type</InputLabel>
                        <Select
                          value={formData.threat_type}
                          onChange={(e) => setFormData({ ...formData, threat_type: e.target.value })}
                          label="Threat Type"
                        >
                          {THREAT_TYPES.map((type) => (
                            <MenuItem key={type.value} value={type.value}>
                              {type.label}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <FormControl fullWidth>
                        <InputLabel>Platform</InputLabel>
                        <Select
                          value={formData.platform}
                          onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                          label="Platform"
                        >
                          <MenuItem value="">
                            <em>None</em>
                          </MenuItem>
                          {PLATFORM_OPTIONS.map((platform) => (
                            <MenuItem key={platform.value} value={platform.value}>
                              {platform.label}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="URL"
                        value={formData.url}
                        onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                        placeholder="https://..."
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Description"
                        multiline
                        rows={4}
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Detailed description of the threat..."
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <FormControl fullWidth>
                        <InputLabel>Severity</InputLabel>
                        <Select
                          value={formData.severity}
                          onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                          label="Severity"
                        >
                          {SEVERITY_OPTIONS.map((severity) => (
                            <MenuItem key={severity.value} value={severity.value}>
                              {severity.label}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <FormControl fullWidth>
                        <InputLabel>Status</InputLabel>
                        <Select
                          value={formData.status}
                          onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                          label="Status"
                        >
                          {STATUS_OPTIONS.map((status) => (
                            <MenuItem key={status.value} value={status.value}>
                              {status.label}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12}>
                      <FormControl fullWidth>
                        <InputLabel>Protected Profile</InputLabel>
                        <Select
                          value={formData.protected_profile_id || ''}
                          onChange={(e) => setFormData({ ...formData, protected_profile_id: e.target.value ? Number(e.target.value) : undefined })}
                          label="Protected Profile"
                        >
                          <MenuItem value="">
                            <em>None</em>
                          </MenuItem>
                          {protectedProfiles.map((profile) => (
                            <MenuItem key={profile.id} value={profile.id}>
                              {profile.name}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Impact Assessment"
                        multiline
                        rows={3}
                        value={formData.impact_assessment}
                        onChange={(e) => setFormData({ ...formData, impact_assessment: e.target.value })}
                        placeholder="Assessment of potential impact..."
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Action Taken"
                        multiline
                        rows={3}
                        value={formData.action_taken}
                        onChange={(e) => setFormData({ ...formData, action_taken: e.target.value })}
                        placeholder="Actions taken to address the threat..."
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Assigned To"
                        value={formData.assigned_to}
                        onChange={(e) => setFormData({ ...formData, assigned_to: e.target.value })}
                        placeholder="Person responsible for handling this threat"
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Due Date"
                        type="date"
                        value={formData.due_date}
                        onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                        InputLabelProps={{
                          shrink: true,
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <FormControl fullWidth>
                        <InputLabel>Reported to Platform</InputLabel>
                        <Select
                          value={formData.reported_to_platform}
                          onChange={(e) => setFormData({ ...formData, reported_to_platform: e.target.value })}
                          label="Reported to Platform"
                        >
                          <MenuItem value="false">No</MenuItem>
                          <MenuItem value="true">Yes</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <FormControl fullWidth>
                        <InputLabel>Legal Action</InputLabel>
                        <Select
                          value={formData.legal_action}
                          onChange={(e) => setFormData({ ...formData, legal_action: e.target.value })}
                          label="Legal Action"
                        >
                          <MenuItem value="false">No</MenuItem>
                          <MenuItem value="true">Yes</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                  </Grid>
                </Box>
              )}

              {/* Screenshots Tab */}
              {activeTab === 1 && editingThreat && (
                <Box sx={{ mt: 2 }}>
                  <ScreenshotManager
                    threatId={editingThreat.id}
                    url={editingThreat.url || undefined}
                    onScreenshotUpdate={() => {
                      // Refresh threat data when screenshots are updated
                      loadThreats();
                    }}
                  />
                </Box>
              )}

              {/* State Capture Tab */}
              {activeTab === 2 && editingThreat && (
                <Box sx={{ mt: 2 }}>
                  <StateCaptureManager
                    threatId={editingThreat.id}
                    initialUrl={editingThreat.url || ''}
                  />
                </Box>
              )}
            </Box>
          ) : (
            <Box sx={{ mt: 2 }}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                    placeholder="Brief description of the threat"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth required>
                    <InputLabel>Threat Type</InputLabel>
                    <Select
                      value={formData.threat_type}
                      onChange={(e) => setFormData({ ...formData, threat_type: e.target.value })}
                      label="Threat Type"
                    >
                      {THREAT_TYPES.map((type) => (
                        <MenuItem key={type.value} value={type.value}>
                          {type.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Platform</InputLabel>
                    <Select
                      value={formData.platform}
                      onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                      label="Platform"
                    >
                      <MenuItem value="">
                        <em>None</em>
                      </MenuItem>
                      {PLATFORM_OPTIONS.map((platform) => (
                        <MenuItem key={platform.value} value={platform.value}>
                          {platform.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="URL"
                    value={formData.url}
                    onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                    placeholder="https://..."
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Description"
                    multiline
                    rows={4}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Detailed description of the threat..."
                  />
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={!formData.title || !formData.threat_type || loading}
          >
            {loading ? <CircularProgress size={20} /> : editingThreat ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default Threats