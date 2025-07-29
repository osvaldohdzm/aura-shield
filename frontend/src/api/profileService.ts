import axios from 'axios'
import { Profile, ProfileCreate, ProfileUpdate, ProfileList, CategoryUpdate, FileUploadResponse } from '../types/Profile'

import { API_BASE_URL } from '../config/api'

// Create axios instance with base configuration
const api = axios.create({
  baseURL: API_BASE_URL, // Use centralized API configuration
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`)
    return config
  },
  (error) => {
    console.error('API Request Error:', error)
    return Promise.reject(error)
  }
)

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    console.log(`API Response: ${response.status} ${response.config.url}`)
    return response
  },
  (error) => {
    console.error('API Response Error:', error.response?.data || error.message)
    
    // Handle common error cases
    if (error.response?.status === 404) {
      throw new Error('Resource not found')
    } else if (error.response?.status === 409) {
      throw new Error(error.response.data.detail || 'Conflict error')
    } else if (error.response?.status === 422) {
      throw new Error('Validation error: ' + (error.response.data.detail || 'Invalid data'))
    } else if (error.response?.status >= 500) {
      throw new Error('Server error. Please try again later.')
    }
    
    throw error
  }
)

// Profile API functions
export const profileService = {
  // Get all profiles with optional category filter
  async getProfiles(category?: string): Promise<ProfileList> {
    const params = category ? { category } : {}
    const response = await api.get<ProfileList>('/profiles/', { params })
    return response.data
  },

  // Get specific profile by ID
  async getProfile(id: number): Promise<Profile> {
    const response = await api.get<Profile>(`/profiles/${id}`)
    return response.data
  },

  // Create new profile
  async createProfile(profile: ProfileCreate): Promise<Profile> {
    const response = await api.post<Profile>('/profiles/', profile)
    return response.data
  },

  // Update existing profile
  async updateProfile(id: number, profile: ProfileUpdate): Promise<Profile> {
    const response = await api.put<Profile>(`/profiles/${id}`, profile)
    return response.data
  },

  // Delete profile
  async deleteProfile(id: number): Promise<{ message: string }> {
    const response = await api.delete(`/profiles/${id}`)
    return response.data
  },

  // Update profile category
  async updateCategory(id: number, categoryUpdate: CategoryUpdate): Promise<Profile> {
    const response = await api.patch<Profile>(`/profiles/${id}/category`, categoryUpdate)
    return response.data
  },

  // Upload cookies file
  async uploadCookies(id: number, file: File): Promise<FileUploadResponse> {
    const formData = new FormData()
    formData.append('file', file)
    
    const response = await api.post<FileUploadResponse>(
      `/profiles/${id}/upload-cookies`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    )
    return response.data
  },

  // Download cookies file
  async downloadCookies(id: number): Promise<Blob> {
    const response = await api.get(`/profiles/${id}/download-cookies`, {
      responseType: 'blob',
    })
    return response.data
  },

  // Health check
  async healthCheck(): Promise<{ status: string; service: string }> {
    const response = await api.get('/health')
    return response.data
  },
}

export default profileService