const GUEST_ID_KEY = 'snowfies_guest_id';
const AUTH_TOKEN_KEY = 'snowfies_auth_token';

export function getGuestId() {
  let id = localStorage.getItem(GUEST_ID_KEY);
  if (!id || id.length < 12) {
    id = `guest_${crypto.randomUUID().replace(/-/g, '')}`;
    localStorage.setItem(GUEST_ID_KEY, id);
  }
  return id;
}

export function getAuthToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY) || '';
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  }
}

function buildHeaders(extraHeaders = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'x-guest-id': getGuestId(),
    ...extraHeaders
  };
  const token = getAuthToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: buildHeaders(options.headers || {})
  });

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    const error = new Error(data?.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.code = data?.code || 'REQUEST_FAILED';
    throw error;
  }

  return data;
}

export const api = {
  getHealth: () => requestJson('/api/health'),
  getModels: () => requestJson('/api/models'),

  // Auth endpoints
  signup: (payload) =>
    requestJson('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ ...payload, guestSessionId: getGuestId() })
    }),
  login: (payload) =>
    requestJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ ...payload, guestSessionId: getGuestId() })
    }),
  logout: () => requestJson('/api/auth/logout', { method: 'POST' }),
  getMe: () => requestJson('/api/auth/me'),
  updatePreferences: (payload) =>
    requestJson('/api/auth/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload)
    }),

  // Chat history CRUD
  getChats: (search = '') => {
    const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    return requestJson(`/api/chats${query}`);
  },
  getChat: (id) => requestJson(`/api/chats/${encodeURIComponent(id)}`),
  createChat: (payload = {}) =>
    requestJson('/api/chats', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  updateChat: (id, payload) =>
    requestJson(`/api/chats/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    }),
  deleteChat: (id) => requestJson(`/api/chats/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  deleteAllChats: () => requestJson('/api/chats', { method: 'DELETE' }),

  // Standard completion
  sendChat: (payload, signal) =>
    requestJson('/api/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
      signal
    }),

  // Real-time SSE streaming chat
  async streamChat(payload, { signal, onMeta, onChunk, onDone, onError }) {
    const response = await fetch('/api/chat/stream', {
      method: 'POST',
      headers: buildHeaders({ Accept: 'text/event-stream' }),
      body: JSON.stringify(payload),
      signal
    });

    if (!response.ok) {
      let errMsg = `Streaming failed (${response.status})`;
      try {
        const errData = await response.json();
        errMsg = errData?.error || errMsg;
      } catch {
        // ignore JSON parse failure
      }
      throw new Error(errMsg);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    const processBlock = (rawBlock) => {
      const lines = rawBlock.split('\n');
      let eventName = 'message';
      const dataLines = [];

      for (const line of lines) {
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataLines.push(line.slice(5).trim());
        }
      }

      if (dataLines.length === 0) return;
      const parsed = JSON.parse(dataLines.join('\n'));

      if (eventName === 'meta') onMeta?.(parsed);
      else if (eventName === 'chunk') onChunk?.(parsed.delta || '');
      else if (eventName === 'done') onDone?.(parsed);
      else if (eventName === 'error') {
        const err = new Error(parsed.error || 'Gemini streaming error');
        err.code = parsed.code;
        onError?.(err);
        throw err;
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');

      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() || '';
      for (const block of blocks) {
        if (block.trim()) {
          processBlock(block);
        }
      }
    }

    if (buffer.trim()) {
      processBlock(buffer);
    }
  }
};
