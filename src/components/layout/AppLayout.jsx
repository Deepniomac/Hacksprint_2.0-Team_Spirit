import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import NavSidebar from './NavSidebar';
import BottomNav from './BottomNav';
import EmergencyButton from './EmergencyButton';
import DisclaimerBanner from '../common/DisclaimerBanner';
import { useUser } from '../../context/UserContext';
import { CheckCircle2, AlertCircle } from 'lucide-react';

export const AppLayout = () => {
  const location = useLocation();
  const { toastMessage } = useUser();

  // Certain pages like Landing or Emergency might manage their own banners
  const isEmergencyPage = location.pathname === '/emergency';
  const isLandingPage = location.pathname === '/';

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-800">
      {/* Desktop Persistent Sidebar */}
      {!isLandingPage && <NavSidebar />}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-8">
        {!isLandingPage && <Header />}

        {/* Global AI Healthcare Disclaimer Banner on relevant pages */}
        {!isLandingPage && !isEmergencyPage && (
          <DisclaimerBanner variant="banner" />
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>

        {/* Mobile Persistent Bottom Nav */}
        {!isLandingPage && <BottomNav />}

        {/* Global 1-Tap Floating Emergency Button (reachable from every screen) */}
        {!isEmergencyPage && !isLandingPage && <EmergencyButton variant="floating" />}

        {/* Global Toast Notifications */}
        {toastMessage && (
          <div className="fixed bottom-24 sm:bottom-8 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-bottom-4 duration-200">
            <div className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-sm font-semibold ${
              toastMessage.type === 'error'
                ? 'bg-red-900 text-white border-red-700'
                : 'bg-slate-900 text-white border-slate-700'
            }`}>
              {toastMessage.type === 'error' ? (
                <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              )}
              <span>{toastMessage.message}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AppLayout;

