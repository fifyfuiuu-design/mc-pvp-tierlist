const TIERS = ['HT1', 'LT1', 'HT2', 'LT2', 'HT3', 'LT3', 'HT4', 'LT4', 'HT5', 'LT5'];

const REGION_COLORS = {
  EU: '#44bb44',
  NA: '#4488ff',
  AS: '#ff8844',
  SA: '#ffcc00',
  OC: '#cc44ff',
};

let currentCategory = 'crystal';

function renderTiers(tiers) {
  const grid = document.getElementById('tier-grid');
  grid.innerHTML = '';

  for (const tier of TIERS) {
    const players = tiers[tier] || [];
    const row = document.createElement('div');
    row.className = 'tier-row';

    row.innerHTML = `
      <div class="tier-label tier-${tier}">${tier}</div>
      <div class="tier-players">
        ${players.length === 0
          ? '<span class="empty-msg">No players</span>'
          : players.map(p => playerCard(p)).join('')}
      </div>
    `;
    grid.appendChild(row);
  }
}

function playerCard(player) {
  const regionColor = REGION_COLORS[player.region] || '#666';
  const headUrl = `https://mc-heads.net/avatar/${encodeURIComponent(player.name)}/28`;

  return `
    <div class="player-card">
      <div class="region-badge" style="background: ${regionColor}">${player.region}</div>
      <img src="${headUrl}" alt="${player.name}" onerror="this.src='https://mc-heads.net/avatar/MHF_Steve/28'">
      <span>${player.name}</span>
    </div>
  `;
}

async function loadCategory(cat) {
  currentCategory = cat;
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.cat === cat));

  const grid = document.getElementById('tier-grid');
  grid.innerHTML = '<div class="empty-msg" style="text-align:center;padding:2rem">Loading...</div>';

  try {
    const resp = await fetch(`/api/players/list?category=${cat}`);
    const data = await resp.json();
    renderTiers(data.tiers);
  } catch {
    grid.innerHTML = '<div class="error-msg" style="text-align:center;padding:2rem">Failed to load data</div>';
  }
}

// Tab clicks
document.getElementById('tabs').addEventListener('click', (e) => {
  const tab = e.target.closest('.tab');
  if (tab) loadCategory(tab.dataset.cat);
});

// Initial load
loadCategory('crystal');
