import apiClient from './apiClient';

export const journeyService = {
  async list() {
    return (await apiClient.get('/journey/')).data.events;
  },
};

export default journeyService;
