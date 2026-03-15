// src/api/alerts.js
import api from './config';

const AlertService = {
  // Récupérer toutes les alertes avec pagination
  getAllAlerts: async (page = 0, size = 20) => {
    try {
      const response = await api.get('/alerts', {
        params: { page, size }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer les alertes par type
  getAlertsByType: async (alertType, page = 0, size = 20) => {
    try {
      const response = await api.get(`/alerts/type/${alertType}`, {
        params: { page, size }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer les alertes par zone
  getAlertsByZone: async (zone, page = 0, size = 20) => {
    try {
      const response = await api.get(`/alerts/zone/${zone}`, {
        params: { page, size }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer les alertes par transformateur
  getAlertsByTransformer: async (transformerId, page = 0, size = 20) => {
    try {
      const response = await api.get(`/alerts/transformer/${transformerId}`, {
        params: { page, size }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer les alertes non acquittées
  getUnacknowledgedAlerts: async () => {
    try {
      const response = await api.get('/alerts/unacknowledged');
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Compter les alertes par type
  countAlertsByType: async () => {
    try {
      const response = await api.get('/alerts/count');
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Acquitter une alerte
  acknowledgeAlert: async (id, acknowledgedBy) => {
    try {
      const response = await api.patch(`/alerts/${id}/acknowledge`, {
        acknowledgedBy
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Acquitter toutes les alertes
  acknowledgeAllAlerts: async (acknowledgedBy) => {
    try {
      const response = await api.patch('/alerts/acknowledge-all', {
        acknowledgedBy
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

export default AlertService;