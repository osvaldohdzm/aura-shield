/**
 * Protected Profile Service
 * Handles all protected profile-related API operations
 */

import { ProtectedProfile, ProtectedProfileCreate, ProtectedProfileUpdate } from '../types/Profile'
import { API_BASE_URL } from '../config/api'

/**
 * Create a new protected profile
 */
export async function createProtectedProfile(data: ProtectedProfileCreate): Promise<ProtectedProfile> {
  const response = await fetch(`${API_BASE_URL}/protected-profiles/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to create protected profile' }))
    throw new Error(errorData.detail || 'Failed to create protected profile')
  }

  return response.json()
}

/**
 * Get all protected profiles with optional filtering
 */
export async function getProtectedProfiles(
  profileType?: string,
  status?: string
): Promise<ProtectedProfile[]> {
  const params = new URLSearchParams()
  if (profileType) params.append('profile_type', profileType)
  if (status) params.append('status', status)

  const url = `${API_BASE_URL}/protected-profiles/${params.toString() ? '?' + params.toString() : ''}`
  
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error('Failed to fetch protected profiles')
  }

  return response.json()
}

/**
 * Get a specific protected profile by ID
 */
export async function getProtectedProfile(id: number): Promise<ProtectedProfile> {
  const response = await fetch(`${API_BASE_URL}/protected-profiles/${id}`)

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Protected profile not found')
    }
    throw new Error('Failed to fetch protected profile')
  }

  return response.json()
}

/**
 * Update a protected profile
 */
export async function updateProtectedProfile(
  id: number,
  data: ProtectedProfileUpdate
): Promise<ProtectedProfile> {
  const response = await fetch(`${API_BASE_URL}/protected-profiles/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to update protected profile' }))
    throw new Error(errorData.detail || 'Failed to update protected profile')
  }

  return response.json()
}

/**
 * Delete a protected profile
 */
export async function deleteProtectedProfile(id: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/protected-profiles/${id}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Failed to delete protected profile' }))
    throw new Error(errorData.detail || 'Failed to delete protected profile')
  }
}

/**
 * Get profile type display name
 */
export function getProfileTypeDisplayName(type: string): string {
  const typeMap: Record<string, string> = {
    'social_media': 'Social Media',
    'company': 'Company',
    'politician': 'Politician',
    'brand': 'Brand',
    'celebrity': 'Celebrity',
    'influencer': 'Influencer',
    'organization': 'Organization',
    'website': 'Website',
    'other': 'Other'
  }
  
  return typeMap[type] || type
}

/**
 * Get platform display name
 */
export function getPlatformDisplayName(platform: string): string {
  const platformMap: Record<string, string> = {
    'facebook': 'Facebook',
    'twitter': 'Twitter',
    'instagram': 'Instagram',
    'linkedin': 'LinkedIn',
    'youtube': 'YouTube',
    'tiktok': 'TikTok',
    'website': 'Website',
    'other': 'Other'
  }
  
  return platformMap[platform] || platform
}

/**
 * Get status color for UI
 */
export function getStatusColor(status: string): string {
  const colorMap: Record<string, string> = {
    'active': 'success',
    'inactive': 'default',
    'compromised': 'error',
    'under_review': 'warning'
  }
  
  return colorMap[status] || 'default'
}

/**
 * Get priority color for UI
 */
export function getPriorityColor(priority: string): string {
  const colorMap: Record<string, string> = {
    'low': 'success',
    'medium': 'warning',
    'high': 'error',
    'critical': 'error'
  }
  
  return colorMap[priority] || 'default'
}

/**
 * Get alert level color for UI
 */
export function getAlertLevelColor(alertLevel: string): string {
  const colorMap: Record<string, string> = {
    'low': 'success',
    'medium': 'warning',
    'high': 'error',
    'critical': 'error'
  }
  
  return colorMap[alertLevel] || 'default'
}

/**
 * Common profile types for dropdown
 */
export const PROFILE_TYPES = [
  { value: 'social_media', label: 'Social Media' },
  { value: 'company', label: 'Company' },
  { value: 'politician', label: 'Politician' },
  { value: 'brand', label: 'Brand' },
  { value: 'celebrity', label: 'Celebrity' },
  { value: 'influencer', label: 'Influencer' },
  { value: 'organization', label: 'Organization' },
  { value: 'website', label: 'Website' },
  { value: 'other', label: 'Other' }
]

/**
 * Common platforms for dropdown
 */
export const PLATFORMS = [
  { value: 'facebook', label: 'Facebook' },
  { value: 'twitter', label: 'Twitter' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'website', label: 'Website' },
  { value: 'other', label: 'Other' }
]

/**
 * Status options for dropdown
 */
export const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'compromised', label: 'Compromised' },
  { value: 'under_review', label: 'Under Review' }
]

/**
 * Priority options for dropdown
 */
export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' }
]

/**
 * Alert level options for dropdown
 */
export const ALERT_LEVEL_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' }
]