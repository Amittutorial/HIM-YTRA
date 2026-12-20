import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

const allowedOrigins = env.clientUrl
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'x-guest-id']
  })
);

app.use(express.json({ limit: '12mb' }));
app.use(express.urlencoded({ extended: true, limit: '12mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'SNOWFIES AI API',
    defaultModel: env.geminiModel,
    geminiConfigured: Boolean(env.geminiApiKey),
    allowGuestMode: env.allowGuestMode
  });
});

app.get('/api/models', (_req, res) => {
  res.json({
    defaultModel: env.geminiModel,
    models: env.supportedModels
  });
});

app.use('/api/auth', authRoutes);
app.use('/api', chatRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

let server;

async function startServer() {
  try {
    await connectDatabase();
    server = app.listen(env.port, () => {
      console.log(`[SNOWFIES AI] Server listening on http://localhost:${env.port}`);
      console.log(`[SNOWFIES AI] Active default Gemini model: ${env.geminiModel}`);
    });
  } catch (err) {
    console.error('[SNOWFIES AI] Failed to start server:', err.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\n[SNOWFIES AI] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  } else {
    await disconnectDatabase();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
