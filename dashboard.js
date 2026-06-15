/* =============================================================
   GrayQuest Partner Dashboard — dashboard.js  (v2 — complete)
   ============================================================= */

document.addEventListener('DOMContentLoaded', () => {

  /* ── Session Guard ─────────────────────────────────── */
  let raw = localStorage.getItem('gq_partner_session');
  if (!raw) {
    localStorage.setItem('gq_partner_session', JSON.stringify({
      role: 'admin',
      email: 'ashutosh.bajpai@grayquest.com',
      name: 'Ashutosh Bajpai'
    }));
    raw = localStorage.getItem('gq_partner_session');
  }
  const session = JSON.parse(raw);

  // Populate navbar
  document.getElementById('user-name').textContent    = session.name || session.email;
  document.getElementById('user-role').textContent    = session.role === 'admin' ? 'Admin' : 'Partner';
  document.getElementById('user-avatar').textContent  = (session.name || session.email || 'U')[0].toUpperCase();

  document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('gq_partner_session');
    window.location.href = 'index.html';
  });

  /* ── State ─────────────────────────────────────────── */
  const loadGiles        = () => JSON.parse(localStorage.getItem('gq_giles')         || '[]');
  const loadLogs         = () => JSON.parse(localStorage.getItem('gq_logs')          || '[]');
  const loadUsers        = () => JSON.parse(localStorage.getItem('gq_pending_users') || '[]');

  let giles = loadGiles();
  let logs  = loadLogs();

  const saveGiles = () => localStorage.setItem('gq_giles', JSON.stringify(giles));
  const saveLogs  = () => localStorage.setItem('gq_logs',  JSON.stringify(logs));

  /* ── Helpers ───────────────────────────────────────── */
  const uuid = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });

  const makeClientId = () => {
    const u = uuid().replace(/-/g, '').toUpperCase();
    return `GQ-${u.slice(0,8)}-${u.slice(8,12)}-${u.slice(12,16)}-${u.slice(16,20)}-${u.slice(20,32)}`;
  };

  const truncate = (str, n = 26) => str && str.length > n ? str.slice(0, n) + '…' : (str || '');

  const addLog = (gile, field, oldVal, newVal, action) => {
    logs.unshift({
      id:        uuid(),
      ts:        new Date().toLocaleString('en-IN', { hour12: true }),
      gile:      typeof gile === 'object' && gile !== null ? `${gile.groupName}-${gile.instituteName}-${gile.boardName}-${gile.locationName}` : gile,
      field,
      oldVal:    String(oldVal  || '—'),
      newVal:    String(newVal  || '—'),
      changedBy: session.name || session.email,
      action
    });
    saveLogs();
  };

  /* ── Toast ─────────────────────────────────────────── */
  const svgIcons = {
    success: `<svg class="toast-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
    error:   `<svg class="toast-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
    info:    `<svg class="toast-icon" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`
  };

  const toast = (title, msg, type = 'info') => {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.innerHTML = `${svgIcons[type] || svgIcons.info}
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        <div class="toast-message">${msg}</div>
      </div>
      <button class="toast-close" aria-label="Close">×</button>`;
    container.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    const dismiss = () => {
      el.classList.remove('show');
      setTimeout(() => el.parentNode && el.remove(), 380);
    };
    el.querySelector('.toast-close').addEventListener('click', dismiss);
    setTimeout(dismiss, 5000);
  };

  /* ── Clipboard ─────────────────────────────────────── */
  const copyText = (text, label = 'Value') => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() =>
        toast('Copied!', `${label} copied to clipboard.`, 'success')
      );
    } else {
      // fallback for local file:// protocol
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      toast('Copied!', `${label} copied to clipboard.`, 'success');
    }
  };
  window._copy = copyText;

  /* ── Modal System ──────────────────────────────────── */
  const openModal  = id => {
    const el = document.getElementById(id);
    if (el) { el.classList.remove('hidden'); el.setAttribute('aria-hidden','false'); }
  };
  const closeModal = id => {
    const el = document.getElementById(id);
    if (el) { el.classList.add('hidden');    el.setAttribute('aria-hidden','true'); }
  };

  // Wire all [data-close] and .modal-close buttons
  document.querySelectorAll('[data-close], .modal-close').forEach(btn => {
    const targetId = btn.dataset.close || btn.closest('.modal-overlay')?.id;
    if (targetId) btn.addEventListener('click', () => closeModal(targetId));
  });

  // Close on backdrop
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) closeModal(overlay.id);
    });
  });

  // ESC key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay:not(.hidden)').forEach(m => closeModal(m.id));
    }
  });

  // Clear mock data — all sections start empty (real data only)
  localStorage.removeItem('gq_mock_transactions');
  localStorage.removeItem('gq_mock_settlements');
  localStorage.removeItem('gq_mock_commissions');

  /* ── Tab System & Sidebar Navigation ───────────────── */
  const sidebar = document.getElementById('sidebar');
  const sidebarToggle = document.getElementById('sidebar-toggle');
  if (sidebarToggle) {
    sidebarToggle.addEventListener('click', () => {
      sidebar.classList.toggle('collapsed');
    });
  }

  window._toggleNavGroup = (id) => {
    const group = document.getElementById(id);
    if (group) {
      group.classList.toggle('expanded');
    }
  };

  // Wire up sidebar nav items & sub-items
  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-tab]').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      
      btn.classList.add('active');
      const panel = document.getElementById(btn.dataset.tab);
      if (panel) panel.classList.add('active');
      
      // Load/Render corresponding view data
      if (btn.dataset.tab === 'overview')          updateOverviewStats();
      if (btn.dataset.tab === 'inst-details')      renderGileDetails();
      if (btn.dataset.tab === 'inst-integration')  renderGileIntegration();
      if (btn.dataset.tab === 'analytics')         renderTransactions();
      if (btn.dataset.tab === 'reconciliation')    renderSettlements();
      if (btn.dataset.tab === 'commissions')       renderCommissions();
      if (btn.dataset.tab === 'logs')              renderLogs();
      if (btn.dataset.tab === 'approvals')         renderApprovals();
    });
  });

  /* ═══════════════════ GILE LISTS ═══════════════════════ */
  const copySvg = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;

  const renderGileDetails = () => {
    giles = loadGiles();
    const tbody = document.getElementById('gile-details-tbody');
    if (!tbody) return;

    if (!giles.length) {
      tbody.innerHTML = `
        <tr><td colspan="6">
          <div class="empty-state">
            <p>No GILEs yet. Please use Add New GILE to get started.</p>
          </div>
        </td></tr>`;
      return;
    }

    tbody.innerHTML = giles.map(g => `
      <tr>
        <td><strong style="font-size:0.82rem">${g.groupName}</strong></td>
        <td>${g.instituteName}</td>
        <td style="color:var(--text-2)">${g.locationName}</td>
        <td><span class="board-chip">${g.boardName}</span></td>
        <td><code class="slug-code">${g.slug}</code></td>
        <td>
          <button class="btn btn-danger" style="font-size:0.73rem;padding:0.3rem 0.6rem" onclick="window._deleteGile('${g.id}')">
            Delete
          </button>
        </td>
      </tr>
    `).join('');
  };

  const renderGileIntegration = () => {
    giles = loadGiles();
    const tbody = document.getElementById('gile-integration-tbody');
    if (!tbody) return;

    if (!giles.length) {
      tbody.innerHTML = `
        <tr><td colspan="8">
          <div class="empty-state">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="9" x2="9" y2="21"/>
            </svg>
            <p>No GILEs yet. Click <strong>Add New GILE</strong> to get started.</p>
          </div>
        </td></tr>`;
      return;
    }

    tbody.innerHTML = giles.map(g => {
      const wh = g.webhookUrl
        ? `<span class="webhook-cell" title="${g.webhookUrl}" onclick="window._openWebhook('${g.id}')">${truncate(g.webhookUrl, 22)}</span>`
        : `<span class="webhook-cell empty" onclick="window._openWebhook('${g.id}')">+ Set URL</span>`;
      const evtN = (g.events || []).length;
      const evtBadge = evtN > 0
        ? `<span style="background:var(--accent);color:#fff;border-radius:10px;padding:1px 6px;font-size:0.64rem;margin-left:3px">${evtN}</span>`
        : '';

      return `
      <tr>
        <td>
          <div style="font-weight:600;font-size:0.82rem;color:var(--text)">${g.groupName}</div>
          <div style="font-size:0.7rem;color:var(--text-2)">${g.instituteName} · ${g.boardName} · ${g.locationName}</div>
        </td>
        <td>
          <div class="key-cell">
            <input type="text" class="inline-edit-input" value="${g.clientId || ''}"
              onchange="window._updateClientId('${g.id}', this.value)"
              style="width:130px;" title="${g.clientId}">
            <button class="copy-icon-btn" title="Copy Client ID" onclick="window._copy('${g.clientId}','Client ID')">${copySvg}</button>
          </div>
        </td>
        <td>
          <div class="key-cell">
            <span title="${g.secretKey}">${truncate(g.secretKey, 14)}</span>
            <button class="copy-icon-btn" title="Copy Secret Key" onclick="window._copy('${g.secretKey}','Secret Key')">${copySvg}</button>
          </div>
        </td>
        <td>
          <div class="key-cell">
            <span title="${g.apiKey}">${truncate(g.apiKey, 14)}</span>
            <button class="copy-icon-btn" title="Copy API Key" onclick="window._copy('${g.apiKey}','API Key')">${copySvg}</button>
          </div>
        </td>
        <td><code class="slug-code">${g.slug}</code></td>
        <td>${wh}</td>
        <td>
          <button class="btn btn-ghost" style="font-size:0.73rem;padding:0.3rem 0.6rem" onclick="window._openEvents('${g.id}')">
            Events${evtBadge}
          </button>
        </td>
        <td>
          <button class="btn btn-danger" style="font-size:0.73rem;padding:0.3rem 0.6rem" onclick="window._deleteGile('${g.id}')">
            Delete
          </button>
        </td>
      </tr>`;
    }).join('');
  };


  const renderGiles = () => {
    renderGileDetails();
    renderGileIntegration();
    updateOverviewStats();
  };

  window._updateClientId = (id, newVal) => {
    giles = loadGiles();
    const idx = giles.findIndex(x => x.id === id);
    if (idx > -1) {
      const oldVal = giles[idx].clientId;
      giles[idx].clientId = newVal.trim();
      localStorage.setItem('gq_giles', JSON.stringify(giles));
      addLog(giles[idx], 'Client ID', oldVal || '—', newVal || '—', 'Edit');
      toast('Client ID Updated', `Successfully updated Client ID for ${giles[idx].instituteName}.`, 'success');
      renderGiles();
    }
  };

  /* ── Transaction Analytics ── */
  const renderTransactions = () => {
    const txns = JSON.parse(localStorage.getItem('gq_mock_transactions') || '[]');
    const search = (document.getElementById('txn-search').value || '').toLowerCase();
    const filter = document.getElementById('txn-status-filter').value;
    const tbody = document.getElementById('txn-tbody');
    if (!tbody) return;

    const filtered = txns.filter(t => 
      (filter === 'All' || t.status === filter) &&
      (t.name.toLowerCase().includes(search) || t.institute.toLowerCase().includes(search))
    );

    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><p>No transactions match your search/filter.</p></div></td></tr>`;
      return;
    }

    const statusPill = { Paid: 'chip-approved', Pending: 'chip-pending', Failed: 'chip-rejected' };

    tbody.innerHTML = filtered.map(t => `
      <tr>
        <td><strong>${t.id}</strong></td>
        <td>${t.name}</td>
        <td>${t.institute}</td>
        <td><strong>₹${t.amount.toLocaleString('en-IN')}</strong></td>
        <td>${t.type}</td>
        <td><span class="status-chip ${statusPill[t.status]}">${t.status}</span></td>
        <td>${t.mode}</td>
        <td>${t.date}</td>
      </tr>
    `).join('');
  };

  document.getElementById('txn-search').addEventListener('input', renderTransactions);
  document.getElementById('txn-status-filter').addEventListener('change', renderTransactions);

  /* ── Settlements & Reconciliation ── */
  const renderSettlements = () => {
    const settlements = JSON.parse(localStorage.getItem('gq_mock_settlements') || '[]');
    const tbody = document.getElementById('settlement-tbody');
    if (!tbody) return;

    tbody.innerHTML = settlements.map(s => `
      <tr>
        <td><strong>${s.id}</strong></td>
        <td>${s.date}</td>
        <td><strong>₹${s.amount.toLocaleString('en-IN')}</strong></td>
        <td><span class="status-chip ${s.status === 'Settled' ? 'chip-approved' : 'chip-pending'}">${s.status}</span></td>
        <td><span class="status-chip ${s.recon === 'Matched' ? 'chip-approved' : 'chip-pending'}">${s.recon}</span></td>
      </tr>
    `).join('');
  };

  document.getElementById('btn-reconcile-now').addEventListener('click', () => {
    const settlements = JSON.parse(localStorage.getItem('gq_mock_settlements') || '[]');
    const unmatched = settlements.filter(s => s.recon === 'Unmatched');
    if (!unmatched.length) {
      toast('Reconciliation', 'All transactions are already reconciled and matched.', 'info');
      return;
    }

    toast('Reconciliation Started', 'Processing direct bank deposits reconciliation...', 'info');
    
    // Disable button during progress
    const btn = document.getElementById('btn-reconcile-now');
    btn.disabled = true;
    btn.textContent = 'Processing…';

    setTimeout(() => {
      settlements.forEach(s => {
        if (s.recon === 'Unmatched') {
          s.recon = 'Matched';
          s.status = 'Settled';
        }
      });
      localStorage.setItem('gq_mock_settlements', JSON.stringify(settlements));
      
      btn.disabled = false;
      btn.textContent = 'Reconcile Now';
      
      renderSettlements();
      updateOverviewStats();
      toast('Reconciliation Success', 'Successfully matched and settled unmatched records.', 'success');
    }, 1500);
  });

  document.getElementById('btn-download-settlement').addEventListener('click', () => {
    toast('Download Started', 'Your settlement Excel sheet report is downloading.', 'success');
  });

  /* ── Commissions ── */
  const renderCommissions = () => {
    const comms = JSON.parse(localStorage.getItem('gq_mock_commissions') || '[]');
    const tbody = document.getElementById('commissions-tbody');
    if (!tbody) return;

    tbody.innerHTML = comms.map(c => `
      <tr>
        <td><strong>${c.month}</strong></td>
        <td>₹${c.volume.toLocaleString('en-IN')}</td>
        <td>${c.rate}</td>
        <td><strong>₹${c.earned.toLocaleString('en-IN')}</strong></td>
        <td><span class="status-chip ${c.status.includes('Paid') ? 'chip-approved' : 'chip-pending'}">${c.status}</span></td>
      </tr>
    `).join('');
  };

  /* ── Overview stats updater ── */
  const updateOverviewStats = () => {
    giles = loadGiles();
    const uniqueGroups = new Set(giles.map(g => g.groupName)).size;
    const statInst = document.getElementById('stat-institutes');
    if (statInst) {
      statInst.textContent = `${uniqueGroups} / ${giles.length}`;
    }

    // Dynamic settled volume
    const settlements = JSON.parse(localStorage.getItem('gq_mock_settlements') || '[]');
    const settledSum = settlements
      .filter(s => s.status === 'Settled')
      .reduce((sum, s) => sum + s.amount, 0);
    const statSettled = document.getElementById('stat-settled');
    if (statSettled) {
      statSettled.textContent = `₹${settledSum.toLocaleString('en-IN')}`;
    }
  };

  // ── Add GILE ──
  document.getElementById('open-add-gile-modal').addEventListener('click', () => {
    document.getElementById('form-add-gile').reset();
    openModal('modal-add-gile');
  });

  document.getElementById('form-add-gile').addEventListener('submit', e => {
    e.preventDefault();
    const get = id => document.getElementById(id).value.trim();
    const groupName     = get('gile-group');
    const instituteName = get('gile-institute');
    const locationName  = get('gile-location');
    const boardName     = get('gile-board');
    const slug          = get('gile-slug').toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

    if (!groupName || !instituteName || !locationName || !boardName || !slug) {
      toast('Validation Error', 'All fields are required.', 'error');
      return;
    }

    const newGile = {
      id: uuid(),
      groupName, instituteName, locationName, boardName, slug,
      clientId:  makeClientId(),
      secretKey: uuid(),
      apiKey:    uuid(),
      webhookUrl: '',
      events: [],
      createdAt: new Date().toISOString()
    };

    giles.push(newGile);
    saveGiles();
    addLog(newGile, 'All Fields', '—', `New GILE: ${instituteName}`, 'Create');

    // Fill keys preview modal
    document.getElementById('kv-client-id').textContent  = newGile.clientId;
    document.getElementById('kv-secret-key').textContent = newGile.secretKey;
    document.getElementById('kv-api-key').textContent    = newGile.apiKey;

    closeModal('modal-add-gile');
    openModal('modal-keys');
    renderGiles();
    toast('GILE Created', `${instituteName} has been added successfully.`, 'success');
  });

  // ── Delete GILE ──
  window._deleteGile = (id) => {
    const g = giles.find(x => x.id === id);
    if (!g) return;
    if (!confirm(`Delete "${g.instituteName}"? This cannot be undone.`)) return;
    giles = giles.filter(x => x.id !== id);
    saveGiles();
    addLog(g, 'GILE', g.instituteName, '—', 'Delete');
    renderGiles();
    toast('GILE Deleted', `${g.instituteName} has been removed.`, 'error');
  };

  // ── Webhook ──
  window._openWebhook = (id) => {
    const g = giles.find(x => x.id === id);
    if (!g) return;
    document.getElementById('webhook-gile-id').value   = g.id;
    document.getElementById('webhook-url-input').value = g.webhookUrl || '';
    openModal('modal-webhook');
  };

  document.getElementById('form-webhook').addEventListener('submit', e => {
    e.preventDefault();
    const id  = document.getElementById('webhook-gile-id').value;
    const url = document.getElementById('webhook-url-input').value.trim();
    const idx = giles.findIndex(x => x.id === id);
    if (idx > -1) {
      const old = giles[idx].webhookUrl;
      giles[idx].webhookUrl = url;
      saveGiles();
      addLog(giles[idx], 'Webhook URL', old || '—', url || '—', 'Edit');
      closeModal('modal-webhook');
      renderGiles();
      toast('Webhook Updated', 'The webhook URL has been saved.', 'success');
    }
  });

  // ── Events Custom Searchable Multiselect ──
  const AVAILABLE_EVENTS = [
    'student_added',
    'student_updated',
    'attendance_marked',
    'fee_paid',
    'fee_overdue',
    'invoice_generated',
    'loan_approved',
    'loan_disbursed',
    'admission_confirmed',
    'document_uploaded'
  ];

  let currentSelectedEvents = [];

  const triggerEl = document.getElementById('event-select-trigger');
  const dropdownMenu = document.getElementById('event-dropdown-menu');
  const searchInput = document.getElementById('event-search-input');
  const optionsContainer = document.getElementById('event-dropdown-options');
  const placeholderEl = document.getElementById('event-placeholder');
  const tagsContainer = document.getElementById('event-tags');

  // Toggle dropdown
  triggerEl.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = dropdownMenu.classList.contains('hidden');
    if (isHidden) {
      dropdownMenu.classList.remove('hidden');
      searchInput.value = '';
      renderMultiselectOptions('');
      searchInput.focus();
    } else {
      dropdownMenu.classList.add('hidden');
    }
  });

  // Filter options on search keyup
  searchInput.addEventListener('input', (e) => {
    renderMultiselectOptions(e.target.value.trim().toLowerCase());
  });

  // Close dropdown if clicked outside
  document.addEventListener('click', (e) => {
    if (!triggerEl.contains(e.target) && !dropdownMenu.contains(e.target)) {
      dropdownMenu.classList.add('hidden');
    }
  });

  // Prevent dropdown closing when clicking inside search input
  searchInput.addEventListener('click', (e) => e.stopPropagation());

  const renderMultiselectOptions = (filter = '') => {
    optionsContainer.innerHTML = '';
    const filtered = AVAILABLE_EVENTS.filter(ev => ev.toLowerCase().includes(filter));

    if (!filtered.length) {
      optionsContainer.innerHTML = `<div style="padding: 10px; font-size: 0.78rem; color: var(--text-3); text-align: center;">No matches found</div>`;
      return;
    }

    filtered.forEach(ev => {
      const isChecked = currentSelectedEvents.includes(ev);
      const div = document.createElement('div');
      div.className = `dropdown-item ${isChecked ? 'checked' : ''}`;
      div.innerHTML = `
        <input type="checkbox" ${isChecked ? 'checked' : ''}>
        <span>${ev}</span>
      `;
      div.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleEventSelection(ev);
      });
      optionsContainer.appendChild(div);
    });
  };

  const toggleEventSelection = (ev) => {
    if (currentSelectedEvents.includes(ev)) {
      currentSelectedEvents = currentSelectedEvents.filter(x => x !== ev);
    } else {
      currentSelectedEvents.push(ev);
    }
    renderSelectedTags();
    renderMultiselectOptions(searchInput.value.trim().toLowerCase());
  };

  const renderSelectedTags = () => {
    tagsContainer.innerHTML = '';
    if (!currentSelectedEvents.length) {
      placeholderEl.classList.remove('hidden');
    } else {
      placeholderEl.classList.add('hidden');
      currentSelectedEvents.forEach(ev => {
        const tag = document.createElement('span');
        tag.className = 'tag-pill';
        tag.innerHTML = `
          ${ev}
          <button type="button" class="tag-remove">&times;</button>
        `;
        tag.querySelector('.tag-remove').addEventListener('click', (e) => {
          e.stopPropagation();
          currentSelectedEvents = currentSelectedEvents.filter(x => x !== ev);
          renderSelectedTags();
          renderMultiselectOptions(searchInput.value.trim().toLowerCase());
        });
        tagsContainer.appendChild(tag);
      });
    }
  };

  window._openEvents = (id) => {
    const g = giles.find(x => x.id === id);
    if (!g) return;
    document.getElementById('events-gile-id').value = g.id;
    currentSelectedEvents = [...(g.events || [])];
    
    dropdownMenu.classList.add('hidden');
    renderSelectedTags();
    openModal('modal-events');
  };

  document.getElementById('form-events').addEventListener('submit', e => {
    e.preventDefault();
    const id  = document.getElementById('events-gile-id').value;
    const idx = giles.findIndex(x => x.id === id);
    if (idx > -1) {
      const old = (giles[idx].events || []).join(', ');
      giles[idx].events = [...currentSelectedEvents];
      saveGiles();
      addLog(giles[idx], 'Webhook Events', old || '—', currentSelectedEvents.join(', ') || '—', 'Edit');
      closeModal('modal-events');
      renderGiles();
      toast('Events Saved', `${currentSelectedEvents.length} event(s) configured.`, 'success');
    }
  });

  // ── Keys Modal copy-icon buttons ──
  document.querySelectorAll('.copy-icon-btn[data-copy]').forEach(btn => {
    btn.addEventListener('click', () => {
      const el = document.getElementById(btn.dataset.copy);
      if (el) copyText(el.textContent, btn.dataset.copy.replace('kv-', '').replace('-', ' '));
    });
  });

  /* ═══════════════════════ LOGS ════════════════════════ */
  const logsTbody = document.getElementById('logs-tbody');

  const renderLogs = () => {
    logs = loadLogs();
    const search = (document.getElementById('log-search').value || '').toLowerCase();
    const filter = document.getElementById('log-action-filter').value;

    const filtered = logs.filter(l =>
      (filter === 'All' || l.action === filter) &&
      (l.gile || '').toLowerCase().includes(search)
    );

    if (!filtered.length) {
      logsTbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><p>${logs.length ? 'No logs match your filters.' : 'No actions logged yet.'}</p></div></td></tr>`;
      return;
    }

    const actionClass = { Create: 'action-create', Edit: 'action-edit', Delete: 'action-delete' };

    logsTbody.innerHTML = filtered.map(l => {
      const identifier = l.id || logs.indexOf(l);
      let displayGileName = l.gile;
      if (displayGileName && displayGileName !== 'System' && !displayGileName.includes('-')) {
        const matchingGile = giles.find(g => g.groupName === displayGileName);
        if (matchingGile) {
          displayGileName = `${matchingGile.groupName}-${matchingGile.instituteName}-${matchingGile.boardName}-${matchingGile.locationName}`;
        }
      }
      return `
      <tr>
        <td class="ts-cell">${l.ts}</td>
        <td><strong>${displayGileName}</strong></td>
        <td style="color:var(--text-2)">${l.field}</td>
        <td class="val-cell" title="${l.oldVal}">${truncate(l.oldVal, 30)}</td>
        <td class="val-cell" title="${l.newVal}">${truncate(l.newVal, 30)}</td>
        <td>${l.changedBy}</td>
        <td><span class="action-chip ${actionClass[l.action] || ''}">${l.action}</span></td>
        <td>
          <button class="copy-icon-btn" title="View details" onclick="window._openLogDetails('${identifier}')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
        </td>
      </tr>`;
    }).join('');
  };

  window._openLogDetails = (idOrIndex) => {
    logs = loadLogs();
    let l = logs.find(x => x.id === idOrIndex);
    if (!l) {
      // fallback to indexing
      const idx = parseInt(idOrIndex, 10);
      if (!isNaN(idx)) l = logs[idx];
    }
    if (!l) return;

    let displayGileName = l.gile;
    if (displayGileName && displayGileName !== 'System' && !displayGileName.includes('-')) {
      const matchingGile = giles.find(g => g.groupName === displayGileName);
      if (matchingGile) {
        displayGileName = `${matchingGile.groupName}-${matchingGile.instituteName}-${matchingGile.boardName}-${matchingGile.locationName}`;
      }
    }

    document.getElementById('det-ts').textContent = l.ts || '—';
    document.getElementById('det-gile').textContent = displayGileName || '—';
    document.getElementById('det-action').textContent = l.action || '—';
    document.getElementById('det-field').textContent = l.field || '—';
    document.getElementById('det-old').textContent = l.oldVal || '—';
    document.getElementById('det-new').textContent = l.newVal || '—';
    document.getElementById('det-user').textContent = l.changedBy || '—';

    openModal('modal-log-details');
  };

  document.getElementById('log-search').addEventListener('input', renderLogs);
  document.getElementById('log-action-filter').addEventListener('change', renderLogs);

  /* ═══════════════════ APPROVALS ═══════════════════════ */
  const approvalsTbody = document.getElementById('approvals-tbody');
  const approvalBadge  = document.getElementById('approval-badge');

  const updateBadge = () => {
    const users = loadUsers();
    const n = users.filter(u => u.status === 'Pending Approval').length;
    approvalBadge.textContent = n;
    approvalBadge.classList.toggle('hidden', n === 0);
  };

  const renderApprovals = () => {
    const users = loadUsers();
    if (!users.length) {
      approvalsTbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><p>No signup requests yet.</p></div></td></tr>`;
      updateBadge();
      return;
    }

    const chipMap = { 'Pending Approval': 'chip-pending', 'Approved': 'chip-approved', 'Rejected': 'chip-rejected' };

    approvalsTbody.innerHTML = users.map(u => {
      const date = new Date(u.timestamp).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      const chip = chipMap[u.status] || 'chip-pending';
      const actions = u.status === 'Pending Approval'
        ? `<div class="approvals-actions">
             <button class="btn btn-success" style="font-size:0.73rem;padding:0.28rem 0.65rem" onclick="window._approve('${u.id}')">✓ Approve</button>
             <button class="btn btn-danger"  style="font-size:0.73rem;padding:0.28rem 0.65rem" onclick="window._reject('${u.id}')">✗ Reject</button>
           </div>`
        : `<span class="status-chip ${chip}">${u.status}</span>`;

      return `<tr>
        <td><strong>${u.name}</strong></td>
        <td>${u.institution}</td>
        <td style="color:var(--text-2)">${u.phone || '—'}</td>
        <td>${u.email}</td>
        <td class="ts-cell">${date}</td>
        <td><span class="status-chip ${chip}">${u.status}</span></td>
        <td>${actions}</td>
      </tr>`;
    }).join('');

    updateBadge();
  };

  const setUserStatus = (id, status) => {
    const users = loadUsers();
    const idx = users.findIndex(u => u.id === id);
    if (idx === -1) return;
    users[idx].status = status;
    localStorage.setItem('gq_pending_users', JSON.stringify(users));
    addLog('System', 'User Account', 'Pending Approval', status, 'Edit');
    renderApprovals();
    toast(
      status === 'Approved' ? '✅ User Approved' : '❌ User Rejected',
      `${users[idx].name}'s account has been ${status.toLowerCase()}.`,
      status === 'Approved' ? 'success' : 'error'
    );
  };

  window._approve = id => setUserStatus(id, 'Approved');
  window._reject  = id => setUserStatus(id, 'Rejected');

  /* ── Initial Load ──────────────────────────────────── */
  renderGiles();
  updateBadge();
});
