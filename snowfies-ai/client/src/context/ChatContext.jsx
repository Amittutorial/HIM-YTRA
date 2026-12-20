import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const ChatContext = createContext(null);

const LOCAL_PREFS_KEY = 'snowfies_local_prefs';

function loadLocalPrefs() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_PREFS_KEY) || '{}');
  } catch {
    return {};
  }
}

export function groupChatsByDate(chats) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const startOf7Days = startOfToday - 7 * 24 * 60 * 60 * 1000;

  const groups = {
    Today: [],
    Yesterday: [],
    'Previous 7 Days': [],
    Older: []
  };

  for (const chat of chats) {
    const ts = new Date(chat.lastMessageAt || chat.updatedAt || chat.createdAt).getTime();
    if (ts >= startOfToday) groups.Today.push(chat);
    else if (ts >= startOfYesterday) groups.Yesterday.push(chat);
    else if (ts >= startOf7Days) groups['Previous 7 Days'].push(chat);
    else groups.Older.push(chat);
  }

  return Object.entries(groups).filter(([, items]) => items.length > 0);
}

export function ChatProvider({ children }) {
  const { user, loading: authLoading, allowGuestMode, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [models, setModels] = useState([
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', badge: 'Recommended' },
    { id: 'gemini-3-flash-preview', label: 'Gemini 3 Flash', badge: 'Deep Reasoning' },
    { id: 'gemini-flash-lite-latest', label: 'Gemini Flash-Lite Latest', badge: 'Ultra Fast' }
  ]);
  const [selectedModel, setSelectedModelState] = useState(
    () => loadLocalPrefs().model || 'gemini-3.5-flash-lite'
  );
  const [streamResponses, setStreamResponsesState] = useState(() => loadLocalPrefs().streamResponses ?? true);
  const [enterToSend, setEnterToSendState] = useState(() => loadLocalPrefs().enterToSend ?? true);
  const [customInstructions, setCustomInstructionsState] = useState(
    () => loadLocalPrefs().customInstructions || ''
  );

  const [chats, setChats] = useState([]);
  const [chatsLoading, setChatsLoading] = useState(false);
  const [activeChatId, setActiveChatId] = useState(null);
  const [activeChat, setActiveChat] = useState(null);
  const [activeChatLoading, setActiveChatLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState(null);
  const [lastFailedRequest, setLastFailedRequest] = useState(null);

  const abortControllerRef = useRef(null);

  // Persist local guest preferences cleanly
  const saveLocalPref = useCallback((patch) => {
    const next = { ...loadLocalPrefs(), ...patch };
    localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(next));
  }, []);

  // Sync preferences when user signs in
  useEffect(() => {
    if (user?.preferences) {
      if (user.preferences.model) setSelectedModelState(user.preferences.model);
      if (typeof user.preferences.streamResponses === 'boolean') {
        setStreamResponsesState(user.preferences.streamResponses);
      }
      if (typeof user.preferences.enterToSend === 'boolean') {
        setEnterToSendState(user.preferences.enterToSend);
      }
      if (typeof user.preferences.customInstructions === 'string') {
        setCustomInstructionsState(user.preferences.customInstructions);
      }
    }
  }, [user]);

  useEffect(() => {
    api
      .getModels()
      .then((data) => {
        if (Array.isArray(data.models) && data.models.length > 0) {
          setModels(data.models);
        }
        if (data.defaultModel && !loadLocalPrefs().model && !user?.preferences?.model) {
          setSelectedModelState(data.defaultModel);
        }
      })
      .catch(() => {
        // Fallback catalog already populated
      });
  }, [user]);

  const setSelectedModel = useCallback(
    (modelId) => {
      setSelectedModelState(modelId);
      saveLocalPref({ model: modelId });
    },
    [saveLocalPref]
  );

  const setStreamResponses = useCallback(
    (val) => {
      setStreamResponsesState(val);
      saveLocalPref({ streamResponses: val });
    },
    [saveLocalPref]
  );

  const setEnterToSend = useCallback(
    (val) => {
      setEnterToSendState(val);
      saveLocalPref({ enterToSend: val });
    },
    [saveLocalPref]
  );

  const setCustomInstructions = useCallback(
    (val) => {
      setCustomInstructionsState(val);
      saveLocalPref({ customInstructions: val });
    },
    [saveLocalPref]
  );

  const fetchChats = useCallback(
    async (query = searchQuery) => {
      if (authLoading) return;
      if (!user && !allowGuestMode) {
        setChats([]);
        return;
      }

      setChatsLoading(true);
      try {
        const data = await api.getChats(query);
        setChats(data.chats || []);
      } catch (err) {
        if (err.status !== 401) {
          showToast(err.message || 'Could not load chat history', 'error');
        }
      } finally {
        setChatsLoading(false);
      }
    },
    [authLoading, user, allowGuestMode, searchQuery, showToast]
  );

  useEffect(() => {
    const handle = setTimeout(() => {
      fetchChats(searchQuery);
    }, 180);
    return () => clearTimeout(handle);
  }, [searchQuery, user?.id, authLoading, fetchChats]);

  const startNewChat = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsGenerating(false);
    setStreamingMessageId(null);
    setLastFailedRequest(null);
    setActiveChatId(null);
    setActiveChat(null);
  }, []);

  const selectChat = useCallback(
    async (chatId) => {
      if (!chatId) return;
      if (isGenerating && chatId !== activeChatId) {
        abortControllerRef.current?.abort();
        setIsGenerating(false);
        setStreamingMessageId(null);
      }

      setActiveChatId(chatId);
      setActiveChatLoading(true);
      setLastFailedRequest(null);

      try {
        const data = await api.getChat(chatId);
        setActiveChat(data.chat);
        if (data.chat?.model) {
          setSelectedModelState(data.chat.model);
        }
      } catch (err) {
        showToast(err.message || 'Failed to open conversation', 'error');
      } finally {
        setActiveChatLoading(false);
      }
    },
    [isGenerating, activeChatId, showToast]
  );

  const upsertChatSummary = useCallback((summary) => {
    if (!summary?.id) return;
    setChats((prev) => {
      const rest = prev.filter((c) => c.id !== summary.id);
      return [summary, ...rest];
    });
  }, []);

  const stopGenerating = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const executeChatTurn = useCallback(
    async ({ text = '', attachments = [], regenerateFromMessageId = null }) => {
      if (!user && !allowGuestMode) {
        openAuthModal('login');
        return;
      }

      if (isGenerating) return;

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsGenerating(true);
      setLastFailedRequest(null);

      const tempUserMsgId = `temp_user_${Date.now()}`;
      const tempBotMsgId = `temp_bot_${Date.now()}`;
      setStreamingMessageId(tempBotMsgId);

      const prevSnapshot = activeChat ? { ...activeChat, messages: [...activeChat.messages] } : null;

      if (regenerateFromMessageId && activeChat) {
        const idx = activeChat.messages.findIndex((m) => m.id === regenerateFromMessageId);
        const cutoff = idx !== -1 ? (activeChat.messages[idx].role === 'assistant' ? idx : idx + 1) : activeChat.messages.length;
        setActiveChat((prev) => ({
          ...prev,
          messages: [
            ...prev.messages.slice(0, cutoff),
            {
              id: tempBotMsgId,
              role: 'assistant',
              content: '',
              model: selectedModel,
              createdAt: new Date().toISOString()
            }
          ]
        }));
      } else {
        const baseMessages = activeChat?.messages || [];
        setActiveChat({
          id: activeChatId || `temp_chat_${Date.now()}`,
          title: activeChat?.title || (text.trim().slice(0, 40) || 'New Chat'),
          model: selectedModel,
          messages: [
            ...baseMessages,
            {
              id: tempUserMsgId,
              role: 'user',
              content: text.trim(),
              attachments,
              createdAt: new Date().toISOString()
            },
            {
              id: tempBotMsgId,
              role: 'assistant',
              content: '',
              model: selectedModel,
              createdAt: new Date().toISOString()
            }
          ]
        });
      }

      const payload = {
        chatId: activeChatId || null,
        message: text,
        attachments,
        model: selectedModel,
        regenerateFromMessageId,
        customInstructions
      };

      try {
        let resolvedChatId = activeChatId;

        if (streamResponses) {
          await api.streamChat(payload, {
            signal: controller.signal,
            onMeta: (meta) => {
              if (meta?.chat?.id) {
                resolvedChatId = meta.chat.id;
                setActiveChatId(meta.chat.id);
                upsertChatSummary(meta.chat);
              }
              if (Array.isArray(meta?.messages)) {
                setActiveChat((prev) => ({
                  ...(prev || {}),
                  ...meta.chat,
                  messages: [
                    ...meta.messages,
                    {
                      id: tempBotMsgId,
                      role: 'assistant',
                      content: '',
                      model: meta.model || selectedModel,
                      createdAt: new Date().toISOString()
                    }
                  ]
                }));
              }
            },
            onChunk: (delta) => {
              setActiveChat((prev) => {
                if (!prev) return prev;
                const msgs = [...prev.messages];
                const lastIdx = msgs.length - 1;
                if (lastIdx >= 0 && msgs[lastIdx].id === tempBotMsgId) {
                  msgs[lastIdx] = {
                    ...msgs[lastIdx],
                    content: (msgs[lastIdx].content || '') + delta
                  };
                }
                return { ...prev, messages: msgs };
              });
            },
            onDone: (doneData) => {
              if (doneData?.chat) {
                setActiveChat(doneData.chat);
                setActiveChatId(doneData.chat.id);
                upsertChatSummary(doneData.chat);
              } else if (resolvedChatId) {
                fetchChats();
              }
            }
          });
        } else {
          const data = await api.sendChat(payload, controller.signal);
          resolvedChatId = data.chat.id;
          setActiveChat(data.chat);
          setActiveChatId(data.chat.id);
          upsertChatSummary(data.chat);
        }
      } catch (err) {
        if (err.name === 'AbortError') {
          showToast('Response generation stopped', 'info', 2200);
          const chatToReload = resolvedChatId || activeChatId;
          if (chatToReload) {
            // Pull saved partial reply from server after slight pause
            setTimeout(() => {
              api
                .getChat(chatToReload)
                .then((d) => {
                  setActiveChat(d.chat);
                  upsertChatSummary(d.chat);
                })
                .catch(() => {});
            }, 300);
          }
        } else {
          showToast(err.message || 'Failed to get response from Gemini', 'error', 5000);
          setLastFailedRequest({ text, attachments, regenerateFromMessageId, error: err.message });
          setActiveChat(prevSnapshot);
        }
      } finally {
        setIsGenerating(false);
        setStreamingMessageId(null);
        abortControllerRef.current = null;
      }
    },
    [
      user,
      allowGuestMode,
      openAuthModal,
      isGenerating,
      activeChat,
      activeChatId,
      selectedModel,
      customInstructions,
      streamResponses,
      upsertChatSummary,
      fetchChats,
      showToast
    ]
  );

  const sendMessage = useCallback(
    async ({ text, attachments }) => {
      return executeChatTurn({ text, attachments });
    },
    [executeChatTurn]
  );

  const regenerateResponse = useCallback(
    async (messageId) => {
      if (!activeChatId || !messageId) return;
      return executeChatTurn({ regenerateFromMessageId: messageId });
    },
    [activeChatId, executeChatTurn]
  );

  const retryLastFailed = useCallback(() => {
    if (!lastFailedRequest) return;
    const reqCopy = { ...lastFailedRequest };
    setLastFailedRequest(null);
    executeChatTurn(reqCopy);
  }, [lastFailedRequest, executeChatTurn]);

  const renameChat = useCallback(
    async (chatId, title) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      try {
        const data = await api.updateChat(chatId, { title: trimmed });
        setChats((prev) => prev.map((c) => (c.id === chatId ? { ...c, title: data.chat.title } : c)));
        if (activeChat?.id === chatId) {
          setActiveChat(data.chat);
        }
        showToast('Conversation renamed', 'success', 2000);
      } catch (err) {
        showToast(err.message || 'Failed to rename conversation', 'error');
      }
    },
    [activeChat, showToast]
  );

  const deleteChat = useCallback(
    async (chatId) => {
      try {
        await api.deleteChat(chatId);
        setChats((prev) => prev.filter((c) => c.id !== chatId));
        if (activeChatId === chatId) {
          setActiveChatId(null);
          setActiveChat(null);
        }
        showToast('Conversation deleted', 'info', 2200);
      } catch (err) {
        showToast(err.message || 'Failed to delete conversation', 'error');
      }
    },
    [activeChatId, showToast]
  );

  const deleteAllChats = useCallback(async () => {
    try {
      await api.deleteAllChats();
      setChats([]);
      setActiveChatId(null);
      setActiveChat(null);
      showToast('All conversations cleared', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to clear chat history', 'error');
    }
  }, [showToast]);

  const setMessageFeedback = useCallback(
    async (messageId, nextFeedback) => {
      if (!activeChatId || !messageId) return;
      setActiveChat((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          messages: prev.messages.map((m) => (m.id === messageId ? { ...m, feedback: nextFeedback } : m))
        };
      });

      try {
        await api.updateChat(activeChatId, { messageId, feedback: nextFeedback });
      } catch (err) {
        showToast(err.message || 'Failed to save feedback', 'error');
      }
    },
    [activeChatId, showToast]
  );

  const exportChat = useCallback(
    (format = 'md') => {
      if (!activeChat || !activeChat.messages?.length) {
        showToast('Start a conversation first before exporting', 'info');
        return;
      }

      const safeTitle = (activeChat.title || 'snowfies-chat').replace(/[^a-z0-9-_]+/gi, '_').slice(0, 50);
      let content = '';
      let mimeType = 'text/markdown';
      let ext = 'md';

      if (format === 'json') {
        content = JSON.stringify(activeChat, null, 2);
        mimeType = 'application/json';
        ext = 'json';
      } else {
        content = `# ${activeChat.title}\n\n_Exported from SNOWFIES AI (${activeChat.model})_\n\n---\n\n`;
        content += activeChat.messages
          .map((m) => `### ${m.role === 'user' ? 'You' : 'SNOWFIES AI'}\n\n${m.content}`)
          .join('\n\n---\n\n');
      }

      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${safeTitle}.${ext}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast(`Exported conversation as .${ext}`, 'success', 2500);
    },
    [activeChat, showToast]
  );

  const groupedChats = useMemo(() => groupChatsByDate(chats), [chats]);

  return (
    <ChatContext.Provider
      value={{
        models,
        selectedModel,
        setSelectedModel,
        streamResponses,
        setStreamResponses,
        enterToSend,
        setEnterToSend,
        customInstructions,
        setCustomInstructions,
        chats,
        groupedChats,
        chatsLoading,
        activeChatId,
        activeChat,
        activeChatLoading,
        searchQuery,
        setSearchQuery,
        isGenerating,
        streamingMessageId,
        lastFailedRequest,
        startNewChat,
        selectChat,
        sendMessage,
        regenerateResponse,
        retryLastFailed,
        stopGenerating,
        renameChat,
        deleteChat,
        deleteAllChats,
        setMessageFeedback,
        exportChat,
        refreshChats: fetchChats
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used within ChatProvider');
  return ctx;
}
