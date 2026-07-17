// services/api.js
// API service for Pawcket backend integration

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api';

class ApiService {
  constructor() {
    this.baseURL = API_BASE_URL;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        const error = new Error(data.error || `HTTP ${response.status}: ${response.statusText}`);
        throw error;
      }

      return data;
    } catch (error) {
      if (
        error.message.includes('HTTP') ||
        error.message.includes('fetch') ||
        error.name === 'TypeError'
      ) {
        console.error('Network Error:', error);
      }
      throw error;
    }
  }

  // Authentication endpoints
  async register(userData) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async login(credentials) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  async registerProvider(data) {
    return this.request('/providers/register', {
      method: 'POST',
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' },
    });
  }

  async loginProvider(data) {
    return this.request('/providers/login', {
      method: 'POST',
      body: JSON.stringify(data),
      headers: { 'Content-Type': 'application/json' },
    });
  }

  async getCurrentUser(token) {
    return this.request('/auth/me', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  // Password reset
  async requestPasswordReset(email) {
    return this.request('/auth/request-reset', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async resetPassword(token, newPassword) {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    });
  }

  // User endpoints
  async getUsers(token) {
    return this.request('/users', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getUserById(userId, token) {
    return this.request(`/users/${userId}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async updateUser(userId, userData, token) {
    return this.request(`/users/${userId}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(userData),
    });
  }

  async deleteUser(userId, token) {
    return this.request(`/users/${userId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  // Pets
  async getPets(token) {
    return this.request('/pets/my-pets', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getPetById(petId, token) {
    return this.request(`/pets/${petId}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async createPet(petData, token) {
    return this.request('/pets', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: JSON.stringify(petData),
    });
  }

  async updatePet(petId, petData, token) {
    return this.request(`/pets/${petId}`, {
      method: 'PUT',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: JSON.stringify(petData),
    });
  }

  async deletePet(petId, token) {
    return this.request(`/pets/${petId}`, {
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
  }

  async getAllPets(page = 1, limit = 10, filters = {}) {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...filters,
    });

    return this.request(`/pets/all?${params.toString()}`, {
      method: 'GET',
    });
  }

  // Medical documents
  async getMedicalDocuments(token) {
    return this.request('/medical-docs/mine', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getMedicalDocumentsByPet(petId, token) {
    return this.request(`/medical-docs?petId=${petId}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async getMedicalDocumentById(docId, token) {
    return this.request(`/medical-docs/${docId}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  async uploadMedicalDocument(file, petId, token) {
    if (!petId) throw new Error('Pet ID is required for upload');

    const formData = new FormData();
    formData.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.type || 'application/octet-stream',
    });
    formData.append('pet', petId);

    const response = await fetch(`${this.baseURL}/medical-docs/upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Upload failed');
    }

    return await response.json();
  }

  async deleteMedicalDocument(docId, token) {
    return this.request(`/medical-docs/${docId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  // Activity
  async getActivities(token) {
    return this.request(`/activity`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async createActivity(activityData, token) {
    return this.request(`/activity`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(activityData),
    });
  }

  async updateActivity(id, patchData, token) {
    return this.request(`/activity/${id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(patchData),
    });
  }

  async deleteActivity(id, token) {
    return this.request(`/activity/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Service Requests
  async getOpenServiceRequests(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/service-requests${query ? `?${query}` : ''}`);
  }

  async getMyServiceRequests(token, params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/service-requests/mine${query ? `?${query}` : ''}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getServiceRequestById(id, token = null) {
    const options = token ? { headers: { Authorization: `Bearer ${token}` } } : {};
    return this.request(`/service-requests/${id}`, options);
  }

  async createServiceRequest(data, token) {
    return this.request('/service-requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
  }

  async updateServiceRequest(id, data, token) {
    return this.request(`/service-requests/${id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
  }

  async cancelServiceRequest(id, token) {
    return this.request(`/service-requests/${id}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // Provider profile (private)
  async getProviderProfile(token) {
    const res = await fetch(`${this.baseURL}/providers/me`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to fetch profile');
    return res.json();
  }

  // Provider public profile
  async getProviderById(providerId) {
    const response = await fetch(`${this.baseURL}/providers/public/${providerId}`);
    const data = await response.json();
    if (!response.ok) {
      const error = new Error(data.error || `HTTP ${response.status}: ${response.statusText}`);
      throw error;
    }
    return data;
  }

  async updateProviderProfile(token, data) {
    const res = await fetch(`${this.baseURL}/providers/me`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to update profile');
    }
    return res.json();
  }

  // Provider applies
  async applyToServiceRequest(requestId, token) {
    const response = await fetch(`${API_BASE_URL}/service-requests/${requestId}/apply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || error.message || 'Failed to apply');
    }
    return response.json();
  }

  async removeApplication(requestId, token) {
    const response = await fetch(`${API_BASE_URL}/service-requests/${requestId}/apply`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to remove application');
    }
    return response.json();
  }

  async getRequestApplicants(requestId, token) {
    const response = await fetch(`${API_BASE_URL}/service-requests/${requestId}/applicants`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch applicants');
    }
    return response.json();
  }

  async toggleProviderStatus(token) {
    const res = await fetch(`${this.baseURL}/providers/toggle-status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to toggle status');
    }
    return res.json(); // { isActive: true/false }
  }

  async assignProvider(requestId, providerId, token) {
    const response = await fetch(`${API_BASE_URL}/service-requests/${requestId}/assign`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ providerId }),
    });
    return response.json();
  }

  async getMyAssignments(token, params = {}) {
    const query = new URLSearchParams(params).toString();
    const response = await fetch(
      `${API_BASE_URL}/service-requests/assigned/mine?${query}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.json();
  }

  async requestCompletion(requestId, token) {
    const response = await fetch(
      `${API_BASE_URL}/service-requests/${requestId}/complete/request`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.json();
  }

  async acceptCompletion(requestId, token) {
    const response = await fetch(
      `${API_BASE_URL}/service-requests/${requestId}/complete/accept`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.json();
  }

  // --- FEEDBACK ENDPOINTS ---
  async createFeedback(data, token) {
    return this.request('/feedback', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
  }

  async getMyFeedback(page = 1, limit = 10, token) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });

    return this.request(`/feedback/mine?${params.toString()}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }
  async getFeedbackForProvider(providerId, token, page = 1, limit = 10) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });

    return this.request(`/feedback/provider/${providerId}?${params.toString()}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

}
// 
// async requestCompletion(requestId, token) {
//   const response = await fetch(
//     `${API_BASE_URL}/service-requests/${requestId}/complete/request`,
//     {
//       method: 'POST',
//       headers: { Authorization: `Bearer ${token}` }
//     }
//   );
//   return response.json();
// }
// 
// async acceptCompletion(requestId, token) {
//   const response = await fetch(
//     `${API_BASE_URL}/service-requests/${requestId}/complete/accept`,
//     {
//       method: 'POST',
//       headers: { Authorization: `Bearer ${token}` }
//     }
//   );
//   return response.json();
// }
//   
// }


export default new ApiService();
