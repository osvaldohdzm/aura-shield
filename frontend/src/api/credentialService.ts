import axios from 'axios';
import { Credential, CredentialFormData } from '../types/credential';
import { API_BASE_URL } from '../config/api';

// Get all credentials for a profile
export const getCredentials = async (profileId: number, platform?: string): Promise<Credential[]> => {
  const params = platform ? { platform } : {};
  const response = await axios.get<Credential[]>(`${API_BASE_URL}/profiles/${profileId}/credentials/`, { params });
  return response.data;
};

// Get a single credential by ID
export const getCredential = async (profileId: number, credentialId: number): Promise<Credential> => {
  const response = await axios.get<Credential>(`${API_BASE_URL}/profiles/${profileId}/credentials/${credentialId}`);
  return response.data;
};

// Create a new credential
export const createCredential = async (profileId: number, credential: CredentialFormData): Promise<Credential> => {
  const response = await axios.post<Credential>(
    `${API_BASE_URL}/profiles/${profileId}/credentials/`, 
    credential
  );
  return response.data;
};

// Update an existing credential
export const updateCredential = async (
  profileId: number, 
  credentialId: number, 
  updates: Partial<CredentialFormData>
): Promise<Credential> => {
  const response = await axios.put<Credential>(
    `${API_BASE_URL}/profiles/${profileId}/credentials/${credentialId}`, 
    updates
  );
  return response.data;
};

// Delete a credential
export const deleteCredential = async (profileId: number, credentialId: number): Promise<void> => {
  await axios.delete(`${API_BASE_URL}/profiles/${profileId}/credentials/${credentialId}`);
};
