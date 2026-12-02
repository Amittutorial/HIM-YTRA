// Serverless Admin Management Endpoint (Stats, Bookings, Statuses & Customer Inquiries)
// Path: /api/admin.js

import { createClient } from '@supabase/supabase-js';
import { sendEmail, buildEmailContainer } from './send-email.js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://mpayvadcboknyznedmze.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1wYXl2YWRjYm9rbnl6bmVkbXplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4OTUxODQsImV4cCI6MjEwNzQ3MTE4NH0.u-Y7vUFPGjX1sQhowHabq83dQCt8kYECAEDP0LT2HrE';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Admin Session Token Validator
function verifyAdminAuth(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  const configuredSecret = process.env.ADMIN_SECRET_KEY || process.env.ADMIN_PIN || '761991';

  if (!token) return false;
  return token === configuredSecret || token === `adm_${configuredSecret}`;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { searchParams } = new URL(req.url || '/', 'http://localhost');
  const action = req.query?.action || searchParams.get('action') || req.body?.action;

  try {
    // ═══════════════════════════════════════════════════════════════════════
    // 1. ACTION: ADMIN LOGIN
    // ═══════════════════════════════════════════════════════════════════════
    if (req.method === 'POST' && action === 'login') {
      const { pin, password } = req.body || {};
      const configuredSecret = process.env.ADMIN_SECRET_KEY || process.env.ADMIN_PIN || '761991';

      const input = (pin || password || '').toString().trim();
      if (!input) {
        return res.status(400).json({ success: false, error: 'Admin PIN or password is required.' });
      }

      if (input !== configuredSecret) {
        return res.status(401).json({ success: false, error: 'Incorrect Admin PIN. Please verify credentials.' });
      }

      const token = `adm_${configuredSecret}`;
      return res.status(200).json({
        success: true,
        token,
        adminUser: {
          name: 'Amit Verma (Founder)',
          phone: '+91 76199 17057',
          role: 'Super Administrator'
        }
      });
    }

    // ── Authentication Gate for all other Admin Actions ──
    if (!verifyAdminAuth(req)) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Valid Admin session required.' });
    }

    // ═══════════════════════════════════════════════════════════════════════
    // 2. ACTION: GET METRICS & OVERVIEW STATS
    // ═══════════════════════════════════════════════════════════════════════
    if (req.method === 'GET' && action === 'stats') {
      const [bookingsRes, inquiriesRes, customTripsRes] = await Promise.all([
        supabase.from('bookings').select('id, status, advance_token, created_at').order('created_at', { ascending: false }),
        supabase.from('inquiries').select('id', { count: 'exact', head: true }),
        supabase.from('custom_trips').select('id', { count: 'exact', head: true })
      ]);

      if (bookingsRes.error) {
        return res.status(500).json({ success: false, error: bookingsRes.error.message });
      }

      const bookings = bookingsRes.data || [];
      let totalRevenue = 0;
      let confirmedCount = 0;
      let pendingCount = 0;
      let completedCount = 0;

      bookings.forEach((b) => {
        const advance = parseFloat(b.advance_token) || 0;
        totalRevenue += advance;
        const status = (b.status || '').toLowerCase();
        if (status === 'confirmed' || status === 'token_paid') confirmedCount++;
        else if (status === 'completed') completedCount++;
        else pendingCount++;
      });

      return res.status(200).json({
        success: true,
        stats: {
          totalBookings: bookings.length,
          confirmedBookings: confirmedCount,
          pendingBookings: pendingCount,
          completedBookings: completedCount,
          totalRevenue,
          totalInquiries: inquiriesRes.count || 0,
          totalCustomTrips: customTripsRes.count || 0,
          verifiedDesk: 'HIM YTRA Mountain Command'
        }
      });
    }

    // ═══════════════════════════════════════════════════════════════════════
    // 3. ACTION: GET ALL BOOKINGS
    // ═══════════════════════════════════════════════════════════════════════
    if (req.method === 'GET' && action === 'bookings') {
      const { data: bookings, error } = await supabase
        .from('bookings')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) {
        return res.status(500).json({ success: false, error: error.message });
      }

      return res.status(200).json({
        success: true,
        bookings: bookings || []
      });
    }

    // ═══════════════════════════════════════════════════════════════════════
    // 4. ACTION: UPDATE BOOKING STATUS
    // ═══════════════════════════════════════════════════════════════════════
    if (req.method === 'PATCH' && action === 'update-booking-status') {
      const { bookingReference, newStatus, notifyCustomer } = req.body || {};

      if (!bookingReference || !newStatus) {
        return res.status(400).json({ success: false, error: 'Booking reference and new status are required.' });
      }

      const { data: updated, error } = await supabase
        .from('bookings')
        .update({ status: newStatus })
        .eq('booking_reference', bookingReference)
        .select();

      if (error) {
        return res.status(500).json({ success: false, error: error.message });
      }

      // Optionally dispatch status update email if requested
      if (notifyCustomer && Array.isArray(updated) && updated[0]?.customer_email) {
        const b = updated[0];
        const isCancelled = newStatus === 'cancelled';
        const subject = isCancelled
          ? `⚠️ Booking Cancelled: Ref ${b.booking_reference} | HIM YTRA`
          : `📍 Tour Update: Ref ${b.booking_reference} is now "${newStatus.toUpperCase()}" | HIM YTRA`;
        const html = buildEmailContainer(
          isCancelled ? 'Booking Cancellation Notice' : 'Booking Status Update',
          'Live Reservation Tracking',
          `
          <p style="font-size: 15px; color: #0f172a; margin-top: 0;">Dear <strong>${b.customer_name || 'Traveler'}</strong>,</p>
          <p style="font-size: 14px; line-height: 22px; color: #334155;">
            The status of your booking <strong>${b.booking_reference}</strong> (${b.package_title || 'Tour Package'}) has been updated to:
          </p>
          <div style="background-color: #12372F; color: #34d399; padding: 14px 20px; border-radius: 8px; text-align: center; font-size: 18px; font-weight: 800; margin: 18px 0;">
            ${newStatus.toUpperCase()}
          </div>
          `
        );
        await sendEmail({ to: b.customer_email, subject, html, fromName: 'HIM YTRA Operations' }).catch(() => {});
      }

      return res.status(200).json({
        success: true,
        message: `Booking ${bookingReference} status updated to ${newStatus}.`,
        booking: updated?.[0] || null
      });
    }

    // ═══════════════════════════════════════════════════════════════════════
    // 5. ACTION: GET ALL INQUIRIES
    // ═══════════════════════════════════════════════════════════════════════
    if (req.method === 'GET' && action === 'inquiries') {
      const { data: inquiries, error } = await supabase
        .from('inquiries')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) {
        return res.status(500).json({ success: false, error: error.message });
      }

      return res.status(200).json({
        success: true,
        inquiries: inquiries || []
      });
    }

    return res.status(400).json({ success: false, error: 'Invalid admin action.' });
  } catch (err) {
    console.error('[Admin API Error]:', err);
    return res.status(500).json({ success: false, error: 'Internal admin server error.', details: err.message });
  }
}
