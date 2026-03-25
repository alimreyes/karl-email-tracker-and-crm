import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: process.env.KV_REST_API_URL,
  token: process.env.KV_REST_API_TOKEN,
});

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'karl2025';
const CAMPAIGNS_KEY = 'karl:campaigns';
const CRM_KEY = 'karl:crm';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Password');
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { resource } = req.query;
  const admin = req.headers['x-admin-password'] === ADMIN_PASSWORD;

  if (req.method === 'GET') {
    try {
      if (resource === 'all') {
        const [campaigns, crm] = await Promise.all([redis.get(CAMPAIGNS_KEY), redis.get(CRM_KEY)]);
        return res.status(200).json({ campaigns: campaigns || [], crm: crm || [] });
      }
      if (resource === 'campaigns') return res.status(200).json((await redis.get(CAMPAIGNS_KEY)) || []);
      if (resource === 'crm') return res.status(200).json((await redis.get(CRM_KEY)) || []);
      return res.status(400).json({ error: 'Invalid resource' });
    } catch (e) { return res.status(500).json({ error: e.message }); }
  }

  if (req.method === 'POST') {
    try {
      if (resource === 'verify-password') {
        return admin ? res.status(200).json({ ok: true }) : res.status(401).json({ error: 'Wrong password' });
      }
      if (resource === 'campaigns') {
        if (!admin) return res.status(401).json({ error: 'Unauthorized' });
        await redis.set(CAMPAIGNS_KEY, req.body.data);
        return res.status(200).json({ ok: true });
      }
      if (resource === 'crm') {
        await redis.set(CRM_KEY, req.body.data);
        return res.status(200).json({ ok: true });
      }
      return res.status(400).json({ error: 'Invalid resource' });
    } catch (e) { return res.status(500).json({ error: e.message }); }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
