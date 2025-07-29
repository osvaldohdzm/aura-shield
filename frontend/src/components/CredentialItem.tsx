import React, { useState } from 'react';
import { Credential } from '../types/credential';
import { Trash2, Edit, Eye, EyeOff } from 'react-feather';

interface CredentialItemProps {
  credential: Credential;
  onEdit: (credential: Credential) => void;
  onDelete: (credentialId: number) => void;
}

const CredentialItem: React.FC<CredentialItemProps> = ({ credential, onEdit, onDelete }) => {
  const [showPassword, setShowPassword] = useState(false);
  
  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className="bg-white shadow rounded-lg p-4 mb-4">
      <div className="flex justify-between items-start mb-2">
        <h4 className="font-semibold text-lg capitalize">{credential.platform}</h4>
        <div className="flex space-x-2">
          <button
            onClick={() => onEdit(credential)}
            className="text-blue-500 hover:text-blue-700"
            aria-label="Edit credential"
          >
            <Edit size={18} />
          </button>
          <button
            onClick={() => onDelete(credential.id)}
            className="text-red-500 hover:text-red-700"
            aria-label="Delete credential"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>
      
      <div className="space-y-2">
        <div>
          <span className="text-sm text-gray-500">Username:</span>
          <p className="font-mono bg-gray-50 p-1 rounded">{credential.username}</p>
        </div>
        
        <div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-500">Password:</span>
            <button 
              onClick={togglePasswordVisibility}
              className="text-gray-500 hover:text-gray-700 text-xs flex items-center"
              type="button"
            >
              {showPassword ? (
                <>
                  <EyeOff size={14} className="mr-1" /> Hide
                </>
              ) : (
                <>
                  <Eye size={14} className="mr-1" /> Show
                </>
              )}
            </button>
          </div>
          <p className="font-mono bg-gray-50 p-1 rounded">
            {showPassword ? credential.password : '••••••••'}
          </p>
        </div>
        
        {credential.notes && (
          <div>
            <span className="text-sm text-gray-500">Notes:</span>
            <p className="whitespace-pre-line">{credential.notes}</p>
          </div>
        )}
      </div>
      
      <div className="mt-2 text-xs text-gray-400">
        Updated: {new Date(credential.updated_at).toLocaleString()}
      </div>
    </div>
  );
};

export default CredentialItem;
