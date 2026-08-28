import storageService from './storageService';

const delay = (ms = 250) => new Promise(resolve => setTimeout(resolve, ms));

export const remindersService = {
  /**
   * List all stored medicine reminders
   * // TODO: replace with backend API call: return axios.get('/api/reminders');
   */
  async list() {
    await delay(150);
    return storageService.getReminders();
  },

  /**
   * Add a new medicine reminder
   * // TODO: replace with backend API call: return axios.post('/api/reminders', reminderData);
   */
  async create(reminderData) {
    await delay(250);
    return storageService.addReminder(reminderData);
  },

  /**
   * Toggle taken status for today
   * // TODO: replace with backend API call: return axios.patch(`/api/reminders/${id}/toggle-taken`);
   */
  async toggleTaken(id) {
    await delay(150);
    return storageService.toggleReminderTaken(id);
  },

  /**
   * Delete reminder
   * // TODO: replace with backend API call: return axios.delete(`/api/reminders/${id}`);
   */
  async delete(id) {
    await delay(200);
    return storageService.deleteReminder(id);
  }
};

export default remindersService;
