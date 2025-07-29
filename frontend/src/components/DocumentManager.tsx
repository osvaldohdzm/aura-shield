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
  Divider
} from '@mui/material'
import {
  Upload as UploadIcon,
  Download as DownloadIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Description as DocumentIcon,
  Close as CloseIcon,
  CloudUpload as CloudUploadIcon
} from '@mui/icons-material'
import { ProfileDocument } from '../types/Profile'
import {
  uploadDocument,
  getProfileDocuments,
  updateDocument,
  deleteDocument,
  getDocumentUrl,
  validateDocumentFile,
  formatFileSize,
  getFileTypeIcon,
  getDocumentTypeDisplayName,
  DOCUMENT_TYPES,
  DocumentUploadData,
  DocumentUpdateData
} from '../services/documentService'

interface DocumentManagerProps {
  profileId: number
  onDocumentUpdate?: () => void
}

const DocumentManager: React.FC<DocumentManagerProps> = ({
  profileId,
  onDocumentUpdate
}) => {
  const [documents, setDocuments] = useState<ProfileDocument[]>([])
  const [loading, setLoading] = useState(false)
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [selectedDocument, setSelectedDocument] = useState<ProfileDocument | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Upload form state
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadDocumentType, setUploadDocumentType] = useState('')
  const [uploadDescription, setUploadDescription] = useState('')
  const [uploadTags, setUploadTags] = useState('')

  // Edit form state
  const [editDocumentType, setEditDocumentType] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editTags, setEditTags] = useState('')

  useEffect(() => {
    loadDocuments()
  }, [profileId])

  const loadDocuments = async () => {
    try {
      setLoading(true)
      const docs = await getProfileDocuments(profileId)
      setDocuments(docs)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load documents')
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const validation = validateDocumentFile(file)
    if (!validation.isValid) {
      setError(validation.error || 'Invalid file')
      return
    }

    setUploadFile(file)
    setError(null)
  }

  const handleUpload = async () => {
    if (!uploadFile) return

    try {
      setLoading(true)
      const uploadData: DocumentUploadData = {
        file: uploadFile,
        document_type: uploadDocumentType || undefined,
        description: uploadDescription || undefined,
        tags: uploadTags || undefined
      }

      await uploadDocument(profileId, uploadData)
      setSuccess('Document uploaded successfully!')
      setUploadDialogOpen(false)
      resetUploadForm()
      loadDocuments()
      onDocumentUpdate?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload document')
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (document: ProfileDocument) => {
    setSelectedDocument(document)
    setEditDocumentType(document.document_type || '')
    setEditDescription(document.description || '')
    setEditTags(document.tags || '')
    setEditDialogOpen(true)
  }

  const handleUpdate = async () => {
    if (!selectedDocument) return

    try {
      setLoading(true)
      const updateData: DocumentUpdateData = {
        document_type: editDocumentType || undefined,
        description: editDescription || undefined,
        tags: editTags || undefined
      }

      await updateDocument(profileId, selectedDocument.id, updateData)
      setSuccess('Document updated successfully!')
      setEditDialogOpen(false)
      loadDocuments()
      onDocumentUpdate?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update document')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (document: ProfileDocument) => {
    if (!window.confirm(`Are you sure you want to delete "${document.filename}"?`)) {
      return
    }

    try {
      setLoading(true)
      await deleteDocument(profileId, document.id)
      setSuccess('Document deleted successfully!')
      loadDocuments()
      onDocumentUpdate?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete document')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = (document: ProfileDocument) => {
    const url = getDocumentUrl(profileId, document.id)
    window.open(url, '_blank')
  }

  const resetUploadForm = () => {
    setUploadFile(null)
    setUploadDocumentType('')
    setUploadDescription('')
    setUploadTags('')
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const parseTagsArray = (tags: string | undefined): string[] => {
    if (!tags) return []
    return tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0)
  }

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <DocumentIcon />
          Documents ({documents.length})
        </Typography>
        <Button
          variant="contained"
          startIcon={<UploadIcon />}
          onClick={() => setUploadDialogOpen(true)}
          disabled={loading}
        >
          Upload Document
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

      {/* Documents Grid */}
      {!loading && (
        <Grid container spacing={2}>
          {documents.length === 0 ? (
            <Grid item xs={12}>
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <DocumentIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  No documents uploaded
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Upload documents like PDFs, Word files, spreadsheets, and more
                </Typography>
              </Box>
            </Grid>
          ) : (
            documents.map((document) => (
              <Grid item xs={12} sm={6} md={4} key={document.id}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <Typography variant="h4" sx={{ mr: 1 }}>
                        {getFileTypeIcon(document.mime_type || '')}
                      </Typography>
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography
                          variant="subtitle1"
                          sx={{
                            fontWeight: 'bold',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                          title={document.filename}
                        >
                          {document.filename}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {document.file_size ? formatFileSize(document.file_size) : 'Unknown size'}
                        </Typography>
                      </Box>
                    </Box>

                    {document.document_type && (
                      <Chip
                        label={getDocumentTypeDisplayName(document.document_type)}
                        size="small"
                        color="primary"
                        variant="outlined"
                        sx={{ mb: 1 }}
                      />
                    )}

                    {document.description && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        {document.description}
                      </Typography>
                    )}

                    {document.tags && parseTagsArray(document.tags).length > 0 && (
                      <Box sx={{ mb: 1 }}>
                        {parseTagsArray(document.tags).map((tag, index) => (
                          <Chip
                            key={index}
                            label={tag}
                            size="small"
                            variant="outlined"
                            sx={{ mr: 0.5, mb: 0.5 }}
                          />
                        ))}
                      </Box>
                    )}

                    <Typography variant="caption" color="text.secondary">
                      Uploaded: {formatDate(document.created_at)}
                    </Typography>
                  </CardContent>

                  <Divider />

                  <CardActions>
                    <Tooltip title="Download">
                      <IconButton
                        size="small"
                        onClick={() => handleDownload(document)}
                        color="primary"
                      >
                        <DownloadIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Edit">
                      <IconButton
                        size="small"
                        onClick={() => handleEdit(document)}
                        color="primary"
                      >
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton
                        size="small"
                        onClick={() => handleDelete(document)}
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

      {/* Upload Dialog */}
      <Dialog open={uploadDialogOpen} onClose={() => setUploadDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Upload Document
          <IconButton
            onClick={() => setUploadDialogOpen(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            {/* File Upload */}
            <Button
              variant="outlined"
              component="label"
              fullWidth
              startIcon={<CloudUploadIcon />}
              sx={{ mb: 3, py: 2 }}
            >
              {uploadFile ? uploadFile.name : 'Choose File'}
              <input
                type="file"
                hidden
                onChange={handleFileSelect}
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.rtf,.zip,.json,.xml"
              />
            </Button>

            {uploadFile && (
              <Alert severity="info" sx={{ mb: 3 }}>
                File: {uploadFile.name} ({formatFileSize(uploadFile.size)})
              </Alert>
            )}

            {/* Document Type */}
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Document Type</InputLabel>
              <Select
                value={uploadDocumentType}
                onChange={(e) => setUploadDocumentType(e.target.value)}
                label="Document Type"
              >
                <MenuItem value="">
                  <em>None</em>
                </MenuItem>
                {DOCUMENT_TYPES.map((type) => (
                  <MenuItem key={type.value} value={type.value}>
                    {type.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Description */}
            <TextField
              fullWidth
              label="Description"
              multiline
              rows={3}
              value={uploadDescription}
              onChange={(e) => setUploadDescription(e.target.value)}
              sx={{ mb: 2 }}
              placeholder="Optional description of the document..."
            />

            {/* Tags */}
            <TextField
              fullWidth
              label="Tags"
              value={uploadTags}
              onChange={(e) => setUploadTags(e.target.value)}
              placeholder="Comma-separated tags (e.g., important, personal, work)"
              helperText="Use commas to separate multiple tags"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleUpload}
            variant="contained"
            disabled={!uploadFile || loading}
          >
            {loading ? <CircularProgress size={20} /> : 'Upload'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Edit Document
          <IconButton
            onClick={() => setEditDialogOpen(false)}
            sx={{ position: 'absolute', right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            {selectedDocument && (
              <Alert severity="info" sx={{ mb: 3 }}>
                Editing: {selectedDocument.filename}
              </Alert>
            )}

            {/* Document Type */}
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Document Type</InputLabel>
              <Select
                value={editDocumentType}
                onChange={(e) => setEditDocumentType(e.target.value)}
                label="Document Type"
              >
                <MenuItem value="">
                  <em>None</em>
                </MenuItem>
                {DOCUMENT_TYPES.map((type) => (
                  <MenuItem key={type.value} value={type.value}>
                    {type.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Description */}
            <TextField
              fullWidth
              label="Description"
              multiline
              rows={3}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              sx={{ mb: 2 }}
              placeholder="Optional description of the document..."
            />

            {/* Tags */}
            <TextField
              fullWidth
              label="Tags"
              value={editTags}
              onChange={(e) => setEditTags(e.target.value)}
              placeholder="Comma-separated tags (e.g., important, personal, work)"
              helperText="Use commas to separate multiple tags"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleUpdate}
            variant="contained"
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : 'Update'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default DocumentManager