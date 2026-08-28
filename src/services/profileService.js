import storageService from './storageService';

const delay = (ms = 250) => new Promise(resolve => setTimeout(resolve, ms));

export const profileService = {
  /**
   * Get user profile from persistent storage
   */
  async get() {
    await delay(150);
    return storageService.getProfile();
  },

  /**
   * Save user profile changes
   */
  async update(data) {
    await delay(250);
    return storageService.saveProfile(data);
  }
};

export default profileService;
