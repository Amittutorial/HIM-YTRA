import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env?.VITE_SUPABASE_URL || 'https://mpayvadcboknyznedmze.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env?.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1wYXl2YWRjYm9rbnl6bmVkbXplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4OTUxODQsImV4cCI6MjEwNzQ3MTE4NH0.u-Y7vUFPGjX1sQhowHabq83dQCt8kYECAEDP0LT2HrE';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Get currently logged-in user profile from local storage
 */
export function getCurrentUser() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem('himyatra_auth_user');
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

/**
 * Log out current customer
 */
export function logoutUser() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('himyatra_auth_user');
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('himyatra-auth-changed', { detail: null }));
    }
  } catch (_) { }
}

/**
 * Cryptographic SHA-256 password hashing with unique salt
 */
export async function hashPassword(password, salt) {
  const enc = new TextEncoder();
  const data = enc.encode(password + ':' + salt);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Log in returning customer using their Username/Email and Password.
 * Initiates Step 1 of Two-Step Authentication: verifies credentials and triggers 6-digit OTP to Gmail.
 */
export async function loginWithPassword(identifier, password) {
  const cleanId = identifier?.trim().toLowerCase();
  if (!cleanId) {
    throw new Error('Please enter your username or email address.');
  }
  if (!password) {
    throw new Error('Please enter your password.');
  }

  const res = await fetch('/api/auth?action=login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({ identifier: cleanId, password })
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Login failed. Please check your credentials.');
  }

  // Returns { success: true, requireOtp: true, email: data.email, username: data.username, message: data.message }
  return data;
}

/**
 * Step 2: Verify 6-Digit OTP during Login to complete 2FA authentication
 */
export async function verifyLoginOtp(email, otp) {
  const cleanEmail = email?.trim().toLowerCase();
  const cleanOtp = otp?.trim();
  if (!cleanEmail) throw new Error('Email is required.');
  if (!cleanOtp || cleanOtp.length !== 6) throw new Error('Please enter the complete 6-digit OTP.');

  const res = await fetch('/api/auth?action=verify-login-otp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({ email: cleanEmail, otp: cleanOtp })
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Invalid verification code.');
  }

  const safeProfile = data.user;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('himyatra_auth_user', JSON.stringify(safeProfile));
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('himyatra-auth-changed', { detail: safeProfile }));
  }

  return { success: true, user: safeProfile };
}

/**
 * Register new user with Username, Gmail, and Password - sends OTP to verify Gmail
 */
export async function registerWithPasswordAndOtp(email, username, password) {
  const cleanEmail = email?.trim().toLowerCase();
  const cleanUsername = username?.trim().toLowerCase().replace(/\s+/g, '_');

  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid Gmail / Email address.');
  }
  if (!cleanUsername || cleanUsername.length < 3) {
    throw new Error('Username must be at least 3 characters long.');
  }
  if (!/^[a-z0-9_]+$/.test(cleanUsername)) {
    throw new Error('Username can only contain lowercase letters, numbers, and underscores.');
  }
  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  const res = await fetch('/api/auth?action=register-send-otp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      email: cleanEmail,
      username: cleanUsername,
      purpose: 'registration'
    })
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to dispatch verification code to your Gmail.');
  }

  return {
    success: true,
    email: cleanEmail,
    username: cleanUsername,
    password
  };
}

/**
 * Confirm OTP for registration and create account in Supabase
 */
export async function confirmRegistrationOtp(email, enteredOtp, username, password) {
  const cleanEmail = email?.trim().toLowerCase();
  const cleanOtp = enteredOtp?.trim();
  const cleanUsername = username?.trim().toLowerCase().replace(/\s+/g, '_');

  if (!cleanOtp || cleanOtp.length !== 6) {
    throw new Error('Please enter the complete 6-digit OTP code.');
  }

  const res = await fetch('/api/auth?action=register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      email: cleanEmail,
      username: cleanUsername,
      password,
      otp: cleanOtp
    })
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Invalid or expired OTP code.');
  }

  const safeProfile = data.user;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('himyatra_auth_user', JSON.stringify(safeProfile));
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('himyatra-auth-changed', { detail: safeProfile }));
  }

  return { success: true, user: safeProfile };
}

/**
 * Resend 6-Digit OTP with 30s Cooldown
 */
export async function resendAuthOtp(email, username, purpose = 'verification') {
  const cleanEmail = email?.trim().toLowerCase();
  if (!cleanEmail) throw new Error('Email is required to resend OTP.');

  const res = await fetch('/api/auth?action=resend-otp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({ email: cleanEmail, username, purpose })
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Could not resend verification code.');
  }

  return data;
}

/**
 * Quick OTP Login methods
 */
export async function sendEmailOtp(email, username) {
  return resendAuthOtp(email, username, 'login');
}

export async function verifyEmailOtp(email, otp) {
  return verifyLoginOtp(email, otp);
}

/**
 * Set / update password for currently authenticated user
 */
export async function setPasswordForCurrentUser(username, newPassword) {
  if (!newPassword || newPassword.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  const res = await fetch('/api/auth?action=set-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, newPassword })
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Could not update password. Please try again.');
  }

  return { success: true };
}

/**
 * Fetch all bookings saved under this customer's username / email
 */
export async function getUserBookings(username, email) {
  const cleanUsername = username?.toLowerCase() || '';
  const cleanEmail = email?.toLowerCase() || '';

  try {
    let query = supabase.from('bookings').select('*');
    if (cleanUsername && cleanEmail) {
      query = query.or(`customer_username.eq.${cleanUsername},customer_email.eq.${cleanEmail}`);
    } else if (cleanUsername) {
      query = query.eq('customer_username', cleanUsername);
    } else if (cleanEmail) {
      query = query.eq('customer_email', cleanEmail);
    }

    const { data, error } = await query.order('created_at', { ascending: false });
    if (!error && data) {
      return data;
    }
  } catch (err) {
    console.warn('Failed to query bookings by username from Supabase:', err);
  }

  // Fallback to local storage bookings matching user
  try {
    const local = JSON.parse(localStorage.getItem('himyatra_bookings') || '[]');
    return local.filter((b) =>
      (cleanUsername && b.customer_username === cleanUsername) ||
      (cleanEmail && b.customer_email?.toLowerCase() === cleanEmail) ||
      (cleanEmail && b.email?.toLowerCase() === cleanEmail)
    );
  } catch (_) {
    return [];
  }
}

/**
 * Fetch all custom trip requests saved under this customer's username
 */
export async function getUserCustomTrips(username) {
  const cleanUsername = username?.toLowerCase() || '';
  if (!cleanUsername) return [];

  try {
    const { data, error } = await supabase
      .from('custom_trips')
      .select('*')
      .eq('customer_username', cleanUsername)
      .order('created_at', { ascending: false });

    if (!error && data) {
      return data;
    }
  } catch (err) {
    console.warn('Failed to query custom trips by username:', err);
  }

  try {
    const local = JSON.parse(localStorage.getItem('himyatra_custom_trips') || '[]');
    return local.filter((t) => t.customer_username === cleanUsername);
  } catch (_) {
    return [];
  }
}

/**
 * Save customer tour reservation directly into Supabase PostgreSQL backend
 * Automatically attaches customer_username and updates user booking count
 */
export async function saveBookingToSupabase(bookingData) {
  try {
    const currentUser = getCurrentUser();
    const customerUsername = bookingData.customer_username || currentUser?.username || null;
    const customerEmail = bookingData.email || bookingData.customer_email || currentUser?.email || '';

    // Format travelDate to YYYY-MM-DD if valid, or null
    let formattedDate = null;
    if (bookingData.travelDate) {
      const d = new Date(bookingData.travelDate);
      if (!isNaN(d.getTime())) {
        formattedDate = d.toISOString().split('T')[0];
      }
    }

    const payload = {
      booking_reference: bookingData.bookingId || bookingData.booking_reference || `HY-${Math.floor(100000 + Math.random() * 900000)}`,
      package_id: bookingData.packageId || bookingData.package_id || 'custom-tour',
      package_title: bookingData.packageTitle || bookingData.package_title || 'Himalayan Tour Package',
      state: bookingData.state || 'Himachal Pradesh',
      customer_name: bookingData.name || bookingData.customer_name || currentUser?.full_name || 'Valued Guest',
      customer_phone: bookingData.phone || bookingData.customer_phone || '',
      customer_email: customerEmail,
      customer_username: customerUsername,
      travel_date: formattedDate,
      adults_count: parseInt(bookingData.adults || bookingData.adults_count, 10) || 1,
      children_count: parseInt(bookingData.children || bookingData.children_count, 10) || 0,
      pickup_city: bookingData.pickupCity || bookingData.pickup_city || 'Delhi',
      vehicle_tier: bookingData.vehicleTier || bookingData.vehicle_tier || 'Sedan (Dzire/Etios)',
      hotel_tier: bookingData.hotelTier || bookingData.hotel_tier || 'Deluxe (3 Star)',
      total_price: parseFloat(bookingData.finalTotal || bookingData.total_price) || 0,
      advance_token: parseFloat(bookingData.advanceToken || bookingData.advance_token) || 0,
      coupon_applied: bookingData.couponCode || bookingData.coupon_applied || '',
      special_requests: bookingData.specialRequests || bookingData.special_requests || '',
      utr_reference: bookingData.utr || bookingData.utr_reference || null,
      status: bookingData.status || 'pending_payment'
    };

    const { data, error } = await supabase
      .from('bookings')
      .insert([payload])
      .select();

    if (error) {
      console.error('❌ Supabase booking insert error:', error);
      throw error;
    }

    console.log('✅ Booking persisted to Supabase database successfully:', data);

    // If user is logged in, increment their total_bookings in user_profiles
    if (customerUsername) {
      try {
        const { data: updatedProfile } = await supabase
          .from('user_profiles')
          .select('total_bookings')
          .eq('username', customerUsername)
          .single();

        const newCount = (updatedProfile?.total_bookings || 0) + 1;
        await supabase
          .from('user_profiles')
          .update({ total_bookings: newCount })
          .eq('username', customerUsername);

        if (currentUser && currentUser.username === customerUsername) {
          currentUser.total_bookings = newCount;
          localStorage.setItem('himyatra_auth_user', JSON.stringify(currentUser));
          window.dispatchEvent(new CustomEvent('himyatra-auth-changed', { detail: currentUser }));
        }
      } catch (cntErr) {
        console.warn('Booking count increment notice:', cntErr);
      }
    }

    // Also backup to localStorage
    try {
      const local = JSON.parse(localStorage.getItem('himyatra_bookings') || '[]');
      local.push({ ...payload, id: data?.[0]?.id, savedAt: new Date().toISOString() });
      localStorage.setItem('himyatra_bookings', JSON.stringify(local));
    } catch (_) { }

    return { success: true, data };
  } catch (err) {
    console.warn('⚠️ Supabase sync failed, caching in local storage fallback:', err);
    try {
      const local = JSON.parse(localStorage.getItem('himyatra_bookings') || '[]');
      local.push({ ...bookingData, savedAt: new Date().toISOString(), localOnly: true });
      localStorage.setItem('himyatra_bookings', JSON.stringify(local));
    } catch (_) { }
    return { success: true, localOnly: true, data: bookingData };
  }
}

/**
 * Update payment confirmation / UTR on an existing booking
 */
export async function updateBookingPaymentToSupabase(bookingReference, utrNumber) {
  try {
    const { data, error } = await supabase
      .from('bookings')
      .update({
        utr_reference: utrNumber,
        status: 'token_paid'
      })
      .eq('booking_reference', bookingReference)
      .select();

    if (error) {
      console.warn('Could not update UTR to Supabase:', error);
    } else {
      console.log('✅ Booking UTR updated in Supabase:', data);
    }
  } catch (err) {
    console.warn('UTR update fallback:', err);
  }
}

/**
 * Save user inquiry / callback request directly into Supabase PostgreSQL backend
 */
export async function saveInquiryToSupabase(inquiryData) {
  try {
    const currentUser = getCurrentUser();
    const customerUsername = inquiryData.customer_username || currentUser?.username || null;

    const payload = {
      name: inquiryData.name || currentUser?.full_name || 'Website Visitor',
      phone: inquiryData.phone || '',
      email: inquiryData.email && inquiryData.email !== 'Not provided' ? inquiryData.email : currentUser?.email || null,
      customer_username: customerUsername,
      destination: inquiryData.destination || null,
      travel_date: inquiryData.travelDate || null,
      travelers_count: inquiryData.travelersCount || null,
      pickup_city: inquiryData.fromCity || inquiryData.pickup_city || null,
      message: inquiryData.message || 'General Himalayan tour inquiry',
      source: inquiryData.source || 'website_inquiry'
    };

    const { data, error } = await supabase
      .from('inquiries')
      .insert([payload])
      .select();

    if (error) {
      console.error('❌ Supabase inquiry insert error:', error);
      throw error;
    }

    console.log('✅ Inquiry persisted to Supabase database successfully:', data);

    try {
      const local = JSON.parse(localStorage.getItem('himyatra_inquiries') || '[]');
      local.push({ ...payload, id: data?.[0]?.id, savedAt: new Date().toISOString() });
      localStorage.setItem('himyatra_inquiries', JSON.stringify(local));
    } catch (_) { }

    return { success: true, data };
  } catch (err) {
    console.warn('⚠️ Supabase inquiry sync failed, caching in local storage fallback:', err);
    try {
      const local = JSON.parse(localStorage.getItem('himyatra_inquiries') || '[]');
      local.push({ ...inquiryData, savedAt: new Date().toISOString(), localOnly: true });
      localStorage.setItem('himyatra_inquiries', JSON.stringify(local));
    } catch (_) { }
    return { success: true, localOnly: true, data: inquiryData };
  }
}

/**
 * Save custom trip builder wizard request directly into Supabase PostgreSQL backend
 */
export async function saveCustomTripToSupabase(tripData) {
  try {
    const currentUser = getCurrentUser();
    const customerUsername = tripData.customer_username || currentUser?.username || null;

    const spots = Array.isArray(tripData.selectedSpots)
      ? tripData.selectedSpots
      : Array.isArray(tripData.destinations)
        ? tripData.destinations
        : [];

    const payload = {
      region: tripData.selectedRegion || tripData.region || 'Himachal Pradesh',
      destinations: spots,
      travel_style: tripData.travelStyle || tripData.travel_style || 'Leisure & Scenic',
      duration_days: parseInt(tripData.durationDays || tripData.duration_days, 10) || 5,
      travelers_count: parseInt(tripData.travelersCount || tripData.travelers_count, 10) || 2,
      vehicle: tripData.vehicle || 'Innova Crysta',
      pickup_city: tripData.pickupCity || tripData.pickup_city || 'Delhi',
      hotel_type: tripData.hotelType || tripData.hotel_type || 'Deluxe 3-Star',
      estimated_budget: parseFloat(tripData.estimatedPrice || tripData.estimated_budget) || 0,
      customer_name: tripData.contactName || tripData.customer_name || tripData.name || currentUser?.full_name || 'Traveler',
      customer_phone: tripData.contactPhone || tripData.customer_phone || tripData.phone || '',
      customer_username: customerUsername
    };

    const { data, error } = await supabase
      .from('custom_trips')
      .insert([payload])
      .select();

    if (error) {
      console.error('❌ Supabase custom trip insert error:', error);
      throw error;
    }

    console.log('✅ Custom trip persisted to Supabase database successfully:', data);

    try {
      const local = JSON.parse(localStorage.getItem('himyatra_custom_trips') || '[]');
      local.push({ ...payload, id: data?.[0]?.id, savedAt: new Date().toISOString() });
      localStorage.setItem('himyatra_custom_trips', JSON.stringify(local));
    } catch (_) { }

    return { success: true, data };
  } catch (err) {
    console.warn('⚠️ Supabase custom trip sync failed, caching in local storage fallback:', err);
    try {
      const local = JSON.parse(localStorage.getItem('himyatra_custom_trips') || '[]');
      local.push({ ...tripData, savedAt: new Date().toISOString(), localOnly: true });
      localStorage.setItem('himyatra_custom_trips', JSON.stringify(local));
    } catch (_) { }
    return { success: true, localOnly: true, data: tripData };
  }
}
