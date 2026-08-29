import apiClient from './apiClient';

export const appointmentsService = {
  async list() {
    const { data } = await apiClient.get('/appointments/');
    return data;
  },

  async create(appointmentData) {
    const payload = {
      ...appointmentData,
      status: appointmentData.status || 'Requested',
    };
    const { data } = await apiClient.post('/appointments/', payload);
    return data;
  },

  async cancel(id) {
    await apiClient.patch(`/appointments/${id}/`, { status: 'Cancelled' });
    return { success: true };
  },
};

export default appointmentsService;
