import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LanguageProvider } from './lib/i18n';
import { ThemeProvider } from './lib/theme';
import { SettingsProvider } from './lib/settings';
import { LayerProvider } from './lib/layers';
import { AuthProvider } from './contexts/AuthContext';
import { handleGoogleRedirect } from './lib/googleAuth';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import OfflineBanner from './components/OfflineBanner';
import LiveAlertWatcher from './components/LiveAlertWatcher';
import Landing from './pages/Landing';
import Alerts from './pages/Alerts';
import AlertDetail from './pages/AlertDetail';
import Report from './pages/Report';
import SubmitCase from './pages/SubmitCase';
import Community from './pages/Community';
import Settings from './pages/Settings';
import GlobalFeed from './pages/GlobalFeed';
import Analytics from './pages/Analytics';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Chat from './pages/Chat';
import About from './pages/About';
import Broadcast from './pages/Broadcast';
import Business from './pages/Business';
import Contact from './pages/Contact';
import Developers from './pages/Developers';
import Help from './pages/Help';
import MyTips from './pages/MyTips';
import News from './pages/News';
import Onboarding from './pages/Onboarding';
import Privacy from './pages/Privacy';
import PrivacyHub from './pages/PrivacyHub';
import Support from './pages/Support';
import Terms from './pages/Terms';
import Transparency from './pages/Transparency';
import Funding from './pages/Funding';
import Security from './pages/Security';

handleGoogleRedirect();

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function Shell() {
  const { pathname } = useLocation();
  // Full-screen immersive surfaces: no global chrome, they own their own headers.
  const bare = pathname.startsWith('/chat');

  if (bare) {
    return (
      <Routes>
        <Route path="/chat" element={<Chat />} />
      </Routes>
    );
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-ink font-body text-slate-300 antialiased">
      <div className="app-aurora" aria-hidden="true" />
      <Navbar />
      <OfflineBanner />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/alerts/:id" element={<AlertDetail />} />
          <Route path="/report" element={<Report />} />
          <Route path="/submit" element={<SubmitCase />} />
          <Route path="/community" element={<Community />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/news" element={<News />} />
          <Route path="/global" element={<GlobalFeed />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/about" element={<About />} />
          <Route path="/broadcast" element={<Broadcast />} />
          <Route path="/business" element={<Business />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/developers" element={<Developers />} />
          <Route path="/help" element={<Help />} />
          <Route path="/my-tips" element={<MyTips />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/privacy-hub" element={<PrivacyHub />} />
          <Route path="/support" element={<Support />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/transparency" element={<Transparency />} />
          <Route path="/funding" element={<Funding />} />
          <Route path="/security" element={<Security />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <LiveAlertWatcher />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <SettingsProvider>
          <LayerProvider>
            <AuthProvider>
              <BrowserRouter>
                <ScrollTop />
                <Shell />
              </BrowserRouter>
            </AuthProvider>
          </LayerProvider>
        </SettingsProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
