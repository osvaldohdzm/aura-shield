/**
 * Result Status Service
 * Handles manual editing of operation result statuses (success/failure states)
 */

export interface ResultStatus {
  id: number
  result_id: string
  result_type: string
  original_status: string
  current_status: string
  manual_override: string
  original_error?: string
  current_error?: string
  success_reason?: string
  url?: string
  operation_details?: string
  threat_id?: number
  protected_profile_id?: number
  screenshot_id?: number
  web_clone_id?: number
  state_capture_id?: number
  modified_by?: string
  modification_reason?: string
  created_at: string
  updated_at: string
  modified_at?: string
}

export interface ResultStatusCreate {
  result_id: string
  result_type: string
  original_status: string
  current_status: string
  manual_override?: string
  original_error?: string
  current_error?: string
  success_reason?: string
  url?: string
  operation_details?: string
  threat_id?: number
  protected_profile_id?: number
  screenshot_id?: number
  web_clone_id?: number
  state_capture_id?: number
  modified_by?: string
  modification_reason?: string
}

export interface ResultStatusUpdate {
  current_status?: string
  current_error?: string
  success_reason?: string
  manual_override?: string
  modified_by?: string
  modification_reason?: string
}

export interface ResultStatusList {
  statuses: ResultStatus[]
  total: number
  result_type_filter?: string
  status_filter?: string
}

export interface StatusUpdateResponse {
  message: string
  result_status: ResultStatus
  previous_status: string
}

export interface StatusSummary {
  total_results: number
  success_count: number
  failed_count: number
  error_count: number
  partial_count: number
  manual_override_count: number
  success_rate: number
  by_type: { [key: string]: number }
}

export interface BulkStatusUpdate {
  result_ids: string[]
  new_status: string
  modification_reason: string
  modified_by?: string
}

export interface BulkStatusUpdateResponse {
  message: string
  updated_count: number
  failed_count: number
  updated_ids: string[]
  failed_ids: string[]
}

import { API_BASE_URL } from '../config/api'

/**
 * Create a new result status record
 */
export async function createResultStatus(data: ResultStatusCreate): Promise<ResultStatus> {
  const response = await fetch(`${API_BASE_URL}/result-status/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to create result status' }))
    throw new Error(errorData.detail || 'Failed to create result status')
  }

  return response.json()
}

/**
 * Get result statuses with optional filtering
 */
export async function getResultStatuses(params: {
  result_type?: string
  current_status?: string
  manual_override?: string
  threat_id?: number
  protected_profile_id?: number
  limit?: number
  offset?: number
} = {}): Promise<ResultStatusList> {
  const queryParams = new URLSearchParams()
  
  if (params.result_type) queryParams.append('result_type', params.result_type)
  if (params.current_status) queryParams.append('current_status', params.current_status)
  if (params.manual_override) queryParams.append('manual_override', params.manual_override)
  if (params.threat_id) queryParams.append('threat_id', params.threat_id.toString())
  if (params.protected_profile_id) queryParams.append('protected_profile_id', params.protected_profile_id.toString())
  if (params.limit) queryParams.append('limit', params.limit.toString())
  if (params.offset) queryParams.append('offset', params.offset.toString())

  const response = await fetch(`${API_BASE_URL}/result-status/?${queryParams}`)

  if (!response.ok) {
    throw new Error('Failed to fetch result statuses')
  }

  return response.json()
}

/**
 * Get a specific result status by result ID
 */
export async function getResultStatus(resultId: string): Promise<ResultStatus> {
  const response = await fetch(`${API_BASE_URL}/result-status/${resultId}`)

  if (!response.ok) {
    throw new Error('Failed to fetch result status')
  }

  return response.json()
}

/**
 * Update a result status (manual editing)
 */
export async function updateResultStatus(
  resultId: string,
  data: ResultStatusUpdate
): Promise<StatusUpdateResponse> {
  const response = await fetch(`${API_BASE_URL}/result-status/${resultId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to update result status' }))
    throw new Error(errorData.detail || 'Failed to update result status')
  }

  return response.json()
}

/**
 * Delete a result status
 */
export async function deleteResultStatus(resultId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/result-status/${resultId}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to delete result status' }))
    throw new Error(errorData.detail || 'Failed to delete result status')
  }
}

/**
 * Update multiple result statuses at once
 */
export async function bulkUpdateStatuses(data: BulkStatusUpdate): Promise<BulkStatusUpdateResponse> {
  const response = await fetch(`${API_BASE_URL}/result-status/bulk-update`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to bulk update statuses' }))
    throw new Error(errorData.detail || 'Failed to bulk update statuses')
  }

  return response.json()
}

/**
 * Get summary statistics for result statuses
 */
export async function getStatusSummary(params: {
  result_type?: string
  threat_id?: number
  protected_profile_id?: number
} = {}): Promise<StatusSummary> {
  const queryParams = new URLSearchParams()
  
  if (params.result_type) queryParams.append('result_type', params.result_type)
  if (params.threat_id) queryParams.append('threat_id', params.threat_id.toString())
  if (params.protected_profile_id) queryParams.append('protected_profile_id', params.protected_profile_id.toString())

  const response = await fetch(`${API_BASE_URL}/result-status/summary/stats?${queryParams}`)

  if (!response.ok) {
    throw new Error('Failed to fetch status summary')
  }

  return response.json()
}

/**
 * Sync result statuses from existing operations
 */
export async function syncStatusesFromOperations(): Promise<{ message: string; synced_count: number }> {
  const response = await fetch(`${API_BASE_URL}/result-status/sync-from-operations`, {
    method: 'POST',
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to sync statuses' }))
    throw new Error(errorData.detail || 'Failed to sync statuses')
  }

  return response.json()
}

/**
 * Get available result types
 */
export async function getAvailableResultTypes(): Promise<{
  result_types: string[]
  predefined_types: string[]
}> {
  const response = await fetch(`${API_BASE_URL}/result-status/types/available`)

  if (!response.ok) {
    throw new Error('Failed to fetch available result types')
  }

  return response.json()
}

/**
 * Get available status values
 */
export async function getAvailableStatuses(): Promise<{
  statuses: Array<{
    value: string
    label: string
    description: string
    color: string
  }>
}> {
  const response = await fetch(`${API_BASE_URL}/result-status/statuses/available`)

  if (!response.ok) {
    throw new Error('Failed to fetch available statuses')
  }

  return response.json()
}

// Utility functions
export const resultStatusUtils = {
  /**
   * Get status color for UI display
   */
  getStatusColor(status: string): string {
    const colorMap: { [key: string]: string } = {
      'success': 'success',
      'failed': 'error',
      'error': 'error',
      'partial': 'warning'
    }
    return colorMap[status] || 'default'
  },

  /**
   * Get status icon for UI display
   */
  getStatusIcon(status: string): string {
    const iconMap: { [key: string]: string } = {
      'success': 'CheckCircle',
      'failed': 'Error',
      'error': 'Error',
      'partial': 'Warning'
    }
    return iconMap[status] || 'Help'
  },

  /**
   * Get result type display name
   */
  getResultTypeDisplayName(type: string): string {
    const typeMap: { [key: string]: string } = {
      'screenshot': 'Screenshot',
      'web_clone': 'Web Clone',
      'state_capture': 'State Capture',
      'threat_scan': 'Threat Scan',
      'profile_scan': 'Profile Scan',
      'monitoring': 'Monitoring'
    }
    return typeMap[type] || type
  },

  /**
   * Get result type icon
   */
  getResultTypeIcon(type: string): string {
    const iconMap: { [key: string]: string } = {
      'screenshot': 'PhotoCamera',
      'web_clone': 'Web',
      'state_capture': 'Archive',
      'threat_scan': 'Security',
      'profile_scan': 'PersonSearch',
      'monitoring': 'Visibility'
    }
    return iconMap[type] || 'Description'
  },

  /**
   * Format date for display
   */
  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  },

  /**
   * Check if status was manually overridden
   */
  isManuallyOverridden(status: ResultStatus): boolean {
    return status.manual_override === 'true'
  },

  /**
   * Get status change description
   */
  getStatusChangeDescription(status: ResultStatus): string {
    if (!this.isManuallyOverridden(status)) {
      return 'Original status'
    }

    if (status.original_status !== status.current_status) {
      return `Changed from ${status.original_status} to ${status.current_status}`
    }

    return 'Manually confirmed'
  },

  /**
   * Validate status update data
   */
  validateStatusUpdate(data: ResultStatusUpdate): string[] {
    const errors: string[] = []

    if (data.current_status && !['success', 'failed', 'error', 'partial'].includes(data.current_status)) {
      errors.push('Invalid status value')
    }

    if (data.manual_override && !['true', 'false'].includes(data.manual_override)) {
      errors.push('Invalid manual override value')
    }

    if (data.current_status === 'success' && !data.success_reason) {
      errors.push('Success reason is required when marking as success')
    }

    if (data.current_status && ['failed', 'error'].includes(data.current_status) && !data.current_error) {
      errors.push('Error message is required when marking as failed/error')
    }

    return errors
  },

  /**
   * Generate result ID from operation
   */
  generateResultId(type: string, id: number): string {
    return `${type}_${id}`
  },

  /**
   * Parse result ID to get type and ID
   */
  parseResultId(resultId: string): { type: string; id: number } | null {
    const parts = resultId.split('_')
    if (parts.length >= 2) {
      const type = parts[0]
      const id = parseInt(parts[parts.length - 1])
      if (!isNaN(id)) {
        return { type, id }
      }
    }
    return null
  },

  /**
   * Get operation URL based on result type and ID
   */
  getOperationUrl(status: ResultStatus): string | null {
    const parsed = this.parseResultId(status.result_id)
    if (!parsed) return null

    switch (parsed.type) {
      case 'screenshot':
        return `/api/screenshots/${parsed.id}`
      case 'web_clone':
        return `/api/web-clones/${parsed.id}`
      case 'state_capture':
        return `/api/state-capture/${parsed.id}`
      default:
        return null
    }
  }
}

// Status change presets for quick actions
export const statusChangePresets = {
  markAsSuccess: {
    current_status: 'success',
    manual_override: 'true',
    success_reason: 'Manually verified as successful',
    modification_reason: 'Manual verification confirmed operation was successful'
  },

  markAsFailed: {
    current_status: 'failed',
    manual_override: 'true',
    current_error: 'Manually marked as failed',
    modification_reason: 'Manual review determined operation failed'
  },

  markAsError: {
    current_status: 'error',
    manual_override: 'true',
    current_error: 'Manually marked as error',
    modification_reason: 'Manual review identified error condition'
  },

  markAsPartial: {
    current_status: 'partial',
    manual_override: 'true',
    modification_reason: 'Manual review determined partial success'
  }
}

// Common filters for result status queries
export const commonFilters = {
  onlyFailed: { current_status: 'failed' },
  onlyErrors: { current_status: 'error' },
  onlySuccess: { current_status: 'success' },
  onlyPartial: { current_status: 'partial' },
  onlyManualOverrides: { manual_override: 'true' },
  onlyOriginalStatuses: { manual_override: 'false' },
  screenshotsOnly: { result_type: 'screenshot' },
  webClonesOnly: { result_type: 'web_clone' },
  stateCapturesOnly: { result_type: 'state_capture' }
}