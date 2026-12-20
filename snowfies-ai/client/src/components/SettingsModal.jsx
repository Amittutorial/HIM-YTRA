import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Cpu,
  LogIn,
  LogOut,
  Moon,
  Sliders,
  Sun,
  Trash2,
  User,
  X
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useChat } from '../context/ChatContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function SettingsModal({ open, onClose, onRequestClearAll }) {
  const { theme, setTheme } = useTheme();
  const { user, isAuthenticated, logout, updatePreferences, openAuthModal } = useAuth();
  const {
    models,
    selectedModel,
    setSelectedModel,
    streamResponses,
    setStreamResponses,
    enterToSend,
    setEnterToSend,
    customInstructions,
    setCustomInstructions
  } = useChat();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(user?.name || '');
  const [instructionsDraft, setInstructionsDraft] = useState(customInstructions);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDisplayName(user?.name || '');
    setInstructionsDraft(customInstructions);
  }, [user, customInstructions, open]);

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      setCustomInstructions(instructionsDraft);
      if (isAuthenticated) {
        await updatePreferences({
          name: displayName.trim() || user.name,
          theme,
          model: selectedModel,
          streamResponses,
          enterToSend,
          customInstructions: instructionsDraft
        });
      }
      showToast('Settings saved', 'success', 2000);
      onClose?.();
    } catch (err) {
      showToast(err.message || 'Failed to save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#11131c] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-display font-bold text-zinc-900 dark:text-white">
                    SNOWFIES AI Settings
                  </h2>
                  <p className="text-xs text-zinc-500">Appearance, Gemini model, chat behavior & account</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-xl text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
                aria-label="Close settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Theme Selection */}
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Theme Selection
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    className={`flex items-center gap-3 p-3.5 rounded-2xl border transition cursor-pointer ${
                      theme === 'dark'
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500 dark:text-emerald-300'
                        : 'border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <Moon className="w-4 h-4" />
                    <div className="text-left">
                      <div className="text-sm font-semibold">Obsidian Dark</div>
                      <div className="text-[11px] opacity-75">Default sleek charcoal</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    className={`flex items-center gap-3 p-3.5 rounded-2xl border transition cursor-pointer ${
                      theme === 'light'
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                        : 'border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <Sun className="w-4 h-4" />
                    <div className="text-left">
                      <div className="text-sm font-semibold">Frost Light</div>
                      <div className="text-[11px] opacity-75">Crisp high-contrast day</div>
                    </div>
                  </button>
                </div>
              </section>

              {/* AI Model Selection */}
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5" /> Gemini AI Model
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {models.map((m) => {
                    const active = selectedModel === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedModel(m.id)}
                        className={`text-left p-3 rounded-2xl border transition cursor-pointer ${
                          active
                            ? 'border-blue-500 bg-blue-500/10 text-zinc-900 dark:text-white'
                            : 'border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-white/[0.04] text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold">{m.label}</span>
                          {active && <Check className="w-3.5 h-3.5 text-blue-400" />}
                        </div>
                        <span className="text-[11px] text-zinc-500">{m.badge}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Chat Preferences */}
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Chat Preferences
                </h3>
                <div className="space-y-2.5 rounded-2xl border border-zinc-200 dark:border-white/10 p-4 bg-zinc-50 dark:bg-white/[0.02]">
                  <label className="flex items-center justify-between gap-4 cursor-pointer">
                    <div>
                      <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        Real-time Response Streaming
                      </div>
                      <div className="text-xs text-zinc-500">
                        Display Gemini tokens live as they are generated
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={streamResponses}
                      onChange={(e) => setStreamResponses(e.target.checked)}
                      className="w-4 h-4 accent-emerald-500 cursor-pointer"
                    />
                  </label>

                  <div className="border-t border-zinc-200 dark:border-white/[0.06] pt-2.5">
                    <label className="flex items-center justify-between gap-4 cursor-pointer">
                      <div>
                        <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          Press Enter to Send
                        </div>
                        <div className="text-xs text-zinc-500">
                          Use Shift+Enter for new line when enabled
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={enterToSend}
                        onChange={(e) => setEnterToSend(e.target.checked)}
                        className="w-4 h-4 accent-emerald-500 cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="border-t border-zinc-200 dark:border-white/[0.06] pt-3">
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                      Custom Instructions (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={instructionsDraft}
                      onChange={(e) => setInstructionsDraft(e.target.value)}
                      placeholder="e.g., Always explain in concise bullet points or reply in Hinglish..."
                      className="w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/70 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:border-emerald-500/50"
                    />
                  </div>
                </div>
              </section>

              {/* Account Information */}
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" /> Account Information
                </h3>
                {isAuthenticated ? (
                  <div className="rounded-2xl border border-zinc-200 dark:border-white/10 p-4 space-y-3 bg-zinc-50 dark:bg-white/[0.02]">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                          Display Name
                        </label>
                        <input
                          type="text"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          className="w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-zinc-900/70 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={user.email}
                          disabled
                          className="w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-white/[0.03] px-3 py-2 text-sm text-zinc-500 cursor-not-allowed"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-zinc-200 dark:border-white/10 p-4 flex items-center justify-between gap-4 bg-zinc-50 dark:bg-white/[0.02]">
                    <div>
                      <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        Guest Session Active
                      </div>
                      <div className="text-xs text-zinc-500">
                        Create an account or sign in to sync conversations across sessions.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose?.();
                        openAuthModal('login');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" /> Sign In
                    </button>
                  </div>
                )}
              </section>

              {/* Danger Zone */}
              <section className="pt-2 border-t border-zinc-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onRequestClearAll}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-xs font-semibold transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear All Chat History
                </button>

                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      onClose?.();
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-zinc-300 dark:border-white/15 hover:bg-zinc-100 dark:hover:bg-white/[0.06] text-zinc-700 dark:text-zinc-300 text-xs font-semibold transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Logout
                  </button>
                )}
              </section>
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 border-t border-zinc-200 dark:border-white/[0.08] flex items-center justify-end gap-2.5 bg-zinc-50 dark:bg-[#0d0f16]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveSettings}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 via-blue-500 to-violet-500 text-white text-xs font-semibold shadow-lg shadow-emerald-500/20 hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
