import storageService from './storageService';

const delay = (ms = 300) => new Promise(resolve => setTimeout(resolve, ms));

export const appointmentsService = {
  /**
   * List all stored appointments
   * // TODO: replace with backend API call: return axios.get('/api/appointments');
   */
  async list() {
    await delay(200);
    return storageService.getAppointments();
  },

  /**
   * Create a new appointment request
   * // TODO: replace with backend API call: return axios.post('/api/appointments', appointmentData);
   */
  async create(appointmentData) {
    await delay(400);
    return storageService.addAppointment(appointmentData);
  },

  /**
   * Cancel an appointment
   * // TODO: replace with backend API call: return axios.patch(`/api/appointments/${id}/cancel`);
   */
  async cancel(id) {
    await delay(250);
    storageService.cancelAppointment(id);
    return { success: true };
  }
};

export default appointmentsService;
