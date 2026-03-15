import api from './config';

const SettingsService = {
  // Récupérer les paramètres
  getSettings: async () => {
    try {
      const response = await api.get('/config/settings');
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Mettre à jour les paramètres
  updateSettings: async (settings) => {
    try {
      const response = await api.post('/config/settings', settings);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

export default SettingsService;