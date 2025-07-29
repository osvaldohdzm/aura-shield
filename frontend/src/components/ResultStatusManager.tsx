import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  IconButton,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Checkbox,
  Tabs,
  Tab,
  Divider,
  LinearProgress
} from '@mui/material'
import {
  Edit,
  CheckCircle,
  Error as ErrorIcon,
  Warning,
  Help,
  Refresh,
  FilterList,
  Edit as BulkEdit,
  Sync,
  Assessment,
  PhotoCamera,
  Web,
  Archive,
  Security,
  PersonSearch,
  Visibility,
  Description,
  BugReport
} from '@mui/icons-material'

import FailedResultsAnalyzer from './FailedResultsAnalyzer'

import {
  ResultStatus,
  ResultStatusUpdate,
  StatusSummary,
  getResultStatuses,
  updateResultStatus,
  bulkUpdateStatuses,
  getStatusSummary,
  syncStatusesFromOperations,
  getAvailableStatuses,
  resultStatusUtils,
  statusChangePresets,
  commonFilters
} from '../services/resultStatusService'

interface ResultStatusManagerProps {
  threatId?: number
  protectedProfileId?: number
  resultType?: string
  showSummary?: boolean
}

const ResultStatusManager: React.FC<ResultStatusManagerProps> = ({
  threatId,
  protectedProfileId,
  resultType,
  showSummary = true
}) => {
  // State management
  const [activeTab, setActiveTab] = useState(0)
  const [statuses, setStatuses] = useState<ResultStatus[]>([])
  const [summary, setSummary] = useState<StatusSummary | null>(null)
  const [loading, setLoading] = useState(false)
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([])
  
  // Filters
  const [filters, setFilters] = useState({
    result_type: resultType || '',
    current_status: '',
    manual_override: '',
    limit: 50,
    offset: 0
  })

  // Edit dialog
  const [editDialog, setEditDialog] = useState<{
    open: boolean
    status: ResultStatus | null
  }>({
    open: false,
    status: null
  })

  // Bulk edit dialog
  const [bulkEditDialog, setBulkEditDialog] = useState({
    open: false,
    newStatus: '',
    reason: ''
  })

  // Available statuses
  const [availableStatuses, setAvailableStatuses] = useState<Array<{
    value: string
    label: string
    description: string
    color: string
  }>>([])

  useEffect(() => {
    loadStatuses()
    if (showSummary) {
      loadSummary()
    }
    loadAvailableStatuses()
  }, [threatId, protectedProfileId, filters])

  const loadStatuses = async () => {
    setLoading(true)
    try {
      const params = {
        ...filters,
        threat_id: threatId,
        protected_profile_id: protectedProfileId
      }
      const data = await getResultStatuses(params)
      setStatuses(data.statuses)
    } catch (error) {
      console.error('Failed to load result statuses:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadSummary = async () => {
    try {
      const params = {
        result_type: filters.result_type || undefined,
        threat_id: threatId,
        protected_profile_id: protectedProfileId
      }
      const data = await getStatusSummary(params)
      setSummary(data)
    } catch (error) {
      console.error('Failed to load status summary:', error)
    }
  }

  const loadAvailableStatuses = async () => {
    try {
      const data = await getAvailableStatuses()
      setAvailableStatuses(data.statuses)
    } catch (error) {
      console.error('Failed to load available statuses:', error)
    }
  }

  const handleEditStatus = (status: ResultStatus) => {
    setEditDialog({
      open: true,
      status
    })
  }

  const handleSaveEdit = async (updateData: ResultStatusUpdate) => {
    if (!editDialog.status) return

    try {
      await updateResultStatus(editDialog.status.result_id, updateData)
      setEditDialog({ open: false, status: null })
      loadStatuses()
      if (showSummary) {
        loadSummary()
      }
    } catch (error) {
      console.error('Failed to update status:', error)
    }
  }

  const handleBulkEdit = async () => {
    if (selectedStatuses.length === 0 || !bulkEditDialog.newStatus) return

    try {
      await bulkUpdateStatuses({
        result_ids: selectedStatuses,
        new_status: bulkEditDialog.newStatus,
        modification_reason: bulkEditDialog.reason || 'Bulk status update',
        modified_by: 'User' // In a real app, this would come from auth context
      })

      setBulkEditDialog({ open: false, newStatus: '', reason: '' })
      setSelectedStatuses([])
      loadStatuses()
      if (showSummary) {
        loadSummary()
      }
    } catch (error) {
      console.error('Failed to bulk update statuses:', error)
    }
  }

  const handleSyncFromOperations = async () => {
    setLoading(true)
    try {
      await syncStatusesFromOperations()
      loadStatuses()
      if (showSummary) {
        loadSummary()
      }
    } catch (error) {
      console.error('Failed to sync from operations:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSelectStatus = (resultId: string, selected: boolean) => {
    if (selected) {
      setSelectedStatuses([...selectedStatuses, resultId])
    } else {
      setSelectedStatuses(selectedStatuses.filter(id => id !== resultId))
    }
  }

  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      setSelectedStatuses(statuses.map(s => s.result_id))
    } else {
      setSelectedStatuses([])
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle color="success" />
      case 'failed':
        return <ErrorIcon color="error" />
      case 'error':
        return <ErrorIcon color="error" />
      case 'partial':
        return <Warning color="warning" />
      default:
        return <Help />
    }
  }

  const getResultTypeIcon = (type: string) => {
    switch (type) {
      case 'screenshot':
        return <PhotoCamera color="primary" />
      case 'web_clone':
        return <Web color="secondary" />
      case 'state_capture':
        return <Archive color="action" />
      case 'threat_scan':
        return <Security color="error" />
      case 'profile_scan':
        return <PersonSearch color="info" />
      case 'monitoring':
        return <Visibility color="success" />
      default:
        return <Description />
    }
  }

  const applyQuickFilter = (filterName: string) => {
    const filter = commonFilters[filterName as keyof typeof commonFilters]
    if (filter) {
      setFilters({ ...filters, ...filter, offset: 0 })
    }
  }

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Result Status Manager
      </Typography>

      <Tabs value={activeTab} onChange={(_, newValue) => setActiveTab(newValue)} sx={{ mb: 2 }}>
        <Tab label="Status List" icon={<FilterList />} />
        {showSummary && <Tab label="Summary" icon={<Assessment />} />}
        <Tab label="Error Analysis" icon={<BugReport />} />
      </Tabs>

      {/* Status List Tab */}
      {activeTab === 0 && (
        <Box>
          {/* Filters and Actions */}
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} md={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Result Type</InputLabel>
                    <Select
                      value={filters.result_type}
                      onChange={(e) => setFilters({ ...filters, result_type: e.target.value, offset: 0 })}
                    >
                      <MenuItem value="">All Types</MenuItem>
                      <MenuItem value="screenshot">Screenshot</MenuItem>
                      <MenuItem value="web_clone">Web Clone</MenuItem>
                      <MenuItem value="state_capture">State Capture</MenuItem>
                      <MenuItem value="threat_scan">Threat Scan</MenuItem>
                      <MenuItem value="profile_scan">Profile Scan</MenuItem>
                      <MenuItem value="monitoring">Monitoring</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Status</InputLabel>
                    <Select
                      value={filters.current_status}
                      onChange={(e) => setFilters({ ...filters, current_status: e.target.value, offset: 0 })}
                    >
                      <MenuItem value="">All Statuses</MenuItem>
                      <MenuItem value="success">Success</MenuItem>
                      <MenuItem value="failed">Failed</MenuItem>
                      <MenuItem value="error">Error</MenuItem>
                      <MenuItem value="partial">Partial</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={3}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Override</InputLabel>
                    <Select
                      value={filters.manual_override}
                      onChange={(e) => setFilters({ ...filters, manual_override: e.target.value, offset: 0 })}
                    >
                      <MenuItem value="">All</MenuItem>
                      <MenuItem value="true">Manual Override</MenuItem>
                      <MenuItem value="false">Original Status</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={3}>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button
                      startIcon={<Refresh />}
                      onClick={loadStatuses}
                      size="small"
                      disabled={loading}
                    >
                      Refresh
                    </Button>
                    <Button
                      startIcon={<Sync />}
                      onClick={handleSyncFromOperations}
                      size="small"
                      disabled={loading}
                    >
                      Sync
                    </Button>
                  </Box>
                </Grid>
              </Grid>

              {/* Quick Filters */}
              <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Typography variant="body2" sx={{ alignSelf: 'center', mr: 1 }}>
                  Quick filters:
                </Typography>
                <Chip
                  label="Failed Only"
                  size="small"
                  onClick={() => applyQuickFilter('onlyFailed')}
                  variant="outlined"
                />
                <Chip
                  label="Errors Only"
                  size="small"
                  onClick={() => applyQuickFilter('onlyErrors')}
                  variant="outlined"
                />
                <Chip
                  label="Manual Overrides"
                  size="small"
                  onClick={() => applyQuickFilter('onlyManualOverrides')}
                  variant="outlined"
                />
                <Chip
                  label="Screenshots"
                  size="small"
                  onClick={() => applyQuickFilter('screenshotsOnly')}
                  variant="outlined"
                />
                <Chip
                  label="Web Clones"
                  size="small"
                  onClick={() => applyQuickFilter('webClonesOnly')}
                  variant="outlined"
                />
              </Box>

              {/* Bulk Actions */}
              {selectedStatuses.length > 0 && (
                <Box sx={{ mt: 2, p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
                  <Typography variant="body2" gutterBottom>
                    {selectedStatuses.length} items selected
                  </Typography>
                  <Button
                    startIcon={<BulkEdit />}
                    onClick={() => setBulkEditDialog({ ...bulkEditDialog, open: true })}
                    size="small"
                    variant="contained"
                  >
                    Bulk Edit Status
                  </Button>
                </Box>
              )}
            </CardContent>
          </Card>

          {/* Loading */}
          {loading && <LinearProgress sx={{ mb: 2 }} />}

          {/* Status Table */}
          <Card>
            <CardContent>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell padding="checkbox">
                        <Checkbox
                          checked={selectedStatuses.length === statuses.length && statuses.length > 0}
                          indeterminate={selectedStatuses.length > 0 && selectedStatuses.length < statuses.length}
                          onChange={(e) => handleSelectAll(e.target.checked)}
                        />
                      </TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Result ID</TableCell>
                      <TableCell>URL</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Override</TableCell>
                      <TableCell>Updated</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {statuses.map((status) => (
                      <TableRow key={status.result_id}>
                        <TableCell padding="checkbox">
                          <Checkbox
                            checked={selectedStatuses.includes(status.result_id)}
                            onChange={(e) => handleSelectStatus(status.result_id, e.target.checked)}
                          />
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            {getResultTypeIcon(status.result_type)}
                            <Typography variant="body2">
                              {resultStatusUtils.getResultTypeDisplayName(status.result_type)}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                            {status.result_id}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" noWrap sx={{ maxWidth: 200 }}>
                            {status.url || '-'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            {getStatusIcon(status.current_status)}
                            <Typography variant="body2">
                              {status.current_status}
                            </Typography>
                            {status.original_status !== status.current_status && (
                              <Chip
                                label={`was ${status.original_status}`}
                                size="small"
                                variant="outlined"
                                color="info"
                              />
                            )}
                          </Box>
                        </TableCell>
                        <TableCell>
                          {resultStatusUtils.isManuallyOverridden(status) ? (
                            <Chip
                              label="Manual"
                              size="small"
                              color="warning"
                              variant="outlined"
                            />
                          ) : (
                            <Chip
                              label="Original"
                              size="small"
                              variant="outlined"
                            />
                          )}
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {resultStatusUtils.formatDate(status.updated_at)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Tooltip title="Edit Status">
                            <IconButton
                              size="small"
                              onClick={() => handleEditStatus(status)}
                            >
                              <Edit />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              {statuses.length === 0 && !loading && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  No result statuses found. Try adjusting your filters or sync from operations.
                </Alert>
              )}
            </CardContent>
          </Card>
        </Box>
      )}

      {/* Summary Tab */}
      {activeTab === 1 && showSummary && summary && (
        <Box>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Total Results
                  </Typography>
                  <Typography variant="h4">
                    {summary.total_results}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Success Rate
                  </Typography>
                  <Typography variant="h4" color="success.main">
                    {summary.success_rate}%
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Manual Overrides
                  </Typography>
                  <Typography variant="h4" color="warning.main">
                    {summary.manual_override_count}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Failed/Errors
                  </Typography>
                  <Typography variant="h4" color="error.main">
                    {summary.failed_count + summary.error_count}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            {/* Status Breakdown */}
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Status Breakdown
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CheckCircle color="success" />
                        <Typography>Success</Typography>
                      </Box>
                      <Typography variant="h6">{summary.success_count}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <ErrorIcon color="error" />
                        <Typography>Failed</Typography>
                      </Box>
                      <Typography variant="h6">{summary.failed_count}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <ErrorIcon color="error" />
                        <Typography>Error</Typography>
                      </Box>
                      <Typography variant="h6">{summary.error_count}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Warning color="warning" />
                        <Typography>Partial</Typography>
                      </Box>
                      <Typography variant="h6">{summary.partial_count}</Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            {/* Type Breakdown */}
            {Object.keys(summary.by_type).length > 0 && (
              <Grid item xs={12} md={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      By Type
                    </Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {Object.entries(summary.by_type).map(([type, count]) => (
                        <Box key={type} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            {getResultTypeIcon(type)}
                            <Typography>{resultStatusUtils.getResultTypeDisplayName(type)}</Typography>
                          </Box>
                          <Typography variant="h6">{count}</Typography>
                        </Box>
                      ))}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            )}
          </Grid>
        </Box>
      )}

      {/* Error Analysis Tab */}
      {activeTab === 2 && (
        <Box>
          <FailedResultsAnalyzer
            threatId={threatId}
            protectedProfileId={protectedProfileId}
            onStatusUpdated={() => {
              loadStatuses()
              if (showSummary) {
                loadSummary()
              }
            }}
          />
        </Box>
      )}

      {/* Edit Status Dialog */}
      <EditStatusDialog
        open={editDialog.open}
        status={editDialog.status}
        availableStatuses={availableStatuses}
        onClose={() => setEditDialog({ open: false, status: null })}
        onSave={handleSaveEdit}
      />

      {/* Bulk Edit Dialog */}
      <Dialog open={bulkEditDialog.open} onClose={() => setBulkEditDialog({ open: false, newStatus: '', reason: '' })}>
        <DialogTitle>Bulk Edit Status</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2 }}>
            Update {selectedStatuses.length} selected items
          </Typography>
          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel>New Status</InputLabel>
            <Select
              value={bulkEditDialog.newStatus}
              onChange={(e) => setBulkEditDialog({ ...bulkEditDialog, newStatus: e.target.value })}
            >
              {availableStatuses.map((status) => (
                <MenuItem key={status.value} value={status.value}>
                  {status.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            fullWidth
            label="Reason for Change"
            multiline
            rows={3}
            value={bulkEditDialog.reason}
            onChange={(e) => setBulkEditDialog({ ...bulkEditDialog, reason: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBulkEditDialog({ open: false, newStatus: '', reason: '' })}>
            Cancel
          </Button>
          <Button
            onClick={handleBulkEdit}
            variant="contained"
            disabled={!bulkEditDialog.newStatus}
          >
            Update All
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

// Edit Status Dialog Component
interface EditStatusDialogProps {
  open: boolean
  status: ResultStatus | null
  availableStatuses: Array<{
    value: string
    label: string
    description: string
    color: string
  }>
  onClose: () => void
  onSave: (data: ResultStatusUpdate) => void
}

const EditStatusDialog: React.FC<EditStatusDialogProps> = ({
  open,
  status,
  availableStatuses,
  onClose,
  onSave
}) => {
  const [formData, setFormData] = useState<ResultStatusUpdate>({})

  useEffect(() => {
    if (status) {
      setFormData({
        current_status: status.current_status,
        current_error: status.current_error || '',
        success_reason: status.success_reason || '',
        modification_reason: ''
      })
    }
  }, [status])

  const handleSave = () => {
    const updateData: ResultStatusUpdate = {
      ...formData,
      manual_override: 'true',
      modified_by: 'User' // In a real app, this would come from auth context
    }

    onSave(updateData)
  }

  const applyPreset = (presetName: keyof typeof statusChangePresets) => {
    const preset = statusChangePresets[presetName]
    setFormData({ ...formData, ...preset })
  }

  if (!status) return null

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        Edit Status: {status.result_id}
      </DialogTitle>
      <DialogContent>
        <Box sx={{ mb: 2 }}>
          <Typography variant="body2" color="text.secondary">
            Original Status: {status.original_status}
            {status.original_error && ` (${status.original_error})`}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            URL: {status.url || 'N/A'}
          </Typography>
        </Box>

        <Divider sx={{ mb: 2 }} />

        {/* Quick Actions */}
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" gutterBottom>
            Quick Actions:
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button
              size="small"
              startIcon={<CheckCircle />}
              onClick={() => applyPreset('markAsSuccess')}
              color="success"
            >
              Mark as Success
            </Button>
            <Button
              size="small"
              startIcon={<ErrorIcon />}
              onClick={() => applyPreset('markAsFailed')}
              color="error"
            >
              Mark as Failed
            </Button>
            <Button
              size="small"
              startIcon={<Warning />}
              onClick={() => applyPreset('markAsPartial')}
              color="warning"
            >
              Mark as Partial
            </Button>
          </Box>
        </Box>

        <Divider sx={{ mb: 2 }} />

        {/* Manual Edit Form */}
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={formData.current_status || ''}
                onChange={(e) => setFormData({ ...formData, current_status: e.target.value })}
              >
                {availableStatuses.map((status) => (
                  <MenuItem key={status.value} value={status.value}>
                    {status.label} - {status.description}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {formData.current_status === 'success' && (
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Success Reason"
                multiline
                rows={2}
                value={formData.success_reason || ''}
                onChange={(e) => setFormData({ ...formData, success_reason: e.target.value })}
                helperText="Explain why this operation should be considered successful"
              />
            </Grid>
          )}

          {(formData.current_status === 'failed' || formData.current_status === 'error') && (
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Error Message"
                multiline
                rows={2}
                value={formData.current_error || ''}
                onChange={(e) => setFormData({ ...formData, current_error: e.target.value })}
                helperText="Describe the error or reason for failure"
              />
            </Grid>
          )}

          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Reason for Change"
              multiline
              rows={2}
              value={formData.modification_reason || ''}
              onChange={(e) => setFormData({ ...formData, modification_reason: e.target.value })}
              helperText="Explain why you're changing this status"
              required
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          onClick={handleSave}
          variant="contained"
          disabled={!formData.current_status || !formData.modification_reason}
        >
          Save Changes
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ResultStatusManager
