import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { SettingsModal } from './components/common/SettingsModal';
import { SOSModal } from './components/common/SOSModal';
import { ToastContainer } from './components/common/ToastContainer';
import { useAuthStore } from './store/authStore';

// Pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { TripPlannerPage } from './pages/TripPlannerPage';
import { LiveTravelPage } from './pages/LiveTravelPage';
import { ChatPage } from './pages/ChatPage';
import { NearbyDiscoveryPage } from './pages/NearbyDiscoveryPage';
import { WeatherPage } from './pages/WeatherPage';
import { RouteIntelligencePage } from './pages/RouteIntelligencePage';
import { BudgetPage } from './pages/BudgetPage';
import { SafetyPage } from './pages/SafetyPage';
import { MyTripsPage } from './pages/MyTripsPage';
import { TripDetailPage } from './pages/TripDetailPage';
import { AfterTravelPage } from './pages/AfterTravelPage';
import { ProfilePage } from './pages/ProfilePage';

const queryClient = new QueryClient();

export const App: React.FC = () => {
  const { loadUser } = useAuthStore();

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-[#F7F9FC] dark:bg-[#0A0F1D] text-[#10243A] dark:text-slate-100 transition-colors">
          <Navbar />
          
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/planner" element={<TripPlannerPage />} />
              <Route path="/live" element={<LiveTravelPage />} />
              <Route path="/chat" element={<ChatPage />} />
              <Route path="/explore" element={<NearbyDiscoveryPage />} />
              <Route path="/weather" element={<WeatherPage />} />
              <Route path="/routes" element={<RouteIntelligencePage />} />
              <Route path="/budget" element={<BudgetPage />} />
              <Route path="/safety" element={<SafetyPage />} />
              <Route path="/trips" element={<MyTripsPage />} />
              <Route path="/trips/:id" element={<TripDetailPage />} />
              <Route path="/memories" element={<AfterTravelPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          <Footer />

          {/* Global Modals & Notifications */}
          <SettingsModal />
          <SOSModal />
          <ToastContainer />
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
