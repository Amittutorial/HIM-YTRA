import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  createChat,
  deleteAllChats,
  deleteChat,
  getChat,
  listChats,
  sendChatMessage,
  streamChatMessage,
  updateChat
} from '../controllers/chatController.js';
import { authenticateChatAccess } from '../middleware/auth.js';

const router = Router();

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 45,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Rate limit exceeded. Please pause briefly before sending more messages.', code: 'RATE_LIMIT' }
});

router.use(authenticateChatAccess);

router.post('/chat', chatLimiter, sendChatMessage);
router.post('/chat/stream', chatLimiter, streamChatMessage);

router.get('/chats', listChats);
router.post('/chats', createChat);
router.delete('/chats', deleteAllChats);
router.get('/chats/:id', getChat);
router.put('/chats/:id', updateChat);
router.delete('/chats/:id', deleteChat);

export default router;
