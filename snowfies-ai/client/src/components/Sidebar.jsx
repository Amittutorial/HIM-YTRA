import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  LogIn,
  LogOut,
  MessageSquare,
  PanelLeftClose,
  Pencil,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  User,
  X
} from 'lucide-react';
import { Logo } from './Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useChat } from '../context/ChatContext.jsx';

export function Sidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
  onToggleCollapse,
  onOpenSettings,
  searchInputRef,
  onRequestDeleteChat
}) {
  const { user, isAuthenticated, logout, openAuthModal } = useAuth();
  const {
    groupedChats,
    chatsLoading,
    activeChatId,
    searchQuery,
    setSearchQuery,
    startNewChat,
    selectChat,
    renameChat
  } = useChat();

  const [editingChatId, setEditingChatId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');

  const beginRename = (e, chat) => {
    e.stopPropagation();
    setEditingChatId(chat.id);
    setEditingTitle(chat.title);
  };

  const commitRename = async (chatId) => {
    if (editingTitle.trim()) {
      await renameChat(chatId, editingTitle);
    }
    setEditingChatId(null);
    setEditingTitle('');
  };

  const cancelRename = () => {
    setEditingChatId(null);
    setEditingTitle('');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full w-72 bg-zinc-50 dark:bg-[#0d0f16] border-r border-zinc-200 dark:border-white/[0.08] select-none">
      {/* Top branding + Collapse / Close */}
      <div className="p-3.5 flex items-center justify-between border-b border-zinc-200/80 dark:border-white/[0.06]">
        <button
          onClick={() => {
            startNewChat();
            onCloseMobile?.();
          }}
          className="cursor-pointer focus:outline-none"
          title="SNOWFIES AI — New Chat"
        >
          <Logo size="md" />
        </button>

        <button
          onClick={mobileOpen ? onCloseMobile : onToggleCollapse}
          className="p-2 rounded-xl text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-white/[0.07] transition cursor-pointer"
          title={mobileOpen ? 'Close sidebar' : 'Collapse sidebar (Ctrl+B)'}
          aria-label="Toggle sidebar"
        >
          {mobileOpen ? <X className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      {/* New Chat & Search */}
      <div className="p-3 space-y-2.5">
        <button
          onClick={() => {
            startNewChat();
            onCloseMobile?.();
          }}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500/15 via-blue-500/15 to-violet-500/15 hover:from-emerald-500/25 hover:via-blue-500/25 hover:to-violet-500/25 border border-emerald-500/30 text-sm font-semibold text-zinc-900 dark:text-zinc-100 transition group cursor-pointer shadow-sm"
        >
          <span className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-400 group-hover:rotate-90 transition-transform duration-200" />
            New Chat
          </span>
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 text-zinc-500 dark:text-zinc-400">
            Ctrl+Shift+O
          </kbd>
        </button>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations (Ctrl+K)"
            className="w-full pl-8 pr-7 py-2 rounded-xl text-xs bg-white dark:bg-white/[0.04] border border-zinc-200 dark:border-white/[0.08] text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-emerald-500/50 transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-white cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Conversation History List */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-3 space-y-4">
        {chatsLoading && groupedChats.length === 0 ? (
          <div className="px-2 py-6 space-y-2.5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-9 rounded-xl bg-zinc-200/70 dark:bg-white/[0.05] animate-pulse"
              />
            ))}
          </div>
        ) : groupedChats.length === 0 ? (
          <div className="px-3 py-8 text-center space-y-2">
            <div className="w-10 h-10 mx-auto rounded-2xl bg-zinc-200/60 dark:bg-white/[0.05] flex items-center justify-center text-zinc-400">
              <MessageSquare className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              {searchQuery ? 'No matching chats found' : 'No conversations yet'}
            </p>
            <p className="text-[11px] text-zinc-500">
              {searchQuery ? 'Try another keyword' : 'Ask SNOWFIES AI anything to get started'}
            </p>
          </div>
        ) : (
          groupedChats.map(([groupLabel, items]) => (
            <div key={groupLabel} className="space-y-1">
              <div className="px-2.5 pt-1 pb-0.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-500">
                {groupLabel}
              </div>

              {items.map((chat) => {
                const isActive = chat.id === activeChatId;
                const isEditing = chat.id === editingChatId;

                return (
                  <div
                    key={chat.id}
                    onClick={() => {
                      if (!isEditing) {
                        selectChat(chat.id);
                        onCloseMobile?.();
                      }
                    }}
                    className={`group relative flex items-center gap-2 px-2.5 py-2 rounded-xl text-sm transition cursor-pointer ${
                      isActive
                        ? 'bg-zinc-200/90 dark:bg-white/[0.1] text-zinc-950 dark:text-white font-medium'
                        : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/50 dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    <MessageSquare
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? 'text-emerald-500' : 'text-zinc-400 dark:text-zinc-500'
                      }`}
                    />

                    {isEditing ? (
                      <div
                        className="flex-1 flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="text"
                          autoFocus
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename(chat.id);
                            if (e.key === 'Escape') cancelRename();
                          }}
                          className="w-full bg-white dark:bg-zinc-900 border border-emerald-500/60 rounded-lg px-2 py-0.5 text-xs focus:outline-none"
                        />
                        <button
                          onClick={() => commitRename(chat.id)}
                          className="p-1 text-emerald-500 hover:text-emerald-400 cursor-pointer"
                          title="Save title"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={cancelRename}
                          className="p-1 text-zinc-400 hover:text-zinc-200 cursor-pointer"
                          title="Cancel"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="flex-1 truncate text-[13px]">{chat.title}</span>

                        <div
                          className={`flex items-center gap-0.5 ${
                            isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                          } transition-opacity`}
                        >
                          <button
                            onClick={(e) => beginRename(e, chat)}
                            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                            title="Rename chat"
                            aria-label="Rename conversation"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onRequestDeleteChat?.(chat);
                            }}
                            className="p-1 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            title="Delete chat"
                            aria-label="Delete conversation"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>

      {/* Bottom Profile & Settings Footer */}
      <div className="p-3 border-t border-zinc-200/80 dark:border-white/[0.06] space-y-2 bg-zinc-100/70 dark:bg-[#0b0d13]">
        {!isAuthenticated ? (
          <button
            onClick={() => openAuthModal('signup')}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-600/20 transition cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In / Sync Chats
          </button>
        ) : null}

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 via-blue-500 to-violet-500 flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-md">
              {isAuthenticated ? (
                user?.name?.charAt(0).toUpperCase() || <User className="w-4 h-4" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {isAuthenticated ? user.name : 'Guest Workspace'}
              </div>
              <div className="text-[11px] text-zinc-500 truncate">
                {isAuthenticated ? user.email : 'Local session active'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={onOpenSettings}
              className="p-2 rounded-xl text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/[0.08] transition cursor-pointer"
              title="Settings"
              aria-label="Open Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
            {isAuthenticated && (
              <button
                onClick={logout}
                className="p-2 rounded-xl text-zinc-500 hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                title="Logout"
                aria-label="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 288, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="hidden md:block shrink-0 overflow-hidden h-full"
          >
            {sidebarContent}
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="relative z-10 h-full"
            >
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
