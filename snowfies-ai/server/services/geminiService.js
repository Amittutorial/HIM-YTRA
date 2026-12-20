import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

const SYSTEM_INSTRUCTION_BASE = `You are SNOWFIES AI, a premium, helpful, and highly intelligent AI assistant.
Respond clearly, accurately, and naturally to the user's question in whatever language or style they use (including English, Hindi, Hinglish, or other languages).
For programming and technical questions (HTML, CSS, JavaScript, React, Node.js, Java, Python, C, SQL, debugging, architecture), provide accurate code in fenced Markdown code blocks with explicit language tags, concise explanations, and edge-case notes.
For mathematics and study questions, explain step-by-step using clean structure.
For writing, summaries, and translations, preserve tone, intent, and clarity.
Never fabricate outputs of tools you did not run or claim real-time external access you do not have.`;

let clientInstance = null;
let cachedApiKey = '';

function getGeminiClient() {
  if (!env.geminiApiKey) {
    throw new AppError(
      'GEMINI_API_KEY is not configured on the server. Add it to server/.env.',
      500,
      'MISSING_GEMINI_KEY'
    );
  }
  if (!clientInstance || cachedApiKey !== env.geminiApiKey) {
    clientInstance = new GoogleGenAI({ apiKey: env.geminiApiKey });
    cachedApiKey = env.geminiApiKey;
  }
  return clientInstance;
}

export function resolveSupportedModel(requestedModel) {
  const candidate = (requestedModel || '').trim();
  if (candidate && env.supportedModels.some((m) => m.id === candidate)) {
    return candidate;
  }
  return env.geminiModel;
}

function parseDataUrl(dataUrl) {
  const match = /^data:([^;]+);base64,(.+)$/s.exec(dataUrl || '');
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

function buildMessageParts(msg) {
  const parts = [];
  const textSections = [];

  if (msg.content?.trim()) {
    textSections.push(msg.content.trim());
  }

  for (const att of msg.attachments || []) {
    if (att.kind === 'image' && att.dataUrl) {
      const parsed = parseDataUrl(att.dataUrl);
      if (parsed) {
        parts.push({
          inlineData: {
            mimeType: parsed.mimeType,
            data: parsed.data
          }
        });
        continue;
      }
    }

    if (att.mimeType === 'application/pdf' && att.dataUrl) {
      const parsed = parseDataUrl(att.dataUrl);
      if (parsed) {
        parts.push({
          inlineData: {
            mimeType: parsed.mimeType,
            data: parsed.data
          }
        });
        continue;
      }
    }

    if (att.textContent) {
      textSections.push(`\n[Attached file: ${att.name}]\n\`\`\`\n${att.textContent.slice(0, 80000)}\n\`\`\``);
    } else if (att.name) {
      textSections.push(`[Attached file: ${att.name} (${att.mimeType}, ${att.size} bytes)]`);
    }
  }

  if (textSections.length > 0) {
    parts.unshift({ text: textSections.join('\n\n') });
  }

  if (parts.length === 0) {
    parts.push({ text: 'Please help with the attached content.' });
  }

  return parts;
}

function buildConversationContents(messages) {
  return messages
    .filter((m) => m.role === 'user' || m.role === 'assistant')
    .filter((m) => m.content?.trim() || (m.attachments && m.attachments.length > 0))
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: buildMessageParts(m)
    }));
}

function buildSystemInstruction(customInstructions) {
  const extra = customInstructions?.trim();
  if (!extra) return SYSTEM_INSTRUCTION_BASE;
  return `${SYSTEM_INSTRUCTION_BASE}\n\nUser preferences / instructions:\n${extra}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function normalizeGeminiError(err) {
  if (err instanceof AppError) return err;

  const status = err?.status || err?.statusCode || err?.response?.status || 500;
  const rawMessage = err?.message || 'Failed to communicate with Gemini AI';
  const lower = rawMessage.toLowerCase();

  if (status === 401 || status === 403 || lower.includes('api key') || lower.includes('permission denied')) {
    return new AppError(
      'Gemini API authentication failed. Please check GEMINI_API_KEY in server/.env.',
      401,
      'GEMINI_AUTH_ERROR'
    );
  }

  if (status === 429 || lower.includes('quota') || lower.includes('rate limit') || lower.includes('resource_exhausted')) {
    return new AppError(
      'Gemini API rate limit or quota reached. Please wait a moment and try again.',
      429,
      'GEMINI_RATE_LIMIT'
    );
  }

  if (status === 404 || lower.includes('not found') || lower.includes('not supported') || lower.includes('no longer available')) {
    return new AppError(
      'Selected Gemini model is unavailable. Try switching to Gemini 3.5 Flash-Lite in settings.',
      400,
      'GEMINI_MODEL_UNAVAILABLE'
    );
  }

  if (status >= 500 || lower.includes('overloaded') || lower.includes('unavailable') || lower.includes('fetch')) {
    return new AppError(
      'Gemini AI service is temporarily busy or unreachable. Please retry.',
      503,
      'GEMINI_SERVICE_UNAVAILABLE'
    );
  }

  return new AppError(rawMessage, status >= 400 && status < 600 ? status : 500, 'GEMINI_ERROR');
}

function isRetryableError(err) {
  const status = err?.status || err?.statusCode;
  const msg = (err?.message || '').toLowerCase();
  return (
    status === 429 ||
    status === 500 ||
    status === 503 ||
    msg.includes('resource_exhausted') ||
    msg.includes('unavailable') ||
    msg.includes('overloaded') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout')
  );
}

async function withRetry(fn, { maxRetries = 2, signal } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (signal?.aborted) {
      throw new AppError('Request cancelled by user.', 499, 'ABORTED');
    }
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt === maxRetries || !isRetryableError(err)) {
        throw normalizeGeminiError(err);
      }
      const delayMs = 700 * Math.pow(2, attempt);
      await sleep(delayMs);
    }
  }
  throw normalizeGeminiError(lastError);
}

/**
 * Generates a full non-streaming Gemini response for the given conversation messages.
 */
export async function generateGeminiReply({ messages, model, customInstructions, signal }) {
  const ai = getGeminiClient();
  const resolvedModel = resolveSupportedModel(model);
  const contents = buildConversationContents(messages);

  return withRetry(
    async () => {
      const response = await ai.models.generateContent({
        model: resolvedModel,
        contents,
        config: {
          systemInstruction: buildSystemInstruction(customInstructions),
          abortSignal: signal
        }
      });

      const text = response?.text || '';
      if (!text.trim()) {
        throw new AppError('Gemini returned an empty response. Try rephrasing your prompt.', 502, 'EMPTY_RESPONSE');
      }
      return { text, model: resolvedModel };
    },
    { signal }
  );
}

/**
 * Streams a Gemini response chunk-by-chunk, invoking onChunk(deltaText) as chunks arrive.
 */
export async function streamGeminiReply({ messages, model, customInstructions, signal, onChunk }) {
  const ai = getGeminiClient();
  const resolvedModel = resolveSupportedModel(model);
  const contents = buildConversationContents(messages);

  const stream = await withRetry(
    async () =>
      ai.models.generateContentStream({
        model: resolvedModel,
        contents,
        config: {
          systemInstruction: buildSystemInstruction(customInstructions),
          abortSignal: signal
        }
      }),
    { signal }
  );

  let fullText = '';
  try {
    for await (const chunk of stream) {
      if (signal?.aborted) break;
      const delta = chunk?.text || '';
      if (delta) {
        fullText += delta;
        await onChunk(delta);
      }
    }
  } catch (err) {
    if (signal?.aborted || err?.name === 'AbortError') {
      return { text: fullText, model: resolvedModel, stopped: true };
    }
    throw normalizeGeminiError(err);
  }

  return { text: fullText, model: resolvedModel, stopped: Boolean(signal?.aborted) };
}

/**
 * Produces a concise 3-6 word conversation title using fast fallback or Gemini flash-lite.
 */
export async function generateConversationTitle(firstUserMessage) {
  const cleaned = (firstUserMessage || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New Chat';

  const heuristicTitle = cleaned.length > 48 ? `${cleaned.slice(0, 45)}...` : cleaned;
  if (!env.geminiApiKey || cleaned.length <= 28) {
    return heuristicTitle;
  }

  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: env.geminiModel || 'gemini-3.5-flash-lite',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Generate a concise 3 to 6 word title (no quotes, no markdown, no punctuation at end) summarizing this message:\n\n${cleaned.slice(0, 500)}`
            }
          ]
        }
      ]
    });

    const candidate = (response?.text || '').replace(/["'*`#]/g, '').trim();
    if (candidate && candidate.length <= 90) {
      return candidate;
    }
  } catch {
    // Non-critical enhancement; silently fall back to heuristic title.
  }

  return heuristicTitle;
}
