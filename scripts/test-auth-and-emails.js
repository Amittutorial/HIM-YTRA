// Verification test suite for HIM YTRA Backend API Handlers & Email System

import authHandler from '../api/auth.js';
import adminHandler from '../api/admin.js';
import paymentHandler from '../api/payment.js';
import bookingsHandler from '../api/bookings.js';
import inquiriesHandler from '../api/inquiries.js';
import chatHandler from '../api/chat.js';
import healthHandler from '../api/health.js';
import sendEmailHandler, { buildEmailContainer } from '../api/send-email.js';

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

let failures = 0;
function assert(cond, label, extra) {
  if (cond) {
    console.log(`${label}: ✅ PASSED`, extra ?? '');
  } else {
    console.error(`${label}: ❌ FAILED`, extra ?? '');
    failures++;
  }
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
  assert(res1.statusCode === 400, 'Test 1 (Auth rejects unknown action)', res1.body);

  // Test 2: Registration validation (missing fields)
  const res2 = mockRes();
  await authHandler({
    method: 'POST',
    headers: { 'x-forwarded-for': '127.0.0.1' },
    url: 'http://localhost/api/auth?action=register',
    body: { action: 'register', email: 'test@gmail.com' }
  }, res2);
  assert(res2.statusCode === 400, 'Test 2 (Auth rejects incomplete registration)', res2.body);

  // Test 3: Login validation (missing password)
  const res3 = mockRes();
  await authHandler({
    method: 'POST',
    headers: { 'x-forwarded-for': '127.0.0.1' },
    url: 'http://localhost/api/auth?action=login',
    body: { action: 'login', identifier: 'testuser' }
  }, res3);
  assert(res3.statusCode === 400, 'Test 3 (Auth rejects login with missing password)', res3.body);

  // Test 4: Verify email templates generate valid HIM YTRA branded HTML
  const emailHtml = buildEmailContainer(
    'Test Header',
    'Test Subtitle',
    '<p>Testing email body content</p>'
  );
  const hasBranding = emailHtml.includes('HIM') && emailHtml.includes('YTRA') && emailHtml.includes('Amit Verma');
  assert(hasBranding, 'Test 4 (Email container includes HIM YTRA luxury branding)');

  // Test 5: Verify send-email honeypot drops spam bots silently
  const res5 = mockRes();
  await sendEmailHandler({
    method: 'POST',
    headers: { 'x-forwarded-for': '127.0.0.1' },
    body: { bot_trap: 'bot_value', name: 'Spam Bot' }
  }, res5);
  assert(res5.statusCode === 200, 'Test 5 (Spam honeypot catches bot submissions)', res5.body);

  // Test 6: Admin handler ESM default export + login validation
  const res6 = mockRes();
  await adminHandler({
    method: 'POST',
    headers: {},
    url: '/api/admin?action=login',
    query: { action: 'login' },
    body: { pin: '' }
  }, res6);
  assert(res6.statusCode === 400 && res6.body?.success === false, 'Test 6 (Admin login rejects empty PIN cleanly)', res6.body);

  // Test 7: Admin handler authenticates default founder PIN and guards stats without auth
  const res7a = mockRes();
  await adminHandler({
    method: 'POST',
    headers: {},
    url: '/api/admin?action=login',
    query: { action: 'login' },
    body: { pin: '761991' }
  }, res7a);
  assert(res7a.statusCode === 200 && res7a.body?.success === true && res7a.body?.token, 'Test 7a (Admin login issues token for valid PIN)', { success: res7a.body?.success });

  const res7b = mockRes();
  await adminHandler({
    method: 'GET',
    headers: {},
    url: '/api/admin?action=stats',
    query: { action: 'stats' }
  }, res7b);
  assert(res7b.statusCode === 401, 'Test 7b (Admin stats rejects missing Bearer token)', res7b.body);

  // Test 8: Payment handler ESM default export + create-order + verify validation
  const res8a = mockRes();
  await paymentHandler({
    method: 'POST',
    headers: {},
    url: '/api/payment?action=create-order',
    query: { action: 'create-order' },
    body: { amount: 2500, bookingReference: 'HY-TEST-001' }
  }, res8a);
  assert(res8a.statusCode === 200 && res8a.body?.success === true && res8a.body?.amount === 250000, 'Test 8a (Payment create-order calculates INR paise cleanly)', res8a.body?.provider);

  const res8b = mockRes();
  await paymentHandler({
    method: 'POST',
    headers: {},
    url: '/api/payment?action=verify',
    query: { action: 'verify' },
    body: { utrReference: '12' }
  }, res8b);
  assert(res8b.statusCode === 400 && res8b.body?.success === false, 'Test 8b (Payment verify rejects short/invalid UTR)', res8b.body);

  // Test 9: Bookings, Inquiries, Chat, Health ESM handlers loaded cleanly
  const res9a = mockRes();
  await bookingsHandler({
    method: 'GET',
    headers: {},
    url: '/api/bookings',
    query: {}
  }, res9a);
  assert(res9a.statusCode === 400, 'Test 9a (Bookings GET rejects missing ref/email)', res9a.body);

  const res9b = mockRes();
  await inquiriesHandler({
    method: 'POST',
    headers: {},
    url: '/api/inquiries',
    body: { name: 'A', phone: '123' }
  }, res9b);
  assert(res9b.statusCode === 400, 'Test 9b (Inquiries POST validates name & phone)', res9b.body);

  const res9c = mockRes();
  await chatHandler({
    method: 'POST',
    headers: { 'x-forwarded-for': '127.0.0.1' },
    body: { messages: [{ role: 'user', content: 'hi' }] }
  }, res9c);
  assert(res9c.statusCode === 200 && typeof res9c.body?.reply === 'string', 'Test 9c (Chat handler replies in offline smart engine)');

  assert(typeof healthHandler === 'function', 'Test 9d (Health handler exported as ESM function)');

  if (failures > 0) {
    console.error(`\n❌ ${failures} test(s) failed!`);
    process.exit(1);
  }
  console.log('\n🎉 All Backend Unit Tests Completed Successfully!');
}

runTests().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
