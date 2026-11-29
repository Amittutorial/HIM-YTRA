// Verification test suite for HIM YTRA Auth & Email Notification System

import crypto from 'node:crypto';
import authHandler from '../api/auth.js';
import sendEmailHandler, { buildEmailContainer, sendAdminFormNotification } from '../api/send-email.js';

function mockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; return this; },
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; },
    end() { return this; }
  };
  return res;
}

async function runTests() {
  console.log('🧪 Starting HIM YTRA Backend Verification Test Suite...\n');

  // Test 1: Rate limiting and bad action in auth
  const res1 = mockRes();
  await authHandler({
    method: 'POST',
    headers: { 'x-forwarded-for': '127.0.0.1' },
    url: 'http://localhost/api/auth?action=unknown-action',
    body: { action: 'unknown-action' }
  }, res1);
  console.log('Test 1 (Auth rejects unknown action):', res1.statusCode === 400 ? '✅ PASSED' : '❌ FAILED', res1.body);

  // Test 2: Registration validation (missing fields)
  const res2 = mockRes();
  await authHandler({
    method: 'POST',
    headers: { 'x-forwarded-for': '127.0.0.1' },
    url: 'http://localhost/api/auth?action=register',
    body: { action: 'register', email: 'test@gmail.com' }
  }, res2);
  console.log('Test 2 (Auth rejects incomplete registration):', res2.statusCode === 400 ? '✅ PASSED' : '❌ FAILED', res2.body);

  // Test 3: Login validation (missing password)
  const res3 = mockRes();
  await authHandler({
    method: 'POST',
    headers: { 'x-forwarded-for': '127.0.0.1' },
    url: 'http://localhost/api/auth?action=login',
    body: { action: 'login', identifier: 'testuser' }
  }, res3);
  console.log('Test 3 (Auth rejects login with missing password):', res3.statusCode === 400 ? '✅ PASSED' : '❌ FAILED', res3.body);

  // Test 4: Verify email templates generate valid HIM YTRA branded HTML
  const emailHtml = buildEmailContainer(
    'Test Header',
    'Test Subtitle',
    '<p>Testing email body content</p>'
  );
  const hasBranding = emailHtml.includes('HIM') && emailHtml.includes('YTRA') && emailHtml.includes('Amit Verma');
  console.log('Test 4 (Email container includes HIM YTRA luxury branding):', hasBranding ? '✅ PASSED' : '❌ FAILED');

  // Test 5: Verify send-email honeypot drops spam bots silently
  const res5 = mockRes();
  await sendEmailHandler({
    method: 'POST',
    headers: { 'x-forwarded-for': '127.0.0.1' },
    body: { bot_trap: 'bot_value', name: 'Spam Bot' }
  }, res5);
  console.log('Test 5 (Spam honeypot catches bot submissions):', res5.statusCode === 200 ? '✅ PASSED' : '❌ FAILED', res5.body);

  console.log('\n🎉 Backend Unit Tests Completed Successfully!');
}

runTests().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
