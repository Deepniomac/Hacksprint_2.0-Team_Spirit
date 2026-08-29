import apiClient, { setAccessToken, tokenStorage } from './apiClient';

const mapProfileFromApi = (userData) => {
  const profile = userData?.profile || {};
  return {
    name: profile.name || '',
    age: profile.age || '',
    gender: profile.gender || '',
    village: profile.village || '',
    district: profile.district || '',
    phone: profile.phone || '',
    preferredLanguage: profile.preferredLanguage || 'en',
    bloodGroup: profile.bloodGroup || '',
    chronicConditions: profile.chronicConditions || '',
    allergies: profile.allergies || '',
    emergencyContact: profile.emergencyContact || {
      name: '',
      phone: '',
      relation: '',
    },
  };
};

export const authService = {
  async register({ name, email, phone, password, preferredLanguage }) {
    const { data } = await apiClient.post('/auth/register/', {
      name,
      email: email || '',
      phone: phone || '',
      password,
      preferredLanguage: preferredLanguage || 'en',
    });
    setAccessToken(data.access);
    tokenStorage.setRefreshToken(data.refresh);
    return {
      user: data.user,
      profile: mapProfileFromApi(data.user),
    };
  },

  async login({ email, phone, password }) {
    const { data } = await apiClient.post('/auth/login/', {
      email: email || '',
      phone: phone || '',
      password,
    });
    setAccessToken(data.access);
    tokenStorage.setRefreshToken(data.refresh);
    return {
      user: data.user,
      profile: mapProfileFromApi(data.user),
    };
  },

  async logout() {
    try {
      const refresh = tokenStorage.getRefreshToken();
      if (refresh) {
        await apiClient.post('/auth/logout/', { refresh });
      }
    } catch {
      // Clear local session even if the server call fails.
    }
    setAccessToken(null);
    tokenStorage.clear();
  },

  async refreshSession() {
    const refresh = tokenStorage.getRefreshToken();
    if (!refresh) {
      throw new Error('No refresh token');
    }
    const { data } = await apiClient.post('/auth/refresh/', { refresh });
    setAccessToken(data.access);
    if (data.refresh) {
      tokenStorage.setRefreshToken(data.refresh);
    }
    return data.access;
  },

  async me() {
    const { data } = await apiClient.get('/auth/me/');
    return {
      user: data,
      profile: mapProfileFromApi(data),
    };
  },

  async updateProfile(profileData) {
    const { data } = await apiClient.patch('/auth/me/', profileData);
    return mapProfileFromApi(data);
  },

  mapProfileFromApi,
};

export default authService;
