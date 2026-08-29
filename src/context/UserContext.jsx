import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import authService from '../services/authService';

const UserContext = createContext();

const EMPTY_PROFILE = {
  name: '',
  age: '',
  gender: '',
  village: '',
  district: '',
  phone: '',
  preferredLanguage: 'en',
  bloodGroup: '',
  chronicConditions: '',
  allergies: '',
  emergencyContact: {
    name: '',
    phone: '',
    relation: ''
  }
};

export const UserProvider = ({ children }) => {
  const { isAuthenticated, profile: authProfile } = useAuth();
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    if (isAuthenticated && authProfile) {
      setProfile(authProfile);
    } else if (!isAuthenticated) {
      setProfile(EMPTY_PROFILE);
    }
  }, [isAuthenticated, authProfile]);

  const updateProfile = async (updatedFields) => {
    const merged = {
      ...profile,
      ...updatedFields,
      emergencyContact: {
        ...profile.emergencyContact,
        ...(updatedFields.emergencyContact || {}),
      },
    };
    if (isAuthenticated) {
      const saved = await authService.updateProfile(merged);
      setProfile(saved);
      return saved;
    }
    setProfile(merged);
    return merged;
  };

  const showToast = (message, type = 'success') => {
    setToastMessage({ message, type, id: Date.now() });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  return (
    <UserContext.Provider value={{
      profile,
      updateProfile,
      toastMessage,
      showToast
    }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};

export default useUser;
