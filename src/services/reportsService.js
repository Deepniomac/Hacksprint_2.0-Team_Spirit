import apiClient from './apiClient';

const categoryLabels = {
  bloodTest: 'Blood Test',
  prescription: 'Prescription',
  consultation: 'Consultation',
  imaging: 'Imaging',
};

const normalizeRecord = (record) => ({
  ...record,
  categoryLabel: record.categoryLabel || categoryLabels[record.category] || record.category,
  extractedBiomarkers: (record.extractedBiomarkers || []).map((biomarker) => ({
    ...biomarker,
    parameter: biomarker.parameter || biomarker.name,
    referenceRange: biomarker.referenceRange || biomarker.reference_range || '',
  })),
});

export const reportsService = {
  async list() { return (await apiClient.get('/records/')).data.map(normalizeRecord); },
  async getById(id) { return normalizeRecord((await apiClient.get(`/records/${id}/`)).data); },
  async upload(file, language = 'en') { const form = new FormData(); form.append('file', file); form.append('title', file.name.replace(/\.[^/.]+$/, '') || 'Clinical record'); form.append('category', 'bloodTest'); form.append('language', language); return (await apiClient.post('/records/', form)).data; },
  async createManual(data) { return (await apiClient.post('/records/', data)).data; },
  async voiceSummary(id, language) { return (await apiClient.post(`/records/${id}/voice-summary/`, { language })).data; },
  async reprocess(id) { return normalizeRecord((await apiClient.post(`/records/${id}/reprocess/`)).data); },
  async delete(id) { await apiClient.delete(`/records/${id}/`); },
  async getTrends(id) { return (await apiClient.get(`/records/${id}/trend/`)).data; },
  async doctorSummary(id, preferredLanguage = 'en') { return (await apiClient.get(`/records/${id}/doctor-summary/`, { params: { preferred_language: preferredLanguage } })).data; },
};
export default reportsService;
