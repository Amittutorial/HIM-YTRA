import { z } from 'zod';
import mongoose from 'mongoose';
import { AppError } from './errors.js';

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  guestSessionId: z.string().trim().max(80).optional()
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required').max(128),
  guestSessionId: z.string().trim().max(80).optional()
});

export const preferencesSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  theme: z.enum(['dark', 'light']).optional(),
  model: z.string().trim().min(2).max(80).optional(),
  streamResponses: z.boolean().optional(),
  enterToSend: z.boolean().optional(),
  customInstructions: z.string().max(1500).optional()
});

const attachmentInputSchema = z.object({
  name: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().min(1).max(120),
  size: z.number().nonnegative().max(12 * 1024 * 1024).optional().default(0),
  kind: z.enum(['image', 'text', 'file']).optional().default('file'),
  dataUrl: z.string().max(8 * 1024 * 1024).optional().default(''),
  textContent: z.string().max(300000).optional().default('')
});

export const chatRequestSchema = z
  .object({
    chatId: z.string().trim().optional().nullable(),
    message: z.string().max(60000).optional().default(''),
    model: z.string().trim().max(80).optional(),
    attachments: z.array(attachmentInputSchema).max(5).optional().default([]),
    regenerateFromMessageId: z.string().trim().optional().nullable(),
    customInstructions: z.string().max(1500).optional()
  })
  .refine(
    (data) => Boolean(data.regenerateFromMessageId || data.message.trim().length > 0 || data.attachments.length > 0),
    { message: 'Please enter a message or attach a file.' }
  );

export const createChatSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  model: z.string().trim().max(80).optional()
});

export const updateChatSchema = z
  .object({
    title: z.string().trim().min(1, 'Title cannot be empty').max(160).optional(),
    model: z.string().trim().max(80).optional(),
    messageId: z.string().trim().optional(),
    feedback: z.enum(['up', 'down']).nullable().optional()
  })
  .refine(
    (data) => data.title !== undefined || data.model !== undefined || (data.messageId && data.feedback !== undefined),
    { message: 'No valid update fields provided.' }
  );

export function validateObjectId(id, label = 'Chat ID') {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label}`, 400, 'INVALID_ID');
  }
}

export function buildOwnerFilter(req) {
  if (req.user) {
    return { userId: req.user._id };
  }
  if (req.guestSessionId) {
    return { userId: null, guestSessionId: req.guestSessionId };
  }
  throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
}

export function serializeChatSummary(chat) {
  const lastMsg = chat.messages?.length ? chat.messages[chat.messages.length - 1] : null;
  return {
    id: chat._id.toString(),
    title: chat.title,
    model: chat.model,
    messageCount: chat.messages?.length || 0,
    preview: lastMsg?.content?.slice(0, 100) || '',
    lastMessageAt: chat.lastMessageAt || chat.updatedAt,
    createdAt: chat.createdAt,
    updatedAt: chat.updatedAt
  };
}

export function serializeMessage(msg) {
  return {
    id: msg._id.toString(),
    role: msg.role,
    content: msg.content,
    attachments: (msg.attachments || []).map((att) => ({
      name: att.name,
      mimeType: att.mimeType,
      size: att.size,
      kind: att.kind,
      dataUrl: att.kind === 'image' ? att.dataUrl : ''
    })),
    feedback: msg.feedback ?? null,
    model: msg.model || '',
    stopped: Boolean(msg.stopped),
    createdAt: msg.createdAt
  };
}

export function serializeChatFull(chat) {
  return {
    ...serializeChatSummary(chat),
    messages: (chat.messages || []).map(serializeMessage)
  };
}
