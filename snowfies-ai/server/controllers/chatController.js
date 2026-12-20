import { Chat } from '../models/Chat.js';
import {
  generateConversationTitle,
  generateGeminiReply,
  resolveSupportedModel,
  streamGeminiReply
} from '../services/geminiService.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import {
  buildOwnerFilter,
  chatRequestSchema,
  createChatSchema,
  serializeChatFull,
  serializeChatSummary,
  updateChatSchema,
  validateObjectId
} from '../utils/validation.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function findOwnedChat(req, chatId) {
  validateObjectId(chatId, 'Chat ID');
  const ownerFilter = buildOwnerFilter(req);
  const chat = await Chat.findOne({ _id: chatId, ...ownerFilter });
  if (!chat) {
    throw new AppError('Conversation not found.', 404, 'CHAT_NOT_FOUND');
  }
  return chat;
}

/**
 * Loads or creates the target Chat document and applies either a new user prompt
 * or truncates history when regenerating a specific message.
 */
async function prepareChatContext(req, input) {
  const ownerFilter = buildOwnerFilter(req);
  const model = resolveSupportedModel(input.model || req.user?.preferences?.model);
  const customInstructions = input.customInstructions ?? req.user?.preferences?.customInstructions ?? '';

  let chat;
  let isNewChat = false;

  if (input.chatId) {
    chat = await findOwnedChat(req, input.chatId);
  } else {
    isNewChat = true;
    chat = new Chat({
      ...ownerFilter,
      title: 'New Chat',
      model,
      messages: []
    });
  }

  chat.model = model;

  if (input.regenerateFromMessageId) {
    const idx = chat.messages.findIndex((m) => m._id.toString() === input.regenerateFromMessageId);
    if (idx === -1) {
      throw new AppError('Target message not found in conversation.', 404, 'MESSAGE_NOT_FOUND');
    }

    const target = chat.messages[idx];
    // Keep messages up through the triggering user message before the assistant reply.
    const cutoffIndex = target.role === 'assistant' ? idx : idx + 1;
    if (cutoffIndex <= 0) {
      throw new AppError('No preceding prompt found to regenerate.', 400, 'INVALID_REGENERATE');
    }
    chat.messages = chat.messages.slice(0, cutoffIndex);
  } else {
    chat.messages.push({
      role: 'user',
      content: input.message.trim(),
      attachments: input.attachments,
      model
    });
  }

  const firstUserMsg = chat.messages.find((m) => m.role === 'user');
  if (isNewChat || chat.title === 'New Chat') {
    const seedText = firstUserMsg?.content || firstUserMsg?.attachments?.[0]?.name || 'New Chat';
    chat.title = await generateConversationTitle(seedText);
  }

  chat.lastMessageAt = new Date();
  await chat.save();

  return { chat, model, customInstructions };
}

export const listChats = asyncHandler(async (req, res) => {
  const ownerFilter = buildOwnerFilter(req);
  const search = (req.query.search || '').toString().trim();

  const query = { ...ownerFilter };
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    query.$or = [{ title: regex }, { 'messages.content': regex }];
  }

  const chats = await Chat.find(query).sort({ lastMessageAt: -1 }).limit(100);
  res.json({ chats: chats.map(serializeChatSummary) });
});

export const getChat = asyncHandler(async (req, res) => {
  const chat = await findOwnedChat(req, req.params.id);
  res.json({ chat: serializeChatFull(chat) });
});

export const createChat = asyncHandler(async (req, res) => {
  const payload = createChatSchema.parse(req.body || {});
  const ownerFilter = buildOwnerFilter(req);
  const model = resolveSupportedModel(payload.model || req.user?.preferences?.model);

  const chat = await Chat.create({
    ...ownerFilter,
    title: payload.title || 'New Chat',
    model,
    messages: []
  });

  res.status(201).json({ chat: serializeChatFull(chat) });
});

export const updateChat = asyncHandler(async (req, res) => {
  const payload = updateChatSchema.parse(req.body);
  const chat = await findOwnedChat(req, req.params.id);

  if (payload.title !== undefined) {
    chat.title = payload.title;
  }
  if (payload.model !== undefined) {
    chat.model = resolveSupportedModel(payload.model);
  }
  if (payload.messageId !== undefined && payload.feedback !== undefined) {
    const msg = chat.messages.id(payload.messageId);
    if (!msg) {
      throw new AppError('Message not found in this chat.', 404, 'MESSAGE_NOT_FOUND');
    }
    msg.feedback = payload.feedback;
  }

  await chat.save();
  res.json({ chat: serializeChatFull(chat) });
});

export const deleteChat = asyncHandler(async (req, res) => {
  validateObjectId(req.params.id, 'Chat ID');
  const ownerFilter = buildOwnerFilter(req);
  const deleted = await Chat.findOneAndDelete({ _id: req.params.id, ...ownerFilter });
  if (!deleted) {
    throw new AppError('Conversation not found.', 404, 'CHAT_NOT_FOUND');
  }
  res.json({ deletedId: req.params.id });
});

export const deleteAllChats = asyncHandler(async (req, res) => {
  const ownerFilter = buildOwnerFilter(req);
  const result = await Chat.deleteMany(ownerFilter);
  res.json({ deletedCount: result.deletedCount || 0 });
});

export const sendChatMessage = asyncHandler(async (req, res) => {
  const input = chatRequestSchema.parse(req.body);
  const abortController = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) abortController.abort();
  });

  const { chat, model, customInstructions } = await prepareChatContext(req, input);

  const reply = await generateGeminiReply({
    messages: chat.messages,
    model,
    customInstructions,
    signal: abortController.signal
  });

  chat.messages.push({
    role: 'assistant',
    content: reply.text,
    model: reply.model
  });
  chat.lastMessageAt = new Date();
  await chat.save();

  res.json({
    chat: serializeChatFull(chat),
    reply: chat.messages[chat.messages.length - 1]
  });
});

export const streamChatMessage = async (req, res, next) => {
  const abortController = new AbortController();
  let clientDisconnected = false;
  res.on('close', () => {
    if (!res.writableEnded) {
      clientDisconnected = true;
      abortController.abort();
    }
  });

  let streamStarted = false;
  const writeEvent = (eventName, data) => {
    if (res.writableEnded || clientDisconnected) return;
    res.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const input = chatRequestSchema.parse(req.body);
    const { chat, model, customInstructions } = await prepareChatContext(req, input);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    streamStarted = true;

    writeEvent('meta', {
      chat: serializeChatSummary(chat),
      messages: serializeChatFull(chat).messages,
      model
    });

    const result = await streamGeminiReply({
      messages: chat.messages,
      model,
      customInstructions,
      signal: abortController.signal,
      onChunk: async (delta) => {
        writeEvent('chunk', { delta });
      }
    });

    const finalContent =
      result.text || (result.stopped ? '*Generation stopped by user.*' : 'No response text generated.');

    chat.messages.push({
      role: 'assistant',
      content: finalContent,
      model: result.model,
      stopped: Boolean(result.stopped)
    });
    chat.lastMessageAt = new Date();
    await chat.save();

    writeEvent('done', {
      chat: serializeChatFull(chat)
    });
    res.end();
  } catch (err) {
    if (!streamStarted) {
      return next(err);
    }
    const statusCode = err?.statusCode || 500;
    const message = err?.message || 'Streaming failed';
    writeEvent('error', {
      error: message,
      code: err?.code || 'STREAM_ERROR',
      statusCode
    });
    if (!res.writableEnded) {
      res.end();
    }
  }
};
