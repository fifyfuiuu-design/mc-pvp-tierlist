/**
 * Seed an admin account into Vercel KV.
 *
 * Usage:
 *   KV_REST_API_URL=... KV_REST_API_TOKEN=... node scripts/seed-admin.js <username> <password>
 *
 * Or with .env.local:
 *   node -e "require('dotenv').config({path:'.env.local'})" -e "" && node scripts/seed-admin.js <username> <password>
 */

const { Redis } = require('@upstash/redis');
const bcrypt = require('bcryptjs');

async function main() {
  const [,, username, password] = process.argv;

  if (!username || !password) {
    console.error('Usage: node scripts/seed-admin.js <username> <password>');
    process.exit(1);
  }

  if (!process.env.KV_REST_API_URL || !process.env.KV_REST_API_TOKEN) {
    console.error('Set KV_REST_API_URL and KV_REST_API_TOKEN environment variables');
    process.exit(1);
  }

  const redis = new Redis({
    url: process.env.KV_REST_API_URL,
    token: process.env.KV_REST_API_TOKEN,
  });

  const existing = (await redis.get('admin:users')) || {};
  const hash = await bcrypt.hash(password, 10);
  existing[username] = hash;

  await redis.set('admin:users', existing);
  console.log(`Admin "${username}" created/updated successfully.`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
