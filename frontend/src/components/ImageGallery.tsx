import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Button,
  Card,
  CardMedia,
  CardContent,
  CardActions,
  Grid,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  CircularProgress,
  Chip,
  Tooltip,
} from '@mui/material'
import {
  CloudUpload as UploadIcon,
  Delete as DeleteIcon,
  Star as StarIcon,
  StarBorder as StarBorderIcon,
  Edit as EditIcon,
  Fullscreen as FullscreenIcon,
  Close as CloseIcon,
} from '@mui/icons-material'
import { ProfileImage, ImageUploadResponse } from '../types/Profile'
import { imageService } from '../services/imageService'

interface ImageGalleryProps {
  profileId: number
  onImageUpdate?: () => void
}

const ImageGallery: React.FC<ImageGalleryProps> = ({ profileId, onImageUpdate }) => {
  const [images, setImages] = useState<ProfileImage[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [fullscreenImage, setFullscreenImage] = useState<ProfileImage | null>(null)
  const [selectedImage, setSelectedImage] = useState<ProfileImage | null>(null)
  const [description, setDescription] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isPrimary, setIsPrimary] = useState(false)

  // Load images on component mount
  useEffect(() => {
    loadImages()
  }, [profileId])

  const loadImages = async () => {
    try {
      setLoading(true)
      const profileImages = await imageService.getProfileImages(profileId)
      setImages(profileImages.sort((a, b) => {
        // Primary images first, then by creation date
        if (a.is_primary === 'true' && b.is_primary !== 'true') return -1
        if (b.is_primary === 'true' && a.is_primary !== 'true') return 1
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load images')
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      const validation = imageService.validateImageFile(file)
      if (!validation.valid) {
        setError(validation.error || 'Invalid file')
        return
      }
      setSelectedFile(file)
      setError(null)
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    try {
      setUploading(true)
      setError(null)
      
      const response: ImageUploadResponse = await imageService.uploadImage(
        profileId,
        selectedFile,
        description.trim() || undefined,
        isPrimary
      )

      // Add new image to the list
      setImages(prev => [response.image, ...prev].sort((a, b) => {
        if (a.is_primary === 'true' && b.is_primary !== 'true') return -1
        if (b.is_primary === 'true' && a.is_primary !== 'true') return 1
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      }))

      // Reset form
      setSelectedFile(null)
      setDescription('')
      setIsPrimary(false)
      setUploadDialogOpen(false)

      // Notify parent component
      if (onImageUpdate) {
        onImageUpdate()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload image')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (image: ProfileImage) => {
    if (!window.confirm(`Are you sure you want to delete "${image.filename}"?`)) {
      return
    }

    try {
      await imageService.deleteImage(profileId, image.id)
      setImages(prev => prev.filter(img => img.id !== image.id))
      
      if (onImageUpdate) {
        onImageUpdate()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete image')
    }
  }

  const handleSetPrimary = async (image: ProfileImage) => {
    try {
      await imageService.setPrimaryImage(profileId, image.id)
      
      // Update images list
      setImages(prev => prev.map(img => ({
        ...img,
        is_primary: img.id === image.id ? 'true' : 'false'
      })).sort((a, b) => {
        if (a.is_primary === 'true' && b.is_primary !== 'true') return -1
        if (b.is_primary === 'true' && a.is_primary !== 'true') return 1
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      }))

      if (onImageUpdate) {
        onImageUpdate()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set primary image')
    }
  }

  const handleEditDescription = async () => {
    if (!selectedImage) return

    try {
      const updatedImage = await imageService.updateImage(
        profileId,
        selectedImage.id,
        { description: description.trim() || undefined }
      )

      setImages(prev => prev.map(img => 
        img.id === selectedImage.id ? updatedImage : img
      ))

      setEditDialogOpen(false)
      setSelectedImage(null)
      setDescription('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update description')
    }
  }

  const openEditDialog = (image: ProfileImage) => {
    setSelectedImage(image)
    setDescription(image.description || '')
    setEditDialogOpen(true)
  }

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h6">
          Profile Images ({images.length})
        </Typography>
        <Button
          variant="contained"
          startIcon={<UploadIcon />}
          onClick={() => setUploadDialogOpen(true)}
          sx={{ borderRadius: 2 }}
        >
          Upload Image
        </Button>
      </Box>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Images Grid */}
      {images.length === 0 ? (
        <Card sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No images uploaded yet
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Upload your first profile image to get started
          </Typography>
          <Button
            variant="outlined"
            startIcon={<UploadIcon />}
            onClick={() => setUploadDialogOpen(true)}
          >
            Upload Image
          </Button>
        </Card>
      ) : (
        <Grid container spacing={2}>
          {images.map((image) => (
            <Grid item xs={12} sm={6} md={4} key={image.id}>
              <Card sx={{ borderRadius: 3, position: 'relative' }}>
                {image.is_primary === 'true' && (
                  <Chip
                    label="Primary"
                    color="primary"
                    size="small"
                    sx={{
                      position: 'absolute',
                      top: 8,
                      left: 8,
                      zIndex: 1,
                      fontWeight: 'bold'
                    }}
                  />
                )}
                
                <CardMedia
                  component="img"
                  height="200"
                  image={imageService.getImageUrl(profileId, image.id)}
                  alt={image.filename}
                  sx={{
                    objectFit: 'cover',
                    cursor: 'pointer'
                  }}
                  onClick={() => setFullscreenImage(image)}
                />
                
                <CardContent sx={{ pb: 1 }}>
                  <Typography variant="subtitle2" noWrap>
                    {image.filename}
                  </Typography>
                  {image.description && (
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {image.description}
                    </Typography>
                  )}
                  <Typography variant="caption" color="text.secondary">
                    {image.width && image.height && `${image.width}×${image.height} • `}
                    {image.file_size && imageService.formatFileSize(image.file_size)}
                  </Typography>
                </CardContent>
                
                <CardActions sx={{ pt: 0, justifyContent: 'space-between' }}>
                  <Box>
                    <Tooltip title={image.is_primary === 'true' ? 'Primary image' : 'Set as primary'}>
                      <IconButton
                        size="small"
                        onClick={() => handleSetPrimary(image)}
                        disabled={image.is_primary === 'true'}
                        color={image.is_primary === 'true' ? 'primary' : 'default'}
                      >
                        {image.is_primary === 'true' ? <StarIcon /> : <StarBorderIcon />}
                      </IconButton>
                    </Tooltip>
                    
                    <Tooltip title="Edit description">
                      <IconButton size="small" onClick={() => openEditDialog(image)}>
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    
                    <Tooltip title="View fullscreen">
                      <IconButton size="small" onClick={() => setFullscreenImage(image)}>
                        <FullscreenIcon />
                      </IconButton>
                    </Tooltip>
                  </Box>
                  
                  <Tooltip title="Delete image">
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(image)}
                      color="error"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Upload Dialog */}
      <Dialog open={uploadDialogOpen} onClose={() => setUploadDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Upload Profile Image</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 1 }}>
            <input
              accept="image/jpeg,image/jpg,image/png,image/webp"
              style={{ display: 'none' }}
              id="image-upload-input"
              type="file"
              onChange={handleFileSelect}
            />
            <label htmlFor="image-upload-input">
              <Button
                variant="outlined"
                component="span"
                startIcon={<UploadIcon />}
                fullWidth
                sx={{ mb: 2, py: 2 }}
              >
                {selectedFile ? selectedFile.name : 'Choose Image File'}
              </Button>
            </label>

            {selectedFile && (
              <Box sx={{ mb: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                <Typography variant="body2">
                  <strong>File:</strong> {selectedFile.name}
                </Typography>
                <Typography variant="body2">
                  <strong>Size:</strong> {imageService.formatFileSize(selectedFile.size)}
                </Typography>
                <Typography variant="body2">
                  <strong>Type:</strong> {selectedFile.type}
                </Typography>
              </Box>
            )}

            <TextField
              fullWidth
              label="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              multiline
              rows={2}
              sx={{ mb: 2 }}
            />

            <Box display="flex" alignItems="center" gap={1}>
              <input
                type="checkbox"
                id="is-primary-checkbox"
                checked={isPrimary}
                onChange={(e) => setIsPrimary(e.target.checked)}
              />
              <label htmlFor="is-primary-checkbox">
                <Typography variant="body2">
                  Set as primary profile image
                </Typography>
              </label>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleUpload}
            variant="contained"
            disabled={!selectedFile || uploading}
            startIcon={uploading ? <CircularProgress size={20} /> : <UploadIcon />}
          >
            {uploading ? 'Uploading...' : 'Upload'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Description Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Image Description</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            multiline
            rows={3}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleEditDescription} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* Fullscreen Image Dialog */}
      <Dialog
        open={!!fullscreenImage}
        onClose={() => setFullscreenImage(null)}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: { bgcolor: 'black' }
        }}
      >
        <DialogTitle sx={{ color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6">{fullscreenImage?.filename}</Typography>
          <IconButton onClick={() => setFullscreenImage(null)} sx={{ color: 'white' }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 0, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          {fullscreenImage && (
            <img
              src={imageService.getImageUrl(profileId, fullscreenImage.id)}
              alt={fullscreenImage.filename}
              style={{
                maxWidth: '100%',
                maxHeight: '80vh',
                objectFit: 'contain'
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </Box>
  )
}

export default ImageGallery