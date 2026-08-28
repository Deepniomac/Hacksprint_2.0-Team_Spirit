import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { UserProvider } from './context/UserContext';
import AppLayout from './components/layout/AppLayout';

// Pages strictly aligned to official 9 features
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import AssistantPage from './pages/AssistantPage';
import FindCarePage from './pages/FindCarePage';
import FacilityDetailPage from './pages/FacilityDetailPage';
import AppointmentsPage from './pages/AppointmentsPage';
import NewAppointmentPage from './pages/NewAppointmentPage';
import RecordsPage from './pages/RecordsPage';
import RecordDetailPage from './pages/RecordDetailPage';
import RemindersPage from './pages/RemindersPage';
import EmergencyPage from './pages/EmergencyPage';
import ProfilePage from './pages/ProfilePage';

function App() {
  return (
    <LanguageProvider>
      <UserProvider>
        <BrowserRouter>
          <Routes>
            {/* Landing / Welcome Screen */}
            <Route path="/" element={<LandingPage />} />

            {/* App Layout Pages with persistent navigation */}
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/assistant" element={<AssistantPage />} />
              <Route path="/find-care" element={<FindCarePage />} />
              <Route path="/find-care/:id" element={<FacilityDetailPage />} />
              <Route path="/appointments" element={<AppointmentsPage />} />
              <Route path="/appointments/new" element={<NewAppointmentPage />} />
              <Route path="/records" element={<RecordsPage />} />
              <Route path="/records/:id" element={<RecordDetailPage />} />
              <Route path="/reminders" element={<RemindersPage />} />
              <Route path="/emergency" element={<EmergencyPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>

            {/* Catch-all fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </UserProvider>
    </LanguageProvider>
  );
}

export default App;
