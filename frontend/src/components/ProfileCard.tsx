import React, { useState } from 'react'
import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  Chip,
  Box,
  IconButton,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  DialogContentText,
  Alert,
  Avatar,
  Tooltip,
  Divider,
  Badge,
} from '@mui/material'
import {
  MoreVert as MoreVertIcon,
  Visibility as VisibilityIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  CloudUpload as CloudUploadIcon,
  CloudDownload as CloudDownloadIcon,
  Category as CategoryIcon,

  Email as EmailIcon,
  Phone as PhoneIcon,
  Facebook as FacebookIcon,
  Twitter as TwitterIcon,
  Instagram as InstagramIcon,
  CalendarToday as CalendarIcon,
  LocationOn as LocationIcon,
  Cookie as CookieIcon,
} from '@mui/icons-material'
import { Profile, CategoryUpdate } from '../types/Profile'

interface ProfileCardProps {
  profile: Profile
  onView: (profile: Profile) => void
  onEdit: (profile: Profile) => void
  onDelete: (id: number) => Promise<void>
  onCategoryChange: (id: number, category: CategoryUpdate) => Promise<void>
  onUploadCookies: (id: number, file: File) => Promise<void>
  onDownloadCookies: (id: number) => Promise<void>
}

const ProfileCard: React.FC<ProfileCardProps> = ({
  profile,
  onView,
  onEdit,
  onDelete,
  onCategoryChange,
  onUploadCookies,
  onDownloadCookies,
}) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [categoryMenuAnchor, setCategoryMenuAnchor] = useState<null | HTMLElement>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget)
  }

  const handleMenuClose = () => {
    setAnchorEl(null)
  }

  const handleCategoryMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setCategoryMenuAnchor(event.currentTarget)
    handleMenuClose()
  }

  const handleCategoryMenuClose = () => {
    setCategoryMenuAnchor(null)
  }

  const handleDeleteClick = () => {
    setDeleteDialogOpen(true)
    handleMenuClose()
  }

  const handleDeleteConfirm = async () => {
    setLoading(true)
    setError(null)
    try {
      await onDelete(profile.id)
      setDeleteDialogOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete profile')
    } finally {
      setLoading(false)
    }
  }

  const handleCategoryChange = async (newCategory: 'Infiltered' | 'Impostor' | 'Archived') => {
    setLoading(true)
    setError(null)
    try {
      await onCategoryChange(profile.id, { new_category: newCategory })
      handleCategoryMenuClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update category')
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Validate file type
      if (!file.name.endsWith('.txt')) {
        setError('Please select a .txt file')
        return
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        setError('File size too large (max 10MB)')
        return
      }

      setLoading(true)
      setError(null)

      try {
        await onUploadCookies(profile.id, file)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to upload file')
      } finally {
        setLoading(false)
      }
    }
    handleMenuClose()
    // Reset file input
    event.target.value = ''
  }

  const handleDownloadCookies = async () => {
    setLoading(true)
    setError(null)
    try {
      await onDownloadCookies(profile.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download cookies')
    } finally {
      setLoading(false)
    }
    handleMenuClose()
  }



  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const getCategoryGradient = (category: string) => {
    switch (category) {
      case 'Infiltered':
        return 'linear-gradient(135deg, #4caf50 0%, #81c784 100%)'
      case 'Impostor':
        return 'linear-gradient(135deg, #2196f3 0%, #64b5f6 100%)'
      case 'Archived':
        return 'linear-gradient(135deg, #757575 0%, #bdbdbd 100%)'
      default:
        return 'linear-gradient(135deg, #9e9e9e 0%, #e0e0e0 100%)'
    }
  }

  const socialMediaCount = [
    profile.facebook_link,
    profile.twitter_link,
    profile.instagram_link
  ].filter(Boolean).length

  return (
    <>
      <Card
        sx={{
          width: '100%',
          maxWidth: 380,
          minHeight: 320,
          m: 1,
          position: 'relative',
          borderRadius: 3,
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          overflow: 'hidden',
          '&:hover': {
            transform: 'translateY(-4px)',
            boxShadow: '0 16px 48px rgba(0,0,0,0.18)',
          }
        }}
      >
        {error && (
          <Alert
            severity="error"
            onClose={() => setError(null)}
            sx={{
              position: 'absolute',
              top: 8,
              left: 8,
              right: 8,
              zIndex: 10,
              borderRadius: 2
            }}
          >
            {error}
          </Alert>
        )}

        {/* Header with gradient background */}
        <Box
          sx={{
            background: getCategoryGradient(profile.category),
            p: 2,
            pb: 1,
            position: 'relative',
            color: 'white'
          }}
        >
          <Box display="flex" justifyContent="space-between" alignItems="flex-start">
            <Box display="flex" alignItems="center" gap={2} flex={1}>
              <Badge
                badgeContent={socialMediaCount}
                color="secondary"
                invisible={socialMediaCount === 0}
                sx={{
                  '& .MuiBadge-badge': {
                    backgroundColor: 'rgba(255,255,255,0.9)',
                    color: 'text.primary',
                    fontWeight: 'bold'
                  }
                }}
              >
                <Avatar
                  src={profile.profile_image_path ? `http://localhost:3000/api/profiles/${profile.id}/images/${profile.profile_image_path.split('_').pop()?.split('.')[0]}` : undefined}
                  sx={{
                    width: 56,
                    height: 56,
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    backdropFilter: 'blur(10px)',
                    border: '2px solid rgba(255,255,255,0.3)',
                    fontSize: '1.2rem',
                    fontWeight: 'bold'
                  }}
                >
                  {!profile.profile_image_path && getInitials(profile.full_name)}
                </Avatar>
              </Badge>

              <Box flex={1} minWidth={0}>
                <Typography
                  variant="h6"
                  component="h2"
                  sx={{
                    fontWeight: 600,
                    fontSize: '1.1rem',
                    lineHeight: 1.2,
                    mb: 0.5,
                    textShadow: '0 1px 2px rgba(0,0,0,0.1)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {profile.full_name}
                </Typography>
                <Chip
                  label={profile.category}
                  size="small"
                  sx={{
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    color: 'white',
                    fontWeight: 500,
                    fontSize: '0.75rem',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255,255,255,0.3)'
                  }}
                />
              </Box>
            </Box>

            <IconButton
              size="small"
              onClick={handleMenuOpen}
              disabled={loading}
              sx={{
                color: 'white',
                backgroundColor: 'rgba(255,255,255,0.1)',
                backdropFilter: 'blur(10px)',
                '&:hover': {
                  backgroundColor: 'rgba(255,255,255,0.2)',
                }
              }}
            >
              <MoreVertIcon />
            </IconButton>
          </Box>
        </Box>

        <CardContent sx={{ p: 2, pb: 1 }}>
          {/* Email */}
          <Box display="flex" alignItems="center" gap={1} mb={1.5}>
            <EmailIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
            <Typography
              variant="body2"
              sx={{
                color: 'text.secondary',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                flex: 1
              }}
            >
              {profile.main_email}
            </Typography>
          </Box>

          {/* Phone */}
          {profile.phone_number && (
            <Box display="flex" alignItems="center" gap={1} mb={1.5}>
              <PhoneIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              <Typography variant="body2" color="text.secondary">
                {profile.phone_number}
              </Typography>
            </Box>
          )}

          {/* Date of Birth */}
          {profile.date_of_birth && (
            <Box display="flex" alignItems="center" gap={1} mb={1.5}>
              <CalendarIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              <Typography variant="body2" color="text.secondary">
                {new Date(profile.date_of_birth).toLocaleDateString()}
              </Typography>
            </Box>
          )}

          {/* Address */}
          {profile.address && (
            <Box display="flex" alignItems="center" gap={1} mb={1.5}>
              <LocationIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  flex: 1
                }}
              >
                {profile.address}
              </Typography>
            </Box>
          )}

          {/* Cookies indicator */}
          {profile.cookies_path && (
            <Box display="flex" alignItems="center" gap={1} mb={1.5}>
              <CookieIcon sx={{ fontSize: 18, color: 'success.main' }} />
              <Typography variant="body2" color="success.main" fontWeight={500}>
                Cookies available
              </Typography>
            </Box>
          )}

          <Divider sx={{ my: 1.5 }} />

          {/* Social Media Icons */}
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Box display="flex" gap={1}>
              {profile.facebook_link && (
                <Tooltip title="Facebook Profile" arrow>
                  <IconButton
                    size="small"
                    onClick={() => window.open(profile.facebook_link, '_blank')}
                    sx={{
                      backgroundColor: '#1877f2',
                      color: 'white',
                      width: 32,
                      height: 32,
                      '&:hover': {
                        backgroundColor: '#166fe5',
                        transform: 'scale(1.1)'
                      }
                    }}
                  >
                    <FacebookIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Tooltip>
              )}
              {profile.twitter_link && (
                <Tooltip title="Twitter Profile" arrow>
                  <IconButton
                    size="small"
                    onClick={() => window.open(profile.twitter_link, '_blank')}
                    sx={{
                      backgroundColor: '#1da1f2',
                      color: 'white',
                      width: 32,
                      height: 32,
                      '&:hover': {
                        backgroundColor: '#1a91da',
                        transform: 'scale(1.1)'
                      }
                    }}
                  >
                    <TwitterIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Tooltip>
              )}
              {profile.instagram_link && (
                <Tooltip title="Instagram Profile" arrow>
                  <IconButton
                    size="small"
                    onClick={() => window.open(profile.instagram_link, '_blank')}
                    sx={{
                      background: 'linear-gradient(45deg, #f09433 0%,#e6683c 25%,#dc2743 50%,#cc2366 75%,#bc1888 100%)',
                      color: 'white',
                      width: 32,
                      height: 32,
                      '&:hover': {
                        transform: 'scale(1.1)'
                      }
                    }}
                  >
                    <InstagramIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Tooltip>
              )}
            </Box>

            <Typography variant="caption" color="text.secondary">
              {formatDate(profile.created_at)}
            </Typography>
          </Box>
        </CardContent>

        <CardActions sx={{ p: 2, pt: 0, gap: 1 }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<VisibilityIcon />}
            onClick={() => onView(profile)}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 500
            }}
          >
            View
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<EditIcon />}
            onClick={() => onEdit(profile)}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 500
            }}
          >
            Edit
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<DeleteIcon />}
            onClick={handleDeleteClick}
            color="error"
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              fontWeight: 500,
              ml: 'auto'
            }}
          >
            Delete
          </Button>
        </CardActions>
      </Card>

      {/* Actions Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={handleCategoryMenuOpen}>
          <CategoryIcon sx={{ mr: 1 }} />
          Change Category
        </MenuItem>

        <MenuItem component="label">
          <CloudUploadIcon sx={{ mr: 1 }} />
          Upload Cookies
          <input
            type="file"
            accept=".txt"
            hidden
            onChange={handleFileUpload}
          />
        </MenuItem>

        <MenuItem
          onClick={handleDownloadCookies}
          disabled={!profile.cookies_path}
        >
          <CloudDownloadIcon sx={{ mr: 1 }} />
          Download Cookies
        </MenuItem>

        <MenuItem onClick={handleDeleteClick} sx={{ color: 'error.main' }}>
          <DeleteIcon sx={{ mr: 1 }} />
          Delete Profile
        </MenuItem>
      </Menu>

      {/* Category Change Menu */}
      <Menu
        anchorEl={categoryMenuAnchor}
        open={Boolean(categoryMenuAnchor)}
        onClose={handleCategoryMenuClose}
      >
        <MenuItem
          onClick={() => handleCategoryChange('Infiltered')}
          disabled={profile.category === 'Infiltered'}
        >
          Infiltered
        </MenuItem>
        <MenuItem
          onClick={() => handleCategoryChange('Impostor')}
          disabled={profile.category === 'Impostor'}
        >
          Impostor
        </MenuItem>
        <MenuItem
          onClick={() => handleCategoryChange('Archived')}
          disabled={profile.category === 'Archived'}
        >
          Archived
        </MenuItem>
      </Menu>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
      >
        <DialogTitle>Delete Profile</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete the profile for "{profile.full_name}"?
            This action cannot be undone and will also delete any associated cookies file.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleDeleteConfirm}
            color="error"
            disabled={loading}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

export default ProfileCard