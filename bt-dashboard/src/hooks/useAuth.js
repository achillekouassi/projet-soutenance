// src/hooks/useAuth.js
import { useState, useEffect, useCallback } from 'react';
import AuthService from '../api/auth';

export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Charger l'utilisateur depuis le localStorage au démarrage
    const currentUser = AuthService.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
    }
  }, []);

  const login = useCallback(async (credentials) => {
    setLoading(true);
    setError(null);
    try {
      const response = await AuthService.login(credentials);
      setUser(response.data.user);
      return response;
    } catch (err) {
      setError(err.message || 'Erreur de connexion');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (userData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await AuthService.register(userData);
      return response;
    } catch (err) {
      setError(err.message || "Erreur d'inscription");
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setLoading(true);
    try {
      await AuthService.logout();
      setUser(null);
    } catch (err) {
      setError(err.message || 'Erreur de déconnexion');
    } finally {
      setLoading(false);
    }
  }, []);

  const changePassword = useCallback(async (oldPassword, newPassword) => {
    setLoading(true);
    setError(null);
    try {
      const response = await AuthService.changePassword(oldPassword, newPassword);
      return response;
    } catch (err) {
      setError(err.message || 'Erreur de changement de mot de passe');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    user,
    loading,
    error,
    login,
    register,
    logout,
    changePassword,
    isAuthenticated: AuthService.isAuthenticated,
    hasRole: AuthService.hasRole,
    hasAnyRole: AuthService.hasAnyRole
  };
};