import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Fab,
  Alert,
  CircularProgress,
  Paper,
  Button,
} from '@mui/material'
import {
  Add as AddIcon,
  Refresh as RefreshIcon,
  SelectAll as SelectAllIcon,
} from '@mui/icons-material'
import { Profile } from '../types/Profile'
import { useProfiles } from '../hooks/useProfiles'
import { useLayout } from '../components/Layout'
import { useNotification } from '../components/NotificationProvider'
import ProfileCard from '../components/ProfileCard'
import ProfileDetails from '../components/ProfileDetails'
import ProfileForm from '../components/ProfileForm'
import BulkActions from '../components/BulkActions'

const Dashboard: React.FC = () => {
  const {
    profiles,
    loading,
    error,
    totalProfiles,
    loadProfiles,
    createProfile,
    updateProfile,
    deleteProfile,
    updateCategory,
    uploadCookies,
    downloadCookies,
    clearError,
  } = useProfiles()

  const { categoryFilter, setProfileCounts } = useLayout()
  const { showSuccess } = useNotification()

  // UI state
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create')
  
  // Bulk actions state
  const [selectedProfiles, setSelectedProfiles] = useState<number[]>([])
  const [bulkActionsOpen, setBulkActionsOpen] = useState(false)

  // Update profile counts in layout context
  useEffect(() => {
    const counts = {
      total: profiles.length,
      active_a: profiles.filter(p => p.category === 'Infiltered').length,
      active_b: profiles.filter(p => p.category === 'Impostor').length,
      archived: profiles.filter(p => p.category === 'Archived').length,
    }
    setProfileCounts(counts)
  }, [profiles, setProfileCounts])

  // Load profiles when category filter changes
  useEffect(() => {
    loadProfiles(categoryFilter || undefined)
  }, [categoryFilter, loadProfiles])

  // Handlers
  const handleViewProfile = (profile: Profile) => {
    setSelectedProfile(profile)
    setDetailsOpen(true)
  }

  const handleEditProfile = (profile: Profile) => {
    setSelectedProfile(profile)
    setFormMode('edit')
    setFormOpen(true)
  }

  const handleCreateProfile = () => {
    setSelectedProfile(null)
    setFormMode('create')
    setFormOpen(true)
  }

  const handleFormSubmit = async (profileData: any) => {
    try {
      if (formMode === 'create') {
        await createProfile(profileData)
        showSuccess('Profile created successfully!')
      } else if (selectedProfile) {
        await updateProfile(selectedProfile.id, profileData)
        showSuccess('Profile updated successfully!')
      }
      setFormOpen(false)
    } catch (error) {
      // Error is handled by the hook and notification system
      throw error
    }
  }

  const handleDeleteProfile = async (id: number) => {
    try {
      await deleteProfile(id)
      showSuccess('Profile deleted successfully!')
    } catch (error) {
      // Error is handled by the hook and notification system
      throw error
    }
  }

  const handleCategoryChange = async (id: number, categoryUpdate: any) => {
    try {
      await updateCategory(id, categoryUpdate)
      showSuccess('Category updated successfully!')
    } catch (error) {
      // Error is handled by the hook and notification system
      throw error
    }
  }

  const handleUploadCookies = async (id: number, file: File) => {
    try {
      await uploadCookies(id, file)
      showSuccess('Cookies file uploaded successfully!')
    } catch (error) {
      // Error is handled by the hook and notification system
      throw error
    }
  }

  const handleDownloadCookies = async (id: number) => {
    try {
      await downloadCookies(id)
      showSuccess('Cookies file downloaded!')
    } catch (error) {
      // Error is handled by the hook and notification system
      throw error
    }
  }

  const handleRefresh = () => {
    loadProfiles(categoryFilter || undefined)
  }

  // Bulk actions handlers
  const handleBulkDelete = async (profileIds: number[]) => {
    try {
      // Delete profiles one by one (could be optimized with a bulk endpoint)
      for (const id of profileIds) {
        await deleteProfile(id)
      }
      showSuccess(`${profileIds.length} profiles deleted successfully!`)
      setSelectedProfiles([])
    } catch (error) {
      throw error
    }
  }

  const handleBulkCategoryChange = async (profileIds: number[], categoryUpdate: any) => {
    try {
      // Update categories one by one (could be optimized with a bulk endpoint)
      for (const id of profileIds) {
        await updateCategory(id, categoryUpdate)
      }
      showSuccess(`${profileIds.length} profiles updated successfully!`)
      setSelectedProfiles([])
    } catch (error) {
      throw error
    }
  }

  const handleOpenBulkActions = () => {
    setBulkActionsOpen(true)
  }

  return (
    <Box>
      {/* Header */}
      <Box 
        sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          borderRadius: 3,
          p: 4,
          mb: 4,
          color: 'white',
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'url("data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23ffffff" fill-opacity="0.05"%3E%3Ccircle cx="30" cy="30" r="4"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
            opacity: 0.3
          }
        }}
      >
        <Box display="flex" justifyContent="space-between" alignItems="center" position="relative" zIndex={1}>
          <Box>
            <Typography 
              variant="h3" 
              component="h1" 
              gutterBottom
              sx={{
                fontWeight: 700,
                fontSize: { xs: '2rem', md: '2.5rem' },
                textShadow: '0 2px 4px rgba(0,0,0,0.1)',
                mb: 1
              }}
            >
              🛡️ Profile Dashboard
            </Typography>
            <Typography 
              variant="h6" 
              sx={{
                opacity: 0.9,
                fontWeight: 400,
                fontSize: { xs: '1rem', md: '1.1rem' }
              }}
            >
              Manage your sock puppet profiles for pentesting and OSINT operations
            </Typography>
          </Box>
          <Box display="flex" gap={2} flexDirection={{ xs: 'column', sm: 'row' }}>
            <Button
              startIcon={<SelectAllIcon />}
              onClick={handleOpenBulkActions}
              disabled={loading || profiles.length === 0}
              variant="outlined"
              sx={{
                color: 'white',
                borderColor: 'rgba(255,255,255,0.5)',
                backgroundColor: 'rgba(255,255,255,0.1)',
                backdropFilter: 'blur(10px)',
                borderRadius: 2,
                textTransform: 'none',
                fontWeight: 500,
                '&:hover': {
                  borderColor: 'white',
                  backgroundColor: 'rgba(255,255,255,0.2)',
                }
              }}
            >
              Bulk Actions
            </Button>
            <Button
              startIcon={<RefreshIcon />}
              onClick={handleRefresh}
              disabled={loading}
              variant="contained"
              sx={{
                backgroundColor: 'rgba(255,255,255,0.2)',
                backdropFilter: 'blur(10px)',
                color: 'white',
                borderRadius: 2,
                textTransform: 'none',
                fontWeight: 500,
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                '&:hover': {
                  backgroundColor: 'rgba(255,255,255,0.3)',
                }
              }}
            >
              Refresh
            </Button>
          </Box>
        </Box>
      </Box>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={clearError}>
          {error}
        </Alert>
      )}

      {/* Statistics */}
      <Paper 
        sx={{ 
          p: 3, 
          mb: 4,
          borderRadius: 3,
          background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
          border: '1px solid rgba(255,255,255,0.2)'
        }}
      >
        <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
          <Box>
            <Typography 
              variant="h5" 
              sx={{ 
                fontWeight: 600,
                color: 'primary.main',
                mb: 0.5
              }}
            >
              {categoryFilter 
                ? `${categoryFilter.replace('_', ' ')} Profiles: ${profiles.length}`
                : `Total Profiles: ${totalProfiles}`
              }
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {categoryFilter 
                ? `Showing filtered results for ${categoryFilter.replace('_', ' ').toLowerCase()} category`
                : 'All profiles across all categories'
              }
            </Typography>
          </Box>
          <Box 
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              backgroundColor: 'rgba(255,255,255,0.7)',
              px: 2,
              py: 1,
              borderRadius: 2,
              backdropFilter: 'blur(10px)'
            }}
          >
            <Typography variant="body2" color="text.secondary" fontWeight={500}>
              💡 Use the sidebar to filter by category
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Loading State */}
      {loading && (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
          <CircularProgress />
        </Box>
      )}

      {/* Empty State */}
      {!loading && profiles.length === 0 && (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" gutterBottom>
            No profiles found
          </Typography>
          <Typography variant="body1" color="text.secondary" gutterBottom>
            {categoryFilter
              ? `No profiles in the "${categoryFilter.replace('_', ' ')}" category.`
              : 'Get started by creating your first sock puppet profile.'
            }
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleCreateProfile}
            sx={{ mt: 2 }}
          >
            Create First Profile
          </Button>
        </Paper>
      )}

      {/* Profiles Grid */}
      {!loading && profiles.length > 0 && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(auto-fill, minmax(380px, 1fr))',
              md: 'repeat(auto-fill, minmax(380px, 1fr))',
              lg: 'repeat(auto-fill, minmax(380px, 1fr))',
              xl: 'repeat(auto-fill, minmax(380px, 1fr))'
            },
            gap: 3,
            justifyItems: 'center',
            mb: 4
          }}
        >
          {profiles.map((profile) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              onView={handleViewProfile}
              onEdit={handleEditProfile}
              onDelete={handleDeleteProfile}
              onCategoryChange={handleCategoryChange}
              onUploadCookies={handleUploadCookies}
              onDownloadCookies={handleDownloadCookies}
            />
          ))}
        </Box>
      )}

      {/* Floating Action Button */}
      <Fab
        color="primary"
        aria-label="add profile"
        sx={{
          position: 'fixed',
          bottom: 16,
          right: 16,
        }}
        onClick={handleCreateProfile}
      >
        <AddIcon />
      </Fab>

      {/* Profile Details Modal */}
      <ProfileDetails
        profile={selectedProfile}
        open={detailsOpen}
        onClose={() => {
          setDetailsOpen(false)
          setSelectedProfile(null)
        }}
        onEdit={handleEditProfile}
        onDownloadCookies={handleDownloadCookies}
      />

      {/* Profile Form Modal */}
      <ProfileForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false)
          setSelectedProfile(null)
        }}
        onSubmit={handleFormSubmit}
        profile={selectedProfile}
        mode={formMode}
      />

      {/* Bulk Actions Modal */}
      <BulkActions
        profiles={profiles}
        selectedProfiles={selectedProfiles}
        onSelectionChange={setSelectedProfiles}
        onBulkDelete={handleBulkDelete}
        onBulkCategoryChange={handleBulkCategoryChange}
        open={bulkActionsOpen}
        onClose={() => setBulkActionsOpen(false)}
      />

    </Box>
  )
}

export default Dashboard