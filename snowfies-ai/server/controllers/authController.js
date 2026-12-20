import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Chat } from '../models/Chat.js';
import { signAuthToken } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { loginSchema, preferencesSchema, signupSchema } from '../utils/validation.js';
import { resolveSupportedModel } from '../services/geminiService.js';

const BCRYPT_ROUNDS = 10;

async function syncGuestChatsToUser(guestSessionId, userId) {
  if (!guestSessionId || typeof guestSessionId !== 'string' || guestSessionId.length < 12) {
    return 0;
  }
  const result = await Chat.updateMany(
    { guestSessionId: guestSessionId.trim(), userId: null },
    { $set: { userId }, $unset: { guestSessionId: '' } }
  );
  return result.modifiedCount || 0;
}

export const signup = asyncHandler(async (req, res) => {
  const payload = signupSchema.parse(req.body);
  const existing = await User.findOne({ email: payload.email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(payload.password, BCRYPT_ROUNDS);
  const user = await User.create({
    name: payload.name,
    email: payload.email,
    passwordHash
  });

  const guestId = payload.guestSessionId || req.headers['x-guest-id'];
  const syncedChatsCount = await syncGuestChatsToUser(guestId, user._id);
  const token = signAuthToken(user._id);

  res.status(201).json({
    token,
    user: user.toSafeJSON(),
    syncedChatsCount
  });
});

export const login = asyncHandler(async (req, res) => {
  const payload = loginSchema.parse(req.body);
  const user = await User.findOne({ email: payload.email }).select('+passwordHash');

  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const isMatch = await bcrypt.compare(payload.password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const guestId = payload.guestSessionId || req.headers['x-guest-id'];
  const syncedChatsCount = await syncGuestChatsToUser(guestId, user._id);
  const token = signAuthToken(user._id);

  res.json({
    token,
    user: user.toSafeJSON(),
    syncedChatsCount
  });
});

export const logout = asyncHandler(async (_req, res) => {
  res.json({ message: 'Logged out successfully' });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

export const updatePreferences = asyncHandler(async (req, res) => {
  const updates = preferencesSchema.parse(req.body);

  if (updates.name !== undefined) {
    req.user.name = updates.name;
  }
  if (updates.theme !== undefined) {
    req.user.preferences.theme = updates.theme;
  }
  if (updates.model !== undefined) {
    req.user.preferences.model = resolveSupportedModel(updates.model);
  }
  if (updates.streamResponses !== undefined) {
    req.user.preferences.streamResponses = updates.streamResponses;
  }
  if (updates.enterToSend !== undefined) {
    req.user.preferences.enterToSend = updates.enterToSend;
  }
  if (updates.customInstructions !== undefined) {
    req.user.preferences.customInstructions = updates.customInstructions;
  }

  await req.user.save();
  res.json({ user: req.user.toSafeJSON() });
});
