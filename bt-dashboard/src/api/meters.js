// src/api/meters.js - VERSION CORRIGÉE
import api from './config';

const MeterService = {
  // Récupérer tous les compteurs avec leurs dernières lectures
  getAllMeters: async () => {
    try {
      // 1. Récupérer tous les compteurs
      const metersResponse = await api.get('/meters');
      // Adapter selon la structure de votre réponse
      const meters = metersResponse.data?.data || metersResponse.data || [];
      
      console.log(`📊 ${meters.length} compteurs trouvés`);
      
      // 2. Pour chaque compteur, récupérer ses 5 dernières lectures
      const metersWithReadings = await Promise.all(
        meters.map(async (meter) => {
          try {
            // Utiliser l'endpoint qui fonctionne (testé avec Postman)
            const readingsResponse = await api.get(`/meters/${meter.id}/readings?page=0&size=5`);
            
            // Adapter selon la structure de votre réponse
            const readingsData = readingsResponse.data?.data || readingsResponse.data;
            const readings = readingsData?.content || [];
            
            return {
              ...meter,
              readings: readings
            };
          } catch (error) {
            // Silencieux - pas de lecture disponible
            return {
              ...meter,
              readings: []
            };
          }
        })
      );
      
      return { data: metersWithReadings };
    } catch (error) {
      console.error('❌ Erreur chargement compteurs:', error);
      throw error.response?.data || error.message;
    }
  },

  // Récupérer un compteur par ID avec ses lectures
  getMeterById: async (id) => {
    try {
      const response = await api.get(`/meters/${id}`);
      const meter = response.data?.data || response.data;
      
      // Récupérer les dernières lectures
      try {
        const readingsResponse = await api.get(`/meters/${id}/readings?page=0&size=20`);
        const readingsData = readingsResponse.data?.data || readingsResponse.data;
        
        return {
          data: {
            ...meter,
            readings: readingsData?.content || []
          }
        };
      } catch (error) {
        return {
          data: {
            ...meter,
            readings: []
          }
        };
      }
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer les compteurs par zone
  getMetersByZone: async (zone) => {
    try {
      const response = await api.get(`/meters/zone/${zone}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer les relevés d'un compteur
  getMeterReadings: async (meterId, page = 0, size = 100) => {
    try {
      const response = await api.get(`/meters/${meterId}/readings`, {
        params: { page, size }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer le dernier relevé d'un compteur
  getLatestMeterReading: async (meterId) => {
    try {
      const response = await api.get(`/meters/${meterId}/readings?page=0&size=1`);
      const data = response.data?.data || response.data;
      if (data && data.content && data.content.length > 0) {
        return { data: data.content[0] };
      }
      return { data: null };
    } catch (error) {
      return { data: null };
    }
  },

  // Récupérer l'historique des relevés entre deux dates
  getMeterReadingsHistory: async (meterId, from, to) => {
    try {
      const response = await api.get(`/meters/${meterId}/readings/history`, {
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

export default MeterService;