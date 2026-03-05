const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;

const CATEGORIES = ['crystal', 'pot', 'sword', 'mace'];
const TIERS = ['HT1', 'LT1', 'HT2', 'LT2', 'HT3', 'LT3', 'HT4', 'LT4', 'HT5', 'LT5'];
const REGIONS = ['EU', 'NA', 'AS', 'SA', 'OC'];

function verifyToken(req) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return null;
  }
  try {
    return jwt.verify(auth.slice(7), JWT_SECRET);
  } catch {
    return null;
  }
}

function emptyTiers() {
  const obj = {};
  for (const t of TIERS) obj[t] = [];
  return obj;
}

async function lookupMojang(username) {
  const resp = await fetch(`https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(username)}`);
  if (!resp.ok) return null;
  const data = await resp.json();
  return { name: data.name, uuid: data.id };
}

module.exports = { verifyToken, CATEGORIES, TIERS, REGIONS, emptyTiers, lookupMojang };
