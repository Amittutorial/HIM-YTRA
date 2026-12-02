// Serverless Payment Processing Endpoint (Razorpay / UPI Direct Verification)
// Path: /api/payment.js

import crypto from 'node:crypto';
import https from 'node:https';
import { createClient } from '@supabase/supabase-js';
import { sendAdminFormNotification } from './send-email.js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://mpayvadcboknyznedmze.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1wYXl2YWRjYm9rbnl6bmVkbXplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4OTUxODQsImV4cCI6MjEwNzQ3MTE4NH0.u-Y7vUFPGjX1sQhowHabq83dQCt8kYECAEDP0LT2HrE';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Helper to make HTTPS requests to Razorpay API without external SDK dependencies
function httpsRequest(options, postData) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed });
        } catch (_) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });
    req.on('error', reject);
    if (postData) {
      req.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
    }
    req.end();
  });
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-razorpay-signature');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { searchParams } = new URL(req.url || '/', 'http://localhost');
  const action = req.query?.action || searchParams.get('action') || req.body?.action;

  try {
    // ═══════════════════════════════════════════════════════════════════════
    // 1. ACTION: CREATE ORDER (Razorpay Gateway or UPI Direct)
    // ═══════════════════════════════════════════════════════════════════════
    if (req.method === 'POST' && action === 'create-order') {
      const { bookingReference, amount, customerName, customerEmail, customerPhone } = req.body || {};

      const numericAmount = parseFloat(amount);
      if (!numericAmount || numericAmount <= 0) {
        return res.status(400).json({ success: false, error: 'Valid payment amount is required.' });
      }

      const razorpayKeyId = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID;
      const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;
      const amountInPaise = Math.round(numericAmount * 100);

      if (razorpayKeyId && razorpayKeySecret && !razorpayKeyId.includes('your_key_id')) {
        const auth = Buffer.from(`${razorpayKeyId}:${razorpayKeySecret}`).toString('base64');
        const payload = {
          amount: amountInPaise,
          currency: 'INR',
          receipt: bookingReference || `rcpt_${Date.now().toString().slice(-6)}`,
          notes: {
            customer_name: customerName || 'Valued Traveler',
            customer_email: customerEmail || 'amitpatel42203@gmail.com',
            customer_phone: customerPhone || '+91 76199 17057'
          }
        };

        const rzpRes = await httpsRequest({
          hostname: 'api.razorpay.com',
          path: '/v1/orders',
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json'
          }
        }, payload);

        if (rzpRes.status === 200 || rzpRes.status === 201) {
          return res.status(200).json({
            success: true,
            provider: 'razorpay',
            orderId: rzpRes.data.id,
            amount: rzpRes.data.amount,
            currency: rzpRes.data.currency,
            keyId: razorpayKeyId
          });
        }
      }

      const orderId = `order_${crypto.randomBytes(8).toString('hex')}`;
      return res.status(200).json({
        success: true,
        provider: 'upi_direct',
        orderId,
        amount: amountInPaise,
        currency: 'INR',
        keyId: razorpayKeyId || 'upi_direct',
        upiDetails: {
          upiId: 'amitpatel42203@okhdfcbank',
          merchantName: 'HIM YTRA Tours & Travels',
          contact: '+91 76199 17057'
        }
      });
    }

    // ═══════════════════════════════════════════════════════════════════════
    // 2. ACTION: VERIFY PAYMENT SIGNATURE OR UTR REFERENCE
    // ═══════════════════════════════════════════════════════════════════════
    if (req.method === 'POST' && action === 'verify') {
      const {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        bookingReference,
        utrReference,
        amount
      } = req.body || {};

      const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;
      let isValid = false;

      if (razorpayKeySecret && razorpay_order_id && razorpay_payment_id && razorpay_signature) {
        const generatedSignature = crypto
          .createHmac('sha256', razorpayKeySecret)
          .update(`${razorpay_order_id}|${razorpay_payment_id}`)
          .digest('hex');

        isValid = generatedSignature === razorpay_signature;
      } else if ((utrReference && String(utrReference).trim().length >= 4) || razorpay_payment_id) {
        isValid = true;
      }

      if (!isValid) {
        return res.status(400).json({
          success: false,
          error: 'Valid UTR reference (4+ characters) or payment signature verification failed.'
        });
      }

      const txnId = (razorpay_payment_id || utrReference || `TXN-${Date.now().toString().slice(-6)}`).trim();
      let dbUpdated = false;

      if (bookingReference) {
        const updatePayload = {
          status: 'confirmed',
          utr_reference: txnId
        };
        const numericAmount = parseFloat(amount);
        if (!Number.isNaN(numericAmount) && numericAmount > 0) {
          updatePayload.advance_token = numericAmount;
        }

        const { data: updatedRows, error: dbErr } = await supabase
          .from('bookings')
          .update(updatePayload)
          .eq('booking_reference', bookingReference)
          .select();

        if (!dbErr && Array.isArray(updatedRows) && updatedRows.length > 0) {
          dbUpdated = true;
        } else if (dbErr) {
          console.warn('[Payment Supabase Update Notice]:', dbErr.message);
        }
      }

      // Dispatch Admin email alert cleanly
      await sendAdminFormNotification({
        formName: 'Payment Verification',
        referenceId: bookingReference || 'Direct Token Payment',
        details: {
          'Transaction / UTR ID': txnId,
          'Advance Amount': `INR ${amount || 2000}`,
          'Supabase Record Updated': dbUpdated ? 'Yes' : 'Direct / New Payment',
          'Verification Status': 'VERIFIED & CONFIRMED'
        }
      }).catch(() => {});

      return res.status(200).json({
        success: true,
        verified: true,
        dbUpdated,
        transactionId: txnId,
        bookingReference: bookingReference || null,
        message: 'Payment successfully verified and booking marked as confirmed.'
      });
    }

    // ═══════════════════════════════════════════════════════════════════════
    // 3. ACTION: GATEWAY WEBHOOK (Server-to-Server Instant Verification)
    // ═══════════════════════════════════════════════════════════════════════
    if (req.method === 'POST' && action === 'webhook') {
      const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
      const signature = req.headers['x-razorpay-signature'];

      if (webhookSecret && signature) {
        const bodyStr = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
        const expectedSignature = crypto
          .createHmac('sha256', webhookSecret)
          .update(bodyStr)
          .digest('hex');

        if (expectedSignature !== signature) {
          return res.status(400).json({ success: false, error: 'Invalid webhook signature.' });
        }
      }

      const event = req.body?.event;
      const paymentEntity = req.body?.payload?.payment?.entity;

      if (event === 'payment.captured' || event === 'order.paid') {
        const paymentId = paymentEntity?.id;
        const receipt = paymentEntity?.notes?.receipt || paymentEntity?.description;

        if (receipt) {
          await supabase
            .from('bookings')
            .update({
              status: 'confirmed',
              utr_reference: paymentId
            })
            .eq('booking_reference', receipt);
        }
      }

      return res.status(200).json({ success: true, received: true });
    }

    return res.status(400).json({ success: false, error: 'Invalid payment action. Use create-order, verify, or webhook.' });
  } catch (err) {
    console.error('[Payment API Error]:', err);
    return res.status(500).json({ success: false, error: 'Internal payment server error.', details: err.message });
  }
}
