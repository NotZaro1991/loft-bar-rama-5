import React, { Suspense, lazy, useEffect } from 'react';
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
import { HomePage } from './pages/HomePage';

// Code-split all secondary pages & admin modules so initial load only requests
// the active route instead of firing 100+ simultaneous module requests.
const MenuPage = lazy(() => import('./pages/MenuPage').then((m) => ({ default: m.MenuPage })));
const BudgetCalculatorPage = lazy(() =>
  import('./pages/BudgetCalculatorPage').then((m) => ({ default: m.BudgetCalculatorPage }))
);
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const GalleryPage = lazy(() =>
  import('./pages/GalleryPage').then((m) => ({ default: m.GalleryPage }))
);
const EventsPage = lazy(() =>
  import('./pages/EventsPage').then((m) => ({ default: m.EventsPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);

const CustomerLoginPage = lazy(() =>
  import('./pages/auth/CustomerLoginPage').then((m) => ({ default: m.CustomerLoginPage }))
);
const CustomerRegisterPage = lazy(() =>
  import('./pages/auth/CustomerRegisterPage').then((m) => ({ default: m.CustomerRegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);

const CustomerPortalLayout = lazy(() =>
  import('./pages/customer/CustomerPortalLayout').then((m) => ({
    default: m.CustomerPortalLayout,
  }))
);
const CustomerDashboardPage = lazy(() =>
  import('./pages/customer/CustomerDashboardPage').then((m) => ({
    default: m.CustomerDashboardPage,
  }))
);
const CustomerProfilePage = lazy(() =>
  import('./pages/customer/CustomerProfilePage').then((m) => ({
    default: m.CustomerProfilePage,
  }))
);
const CustomerHistoryPage = lazy(() =>
  import('./pages/customer/CustomerHistoryPage').then((m) => ({
    default: m.CustomerHistoryPage,
  }))
);

const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminLayout = lazy(() =>
  import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);

function RouteLoadingFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="h-9 w-9 rounded-full border-2 border-[#00F5FF]/30 border-t-[#00F5FF] animate-spin" />
        <p className="text-sm font-medium text-[#B7C0D4]">กำลังโหลดหน้าเว็บ...</p>
      </div>
    </div>
  );
}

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
                      <Suspense fallback={<RouteLoadingFallback />}>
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
                              <Route
                                index
                                element={<Navigate to="/customer/dashboard" replace />}
                              />
                              <Route path="dashboard" element={<CustomerDashboardPage />} />
                              <Route path="profile" element={<CustomerProfilePage />} />
                              <Route path="history" element={<CustomerHistoryPage />} />
                            </Route>

                            <Route path="*" element={<Navigate to="/" replace />} />
                          </Route>
                        </Routes>
                      </Suspense>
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
