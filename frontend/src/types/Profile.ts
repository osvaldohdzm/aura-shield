export interface Profile {
  id: number
  full_name: string
  main_email: string
  password: string
  category: 'Infiltered' | 'Impostor' | 'Archived'
  phone_number?: string
  address?: string
  geo_coordinates?: string
  date_of_birth?: string
  username?: string
  user_agent?: string
  financial_data?: string
  employment_data?: string
  physical_data?: string
  misc_data?: string
  associated_services?: string
  facebook_link?: string
  twitter_link?: string
  instagram_link?: string
  cookies_path?: string
  profile_image_path?: string
  profile_image_filename?: string
  created_at: string
  updated_at: string
  
  // Additional fields used in components
  gender?: string
  occupation?: string
  company?: string
  education?: string
  interests?: string[]
  hobbies?: string
  facebook_url?: string
  twitter_handle?: string
  instagram_handle?: string
  browser_fingerprint?: string
  device_details?: string
  metadata?: any
}

export interface ProfileCreate {
  full_name: string
  main_email: string
  password: string
  category?: 'Infiltered' | 'Impostor' | 'Archived'
  phone_number?: string
  address?: string
  geo_coordinates?: string
  date_of_birth?: string
  username?: string
  user_agent?: string
  financial_data?: string
  employment_data?: string
  physical_data?: string
  misc_data?: string
  associated_services?: string
  facebook_link?: string
  twitter_link?: string
  instagram_link?: string
}

export interface ProfileUpdate {
  full_name?: string
  main_email?: string
  password?: string
  category?: 'Infiltered' | 'Impostor' | 'Archived'
  phone_number?: string
  address?: string
  geo_coordinates?: string
  date_of_birth?: string
  username?: string
  user_agent?: string
  financial_data?: string
  employment_data?: string
  physical_data?: string
  misc_data?: string
  associated_services?: string
  facebook_link?: string
  twitter_link?: string
  instagram_link?: string
}

export interface ProfileList {
  profiles: Profile[]
  total: number
  category_filter?: string
}

export interface CategoryUpdate {
  new_category: 'Infiltered' | 'Impostor' | 'Archived'
}

export interface FileUploadResponse {
  message: string
  filename: string
  file_path: string
  profile_id: number
}

export interface ProfileImage {
  id: number
  profile_id: number
  filename: string
  file_path: string
  file_size?: number
  mime_type?: string
  width?: number
  height?: number
  description?: string
  is_primary: string
  created_at: string
  updated_at: string
}

export interface ProfileImageCreate {
  filename: string
  description?: string
  is_primary?: string
}

export interface ProfileImageUpdate {
  description?: string
  is_primary?: string
}

export interface ImageUploadResponse {
  message: string
  image: ProfileImage
}

export interface ProfileDocument {
  id: number
  profile_id: number
  filename: string
  file_path: string
  file_size?: number
  mime_type?: string
  document_type?: string
  description?: string
  tags?: string
  created_at: string
  updated_at: string
}

export interface ProtectedProfile {
  id: number
  name: string
  profile_type: string
  platform?: string
  url?: string
  username?: string
  description?: string
  monitoring_enabled: string
  alert_level: string
  keywords?: string
  status: string
  priority: string
  contact_person?: string
  contact_email?: string
  created_at: string
  updated_at: string
  last_checked?: string
}

export interface ProtectedProfileCreate {
  name: string
  profile_type: string
  platform?: string
  url?: string
  username?: string
  description?: string
  monitoring_enabled?: string
  alert_level?: string
  keywords?: string
  status?: string
  priority?: string
  contact_person?: string
  contact_email?: string
}

export interface ProtectedProfileUpdate {
  name?: string
  profile_type?: string
  platform?: string
  url?: string
  username?: string
  description?: string
  monitoring_enabled?: string
  alert_level?: string
  keywords?: string
  status?: string
  priority?: string
  contact_person?: string
  contact_email?: string
}

export interface ReputationalThreat {
  id: number
  protected_profile_id?: number
  title: string
  threat_type: string
  platform?: string
  url?: string
  description?: string
  severity: string
  status: string
  impact_assessment?: string
  screenshot_path?: string
  evidence_files?: string
  action_taken?: string
  reported_to_platform: string
  legal_action: string
  assigned_to?: string
  due_date?: string
  created_at: string
  updated_at: string
  discovered_at: string
  resolved_at?: string
}

export interface ReputationalThreatCreate {
  title: string
  threat_type: string
  platform?: string
  url?: string
  description?: string
  severity?: string
  status?: string
  impact_assessment?: string
  action_taken?: string
  reported_to_platform?: string
  legal_action?: string
  assigned_to?: string
  due_date?: string
  protected_profile_id?: number
}

export interface ReputationalThreatUpdate {
  title?: string
  threat_type?: string
  platform?: string
  url?: string
  description?: string
  severity?: string
  status?: string
  impact_assessment?: string
  action_taken?: string
  reported_to_platform?: string
  legal_action?: string
  assigned_to?: string
  due_date?: string
  protected_profile_id?: number
}

export interface Screenshot {
  id: number
  threat_id?: number
  protected_profile_id?: number
  url: string
  filename: string
  file_path: string
  file_size?: number
  page_title?: string
  page_description?: string
  page_keywords?: string
  status_code?: number
  content_length?: number
  page_width?: number
  page_height?: number
  screenshot_type: string
  schedule_id?: string
  interval_minutes?: number
  success: string
  error_message?: string
  created_at: string
  taken_at: string
}

export interface ScreenshotCreate {
  url: string
  screenshot_type?: string
  threat_id?: number
  protected_profile_id?: number
}

export interface ScreenshotResponse {
  message: string
  screenshot?: Screenshot
  success: boolean
}

export interface ScheduledTask {
  id: number
  threat_id?: number
  protected_profile_id?: number
  task_type: string
  url: string
  interval_minutes: number
  enabled: string
  max_screenshots?: number
  schedule_id?: string
  last_run?: string
  next_run?: string
  run_count: number
  last_error?: string
  error_count: number
  created_at: string
  updated_at: string
}

export interface ScheduledTaskCreate {
  url: string
  interval_minutes: number
  task_type?: string
  enabled?: string
  max_screenshots?: number
  threat_id?: number
  protected_profile_id?: number
}

export interface ScheduledTaskUpdate {
  url?: string
  interval_minutes?: number
  enabled?: string
  max_screenshots?: number
}

export interface ProfileDocumentCreate {
  filename: string
  document_type?: string
  description?: string
  tags?: string
}

export interface ProfileDocumentUpdate {
  document_type?: string
  description?: string
  tags?: string
}

export interface DocumentUploadResponse {
  message: string
  document: ProfileDocument
}