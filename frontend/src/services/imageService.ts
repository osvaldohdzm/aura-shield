import axios from 'axios'
import { ProfileImage, ProfileImageUpdate, ImageUploadResponse } from '../types/Profile'

import { API_BASE_URL } from '../config/api'

// Create axios instance with base configuration
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // Increased timeout for image uploads
})

// Request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log(`Image API Request: ${config.method?.toUpperCase()} ${config.url}`)
    return config
  },
  (error) => {
    console.error('Image API Request Error:', error)
    return Promise.reject(error)
  }
)

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    console.log(`Image API Response: ${response.status} ${response.config.url}`)
    return response
  },
  (error) => {
    console.error('Image API Response Error:', error.response?.data || error.message)
    
    // Handle common error cases
    if (error.response?.status === 404) {
      throw new Error('Image not found')
    } else if (error.response?.status === 413) {
      throw new Error('Image file too large (max 10MB)')
    } else if (error.response?.status === 415) {
      throw new Error('Invalid image format. Only JPG, PNG, and WEBP are supported')
    } else if (error.response?.status >= 500) {
      throw new Error('Server error. Please try again later.')
    }
    
    throw error
  }
)

// Image API functions
export const imageService = {
  // Upload image for a profile
  async uploadImage(
    profileId: number, 
    file: File, 
    description?: string, 
    isPrimary: boolean = false
  ): Promise<ImageUploadResponse> {
    const formData = new FormData()
    formData.append('file', file)
    if (description) {
      formData.append('description', description)
    }
    formData.append('is_primary', isPrimary ? 'true' : 'false')
    
    const response = await api.post<ImageUploadResponse>(
      `/profiles/${profileId}/images/`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    )
    return response.data
  },

  // Get all images for a profile
  async getProfileImages(profileId: number): Promise<ProfileImage[]> {
    const response = await api.get<ProfileImage[]>(`/profiles/${profileId}/images/`)
    return response.data
  },

  // Get image file URL
  getImageUrl(profileId: number, imageId: number): string {
    return `/api/profiles/${profileId}/images/${imageId}`
  },

  // Update image metadata
  async updateImage(
    profileId: number, 
    imageId: number, 
    update: ProfileImageUpdate
  ): Promise<ProfileImage> {
    const response = await api.put<ProfileImage>(
      `/profiles/${profileId}/images/${imageId}`,
      update
    )
    return response.data
  },

  // Delete image
  async deleteImage(profileId: number, imageId: number): Promise<void> {
    await api.delete(`/profiles/${profileId}/images/${imageId}`)
  },

  // Set image as primary
  async setPrimaryImage(profileId: number, imageId: number): Promise<ProfileImage> {
    return this.updateImage(profileId, imageId, { is_primary: 'true' })
  },

  // Validate image file
  validateImageFile(file: File): { valid: boolean; error?: string } {
    // Check file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      return {
        valid: false,
        error: 'Invalid file type. Only JPG, PNG, and WEBP images are supported.'
      }
    }

    // Check file size (10MB limit)
    const maxSize = 10 * 1024 * 1024 // 10MB in bytes
    if (file.size > maxSize) {
      return {
        valid: false,
        error: 'File size too large. Maximum size is 10MB.'
      }
    }

    return { valid: true }
  },

  // Get file size in human readable format
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes'
    
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }
}

export default imageService