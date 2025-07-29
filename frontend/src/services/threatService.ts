/**
 * Reputational Threat Service
 * Handles all threat-related API operations
 */

import { ReputationalThreat, ReputationalThreatCreate, ReputationalThreatUpdate } from '../types/Profile'
import { API_BASE_URL } from '../config/api'

/**
 * Create a new reputational threat
 */
export async function createThreat(data: ReputationalThreatCreate): Promise<ReputationalThreat> {
  const response = await fetch(`${API_BASE_URL}/threats/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to create threat' }))
    throw new Error(errorData.detail || 'Failed to create threat')
  }

  return response.json()
}

/**
 * Get all threats with optional filtering
 */
export async function getThreats(
  threatType?: string,
  severity?: string,
  status?: string,
  protectedProfileId?: number
): Promise<ReputationalThreat[]> {
  const params = new URLSearchParams()
  if (threatType) params.append('threat_type', threatType)
  if (severity) params.append('severity', severity)
  if (status) params.append('status', status)
  if (protectedProfileId) params.append('protected_profile_id', protectedProfileId.toString())

  const url = `${API_BASE_URL}/threats/${params.toString() ? '?' + params.toString() : ''}`
  
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error('Failed to fetch threats')
  }

  return response.json()
}

/**
 * Get a specific threat by ID
 */
export async function getThreat(id: number): Promise<ReputationalThreat> {
  const response = await fetch(`${API_BASE_URL}/threats/${id}`)

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Threat not found')
    }
    throw new Error('Failed to fetch threat')
  }

  return response.json()
}

/**
 * Update a threat
 */
export async function updateThreat(
  id: number,
  data: ReputationalThreatUpdate
): Promise<ReputationalThreat> {
  const response = await fetch(`${API_BASE_URL}/threats/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to update threat' }))
    throw new Error(errorData.detail || 'Failed to update threat')
  }

  return response.json()
}

/**
 * Delete a threat
 */
export async function deleteThreat(id: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/threats/${id}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to delete threat' }))
    throw new Error(errorData.detail || 'Failed to delete threat')
  }
}

/**
 * Get threat type display name
 */
export function getThreatTypeDisplayName(type: string): string {
  const typeMap: Record<string, string> = {
    'phishing': 'Phishing',
    'impersonation': 'Impersonation',
    'defamation': 'Defamation',
    'fake_news': 'Fake News',
    'spam': 'Spam',
    'harassment': 'Harassment',
    'copyright': 'Copyright Infringement',
    'trademark': 'Trademark Violation',
    'data_breach': 'Data Breach',
    'malware': 'Malware',
    'other': 'Other'
  }
  
  return typeMap[type] || type
}

/**
 * Get severity color for UI
 */
export function getSeverityColor(severity: string): string {
  const colorMap: Record<string, string> = {
    'low': 'success',
    'medium': 'warning',
    'high': 'error',
    'critical': 'error'
  }
  
  return colorMap[severity] || 'default'
}

/**
 * Get status color for UI
 */
export function getStatusColor(status: string): string {
  const colorMap: Record<string, string> = {
    'open': 'error',
    'investigating': 'warning',
    'resolved': 'success',
    'false_positive': 'default'
  }
  
  return colorMap[status] || 'default'
}

/**
 * Get threat type icon
 */
export function getThreatTypeIcon(type: string): string {
  const iconMap: Record<string, string> = {
    'phishing': '🎣',
    'impersonation': '🎭',
    'defamation': '💬',
    'fake_news': '📰',
    'spam': '📧',
    'harassment': '⚠️',
    'copyright': '©️',
    'trademark': '™️',
    'data_breach': '🔓',
    'malware': '🦠',
    'other': '❓'
  }
  
  return iconMap[type] || '❓'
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
 * Common threat types for dropdown
 */
export const THREAT_TYPES = [
  { value: 'phishing', label: 'Phishing' },
  { value: 'impersonation', label: 'Impersonation' },
  { value: 'defamation', label: 'Defamation' },
  { value: 'fake_news', label: 'Fake News' },
  { value: 'spam', label: 'Spam' },
  { value: 'harassment', label: 'Harassment' },
  { value: 'copyright', label: 'Copyright Infringement' },
  { value: 'trademark', label: 'Trademark Violation' },
  { value: 'data_breach', label: 'Data Breach' },
  { value: 'malware', label: 'Malware' },
  { value: 'other', label: 'Other' }
]

/**
 * Severity options for dropdown
 */
export const SEVERITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' }
]

/**
 * Status options for dropdown
 */
export const STATUS_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'investigating', label: 'Investigating' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'false_positive', label: 'False Positive' }
]

/**
 * Platform options for dropdown
 */
export const PLATFORM_OPTIONS = [
  { value: 'facebook', label: 'Facebook' },
  { value: 'twitter', label: 'Twitter' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'website', label: 'Website' },
  { value: 'email', label: 'Email' },
  { value: 'other', label: 'Other' }
]