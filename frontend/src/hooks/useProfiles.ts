import { useState, useEffect, useCallback } from 'react'
import { Profile, ProfileCreate, ProfileUpdate, CategoryUpdate } from '../types/Profile'
import { profileService } from '../api/profileService'

export interface UseProfilesReturn {
  profiles: Profile[]
  loading: boolean
  error: string | null
  totalProfiles: number
  categoryFilter: string | null
  
  // Actions
  loadProfiles: (category?: string) => Promise<void>
  createProfile: (profile: ProfileCreate) => Promise<Profile>
  updateProfile: (id: number, profile: ProfileUpdate) => Promise<Profile>
  deleteProfile: (id: number) => Promise<void>
  updateCategory: (id: number, category: CategoryUpdate) => Promise<Profile>
  uploadCookies: (id: number, file: File) => Promise<void>
  downloadCookies: (id: number) => Promise<void>
  clearError: () => void
}

export const useProfiles = (): UseProfilesReturn => {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [totalProfiles, setTotalProfiles] = useState<number>(0)
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null)

  // Load profiles with optional category filter
  const loadProfiles = useCallback(async (category?: string) => {
    setLoading(true)
    setError(null)
    
    try {
      const data = await profileService.getProfiles(category)
      setProfiles(data.profiles)
      setTotalProfiles(data.total)
      setCategoryFilter(data.category_filter || null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profiles')
    } finally {
      setLoading(false)
    }
  }, [])

  // Create new profile
  const createProfile = useCallback(async (profile: ProfileCreate): Promise<Profile> => {
    setLoading(true)
    setError(null)
    
    try {
      const newProfile = await profileService.createProfile(profile)
      setProfiles(prev => [...prev, newProfile])
      setTotalProfiles(prev => prev + 1)
      return newProfile
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create profile'
      setError(errorMessage)
      throw new Error(errorMessage)
    } finally {
      setLoading(false)
    }
  }, [])

  // Update existing profile
  const updateProfile = useCallback(async (id: number, profile: ProfileUpdate): Promise<Profile> => {
    setLoading(true)
    setError(null)
    
    try {
      const updatedProfile = await profileService.updateProfile(id, profile)
      setProfiles(prev => prev.map(p => p.id === id ? updatedProfile : p))
      return updatedProfile
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update profile'
      setError(errorMessage)
      throw new Error(errorMessage)
    } finally {
      setLoading(false)
    }
  }, [])

  // Delete profile
  const deleteProfile = useCallback(async (id: number): Promise<void> => {
    setLoading(true)
    setError(null)
    
    try {
      await profileService.deleteProfile(id)
      setProfiles(prev => prev.filter(p => p.id !== id))
      setTotalProfiles(prev => prev - 1)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete profile'
      setError(errorMessage)
      throw new Error(errorMessage)
    } finally {
      setLoading(false)
    }
  }, [])

  // Update profile category
  const updateCategory = useCallback(async (id: number, categoryUpdate: CategoryUpdate): Promise<Profile> => {
    setLoading(true)
    setError(null)
    
    try {
      const updatedProfile = await profileService.updateCategory(id, categoryUpdate)
      setProfiles(prev => prev.map(p => p.id === id ? updatedProfile : p))
      return updatedProfile
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update category'
      setError(errorMessage)
      throw new Error(errorMessage)
    } finally {
      setLoading(false)
    }
  }, [])

  // Upload cookies file
  const uploadCookies = useCallback(async (id: number, file: File): Promise<void> => {
    setLoading(true)
    setError(null)
    
    try {
      await profileService.uploadCookies(id, file)
      // Reload the specific profile to get updated cookies_path
      const updatedProfile = await profileService.getProfile(id)
      setProfiles(prev => prev.map(p => p.id === id ? updatedProfile : p))
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to upload cookies file'
      setError(errorMessage)
      throw new Error(errorMessage)
    } finally {
      setLoading(false)
    }
  }, [])

  // Download cookies file
  const downloadCookies = useCallback(async (id: number): Promise<void> => {
    setError(null)
    
    try {
      const blob = await profileService.downloadCookies(id)
      
      // Create download link
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `profile_${id}_cookies.txt`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to download cookies file'
      setError(errorMessage)
      throw new Error(errorMessage)
    }
  }, [])

  // Clear error
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  // Load profiles on mount
  useEffect(() => {
    loadProfiles()
  }, [loadProfiles])

  return {
    profiles,
    loading,
    error,
    totalProfiles,
    categoryFilter,
    loadProfiles,
    createProfile,
    updateProfile,
    deleteProfile,
    updateCategory,
    uploadCookies,
    downloadCookies,
    clearError,
  }
}