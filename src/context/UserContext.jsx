import React, { createContext, useContext, useState, useEffect } from 'react';
import storageService from '../services/storageService';

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [profile, setProfile] = useState(() => storageService.getProfile());
  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    storageService.saveProfile(profile);
  }, [profile]);

  const updateProfile = (updatedFields) => {
    setProfile(prev => {
      const updated = { ...prev, ...updatedFields };
      storageService.saveProfile(updated);
      return updated;
    });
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
