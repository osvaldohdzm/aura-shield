/**
 * Document Service
 * Handles all document-related API operations
 */

import { ProfileDocument } from '../types/Profile'
import { API_BASE_URL } from '../config/api'

export interface DocumentUploadData {
  file: File
  document_type?: string
  description?: string
  tags?: string
}

export interface DocumentUpdateData {
  document_type?: string
  description?: string
  tags?: string
}

export interface DocumentUploadResponse {
  message: string
  document: ProfileDocument
}

/**
 * Upload a document for a profile
 */
export async function uploadDocument(
  profileId: number,
  data: DocumentUploadData
): Promise<DocumentUploadResponse> {
  const formData = new FormData()
  formData.append('file', data.file)
  
  if (data.document_type) {
    formData.append('document_type', data.document_type)
  }
  if (data.description) {
    formData.append('description', data.description)
  }
  if (data.tags) {
    formData.append('tags', data.tags)
  }

  const response = await fetch(`${API_BASE_URL}/profiles/${profileId}/documents/`, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Upload failed' }))
    throw new Error(errorData.detail || 'Failed to upload document')
  }

  return response.json()
}

/**
 * Get all documents for a profile
 */
export async function getProfileDocuments(
  profileId: number,
  documentType?: string
): Promise<ProfileDocument[]> {
  const params = new URLSearchParams()
  if (documentType) {
    params.append('document_type', documentType)
  }

  const url = `${API_BASE_URL}/profiles/${profileId}/documents/${params.toString() ? '?' + params.toString() : ''}`
  
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error('Failed to fetch documents')
  }

  return response.json()
}

/**
 * Get document file URL for download/preview
 */
export function getDocumentUrl(profileId: number, documentId: number): string {
  return `${API_BASE_URL}/profiles/${profileId}/documents/${documentId}`
}

/**
 * Update document metadata
 */
export async function updateDocument(
  profileId: number,
  documentId: number,
  data: DocumentUpdateData
): Promise<ProfileDocument> {
  const response = await fetch(`${API_BASE_URL}/profiles/${profileId}/documents/${documentId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Update failed' }))
    throw new Error(errorData.detail || 'Failed to update document')
  }

  return response.json()
}

/**
 * Delete a document
 */
export async function deleteDocument(profileId: number, documentId: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/profiles/${profileId}/documents/${documentId}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Delete failed' }))
    throw new Error(errorData.detail || 'Failed to delete document')
  }
}

/**
 * Get document types used by a profile
 */
export async function getDocumentTypes(profileId: number): Promise<string[]> {
  const response = await fetch(`${API_BASE_URL}/profiles/${profileId}/documents/types/`)

  if (!response.ok) {
    throw new Error('Failed to fetch document types')
  }

  const data = await response.json()
  return data.document_types || []
}

/**
 * Validate document file before upload
 */
export function validateDocumentFile(file: File): { isValid: boolean; error?: string } {
  // Check file size (50MB limit)
  const maxSize = 50 * 1024 * 1024 // 50MB
  if (file.size > maxSize) {
    return {
      isValid: false,
      error: 'File size exceeds 50MB limit'
    }
  }

  // Check file type
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain',
    'text/csv',
    'application/rtf',
    'application/zip',
    'application/x-zip-compressed',
    'application/json',
    'application/xml',
    'text/xml'
  ]

  if (!allowedTypes.includes(file.type)) {
    return {
      isValid: false,
      error: 'File type not supported. Allowed: PDF, Word, Excel, PowerPoint, TXT, CSV, RTF, ZIP, JSON, XML'
    }
  }

  return { isValid: true }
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
 * Get file type icon based on MIME type
 */
export function getFileTypeIcon(mimeType: string): string {
  if (mimeType.includes('pdf')) return '📄'
  if (mimeType.includes('word') || mimeType.includes('document')) return '📝'
  if (mimeType.includes('excel') || mimeType.includes('sheet')) return '📊'
  if (mimeType.includes('powerpoint') || mimeType.includes('presentation')) return '📋'
  if (mimeType.includes('text')) return '📄'
  if (mimeType.includes('zip')) return '🗜️'
  if (mimeType.includes('json') || mimeType.includes('xml')) return '⚙️'
  return '📎'
}

/**
 * Get document type display name
 */
export function getDocumentTypeDisplayName(type: string): string {
  const typeMap: Record<string, string> = {
    'resume': 'Resume/CV',
    'contract': 'Contract',
    'id_document': 'ID Document',
    'certificate': 'Certificate',
    'report': 'Report',
    'invoice': 'Invoice',
    'legal': 'Legal Document',
    'personal': 'Personal Document',
    'work': 'Work Document',
    'education': 'Education Document',
    'financial': 'Financial Document',
    'medical': 'Medical Document',
    'other': 'Other'
  }
  
  return typeMap[type] || type
}

/**
 * Common document types for dropdown
 */
export const DOCUMENT_TYPES = [
  { value: 'resume', label: 'Resume/CV' },
  { value: 'contract', label: 'Contract' },
  { value: 'id_document', label: 'ID Document' },
  { value: 'certificate', label: 'Certificate' },
  { value: 'report', label: 'Report' },
  { value: 'invoice', label: 'Invoice' },
  { value: 'legal', label: 'Legal Document' },
  { value: 'personal', label: 'Personal Document' },
  { value: 'work', label: 'Work Document' },
  { value: 'education', label: 'Education Document' },
  { value: 'financial', label: 'Financial Document' },
  { value: 'medical', label: 'Medical Document' },
  { value: 'other', label: 'Other' }
]