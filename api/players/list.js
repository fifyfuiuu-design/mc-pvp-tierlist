const { getRedis } = require('../_lib/redis');
const { CATEGORIES, emptyTiers } = require('../_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const redis = getRedis();
  const { category } = req.query;

  if (category) {
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'Invalid category' });
    }
    const data = await redis.get(`tierlist:${category}`);
    return res.status(200).json({ category, tiers: data || emptyTiers() });
  }

  const results = {};
  for (const cat of CATEGORIES) {
    const data = await redis.get(`tierlist:${cat}`);
    results[cat] = data || emptyTiers();
  }
  return res.status(200).json(results);
};
