// Serverless Health & Backend Connectivity Check
// Path: /api/health.js

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://mpayvadcboknyznedmze.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1wYXl2YWRjYm9rbnl6bmVkbXplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4OTUxODQsImV4cCI6MjEwNzQ3MTE4NH0.u-Y7vUFPGjX1sQhowHabq83dQCt8kYECAEDP0LT2HrE';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const start = Date.now();
  const tables = ['bookings', 'inquiries', 'custom_trips', 'user_profiles', 'auth_otps'];
  const tableStatus = {};
  let allTablesOk = true;

  await Promise.all(
    tables.map(async (table) => {
      const { count, error } = await supabase
        .from(table)
        .select('id', { count: 'exact', head: true });
      if (error) {
        allTablesOk = false;
        tableStatus[table] = { ok: false, error: error.message };
      } else {
        tableStatus[table] = { ok: true, count: count ?? 0 };
      }
    })
  );

  const latencyMs = Date.now() - start;

  return res.status(allTablesOk ? 200 : 503).json({
    ok: allTablesOk,
    service: 'HIM YTRA Backend API',
    timestamp: new Date().toISOString(),
    database: {
      provider: 'Supabase PostgreSQL',
      connected: allTablesOk,
      latencyMs,
      serviceRoleConfigured: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      tables: tableStatus
    },
    integrations: {
      smtpConfigured: Boolean((process.env.SMTP_USER || process.env.GMAIL_USER) && (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD)),
      resendConfigured: Boolean(process.env.RESEND_API_KEY),
      razorpayConfigured: Boolean((process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID) && process.env.RAZORPAY_KEY_SECRET),
      anthropicConfigured: Boolean(process.env.ANTHROPIC_API_KEY)
    },
    endpoints: [
      '/api/health',
      '/api/auth',
      '/api/bookings',
      '/api/inquiries',
      '/api/payment',
      '/api/admin',
      '/api/chat',
      '/api/send-email'
    ]
  });
}
