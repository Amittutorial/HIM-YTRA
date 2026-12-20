import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

const GUEST_ID_REGEX = /^[a-zA-Z0-9_-]{12,80}$/;

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  return header.slice(7).trim() || null;
}

async function verifyAndLoadUser(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Session expired. Please log in again.', 401, 'TOKEN_EXPIRED');
    }
    throw new AppError('Invalid authentication token.', 401, 'INVALID_TOKEN');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError('Account no longer exists.', 401, 'USER_NOT_FOUND');
  }
  return user;
}

/**
 * Strictly requires a valid JWT Bearer token. Used on protected account routes.
 */
export async function requireAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError('Authentication required. Please log in.', 401, 'UNAUTHORIZED');
    }
    req.user = await verifyAndLoadUser(token);
    req.isGuest = false;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Enforces access for chat routes: validates Bearer token when present,
 * or verifies configured guest session when ALLOW_GUEST_MODE=true.
 */
export async function authenticateChatAccess(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (token) {
      req.user = await verifyAndLoadUser(token);
      req.isGuest = false;
      return next();
    }

    if (!env.allowGuestMode) {
      throw new AppError('Authentication required. Guest mode is disabled.', 401, 'UNAUTHORIZED');
    }

    const guestId = req.headers['x-guest-id'];
    if (typeof guestId !== 'string' || !GUEST_ID_REGEX.test(guestId.trim())) {
      throw new AppError('Valid session or x-guest-id header is required.', 401, 'MISSING_SESSION');
    }

    req.guestSessionId = guestId.trim();
    req.isGuest = true;
    next();
  } catch (err) {
    next(err);
  }
}

export function signAuthToken(userId) {
  return jwt.sign({ sub: userId.toString() }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn
  });
}
