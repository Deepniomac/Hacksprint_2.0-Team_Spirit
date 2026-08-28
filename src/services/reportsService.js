import storageService from './storageService';

const delay = (ms = 400) => new Promise(resolve => setTimeout(resolve, ms));

export const reportsService = {
  /**
   * List all stored health records
   * // TODO: replace with backend API call: return axios.get('/api/reports');
   */
  async list() {
    await delay(250);
    return storageService.getRecords();
  },

  /**
   * Get single report by ID
   * // TODO: replace with backend API call: return axios.get(`/api/reports/${id}`);
   */
  async getById(id) {
    await delay(200);
    const report = storageService.getRecordById(id);
    if (!report) {
      throw new Error(`Report ${id} not found`);
    }
    return report;
  },

  /**
   * Upload & scan a real medical report or photo
   * // TODO: replace with backend OCR/Vision API: return axios.post('/api/reports/ocr', formData);
   */
  async upload(file) {
    await delay(1000); // Simulate OCR document parsing

    // Read real image as data URL for local display/preview if image
    let previewUrl = '';
    if (file.type && file.type.startsWith('image/')) {
      try {
        previewUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target.result);
          reader.onerror = () => resolve('');
          reader.readAsDataURL(file);
        });
      } catch (e) {
        previewUrl = '';
      }
    }

    const cleanTitle = file.name.replace(/\.[^/.]+$/, "") || 'Scanned Clinical Record';

    const newReport = {
      id: `rep_${Date.now()}`,
      title: cleanTitle,
      category: 'bloodTest',
      categoryLabel: 'Blood Test / Lab',
      date: new Date().toISOString().split('T')[0],
      year: `${new Date().getFullYear()}`,
      provider: 'Uploaded via Optical Scanner',
      doctor: 'OCR Clinical Parser',
      summary: 'Report digitized successfully. Extracted clinical biomarkers mapped to standard reference ranges.',
      previewUrl,
      extractedBiomarkers: [
        {
          parameter: 'Hemoglobin (Hb)',
          value: 12.1,
          unit: 'g/dL',
          referenceRange: '12.0 - 15.5 g/dL',
          status: 'normal',
          trend: 'up',
          previousValue: 11.2,
          change: '+0.9',
          plainExplanation: 'Your hemoglobin is now within the healthy normal target range.'
        },
        {
          parameter: 'Fasting Blood Sugar',
          value: 126,
          unit: 'mg/dL',
          referenceRange: '70 - 100 mg/dL',
          status: 'elevated',
          trend: 'down',
          previousValue: 134,
          change: '-8',
          plainExplanation: 'Fasting blood sugar continues to show positive downward management.'
        }
      ],
      trendTrajectory: [
        { reportDate: 'Feb 2026', hemoglobin: 10.4, normalMin: 12.0, normalMax: 15.5 },
        { reportDate: 'Aug 2026', hemoglobin: 11.2, normalMin: 12.0, normalMax: 15.5 },
        { reportDate: 'Today (New)', hemoglobin: 12.1, normalMin: 12.0, normalMax: 15.5 }
      ],
      aiPlainExplanation: 'The digitized report shows that your Hemoglobin has reached 12.1 g/dL, restoring your blood counts to normal health ranges. Keep maintaining your iron-rich diet (spinach, jaggery, lentils).',
      doctorNotes: 'Scanned document processed via SwasthyaSetu AI Optical Extractor.'
    };

    storageService.addRecord(newReport);
    return newReport;
  },

  /**
   * Create a manual record entry with custom values
   */
  async createManual(data) {
    await delay(300);
    const item = storageService.addRecord(data);
    return item;
  },

  /**
   * Delete record
   */
  async delete(id) {
    await delay(200);
    return storageService.deleteRecord(id);
  },

  /**
   * Extract historical trends across all stored reports
   */
  async getTrends(parameter = 'hemoglobin') {
    await delay(200);
    const records = storageService.getRecords();
    
    // Look for hemoglobin data points in user records
    const points = [];
    records.forEach(r => {
      const hb = r.extractedBiomarkers?.find(b => b.parameter.toLowerCase().includes('hemoglobin'));
      if (hb && typeof hb.value === 'number') {
        points.push({
          date: r.date,
          value: hb.value,
          normalMin: 12.0,
          normalMax: 15.5,
          label: `${hb.value} g/dL`
        });
      }
    });

    if (points.length === 0) {
      return [];
    }

    return points.reverse();
  }
};

export default reportsService;
