import React, { useState } from 'react'
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Typography,
  Checkbox,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Alert,
  CircularProgress,
} from '@mui/material'
import {
  Delete as DeleteIcon,
  Category as CategoryIcon,
  Archive as ArchiveIcon,
} from '@mui/icons-material'
import { Profile, CategoryUpdate } from '../types/Profile'

interface BulkActionsProps {
  profiles: Profile[]
  selectedProfiles: number[]
  onSelectionChange: (profileIds: number[]) => void
  onBulkDelete: (profileIds: number[]) => Promise<void>
  onBulkCategoryChange: (profileIds: number[], category: CategoryUpdate) => Promise<void>
  open: boolean
  onClose: () => void
}

const BulkActions: React.FC<BulkActionsProps> = ({
  profiles,
  selectedProfiles,
  onSelectionChange,
  onBulkDelete,
  onBulkCategoryChange,
  open,
  onClose,
}) => {
  const [action, setAction] = useState<'delete' | 'category' | ''>('')
  const [newCategory, setNewCategory] = useState<'Infiltered' | 'Impostor' | 'Archived'>('Infiltered')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSelectAll = () => {
    if (selectedProfiles.length === profiles.length) {
      onSelectionChange([])
    } else {
      onSelectionChange(profiles.map(p => p.id))
    }
  }

  const handleProfileToggle = (profileId: number) => {
    if (selectedProfiles.includes(profileId)) {
      onSelectionChange(selectedProfiles.filter(id => id !== profileId))
    } else {
      onSelectionChange([...selectedProfiles, profileId])
    }
  }

  const handleExecuteAction = async () => {
    if (selectedProfiles.length === 0) {
      setError('Please select at least one profile')
      return
    }

    setLoading(true)
    setError(null)

    try {
      if (action === 'delete') {
        await onBulkDelete(selectedProfiles)
      } else if (action === 'category') {
        await onBulkCategoryChange(selectedProfiles, { new_category: newCategory })
      }
      onClose()
      onSelectionChange([])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to execute bulk action')
    } finally {
      setLoading(false)
    }
  }

  const selectedProfilesData = profiles.filter(p => selectedProfiles.includes(p.id))

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" alignItems="center">
          <ArchiveIcon sx={{ mr: 1 }} />
          Bulk Actions ({selectedProfiles.length} selected)
        </Box>
      </DialogTitle>

      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* Profile Selection */}
        <Box sx={{ mb: 3 }}>
          <Box display="flex" alignItems="center" mb={1}>
            <Checkbox
              checked={selectedProfiles.length === profiles.length && profiles.length > 0}
              indeterminate={selectedProfiles.length > 0 && selectedProfiles.length < profiles.length}
              onChange={handleSelectAll}
            />
            <Typography variant="h6">
              Select Profiles ({selectedProfiles.length}/{profiles.length})
            </Typography>
          </Box>

          <List sx={{ maxHeight: 200, overflow: 'auto' }}>
            {profiles.map((profile) => (
              <ListItem
                key={profile.id}
                dense
                button
                onClick={() => handleProfileToggle(profile.id)}
              >
                <ListItemIcon>
                  <Checkbox
                    checked={selectedProfiles.includes(profile.id)}
                    tabIndex={-1}
                    disableRipple
                  />
                </ListItemIcon>
                <ListItemText
                  primary={profile.full_name}
                  secondary={`${profile.main_email} - ${profile.category}`}
                />
              </ListItem>
            ))}
          </List>
        </Box>

        {/* Action Selection */}
        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel>Select Action</InputLabel>
          <Select
            value={action}
            onChange={(e) => setAction(e.target.value as 'delete' | 'category' | '')}
            label="Select Action"
          >
            <MenuItem value="category">
              <CategoryIcon sx={{ mr: 1 }} />
              Change Category
            </MenuItem>
            <MenuItem value="delete">
              <DeleteIcon sx={{ mr: 1 }} />
              Delete Profiles
            </MenuItem>
          </Select>
        </FormControl>

        {/* Category Selection (if category action selected) */}
        {action === 'category' && (
          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel>New Category</InputLabel>
            <Select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as 'Infiltered' | 'Impostor' | 'Archived')}
              label="New Category"
            >
              <MenuItem value="Infiltered">Infiltered</MenuItem>
              <MenuItem value="Impostor">Impostor</MenuItem>
              <MenuItem value="Archived">Archived</MenuItem>
            </Select>
          </FormControl>
        )}

        {/* Preview of selected profiles */}
        {selectedProfiles.length > 0 && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" gutterBottom>
              Selected Profiles:
            </Typography>
            <Box sx={{ maxHeight: 100, overflow: 'auto', bgcolor: 'grey.50', p: 1, borderRadius: 1 }}>
              {selectedProfilesData.map((profile) => (
                <Typography key={profile.id} variant="body2">
                  • {profile.full_name} ({profile.main_email})
                </Typography>
              ))}
            </Box>
          </Box>
        )}

        {/* Warning for delete action */}
        {action === 'delete' && selectedProfiles.length > 0 && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            <Typography variant="body2">
              <strong>Warning:</strong> This will permanently delete {selectedProfiles.length} profile(s) 
              and any associated cookies files. This action cannot be undone.
            </Typography>
          </Alert>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleExecuteAction}
          variant="contained"
          disabled={loading || !action || selectedProfiles.length === 0}
          color={action === 'delete' ? 'error' : 'primary'}
          startIcon={loading ? <CircularProgress size={20} /> : null}
        >
          {loading ? 'Processing...' : `Execute ${action === 'delete' ? 'Delete' : 'Update'}`}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default BulkActions