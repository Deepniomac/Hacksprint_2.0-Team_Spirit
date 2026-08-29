import apiClient from './apiClient';

export const remindersService = {
  async list() {
    const { data } = await apiClient.get('/reminders/');
    const today = new Date().toISOString().split('T')[0];
    return data.map((rem) => {
      if (rem.lastTakenDate !== today) {
        return { ...rem, isTaken: false, takenAt: null };
      }
      return rem;
    });
  },

  async create(reminderData) {
    const payload = {
      ...reminderData,
      notes: reminderData.instructions || reminderData.notes || '',
      frequency: reminderData.period || reminderData.frequency || '',
      isTaken: false,
    };
    const { data } = await apiClient.post('/reminders/', payload);
    return data;
  },

  async toggleTaken(id) {
    const { data } = await apiClient.patch(`/reminders/${id}/toggle-taken/`);
    return data;
  },

  async delete(id) {
    await apiClient.delete(`/reminders/${id}/`);
  },
};

export default remindersService;
