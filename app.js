// ScoutBudget — Scouting America Budget Planner
// Client-side only, persists to localStorage

const STORAGE_KEY = 'scoutbudget_data';

const DEFAULT_TEMPLATES = {
  scoutmaster: {
    title: 'Troop Annual Budget — Scoutmaster',
    categories: [
      {
        name: 'Rank Advancement',
        items: [
          { name: 'Scout rank handbook', qty: 10, cost: 20.00, freq: 1, desc: 'Handbooks for new Scouts' },
          { name: 'Rank patch & badge costs', qty: 15, cost: 5.00, freq: 1, desc: 'Tenderfoot through Eagle' },
          { name: 'Court of Honor supplies', qty: 4, cost: 75.00, freq: 1, desc: 'Invitations, refreshments, decorations' },
        ]
      },
      {
        name: 'Merit Badges',
        items: [
          { name: 'Merit badge pamphlets', qty: 30, cost: 5.99, freq: 1, desc: 'Various badges throughout the year' },
          { name: 'Merit badge sash', qty: 5, cost: 12.00, freq: 1, desc: 'For Scouts earning multiple badges' },
          { name: 'MB counselor registration', qty: 1, cost: 0, freq: 1, desc: 'YPT and background checks' },
        ]
      },
      {
        name: 'Camping & Outings',
        items: [
          { name: 'Summer camp fees', qty: 20, cost: 350.00, freq: 1, desc: 'Week-long summer camp' },
          { name: 'Monthly campout fees', qty: 20, cost: 25.00, freq: 12, desc: 'Food, campsite, transportation' },
          { name: 'High adventure base', qty: 8, cost: 1200.00, freq: 1, desc: 'Philmont / Sea Base / Northern Tier' },
          { name: 'Camping equipment rental', qty: 1, cost: 200.00, freq: 1, desc: 'Tents, stoves for new Scouts' },
        ]
      },
      {
        name: 'Awards & Recognition',
        items: [
          { name: 'Scout Spirit awards', qty: 12, cost: 15.00, freq: 1, desc: 'Monthly Scout Spirit recognition' },
          { name: 'Eagle Scout ceremony', qty: 2, cost: 300.00, freq: 1, desc: 'Court of Honor for Eagle Scouts' },
          { name: 'Service star pins', qty: 10, cost: 3.00, freq: 1, desc: '1-year, 3-year, 5-year pins' },
        ]
      },
      {
        name: 'Training & Youth Protection',
        items: [
          { name: 'Youth Protection Training', qty: 10, cost: 0, freq: 1, desc: 'Online YPT renewal' },
          { name: 'Wood Badge course', qty: 2, cost: 275.00, freq: 1, desc: 'Adult leader training' },
          { name: 'Introduction to Outdoor Leader Skills', qty: 3, cost: 45.00, freq: 1, desc: 'IOLS for new ASMs' },
        ]
      },
      {
        name: 'Insurance & Registrations',
        items: [
          { name: 'BSA annual registration', qty: 25, cost: 85.00, freq: 1, desc: 'Youth and adult registration' },
          { name: 'Troop accident insurance', qty: 1, cost: 250.00, freq: 1, desc: 'Supplemental accident coverage' },
        ]
      },
      {
        name: 'Communications',
        items: [
          { name: 'Troop website hosting', qty: 1, cost: 120.00, freq: 1, desc: 'Annual domain and hosting' },
          { name: 'Newsletter printing', qty: 12, cost: 25.00, freq: 1, desc: 'Monthly troop newsletter' },
        ]
      },
    ]
  },
  quartermaster: {
    title: 'Troop Equipment Budget — Quartermaster',
    categories: [
      {
        name: 'Trailer & Transport',
        items: [
          { name: 'Trailer maintenance', qty: 1, cost: 500.00, freq: 1, desc: 'Tires, bearings, lights, paint' },
          { name: 'Trailer insurance', qty: 1, cost: 350.00, freq: 1, desc: 'Annual insurance premium' },
          { name: 'Trailer registration', qty: 1, cost: 75.00, freq: 1, desc: 'DMV registration fees' },
          { name: 'Hitch lock & security', qty: 1, cost: 45.00, freq: 1, desc: 'Theft prevention' },
        ]
      },
      {
        name: 'Cooking Gear (Chuck Boxes)',
        items: [
          { name: 'Propane stoves (2-burner)', qty: 4, cost: 85.00, freq: 1, desc: 'Coleman or similar' },
          { name: 'Propane fuel tanks', qty: 24, cost: 8.00, freq: 1, desc: '16oz cylinders' },
          { name: 'Cook kits (pots/pans)', qty: 4, cost: 65.00, freq: 1, desc: 'Aluminum nesting cook sets' },
          { name: 'Utensil sets', qty: 6, cost: 25.00, freq: 1, desc: 'Spatulas, ladles, tongs, can openers' },
          { name: 'Coolers (large)', qty: 4, cost: 55.00, freq: 1, desc: '72qt coolers for perishables' },
          { name: 'Water jugs (5-gal)', qty: 6, cost: 18.00, freq: 1, desc: 'Collapsible water carriers' },
          { name: 'Dutch ovens', qty: 3, cost: 75.00, freq: 1, desc: 'Lodge 12-inch deep' },
        ]
      },
      {
        name: 'Tents & Sleeping',
        items: [
          { name: 'Two-person tents', qty: 10, cost: 140.00, freq: 1, desc: 'Replacement / new Scouts' },
          { name: 'Dining fly / tarp', qty: 3, cost: 65.00, freq: 1, desc: '12x12 dining shelters' },
          { name: 'Ground cloths', qty: 10, cost: 15.00, freq: 1, desc: 'Footprints for tents' },
          { name: 'Sleeping bag (mummy)', qty: 5, cost: 85.00, freq: 1, desc: '20°F rated for loaner program' },
        ]
      },
      {
        name: 'Tools & Maintenance',
        items: [
          { name: 'Axe / hatchet', qty: 3, cost: 35.00, freq: 1, desc: 'Camp axes with sheaths' },
          { name: 'Shovels & rakes', qty: 4, cost: 22.00, freq: 1, desc: 'Camp site maintenance' },
          { name: 'Rope & paracord', qty: 10, cost: 12.00, freq: 1, desc: 'Various lengths' },
          { name: 'Duct tape (bulk)', qty: 6, cost: 8.00, freq: 1, desc: 'The universal repair tool' },
          { name: 'Tent repair kit', qty: 3, cost: 18.00, freq: 1, desc: 'Pole splints, patches, seam sealer' },
        ]
      },
      {
        name: 'Safety & First Aid',
        items: [
          { name: 'First aid kits (troop size)', qty: 2, cost: 65.00, freq: 1, desc: 'Comprehensive troop kits' },
          { name: 'First aid refill supplies', qty: 1, cost: 45.00, freq: 1, desc: 'Bandages, ointment, wipes' },
          { name: 'Fire extinguisher', qty: 2, cost: 35.00, freq: 1, desc: 'For trailer and cooking area' },
          { name: 'Bear bags / rope', qty: 4, cost: 28.00, freq: 1, desc: 'Wildlife-safe food storage' },
        ]
      },
      {
        name: 'Lighting & Electronics',
        items: [
          { name: 'LED lanterns', qty: 6, cost: 25.00, freq: 1, desc: 'Battery-powered camp lighting' },
          { name: 'Headlamps', qty: 10, cost: 18.00, freq: 1, desc: 'For loaner program' },
          { name: 'Batteries (assorted)', qty: 1, cost: 80.00, freq: 1, desc: 'AA, AAA bulk packs' },
          { name: 'Solar charger', qty: 1, cost: 45.00, freq: 1, desc: 'For extended trips' },
        ]
      },
      {
        name: 'Flags & Ceremonial',
        items: [
          { name: 'U.S. flag set', qty: 1, cost: 85.00, freq: 1, desc: 'Indoor display with pole and stand' },
          { name: 'Troop flag', qty: 1, cost: 55.00, freq: 1, desc: 'Custom troop flag replacement' },
          { name: 'Flagpole (portable)', qty: 1, cost: 120.00, freq: 1, desc: 'Sectional aluminum pole' },
        ]
      },
    ]
  }
};

let state = {
  role: null,
  title: '',
  troopNumber: '',
  fiscalYear: new Date().getFullYear(),
  preparedBy: '',
  date: new Date().toISOString().split('T')[0],
  notes: '',
  categories: [],
  collapsed: new Set()
};

// ─── DEVICE DETECTION ───
function detectMobile() {
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const isSmallScreen = window.innerWidth <= 768;
  const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  if (isTouchDevice && (isSmallScreen || isMobileUA)) {
    document.body.classList.add('mobile');
  } else {
    document.body.classList.remove('mobile');
  }
}

// ─── INIT ───
function init() {
  detectMobile();
  window.addEventListener('resize', detectMobile);

  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      state = { ...state, ...parsed, collapsed: new Set(parsed.collapsed || []) };
      showScreen('screen-budget');
      renderBudget();
      populateMetaFields();
    } catch (e) {
      console.error('Failed to load saved budget:', e);
    }
  }

  bindEvents();
  document.getElementById('budget-date').value = state.date;
}

// ─── SCREEN MANAGEMENT ───
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('screen-active'));
  document.getElementById(id).classList.add('screen-active');
}

// ─── ROLE SELECTION ───
function selectRole(role) {
  if (role === 'venturing') { window.openVenturing(); return; }
  state.role = role;
  const tpl = DEFAULT_TEMPLATES[role];
  state.title = tpl.title;
  state.categories = tpl.categories.map(cat => ({
    ...cat,
    id: generateId(),
    items: cat.items.map(it => ({ ...it, id: generateId() }))
  }));
  // Collapse all categories by default — user clicks header to expand
  state.collapsed.clear();
  state.categories.forEach(cat => state.collapsed.add(cat.id));

  showScreen('screen-budget');
  document.getElementById('budget-title').textContent = state.title;
  document.getElementById('role-badge').textContent = role === 'scoutmaster' ? 'Scoutmaster' : 'Quartermaster';
  populateMetaFields();
  renderBudget();
  saveState();
}

function generateId() {
  return Math.random().toString(36).substring(2, 10);
}

function populateMetaFields() {
  document.getElementById('troop-number').value = state.troopNumber;
  document.getElementById('fiscal-year').value = state.fiscalYear;
  document.getElementById('prepared-by').value = state.preparedBy;
  document.getElementById('budget-date').value = state.date;
  document.getElementById('budget-notes').value = state.notes;
}

// ─── RENDERING ───
function renderBudget() {
  const sheet = document.getElementById('budget-sheet');
  sheet.innerHTML = '';

  state.categories.forEach(cat => {
    const catEl = document.createElement('div');
    catEl.className = 'category' + (state.collapsed.has(cat.id) ? ' collapsed' : '');

    const catTotal = cat.items.reduce((sum, it) => sum + it.qty * it.cost * it.freq, 0);

    const itemsHtml = cat.items.length === 0
      ? '<div class="empty-category">No items yet. Click "+ Add Line Item" to get started.</div>'
      : cat.items.map(it => renderLineCard(it)).join('');

    catEl.innerHTML = `
      <div class="category-header" data-cat="${cat.id}">
        <div class="category-name">
          <span class="category-toggle">▼</span>
          ${escapeHtml(cat.name)}
        </div>
        <div class="category-total">${fmtMoney(catTotal)}</div>
      </div>
      <div class="category-items">
        ${itemsHtml}
      </div>
    `;

    sheet.appendChild(catEl);
  });

  updateGrandTotal();
  bindCategoryToggles();
  bindCardInputs();
  bindDeleteButtons();
  bindCardClickProtection();
}

function renderLineCard(it) {
  const total = it.qty * it.cost * it.freq;
  const freqLabel = { 1: 'one-time', 12: 'monthly', 4: 'quarterly', 2: 'bi-annual', 52: 'weekly' }[it.freq] || 'custom';
  return `
    <div class="line-card" data-id="${it.id}">
      <div class="line-card-header">
        <div>
          <div class="line-card-title">${escapeHtml(it.name)}</div>
          ${it.desc ? `<div class="line-card-desc">${escapeHtml(it.desc)}</div>` : ''}
        </div>
        <button class="line-card-delete" data-del="${it.id}" title="Delete item">🗑️</button>
      </div>
      <div class="line-fields">
        <div class="line-field">
          <label for="qty-${it.id}">Qty</label>
          <input type="number" id="qty-${it.id}" data-field="qty" value="${it.qty}" min="0" step="any">
        </div>
        <div class="line-field">
          <label for="cost-${it.id}">Unit Cost ($)</label>
          <input type="number" id="cost-${it.id}" data-field="cost" value="${it.cost.toFixed(2)}" min="0" step="0.01">
        </div>
        <div class="line-field full-width">
          <label>Line Total</label>
          <div class="value-display total">${fmtMoney(total)}</div>
          <div class="freq-note">${freqLabel}${it.freq !== 1 ? ' · ' + it.freq + '×/year' : ''}</div>
        </div>
      </div>
    </div>
  `;
}

function updateGrandTotal() {
  const total = state.categories.reduce((sum, cat) =>
    sum + cat.items.reduce((s, it) => s + it.qty * it.cost * it.freq, 0), 0);
  document.getElementById('total-budget').textContent = fmtMoney(total);
}

function fmtMoney(n) {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ─── BINDINGS ───
function bindEvents() {
  // Role cards
  document.querySelectorAll('.role-card').forEach(card => {
    card.addEventListener('click', () => selectRole(card.dataset.role));
  });

  // Toolbar
  document.getElementById('btn-add-line').addEventListener('click', () => openModal('modal-line'));
  document.getElementById('btn-add-category').addEventListener('click', () => openModal('modal-category'));
  document.getElementById('btn-new-budget').addEventListener('click', () => {
    if (confirm('Start a new budget? Your current work will be lost.')) {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    }
  });
  document.getElementById('btn-export-csv').addEventListener('click', exportCSV);
  document.getElementById('btn-import-csv').addEventListener('click', () => document.getElementById('file-import').click());
  document.getElementById('file-import').addEventListener('change', importCSV);
  document.getElementById('btn-print').addEventListener('click', () => window.print());

  // Meta fields
  ['troop-number', 'fiscal-year', 'prepared-by', 'budget-date'].forEach(id => {
    document.getElementById(id).addEventListener('change', (e) => {
      const key = id.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      state[key] = e.target.value;
      saveState();
    });
  });

  // Title
  document.getElementById('budget-title').addEventListener('blur', (e) => {
    state.title = e.target.textContent.trim();
    saveState();
  });

  // Notes
  document.getElementById('budget-notes').addEventListener('input', (e) => {
    state.notes = e.target.value;
    saveState();
  });

  // Modal: line item
  document.getElementById('btn-save-line').addEventListener('click', saveLineItem);
  document.querySelector('#modal-line .modal-cancel').addEventListener('click', () => closeModal('modal-line'));
  document.querySelector('#modal-line .modal-close').addEventListener('click', () => closeModal('modal-line'));

  // Modal: category
  document.getElementById('btn-save-category').addEventListener('click', saveCategory);
  document.querySelector('#modal-category .modal-cancel').addEventListener('click', () => closeModal('modal-category'));
  document.querySelector('#modal-category .modal-close').addEventListener('click', () => closeModal('modal-category'));

  // Close modals on backdrop click
  document.querySelectorAll('.modal').forEach(m => {
    m.addEventListener('click', (e) => { if (e.target === m) closeModal(m.id); });
  });

  // Enter key in modals
  document.querySelectorAll('.modal input').forEach(inp => {
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.closest('.modal').querySelector('.btn-primary').click(); });
  });
}

function bindCategoryToggles() {
  document.querySelectorAll('.category-header').forEach(hdr => {
    hdr.addEventListener('click', () => {
      const id = hdr.dataset.cat;
      const cat = state.categories.find(c => c.id === id);
      if (!cat) return;
      if (state.collapsed.has(id)) state.collapsed.delete(id);
      else state.collapsed.add(id);
      hdr.closest('.category').classList.toggle('collapsed');
      saveState();
    });
  });
}

// Prevent clicks inside cards from collapsing categories
function bindCardClickProtection() {
  document.querySelectorAll('.category-items').forEach(items => {
    items.addEventListener('click', (e) => e.stopPropagation());
  });
}

function bindCardInputs() {
  document.querySelectorAll('.line-card input').forEach(inp => {
    inp.addEventListener('click', (e) => e.stopPropagation());
    inp.addEventListener('change', (e) => {
      const id = e.target.closest('.line-card').dataset.id;
      const field = e.target.dataset.field;
      const cat = state.categories.find(c => c.items.some(it => it.id === id));
      if (!cat) return;
      const item = cat.items.find(it => it.id === id);
      item[field] = parseFloat(e.target.value) || 0;
      renderBudget();
      saveState();
    });
  });
}

function bindDeleteButtons() {
  document.querySelectorAll('[data-del]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.del;
      state.categories.forEach(cat => {
        cat.items = cat.items.filter(it => it.id !== id);
      });
      renderBudget();
      saveState();
    });
  });
}

// ─── MODALS ───
function openModal(id) {
  document.getElementById(id).classList.add('show');
  if (id === 'modal-line') populateLineCategories();
  const firstInput = document.querySelector(`#${id} input, #${id} select`);
  if (firstInput) setTimeout(() => firstInput.focus(), 50);
}

function closeModal(id) {
  document.getElementById(id).classList.remove('show');
  document.querySelectorAll(`#${id} input, #${id} textarea`).forEach(el => {
    if (el.tagName === 'INPUT' && el.type === 'number') el.value = el.id === 'line-qty' ? '1' : '0';
    else el.value = '';
  });
}

function populateLineCategories() {
  const sel = document.getElementById('line-category');
  sel.innerHTML = state.categories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
}

function saveLineItem() {
  const catId = document.getElementById('line-category').value;
  const name = document.getElementById('line-name').value.trim();
  const qty = parseFloat(document.getElementById('line-qty').value) || 0;
  const cost = parseFloat(document.getElementById('line-cost').value) || 0;
  const freq = parseFloat(document.getElementById('line-freq').value) || 1;
  const desc = document.getElementById('line-desc').value.trim();

  if (!name) {
    alert('Please enter an item name.');
    return;
  }

  const cat = state.categories.find(c => c.id === catId);
  if (cat) {
    cat.items.push({ id: generateId(), name, qty, cost, freq, desc });
    renderBudget();
    saveState();
    closeModal('modal-line');
  }
}

function saveCategory() {
  const name = document.getElementById('cat-name').value.trim();
  if (!name) {
    alert('Please enter a category name.');
    return;
  }
  state.categories.push({ id: generateId(), name, items: [] });
  renderBudget();
  saveState();
  closeModal('modal-category');
}

// ─── SAVE / LOAD ───
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    ...state,
    collapsed: Array.from(state.collapsed)
  }));
}

// ─── EXPORT CSV ───
function exportCSV() {
  let csv = 'ScoutBudget Export\n';
  csv += `Title,${state.title}\n`;
  csv += `Troop,${state.troopNumber}\n`;
  csv += `Fiscal Year,${state.fiscalYear}\n`;
  csv += `Prepared By,${state.preparedBy}\n`;
  csv += `Date,${state.date}\n`;
  csv += `Role,${state.role}\n\n`;
  csv += 'Category,Item,Description,Quantity,Unit Cost,Frequency,Line Total\n';

  let grandTotal = 0;

  state.categories.forEach(cat => {
    const catTotal = cat.items.reduce((s, it) => s + it.qty * it.cost * it.freq, 0);
    grandTotal += catTotal;

    cat.items.forEach(it => {
      const total = it.qty * it.cost * it.freq;
      const freqLabel = { 1: 'once', 12: 'monthly', 4: 'quarterly', 2: 'bi-annual', 52: 'weekly' }[it.freq] || it.freq;
      csv += `"${cat.name}","${it.name}","${it.desc || ''}",${it.qty},${it.cost.toFixed(2)},"${freqLabel}",${total.toFixed(2)}\n`;
    });
    csv += `"${cat.name} — Subtotal","","","","","",${catTotal.toFixed(2)}\n`;
  });

  csv += `\n"GRAND TOTAL","","","","","",${grandTotal.toFixed(2)}\n`;
  csv += `\nNotes\n"${state.notes.replace(/"/g, '""')}"\n`;

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ScoutBudget_${state.troopNumber || 'Troop'}_${state.fiscalYear}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── IMPORT CSV ───
function importCSV(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const text = event.target.result;
      const lines = parseCSVLines(text);

      // Parse header metadata
      let title = '', troop = '', fiscalYear = '', preparedBy = '', date = '', role = '';
      let dataStartIndex = 0;

      for (let i = 0; i < lines.length; i++) {
        const cells = lines[i];
        if (cells.length >= 2) {
          const key = cells[0].replace(/"/g, '').trim();
          const val = cells[1].replace(/"/g, '').trim();
          if (key === 'Title') title = val;
          else if (key === 'Troop') troop = val;
          else if (key === 'Fiscal Year') fiscalYear = val;
          else if (key === 'Prepared By') preparedBy = val;
          else if (key === 'Date') date = val;
          else if (key === 'Role') role = val;
        }
        if (cells[0] && cells[0].replace(/"/g, '').trim() === 'Category') {
          dataStartIndex = i + 1;
          break;
        }
      }

      // Parse data rows
      const categories = [];
      const catMap = new Map();
      const freqReverse = { once: 1, monthly: 12, quarterly: 4, 'bi-annual': 2, weekly: 52 };

      for (let i = dataStartIndex; i < lines.length; i++) {
        const cells = lines[i];
        if (cells.length < 7) continue;
        const catName = cells[0].replace(/"/g, '').trim();
        const itemName = cells[1].replace(/"/g, '').trim();
        const desc = cells[2].replace(/"/g, '').trim();
        const qty = parseFloat(cells[3]) || 0;
        const cost = parseFloat(cells[4]) || 0;
        const freqLabel = cells[5].replace(/"/g, '').trim().toLowerCase();
        const freq = freqReverse[freqLabel] || parseFloat(freqLabel) || 1;

        if (!catName || catName.includes('Subtotal') || catName === 'GRAND TOTAL') continue;
        if (!itemName) continue;

        if (!catMap.has(catName)) {
          const cat = { id: generateId(), name: catName, items: [] };
          catMap.set(catName, cat);
          categories.push(cat);
        }
        catMap.get(catName).items.push({
          id: generateId(), name: itemName, qty, cost, freq, desc
        });
      }

      if (categories.length === 0) {
        alert('No valid budget data found in the CSV. Make sure it is a ScoutBudget export.');
        return;
      }

      // Update state
      state.title = title || 'Imported Budget';
      state.troopNumber = troop;
      state.fiscalYear = fiscalYear ? parseInt(fiscalYear) : new Date().getFullYear();
      state.preparedBy = preparedBy;
      state.date = date || new Date().toISOString().split('T')[0];
      state.role = role || state.role;
      state.categories = categories;
      state.collapsed.clear();
      state.categories.forEach(cat => state.collapsed.add(cat.id));

      // Parse notes (after "Notes" header)
      let notes = '';
      for (let i = dataStartIndex; i < lines.length; i++) {
        const cells = lines[i];
        if (cells[0] && cells[0].replace(/"/g, '').trim() === 'Notes' && cells[1]) {
          notes = cells[1].replace(/"/g, '').trim();
          break;
        }
      }
      state.notes = notes;

      // Render
      showScreen('screen-budget');
      document.getElementById('budget-title').textContent = state.title;
      document.getElementById('role-badge').textContent = state.role === 'scoutmaster' ? 'Scoutmaster' : (state.role === 'quartermaster' ? 'Quartermaster' : 'Budget');
      populateMetaFields();
      renderBudget();
      saveState();
      alert(`Imported ${categories.length} categories with ${categories.reduce((s, c) => s + c.items.length, 0)} items.`);
    } catch (err) {
      console.error('Import error:', err);
      alert('Failed to import CSV. Make sure it is a valid ScoutBudget export file.');
    }
  };
  reader.readAsText(file);
  e.target.value = ''; // reset so same file can be re-selected
}

// Simple CSV line parser that handles quoted fields
function parseCSVLines(text) {
  const lines = [];
  const rows = text.split(/\r?\n/);
  for (const row of rows) {
    if (!row.trim()) continue;
    const cells = [];
    let cell = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '"') {
        if (inQuotes && row[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cells.push(cell);
        cell = '';
      } else {
        cell += ch;
      }
    }
    cells.push(cell);
    lines.push(cells);
  }
  return lines;
}

// ─── START ───
init();

