// src/services/apiKeysService.ts

import api from './api';

export const apiKeysService = {
  getAll: () => api.get('/client/keys'),
  
  create: (data: { name: string; permissions: string[]; expiresAt?: string }) => 
    api.post('/client/keys', data),
  
  revoke: (id: string) => api.delete(`/client/keys/${id}`),
};