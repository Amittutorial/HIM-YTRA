import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FileJson,
  FileText,
  Menu,
  Moon,
  PanelLeftOpen,
  Settings,
  Sparkles,
  Sun,
  UserCheck
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useChat } from '../context/ChatContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function HeaderBar({ sidebarCollapsed, onToggleDesktopSidebar, onOpenMobileSidebar, onOpenSettings }) {
  const { theme, toggleTheme } = useTheme();
  const { models, selectedModel, setSelectedModel, activeChat, exportChat } = useChat();
  const { isAuthenticated, user, openAuthModal } = useAuth();

  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const modelRef = useRef(null);
  const exportRef = useRef(null);

  useEffect(() => {
    const closeMenus = (e) => {
      if (modelRef.current && !modelRef.current.contains(e.target)) setModelMenuOpen(false);
      if (exportRef.current && !exportRef.current.contains(e.target)) setExportMenuOpen(false);
    };
    document.addEventListener('mousedown', closeMenus);
    return () => document.removeEventListener('mousedown', closeMenus);
  }, []);

  const currentModel = models.find((m) => m.id === selectedModel) || models[0];

  return (
    <header className="h-14 shrink-0 px-3 sm:px-5 border-b border-zinc-200/80 dark:border-white/[0.07] bg-white/75 dark:bg-[#090a0f]/75 backdrop-blur-xl flex items-center justify-between gap-2 z-20">
      <div className="flex items-center gap-2 min-w-0">
        {/* Mobile Hamburger */}
        <button
          onClick={onOpenMobileSidebar}
          className="md:hidden p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-white/[0.08] transition cursor-pointer"
          aria-label="Open navigation sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Desktop Expand Sidebar Button (when collapsed) */}
        {sidebarCollapsed && (
          <button
            onClick={onToggleDesktopSidebar}
            className="hidden md:inline-flex p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-white/[0.08] transition cursor-pointer"
            title="Expand sidebar (Ctrl+B)"
            aria-label="Expand sidebar"
          >
            <PanelLeftOpen className="w-5 h-5" />
          </button>
        )}

        {/* Model Picker */}
        <div className="relative" ref={modelRef}>
          <button
            onClick={() => setModelMenuOpen((v) => !v)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-white/[0.05] hover:bg-zinc-200/70 dark:hover:bg-white/[0.09] border border-zinc-200 dark:border-white/[0.09] text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span className="truncate max-w-[140px] sm:max-w-none">{currentModel?.label || selectedModel}</span>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
          </button>

          {modelMenuOpen && (
            <div className="absolute left-0 mt-2 w-72 rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#141722] p-1.5 shadow-2xl z-40">
              {models.map((m) => {
                const selected = m.id === selectedModel;
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      setSelectedModel(m.id);
                      setModelMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl transition cursor-pointer flex items-start justify-between gap-2 ${
                      selected
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        : 'hover:bg-zinc-100 dark:hover:bg-white/[0.06] text-zinc-800 dark:text-zinc-200'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold flex items-center gap-2">
                        {m.label}
                        <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-blue-500/15 text-blue-500 dark:text-blue-300">
                          {m.badge}
                        </span>
                      </div>
                      {m.description && (
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
                          {m.description}
                        </p>
                      )}
                    </div>
                    {selected && <span className="w-2 h-2 rounded-full bg-emerald-400 mt-1.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Export Conversation Dropdown */}
        {activeChat?.messages?.length > 0 && (
          <div className="relative" ref={exportRef}>
            <button
              onClick={() => setExportMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.07] border border-zinc-200 dark:border-white/[0.08] transition cursor-pointer"
              title="Export conversation"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export</span>
            </button>

            {exportMenuOpen && (
              <div className="absolute right-0 mt-2 w-44 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#141722] p-1 shadow-2xl z-40">
                <button
                  onClick={() => {
                    exportChat('md');
                    setExportMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-emerald-400" />
                  Markdown (.md)
                </button>
                <button
                  onClick={() => {
                    exportChat('json');
                    setExportMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
                >
                  <FileJson className="w-3.5 h-3.5 text-blue-400" />
                  JSON (.json)
                </button>
              </div>
            )}
          </div>
        )}

        {/* Quick Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.07] border border-transparent hover:border-zinc-200 dark:hover:border-white/[0.08] transition cursor-pointer"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle color theme"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-500" />}
        </button>

        {/* Settings Quick Trigger */}
        <button
          onClick={onOpenSettings}
          className="p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.07] transition cursor-pointer hidden sm:inline-flex"
          title="Settings"
          aria-label="Open Settings"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Auth Pill */}
        {isAuthenticated ? (
          <div className="hidden sm:flex items-center gap-1.5 pl-2 pr-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-medium text-emerald-600 dark:text-emerald-300">
            <UserCheck className="w-3.5 h-3.5" />
            <span className="max-w-[90px] truncate">{user.name.split(' ')[0]}</span>
          </div>
        ) : (
          <button
            onClick={() => openAuthModal('login')}
            className="px-3 py-1.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition cursor-pointer"
          >
            Sign In
          </button>
        )}
      </div>
    </header>
  );
}
