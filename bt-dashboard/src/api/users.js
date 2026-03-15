// src/api/users.js
import api from './config';

const UserService = {
  // Récupérer tous les utilisateurs
  // GET /api/v1/users
  getAllUsers: async () => {
    try {
      const response = await api.get('/users');
      return response.data; // Retourne ApiResponse<List<UserResponse>>
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer un utilisateur par ID
  // GET /api/v1/users/{id}
  getUserById: async (id) => {
    try {
      const response = await api.get(`/users/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer un utilisateur par username
  // GET /api/v1/users/username/{username}
  getUserByUsername: async (username) => {
    try {
      const response = await api.get(`/users/username/${username}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Récupérer les utilisateurs par rôle
  // GET /api/v1/users/role/{role}
  getUsersByRole: async (role) => {
    try {
      const response = await api.get(`/users/role/${role}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Mettre à jour le statut d'un utilisateur (actif/inactif)
  // PUT /api/v1/users/{id}/status?active={boolean}
  updateUserStatus: async (id, active) => {
    try {
      const response = await api.put(`/users/${id}/status?active=${active}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Mettre à jour le rôle d'un utilisateur
  // PUT /api/v1/users/{id}/role?role={role}
  updateUserRole: async (id, role) => {
    try {
      const response = await api.put(`/users/${id}/role?role=${role}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  // Supprimer un utilisateur
  // DELETE /api/v1/users/{id}
  deleteUser: async (id) => {
    try {
      const response = await api.delete(`/users/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  }
};

export default UserService;