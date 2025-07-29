import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Box,
  Typography,
  Tabs,
  Tab,
  Grid,
  Alert,
  CircularProgress,
  IconButton,
  Paper,
  Divider,
  Card,
  CardContent,
  CardActions,
  Chip,
} from '@mui/material'
import {
  Close as CloseIcon,
  Person as PersonIcon,
  Security as SecurityIcon,
  Work as WorkIcon,
  AccountBalance as AccountBalanceIcon,
  Extension as ExtensionIcon,
  CloudUpload as CloudUploadIcon,
  CloudDownload as CloudDownloadIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Facebook as FacebookIcon,
  Twitter as TwitterIcon,
  Instagram as InstagramIcon,
  Language as LanguageIcon,
  PhotoLibrary as PhotoLibraryIcon,
  Description as DocumentIcon,
} from '@mui/icons-material'
import { Profile, ProfileCreate, ProfileUpdate } from '../types/Profile'
import { Credential, CredentialFormData } from '../types/credential'
import { getCredentials, createCredential, updateCredential, deleteCredential } from '../api/credentialService'
import ImageGallery from './ImageGallery'
import CredentialFormInline from './CredentialFormInline'
import DocumentManager from './DocumentManager'

interface ProfileFormProps {
  open: boolean
  onClose: () => void
  onSubmit: (profile: ProfileCreate | ProfileUpdate) => Promise<void>
  profile?: Profile | null
  mode: 'create' | 'edit'
}

interface TabPanelProps {
  children?: React.ReactNode
  index: number
  value: number
}

const TabPanel: React.FC<TabPanelProps> = ({ children, value, index }) => {
  return (
    <div hidden={value !== index} style={{ paddingTop: '16px' }}>
      {value === index && children}
    </div>
  )
}

const ProfileForm: React.FC<ProfileFormProps> = ({
  open,
  onClose,
  onSubmit,
  profile,
  mode,
}) => {
  const [activeTab, setActiveTab] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Form state
  const [formData, setFormData] = useState({
    full_name: '',
    main_email: '',
    password: '',
    category: 'Infiltered' as 'Infiltered' | 'Impostor' | 'Archived',
    phone_number: '',
    address: '',
    geo_coordinates: '',
    facebook_link: '',
    twitter_link: '',
    instagram_link: '',
    date_of_birth: '',
    username: '',
    user_agent: '',
    financial_data: '',
    employment_data: '',
    physical_data: '',
    misc_data: '',
    associated_services: '',
  })

  // Form validation errors
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Credentials state
  const [credentials, setCredentials] = useState<Credential[]>([])
  const [showCredentialForm, setShowCredentialForm] = useState(false)
  const [editingCredential, setEditingCredential] = useState<Credential | null>(null)
  const [showPasswords, setShowPasswords] = useState<Record<number, boolean>>({})
  
  // Cookies state
  const [cookiesFile, setCookiesFile] = useState<File | null>(null)
  const [cookiesUploading, setCookiesUploading] = useState(false)

  // Load credentials when profile changes
  useEffect(() => {
    if (mode === 'edit' && profile?.id) {
      loadCredentials()
    } else {
      setCredentials([])
    }
  }, [mode, profile])

  // Initialize form data when profile changes
  useEffect(() => {
    if (mode === 'edit' && profile) {
      setFormData({
        full_name: profile.full_name || '',
        main_email: profile.main_email || '',
        password: profile.password || '',
        category: profile.category || 'Infiltered',
        phone_number: profile.phone_number || '',
        address: profile.address || '',
        geo_coordinates: profile.geo_coordinates || '',
        facebook_link: profile.facebook_link || '',
        twitter_link: profile.twitter_link || '',
        instagram_link: profile.instagram_link || '',
        date_of_birth: profile.date_of_birth || '',
        username: profile.username || '',
        user_agent: profile.user_agent || '',
        financial_data: profile.financial_data || '',
        employment_data: profile.employment_data || '',
        physical_data: profile.physical_data || '',
        misc_data: profile.misc_data || '',
        associated_services: profile.associated_services || '',
      })
    } else {
      // Reset form for create mode
      setFormData({
        full_name: '',
        main_email: '',
        password: '',
        category: 'Infiltered',
        phone_number: '',
        address: '',
        geo_coordinates: '',
        facebook_link: '',
        twitter_link: '',
        instagram_link: '',
        date_of_birth: '',
        username: '',
        user_agent: '',
        financial_data: '',
        employment_data: '',
        physical_data: '',
        misc_data: '',
        associated_services: '',
      })
    }
    setErrors({})
    setError(null)
    setActiveTab(0)
    setShowCredentialForm(false)
    setEditingCredential(null)
    setCookiesFile(null)
  }, [mode, profile, open])

  const handleInputChange = (field: string) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value,
    }))
    
    // Clear field error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: '',
      }))
    }
  }

  const handleSelectChange = (field: string) => (
    event: any
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value,
    }))
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    // Required fields
    if (!formData.full_name.trim()) {
      newErrors.full_name = 'Full name is required'
    }

    if (!formData.main_email.trim()) {
      newErrors.main_email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.main_email)) {
      newErrors.main_email = 'Please enter a valid email address'
    }

    if (!formData.password.trim()) {
      newErrors.password = 'Password is required'
    }

    // Validate JSON fields
    const jsonFields = ['financial_data', 'employment_data', 'physical_data', 'misc_data', 'associated_services']
    jsonFields.forEach(field => {
      const value = formData[field as keyof typeof formData]
      if (value && value.trim()) {
        try {
          JSON.parse(value)
        } catch {
          newErrors[field] = 'Please enter valid JSON format'
        }
      }
    })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validateForm()) {
      return
    }

    setLoading(true)
    setError(null)

    try {
      // Prepare data for submission
      const submitData = { ...formData }
      
      // Remove empty strings for optional fields
      Object.keys(submitData).forEach(key => {
        if (submitData[key as keyof typeof submitData] === '') {
          delete submitData[key as keyof typeof submitData]
        }
      })

      await onSubmit(submitData)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile')
    } finally {
      setLoading(false)
    }
  }

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue)
  }

  const formatJsonField = (field: string) => {
    const value = formData[field as keyof typeof formData]
    if (!value) return

    try {
      const parsed = JSON.parse(value)
      const formatted = JSON.stringify(parsed, null, 2)
      setFormData(prev => ({
        ...prev,
        [field]: formatted,
      }))
    } catch {
      // Invalid JSON, leave as is
    }
  }

  // Credentials functions
  const loadCredentials = async () => {
    if (!profile?.id) return
    try {
      const data = await getCredentials(profile.id)
      setCredentials(data)
    } catch (error) {
      console.error('Error loading credentials:', error)
    }
  }

  const handleAddCredential = () => {
    setEditingCredential(null)
    setShowCredentialForm(true)
  }

  const handleEditCredential = (credential: Credential) => {
    setEditingCredential(credential)
    setShowCredentialForm(true)
  }

  const handleSaveCredential = async (credentialData: CredentialFormData) => {
    if (!profile?.id) return
    
    try {
      if (editingCredential) {
        const updated = await updateCredential(profile.id, editingCredential.id, credentialData)
        setCredentials(prev => prev.map(c => c.id === updated.id ? updated : c))
      } else {
        const newCredential = await createCredential(profile.id, credentialData)
        setCredentials(prev => [newCredential, ...prev])
      }
      setShowCredentialForm(false)
      setEditingCredential(null)
    } catch (error) {
      console.error('Error saving credential:', error)
      setError('Failed to save credential')
    }
  }

  const handleDeleteCredential = async (credentialId: number) => {
    if (!profile?.id || !window.confirm('Are you sure you want to delete this credential?')) return
    
    try {
      await deleteCredential(profile.id, credentialId)
      setCredentials(prev => prev.filter(c => c.id !== credentialId))
    } catch (error) {
      console.error('Error deleting credential:', error)
      setError('Failed to delete credential')
    }
  }

  const togglePasswordVisibility = (credentialId: number) => {
    setShowPasswords(prev => ({
      ...prev,
      [credentialId]: !prev[credentialId]
    }))
  }

  const getPlatformIcon = (platform: string) => {
    switch (platform.toLowerCase()) {
      case 'facebook': return <FacebookIcon />
      case 'twitter': return <TwitterIcon />
      case 'instagram': return <InstagramIcon />
      default: return <LanguageIcon />
    }
  }

  const getPlatformColor = (platform: string) => {
    switch (platform.toLowerCase()) {
      case 'facebook': return '#1877F2'
      case 'twitter': return '#1DA1F2'
      case 'instagram': return '#E4405F'
      default: return '#666'
    }
  }

  // Cookies functions
  const handleCookiesFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setCookiesFile(file)
    }
  }

  const handleUploadCookies = async () => {
    if (!cookiesFile || !profile?.id) return
    
    setCookiesUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', cookiesFile)
      
      const response = await fetch(`/api/profiles/${profile.id}/upload-cookies`, {
        method: 'POST',
        body: formData,
      })
      
      if (!response.ok) throw new Error('Upload failed')
      
      setCookiesFile(null)
      // Reset file input
      const fileInput = document.getElementById('cookies-file-input') as HTMLInputElement
      if (fileInput) fileInput.value = ''
    } catch (error) {
      console.error('Error uploading cookies:', error)
      setError('Failed to upload cookies file')
    } finally {
      setCookiesUploading(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { minHeight: '80vh' }
      }}
    >
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">
            {mode === 'create' ? 'Create New Profile' : `Edit Profile: ${profile?.full_name}`}
          </Typography>
          <IconButton onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent dividers>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Tabs value={activeTab} onChange={handleTabChange} sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tab icon={<PersonIcon />} label="Identity" />
          <Tab icon={<SecurityIcon />} label="Credentials" />
          <Tab icon={<PhotoLibraryIcon />} label="Images" />
          <Tab icon={<DocumentIcon />} label="Documents" />
          <Tab icon={<WorkIcon />} label="Employment" />
          <Tab icon={<AccountBalanceIcon />} label="Financial" />
          <Tab icon={<ExtensionIcon />} label="Additional" />
        </Tabs>

        {/* Identity Tab */}
        <TabPanel value={activeTab} index={0}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Full Name *"
                value={formData.full_name}
                onChange={handleInputChange('full_name')}
                error={!!errors.full_name}
                helperText={errors.full_name}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Email *"
                type="email"
                value={formData.main_email}
                onChange={handleInputChange('main_email')}
                error={!!errors.main_email}
                helperText={errors.main_email}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Password *"
                type="password"
                value={formData.password}
                onChange={handleInputChange('password')}
                error={!!errors.password}
                helperText={errors.password || 'Note: Passwords are stored in plain text for MVP'}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Phone Number"
                value={formData.phone_number}
                onChange={handleInputChange('phone_number')}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Username"
                value={formData.username}
                onChange={handleInputChange('username')}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Date of Birth"
                value={formData.date_of_birth}
                onChange={handleInputChange('date_of_birth')}
                placeholder="YYYY-MM-DD"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Category</InputLabel>
                <Select
                  value={formData.category}
                  onChange={handleSelectChange('category')}
                  label="Category"
                >
                  <MenuItem value="Infiltered">Infiltered</MenuItem>
                  <MenuItem value="Impostor">Impostor</MenuItem>
                  <MenuItem value="Archived">Archived</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Address"
                multiline
                rows={2}
                value={formData.address}
                onChange={handleInputChange('address')}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Facebook Profile"
                value={formData.facebook_link}
                onChange={handleInputChange('facebook_link')}
                placeholder="https://facebook.com/username"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Twitter Profile"
                value={formData.twitter_link}
                onChange={handleInputChange('twitter_link')}
                placeholder="https://twitter.com/username"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Instagram Profile"
                value={formData.instagram_link}
                onChange={handleInputChange('instagram_link')}
                placeholder="https://instagram.com/username"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Geographic Coordinates"
                value={formData.geo_coordinates}
                onChange={handleInputChange('geo_coordinates')}
                placeholder="latitude, longitude"
              />
            </Grid>
          </Grid>
        </TabPanel>

        {/* Credentials Tab */}
        <TabPanel value={activeTab} index={1}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Basic Authentication
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="User Agent"
                  multiline
                  rows={3}
                  value={formData.user_agent}
                  onChange={handleInputChange('user_agent')}
                  placeholder="Browser user agent string"
                />
              </Grid>
            </Grid>
          </Box>

          <Divider sx={{ my: 3 }} />

          {/* Social Media Credentials */}
          <Box sx={{ mb: 3 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6">
                Social Media Credentials
              </Typography>
              {mode === 'edit' && (
                <Button
                  startIcon={<AddIcon />}
                  onClick={handleAddCredential}
                  variant="outlined"
                  size="small"
                >
                  Add Credential
                </Button>
              )}
            </Box>

            {mode === 'create' && (
              <Alert severity="info" sx={{ mb: 2 }}>
                Social media credentials can be added after creating the profile.
              </Alert>
            )}

            {mode === 'edit' && (
              <>
                {showCredentialForm && (
                  <Card sx={{ mb: 2, border: '2px solid', borderColor: 'primary.main' }}>
                    <CardContent>
                      <CredentialFormInline
                        initialData={editingCredential}
                        onSave={handleSaveCredential}
                        onCancel={() => {
                          setShowCredentialForm(false)
                          setEditingCredential(null)
                        }}
                      />
                    </CardContent>
                  </Card>
                )}

                {credentials.length > 0 ? (
                  <Grid container spacing={2}>
                    {credentials.map((credential) => (
                      <Grid item xs={12} sm={6} key={credential.id}>
                        <Card 
                          sx={{ 
                            height: '100%',
                            border: '1px solid',
                            borderColor: 'divider',
                            '&:hover': {
                              borderColor: 'primary.main',
                              boxShadow: 2
                            }
                          }}
                        >
                          <CardContent>
                            <Box display="flex" alignItems="center" mb={1}>
                              <Box 
                                sx={{ 
                                  color: getPlatformColor(credential.platform),
                                  mr: 1 
                                }}
                              >
                                {getPlatformIcon(credential.platform)}
                              </Box>
                              <Chip
                                label={credential.platform.charAt(0).toUpperCase() + credential.platform.slice(1)}
                                size="small"
                                sx={{
                                  backgroundColor: getPlatformColor(credential.platform),
                                  color: 'white',
                                  fontWeight: 'bold'
                                }}
                              />
                            </Box>
                            
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              Username/Email
                            </Typography>
                            <Typography variant="body1" sx={{ mb: 1, wordBreak: 'break-word' }}>
                              {credential.username}
                            </Typography>
                            
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              Password
                            </Typography>
                            <Box display="flex" alignItems="center" mb={1}>
                              <Typography 
                                variant="body1" 
                                sx={{ 
                                  fontFamily: 'monospace',
                                  flex: 1,
                                  mr: 1
                                }}
                              >
                                {showPasswords[credential.id] 
                                  ? credential.password 
                                  : '•'.repeat(credential.password.length)
                                }
                              </Typography>
                              <IconButton
                                size="small"
                                onClick={() => togglePasswordVisibility(credential.id)}
                              >
                                {showPasswords[credential.id] ? <VisibilityOffIcon /> : <VisibilityIcon />}
                              </IconButton>
                            </Box>
                            
                            {credential.notes && (
                              <>
                                <Typography variant="body2" color="text.secondary" gutterBottom>
                                  Notes
                                </Typography>
                                <Typography variant="body2" sx={{ mb: 1 }}>
                                  {credential.notes}
                                </Typography>
                              </>
                            )}
                          </CardContent>
                          
                          <CardActions>
                            <Button
                              size="small"
                              startIcon={<EditIcon />}
                              onClick={() => handleEditCredential(credential)}
                            >
                              Edit
                            </Button>
                            <Button
                              size="small"
                              startIcon={<DeleteIcon />}
                              onClick={() => handleDeleteCredential(credential.id)}
                              color="error"
                            >
                              Delete
                            </Button>
                          </CardActions>
                        </Card>
                      </Grid>
                    ))}
                  </Grid>
                ) : (
                  <Paper sx={{ p: 3, textAlign: 'center', bgcolor: 'grey.50' }}>
                    <SecurityIcon sx={{ fontSize: 48, color: 'grey.400', mb: 1 }} />
                    <Typography variant="h6" color="text.secondary" gutterBottom>
                      No credentials added yet
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      Add social media credentials to keep track of login information
                    </Typography>
                    <Button
                      variant="contained"
                      startIcon={<AddIcon />}
                      onClick={handleAddCredential}
                    >
                      Add First Credential
                    </Button>
                  </Paper>
                )}
              </>
            )}
          </Box>

          <Divider sx={{ my: 3 }} />

          {/* Cookies Management */}
          <Box>
            <Typography variant="h6" gutterBottom>
              Cookies Management
            </Typography>
            
            {mode === 'create' && (
              <Alert severity="info" sx={{ mb: 2 }}>
                Cookies can be uploaded after creating the profile.
              </Alert>
            )}

            {mode === 'edit' && (
              <Paper sx={{ p: 2, bgcolor: 'grey.50' }}>
                <Grid container spacing={2} alignItems="center">
                  <Grid item xs={12} sm={6}>
                    <input
                      accept=".txt"
                      style={{ display: 'none' }}
                      id="cookies-file-input"
                      type="file"
                      onChange={handleCookiesFileChange}
                    />
                    <label htmlFor="cookies-file-input">
                      <Button
                        variant="outlined"
                        component="span"
                        startIcon={<CloudUploadIcon />}
                        fullWidth
                      >
                        Select Cookies File
                      </Button>
                    </label>
                  </Grid>
                  
                  <Grid item xs={12} sm={6}>
                    {cookiesFile && (
                      <Box>
                        <Typography variant="body2" gutterBottom>
                          Selected: {cookiesFile.name}
                        </Typography>
                        <Button
                          variant="contained"
                          onClick={handleUploadCookies}
                          disabled={cookiesUploading}
                          startIcon={cookiesUploading ? <CircularProgress size={16} /> : <CloudUploadIcon />}
                          fullWidth
                        >
                          {cookiesUploading ? 'Uploading...' : 'Upload Cookies'}
                        </Button>
                      </Box>
                    )}
                  </Grid>
                </Grid>
                
                {profile?.cookies_path && (
                  <Box mt={2}>
                    <Alert severity="success">
                      <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Typography variant="body2">
                          Cookies file is available for this profile
                        </Typography>
                        <Button
                          size="small"
                          startIcon={<CloudDownloadIcon />}
                          onClick={() => {
                            // Handle download - this would need to be passed as a prop
                            window.open(`/api/profiles/${profile.id}/download-cookies`, '_blank')
                          }}
                        >
                          Download
                        </Button>
                      </Box>
                    </Alert>
                  </Box>
                )}
                
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                  Upload cookies.txt files to maintain session state across different tools and browsers.
                  Only .txt files are accepted (max 10MB).
                </Typography>
              </Paper>
            )}
          </Box>
        </TabPanel>

        {/* Images Tab */}
        <TabPanel value={activeTab} index={2}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Profile Images
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Upload and manage profile images and additional photos
            </Typography>
          </Box>
          
          {profile?.id ? (
            <ImageGallery profileId={profile.id} onImageUpdate={() => {}} />
          ) : (
            <Alert severity="info">
              Save the profile first to add images
            </Alert>
          )}
        </TabPanel>

        {/* Documents Tab */}
        <TabPanel value={activeTab} index={3}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Profile Documents
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Upload and manage documents like resumes, contracts, ID documents, etc.
            </Typography>
          </Box>
          
          {profile?.id ? (
            <DocumentManager profileId={profile.id} onDocumentUpdate={() => {}} />
          ) : (
            <Alert severity="info">
              Save the profile first to add documents
            </Alert>
          )}
        </TabPanel>

        {/* Employment Tab */}
        <TabPanel value={activeTab} index={4}>
          <TextField
            fullWidth
            label="Employment Data (JSON)"
            multiline
            rows={8}
            value={formData.employment_data}
            onChange={handleInputChange('employment_data')}
            error={!!errors.employment_data}
            helperText={errors.employment_data || 'Enter employment information in JSON format'}
            placeholder='{"company": "Example Corp", "position": "Developer", "salary": 75000}'
            onBlur={() => formatJsonField('employment_data')}
          />
        </TabPanel>

        {/* Financial Tab */}
        <TabPanel value={activeTab} index={5}>
          <TextField
            fullWidth
            label="Financial Data (JSON)"
            multiline
            rows={8}
            value={formData.financial_data}
            onChange={handleInputChange('financial_data')}
            error={!!errors.financial_data}
            helperText={errors.financial_data || 'Enter financial information in JSON format (WARNING: High risk data)'}
            placeholder='{"bank": "Example Bank", "account": "****1234", "credit_score": 750}'
            onBlur={() => formatJsonField('financial_data')}
          />
        </TabPanel>

        {/* Additional Tab */}
        <TabPanel value={activeTab} index={6}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Physical Data (JSON)"
                multiline
                rows={4}
                value={formData.physical_data}
                onChange={handleInputChange('physical_data')}
                error={!!errors.physical_data}
                helperText={errors.physical_data}
                placeholder='{"height": "5ft 10in", "weight": "170 lbs", "eye_color": "brown"}'
                onBlur={() => formatJsonField('physical_data')}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Associated Services (JSON)"
                multiline
                rows={4}
                value={formData.associated_services}
                onChange={handleInputChange('associated_services')}
                error={!!errors.associated_services}
                helperText={errors.associated_services}
                placeholder='{"social_media": ["twitter", "linkedin"], "email_accounts": ["personal@example.com"]}'
                onBlur={() => formatJsonField('associated_services')}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Miscellaneous Data (JSON)"
                multiline
                rows={4}
                value={formData.misc_data}
                onChange={handleInputChange('misc_data')}
                error={!!errors.misc_data}
                helperText={errors.misc_data}
                placeholder='{"favorite_color": "blue", "vehicle": "Honda Civic", "guid": "123e4567-e89b-12d3-a456-426614174000"}'
                onBlur={() => formatJsonField('misc_data')}
              />
            </Grid>
          </Grid>
        </TabPanel>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading}
          startIcon={loading ? <CircularProgress size={20} /> : null}
        >
          {loading ? 'Saving...' : (mode === 'create' ? 'Create Profile' : 'Update Profile')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ProfileForm