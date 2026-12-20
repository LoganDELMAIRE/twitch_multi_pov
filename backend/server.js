const express = require('express');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors({ origin: process.env.CORS_ORIGIN || 'https://twitchmultipov.logandelmairedev.com' }));
app.use(express.json());

// Routes API
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Proxy Twitch : le secret client et le token d'application restent côté serveur
const TWITCH_CLIENT_ID = process.env.TWITCH_CLIENT_ID;
const TWITCH_CLIENT_SECRET = process.env.TWITCH_CLIENT_SECRET;
let appToken = null;
let appTokenExpiresAt = 0;

async function getAppToken(forceRefresh = false) {
  if (!forceRefresh && appToken && Date.now() < appTokenExpiresAt) {
    return appToken;
  }
  const response = await fetch('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: TWITCH_CLIENT_ID,
      client_secret: TWITCH_CLIENT_SECRET,
      grant_type: 'client_credentials'
    })
  });
  if (!response.ok) {
    throw new Error(`Token Twitch refusé (${response.status})`);
  }
  const data = await response.json();
  appToken = data.access_token;
  appTokenExpiresAt = Date.now() + Math.max(data.expires_in - 300, 60) * 1000;
  return appToken;
}

async function helix(path) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await getAppToken(attempt > 0);
    const response = await fetch(`https://api.twitch.tv/helix/${path}`, {
      headers: { 'Client-ID': TWITCH_CLIENT_ID, Authorization: `Bearer ${token}` }
    });
    if (response.status === 401 && attempt === 0) {
      continue;
    }
    if (!response.ok) {
      throw new Error(`Helix ${response.status}`);
    }
    return response.json();
  }
  throw new Error('Helix : token invalide');
}

app.get('/api/twitch/search', async (req, res) => {
  const query = typeof req.query.query === 'string' ? req.query.query.trim() : '';
  if (query.length < 2 || query.length > 50) {
    return res.status(400).json({ error: 'Requête invalide' });
  }
  try {
    const search = await helix(`search/channels?query=${encodeURIComponent(query)}&first=10`);
    const channels = search.data || [];
    let liveIds = new Set();
    if (channels.length > 0) {
      const ids = channels.map(channel => `user_id=${encodeURIComponent(channel.id)}`).join('&');
      const streams = await helix(`streams?${ids}`);
      liveIds = new Set((streams.data || []).map(stream => stream.user_id));
    }
    const results = channels
      .map(channel => ({
        id: channel.id,
        name: channel.display_name,
        isLive: liveIds.has(channel.id),
        profileImage: channel.thumbnail_url
      }))
      .sort((a, b) => Number(b.isLive) - Number(a.isLive));
    return res.json({ data: results });
  } catch (error) {
    return res.status(502).json({ error: 'Erreur Twitch' });
  }
});

// Servir les fichiers statiques en production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/public')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/public', 'index.html'));
  });
}

const port = process.env.PORT || 3007;
app.listen(port, () => {
  console.log(`Serveur démarré sur le port ${port}`);
}); 