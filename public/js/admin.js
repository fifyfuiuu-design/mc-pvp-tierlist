const TIERS = ['HT1', 'LT1', 'HT2', 'LT2', 'HT3', 'LT3', 'HT4', 'LT4', 'HT5', 'LT5'];

const REGION_COLORS = {
  EU: '#44bb44',
  NA: '#4488ff',
  AS: '#ff8844',
  SA: '#ffcc00',
  OC: '#cc44ff',
};

let token = localStorage.getItem('adminToken');
let currentCategory = 'crystal';

// --- Auth ---
function showAdmin() {
  document.getElementById('login-section').style.display = 'none';
  document.getElementById('admin-content').style.display = 'block';
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    document.getElementById('admin-name').textContent = payload.username;
  } catch { /* ignore */ }
  loadCategory(currentCategory);
}

if (token) showAdmin();

document.getElementById('login-btn').addEventListener('click', async () => {
  const username = document.getElementById('login-user').value.trim();
  const password = document.getElementById('login-pass').value;
  const errEl = document.getElementById('login-error');
  errEl.textContent = '';

  if (!username || !password) {
    errEl.textContent = 'Enter username and password';
    return;
  }

  try {
    const resp = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      errEl.textContent = data.error || 'Login failed';
      return;
    }
    token = data.token;
    localStorage.setItem('adminToken', token);
    showAdmin();
  } catch {
    errEl.textContent = 'Network error';
  }
});

document.getElementById('login-pass').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('login-btn').click();
});

document.getElementById('logout-btn').addEventListener('click', () => {
  token = null;
  localStorage.removeItem('adminToken');
  document.getElementById('admin-content').style.display = 'none';
  document.getElementById('login-section').style.display = 'block';
  document.getElementById('login-user').value = '';
  document.getElementById('login-pass').value = '';
});

// --- API helpers ---
function authHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
}

// --- Render ---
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
          : players.map(p => adminPlayerCard(p, tier)).join('')}
      </div>
    `;
    grid.appendChild(row);
  }

  // Attach event listeners
  grid.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', () => removePlayer(btn.dataset.name));
  });
  grid.querySelectorAll('.move-select').forEach(sel => {
    sel.addEventListener('change', () => {
      if (sel.value) {
        movePlayer(sel.dataset.name, sel.value);
      }
    });
  });
}

function adminPlayerCard(player, currentTier) {
  const regionColor = REGION_COLORS[player.region] || '#666';
  const headUrl = `https://mc-heads.net/avatar/${encodeURIComponent(player.name)}/28`;
  const escapedName = player.name.replace(/"/g, '&quot;');

  const tierOptions = TIERS.filter(t => t !== currentTier)
    .map(t => `<option value="${t}">${t}</option>`)
    .join('');

  return `
    <div class="player-card">
      <div class="region-badge" style="background: ${regionColor}">${player.region}</div>
      <img src="${headUrl}" alt="${escapedName}" onerror="this.src='https://mc-heads.net/avatar/MHF_Steve/28'">
      <span>${player.name}</span>
      <select class="move-select" data-name="${escapedName}">
        <option value="">Move...</option>
        ${tierOptions}
      </select>
      <button class="remove-btn" data-name="${escapedName}" title="Remove">&times;</button>
    </div>
  `;
}

// --- Data ops ---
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
    grid.innerHTML = '<div class="error-msg" style="text-align:center;padding:2rem">Failed to load</div>';
  }
}

async function removePlayer(name) {
  if (!confirm(`Remove ${name}?`)) return;

  try {
    const resp = await fetch('/api/players/remove', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ category: currentCategory, username: name }),
    });
    if (resp.status === 401) {
      alert('Session expired. Please login again.');
      document.getElementById('logout-btn').click();
      return;
    }
    await loadCategory(currentCategory);
  } catch {
    alert('Failed to remove player');
  }
}

async function movePlayer(name, newTier) {
  try {
    const resp = await fetch('/api/players/move', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ category: currentCategory, username: name, newTier }),
    });
    if (resp.status === 401) {
      alert('Session expired. Please login again.');
      document.getElementById('logout-btn').click();
      return;
    }
    await loadCategory(currentCategory);
  } catch {
    alert('Failed to move player');
  }
}

// --- Add player ---
document.getElementById('add-btn').addEventListener('click', async () => {
  const username = document.getElementById('add-username').value.trim();
  const region = document.getElementById('add-region').value;
  const tier = document.getElementById('add-tier').value;
  const errEl = document.getElementById('add-error');
  errEl.textContent = '';

  if (!username) {
    errEl.textContent = 'Enter a username';
    return;
  }

  try {
    const resp = await fetch('/api/players/add', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ category: currentCategory, tier, username, region }),
    });
    const data = await resp.json();
    if (resp.status === 401) {
      alert('Session expired. Please login again.');
      document.getElementById('logout-btn').click();
      return;
    }
    if (!resp.ok) {
      errEl.textContent = data.error || 'Failed to add';
      return;
    }
    document.getElementById('add-username').value = '';
    await loadCategory(currentCategory);
  } catch {
    errEl.textContent = 'Network error';
  }
});

document.getElementById('add-username').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('add-btn').click();
});

// --- Tab clicks ---
document.getElementById('tabs').addEventListener('click', (e) => {
  const tab = e.target.closest('.tab');
  if (tab) loadCategory(tab.dataset.cat);
});
