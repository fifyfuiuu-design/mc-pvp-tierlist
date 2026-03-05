const { getRedis } = require('../_lib/redis');
const { verifyToken, CATEGORIES, TIERS, REGIONS, emptyTiers, lookupMojang } = require('../_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!verifyToken(req)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { category, tier, username, region } = req.body || {};
  if (!category || !tier || !username || !region) {
    return res.status(400).json({ error: 'category, tier, username, and region required' });
  }
  if (!CATEGORIES.includes(category)) {
    return res.status(400).json({ error: 'Invalid category' });
  }
  if (!TIERS.includes(tier)) {
    return res.status(400).json({ error: 'Invalid tier' });
  }
  if (!REGIONS.includes(region)) {
    return res.status(400).json({ error: 'Invalid region' });
  }

  // Validate against Mojang API
  const mc = await lookupMojang(username);
  if (!mc) {
    return res.status(404).json({ error: 'Minecraft player not found' });
  }

  const redis = getRedis();
  const key = `tierlist:${category}`;
  const data = (await redis.get(key)) || emptyTiers();

  // Check for duplicates across all tiers
  for (const t of TIERS) {
    if (data[t] && data[t].some(p => p.name.toLowerCase() === mc.name.toLowerCase())) {
      return res.status(409).json({ error: 'Player already exists in this category' });
    }
  }

  data[tier].push({ name: mc.name, uuid: mc.uuid, region });
  await redis.set(key, data);
  return res.status(200).json({ success: true, player: { name: mc.name, uuid: mc.uuid, region } });
};
