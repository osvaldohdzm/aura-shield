import React, { useState } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Chip,
  Grid,
  Paper,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  IconButton,
  Tooltip,
} from '@mui/material'
import {
  Close as CloseIcon,
  Edit as EditIcon,
  ExpandMore as ExpandMoreIcon,
  Person as PersonIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  LocationOn as LocationOnIcon,
  Work as WorkIcon,
  AccountBalance as AccountBalanceIcon,
  FitnessCenter as FitnessCenterIcon,
  Extension as ExtensionIcon,
  CloudDownload as CloudDownloadIcon,
  Facebook as FacebookIcon,
  Twitter as TwitterIcon,
  Instagram as InstagramIcon,
} from '@mui/icons-material'
import { Profile } from '../types/Profile'
import CredentialsList from './CredentialsList'
import DocumentManager from './DocumentManager'

interface ProfileDetailsProps {
  profile: Profile | null
  open: boolean
  onClose: () => void
  onEdit: (profile: Profile) => void
  onDownloadCookies?: (id: number) => Promise<void>
}

const ProfileDetails: React.FC<ProfileDetailsProps> = ({
  profile,
  open,
  onClose,
  onEdit,
  onDownloadCookies,
}) => {
  const [expanded, setExpanded] = useState<string | false>('basic')
  const [activeTab, setActiveTab] = useState('details')

  if (!profile) return null

  const handleAccordionChange = (panel: string) => (
    _event: React.SyntheticEvent,
    isExpanded: boolean
  ) => {
    setExpanded(isExpanded ? panel : false)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const formatJsonData = (jsonString?: string) => {
    if (!jsonString) return 'No data'
    try {
      const parsed = JSON.parse(jsonString)
      return JSON.stringify(parsed, null, 2)
    } catch {
      return jsonString
    }
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Infiltered':
        return 'success'
      case 'Impostor':
        return 'primary'
      case 'Archived':
        return 'default'
      default:
        return 'default'
    }
  }

  const handleDownloadCookies = async () => {
    if (onDownloadCookies) {
      try {
        await onDownloadCookies(profile.id)
      } catch (error) {
        console.error('Failed to download cookies:', error)
      }
    }
  }

  // Tabs for the profile details view
  const tabs = [
    { id: 'details', label: 'Profile Details' },
    { id: 'credentials', label: 'Credentials' },
    { id: 'documents', label: 'Documents' },
  ]

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        style: {
          minHeight: '80vh',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      <DialogTitle sx={{ p: 0 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 3, pt: 1 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
            <Box display="flex" alignItems="center">
              <PersonIcon color="primary" sx={{ mr: 1 }} />
              <Typography variant="h6">
                {profile.full_name || 'Profile Details'}
              </Typography>
              <Chip 
                label={profile.category} 
                color={getCategoryColor(profile.category)} 
                size="small" 
                sx={{ ml: 1, textTransform: 'capitalize' }}
              />
            </Box>
            <Box>
              <Tooltip title="Edit Profile">
                <IconButton
                  onClick={() => onEdit(profile)}
                  color="primary"
                  size="large"
                >
                  <EditIcon />
                </IconButton>
              </Tooltip>
              <IconButton onClick={onClose} size="large">
                <CloseIcon />
              </IconButton>
            </Box>
          </Box>
          
          {/* Tabs */}
          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            {tabs.map((tab) => (
              <Button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                sx={{
                  textTransform: 'none',
                  color: activeTab === tab.id ? 'primary.main' : 'text.secondary',
                  borderBottom: activeTab === tab.id ? '2px solid' : 'none',
                  borderColor: 'primary.main',
                  borderRadius: 0,
                  px: 2,
                  py: 1.5,
                  mr: 1,
                  '&:hover': {
                    backgroundColor: 'action.hover',
                  },
                }}
              >
                {tab.label}
              </Button>
            ))}
          </Box>
        </Box>
      </DialogTitle>

      <DialogContent dividers sx={{ flex: 1, p: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {activeTab === 'details' ? (
          <Box sx={{ overflowY: 'auto', p: 2 }}>
            <Accordion
              expanded={expanded === 'basic'}
              onChange={handleAccordionChange('basic')}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography>Basic Information</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="textSecondary">
                      Full Name
                    </Typography>
                    <Typography gutterBottom>{profile.full_name || 'N/A'}</Typography>

                    <Typography variant="subtitle2" color="textSecondary">
                      Username
                    </Typography>
                    <Typography gutterBottom>{profile.username || 'N/A'}</Typography>

                    <Typography variant="subtitle2" color="textSecondary">
                      Email
                    </Typography>
                    <Typography gutterBottom>
                      <Box display="flex" alignItems="center">
                        <EmailIcon fontSize="small" sx={{ mr: 1 }} />
                        {profile.main_email || 'N/A'}
                      </Box>
                    </Typography>

                    <Typography variant="subtitle2" color="textSecondary">
                      Phone Number
                    </Typography>
                    <Typography gutterBottom>
                      <Box display="flex" alignItems="center">
                        <PhoneIcon fontSize="small" sx={{ mr: 1 }} />
                        {profile.phone_number || 'N/A'}
                      </Box>
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="textSecondary">
                      Date of Birth
                    </Typography>
                    <Typography gutterBottom>
                      {profile.date_of_birth || 'N/A'}
                    </Typography>

                    <Typography variant="subtitle2" color="textSecondary">
                      Gender
                    </Typography>
                    <Typography gutterBottom>
                      {profile.gender || 'N/A'}
                    </Typography>

                    <Typography variant="subtitle2" color="textSecondary">
                      Address
                    </Typography>
                    <Typography gutterBottom>
                      <Box display="flex" alignItems="center">
                        <LocationOnIcon fontSize="small" sx={{ mr: 1 }} />
                        {profile.address || 'N/A'}
                      </Box>
                    </Typography>
                  </Grid>
                </Grid>
              </AccordionDetails>
            </Accordion>

            <Accordion
              expanded={expanded === 'work'}
              onChange={handleAccordionChange('work')}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Box display="flex" alignItems="center">
                  <WorkIcon color="primary" sx={{ mr: 1 }} />
                  <Typography>Work & Education</Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="textSecondary">
                      Occupation
                    </Typography>
                    <Typography gutterBottom>
                      {profile.occupation || 'N/A'}
                    </Typography>

                    <Typography variant="subtitle2" color="textSecondary">
                      Company
                    </Typography>
                    <Typography gutterBottom>
                      {profile.company || 'N/A'}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="textSecondary">
                      Education
                    </Typography>
                    <Typography gutterBottom>
                      <Box display="flex" alignItems="center">
                        <AccountBalanceIcon fontSize="small" sx={{ mr: 1 }} />
                        {profile.education || 'N/A'}
                      </Box>
                    </Typography>
                  </Grid>
                </Grid>
              </AccordionDetails>
            </Accordion>

            <Accordion
              expanded={expanded === 'interests'}
              onChange={handleAccordionChange('interests')}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Box display="flex" alignItems="center">
                  <FitnessCenterIcon color="primary" sx={{ mr: 1 }} />
                  <Typography>Interests & Hobbies</Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                <Typography variant="subtitle2" color="textSecondary">
                  Interests
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
                  {profile.interests && profile.interests.length > 0 ? (
                    profile.interests.map((interest: string, index: number) => (
                      <Chip
                        key={index}
                        label={interest.trim()}
                        size="small"
                        color="primary"
                        variant="outlined"
                      />
                    ))
                  ) : (
                    <Typography>No interests specified</Typography>
                  )}
                </Box>

                <Typography variant="subtitle2" color="textSecondary">
                  Hobbies
                </Typography>
                <Typography>{profile.hobbies || 'N/A'}</Typography>
              </AccordionDetails>
            </Accordion>

            <Accordion
              expanded={expanded === 'social'}
              onChange={handleAccordionChange('social')}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Box display="flex" alignItems="center">
                  <ExtensionIcon color="primary" sx={{ mr: 1 }} />
                  <Typography>Social Media</Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={4}>
                    <Typography variant="subtitle2" color="textSecondary">
                      <Box display="flex" alignItems="center">
                        <FacebookIcon fontSize="small" sx={{ mr: 1 }} />
                        Facebook
                      </Box>
                    </Typography>
                    <Typography gutterBottom>
                      {profile.facebook_link ? (
                        <a
                          href={profile.facebook_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: 'inherit' }}
                        >
                          {profile.facebook_link}
                        </a>
                      ) : (
                        'N/A'
                      )}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Typography variant="subtitle2" color="textSecondary">
                      <Box display="flex" alignItems="center">
                        <TwitterIcon fontSize="small" sx={{ mr: 1 }} />
                        Twitter
                      </Box>
                    </Typography>
                    <Typography gutterBottom>
                      {profile.twitter_link ? (
                        <a
                          href={profile.twitter_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: 'inherit' }}
                        >
                          {profile.twitter_link}
                        </a>
                      ) : (
                        'N/A'
                      )}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Typography variant="subtitle2" color="textSecondary">
                      <Box display="flex" alignItems="center">
                        <InstagramIcon fontSize="small" sx={{ mr: 1 }} />
                        Instagram
                      </Box>
                    </Typography>
                    <Typography gutterBottom>
                      {profile.instagram_link ? (
                        <a
                          href={profile.instagram_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: 'inherit' }}
                        >
                          {profile.instagram_link}
                        </a>
                      ) : (
                        'N/A'
                      )}
                    </Typography>
                  </Grid>
                </Grid>
              </AccordionDetails>
            </Accordion>

            <Accordion
              expanded={expanded === 'technical'}
              onChange={handleAccordionChange('technical')}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography>Technical Details</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="textSecondary">
                      User Agent
                    </Typography>
                    <Typography gutterBottom style={{ wordBreak: 'break-word' }}>
                      {profile.user_agent || 'N/A'}
                    </Typography>

                    <Typography variant="subtitle2" color="textSecondary">
                      Browser Fingerprint
                    </Typography>
                    <Typography gutterBottom style={{ wordBreak: 'break-word' }}>
                      {profile.browser_fingerprint || 'N/A'}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="textSecondary">
                      Device Details
                    </Typography>
                    <Typography gutterBottom style={{ wordBreak: 'break-word' }}>
                      {profile.device_details || 'N/A'}
                    </Typography>

                    <Typography variant="subtitle2" color="textSecondary">
                      Cookies File
                    </Typography>
                    <Box mt={1}>
                      {profile.cookies_path ? (
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<CloudDownloadIcon />}
                          onClick={handleDownloadCookies}
                        >
                          Download Cookies
                        </Button>
                      ) : (
                        <Typography>No cookies file available</Typography>
                      )}
                    </Box>
                  </Grid>
                </Grid>
              </AccordionDetails>
            </Accordion>

            <Accordion
              expanded={expanded === 'metadata'}
              onChange={handleAccordionChange('metadata')}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography>Metadata</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="textSecondary">
                      Created At
                    </Typography>
                    <Typography gutterBottom>
                      {formatDate(profile.created_at)}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="textSecondary">
                      Last Updated
                    </Typography>
                    <Typography gutterBottom>
                      {formatDate(profile.updated_at)}
                    </Typography>
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" color="textSecondary">
                      Additional Metadata
                    </Typography>
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 1,
                        bgcolor: 'background.default',
                        maxHeight: 200,
                        overflow: 'auto',
                      }}
                    >
                      <pre style={{ margin: 0, fontSize: '0.8rem' }}>
                        {formatJsonData(profile.metadata)}
                      </pre>
                    </Paper>
                  </Grid>
                </Grid>
              </AccordionDetails>
            </Accordion>
          </Box>
        ) : activeTab === 'credentials' ? (
          <Box sx={{ p: 2, flex: 1, overflow: 'auto' }}>
            <CredentialsList profileId={profile.id} />
          </Box>
        ) : activeTab === 'documents' ? (
          <Box sx={{ p: 2, flex: 1, overflow: 'auto' }}>
            <DocumentManager profileId={profile.id} />
          </Box>
        ) : null}
      </DialogContent>

      <DialogActions>
        <Button onClick={() => onEdit(profile)} startIcon={<EditIcon />}>
          Edit Profile
        </Button>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  )
}

export default ProfileDetails