import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import authService from '../services/authService';
import { getAccessToken, setAccessToken, tokenStorage } from '../services/apiClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const applySession = useCallback((sessionUser, sessionProfile) => {
    setUser(sessionUser);
    setProfile(sessionProfile);
    setIsAuthenticated(true);
  }, []);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    tokenStorage.clear();
    setUser(null);
    setProfile(null);
    setIsAuthenticated(false);
  }, []);

  const bootstrap = useCallback(async () => {
    const refresh = tokenStorage.getRefreshToken();
    if (!refresh) {
      setIsLoading(false);
      return;
    }

    try {
      await authService.refreshSession();
      const { user: meUser, profile: meProfile } = await authService.me();
      applySession(meUser, meProfile);
    } catch {
      clearSession();
    } finally {
      setIsLoading(false);
    }
  }, [applySession, clearSession]);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    const handleForcedLogout = () => clearSession();
    window.addEventListener('auth:logout', handleForcedLogout);
    return () => window.removeEventListener('auth:logout', handleForcedLogout);
  }, [clearSession]);

  const login = async (credentials) => {
    const { user: loggedInUser, profile: loggedInProfile } = await authService.login(credentials);
    applySession(loggedInUser, loggedInProfile);
    return loggedInProfile;
  };

  const register = async (payload) => {
    const { user: newUser, profile: newProfile } = await authService.register(payload);
    applySession(newUser, newProfile);
    return newProfile;
  };

  const logout = async () => {
    await authService.logout();
    clearSession();
  };

  const refreshProfile = async () => {
    const { user: meUser, profile: meProfile } = await authService.me();
    applySession(meUser, meProfile);
    return meProfile;
  };

  const updateProfile = async (changes) => {
    const updated = await authService.updateProfile(changes);
    setProfile(updated);
    return updated;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAuthenticated,
        isLoading,
        login,
        logout,
        register,
        refreshProfile,
        updateProfile,
        getAccessToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default useAuth;
