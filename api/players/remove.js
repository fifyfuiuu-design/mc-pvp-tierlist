const { getRedis } = require('../_lib/redis');
const { verifyToken, CATEGORIES, TIERS, emptyTiers } = require('../_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!verifyToken(req)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { category, username } = req.body || {};
  if (!category || !username) {
    return res.status(400).json({ error: 'category and username required' });
  }
  if (!CATEGORIES.includes(category)) {
    return res.status(400).json({ error: 'Invalid category' });
  }

  const redis = getRedis();
  const key = `tierlist:${category}`;
  const data = (await redis.get(key)) || emptyTiers();

  let found = false;
  for (const t of TIERS) {
    const idx = data[t] ? data[t].findIndex(p => p.name.toLowerCase() === username.toLowerCase()) : -1;
    if (idx !== -1) {
      data[t].splice(idx, 1);
      found = true;
      break;
    }
  }

  if (!found) {
    return res.status(404).json({ error: 'Player not found' });
  }

  await redis.set(key, data);
  return res.status(200).json({ success: true });
};
