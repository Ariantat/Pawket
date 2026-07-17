// services/messageApi.js
import api from './api';
import StorageService from '../utils/storage';

const MESSAGE_BASE_URL = '/messages';
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api';

const getToken = async (preferredRole = 'user') => {
  if (preferredRole === 'user') {
    return await StorageService.getToken() || await StorageService.getProviderToken();
  } else {
    return await StorageService.getProviderToken() || await StorageService.getToken();
  }
};

export const messageApi = {
  // Conversations
  getConversations: async () => {
    const token = await getToken();
    if (!token) return { results: [] };

    return api.request(MESSAGE_BASE_URL, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  createConversation: async (participantIds, groupName = null) => {
    const token = await getToken();
    if (!token) throw new Error('Authentication required');

    return api.request(`${MESSAGE_BASE_URL}/groups`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        participantIds, 
        meta: groupName ? { title: groupName } : undefined
      })
    });
  },

  joinConversation: async (conversationId) => {
    const token = await getToken();
    if (!token) throw new Error('Authentication required');

    return api.request(`${MESSAGE_BASE_URL}/${conversationId}/join`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  addParticipants: async (conversationId, participantIds) => {
    const token = await getToken();
    if (!token) throw new Error('Authentication required');

    return api.request(`${MESSAGE_BASE_URL}/${conversationId}/participants`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ participantIds })
    });
  },

  getMessages: async (conversationId) => {
    const token = await getToken();
    if (!token) throw new Error('Authentication required');

    return api.request(`${MESSAGE_BASE_URL}/${conversationId}/messages`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

deleteConversation: async (conversationId) => {
  // Debug tokens
  const userToken = await StorageService.getToken();
  const providerToken = await StorageService.getProviderToken();
  console.log('🔍 Tokens before delete:', {
    hasUser: !!userToken,
    hasProvider: !!providerToken,
    userPreview: userToken?.substring(0, 30),
    providerPreview: providerToken?.substring(0, 30)
  });

  const token = await getToken();
  if (!token) throw new Error('Authentication required');

  console.log('🔍 Token being used:', token.substring(0, 30));

  return api.request(`${MESSAGE_BASE_URL}/${conversationId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  });
},

  sendMessage: async (conversationId, text, recipientIds = null) => {
    const token = await getToken();
    if (!token) throw new Error('Authentication required');

    return api.request(`${MESSAGE_BASE_URL}/${conversationId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        text,
        to: recipientIds
      })
    });
  },

  searchUsers: async (query) => {
    const token = await getToken();
    if (!token) throw new Error('Authentication required');

    return api.request(`/users/search?q=${query}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  // Provider-specific methods
  getProviderConversations: async (token) => {
    const response = await fetch(`${API_BASE_URL}/messages`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return response.json();
  },

  createProviderConversation: async (participantIds, token) => {
    const response = await fetch(`${API_BASE_URL}/messages/provider/conversations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ participantIds }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create conversation');
    }

    return response.json();
  },

  getProviderMessages: async (conversationId, token) => {
    const response = await fetch(`${API_BASE_URL}/messages/${conversationId}/messages`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return response.json();
  },

  sendProviderMessage: async (conversationId, text, token) => {
    const response = await fetch(`${API_BASE_URL}/messages/${conversationId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ text })
    });
    return response.json();
  }
};