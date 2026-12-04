import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { AdsProvider } from './components/Ads.jsx';
import DashboardShell from './components/DashboardShell.jsx';
import LandingPage from './pages/LandingPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import HomePage from './pages/HomePage.jsx';
import ServersPage from './pages/ServersPage.jsx';
import CreateServerPage from './pages/CreateServerPage.jsx';
import { CredentialsPage, SupportPage, CrashHelperPage } from './pages/HostingPages.jsx';
import { WalletPage, AfkPage, ShortLinksPage, ReferralsPage, ChatEarnPage, StorePage } from './pages/EconomyPages.jsx';
import AdminPage from './pages/AdminPage.jsx';
import { TosPage, PolicyPage, StatusPage } from './pages/LegalPages.jsx';

function Protected({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="min-h-screen bg-[#090a0d] flex items-center justify-center text-sm text-zinc-400">Loading...</div>;
  }
  if (!user) return <Navigate to="/auth" replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return <DashboardShell>{children}</DashboardShell>;
}

export default function App() {
  return (
    <AuthProvider>
      <AdsProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/login" element={<Navigate to="/auth" replace />} />
          <Route path="/register" element={<Navigate to="/auth" replace />} />
          <Route path="/tos" element={<TosPage />} />
          <Route path="/policy" element={<PolicyPage />} />
          <Route path="/status" element={<StatusPage />} />

          <Route path="/dashboard" element={<Protected><HomePage /></Protected>} />
          <Route path="/servers" element={<Protected><ServersPage /></Protected>} />
          <Route path="/server/new" element={<Protected><CreateServerPage /></Protected>} />
          <Route path="/profile" element={<Protected><CredentialsPage /></Protected>} />
          <Route path="/tickets" element={<Protected><SupportPage /></Protected>} />
          <Route path="/crash-helper" element={<Protected><CrashHelperPage /></Protected>} />
          <Route path="/wallet" element={<Protected><WalletPage /></Protected>} />
          <Route path="/afk" element={<Protected><AfkPage /></Protected>} />
          <Route path="/shortlinks" element={<Protected><ShortLinksPage /></Protected>} />
          <Route path="/shortlinks/verify/:token" element={<Protected><ShortLinksPage /></Protected>} />
          <Route path="/referrals" element={<Protected><ReferralsPage /></Protected>} />
          <Route path="/chatearn" element={<Protected><ChatEarnPage /></Protected>} />
          <Route path="/store" element={<Protected><StorePage /></Protected>} />
          <Route path="/admin" element={<Protected adminOnly><AdminPage /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </AdsProvider>
    </AuthProvider>
  );
}
