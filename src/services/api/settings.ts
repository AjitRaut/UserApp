import { apiClient } from './client';

// SettingsController returns { message, data } → unwrap response.data.data
export const settingsApi = {
  getSettings: async (): Promise<any> => {
    const response = await apiClient.get('/settings');
    return response.data.data;
  },

  updateSettings: async (data: any): Promise<any> => {
    const response = await apiClient.put('/academy/update', data);
    return response.data.data;
  },

  uploadApk: async (data: any): Promise<any> => {
    const response = await apiClient.post('/apk/upload', data);
    return response.data.data;
  },

  getLatestApk: async (): Promise<any> => {
    const response = await apiClient.get('/apk/latest');
    return response.data.data;
  },
};
