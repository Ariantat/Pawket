// utils/storage.js
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  AUTH_TOKEN: '@pawcket_auth_token',
  USER_DATA: '@pawcket_user_data',
  PROVIDER_TOKEN: '@pawcket_provider_token',
  PROVIDER_DATA: '@pawcket_provider_data',
};

class StorageService {
  // Token management
  async saveToken(token) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
    } catch (error) {
      console.error('Error saving token:', error);
      throw error;
    }
  }

  async getToken() {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  }

  async removeToken() {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    } catch (error) {
      console.error('Error removing token:', error);
      throw error;
    }
  }

  // User data management
  async saveUserData(userData) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(userData));
    } catch (error) {
      console.error('Error saving user data:', error);
      throw error;
    }
  }

  async getUserData() {
    try {
      const userData = await AsyncStorage.getItem(STORAGE_KEYS.USER_DATA);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error getting user data:', error);
      return null;
    }
  }

  async removeUserData() {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.USER_DATA);
    } catch (error) {
      console.error('Error removing user data:', error);
      throw error;
    }
  }

  // Clear all stored data
  async clearAll() {
    try {
      await Promise.all([
        this.removeToken(),
        this.removeUserData(),
      ]);
    } catch (error) {
      console.error('Error clearing storage:', error);
      throw error;
    }
  }

  // Provider token
    async saveProviderToken(token) {
      try {
        await AsyncStorage.setItem(STORAGE_KEYS.PROVIDER_TOKEN, token);
      } catch (error) {
        console.error('Error saving provider token:', error);
        throw error;
      }
    }

    async getProviderToken() {
      try {
        return await AsyncStorage.getItem(STORAGE_KEYS.PROVIDER_TOKEN);
      } catch (error) {
        console.error('Error getting provider token:', error);
        return null;
      }
    }

    async removeProviderToken() {
      try {
        await AsyncStorage.removeItem(STORAGE_KEYS.PROVIDER_TOKEN);
      } catch (error) {
        console.error('Error removing provider token:', error);
        throw error;
      }
    }
}

export default new StorageService();
