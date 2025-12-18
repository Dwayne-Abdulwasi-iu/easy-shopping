import express from 'express';
import fetch from 'node-fetch';

const router = express.Router();

// Simple in-memory cache for geo lookups (to avoid rate limits)
let geoCache: { country_code: string; timestamp: number } | null = null;
const CACHE_TTL = 60 * 60 * 1000; // 1 hour

// Proxy for ipapi.co to avoid CORS issues
router.get('/country', async (req, res) => {
  try {
    // Return cached result if valid
    if (geoCache && Date.now() - geoCache.timestamp < CACHE_TTL) {
      return res.json({ country_code: geoCache.country_code });
    }
    const geoRes = await fetch('https://ipapi.co/json/');
    if (!geoRes.ok) {
      // Fallback to US if rate limited or error
      return res.json({ country_code: 'US' });
    }
    const data: any = await geoRes.json();
    geoCache = { country_code: data.country_code || 'US', timestamp: Date.now() };
    res.json({ country_code: geoCache.country_code });
  } catch (err) {
    // Fallback to US on error
    res.json({ country_code: 'US' });
  }
});

export default router;
