import React from 'react';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ChatProvider } from './context/ChatContext.jsx';
import { ChatPage } from './pages/ChatPage.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { AuthModal } from './components/AuthModal.jsx';

function AppShell() {
  const { isAuthenticated, allowGuestMode, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-app)] snowfies-ambient-glow">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 via-blue-500 to-violet-500 animate-pulse" />
          <span className="text-xs font-medium text-zinc-400">Initializing SNOWFIES AI...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated && !allowGuestMode) {
    return <AuthPage />;
  }

  return (
    <>
      <ChatPage />
      <AuthModal />
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <ChatProvider>
            <AppShell />
          </ChatProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
