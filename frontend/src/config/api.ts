/**
 * API Configuration
 * Centralized configuration for API endpoints
 */

// Determine the API base URL based on environment
const getApiBaseUrl = (): string => {
  // Check if we're running in a browser (frontend)
  if (typeof window !== 'undefined') {
    // In browser, always use relative URLs so nginx can proxy
    return '/api'
  }
  
  // Fallback for server-side rendering or other contexts
  return '/api'
}

export const API_BASE_URL = getApiBaseUrl()

// Export for backward compatibility
export default API_BASE_URL

// API endpoints configuration
export const API_ENDPOINTS = {
  // Profiles
  PROFILES: '/profiles',
  PROFILE_BY_ID: (id: number) => `/profiles/${id}`,
  PROFILE_CATEGORY: (id: number) => `/profiles/${id}/category`,
  PROFILE_COOKIES: (id: number) => `/profiles/${id}/upload-cookies`,
  PROFILE_DOWNLOAD_COOKIES: (id: number) => `/profiles/${id}/download-cookies`,
  
  // Credentials
  CREDENTIALS: (profileId: number) => `/profiles/${profileId}/credentials`,
  CREDENTIAL_BY_ID: (profileId: number, credentialId: number) => `/profiles/${profileId}/credentials/${credentialId}`,
  
  // Images
  IMAGES: (profileId: number) => `/profiles/${profileId}/images`,
  IMAGE_BY_ID: (profileId: number, imageId: number) => `/profiles/${profileId}/images/${imageId}`,
  
  // Documents
  DOCUMENTS: (profileId: number) => `/profiles/${profileId}/documents`,
  DOCUMENT_BY_ID: (profileId: number, documentId: number) => `/profiles/${profileId}/documents/${documentId}`,
  DOCUMENT_TYPES: (profileId: number) => `/profiles/${profileId}/documents/types`,
  
  // Protected Profiles
  PROTECTED_PROFILES: '/protected-profiles',
  PROTECTED_PROFILE_BY_ID: (id: number) => `/protected-profiles/${id}`,
  
  // Threats
  THREATS: '/threats',
  THREAT_BY_ID: (id: number) => `/threats/${id}`,
  
  // Screenshots
  SCREENSHOTS: '/screenshots',
  SCREENSHOT_TAKE: '/screenshots/take',
  SCREENSHOT_BULK: '/screenshots/bulk',
  SCREENSHOT_BY_ID: (id: number) => `/screenshots/${id}`,
  
  // Scheduled Tasks
  SCHEDULED_TASKS: '/scheduled-tasks',
  SCHEDULED_TASK_BY_ID: (id: number) => `/scheduled-tasks/${id}`,
  SCHEDULED_TASKS_ACTIVE: '/scheduled-tasks/active',
  
  // Result Status
  RESULT_STATUS: '/result-status',
  RESULT_STATUS_BY_ID: (id: string) => `/result-status/${id}`,
  RESULT_STATUS_BULK_UPDATE: '/result-status/bulk-update',
  RESULT_STATUS_SUMMARY: '/result-status/summary/stats',
  RESULT_STATUS_SYNC: '/result-status/sync-from-operations',
  RESULT_STATUS_TYPES: '/result-status/types/available',
  RESULT_STATUS_STATUSES: '/result-status/statuses/available',
  RESULT_STATUS_AUTO_FIX: '/result-status/auto-fix',
  RESULT_STATUS_FAILED_ANALYSIS: '/result-status/failed-analysis',
  RESULT_STATUS_EVIDENCE_TIMELINE: (captureId: string) => `/result-status/evidence-timeline/${captureId}`,
  
  // Evidence Timeline
  EVIDENCE_TIMELINE: '/evidence-timeline',
  EVIDENCE_TIMELINE_BY_ID: (id: string) => `/evidence-timeline/${id}`,
  EVIDENCE_TIMELINE_STATS: '/evidence-timeline/stats',
  EVIDENCE_TIMELINE_CLEANUP: '/evidence-timeline/cleanup',
  
  // Web Clones
  WEB_CLONES: '/web-clones',
  WEB_CLONE_BY_NAME: (name: string) => `/web-clones/${name}`,
  WEB_CLONE_DOWNLOAD: (name: string) => `/web-clones/${name}/download`,
  WEB_CLONE_VIEW: (name: string, filePath: string = 'index.html') => `/web-clones/${name}/view/${filePath}`,
  
  // State Capture
  STATE_CAPTURE: '/state-capture/capture',
  STATE_CAPTURE_THREAT: (threatId: number) => `/threats/${threatId}/state-capture`,
  STATE_CAPTURE_PROFILE: (profileId: number) => `/protected-profiles/${profileId}/state-capture`,
  
  // Health Check
  HEALTH: '/health'
}

// Helper function to build full URL
export const buildApiUrl = (endpoint: string): string => {
  return `${API_BASE_URL}${endpoint}`
}

// Helper function for fetch with base URL
export const apiFetch = async (endpoint: string, options?: RequestInit): Promise<Response> => {
  const url = buildApiUrl(endpoint)
  return fetch(url, options)
}

// Common headers
export const API_HEADERS = {
  'Content-Type': 'application/json',
  'Accept': 'application/json'
}

// Request timeout configuration
export const API_TIMEOUT = 30000 // 30 seconds

// Retry configuration
export const API_RETRY_CONFIG = {
  maxRetries: 3,
  retryDelay: 1000, // 1 second
  retryOn: [408, 429, 500, 502, 503, 504] // HTTP status codes to retry on
}