/**
 * Screenshot Service
 * Handles all screenshot-related API operations
 */

import { Screenshot, ScreenshotCreate, ScreenshotResponse, ScheduledTask, ScheduledTaskCreate, ScheduledTaskUpdate } from '../types/Profile'
import { API_BASE_URL } from '../config/api'

/**
 * Take a screenshot of a URL on demand
 */
export async function takeScreenshot(data: ScreenshotCreate): Promise<ScreenshotResponse> {
  const params = new URLSearchParams()
  params.append('url', data.url)
  if (data.screenshot_type) params.append('screenshot_type', data.screenshot_type)
  if (data.threat_id) params.append('threat_id', data.threat_id.toString())
  if (data.protected_profile_id) params.append('protected_profile_id', data.protected_profile_id.toString())

  const response = await fetch(`${API_BASE_URL}/screenshots/take?${params.toString()}`, {
    method: 'POST',
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to take screenshot' }))
    throw new Error(errorData.detail || 'Failed to take screenshot')
  }

  return response.json()
}

/**
 * Take screenshots of multiple URLs
 */
export async function takeBulkScreenshots(
  urls: string[],
  screenshotType: string = 'manual',
  maxThreads: number = 3
): Promise<ScreenshotResponse[]> {
  const response = await fetch(`${API_BASE_URL}/screenshots/bulk`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      urls,
      screenshot_type: screenshotType,
      max_threads: maxThreads,
    }),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to take bulk screenshots' }))
    throw new Error(errorData.detail || 'Failed to take bulk screenshots')
  }

  return response.json()
}

/**
 * Get screenshots with optional filtering
 */
export async function getScreenshots(
  threatId?: number,
  protectedProfileId?: number,
  screenshotType?: string,
  limit: number = 50
): Promise<Screenshot[]> {
  const params = new URLSearchParams()
  if (threatId) params.append('threat_id', threatId.toString())
  if (protectedProfileId) params.append('protected_profile_id', protectedProfileId.toString())
  if (screenshotType) params.append('screenshot_type', screenshotType)
  params.append('limit', limit.toString())

  const url = `${API_BASE_URL}/screenshots/${params.toString() ? '?' + params.toString() : ''}`
  
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error('Failed to fetch screenshots')
  }

  return response.json()
}

/**
 * Get screenshot file URL
 */
export function getScreenshotUrl(screenshotId: number): string {
  return `${API_BASE_URL}/screenshots/${screenshotId}`
}

/**
 * Get evidence screenshot file URL
 */
export function getEvidenceScreenshotUrl(captureId: string): string {
  return `${API_BASE_URL}/evidence-timeline/screenshots/${captureId}`
}

/**
 * Delete a screenshot
 */
export async function deleteScreenshot(screenshotId: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/screenshots/${screenshotId}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to delete screenshot' }))
    throw new Error(errorData.detail || 'Failed to delete screenshot')
  }
}

/**
 * Create a scheduled screenshot task
 */
export async function createScheduledTask(data: ScheduledTaskCreate): Promise<ScheduledTask> {
  const response = await fetch(`${API_BASE_URL}/scheduled-tasks/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to create scheduled task' }))
    throw new Error(errorData.detail || 'Failed to create scheduled task')
  }

  return response.json()
}

/**
 * Get all scheduled tasks with optional filtering
 */
export async function getScheduledTasks(
  threatId?: number,
  protectedProfileId?: number,
  enabled?: string
): Promise<ScheduledTask[]> {
  const params = new URLSearchParams()
  if (threatId) params.append('threat_id', threatId.toString())
  if (protectedProfileId) params.append('protected_profile_id', protectedProfileId.toString())
  if (enabled) params.append('enabled', enabled)

  const url = `${API_BASE_URL}/scheduled-tasks/${params.toString() ? '?' + params.toString() : ''}`
  
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error('Failed to fetch scheduled tasks')
  }

  return response.json()
}

/**
 * Update a scheduled task
 */
export async function updateScheduledTask(
  taskId: number,
  data: ScheduledTaskUpdate
): Promise<ScheduledTask> {
  const response = await fetch(`${API_BASE_URL}/scheduled-tasks/${taskId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to update scheduled task' }))
    throw new Error(errorData.detail || 'Failed to update scheduled task')
  }

  return response.json()
}

/**
 * Delete a scheduled task
 */
export async function deleteScheduledTask(taskId: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/scheduled-tasks/${taskId}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to delete scheduled task' }))
    throw new Error(errorData.detail || 'Failed to delete scheduled task')
  }
}

/**
 * Get information about currently active scheduled tasks
 */
export async function getActiveSchedules(): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/scheduled-tasks/active`)

  if (!response.ok) {
    throw new Error('Failed to fetch active schedules')
  }

  return response.json()
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'

  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

/**
 * Format date for display
 */
export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

/**
 * Get screenshot type display name
 */
export function getScreenshotTypeDisplayName(type: string): string {
  const typeMap: Record<string, string> = {
    'manual': 'Manual',
    'scheduled': 'Scheduled',
    'automatic': 'Automatic'
  }
  
  return typeMap[type] || type
}

/**
 * Get screenshot type color for UI
 */
export function getScreenshotTypeColor(type: string): string {
  const colorMap: Record<string, string> = {
    'manual': 'primary',
    'scheduled': 'success',
    'automatic': 'info'
  }
  
  return colorMap[type] || 'default'
}

/**
 * Get status color for UI
 */
export function getStatusColor(success: string): string {
  return success === 'true' ? 'success' : 'error'
}

/**
 * Common interval options for scheduled tasks
 */
export const INTERVAL_OPTIONS = [
  { value: 15, label: '15 minutes' },
  { value: 30, label: '30 minutes' },
  { value: 60, label: '1 hour' },
  { value: 120, label: '2 hours' },
  { value: 240, label: '4 hours' },
  { value: 480, label: '8 hours' },
  { value: 720, label: '12 hours' },
  { value: 1440, label: '24 hours' },
  { value: 2880, label: '48 hours' },
  { value: 10080, label: '1 week' }
]

/**
 * Screenshot type options
 */
export const SCREENSHOT_TYPE_OPTIONS = [
  { value: 'manual', label: 'Manual' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'automatic', label: 'Automatic' }
]

// Eyeshot-style interfaces
export interface EyeshotResult {
  success: boolean
  url: string
  status_code: number
  screenshot_path?: string
  filename?: string
  title?: string
  description?: string
  keywords?: string
  domain?: string
  content_length?: number
  timestamp: string
  retry_count?: number
  reason?: string
  error?: string
}

export interface EyeshotBulkResult {
  total_urls: number
  processed: number
  successful: number
  failed: number
  threads_used: number
  include_codes?: string
  exclude_codes?: string
  collect_info: boolean
  metadata_file?: string
  results: EyeshotResult[]
  timestamp: string
}

export interface ScheduleResponse {
  message: string
  schedule_id: string
  threat_id?: number
  profile_id?: number
  interval_minutes: number
  urls_count?: number
}

export interface ActiveSchedulesResponse {
  active_schedules: { [key: string]: any }
  total_count: number
}

export interface ConfigureResponse {
  message: string
  settings: {
    request_timeout: number
    page_load_timeout: number
    max_retries: number
  }
}

export interface CleanupResponse {
  message: string
  files_deleted: number
  days_old: number
}

// Eyeshot-style screenshot service with advanced features
export const eyeshotService = {
  // Take bulk screenshots with eyeshot-style filtering
  async bulkScreenshotEyeshot(params: {
    urls: string[]
    threads?: number
    includeCodes?: string
    excludeCodes?: string
    collectInfo?: boolean
    useFirefox?: boolean
    verbose?: boolean
    requestTimeout?: number
    pageLoadTimeout?: number
    maxRetries?: number
  }): Promise<EyeshotBulkResult> {
    const queryParams = new URLSearchParams()
    
    if (params.threads) queryParams.append('threads', params.threads.toString())
    if (params.includeCodes) queryParams.append('include_codes', params.includeCodes)
    if (params.excludeCodes) queryParams.append('exclude_codes', params.excludeCodes)
    if (params.collectInfo !== undefined) queryParams.append('collect_info', params.collectInfo.toString())
    if (params.useFirefox !== undefined) queryParams.append('use_firefox', params.useFirefox.toString())
    if (params.verbose !== undefined) queryParams.append('verbose', params.verbose.toString())
    if (params.requestTimeout) queryParams.append('request_timeout', params.requestTimeout.toString())
    if (params.pageLoadTimeout) queryParams.append('page_load_timeout', params.pageLoadTimeout.toString())
    if (params.maxRetries) queryParams.append('max_retries', params.maxRetries.toString())

    const response = await fetch(`/api/screenshots/eyeshot/bulk?${queryParams}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params.urls),
    })
    
    if (!response.ok) {
      throw new Error('Failed to take eyeshot bulk screenshots')
    }
    
    return response.json()
  },

  // Take single screenshot with eyeshot-style filtering
  async singleScreenshotEyeshot(params: {
    url: string
    includeCodes?: string
    excludeCodes?: string
    collectInfo?: boolean
    useFirefox?: boolean
    verbose?: boolean
    requestTimeout?: number
    pageLoadTimeout?: number
    maxRetries?: number
  }): Promise<EyeshotResult> {
    const queryParams = new URLSearchParams()
    queryParams.append('url', params.url)
    
    if (params.includeCodes) queryParams.append('include_codes', params.includeCodes)
    if (params.excludeCodes) queryParams.append('exclude_codes', params.excludeCodes)
    if (params.collectInfo !== undefined) queryParams.append('collect_info', params.collectInfo.toString())
    if (params.useFirefox !== undefined) queryParams.append('use_firefox', params.useFirefox.toString())
    if (params.verbose !== undefined) queryParams.append('verbose', params.verbose.toString())
    if (params.requestTimeout) queryParams.append('request_timeout', params.requestTimeout.toString())
    if (params.pageLoadTimeout) queryParams.append('page_load_timeout', params.pageLoadTimeout.toString())
    if (params.maxRetries) queryParams.append('max_retries', params.maxRetries.toString())

    const response = await fetch(`/api/screenshots/eyeshot/single?${queryParams}`, {
      method: 'POST',
    })
    
    if (!response.ok) {
      throw new Error('Failed to take eyeshot screenshot')
    }
    
    return response.json()
  },

  // Take on-demand screenshots for threats
  async threatScreenshotOnDemand(threatId: number, urls: string[]): Promise<EyeshotBulkResult> {
    const response = await fetch(`/api/threats/${threatId}/screenshots/on-demand`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(urls),
    })
    
    if (!response.ok) {
      throw new Error('Failed to take threat screenshots on demand')
    }
    
    return response.json()
  },

  // Schedule threat monitoring
  async scheduleThreatMonitoring(threatId: number, urls: string[], intervalMinutes: number): Promise<ScheduleResponse> {
    const queryParams = new URLSearchParams()
    queryParams.append('interval_minutes', intervalMinutes.toString())

    const response = await fetch(`/api/threats/${threatId}/screenshots/schedule?${queryParams}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(urls),
    })
    
    if (!response.ok) {
      throw new Error('Failed to schedule threat monitoring')
    }
    
    return response.json()
  },

  // Take on-demand screenshots for protected profiles
  async protectedProfileScreenshotOnDemand(profileId: number, urls: string[]): Promise<EyeshotBulkResult> {
    const response = await fetch(`/api/protected-profiles/${profileId}/screenshots/on-demand`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(urls),
    })
    
    if (!response.ok) {
      throw new Error('Failed to take protected profile screenshots on demand')
    }
    
    return response.json()
  },

  // Schedule protected profile monitoring
  async scheduleProtectedProfileMonitoring(profileId: number, urls: string[], intervalMinutes: number): Promise<ScheduleResponse> {
    const queryParams = new URLSearchParams()
    queryParams.append('interval_minutes', intervalMinutes.toString())

    const response = await fetch(`/api/protected-profiles/${profileId}/screenshots/schedule?${queryParams}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(urls),
    })
    
    if (!response.ok) {
      throw new Error('Failed to schedule protected profile monitoring')
    }
    
    return response.json()
  },

  // Get active schedules
  async getActiveSchedules(): Promise<ActiveSchedulesResponse> {
    const response = await fetch('/api/screenshots/schedules')
    
    if (!response.ok) {
      throw new Error('Failed to get active schedules')
    }
    
    return response.json()
  },

  // Stop scheduled screenshot
  async stopScheduledScreenshot(scheduleId: string): Promise<ScheduleResponse> {
    const response = await fetch(`/api/screenshots/schedules/${scheduleId}`, {
      method: 'DELETE',
    })
    
    if (!response.ok) {
      throw new Error('Failed to stop scheduled screenshot')
    }
    
    return response.json()
  },

  // Configure eyeshot service
  async configureService(params: {
    requestTimeout?: number
    pageLoadTimeout?: number
    maxRetries?: number
  }): Promise<ConfigureResponse> {
    const queryParams = new URLSearchParams()
    
    if (params.requestTimeout) queryParams.append('request_timeout', params.requestTimeout.toString())
    if (params.pageLoadTimeout) queryParams.append('page_load_timeout', params.pageLoadTimeout.toString())
    if (params.maxRetries) queryParams.append('max_retries', params.maxRetries.toString())

    const response = await fetch(`/api/screenshots/configure?${queryParams}`, {
      method: 'POST',
    })
    
    if (!response.ok) {
      throw new Error('Failed to configure eyeshot service')
    }
    
    return response.json()
  },

  // Cleanup old screenshots
  async cleanupOldScreenshots(daysOld: number = 30): Promise<CleanupResponse> {
    const queryParams = new URLSearchParams()
    queryParams.append('days_old', daysOld.toString())

    const response = await fetch(`/api/screenshots/cleanup?${queryParams}`, {
      method: 'POST',
    })
    
    if (!response.ok) {
      throw new Error('Failed to cleanup old screenshots')
    }
    
    return response.json()
  },

  // Parse status codes for display
  parseStatusCodes(statusCodesStr: string): string[] {
    if (!statusCodesStr) return []
    
    const codes: string[] = []
    const codesList = statusCodesStr.split(',')
    
    for (const code of codesList) {
      const trimmedCode = code.trim()
      if (trimmedCode.includes('xx')) {
        // Range codes like 2xx, 4xx, 5xx
        codes.push(trimmedCode)
      } else {
        // Specific codes like 404, 500
        codes.push(trimmedCode)
      }
    }
    
    return codes
  },

  // Get common status code presets
  getStatusCodePresets(): { [key: string]: string } {
    return {
      'Success Only': '2xx',
      'Success + Redirects': '2xx,3xx',
      'Success + Client Errors': '2xx,4xx',
      'All except Server Errors': '2xx,3xx,4xx',
      'Client Errors Only': '4xx',
      'Server Errors Only': '5xx',
      'Common Errors': '404,403,500,502,503',
      'All Responses': '1xx,2xx,3xx,4xx,5xx'
    }
  },

  // Get interval presets for scheduling
  getIntervalPresets(): { [key: string]: number } {
    return {
      '15 minutes': 15,
      '30 minutes': 30,
      '1 hour': 60,
      '2 hours': 120,
      '6 hours': 360,
      '12 hours': 720,
      '24 hours': 1440,
      '48 hours': 2880,
      '1 week': 10080
    }
  }
}

// State Capture Service - Complete Evidence Collection
export const stateCaptureService = {
  // Capture complete state (screenshot + web clone)
  async captureCompleteState(params: {
    url: string
    captureType?: string  // screenshot, clone, both
    threatId?: number
    profileId?: number
  }): Promise<any> {
    const endpoint = params.threatId 
      ? `/api/threats/${params.threatId}/state-capture`
      : params.profileId 
      ? `/api/protected-profiles/${params.profileId}/state-capture`
      : '/api/state-capture/capture'

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: params.url,
        capture_type: params.captureType || 'both'
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to capture state')
    }

    return response.json()
  },

  // Get evidence timeline
  async getEvidenceTimeline(params: {
    threatId?: number
    profileId?: number
    url?: string
    daysBack?: number
    limit?: number
    offset?: number
  } = {}): Promise<any> {
    const queryParams = new URLSearchParams()
    
    if (params.threatId) queryParams.append('threat_id', params.threatId.toString())
    if (params.profileId) queryParams.append('profile_id', params.profileId.toString())
    if (params.url) queryParams.append('url', params.url)
    if (params.daysBack) queryParams.append('days_back', params.daysBack.toString())
    if (params.limit) queryParams.append('limit', params.limit.toString())
    if (params.offset) queryParams.append('offset', params.offset.toString())

    const response = await fetch(`/api/evidence-timeline?${queryParams}`)

    if (!response.ok) {
      throw new Error('Failed to get evidence timeline')
    }

    return response.json()
  },

  // Delete evidence
  async deleteEvidence(captureId: string): Promise<any> {
    const response = await fetch(`/api/evidence-timeline/${captureId}`, {
      method: 'DELETE'
    })

    if (!response.ok) {
      throw new Error('Failed to delete evidence')
    }

    return response.json()
  },

  // Get evidence statistics
  async getEvidenceStats(): Promise<any> {
    const response = await fetch('/api/evidence-timeline/stats')

    if (!response.ok) {
      throw new Error('Failed to get evidence stats')
    }

    return response.json()
  },

  // Cleanup old evidence
  async cleanupOldEvidence(daysOld: number = 30): Promise<any> {
    const queryParams = new URLSearchParams()
    queryParams.append('days_old', daysOld.toString())

    const response = await fetch(`/api/evidence-timeline/cleanup?${queryParams}`, {
      method: 'POST'
    })

    if (!response.ok) {
      throw new Error('Failed to cleanup evidence')
    }

    return response.json()
  }
}

// Web Clone Service
export const webCloneService = {
  // List all web clones
  async listWebClones(): Promise<any> {
    const response = await fetch('/api/web-clones')

    if (!response.ok) {
      throw new Error('Failed to list web clones')
    }

    return response.json()
  },

  // Get web clone info
  async getWebCloneInfo(cloneName: string): Promise<any> {
    const response = await fetch(`/api/web-clones/${cloneName}`)

    if (!response.ok) {
      throw new Error('Failed to get web clone info')
    }

    return response.json()
  },

  // Delete web clone
  async deleteWebClone(cloneName: string): Promise<any> {
    const response = await fetch(`/api/web-clones/${cloneName}`, {
      method: 'DELETE'
    })

    if (!response.ok) {
      throw new Error('Failed to delete web clone')
    }

    return response.json()
  },

  // Get download URL for web clone
  getDownloadUrl(cloneName: string): string {
    return `/api/web-clones/${cloneName}/download`
  },

  // Get view URL for web clone
  getViewUrl(cloneName: string, filePath: string = 'index.html'): string {
    return `/api/web-clones/${cloneName}/view/${filePath}`
  },

  // Download web clone
  downloadWebClone(cloneName: string): void {
    window.open(this.getDownloadUrl(cloneName), '_blank')
  },

  // View web clone
  viewWebClone(cloneName: string, filePath: string = 'index.html'): void {
    window.open(this.getViewUrl(cloneName, filePath), '_blank')
  }
}

// Utility functions for state capture
export const stateCaptureUtils = {
  // Format capture type for display
  formatCaptureType(type: string): string {
    switch (type) {
      case 'screenshot':
        return 'Screenshot Only'
      case 'clone':
        return 'Web Clone Only'
      case 'both':
        return 'Complete State'
      default:
        return type
    }
  },

  // Get capture type options
  getCaptureTypeOptions(): { value: string; label: string; description: string }[] {
    return [
      {
        value: 'screenshot',
        label: 'Screenshot Only',
        description: 'Take a visual screenshot of the webpage'
      },
      {
        value: 'clone',
        label: 'Web Clone Only',
        description: 'Download complete static copy (HTTrack style)'
      },
      {
        value: 'both',
        label: 'Complete State',
        description: 'Both screenshot and web clone for full evidence'
      }
    ]
  },

  // Format evidence timeline item for display
  formatTimelineItem(item: any): any {
    return {
      ...item,
      formattedDate: new Date(item.timestamp).toLocaleString(),
      captureTypeLabel: this.formatCaptureType(item.capture_type),
      hasScreenshot: !!item.screenshot,
      hasWebClone: !!item.web_clone,
      statusLabel: item.success ? 'Success' : 'Failed',
      statusColor: item.success ? 'success' : 'error'
    }
  },

  // Get timeline filters presets
  getTimelineFilters(): { [key: string]: number } {
    return {
      'Last 24 hours': 1,
      'Last 3 days': 3,
      'Last week': 7,
      'Last month': 30,
      'Last 3 months': 90,
      'Last year': 365,
      'All time': 9999
    }
  },

  // Validate URL
  isValidUrl(url: string): boolean {
    try {
      new URL(url)
      return true
    } catch {
      return false
    }
  },

  // Extract domain from URL
  extractDomain(url: string): string {
    try {
      return new URL(url).hostname
    } catch {
      return url
    }
  },

  // Generate capture summary
  generateCaptureSummary(result: any): string {
    const parts = []
    
    if (result.screenshot?.success) {
      parts.push('Screenshot captured')
    }
    
    if (result.web_clone?.success) {
      parts.push(`Web clone created (${result.web_clone.files_downloaded} files)`)
    }
    
    if (parts.length === 0) {
      return 'Capture failed'
    }
    
    return parts.join(' • ')
  }
}