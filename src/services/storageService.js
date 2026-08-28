/**
 * Storage Service: Unified persistent local storage for SwasthyaSetu AI
 * Strictly aligned with Problem Statement #2.
 * Starts with genuine empty states — zero fake/dummy/seeded records.
 */

const STORAGE_KEYS = {
  PROFILE: 'swasthya_profile_v3',
  RECORDS: 'swasthya_records_v3',
  APPOINTMENTS: 'swasthya_appointments_v3',
  REMINDERS: 'swasthya_reminders_v3'
};

// Clean initial empty profile (user enters real info in Profile)
const DEFAULT_PROFILE = {
  name: '',
  age: '',
  gender: '',
  village: '',
  district: '',
  phone: '',
  preferredLanguage: 'en',
  bloodGroup: '',
  chronicConditions: '',
  allergies: '',
  emergencyContact: {
    name: '',
    phone: '',
    relation: ''
  }
};

export const storageService = {
  // --- Profile ---
  getProfile() {
    const data = localStorage.getItem(STORAGE_KEYS.PROFILE);
    return data ? JSON.parse(data) : DEFAULT_PROFILE;
  },

  saveProfile(profile) {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
    return profile;
  },

  // --- Health Records (Empty by default) ---
  getRecords() {
    const data = localStorage.getItem(STORAGE_KEYS.RECORDS);
    return data ? JSON.parse(data) : [];
  },

  getRecordById(id) {
    const records = this.getRecords();
    return records.find(r => r.id === id);
  },

  saveRecords(records) {
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(records));
    return records;
  },

  addRecord(record) {
    const current = this.getRecords();
    const item = {
      ...record,
      id: record.id || `rep_${Date.now()}`,
      year: record.year || `${new Date().getFullYear()}`,
      date: record.date || new Date().toISOString().split('T')[0]
    };
    current.unshift(item);
    this.saveRecords(current);
    return item;
  },

  deleteRecord(id) {
    const current = this.getRecords().filter(r => r.id !== id);
    this.saveRecords(current);
    return current;
  },

  // --- Appointments (Empty by default) ---
  getAppointments() {
    const data = localStorage.getItem(STORAGE_KEYS.APPOINTMENTS);
    return data ? JSON.parse(data) : [];
  },

  saveAppointments(appointments) {
    localStorage.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(appointments));
    return appointments;
  },

  addAppointment(aptData) {
    const current = this.getAppointments();
    const tokenNumber = `TK-${Math.floor(100 + Math.random() * 900)}`;
    const newApt = {
      ...aptData,
      id: `apt_${Date.now()}`,
      status: aptData.status || 'Requested',
      tokenNumber: aptData.tokenNumber || tokenNumber,
      createdDate: new Date().toISOString().split('T')[0]
    };
    current.unshift(newApt);
    this.saveAppointments(current);
    return newApt;
  },

  cancelAppointment(id) {
    const current = this.getAppointments().map(a => {
      if (a.id === id) {
        return { ...a, status: 'Cancelled' };
      }
      return a;
    });
    this.saveAppointments(current);
    return current;
  },

  // --- Reminders (Empty by default) ---
  getReminders() {
    const data = localStorage.getItem(STORAGE_KEYS.REMINDERS);
    const today = new Date().toISOString().split('T')[0];
    let reminders = data ? JSON.parse(data) : [];

    // Reset daily taken status if date changed
    reminders = reminders.map(rem => {
      if (rem.lastTakenDate !== today) {
        return { ...rem, isTaken: false, takenAt: null };
      }
      return rem;
    });

    return reminders;
  },

  saveReminders(reminders) {
    localStorage.setItem(STORAGE_KEYS.REMINDERS, JSON.stringify(reminders));
    return reminders;
  },

  addReminder(reminderData) {
    const current = this.getReminders();
    const newRem = {
      ...reminderData,
      id: `rem_${Date.now()}`,
      isTaken: false,
      lastTakenDate: null,
      takenAt: null
    };
    current.push(newRem);
    this.saveReminders(current);
    return newRem;
  },

  toggleReminderTaken(id) {
    const today = new Date().toISOString().split('T')[0];
    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const current = this.getReminders().map(rem => {
      if (rem.id === id) {
        const nextState = !rem.isTaken;
        return {
          ...rem,
          isTaken: nextState,
          lastTakenDate: nextState ? today : null,
          takenAt: nextState ? timeNow : null
        };
      }
      return rem;
    });

    this.saveReminders(current);
    return current.find(r => r.id === id);
  },

  deleteReminder(id) {
    const current = this.getReminders().filter(r => r.id !== id);
    this.saveReminders(current);
    return current;
  }
};

export default storageService;
