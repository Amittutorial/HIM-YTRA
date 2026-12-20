import { ZodError } from 'zod';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route ${req.method} ${req.originalUrl} not found`,
    code: 'NOT_FOUND'
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    return res.status(400).json({
      error: firstIssue?.message || 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message
      }))
    });
  }

  if (err?.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      error: `An account with that ${duplicateField} already exists.`,
      code: 'DUPLICATE_KEY'
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      error: 'Invalid resource identifier.',
      code: 'INVALID_ID'
    });
  }

  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Payload is too large. Please keep attachments under 10 MB.',
      code: 'PAYLOAD_TOO_LARGE'
    });
  }

  const statusCode = err?.statusCode || 500;
  const code = err?.code || 'INTERNAL_ERROR';
  const message =
    err?.isOperational || env.nodeEnv !== 'production'
      ? err.message || 'An unexpected error occurred'
      : 'An internal server error occurred';

  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  return res.status(statusCode).json({
    error: message,
    code,
    ...(err?.details ? { details: err.details } : {})
  });
}
