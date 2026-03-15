// src/api/network.js
import api from './config';

const NetworkService = {
  // Récupérer le dernier flux réseau
  getLatestStream: async () => {
    try {
      const response = await api.get('/network/stream/latest');
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer l'historique des flux
  getStreamHistory: async (from, to) => {
    try {
      const response = await api.get('/network/stream/history', {
        params: { 
          from: from.toISOString ? from.toISOString() : from,
          to: to.toISOString ? to.toISOString() : to
        }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer les N derniers flux
  getLastNStreams: async (n) => {
    try {
      const response = await api.get(`/network/stream/last/${n}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer le dernier KPI
  getLatestKpi: async () => {
    try {
      const response = await api.get('/network/kpi/latest');
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer toutes les zones
  getAllZones: async () => {
    try {
      const response = await api.get('/network/zones');
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer une zone par nom
  getZone: async (name) => {
    try {
      const response = await api.get(`/network/zones/${name}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

export default NetworkService;