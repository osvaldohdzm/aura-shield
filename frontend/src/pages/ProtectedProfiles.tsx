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
  Switch,
  FormControlLabel,
} from '@mui/material'
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Security as SecurityIcon,
  Link as LinkIcon,
  Person as PersonIcon,
  Business as BusinessIcon,
  Public as PublicIcon,
  Close as CloseIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material'
import { ProtectedProfile, ProtectedProfileCreate } from '../types/Profile'
import {
  getProtectedProfiles,
  createProtectedProfile,
  updateProtectedProfile,
  deleteProtectedProfile,
  getProfileTypeDisplayName,
  getPlatformDisplayName,
  getStatusColor,
  getPriorityColor,
  getAlertLevelColor,
  PROFILE_TYPES,
  PLATFORMS,
  STATUS_OPTIONS,
  PRIORITY_OPTIONS,
  ALERT_LEVEL_OPTIONS,
} from '../services/protectedProfileService'

const ProtectedProfiles: React.FC = () => {
  const [profiles, setProfiles] = useState<ProtectedProfile[]>([])
  const [loading, setLoading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingProfile, setEditingProfile] = useState<ProtectedProfile | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Form state
  const [formData, setFormData] = useState<ProtectedProfileCreate>({
    name: '',
    profile_type: '',
    platform: '',
    url: '',
    username: '',
    description: '',
    monitoring_enabled: 'true',
    alert_level: 'medium',
    keywords: '',
    status: 'active',
    priority: 'medium',
    contact_person: '',
    contact_email: '',
  })

  useEffect(() => {
    loadProfiles()
  }, [])

  const loadProfiles = async () => {
    try {
      setLoading(true)
      const data = await getProtectedProfiles()
      setProfiles(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load protected profiles')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingProfile(null)
    setFormData({
      name: '',
      profile_type: '',
      platform: '',
      url: '',
      username: '',
      description: '',
      monitoring_enabled: 'true',
      alert_level: 'medium',
      keywords: '',
      status: 'active',
      priority: 'medium',
      contact_person: '',
      contact_email: '',
    })
    setDialogOpen(true)
  }

  const handleEdit = (profile: ProtectedProfile) => {
    setEditingProfile(profile)
    setFormData({
      name: profile.name,
      profile_type: profile.profile_type,
      platform: profile.platform || '',
      url: profile.url || '',
      username: profile.username || '',
      description: profile.description || '',
      monitoring_enabled: profile.monitoring_enabled,
      alert_level: profile.alert_level,
      keywords: profile.keywords || '',
      status: profile.status,
      priority: profile.priority,
      contact_person: profile.contact_person || '',
      contact_email: profile.contact_email || '',
    })
    setDialogOpen(true)
  }

  const handleSubmit = async () => {
    try {
      setLoading(true)
      if (editingProfile) {
        await updateProtectedProfile(editingProfile.id, formData)
        setSuccess('Protected profile updated successfully!')
      } else {
        await createProtectedProfile(formData)
        setSuccess('Protected profile created successfully!')
      }
      setDialogOpen(false)
      loadProfiles()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save protected profile')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (profile: ProtectedProfile) => {
    if (!window.confirm(`Are you sure you want to delete "${profile.name}"?`)) {
      return
    }

    try {
      setLoading(true)
      await deleteProtectedProfile(profile.id)
      setSuccess('Protected profile deleted successfully!')
      loadProfiles()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete protected profile')
    } finally {
      setLoading(false)
    }
  }

  const getProfileIcon = (profileType: string) => {
    switch (profileType) {
      case 'social_media':
        return <PersonIcon />
      case 'company':
      case 'organization':
        return <BusinessIcon />
      case 'website':
        return <PublicIcon />
      default:
        return <SecurityIcon />
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <SecurityIcon />
            Perfiles Protegidos
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Gestiona los activos digitales que necesitan protección y monitoreo
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreate}
          disabled={loading}
        >
          Nuevo Perfil Protegido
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

      {/* Profiles Grid */}
      {!loading && (
        <Grid container spacing={3}>
          {profiles.length === 0 ? (
            <Grid item xs={12}>
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <SecurityIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  No protected profiles found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  Create your first protected profile to start monitoring digital assets
                </Typography>
                <Button variant="contained" startIcon={<AddIcon />} onClick={handleCreate}>
                  Create Protected Profile
                </Button>
              </Box>
            </Grid>
          ) : (
            profiles.map((profile) => (
              <Grid item xs={12} sm={6} md={4} key={profile.id}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <Avatar sx={{ mr: 2, bgcolor: 'primary.main' }}>
                        {getProfileIcon(profile.profile_type)}
                      </Avatar>
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography
                          variant="h6"
                          sx={{
                            fontWeight: 'bold',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                          title={profile.name}
                        >
                          {profile.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {getProfileTypeDisplayName(profile.profile_type)}
                        </Typography>
                      </Box>
                    </Box>

                    <Box sx={{ mb: 2 }}>
                      <Chip
                        label={profile.status}
                        color={getStatusColor(profile.status) as any}
                        size="small"
                        sx={{ mr: 1, mb: 1 }}
                      />
                      <Chip
                        label={`Priority: ${profile.priority}`}
                        color={getPriorityColor(profile.priority) as any}
                        size="small"
                        variant="outlined"
                        sx={{ mr: 1, mb: 1 }}
                      />
                      <Chip
                        label={`Alert: ${profile.alert_level}`}
                        color={getAlertLevelColor(profile.alert_level) as any}
                        size="small"
                        variant="outlined"
                        sx={{ mb: 1 }}
                      />
                    </Box>

                    {profile.platform && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        <strong>Platform:</strong> {getPlatformDisplayName(profile.platform)}
                      </Typography>
                    )}

                    {profile.username && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        <strong>Username:</strong> {profile.username}
                      </Typography>
                    )}

                    {profile.url && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        <strong>URL:</strong>{' '}
                        <a href={profile.url} target="_blank" rel="noopener noreferrer">
                          {profile.url.length > 30 ? profile.url.substring(0, 30) + '...' : profile.url}
                        </a>
                      </Typography>
                    )}

                    {profile.description && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        {profile.description}
                      </Typography>
                    )}

                    <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
                      {profile.monitoring_enabled === 'true' ? (
                        <CheckCircleIcon color="success" sx={{ mr: 1, fontSize: 16 }} />
                      ) : (
                        <WarningIcon color="warning" sx={{ mr: 1, fontSize: 16 }} />
                      )}
                      <Typography variant="caption" color="text.secondary">
                        Monitoring {profile.monitoring_enabled === 'true' ? 'Active' : 'Inactive'}
                      </Typography>
                    </Box>

                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                      Created: {formatDate(profile.created_at)}
                    </Typography>
                  </CardContent>

                  <Divider />

                  <CardActions>
                    {profile.url && (
                      <Tooltip title="Visit URL">
                        <IconButton
                          size="small"
                          onClick={() => window.open(profile.url, '_blank')}
                          color="primary"
                        >
                          <LinkIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                    <Tooltip title="Edit">
                      <IconButton
                        size="small"
                        onClick={() => handleEdit(profile)}
                        color="primary"
                      >
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton
                        size="small"
                        onClick={() => handleDelete(profile)}
                        color="error"
                      >
                        <DeleteIcon />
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
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {editingProfile ? 'Edit Protected Profile' : 'Create Protected Profile'}
          <IconButton
            onClick={() => setDialogOpen(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth required>
                  <InputLabel>Profile Type</InputLabel>
                  <Select
                    value={formData.profile_type}
                    onChange={(e) => setFormData({ ...formData, profile_type: e.target.value })}
                    label="Profile Type"
                  >
                    {PROFILE_TYPES.map((type) => (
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
                    {PLATFORMS.map((platform) => (
                      <MenuItem key={platform.value} value={platform.value}>
                        {platform.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Username"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                />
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
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe what this profile represents..."
                />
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
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Priority</InputLabel>
                  <Select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    label="Priority"
                  >
                    {PRIORITY_OPTIONS.map((priority) => (
                      <MenuItem key={priority.value} value={priority.value}>
                        {priority.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <InputLabel>Alert Level</InputLabel>
                  <Select
                    value={formData.alert_level}
                    onChange={(e) => setFormData({ ...formData, alert_level: e.target.value })}
                    label="Alert Level"
                  >
                    {ALERT_LEVEL_OPTIONS.map((level) => (
                      <MenuItem key={level.value} value={level.value}>
                        {level.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={formData.monitoring_enabled === 'true'}
                      onChange={(e) => setFormData({ ...formData, monitoring_enabled: e.target.checked ? 'true' : 'false' })}
                    />
                  }
                  label="Enable Monitoring"
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Keywords"
                  value={formData.keywords}
                  onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                  placeholder="Comma-separated keywords to monitor"
                  helperText="Keywords to monitor for threats (e.g., brand name, CEO name, etc.)"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Contact Person"
                  value={formData.contact_person}
                  onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Contact Email"
                  type="email"
                  value={formData.contact_email}
                  onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                />
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={!formData.name || !formData.profile_type || loading}
          >
            {loading ? <CircularProgress size={20} /> : editingProfile ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default ProtectedProfiles