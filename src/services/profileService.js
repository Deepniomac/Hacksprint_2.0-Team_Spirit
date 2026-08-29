import apiClient from './apiClient';

export const profileService = {
  async get() {
    const { data } = await apiClient.get('/profile/');
    return data.profile || data;
  },

  async update(data) {
    const response = (await apiClient.patch('/profile/', data)).data;
    return response.profile || response;
  },
};

export default profileService;
