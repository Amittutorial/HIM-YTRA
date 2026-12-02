import fs from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';
import { localApiMiddleware } from './scripts/local-api-middleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load local .env variables into process.env if present
const envPath = resolve(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }
}

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://mpayvadcboknyznedmze.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1wYXl2YWRjYm9rbnl6bmVkbXplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4OTUxODQsImV4cCI6MjEwNzQ3MTE4NH0.u-Y7vUFPGjX1sQhowHabq83dQCt8kYECAEDP0LT2HrE';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Route all production /api/* endpoints to the serverless handlers backed by Supabase
app.use(localApiMiddleware);

// Save Custom Trip into Supabase custom_trips table
app.post('/api/custom-trips', async (req, res) => {
  try {
    const trip = req.body || {};
    const spots = Array.isArray(trip.selectedSpots)
      ? trip.selectedSpots
      : Array.isArray(trip.destinations)
        ? trip.destinations
        : [];

    const payload = {
      region: trip.selectedRegion || trip.region || 'Himachal Pradesh',
      destinations: spots,
      travel_style: trip.travelStyle || trip.travel_style || 'Leisure & Scenic',
      duration_days: parseInt(trip.durationDays || trip.duration_days, 10) || 5,
      travelers_count: parseInt(trip.travelersCount || trip.travelers_count, 10) || 2,
      vehicle: trip.vehicle || 'Innova Crysta',
      pickup_city: trip.pickupCity || trip.pickup_city || 'Delhi',
      hotel_type: trip.hotelType || trip.hotel_type || 'Deluxe 3-Star',
      estimated_budget: parseFloat(trip.estimatedPrice || trip.estimated_budget) || 0,
      customer_name: trip.contactName || trip.customer_name || 'Traveler',
      customer_phone: trip.contactPhone || trip.customer_phone || '',
      customer_username: trip.customer_username || null
    };

    const { data, error } = await supabase.from('custom_trips').insert([payload]).select();
    if (error) {
      return res.status(500).json({ success: false, error: error.message });
    }
    res.json({ success: true, id: data?.[0]?.id, data });
  } catch (err) {
    console.error('Database custom trip error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Save Road Weather Alert Subscription into Supabase inquiries table
app.post('/api/road-alerts', async (req, res) => {
  try {
    const { phone, routeInterest } = req.body || {};
    const payload = {
      name: 'WhatsApp Road/Weather Alert Subscriber',
      phone: phone || '',
      destination: routeInterest || 'All Routes',
      message: `Subscribed for live mountain road & weather alerts: ${routeInterest || 'All Routes'}`,
      source: 'Road & Weather Alert Section'
    };

    const { data, error } = await supabase.from('inquiries').insert([payload]).select();
    if (error) {
      return res.status(500).json({ success: false, error: error.message });
    }
    res.json({ success: true, id: data?.[0]?.id, data });
  } catch (err) {
    console.error('Database alert subscriber error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 HIM YTRA Backend API Server running at http://localhost:${PORT} (Connected to Supabase)`);
});
