import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  CardActions,
  Grid,
  Chip,
  IconButton,
  InputAdornment,
  TextField,
  Alert,
  CircularProgress,
  Paper,
  Tabs,
  Tab,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon,
  Facebook as FacebookIcon,
  Twitter as TwitterIcon,
  Instagram as InstagramIcon,
  LinkedIn as LinkedInIcon,
  Language as LanguageIcon,
  Security as SecurityIcon,
} from '@mui/icons-material';
import { Credential } from '../types/credential';
import { getCredentials, deleteCredential, createCredential, updateCredential } from '../api/credentialService';
import CredentialFormInline from './CredentialFormInline';

interface CredentialsListProps {
  profileId: number;
}

const CredentialsList: React.FC<CredentialsListProps> = ({ profileId }) => {
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [editingCredential, setEditingCredential] = useState<Credential | null>(null);
  // const [isSaving, setIsSaving] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('all');
  const [showPasswords, setShowPasswords] = useState<Record<number, boolean>>({});

  const PLATFORM_TABS = [
    { id: 'all', label: 'All', icon: <SecurityIcon /> },
    { id: 'facebook', label: 'Facebook', icon: <FacebookIcon /> },
    { id: 'twitter', label: 'X (Twitter)', icon: <TwitterIcon /> },
    { id: 'instagram', label: 'Instagram', icon: <InstagramIcon /> },
    { id: 'linkedin', label: 'LinkedIn', icon: <LinkedInIcon /> },
    { id: 'other', label: 'Other', icon: <LanguageIcon /> },
  ];

  const filteredCredentials = activeTab === 'all' 
    ? credentials 
    : credentials.filter(cred => cred.platform === activeTab);

  const fetchCredentials = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getCredentials(profileId);
      setCredentials(data);
    } catch (err) {
      console.error('Error fetching credentials:', err);
      setError('Failed to load credentials. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (profileId) {
      fetchCredentials();
    }
  }, [profileId]);

  const handleAddCredential = () => {
    setEditingCredential(null);
    setShowAddForm(true);
  };

  const handleEditCredential = (credential: Credential) => {
    setEditingCredential(credential);
    setShowAddForm(true);
  };

  const handleCancelForm = () => {
    setShowAddForm(false);
    setEditingCredential(null);
  };

  const handleSaveCredential = async (credentialData: any) => {
    try {
      if (editingCredential) {
        const updatedCredential = await updateCredential(
          profileId, 
          editingCredential.id, 
          credentialData
        );
        
        setCredentials(prev => 
          prev.map(cred => 
            cred.id === updatedCredential.id ? updatedCredential : cred
          )
        );
      } else {
        const newCredential = await createCredential(profileId, credentialData);
        setCredentials(prev => [newCredential, ...prev]);
      }
      
      setShowAddForm(false);
      setEditingCredential(null);
    } catch (err) {
      console.error('Error saving credential:', err);
      setError('Failed to save credential. Please try again.');
    }
  };

  const handleDeleteCredential = async (credentialId: number) => {
    if (!window.confirm('Are you sure you want to delete this credential? This action cannot be undone.')) {
      return;
    }
    
    try {
      await deleteCredential(profileId, credentialId);
      setCredentials(prev => prev.filter(cred => cred.id !== credentialId));
    } catch (err) {
      console.error('Error deleting credential:', err);
      setError('Failed to delete credential. Please try again.');
    }
  };

  const togglePasswordVisibility = (credentialId: number) => {
    setShowPasswords(prev => ({
      ...prev,
      [credentialId]: !prev[credentialId]
    }));
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform.toLowerCase()) {
      case 'facebook': return <FacebookIcon />;
      case 'twitter': return <TwitterIcon />;
      case 'instagram': return <InstagramIcon />;
      case 'linkedin': return <LinkedInIcon />;
      default: return <LanguageIcon />;
    }
  };

  const getPlatformColor = (platform: string) => {
    switch (platform.toLowerCase()) {
      case 'facebook': return '#1877F2';
      case 'twitter': return '#1DA1F2';
      case 'instagram': return '#E4405F';
      case 'linkedin': return '#0A66C2';
      default: return '#666';
    }
  };

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" py={4}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h6" component="h2">
          Social Media Credentials
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAddCredential}
          size="small"
        >
          Add Credential
        </Button>
      </Box>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Add/Edit Form */}
      {showAddForm && (
        <Card sx={{ mb: 3, border: '2px solid', borderColor: 'primary.main' }}>
          <CardContent>
            <CredentialFormInline
              initialData={editingCredential}
              onSave={handleSaveCredential}
              onCancel={handleCancelForm}
            />
          </CardContent>
        </Card>
      )}

      {credentials.length > 0 ? (
        <>
          {/* Platform Tabs */}
          <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
            <Tabs 
              value={activeTab} 
              onChange={(_, newValue) => setActiveTab(newValue)}
              variant="scrollable"
              scrollButtons="auto"
            >
              {PLATFORM_TABS.map((tab) => {
                const count = tab.id === 'all' 
                  ? credentials.length 
                  : credentials.filter(c => c.platform === tab.id).length;
                
                return (
                  <Tab
                    key={tab.id}
                    value={tab.id}
                    icon={tab.icon}
                    label={
                      <Box display="flex" alignItems="center" gap={1}>
                        {tab.label}
                        {count > 0 && (
                          <Chip 
                            label={count} 
                            size="small" 
                            color={tab.id === activeTab ? 'primary' : 'default'}
                          />
                        )}
                      </Box>
                    }
                    iconPosition="start"
                  />
                );
              })}
            </Tabs>
          </Box>

          {/* Credentials Grid */}
          {filteredCredentials.length > 0 ? (
            <Grid container spacing={2}>
              {filteredCredentials.map((credential) => (
                <Grid item xs={12} sm={6} md={4} key={credential.id}>
                  <Card 
                    sx={{ 
                      height: '100%',
                      border: '1px solid',
                      borderColor: 'divider',
                      transition: 'all 0.2s ease-in-out',
                      '&:hover': {
                        borderColor: 'primary.main',
                        boxShadow: 3,
                        transform: 'translateY(-2px)'
                      }
                    }}
                  >
                    <CardContent>
                      {/* Platform Header */}
                      <Box display="flex" alignItems="center" mb={2}>
                        <Box 
                          sx={{ 
                            color: getPlatformColor(credential.platform),
                            mr: 1,
                            display: 'flex',
                            alignItems: 'center'
                          }}
                        >
                          {getPlatformIcon(credential.platform)}
                        </Box>
                        <Chip
                          label={credential.platform.charAt(0).toUpperCase() + credential.platform.slice(1)}
                          size="small"
                          sx={{
                            backgroundColor: getPlatformColor(credential.platform),
                            color: 'white',
                            fontWeight: 'bold',
                            '& .MuiChip-label': {
                              fontSize: '0.75rem'
                            }
                          }}
                        />
                      </Box>
                      
                      {/* Username */}
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        Username/Email
                      </Typography>
                      <Typography 
                        variant="body1" 
                        sx={{ 
                          mb: 2, 
                          wordBreak: 'break-word',
                          fontWeight: 500
                        }}
                      >
                        {credential.username}
                      </Typography>
                      
                      {/* Password */}
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        Password
                      </Typography>
                      <TextField
                        fullWidth
                        size="small"
                        type={showPasswords[credential.id] ? 'text' : 'password'}
                        value={credential.password}
                        InputProps={{
                          readOnly: true,
                          sx: { 
                            fontFamily: 'monospace',
                            fontSize: '0.875rem'
                          },
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                size="small"
                                onClick={() => togglePasswordVisibility(credential.id)}
                                edge="end"
                              >
                                {showPasswords[credential.id] ? <VisibilityOffIcon /> : <VisibilityIcon />}
                              </IconButton>
                            </InputAdornment>
                          ),
                        }}
                        sx={{ mb: 2 }}
                      />
                      
                      {/* Notes */}
                      {credential.notes && (
                        <>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            Notes
                          </Typography>
                          <Typography 
                            variant="body2" 
                            sx={{ 
                              mb: 1,
                              p: 1,
                              bgcolor: 'grey.50',
                              borderRadius: 1,
                              fontSize: '0.8rem'
                            }}
                          >
                            {credential.notes}
                          </Typography>
                        </>
                      )}
                    </CardContent>
                    
                    <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 2 }}>
                      <Button
                        size="small"
                        startIcon={<EditIcon />}
                        onClick={() => handleEditCredential(credential)}
                        variant="outlined"
                      >
                        Edit
                      </Button>
                      <Button
                        size="small"
                        startIcon={<DeleteIcon />}
                        onClick={() => handleDeleteCredential(credential.id)}
                        color="error"
                        variant="outlined"
                      >
                        Delete
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          ) : (
            <Paper sx={{ p: 4, textAlign: 'center', bgcolor: 'grey.50' }}>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                No credentials found for this platform
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Try selecting a different platform or add a new credential.
              </Typography>
            </Paper>
          )}
        </>
      ) : (
        <Paper sx={{ p: 6, textAlign: 'center', bgcolor: 'grey.50' }}>
          <SecurityIcon sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No credentials added yet
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Add social media credentials to keep track of login information for this profile.
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleAddCredential}
            size="large"
          >
            Add First Credential
          </Button>
        </Paper>
      )}
    </Box>
  );
};

export default CredentialsList;
