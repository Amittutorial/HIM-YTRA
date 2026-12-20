import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(serverRoot, '.env') });
dotenv.config({ path: path.resolve(serverRoot, '..', '.env') });

const BASE_MODELS = [
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite',
    badge: 'Recommended',
    description: 'Fast, reliable everyday intelligence for coding, reasoning, study, and multilingual chat.',
    speed: 'Fast'
  },
  {
    id: 'gemini-3-flash-preview',
    label: 'Gemini 3 Flash',
    badge: 'Deep Reasoning',
    description: 'High-capability Gemini 3 Flash model for complex coding architecture and nuanced analysis.',
    speed: 'Balanced'
  },
  {
    id: 'gemini-flash-lite-latest',
    label: 'Gemini Flash-Lite Latest',
    badge: 'Ultra Fast',
    description: 'Tracks the newest Flash-Lite release for instant responses and summaries.',
    speed: 'Instant'
  },
  {
    id: 'gemini-flash-latest',
    label: 'Gemini Flash Latest',
    badge: 'Latest Alias',
    description: 'Tracks the newest full Flash release from Google Gemini.',
    speed: 'Adaptive'
  }
];

const configuredModel = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
const supportedModels = BASE_MODELS.some((m) => m.id === configuredModel)
  ? BASE_MODELS
  : [
      {
        id: configuredModel,
        label: configuredModel,
        badge: 'Configured Default',
        description: 'Model configured via GEMINI_MODEL environment variable.',
        speed: 'Adaptive'
      },
      ...BASE_MODELS
    ];

let resolvedJwtSecret = process.env.JWT_SECRET?.trim();
if (!resolvedJwtSecret) {
  resolvedJwtSecret = crypto.randomBytes(32).toString('hex');
  console.warn('[SNOWFIES AI] Warning: JWT_SECRET not set in environment; generated ephemeral runtime secret.');
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI?.trim() || 'mongodb://127.0.0.1:27017/snowfies-ai',
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() || '',
  geminiModel: configuredModel,
  supportedModels,
  jwtSecret: resolvedJwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || '7d',
  allowGuestMode: process.env.ALLOW_GUEST_MODE !== 'false',
  clientUrl: process.env.CLIENT_URL?.trim() || 'http://localhost:5173'
};
