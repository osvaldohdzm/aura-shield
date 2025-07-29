export interface Credential {
  id: number;
  profile_id: number;
  platform: string;
  username: string;
  password: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface CredentialFormData {
  platform: string;
  username: string;
  password: string;
  notes?: string;
}
