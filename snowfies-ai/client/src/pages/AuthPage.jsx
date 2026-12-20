import React from 'react';
import { AuthForm } from '../components/AuthModal.jsx';

export function AuthPage() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 snowfies-ambient-glow bg-[var(--bg-app)]">
      <AuthForm initialMode="login" allowClose={false} />
    </div>
  );
}
