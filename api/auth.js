// Vercel Serverless Function — /api/auth
// Real Backend OTP Generation, 2-Step Login Authentication, Registration Verification,
// Password Hashing, Rate Limiting, and Session Profile Management.
// Never trusts frontend-generated OTPs and never exposes OTPs to frontend.

import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { sendEmail, sendAdminFormNotification, buildEmailContainer } from './send-email.js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://mpayvadcboknyznedmze.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1wYXl2YWRjYm9rbnl6bmVkbXplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4OTUxODQsImV4cCI6MjEwNzQ3MTE4NH0.u-Y7vUFPGjX1sQhowHabq83dQCt8kYECAEDP0LT2HrE';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// In-memory rate limiting and cooldown stores
const RATE_LIMIT_WINDOW = 60 * 1000;
const rateLimitMap = new Map(); // ip -> { count, start }
const cooldownMap = new Map();  // email -> timestamp of last OTP send
const attemptsMap = new Map();  // email -> count of incorrect attempts

const RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds resend cooldown
const OTP_EXPIRY_MS = 5 * 60 * 1000;   // 5 minutes OTP expiration
const MAX_ATTEMPTS = 5;                // Maximum 5 incorrect attempts

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = rateLimitMap.get(ip) || { count: 0, start: now };
  if (now - entry.start > RATE_LIMIT_WINDOW) {
    entry.count = 1;
    entry.start = now;
  } else {
    entry.count++;
  }
  rateLimitMap.set(ip, entry);
  return entry.count > 25; // max 25 auth calls per minute per IP
}

// Cryptographically secure 6-digit numeric OTP generator
function generateSecureOtp() {
  const num = crypto.randomInt(100000, 999999);
  return num.toString();
}

// Secure SHA-256 hash with cryptographic salt
function hashSecret(secret, salt) {
  return crypto.createHash('sha256').update(`${secret}:${salt}`).digest('hex');
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown';
  if (checkRateLimit(ip)) {
    return res.status(429).json({ success: false, error: 'Too many auth requests. Please wait a minute.' });
  }

  const { searchParams } = new URL(req.url, 'http://localhost');
  const action = req.query?.action || searchParams.get('action') || req.body?.action;

  try {
    // ══════════════════════════════════════════════════════════════════
    // ACTION 1: SEND OTP FOR REGISTRATION (or Quick Login OTP)
    // ══════════════════════════════════════════════════════════════════
    if (action === 'send-otp' || action === 'register-send-otp') {
      const email = (req.body?.email || '').trim().toLowerCase();
      const username = (req.body?.username || '').trim().toLowerCase().replace(/\s+/g, '_');
      const isRegistration = action === 'register-send-otp' || req.body?.purpose === 'registration';

      if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
        return res.status(400).json({ success: false, error: 'Valid Gmail or email address is required.' });
      }

      // If registration, check for duplicate user
      if (isRegistration) {
        if (!username || username.length < 3) {
          return res.status(400).json({ success: false, error: 'Username must be at least 3 characters.' });
        }

        const { data: existingUser } = await supabase
          .from('user_profiles')
          .select('id, username, email')
          .or(`username.eq.${username},email.eq.${email}`)
          .limit(1);

        if (existingUser && existingUser.length > 0) {
          if (existingUser[0].username === username) {
            return res.status(400).json({ success: false, error: `Username @${username} is already taken. Please choose another.` });
          }
          if (existingUser[0].email === email) {
            return res.status(400).json({ success: false, error: `An account with ${email} already exists. Please log in instead.` });
          }
        }
      }

      // Enforce 30-second Resend Cooldown
      const lastSent = cooldownMap.get(email);
      if (lastSent && Date.now() - lastSent < RESEND_COOLDOWN_MS) {
        const remaining = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - lastSent)) / 1000);
        return res.status(429).json({
          success: false,
          error: `Please wait ${remaining} seconds before requesting another code.`
        });
      }

      // Generate cryptographically secure 6-digit OTP
      const otpCode = generateSecureOtp();
      const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS).toISOString();

      // Invalidate any older unverified OTPs for this email in Supabase
      await supabase
        .from('auth_otps')
        .update({ verified: true })
        .eq('email', email)
        .eq('verified', false);

      // Save to Supabase auth_otps
      const { error: insertErr } = await supabase.from('auth_otps').insert([{
        email,
        username: username || email.split('@')[0],
        otp_code: otpCode,
        expires_at: expiresAt,
        verified: false
      }]);

      if (insertErr) {
        console.warn('Supabase auth_otps insert error:', insertErr.message);
      }

      cooldownMap.set(email, Date.now());
      attemptsMap.set(email, 0); // reset attempts

      // Send actual email to customer's Gmail
      const emailSubject = isRegistration
        ? `🔐 HIM YTRA Registration Security Code: ${otpCode} (Valid for 5 Mins)`
        : `🔐 HIM YTRA Security Passcode: ${otpCode} (Valid for 5 Mins)`;

      const emailHtml = buildEmailContainer(
        'One-Time Security Passcode',
        'Account Verification & Security',
        `
        <p style="font-size: 15px; color: #0f172a; margin-top: 0;">Hello <strong>${username ? `@${username}` : 'Traveler'}</strong>,</p>
        <p style="font-size: 14px; line-height: 22px; color: #334155;">
          Your 6-digit one-time security passcode for <strong>${isRegistration ? 'Account Activation' : 'Login Verification'}</strong> on HIM YTRA is:
        </p>
        <div style="background: linear-gradient(135deg, #12372F 0%, #1F6B55 100%); border-radius: 12px; padding: 24px; text-align: center; margin: 22px 0;">
          <span style="font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #C6A15B; font-weight: 700; display: block; margin-bottom: 6px;">
            6-DIGIT VERIFICATION CODE
          </span>
          <span style="font-size: 38px; font-weight: 900; letter-spacing: 8px; color: #ffffff; font-family: monospace;">
            ${otpCode}
          </span>
          <span style="display: block; font-size: 12px; color: #a7f3d0; margin-top: 8px;">
            ⏱️ Expires in 5 minutes • Maximum 5 attempts
          </span>
        </div>
        <div style="background-color: #fefce8; border: 1px solid #fef08a; padding: 12px 16px; border-radius: 8px; font-size: 12px; color: #713f12;">
          🛡️ <strong>Security Tip:</strong> Never share this passcode with anyone. HIM YTRA will never ask for your code.
        </div>
        `
      );

      const emailRes = await sendEmail({
        to: email,
        subject: emailSubject,
        html: emailHtml,
        fromName: 'HIM YTRA Security'
      });

      return res.status(200).json({
        success: true,
        message: `A 6-digit verification code has been dispatched to ${email}.`,
        delivered: Boolean(emailRes?.success),
        expiresInSeconds: 300
      });
    }

    // ══════════════════════════════════════════════════════════════════
    // ACTION 2: COMPLETE REGISTRATION (Verify OTP + Create Account)
    // ══════════════════════════════════════════════════════════════════
    if (action === 'register' || action === 'register-verify') {
      const email = (req.body?.email || '').trim().toLowerCase();
      const username = (req.body?.username || '').trim().toLowerCase().replace(/\s+/g, '_');
      const password = req.body?.password;
      const enteredOtp = (req.body?.otp || req.body?.otpCode || '').trim();

      if (!email || !username || !password || !enteredOtp) {
        return res.status(400).json({ success: false, error: 'All fields (email, username, password, OTP) are required.' });
      }

      if (password.length < 6) {
        return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
      }

      // Check attempt limits
      const currentAttempts = (attemptsMap.get(email) || 0) + 1;
      attemptsMap.set(email, currentAttempts);

      if (currentAttempts > MAX_ATTEMPTS) {
        await supabase.from('auth_otps').update({ verified: true }).eq('email', email);
        return res.status(400).json({ success: false, error: 'Maximum incorrect OTP attempts (5) exceeded. Please request a new code.' });
      }

      // Query latest active unverified OTP for this email
      const { data: otpRecords, error: otpErr } = await supabase
        .from('auth_otps')
        .select('*')
        .eq('email', email)
        .eq('verified', false)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1);

      if (otpErr || !otpRecords || otpRecords.length === 0) {
        return res.status(400).json({ success: false, error: 'Verification code has expired or was not requested. Please click Resend.' });
      }

      const activeRecord = otpRecords[0];

      if (activeRecord.otp_code !== enteredOtp) {
        const remaining = Math.max(0, MAX_ATTEMPTS - currentAttempts);
        return res.status(400).json({
          success: false,
          error: `Invalid verification code. (${remaining} attempts remaining)`
        });
      }

      // Invalidate OTP (single use guarantee)
      await supabase.from('auth_otps').update({ verified: true }).eq('id', activeRecord.id);
      attemptsMap.delete(email);

      // Verify user doesn't already exist
      const { data: existing } = await supabase
        .from('user_profiles')
        .select('id, username, email')
        .or(`username.eq.${username},email.eq.${email}`)
        .limit(1);

      if (existing && existing.length > 0) {
        return res.status(400).json({ success: false, error: 'An account with this username or email already exists.' });
      }

      // Cryptographic password hashing
      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashSecret(password, salt);

      const { data: newUser, error: insErr } = await supabase.from('user_profiles').insert([{
        username,
        email,
        full_name: username.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        password_hash: passwordHash,
        password_salt: salt,
        total_bookings: 0,
        total_inquiries: 0,
        total_spent: 0,
        last_login: new Date().toISOString()
      }]).select();

      if (insErr) {
        return res.status(500).json({ success: false, error: 'Could not create user profile: ' + insErr.message });
      }

      const createdUser = newUser[0];

      // Send Welcome Email to Customer
      sendEmail({
        to: email,
        subject: `🎉 Welcome to HIM YTRA, @${username}! Your Mountain Adventures Await`,
        html: buildEmailContainer(
          'Welcome to HIM YTRA Family',
          'Account Activated Successfully',
          `
          <p style="font-size: 15px; color: #0f172a; margin-top: 0;">Dear <strong>@${username}</strong>,</p>
          <p style="font-size: 14px; line-height: 22px; color: #334155;">
            Welcome to <strong>HIM YTRA</strong>! Your account has been securely verified and activated. You can now plan and book tour packages, reserve hill cabs, and track your reservations in real time.
          </p>
          <div style="background-color: #f0fdf4; border: 1px solid #86efac; border-radius: 12px; padding: 16px; margin: 20px 0;">
            <p style="margin: 0; font-size: 13px; color: #166534; line-height: 20px;">
              🎁 <strong>New Member Bonus:</strong> Use code <strong style="color: #0f172a;">HIMPEAKS15</strong> during package booking for an instant 15% discount!
            </p>
          </div>
          `
        ),
        fromName: 'HIM YTRA Concierge'
      }).catch(() => {});

      // Send Admin Notification to Administrator Gmail
      sendAdminFormNotification({
        formName: 'User Registration',
        customerName: createdUser.full_name || username,
        customerEmail: email,
        details: {
          'Username': `@${username}`,
          'Verification Status': 'Verified via 6-Digit Email OTP',
          'Account Created At': new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
        }
      }).catch(() => {});

      const safeUser = {
        id: createdUser.id,
        username: createdUser.username,
        email: createdUser.email,
        full_name: createdUser.full_name,
        total_bookings: 0
      };

      return res.status(200).json({
        success: true,
        message: 'Account successfully verified and created!',
        user: safeUser
      });
    }

    // ══════════════════════════════════════════════════════════════════
    // ACTION 3: LOGIN STEP 1 — Validate Password & Dispatch Login OTP
    // ══════════════════════════════════════════════════════════════════
    if (action === 'login' || action === 'login-init') {
      const identifier = (req.body?.identifier || '').trim().toLowerCase();
      const password = req.body?.password;

      if (!identifier || !password) {
        return res.status(400).json({ success: false, error: 'Username or Email and password are required.' });
      }

      // Query user by username or email
      const { data: users, error } = await supabase
        .from('user_profiles')
        .select('*')
        .or(`username.eq.${identifier},email.eq.${identifier}`)
        .limit(1);

      if (error || !users || users.length === 0) {
        return res.status(401).json({ success: false, error: 'No account found with this username or email. Please sign up.' });
      }

      const user = users[0];

      if (!user.password_hash || !user.password_salt) {
        return res.status(400).json({
          success: false,
          error: 'This account has no password set. Please log in using 6-digit Gmail OTP.'
        });
      }

      // Verify password hash
      const computedHash = hashSecret(password, user.password_salt);
      if (computedHash !== user.password_hash) {
        return res.status(401).json({ success: false, error: 'Incorrect password. Please verify and try again.' });
      }

      // Password is valid! Proceed to Step 2: Generate and dispatch Real Login OTP to user's Gmail
      const userEmail = user.email.toLowerCase();

      // Check 30-second cooldown
      const lastSent = cooldownMap.get(userEmail);
      if (lastSent && Date.now() - lastSent < RESEND_COOLDOWN_MS) {
        const remaining = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - lastSent)) / 1000);
        return res.status(429).json({
          success: false,
          error: `Please wait ${remaining} seconds before requesting another code.`
        });
      }

      const otpCode = generateSecureOtp();
      const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS).toISOString();

      // Invalidate existing unused OTPs
      await supabase
        .from('auth_otps')
        .update({ verified: true })
        .eq('email', userEmail)
        .eq('verified', false);

      // Save to Supabase auth_otps
      await supabase.from('auth_otps').insert([{
        email: userEmail,
        username: user.username,
        otp_code: otpCode,
        expires_at: expiresAt,
        verified: false
      }]);

      cooldownMap.set(userEmail, Date.now());
      attemptsMap.set(userEmail, 0);

      // Send OTP to customer's registered Gmail
      const emailHtml = buildEmailContainer(
        'Login Two-Step Verification',
        'Account Security Center',
        `
        <p style="font-size: 15px; color: #0f172a; margin-top: 0;">Hello <strong>@${user.username}</strong>,</p>
        <p style="font-size: 14px; line-height: 22px; color: #334155;">
          A login attempt was made for your HIM YTRA account. Enter the 6-digit security code below to complete two-step authentication:
        </p>
        <div style="background: linear-gradient(135deg, #12372F 0%, #1F6B55 100%); border-radius: 12px; padding: 24px; text-align: center; margin: 22px 0;">
          <span style="font-size: 11px; text-transform: uppercase; letter-spacing: 2px; color: #C6A15B; font-weight: 700; display: block; margin-bottom: 6px;">
            LOGIN SECURITY CODE
          </span>
          <span style="font-size: 38px; font-weight: 900; letter-spacing: 8px; color: #ffffff; font-family: monospace;">
            ${otpCode}
          </span>
          <span style="display: block; font-size: 12px; color: #a7f3d0; margin-top: 8px;">
            ⏱️ Expires in 5 minutes • Valid for single sign-in
          </span>
        </div>
        <div style="background-color: #fefce8; border: 1px solid #fef08a; padding: 12px 16px; border-radius: 8px; font-size: 12px; color: #713f12;">
          🛡️ If you did not initiate this login request, please change your password immediately or contact Amit Verma at +91 76199 17057.
        </div>
        `
      );

      sendEmail({
        to: userEmail,
        subject: `🔐 HIM YTRA Login Security Code: ${otpCode} (Valid for 5 Mins)`,
        html: emailHtml,
        fromName: 'HIM YTRA Security'
      }).catch((err) => console.warn('Login OTP email delivery notice:', err?.message));

      // Return requireOtp: true without returning the OTP code
      return res.status(200).json({
        success: true,
        requireOtp: true,
        email: user.email,
        username: user.username,
        message: `Credentials verified. A 6-digit OTP has been sent to your Gmail (${user.email}).`,
        expiresInSeconds: 300
      });
    }

    // ══════════════════════════════════════════════════════════════════
    // ACTION 4: LOGIN STEP 2 — Verify 2FA Login OTP
    // ══════════════════════════════════════════════════════════════════
    if (action === 'verify-login-otp') {
      const email = (req.body?.email || req.body?.identifier || '').trim().toLowerCase();
      const enteredOtp = (req.body?.otp || req.body?.otpCode || '').trim();

      if (!email || !enteredOtp) {
        return res.status(400).json({ success: false, error: 'Email and 6-digit OTP code are required.' });
      }

      // Check attempt limits
      const currentAttempts = (attemptsMap.get(email) || 0) + 1;
      attemptsMap.set(email, currentAttempts);

      if (currentAttempts > MAX_ATTEMPTS) {
        await supabase.from('auth_otps').update({ verified: true }).eq('email', email);
        return res.status(400).json({ success: false, error: 'Maximum incorrect OTP attempts (5) exceeded. Please sign in again.' });
      }

      // Query latest unverified active OTP
      const { data: otpRecords, error: otpErr } = await supabase
        .from('auth_otps')
        .select('*')
        .eq('email', email)
        .eq('verified', false)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1);

      if (otpErr || !otpRecords || otpRecords.length === 0) {
        return res.status(400).json({ success: false, error: 'Security code has expired. Please log in again.' });
      }

      const record = otpRecords[0];

      if (record.otp_code !== enteredOtp) {
        const remaining = Math.max(0, MAX_ATTEMPTS - currentAttempts);
        return res.status(400).json({
          success: false,
          error: `Invalid security code. (${remaining} attempts remaining)`
        });
      }

      // Invalidate OTP (single use guarantee)
      await supabase.from('auth_otps').update({ verified: true }).eq('id', record.id);
      attemptsMap.delete(email);

      // Fetch user profile
      const { data: profiles } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('email', email)
        .limit(1);

      if (!profiles || profiles.length === 0) {
        return res.status(404).json({ success: false, error: 'User profile not found.' });
      }

      const user = profiles[0];

      // Update last login
      await supabase.from('user_profiles').update({ last_login: new Date().toISOString() }).eq('id', user.id);

      // Fetch live booking count
      let bookingCount = user.total_bookings || 0;
      try {
        const { count } = await supabase
          .from('bookings')
          .select('*', { count: 'exact', head: true })
          .or(`customer_username.eq.${user.username},customer_email.eq.${user.email}`);
        if (typeof count === 'number') bookingCount = count;
      } catch (_) {}

      const safeUser = {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name || user.username,
        phone: user.phone || '',
        total_bookings: bookingCount
      };

      return res.status(200).json({
        success: true,
        message: 'Two-step verification successful!',
        user: safeUser
      });
    }

    // ══════════════════════════════════════════════════════════════════
    // ACTION 5: RESEND OTP (with 30-second cooldown)
    // ══════════════════════════════════════════════════════════════════
    if (action === 'resend-otp') {
      const email = (req.body?.email || '').trim().toLowerCase();
      const username = (req.body?.username || '').trim().toLowerCase();
      const purpose = req.body?.purpose || 'Verification';

      if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
        return res.status(400).json({ success: false, error: 'Valid email address is required.' });
      }

      // Enforce 30-second cooldown
      const lastSent = cooldownMap.get(email);
      if (lastSent && Date.now() - lastSent < RESEND_COOLDOWN_MS) {
        const remaining = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - lastSent)) / 1000);
        return res.status(429).json({
          success: false,
          error: `Please wait ${remaining} seconds before requesting another code.`
        });
      }

      const otpCode = generateSecureOtp();
      const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS).toISOString();

      await supabase
        .from('auth_otps')
        .update({ verified: true })
        .eq('email', email)
        .eq('verified', false);

      await supabase.from('auth_otps').insert([{
        email,
        username: username || email.split('@')[0],
        otp_code: otpCode,
        expires_at: expiresAt,
        verified: false
      }]);

      cooldownMap.set(email, Date.now());
      attemptsMap.set(email, 0);

      sendEmail({
        to: email,
        subject: `🔐 HIM YTRA Security Passcode: ${otpCode} (Valid for 5 Mins)`,
        html: buildEmailContainer(
          'One-Time Security Passcode',
          'Account Verification & Security',
          `
          <p style="font-size: 14px; color: #334155; margin-top: 0;">Hello <strong>${username ? `@${username}` : 'Traveler'}</strong>,</p>
          <p style="font-size: 14px; line-height: 22px; color: #334155;">
            Your new 6-digit one-time passcode for <strong>${purpose}</strong> is:
          </p>
          <div style="background: linear-gradient(135deg, #12372F 0%, #1F6B55 100%); border-radius: 12px; padding: 24px; text-align: center; margin: 20px 0;">
            <span style="font-size: 38px; font-weight: 900; letter-spacing: 8px; color: #ffffff; font-family: monospace;">
              ${otpCode}
            </span>
            <span style="display: block; font-size: 12px; color: #a7f3d0; margin-top: 8px;">
              ⏱️ Valid for 5 minutes
            </span>
          </div>
          `
        ),
        fromName: 'HIM YTRA Security'
      }).catch(() => {});

      return res.status(200).json({
        success: true,
        message: `A new 6-digit code has been sent to ${email}.`,
        expiresInSeconds: 300
      });
    }

    // ══════════════════════════════════════════════════════════════════
    // ACTION 6: FORGOT PASSWORD (Send Password Reset OTP)
    // ══════════════════════════════════════════════════════════════════
    if (action === 'forgot-password') {
      const email = (req.body?.email || '').trim().toLowerCase();
      if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
        return res.status(400).json({ success: false, error: 'Valid email address is required.' });
      }

      const { data: users } = await supabase
        .from('user_profiles')
        .select('id, username, email')
        .eq('email', email)
        .limit(1);

      if (!users || users.length === 0) {
        return res.status(404).json({ success: false, error: 'No account found with this email address.' });
      }

      const user = users[0];

      // Enforce 30-second cooldown
      const lastSent = cooldownMap.get(email);
      if (lastSent && Date.now() - lastSent < RESEND_COOLDOWN_MS) {
        const remaining = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - lastSent)) / 1000);
        return res.status(429).json({
          success: false,
          error: `Please wait ${remaining} seconds before requesting another code.`
        });
      }

      const otpCode = generateSecureOtp();
      const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS).toISOString();

      await supabase.from('auth_otps').update({ verified: true }).eq('email', email).eq('verified', false);
      await supabase.from('auth_otps').insert([{
        email,
        username: user.username,
        otp_code: otpCode,
        expires_at: expiresAt,
        verified: false
      }]);

      cooldownMap.set(email, Date.now());
      attemptsMap.set(email, 0);

      sendEmail({
        to: email,
        subject: `🔑 HIM YTRA Password Reset Code: ${otpCode} (Valid for 5 Mins)`,
        html: buildEmailContainer(
          'Password Reset Code',
          'Account Security',
          `
          <p style="font-size: 15px; color: #0f172a; margin-top: 0;">Dear <strong>@${user.username}</strong>,</p>
          <p style="font-size: 14px; line-height: 22px; color: #334155;">
            We received a request to reset your password. Use the 6-digit code below to set a new password:
          </p>
          <div style="background: linear-gradient(135deg, #12372F 0%, #1F6B55 100%); border-radius: 12px; padding: 22px; text-align: center; margin: 20px 0;">
            <span style="font-size: 36px; font-weight: 900; letter-spacing: 8px; color: #ffffff; font-family: monospace;">
              ${otpCode}
            </span>
            <span style="display: block; font-size: 12px; color: #a7f3d0; margin-top: 6px;">
              ⏱️ Valid for 5 minutes
            </span>
          </div>
          `
        ),
        fromName: 'HIM YTRA Security'
      }).catch(() => {});

      return res.status(200).json({
        success: true,
        message: 'Password reset code dispatched to your Gmail.',
        expiresInSeconds: 300
      });
    }

    // ══════════════════════════════════════════════════════════════════
    // ACTION 7: RESET PASSWORD (Verify OTP & Set New Password)
    // ══════════════════════════════════════════════════════════════════
    if (action === 'reset-password') {
      const email = (req.body?.email || '').trim().toLowerCase();
      const enteredOtp = (req.body?.otp || req.body?.otpCode || '').trim();
      const newPassword = req.body?.newPassword;

      if (!email || !enteredOtp || !newPassword || newPassword.length < 6) {
        return res.status(400).json({ success: false, error: 'Valid email, 6-digit OTP, and a 6+ character new password are required.' });
      }

      const { data: otps } = await supabase
        .from('auth_otps')
        .select('*')
        .eq('email', email)
        .eq('otp_code', enteredOtp)
        .eq('verified', false)
        .gt('expires_at', new Date().toISOString())
        .limit(1);

      if (!otps || otps.length === 0) {
        return res.status(400).json({ success: false, error: 'Invalid or expired verification code.' });
      }

      await supabase.from('auth_otps').update({ verified: true }).eq('id', otps[0].id);

      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashSecret(newPassword, salt);

      const { error: updErr } = await supabase
        .from('user_profiles')
        .update({ password_hash: passwordHash, password_salt: salt })
        .eq('email', email);

      if (updErr) {
        return res.status(500).json({ success: false, error: updErr.message });
      }

      return res.status(200).json({ success: true, message: 'Password has been updated successfully. Please log in.' });
    }

    // ══════════════════════════════════════════════════════════════════
    // ACTION 8: SET PASSWORD FOR LOGGED IN USER
    // ══════════════════════════════════════════════════════════════════
    if (action === 'set-password') {
      const username = (req.body?.username || '').trim().toLowerCase();
      const newPassword = req.body?.newPassword;

      if (!username || !newPassword || newPassword.length < 6) {
        return res.status(400).json({ success: false, error: 'Valid username and 6+ character password are required.' });
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashSecret(newPassword, salt);

      const { error: updErr } = await supabase
        .from('user_profiles')
        .update({ password_hash: passwordHash, password_salt: salt })
        .eq('username', username);

      if (updErr) {
        return res.status(500).json({ success: false, error: updErr.message });
      }

      return res.status(200).json({ success: true, message: 'Password saved successfully!' });
    }

    return res.status(400).json({ success: false, error: `Unknown action: ${action}` });

  } catch (err) {
    console.error('Auth API fatal error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
}
