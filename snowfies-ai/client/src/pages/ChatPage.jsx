import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowDown, RotateCcw } from 'lucide-react';
import { Sidebar } from '../components/Sidebar.jsx';
import { HeaderBar } from '../components/HeaderBar.jsx';
import { WelcomeScreen } from '../components/WelcomeScreen.jsx';
import { MessageBubble } from '../components/MessageBubble.jsx';
import { ChatInput } from '../components/ChatInput.jsx';
import { SettingsModal } from '../components/SettingsModal.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { useChat } from '../context/ChatContext.jsx';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts.js';

export function ChatPage() {
  const {
    activeChat,
    activeChatLoading,
    isGenerating,
    streamingMessageId,
    lastFailedRequest,
    startNewChat,
    sendMessage,
    regenerateResponse,
    retryLastFailed,
    deleteChat,
    deleteAllChats,
    setMessageFeedback
  } = useChat();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chatToDelete, setChatToDelete] = useState(null);
  const [confirmClearAllOpen, setConfirmClearAllOpen] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const searchInputRef = useRef(null);
  const composerInputRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const userScrolledUpRef = useRef(false);

  const scrollToBottom = useCallback((behavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior, block: 'end' });
    userScrolledUpRef.current = false;
    setShowScrollBottom(false);
  }, []);

  const messages = activeChat?.messages || [];

  useEffect(() => {
    if (!userScrolledUpRef.current) {
      scrollToBottom(isGenerating ? 'auto' : 'smooth');
    }
  }, [messages.length, messages[messages.length - 1]?.content, isGenerating, scrollToBottom]);

  const handleScroll = () => {
    const el = messagesContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const isNearBottom = distanceFromBottom < 120;
    userScrolledUpRef.current = !isNearBottom;
    setShowScrollBottom(!isNearBottom && messages.length > 0);
  };

  useKeyboardShortcuts({
    onNewChat: () => {
      startNewChat();
      composerInputRef.current?.focus();
    },
    onFocusSearch: () => {
      setSidebarCollapsed(false);
      setTimeout(() => searchInputRef.current?.focus(), 60);
    },
    onFocusInput: () => {
      composerInputRef.current?.focus();
    },
    onToggleSidebar: () => {
      setSidebarCollapsed((prev) => !prev);
    },
    onEscape: () => {
      setSettingsOpen(false);
      setChatToDelete(null);
      setConfirmClearAllOpen(false);
      setMobileSidebarOpen(false);
    }
  });

  const lastAssistantId = [...messages].reverse().find((m) => m.role === 'assistant')?.id;

  return (
    <div className="h-screen w-full flex overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)] snowfies-ambient-glow">
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        onOpenSettings={() => {
          setMobileSidebarOpen(false);
          setSettingsOpen(true);
        }}
        searchInputRef={searchInputRef}
        onRequestDeleteChat={(chat) => setChatToDelete(chat)}
      />

      <main className="flex-1 flex flex-col min-w-0 h-full relative">
        <HeaderBar
          sidebarCollapsed={sidebarCollapsed}
          onToggleDesktopSidebar={() => setSidebarCollapsed((v) => !v)}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        {/* Scrollable Message Viewport */}
        <div
          ref={messagesContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-3 sm:px-6 relative"
        >
          {activeChatLoading ? (
            <div className="max-w-3xl mx-auto py-10 space-y-6">
              {[1, 2, 3].map((idx) => (
                <div key={idx} className="space-y-2 animate-pulse">
                  <div className="h-4 w-28 rounded bg-zinc-300/60 dark:bg-white/[0.07]" />
                  <div className="h-16 w-full rounded-2xl bg-zinc-200/70 dark:bg-white/[0.05]" />
                </div>
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="min-h-full flex flex-col justify-center">
              <WelcomeScreen
                onPickPrompt={(prompt) => {
                  sendMessage({ text: prompt, attachments: [] });
                }}
              />
            </div>
          ) : (
            <div className="max-w-3xl mx-auto py-6 sm:py-8 space-y-7">
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isStreaming={isGenerating && msg.id === streamingMessageId}
                  isLastAssistant={msg.id === lastAssistantId}
                  onRegenerate={regenerateResponse}
                  onFeedback={(msgId, feedback) => setMessageFeedback(msgId, feedback)}
                />
              ))}

              {lastFailedRequest && (
                <div className="p-4 rounded-2xl border border-rose-500/35 bg-rose-500/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-xs sm:text-sm text-rose-500 dark:text-rose-200">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{lastFailedRequest.error || 'Could not reach Gemini AI.'}</span>
                  </div>
                  <button
                    onClick={retryLastFailed}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Retry
                  </button>
                </div>
              )}

              <div ref={messagesEndRef} className="h-2" />
            </div>
          )}
        </div>

        {/* Scroll To Bottom Floating Pill */}
        {showScrollBottom && (
          <div className="flex justify-center -mt-12 mb-2 z-20 pointer-events-none">
            <button
              onClick={() => scrollToBottom('smooth')}
              className="pointer-events-auto p-2.5 rounded-full border border-zinc-200 dark:border-white/15 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl shadow-lg text-zinc-700 dark:text-zinc-200 hover:scale-105 transition cursor-pointer"
              aria-label="Scroll to latest message"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
          </div>
        )}

        <ChatInput inputRef={composerInputRef} />
      </main>

      {/* Modals */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onRequestClearAll={() => setConfirmClearAllOpen(true)}
      />

      <ConfirmDialog
        open={Boolean(chatToDelete)}
        title="Delete Conversation?"
        description={`"${chatToDelete?.title || 'This chat'}" will be permanently deleted from your history.`}
        confirmLabel="Delete"
        onCancel={() => setChatToDelete(null)}
        onConfirm={async () => {
          const target = chatToDelete;
          setChatToDelete(null);
          if (target) await deleteChat(target.id);
        }}
      />

      <ConfirmDialog
        open={confirmClearAllOpen}
        title="Delete All Conversations?"
        description="This will permanently clear your entire chat history in MongoDB. This action cannot be undone."
        confirmLabel="Delete All History"
        onCancel={() => setConfirmClearAllOpen(false)}
        onConfirm={async () => {
          setConfirmClearAllOpen(false);
          setSettingsOpen(false);
          await deleteAllChats();
        }}
      />
    </div>
  );
}
