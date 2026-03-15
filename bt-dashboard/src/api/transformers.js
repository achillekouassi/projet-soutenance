// src/api/transformers.js
import api from './config';

const TransformerService = {
  // Récupérer tous les transformateurs
  getAllTransformers: async () => {
    try {
      const response = await api.get('/transformers');
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer un transformateur par ID
  getTransformerById: async (id) => {
    try {
      const response = await api.get(`/transformers/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer les transformateurs par zone
  getTransformersByZone: async (zone) => {
    try {
      const response = await api.get(`/transformers/zone/${zone}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // ✅ NOUVELLE MÉTHODE : Récupérer tous les compteurs d'un transformateur
  getMetersByTransformerId: async (transformerId) => {
    try {
      const response = await api.get(`/transformers/${transformerId}/meters`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer les dernières mesures de tous les transformateurs
  getLatestTransformersReadings: async () => {
    try {
      const response = await api.get('/transformers/latest');
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer les relevés d'un transformateur
  getTransformerReadings: async (transformerId, page = 0, size = 50) => {
    try {
      const response = await api.get(`/transformers/${transformerId}/readings`, {
        params: { page, size }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer le dernier relevé d'un transformateur
  getLatestTransformerReading: async (transformerId) => {
    try {
      const response = await api.get(`/transformers/${transformerId}/readings/latest`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer l'historique des relevés d'un transformateur entre deux dates
  getTransformerReadingsHistory: async (transformerId, from, to) => {
    try {
      const response = await api.get(`/transformers/${transformerId}/readings/history`, {
        params: { 
          from: from.toISOString ? from.toISOString() : from,
          to: to.toISOString ? to.toISOString() : to
        }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

export default TransformerService;