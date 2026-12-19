import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { BackgroundMusicPlayer } from './components/audio/BackgroundMusicPlayer';
import { PublicLayout } from './components/layout/PublicLayout';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { AtmosphereProvider } from './context/AtmosphereContext';
import { AuthProvider } from './context/AuthContext';
import { CatalogProvider } from './context/CatalogContext';
import { CostingProvider } from './context/CostingContext';
import { LanguageProvider } from './context/LanguageContext';
import { SessionAuthProvider } from './context/SessionAuthContext';
import { SiteConfigProvider } from './context/SiteConfigContext';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { CustomerLoginPage } from './pages/auth/CustomerLoginPage';
import { CustomerRegisterPage } from './pages/auth/CustomerRegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { AboutPage } from './pages/AboutPage';
import { BudgetCalculatorPage } from './pages/BudgetCalculatorPage';
import { ContactPage } from './pages/ContactPage';
import { CustomerDashboardPage } from './pages/customer/CustomerDashboardPage';
import { CustomerHistoryPage } from './pages/customer/CustomerHistoryPage';
import { CustomerPortalLayout } from './pages/customer/CustomerPortalLayout';
import { CustomerProfilePage } from './pages/customer/CustomerProfilePage';
import { EventsPage } from './pages/EventsPage';
import { GalleryPage } from './pages/GalleryPage';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <SessionAuthProvider>
            <CatalogProvider>
              <CostingProvider>
                <SiteConfigProvider>
                  <AtmosphereProvider>
                    <BrowserRouter>
                    <ScrollToTop />
                    <Routes>
                      {/* Separate Admin Login & Protected Admin Area */}
                      <Route path="/admin/login" element={<AdminLoginPage />} />
                      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                      <Route path="/admin/*" element={<AdminLayout />} />

                      {/* Public Customer Website & Member Portal */}
                      <Route element={<PublicLayout />}>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/menu" element={<MenuPage />} />
                        <Route path="/budget" element={<BudgetCalculatorPage />} />
                        <Route path="/about" element={<AboutPage />} />
                        <Route path="/gallery" element={<GalleryPage />} />
                        <Route path="/events" element={<EventsPage />} />
                        <Route path="/contact" element={<ContactPage />} />

                        {/* Customer Authentication */}
                        <Route path="/login" element={<CustomerLoginPage />} />
                        <Route path="/register" element={<CustomerRegisterPage />} />
                        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                        {/* Customer Member Portal */}
                        <Route path="/customer" element={<CustomerPortalLayout />}>
                          <Route index element={<Navigate to="/customer/dashboard" replace />} />
                          <Route path="dashboard" element={<CustomerDashboardPage />} />
                          <Route path="profile" element={<CustomerProfilePage />} />
                          <Route path="history" element={<CustomerHistoryPage />} />
                        </Route>

                        <Route path="*" element={<Navigate to="/" replace />} />
                      </Route>
                    </Routes>
                    <BackgroundMusicPlayer />
                    </BrowserRouter>
                  </AtmosphereProvider>
                </SiteConfigProvider>
              </CostingProvider>
            </CatalogProvider>
          </SessionAuthProvider>
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
