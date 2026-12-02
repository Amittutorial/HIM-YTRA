// Local development middleware adapting Node/Connect req/res to Vercel serverless handlers in /api/*
// Shared by Vite dev server (vite.config.js) and Express server (server.js)

import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ALLOWED_API_ROUTES = new Set([
  'admin',
  'auth',
  'bookings',
  'chat',
  'health',
  'inquiries',
  'payment',
  'send-email'
]);

function readJsonBody(req) {
  return new Promise((resolve) => {
    if (req.body !== undefined) {
      resolve(req.body);
      return;
    }
    const method = (req.method || 'GET').toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      resolve({});
      return;
    }

    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (_) {
        resolve(raw);
      }
    });
    req.on('error', () => resolve({}));
  });
}

function attachVercelResponseHelpers(res) {
  if (typeof res.status !== 'function') {
    res.status = function status(code) {
      res.statusCode = code;
      return res;
    };
  }
  if (typeof res.json !== 'function') {
    res.json = function json(payload) {
      if (!res.headersSent) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.end(JSON.stringify(payload));
      return res;
    };
  }
  return res;
}

export async function localApiMiddleware(req, res, next) {
  const urlStr = req.originalUrl || req.url || '';
  if (!urlStr.startsWith('/api/')) {
    return next();
  }

  const parsedUrl = new URL(urlStr, 'http://localhost');
  const routeName = parsedUrl.pathname.replace(/^\/api\//, '').split('/')[0];

  if (!ALLOWED_API_ROUTES.has(routeName)) {
    return next();
  }

  try {
    if (!req.query) {
      req.query = Object.fromEntries(parsedUrl.searchParams.entries());
    }
    req.body = await readJsonBody(req);
    attachVercelResponseHelpers(res);

    const apiFileUrl = pathToFileURL(resolve(process.cwd(), 'api', `${routeName}.js`)).href;
    const mod = await import(apiFileUrl);
    if (typeof mod?.default !== 'function') {
      res.status(500).json({ success: false, error: `Invalid handler in /api/${routeName}.js` });
      return;
    }

    await mod.default(req, res);
  } catch (err) {
    console.error(`[Local API Error] ${urlStr}:`, err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
  }
}
