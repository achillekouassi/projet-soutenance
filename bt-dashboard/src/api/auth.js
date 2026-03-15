// src/api/auth.js
import api from './config';

const AuthService = {
  // Connexion
  login: async (credentials) => {
    try {
      const response = await api.post('/auth/login', credentials);
      const { data } = response.data;

      // Stocker les tokens
      if (data.access_token) {
        localStorage.setItem('access_token', data.access_token);
        localStorage.setItem('refresh_token', data.refresh_token);
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('roles', JSON.stringify(data.roles));
      }

      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Inscription (admin uniquement)
  register: async (userData) => {
    try {
      const response = await api.post('/auth/register', userData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Rafraîchir le token
  refreshToken: async () => {
    try {
      const refreshToken = localStorage.getItem('refresh_token');
      const response = await api.post('/auth/refresh', {}, {
        headers: {
          'Authorization': `Bearer ${refreshToken}`
        }
      });
      
      const { access_token } = response.data.data;
      localStorage.setItem('access_token', access_token);
      
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Déconnexion
  logout: async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      // Nettoyer le stockage local même si la requête échoue
      localStorage.clear();
    }
  },

  // Changer le mot de passe
  changePassword: async (oldPassword, newPassword) => {
    try {
      const response = await api.post('/auth/change-password', null, {
        params: {
          oldPassword,
          newPassword
        }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer l'utilisateur connecté
  getCurrentUser: () => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      return JSON.parse(userStr);
    }
    return null;
  },

  // Vérifier si l'utilisateur a un rôle spécifique
  hasRole: (role) => {
    const rolesStr = localStorage.getItem('roles');
    if (rolesStr) {
      const roles = JSON.parse(rolesStr);
      return roles.includes(role);
    }
    return false;
  },

  // Vérifier si l'utilisateur a au moins un des rôles
  hasAnyRole: (allowedRoles) => {
    const rolesStr = localStorage.getItem('roles');
    if (rolesStr) {
      const roles = JSON.parse(rolesStr);
      return allowedRoles.some(role => roles.includes(role));
    }
    return false;
  },

  // Vérifier si l'utilisateur est authentifié
  isAuthenticated: () => {
    return !!localStorage.getItem('access_token');
  }
};

export default AuthService;