// ScoutBudget — Venturing Crew role
// Self-contained module. Uses its own storage key so the Scoutmaster and
// Quartermaster budgets are never touched.

(function () {
  'use strict';

  const V_KEY = 'scoutbudget_venturing';
  const MODE_KEY = 'scoutbudget_mode';

  // Cost lines from the Venturing Activity Planning Worksheet ("How much will it cost?")
  const ACTIVITY_LINES = [
    'Transportation', 'Lodging', 'Food', 'Training', 'Use or Participation Fees',
    'Insurance', 'Equipment Purchase or Rental', 'Side Trips and Tours', 'Promotion', 'Contingency'
  ];

  const STATUSES = ['Draft', 'Submitted', 'Approved', 'Closed'];
  const LINE_STATUS = ['Estimated', 'Confirmed', 'Unknown'];

  // Program expense rows of the Crew Operating Budget Worksheet (Form 510-279).
  // count: which crew count fills "No. of Venturers/Adults" by default.
  const OP_EXPENSES = [
    { key: 'regYouth', label: 'Registration - Youth', desc: 'National membership fee, total youth', count: 'youth' },
    { key: 'regAdult', label: 'Registration - Adult', desc: 'National membership fee, total adults', count: 'adult' },
    { key: 'magazine', label: 'Scout Life magazine (optional)', desc: 'Total subscriptions', count: 'manual' },
    { key: 'charter', label: 'Unit renewal fee', desc: 'Yearly flat fee paid at charter renewal', count: 'flat' },
    { key: 'activityFee', label: 'Council program fee (only if billed separately)', desc: 'Leave blank if your council\'s per-member amount already includes it', count: 'members' },
    { key: 'awards', label: 'Awards & ranks', desc: 'Venturing, Discovery, Pathfinder and Summit ranks; other awards', count: 'members' },
    { key: 'district', label: 'District & council events', desc: 'Venturing events, rendezvous', count: 'members' },
    { key: 'districtOther', label: 'District & council events', desc: 'Other', count: 'members' },
    { key: 'special', label: 'Special activities', desc: '', count: 'members' },
    { key: 'handbooks', label: 'Handbooks', desc: 'Venturing Handbook for each new Venturer', count: 'manual' },
    { key: 'training', label: 'Youth training', desc: 'ILSC, NYLT, NAYLE, Wilderness First Aid, Leave No Trace', count: 'manual' },
    { key: 'equipment', label: 'Crew equipment purchases', desc: 'Tents, cook stoves, etc.', count: 'flat' },
    { key: 'advisorCamp', label: 'Advisor camp & training fees', desc: 'Camp fees, Wood Badge, Philmont Training Center', count: 'manual' },
    { key: 'advisorRecog', label: 'Advisor recognition', desc: 'Thank-yous and recognition for Advisors and volunteers', count: 'flat' },
  ];

  // Descriptions copied from the original 510-279 sample. Saved crews that still
  // have one of these get the current wording on load.
  const OLD_DESCS = {
    regYouth: ['Total youth'], regAdult: ['Total adults'], charter: ['Yearly flat fee'],
    activityFee: ['Yearly per primary registered person', 'Yearly per registered member, set by your council'], awards: ['Purchase through Scout Shop'],
    district: ['Camporees'], handbooks: ['One for each new Venturer'],
    training: ['ILSC, Powder Horn, Kodiak, NYLT, NAYLE, etc.'], advisorCamp: [''],
    advisorRecog: ['Thank yous, veterans awards, etc.']
  };
  // Scouting America national fees effective January 1, 2027 (per year).
  // Council program fees vary and are entered by the crew.
  const FEES_2027 = { youth: 96, adult: 72, unit: 120 };
  const CARD_FEE_PCT = 3;

  const OLD_HIGH_ADVENTURE = 'Philmont, Sea Base, Northern Tier, jamboree, etc.';
  const HIGH_ADVENTURE = 'Philmont, Sea Base, Northern Tier, Summit Bechtel Reserve, National Jamboree';

  // ─── STATE ───
  let crew = load();
  let tab = 'info';
  let currentActivityId = null;
  let returnScreen = 'screen-role';

  function blankCrew() {
    const year = new Date().getFullYear();
    const ops = {};
    OP_EXPENSES.forEach(r => { ops[r.key] = { cost: '', count: '', desc: r.desc }; });
    return {
      version: 1,
      info: {
        crewNumber: '', charteredOrg: '', district: '', programYear: String(year), renewalDue: '',
        youth: '', adults: '',
        advisor: '', associateAdvisor: '', committeeChair: '',
        president: '', vpProgram: '', vpAdmin: '', vpComms: '', treasurer: '', fundraiserChair: ''
      },
      activities: [],
      operating: {
        expenses: ops,
        extraExpenses: [],
        manualActivities: [],
        activityBasis: 'full',
        duesRate: '', duesCount: '', surplus: '', otherIncomeLabel: 'Other income source', otherIncome: '',
        includeParticipantIncome: true,
        commission: '', fundraiserMembers: '',
        campFee: '', campCount: '',
        highAdventureCost: '', highAdventureCount: '', highAdventureDesc: HIGH_ADVENTURE,
        payByCard: false,
        dateCompleted: '', notes: ''
      },
      position: {
        asOf: today(), balance: '', committed: [], owed: [], restricted: [], notes: ''
      },
      ledger: [],
      report: { from: '', to: today() }
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(V_KEY);
      if (raw) return migrate(Object.assign(blankCrew(), JSON.parse(raw)));
    } catch (e) { console.error('Venturing data could not be loaded', e); }
    return blankCrew();
  }

  function migrate(c) {
    const ops = c.operating && c.operating.expenses;
    if (ops) {
      OP_EXPENSES.forEach(r => {
        if (!ops[r.key]) ops[r.key] = { cost: '', count: '', desc: r.desc };
        else if ((OLD_DESCS[r.key] || []).includes(ops[r.key].desc)) ops[r.key].desc = r.desc;
      });
    }
    if (c.operating && c.operating.highAdventureDesc === OLD_HIGH_ADVENTURE) c.operating.highAdventureDesc = HIGH_ADVENTURE;
    return c;
  }

  function save() {
    try { localStorage.setItem(V_KEY, JSON.stringify(crew)); } catch (e) { console.error(e); }
  }

  // ─── HELPERS ───
  function today() { return new Date().toISOString().split('T')[0]; }
  function uid() { return Math.random().toString(36).slice(2, 10); }
  function num(v) { const n = parseFloat(v); return isFinite(n) ? n : 0; }
  function money(n) {
    const v = Math.round((n || 0) * 100) / 100;
    return (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function fmtDate(d) {
    if (!d) return '';
    const p = d.split('-');
    return p.length === 3 ? `${+p[1]}/${+p[2]}/${p[0]}` : d;
  }
  function crewLabel() { return crew.info.crewNumber ? `Crew ${crew.info.crewNumber}` : 'Venturing Crew'; }
  function fileBase(s) { return (s || 'Crew').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, ''); }

  // Path binding: data-k="activities.0.lines.3.youthRate"
  function getParent(path) {
    const parts = path.split('.');
    let o = crew;
    for (let i = 0; i < parts.length - 1; i++) {
      if (o == null) return [null, null];
      o = o[parts[i]];
    }
    return [o, parts[parts.length - 1]];
  }
  function val(path) { const [o, k] = getParent(path); return o ? o[k] : ''; }

  function input(path, opts) {
    opts = opts || {};
    const v = val(path);
    const type = opts.type || 'text';
    const attrs = [
      `data-k="${esc(path)}"`,
      `id="vk-${esc(path).replace(/\./g, '-')}"`,
      opts.placeholder ? `placeholder="${esc(opts.placeholder)}"` : '',
      opts.label ? `aria-label="${esc(opts.label)}"` : '',
      type === 'number' ? 'inputmode="decimal" step="any" min="0"' : '',
      opts.cls ? `class="${opts.cls}"` : '',
      (v === '' || v == null) ? 'data-empty' : ''
    ].join(' ');
    if (type === 'textarea') return `<textarea ${attrs} rows="${opts.rows || 3}">${esc(v)}</textarea>`;
    if (type === 'select') {
      return `<select ${attrs}>${opts.options.map(o => {
        const ov = typeof o === 'object' ? o.value : o;
        const ol = typeof o === 'object' ? o.label : o;
        return `<option value="${esc(ov)}"${String(v) === String(ov) ? ' selected' : ''}>${esc(ol)}</option>`;
      }).join('')}</select>`;
    }
    if (type === 'checkbox') return `<input type="checkbox" ${attrs}${v ? ' checked' : ''}>`;
    return `<input type="${type}" value="${esc(v)}" ${attrs}>`;
  }

  function field(label, path, opts) {
    return `<label class="v-field"><span>${esc(label)}</span>${input(path, Object.assign({ label }, opts || {}))}</label>`;
  }

  // ─── CALCULATIONS ───
  function attendees(a) { return num(a.youth) + num(a.adults); }

  function lineTotal(a, ln, subtotalNoPct) {
    if (ln.basis === 'shared') return num(ln.amount);
    if (ln.basis === 'percent') return subtotalNoPct * num(ln.percent) / 100;
    return num(ln.youthRate) * num(a.youth) + num(ln.adultRate) * num(a.adults);
  }

  function activityCalc(a) {
    const people = attendees(a);
    const base = a.lines.filter(l => l.basis !== 'percent')
      .reduce((s, l) => s + lineTotal(a, l, 0), 0);
    const lines = a.lines.map(l => {
      const total = lineTotal(a, l, base);
      const actual = actualForLine(a.id, l.id);
      return { line: l, total, perPerson: people ? total / people : 0, actual };
    });
    const total = lines.reduce((s, x) => s + x.total, 0);
    const crewFunds = num(a.funding.crewFunds);
    const fundraising = num(a.funding.fundraising);
    const other = num(a.funding.other);
    const participantShare = Math.max(0, total - crewFunds - fundraising - other);
    const perParticipant = people ? participantShare / people : 0;
    const scheduled = a.payments.reduce((s, p) => s + num(p.amount), 0);
    const actualSpent = lines.reduce((s, x) => s + x.actual, 0) + actualForLine(a.id, '');
    const collected = crew.ledger.filter(t => t.type === 'in' && t.activityId === a.id)
      .reduce((s, t) => s + num(t.amount), 0);
    const unknown = a.lines.filter(l => l.status === 'Unknown').length;
    return { people, lines, total, perPerson: people ? total / people : 0, crewFunds, fundraising, other,
      participantShare, perParticipant, scheduled, actualSpent, collected, unknown };
  }

  function actualForLine(activityId, lineId) {
    return crew.ledger
      .filter(t => t.type === 'out' && t.activityId === activityId && (t.lineId || '') === (lineId || ''))
      .reduce((s, t) => s + num(t.amount), 0);
  }

  function opCount(row, key) {
    const e = crew.operating.expenses[key];
    if (e.count !== '' && e.count != null) return num(e.count);
    if (row.count === 'youth') return num(crew.info.youth);
    if (row.count === 'adult') return num(crew.info.adults);
    if (row.count === 'members') return num(crew.info.youth) + num(crew.info.adults);
    if (row.count === 'flat') return 1;
    return 0;
  }

  function opActivities() {
    const op = crew.operating;
    const fromBudgets = crew.activities.filter(a => a.includeInAnnual).map(a => {
      const c = activityCalc(a);
      const amount = op.activityBasis === 'crew' ? c.crewFunds + c.fundraising : c.total;
      return {
        label: a.name || 'Untitled activity', location: a.location, status: a.status,
        perPerson: c.people ? amount / c.people : 0, count: c.people, total: amount,
        participantShare: c.participantShare, auto: true
      };
    });
    const manual = op.manualActivities.map((m, i) => ({
      label: m.label, location: m.location, perPerson: num(m.cost), count: num(m.count),
      total: num(m.cost) * num(m.count), idx: i, auto: false
    }));
    return fromBudgets.concat(manual);
  }

  function operatingCalc() {
    const op = crew.operating;
    const rows = OP_EXPENSES.map(r => {
      const e = op.expenses[r.key];
      const count = opCount(r, r.key);
      return { row: r, e, count, total: num(e.cost) * count };
    });
    const extras = op.extraExpenses.map(x => ({ x, total: num(x.cost) * num(x.count) }));
    const acts = opActivities();
    const renewalBase = rows.filter(r => ['regYouth', 'regAdult', 'charter'].includes(r.row.key)).reduce((s, r) => s + r.total, 0);
    const cardFee = op.payByCard ? renewalBase * CARD_FEE_PCT / 100 : 0;
    const expenseTotal = rows.reduce((s, r) => s + r.total, 0) + cardFee
      + extras.reduce((s, r) => s + r.total, 0)
      + acts.reduce((s, r) => s + r.total, 0);
    const dues = num(op.duesRate) * num(op.duesCount);
    const participantIncome = op.activityBasis === 'full' && op.includeParticipantIncome
      ? crew.activities.filter(a => a.includeInAnnual).reduce((s, a) => s + activityCalc(a).participantShare, 0)
      : 0;
    const income = dues + num(op.surplus) + num(op.otherIncome) + participantIncome;
    const need = expenseTotal - income;
    const commission = num(op.commission) / 100;
    const salesGoal = commission > 0 ? Math.max(0, need) / commission : 0;
    const members = num(op.fundraiserMembers) || (num(crew.info.youth));
    const perMember = members > 0 ? salesGoal / members : 0;
    const camp = num(op.campFee) * num(op.campCount);
    const campSales = commission > 0 ? camp / commission : 0;
    const campPerVenturer = commission > 0 ? num(op.campFee) / commission : 0;
    const highAdventure = num(op.highAdventureCost) * num(op.highAdventureCount);
    return { rows, extras, acts, renewalBase, cardFee, expenseTotal, dues, participantIncome, income, need, commission,
      salesGoal, members, perMember, camp, campSales, campPerVenturer, highAdventure };
  }

  function positionCalc() {
    const p = crew.position;
    const sum = list => list.reduce((s, x) => s + num(x.amount), 0);
    const committed = sum(p.committed), owed = sum(p.owed), restricted = sum(p.restricted);
    const balance = num(p.balance);
    return { balance, committed, owed, restricted, available: balance - committed - owed - restricted };
  }

  // ─── SHELL ───
  function openVenturing() {
    const active = document.querySelector('.screen.screen-active');
    if (active && active.id !== 'screen-venturing') returnScreen = active.id;
    try { localStorage.setItem(MODE_KEY, 'venturing'); } catch (e) { /* ignore */ }
    document.body.classList.add('venturing-mode');
    showScreen('screen-venturing');
    render();
    window.scrollTo(0, 0);
  }

  function closeVenturing() {
    try { localStorage.removeItem(MODE_KEY); } catch (e) { /* ignore */ }
    document.body.classList.remove('venturing-mode');
    const hasTroop = !!localStorage.getItem('scoutbudget_data');
    showScreen(returnScreen === 'screen-budget' && hasTroop ? 'screen-budget' : (hasTroop ? 'screen-budget' : 'screen-role'));
    window.scrollTo(0, 0);
  }

  const TABS = [
    { id: 'info', label: 'Crew Info' },
    { id: 'activities', label: 'Activity Budgets' },
    { id: 'operating', label: 'Crew Operating Budget' },
    { id: 'position', label: 'Financial Position' },
    { id: 'ledger', label: 'Income & Expenses' },
    { id: 'report', label: 'Treasurer Report' },
  ];

  function render() {
    const root = document.getElementById('screen-venturing');
    if (!root) return;
    const body = {
      info: renderInfo, activities: currentActivityId ? renderActivity : renderActivityList,
      operating: renderOperating, position: renderPosition, ledger: renderLedger, report: renderReport
    }[tab]();
    root.innerHTML = `
      <div class="v-top no-print">
        <button class="btn btn-ghost" data-act="exit">← All roles</button>
        <div class="v-title"><span class="role-badge">Venturing Crew</span><h2>${esc(crewLabel())} Finances</h2></div>
        <div class="v-file-actions">
          <button class="btn btn-secondary" data-act="backup">💾 Save crew file</button>
          <button class="btn btn-secondary" data-act="restore">📂 Open crew file</button>
          <input type="file" id="v-file" accept=".json,application/json" hidden>
        </div>
      </div>
      <nav class="v-tabs no-print" role="tablist">
        ${TABS.map(t => `<button role="tab" class="v-tab${t.id === tab ? ' active' : ''}" aria-selected="${t.id === tab}" data-tab="${t.id}">${t.label}</button>`).join('')}
      </nav>
      <div class="v-body">${body}</div>`;
  }

  // ─── CREW INFO ───
  function renderInfo() {
    return `
      <section class="v-card">
        <div class="v-card-head"><h3>Crew Information</h3></div>
        <p class="v-help">Shared by every worksheet. Officers and Advisors appear on the signature lines of the printed forms.</p>
        <div class="v-grid">
          ${field('Crew number', 'info.crewNumber')}
          ${field('Chartered organization', 'info.charteredOrg')}
          ${field('District', 'info.district')}
          ${field('Program year', 'info.programYear')}
          ${field('Charter & membership renewal due', 'info.renewalDue', { type: 'date' })}
          ${field('Projected number of Venturers (youth)', 'info.youth', { type: 'number' })}
          ${field('Number of adults', 'info.adults', { type: 'number' })}
        </div>
        <h4 class="v-sub">Youth officers</h4>
        <div class="v-grid">
          ${field('President', 'info.president')}
          ${field('Vice President of Program', 'info.vpProgram')}
          ${field('Vice President of Administration', 'info.vpAdmin')}
          ${field('Vice President of Communications', 'info.vpComms')}
          ${field('Treasurer', 'info.treasurer')}
          ${field('Fundraiser chair', 'info.fundraiserChair')}
        </div>
        <h4 class="v-sub">Adults</h4>
        <div class="v-grid">
          ${field('Advisor', 'info.advisor')}
          ${field('Associate Advisor', 'info.associateAdvisor')}
          ${field('Committee chair', 'info.committeeChair')}
        </div>
      </section>
      <section class="v-card">
        <h3>How the crew's budgets fit together</h3>
        <ol class="v-steps">
          <li><strong>Activity Budgets</strong>: each Activity Chair estimates the cost of their activity, and the VP of Program reviews it.</li>
          <li>The <strong>Treasurer</strong> checks it against the money the crew has available (Financial Position), and the officers and Advisor approve it.</li>
          <li>Activities marked "Include in annual budget" roll into the <strong>Crew Operating Budget</strong>, which shows the crew's fundraising need for the year.</li>
          <li>Money in and out is recorded under <strong>Income &amp; Expenses</strong>, which fills in actual costs and the <strong>Treasurer Report</strong>.</li>
        </ol>
        <p class="v-help">Everything is saved in this browser only. Use "Save crew file" to keep a backup or move it to another computer. An Activity Chair can send their activity to the Treasurer as a file from the Activity Budget screen.</p>
      </section>`;
  }

  // ─── ACTIVITY LIST ───
  function newActivity() {
    return {
      id: uid(), name: '', location: '', startDate: '', endDate: '',
      chair: '', vpProgram: crew.info.vpProgram, advisor: crew.info.associateAdvisor || crew.info.advisor,
      youth: '', adults: '', status: 'Draft', includeInAnnual: true,
      lines: ACTIVITY_LINES.map(label => ({
        id: uid(), label, basis: label === 'Contingency' ? 'percent' : 'per-person',
        youthRate: '', adultRate: '', amount: '', percent: label === 'Contingency' ? '10' : '',
        status: 'Estimated', source: '', due: '', notes: ''
      })),
      funding: { crewFunds: '', fundraising: '', other: '', otherLabel: '' },
      payments: [],
      approvals: { reviewedBy: '', reviewedDate: '', fundsCheckedBy: '', fundsCheckedDate: '', officersDate: '', advisorBy: '', advisorDate: '' },
      goal: '', notes: '', preparedDate: today()
    };
  }

  function renderActivityList() {
    const rows = crew.activities.map((a, i) => {
      const c = activityCalc(a);
      return `<tr>
        <td><button class="v-link" data-act="open-activity" data-id="${a.id}">${esc(a.name || 'Untitled activity')}</button><div class="v-muted">${esc(a.location)}</div></td>
        <td>${esc(fmtDate(a.startDate))}</td>
        <td>${esc(a.chair)}</td>
        <td><span class="v-status s-${a.status.toLowerCase()}">${a.status}</span></td>
        <td class="num">${c.people}</td>
        <td class="num">${money(c.total)}</td>
        <td class="num">${money(c.perParticipant)}</td>
        <td class="no-print"><button class="v-icon" title="Delete activity" data-act="del-activity" data-i="${i}">🗑️</button></td>
      </tr>`;
    }).join('');
    return `
      <section class="v-card">
        <div class="v-card-head">
          <h3>Activity Budgets</h3>
          <div class="v-actions no-print">
            <button class="btn btn-primary" data-act="add-activity">+ New Activity Budget</button>
            <button class="btn btn-secondary" data-act="import-activity">📥 Import from Activity Chair</button>
            <input type="file" id="v-activity-file" accept=".json,application/json" hidden>
          </div>
        </div>
        <p class="v-help">One budget per activity on the crew calendar. The Activity Chair fills it in, then the VP of Program, Treasurer, officers and Advisor review and approve it.</p>
        ${crew.activities.length ? `
        <div class="v-table-wrap"><table class="v-table">
          <thead><tr><th>Activity</th><th>Starts</th><th>Activity Chair</th><th>Status</th><th class="num">People</th><th class="num">Total cost</th><th class="num">Each pays</th><th class="no-print"></th></tr></thead>
          <tbody>${rows}</tbody>
        </table></div>` : '<p class="v-empty">No activities yet. Click "+ New Activity Budget" to start one.</p>'}
      </section>`;
  }

  // ─── ACTIVITY BUDGET ───
  function renderActivity() {
    const i = crew.activities.findIndex(a => a.id === currentActivityId);
    if (i < 0) { currentActivityId = null; return renderActivityList(); }
    const a = crew.activities[i];
    const c = activityCalc(a);
    const P = `activities.${i}`;
    const lineRows = c.lines.map((x, j) => {
      const L = `${P}.lines.${j}`;
      const l = x.line;
      let inputs;
      if (l.basis === 'shared') inputs = `<div class="v-inline">${input(L + '.amount', { type: 'number', placeholder: 'Total $', label: l.label + ' total' })}</div>`;
      else if (l.basis === 'percent') inputs = `<div class="v-inline">${input(L + '.percent', { type: 'number', placeholder: '%', label: l.label + ' percent' })}<span>% of other costs</span></div>`;
      else inputs = `<div class="v-inline">${input(L + '.youthRate', { type: 'number', placeholder: 'Youth $', label: l.label + ' per youth' })}${input(L + '.adultRate', { type: 'number', placeholder: 'Adult $', label: l.label + ' per adult' })}</div>`;
      return `<tr class="${l.status === 'Unknown' ? 'v-unknown' : ''}">
        <td class="v-line-label">${input(L + '.label', { label: 'Budget item', cls: 'v-plain' })}</td>
        <td class="no-print">${input(L + '.basis', { type: 'select', label: 'How it is charged', options: [
          { value: 'per-person', label: 'Per person' }, { value: 'shared', label: 'Shared total' }, { value: 'percent', label: '% of costs' }] })}</td>
        <td class="no-print">${inputs}</td>
        <td class="num">${money(x.total)}</td>
        <td class="num">${money(x.perPerson)}</td>
        <td>${input(L + '.status', { type: 'select', label: 'Status', options: LINE_STATUS })}</td>
        <td class="v-source">${input(L + '.source', { placeholder: 'Quote, website, estimate…', label: 'Source' })}</td>
        <td class="v-due">${input(L + '.due', { type: 'date', label: 'Payment due' })}</td>
        <td class="num v-actual">${x.actual ? money(x.actual) : ''}</td>
        <td class="no-print"><button class="v-icon" title="Remove line" data-act="del-line" data-i="${i}" data-j="${j}">✕</button></td>
      </tr>`;
    }).join('');

    const pay = a.payments.map((p, j) => `<tr>
      <td>${input(`${P}.payments.${j}.label`, { placeholder: 'e.g. Deposit', label: 'Payment' })}</td>
      <td>${input(`${P}.payments.${j}.due`, { type: 'date', label: 'Due' })}</td>
      <td>${input(`${P}.payments.${j}.amount`, { type: 'number', label: 'Amount per participant' })}</td>
      <td class="no-print"><button class="v-icon" title="Remove" data-act="del-payment" data-i="${i}" data-j="${j}">✕</button></td>
    </tr>`).join('');

    const payDiff = Math.round((c.scheduled - c.perParticipant) * 100) / 100;
    const ap = `${P}.approvals`;

    return `
      <div class="v-actions no-print v-sticky">
        <button class="btn btn-ghost" data-act="back-activities">← All activities</button>
        <div class="toolbar-spacer"></div>
        <button class="btn btn-secondary" data-act="print">🖨️ Print / PDF</button>
        <button class="btn btn-secondary" data-act="xlsx-activity">📊 Excel</button>
        <button class="btn btn-secondary" data-act="email-activity">✉️ Email</button>
        <button class="btn btn-secondary" data-act="send-activity">📤 Send to Treasurer</button>
      </div>
      <section class="v-card v-form">
        <div class="v-form-title">
          <h3>Activity Budget</h3>
          <div class="v-muted">Venturing Activity Planning Worksheet: How much will it cost? · ${esc(crewLabel())}</div>
        </div>
        <div class="v-grid">
          ${field('Activity', P + '.name', { placeholder: 'e.g. Spring backpacking trip' })}
          ${field('Where will we go?', P + '.location')}
          ${field('Departure date', P + '.startDate', { type: 'date' })}
          ${field('Return date', P + '.endDate', { type: 'date' })}
          ${field('Activity Chair', P + '.chair')}
          ${field('Vice President of Program', P + '.vpProgram')}
          ${field('Advisor / Associate Advisor', P + '.advisor')}
          ${field('Status', P + '.status', { type: 'select', options: STATUSES })}
          ${field('Venturers (youth) attending', P + '.youth', { type: 'number' })}
          ${field('Adults attending', P + '.adults', { type: 'number' })}
        </div>
        <label class="v-field v-wide"><span>What is our goal?</span>${input(P + '.goal', { type: 'textarea', rows: 2 })}</label>
      </section>

      <section class="v-card v-form">
        <div class="v-card-head"><h3>How much will it cost?</h3>
          <button class="btn btn-secondary no-print" data-act="add-line" data-i="${i}">+ Add budget item</button></div>
        <p class="v-help no-print">Per person: enter the youth and adult price (registration, meals). Shared total: one amount split across everyone (a cabin, a van). Mark each item Confirmed, Estimated or Unknown and note where the number came from.</p>
        <div class="v-table-wrap"><table class="v-table v-cost">
          <thead><tr><th>Budget item</th><th class="no-print">Charged</th><th class="no-print">Amount</th><th class="num">Total Cost</th><th class="num">Per-Person Cost</th><th>Status</th><th>Source</th><th>Due</th><th class="num">Actual</th><th class="no-print"></th></tr></thead>
          <tbody>${lineRows}</tbody>
          <tfoot><tr><th>Total</th><th class="no-print"></th><th class="no-print"></th><th class="num">${money(c.total)}</th><th class="num">${money(c.perPerson)}</th><th></th><th></th><th></th><th class="num">${c.actualSpent ? money(c.actualSpent) : ''}</th><th class="no-print"></th></tr></tfoot>
        </table></div>
        <p class="v-muted">${c.people} attending (${num(a.youth)} youth, ${num(a.adults)} adults).${c.unknown ? ` <strong>${c.unknown} item${c.unknown > 1 ? 's' : ''} still unknown.</strong>` : ''} Actual comes from expenses recorded under Income &amp; Expenses.</p>
      </section>

      <section class="v-card v-form">
        <h3>How will we pay for it?</h3>
        <div class="v-grid">
          ${field('Crew funds applied ($)', P + '.funding.crewFunds', { type: 'number' })}
          ${field('Fundraising applied ($)', P + '.funding.fundraising', { type: 'number' })}
          ${field('Other source', P + '.funding.otherLabel', { placeholder: 'e.g. Chartered organization gift' })}
          ${field('Other amount ($)', P + '.funding.other', { type: 'number' })}
        </div>
        <div class="v-summary">
          <div><span>Total cost</span><strong>${money(c.total)}</strong></div>
          <div><span>Paid by crew and other sources</span><strong>${money(c.crewFunds + c.fundraising + c.other)}</strong></div>
          <div><span>Paid by participants</span><strong>${money(c.participantShare)}</strong></div>
          <div class="v-highlight"><span>Each participant pays</span><strong>${money(c.perParticipant)}</strong></div>
        </div>
        <h4 class="v-sub">Participant payment schedule</h4>
        <div class="v-table-wrap"><table class="v-table">
          <thead><tr><th>Payment</th><th>Due</th><th>Amount per participant ($)</th><th class="no-print"></th></tr></thead>
          <tbody>${pay || '<tr><td colspan="4" class="v-muted">No payments scheduled yet.</td></tr>'}</tbody>
          <tfoot><tr><th>Scheduled</th><th></th><th>${money(c.scheduled)}</th><th class="no-print"></th></tr></tfoot>
        </table></div>
        <button class="btn btn-secondary no-print" data-act="add-payment" data-i="${i}">+ Add payment</button>
        ${a.payments.length && Math.abs(payDiff) >= 0.01 ? `<p class="v-warn">The schedule ${payDiff > 0 ? 'collects ' + money(payDiff) + ' more' : 'is ' + money(-payDiff) + ' short of'} what each participant owes (${money(c.perParticipant)}).</p>` : ''}
        ${c.collected ? `<p class="v-muted">Collected so far for this activity: ${money(c.collected)} of ${money(c.participantShare)}.</p>` : ''}
        <label class="v-check no-print">${input(P + '.includeInAnnual', { type: 'checkbox' })} Include in the Crew Operating Budget</label>
      </section>

      <section class="v-card v-form">
        <h3>Notes and assumptions</h3>
        ${input(P + '.notes', { type: 'textarea', rows: 3, label: 'Notes' })}
      </section>

      <section class="v-card v-form v-signatures">
        <h3>Review and approval</h3>
        <div class="v-sign-grid">
          <div class="v-sign"><div class="v-sign-line">${esc(a.chair) || '&nbsp;'}</div><div>Prepared by (Activity Chair)</div><div class="v-sign-date">${input(P + '.preparedDate', { type: 'date', label: 'Prepared date' })}</div></div>
          <div class="v-sign"><div class="v-sign-line">${input(ap + '.reviewedBy', { placeholder: 'Name', label: 'Reviewed by', cls: 'v-plain' })}</div><div>Reviewed by (VP of Program)</div><div class="v-sign-date">${input(ap + '.reviewedDate', { type: 'date', label: 'Reviewed date' })}</div></div>
          <div class="v-sign"><div class="v-sign-line">${input(ap + '.fundsCheckedBy', { placeholder: 'Name', label: 'Funds checked by', cls: 'v-plain' })}</div><div>Funds checked by (Treasurer)</div><div class="v-sign-date">${input(ap + '.fundsCheckedDate', { type: 'date', label: 'Funds checked date' })}</div></div>
          <div class="v-sign"><div class="v-sign-line">&nbsp;</div><div>Approved by crew officers</div><div class="v-sign-date">${input(ap + '.officersDate', { type: 'date', label: 'Officers approved date' })}</div></div>
          <div class="v-sign"><div class="v-sign-line">${input(ap + '.advisorBy', { placeholder: 'Name', label: 'Advisor', cls: 'v-plain' })}</div><div>Approved by Advisor</div><div class="v-sign-date">${input(ap + '.advisorDate', { type: 'date', label: 'Advisor approved date' })}</div></div>
        </div>
        ${renderFundsCheck(c)}
      </section>`;
  }

  function renderFundsCheck(c) {
    const p = positionCalc();
    if (!crew.position.balance) return '';
    const need = c.crewFunds;
    const ok = p.available >= need;
    return `<p class="no-print ${ok ? 'v-ok' : 'v-warn'}">Treasurer check: the crew has ${money(p.available)} available (Financial Position as of ${esc(fmtDate(crew.position.asOf))}); this activity asks for ${money(need)} in crew funds.</p>`;
  }

  // ─── CREW OPERATING BUDGET (510-279) ───
  function renderOperating() {
    const o = crew.operating;
    const c = operatingCalc();
    const countHint = r => ({ youth: 'youth', adult: 'adults', members: 'members', flat: 'flat', manual: '' }[r.count]);
    const rows = c.rows.map(x => {
      const k = `operating.expenses.${x.row.key}`;
      return `<tr>
        <td>${esc(x.row.label)}</td>
        <td>${input(k + '.desc', { cls: 'v-plain', label: x.row.label + ' description' })}</td>
        <td>${input(k + '.cost', { type: 'number', label: x.row.label + ' annual cost per person' })}</td>
        <td>${input(k + '.count', { type: 'number', placeholder: String(x.count || '') , label: x.row.label + ' number' })}${countHint(x.row) ? `<div class="v-muted no-print">${countHint(x.row)}</div>` : ''}</td>
        <td class="num">${money(x.total)}</td>
      </tr>`;
    });
    // Activities section (after Awards & ranks, like the form)
    const actRows = c.acts.map(a => a.auto ? `<tr class="v-auto">
        <td>${esc(a.label)} <span class="v-status s-${(a.status || '').toLowerCase()} no-print">${esc(a.status)}</span></td>
        <td>${esc(a.location)}</td>
        <td class="num">${money(a.perPerson)}</td>
        <td class="num">${a.count}</td>
        <td class="num">${money(a.total)}</td>
      </tr>` : `<tr>
        <td>${input(`operating.manualActivities.${a.idx}.label`, { cls: 'v-plain', placeholder: 'Activity', label: 'Activity' })}</td>
        <td>${input(`operating.manualActivities.${a.idx}.location`, { cls: 'v-plain', placeholder: 'Location', label: 'Location' })}</td>
        <td>${input(`operating.manualActivities.${a.idx}.cost`, { type: 'number', label: 'Cost per person' })}</td>
        <td>${input(`operating.manualActivities.${a.idx}.count`, { type: 'number', label: 'Number' })}</td>
        <td class="num">${money(a.total)} <button class="v-icon no-print" title="Remove" data-act="del-op-activity" data-i="${a.idx}">✕</button></td>
      </tr>`).join('');
    const extraRows = c.extras.map((x, i) => `<tr>
        <td>${input(`operating.extraExpenses.${i}.label`, { cls: 'v-plain', placeholder: 'Expense', label: 'Expense' })}</td>
        <td>${input(`operating.extraExpenses.${i}.desc`, { cls: 'v-plain', label: 'Description' })}</td>
        <td>${input(`operating.extraExpenses.${i}.cost`, { type: 'number', label: 'Cost per person' })}</td>
        <td>${input(`operating.extraExpenses.${i}.count`, { type: 'number', label: 'Number' })}</td>
        <td class="num">${money(x.total)} <button class="v-icon no-print" title="Remove" data-act="del-op-extra" data-i="${i}">✕</button></td>
      </tr>`).join('');

    const head = '<tr><th>Program expenses</th><th></th><th>Annual cost per person ($)</th><th>No. of Venturers/Adults</th><th class="num">Total unit cost</th></tr>';
    const info = crew.info;

    return `
      <div class="v-actions no-print v-sticky">
        <div class="toolbar-spacer"></div>
        <button class="btn btn-secondary" data-act="print">🖨️ Print / PDF</button>
        <button class="btn btn-secondary" data-act="xlsx-operating">📊 Excel</button>
        <button class="btn btn-secondary" data-act="email-operating">✉️ Email</button>
      </div>
      <section class="v-card v-form">
        <div class="v-form-title">
          <h3>Crew Operating Budget</h3>
          <div class="v-muted">Crew Operating Budget Worksheet (Form 510-279) · ${esc(crewLabel())} · Program year ${esc(info.programYear)}</div>
        </div>
        <div class="v-note no-print">
          <strong>2027 fees and the new February renewal.</strong> Scouting America's national fees from January 1, 2027 are $${FEES_2027.youth} per youth (including Venturers), $${FEES_2027.adult} per adult and $${FEES_2027.unit} for the unit renewal. Many councils, including Flint River, bill one combined amount per member that already includes their council fee. If yours does, enter that combined amount in the registration rows and leave the council program fee row blank so it isn't counted twice. By February 2028 every unit and member renews in February, together. Units renewing in the January 2027 cycle pay a prorated unit fee (13 months through February 29, 2028), and members are prorated to February. Card payments add a ${CARD_FEE_PCT}% usage fee; ACH has none.
          <div class="v-actions"><button class="btn btn-secondary" data-act="fill-fees">Fill in 2027 national fees</button>
          <label class="v-check">${input('operating.payByCard', { type: 'checkbox', label: 'Paying renewal by card' })} Paying renewal by card (adds ${CARD_FEE_PCT}%)</label></div>
        </div>
        <p class="v-help no-print">Enter your crew's own figures. Leave "No." blank to use the counts from Crew Info (shown in grey). Activities come from the Activity Budgets marked "Include in the Crew Operating Budget"; you can also add activities that don't have a budget yet.</p>
        <div class="v-table-wrap"><table class="v-table v-op">
          <thead>${head}</thead>
          <tbody>
            ${rows.slice(0, 6).join('')}
            ${c.cardFee ? `<tr class="v-auto"><td>Card usage fee on renewal</td><td class="v-muted">${CARD_FEE_PCT}% of registration and unit renewal</td><td></td><td></td><td class="num">${money(c.cardFee)}</td></tr>` : ''}
            <tr class="v-section"><th colspan="5">Activities <span class="v-muted no-print">· count activities at ${input('operating.activityBasis', { type: 'select', label: 'Activity amount', options: [
              { value: 'full', label: 'full cost (participant payments shown as income)' }, { value: 'crew', label: 'crew-paid share only' }] })}</span></th></tr>
            ${actRows || '<tr><td colspan="5" class="v-muted">No activities yet.</td></tr>'}
            <tr class="no-print"><td colspan="5"><button class="btn btn-ghost" data-act="add-op-activity">+ Add activity without a budget</button></td></tr>
            ${rows.slice(6).join('')}
            ${extraRows}
            <tr class="no-print"><td colspan="5"><button class="btn btn-ghost" data-act="add-op-extra">+ Add expense line</button></td></tr>
          </tbody>
          <tfoot><tr><th colspan="4">TOTAL UNIT BUDGETED PROGRAM EXPENSES</th><th class="num">${money(c.expenseTotal)}</th></tr></tfoot>
        </table></div>

        <div class="v-table-wrap"><table class="v-table v-op">
          <thead><tr><th>Income</th><th></th><th>Amount ($)</th><th>No.</th><th class="num">Total</th></tr></thead>
          <tbody>
            <tr><td>Annual dues</td><td></td><td>${input('operating.duesRate', { type: 'number', label: 'Dues per member per year' })}</td><td>${input('operating.duesCount', { type: 'number', label: 'Members paying dues' })}</td><td class="num">${money(c.dues)}</td></tr>
            <tr><td>Surplus from prior year (beginning fund balance)</td><td></td><td>${input('operating.surplus', { type: 'number', label: 'Surplus from prior year' })}</td><td></td><td class="num">${money(num(o.surplus))}</td></tr>
            ${o.activityBasis === 'full' ? `<tr class="v-auto"><td>Participant payments for activities</td><td class="v-muted">From Activity Budgets <label class="no-print">${input('operating.includeParticipantIncome', { type: 'checkbox', label: 'Include participant payments' })} include</label></td><td></td><td></td><td class="num">${money(c.participantIncome)}</td></tr>` : ''}
            <tr><td>${input('operating.otherIncomeLabel', { cls: 'v-plain', label: 'Other income source' })}</td><td></td><td>${input('operating.otherIncome', { type: 'number', label: 'Other income' })}</td><td></td><td class="num">${money(num(o.otherIncome))}</td></tr>
          </tbody>
          <tfoot>
            <tr><th colspan="4">INCOME SUBTOTAL</th><th class="num">${money(c.income)}</th></tr>
            <tr class="v-highlight-row"><th colspan="4">TOTAL FUNDRAISING NEED</th><th class="num">${money(c.need)}</th></tr>
          </tfoot>
        </table></div>

        <div class="v-calc-grid">
          <div class="v-calc">
            <h4>Fundraiser crew goal</h4>
            <div class="v-eq"><span>${money(Math.max(0, c.need))}<small>Need</small></span><b>÷</b><span>${input('operating.commission', { type: 'number', label: 'Commission percent' })}%<small>Commission</small></span><b>=</b><span><strong>${money(c.salesGoal)}</strong><small>Sales goal</small></span></div>
          </div>
          <div class="v-calc">
            <h4>Fundraiser goal per member</h4>
            <div class="v-eq"><span>${money(c.salesGoal)}<small>Sales goal</small></span><b>÷</b><span>${input('operating.fundraiserMembers', { type: 'number', placeholder: String(num(info.youth) || ''), label: 'Members selling' })}<small>No. of Venturers</small></span><b>=</b><span><strong>${money(c.perMember)}</strong><small>Venturer goal</small></span></div>
          </div>
          <div class="v-calc">
            <h4>Camp fees budget</h4>
            <div class="v-eq"><span>${input('operating.campFee', { type: 'number', label: 'Camp fee per person' })}<small>Fee per person</small></span><b>×</b><span>${input('operating.campCount', { type: 'number', label: 'Number attending camp' })}<small>Attending</small></span><b>=</b><span><strong>${money(c.camp)}</strong><small>Camp total</small></span></div>
            ${c.commission ? `<p class="v-muted">Additional sales to cover camp: ${money(c.campSales)} (${money(c.campPerVenturer)} per Venturer).</p>` : ''}
          </div>
        </div>

        <div class="v-table-wrap"><table class="v-table v-op">
          <thead><tr><th>Optional opportunities</th><th></th><th>Cost per person ($)</th><th>No.</th><th class="num">Total</th></tr></thead>
          <tbody><tr><td>High adventure</td><td>${input('operating.highAdventureDesc', { cls: 'v-plain', label: 'High adventure description' })}</td><td>${input('operating.highAdventureCost', { type: 'number', label: 'High adventure cost per person' })}</td><td>${input('operating.highAdventureCount', { type: 'number', label: 'High adventure number' })}</td><td class="num">${money(c.highAdventure)}</td></tr></tbody>
        </table></div>

        <h4 class="v-sub">Unit detail</h4>
        <div class="v-grid">
          ${field('Date budget completed', 'operating.dateCompleted', { type: 'date' })}
          <div class="v-field"><span>Crew No.</span><div class="v-static">${esc(info.crewNumber)}</div></div>
          <div class="v-field"><span>District</span><div class="v-static">${esc(info.district)}</div></div>
          <div class="v-field"><span>Projected No. of Venturers</span><div class="v-static">${esc(info.youth)}</div></div>
        </div>
        <label class="v-field v-wide"><span>Notes</span>${input('operating.notes', { type: 'textarea', rows: 2 })}</label>
      </section>
      <section class="v-card v-form v-signatures">
        <div class="v-sign-grid">
          ${['Advisor|advisor', 'Associate Advisor|associateAdvisor', 'Committee chair|committeeChair', 'Treasurer|treasurer', 'Fundraiser chair|fundraiserChair', 'President|president']
            .map(s => { const [l, k] = s.split('|'); return `<div class="v-sign"><div class="v-sign-line">${esc(info[k]) || '&nbsp;'}</div><div>${l}</div></div>`; }).join('')}
        </div>
      </section>`;
  }

  // ─── FINANCIAL POSITION ───
  function renderPosition() {
    const p = positionCalc();
    const list = (key, title, hint) => {
      const items = crew.position[key];
      return `<div class="v-sub-card">
        <h4>${title}</h4><p class="v-help">${hint}</p>
        <table class="v-table"><tbody>
          ${items.map((x, i) => `<tr><td>${input(`position.${key}.${i}.desc`, { placeholder: 'Description', label: title + ' description' })}</td><td class="v-amt">${input(`position.${key}.${i}.amount`, { type: 'number', label: title + ' amount' })}</td><td class="no-print"><button class="v-icon" title="Remove" data-act="del-pos" data-key="${key}" data-i="${i}">✕</button></td></tr>`).join('')}
        </tbody></table>
        <button class="btn btn-ghost no-print" data-act="add-pos" data-key="${key}">+ Add</button>
      </div>`;
    };
    const ledgerBalance = crew.ledger.reduce((s, t) => s + (t.type === 'in' ? num(t.amount) : -num(t.amount)), 0);
    return `
      <div class="v-actions no-print v-sticky"><div class="toolbar-spacer"></div>
        <button class="btn btn-secondary" data-act="print">🖨️ Print / PDF</button>
        <button class="btn btn-secondary" data-act="email-position">✉️ Email</button></div>
      <section class="v-card v-form">
        <div class="v-form-title"><h3>Financial Position</h3><div class="v-muted">${esc(crewLabel())} · money the crew has vs. money it can use</div></div>
        <div class="v-grid">
          ${field('As of', 'position.asOf', { type: 'date' })}
          ${field('Account balance ($)', 'position.balance', { type: 'number' })}
        </div>
        <p class="v-help no-print">Use the balance from the latest bank statement or online banking.${crew.ledger.length ? ` Net of everything recorded under Income &amp; Expenses: ${money(ledgerBalance)}.` : ''}</p>
        <div class="v-pos-grid">
          ${list('committed', 'Committed to activities', 'Money set aside for an approved activity that hasn\'t been spent yet.')}
          ${list('owed', 'Bills owed', 'Bills received or due that are not already counted above.')}
          ${list('restricted', 'Collected for a specific purpose', 'Money given for one purpose that shouldn\'t be used for anything else.')}
        </div>
        <div class="v-summary">
          <div><span>Account balance</span><strong>${money(p.balance)}</strong></div>
          <div><span>Committed</span><strong>−${money(p.committed)}</strong></div>
          <div><span>Owed</span><strong>−${money(p.owed)}</strong></div>
          <div><span>Restricted</span><strong>−${money(p.restricted)}</strong></div>
          <div class="v-highlight"><span>Available to spend</span><strong>${money(p.available)}</strong></div>
        </div>
        <label class="v-field v-wide"><span>Notes</span>${input('position.notes', { type: 'textarea', rows: 2 })}</label>
      </section>`;
  }

  // ─── INCOME & EXPENSES ───
  function renderLedger() {
    const actOpts = [{ value: '', label: 'General crew funds' }].concat(crew.activities.map(a => ({ value: a.id, label: a.name || 'Untitled activity' })));
    const sorted = crew.ledger.map((t, i) => ({ t, i })).sort((x, y) => (y.t.date || '').localeCompare(x.t.date || ''));
    const rows = sorted.map(({ t, i }) => {
      const L = `ledger.${i}`;
      const act = crew.activities.find(a => a.id === t.activityId);
      const lineOpts = act && t.type === 'out'
        ? input(L + '.lineId', { type: 'select', label: 'Budget item', options: [{ value: '', label: '(no item)' }].concat(act.lines.map(l => ({ value: l.id, label: l.label }))) })
        : '';
      return `<tr class="${t.type === 'in' ? 'v-in' : 'v-out'}">
        <td>${input(L + '.date', { type: 'date', label: 'Date' })}</td>
        <td>${input(L + '.type', { type: 'select', label: 'Type', options: [{ value: 'in', label: 'Money in' }, { value: 'out', label: 'Money out' }] })}</td>
        <td>${input(L + '.party', { placeholder: t.type === 'in' ? 'Received from' : 'Paid to', label: 'From or to' })}</td>
        <td>${input(L + '.amount', { type: 'number', label: 'Amount' })}</td>
        <td>${input(L + '.purpose', { placeholder: 'Purpose', label: 'Purpose' })}</td>
        <td>${input(L + '.activityId', { type: 'select', label: 'Activity', options: actOpts })}${lineOpts}</td>
        <td>${input(L + '.method', { type: 'select', label: 'Method', options: ['', 'Cash', 'Check', 'Card', 'Electronic', 'Reimbursement'] })}</td>
        <td>${t.type === 'out' ? input(L + '.approvedBy', { placeholder: 'Approved by', label: 'Approved by' }) : ''}</td>
        <td class="v-center">${input(L + '.receipt', { type: 'checkbox', label: 'Receipt kept' })}</td>
        <td class="no-print"><button class="v-icon" title="Delete" data-act="del-ledger" data-i="${i}">🗑️</button></td>
      </tr>`;
    }).join('');
    const tin = crew.ledger.filter(t => t.type === 'in').reduce((s, t) => s + num(t.amount), 0);
    const tout = crew.ledger.filter(t => t.type === 'out').reduce((s, t) => s + num(t.amount), 0);
    return `
      <div class="v-actions no-print v-sticky">
        <button class="btn btn-primary" data-act="add-ledger" data-type="in">+ Money in</button>
        <button class="btn btn-primary" data-act="add-ledger" data-type="out">+ Money out</button>
        <div class="toolbar-spacer"></div>
        <button class="btn btn-secondary" data-act="print">🖨️ Print / PDF</button>
        <button class="btn btn-secondary" data-act="csv-ledger">📥 CSV</button>
      </div>
      <section class="v-card v-form">
        <div class="v-form-title"><h3>Income &amp; Expenses</h3><div class="v-muted">${esc(crewLabel())} · record every payment when it happens</div></div>
        <p class="v-help no-print">Tag each entry to an activity (or general crew funds) so the Activity Budgets show what has been collected and spent. For money out, note who approved it and whether a receipt was kept.</p>
        ${crew.ledger.length ? `<div class="v-table-wrap"><table class="v-table v-ledger">
          <thead><tr><th>Date</th><th>Type</th><th>From / To</th><th>Amount ($)</th><th>Purpose</th><th>Activity</th><th>Method</th><th>Approved by</th><th>Receipt</th><th class="no-print"></th></tr></thead>
          <tbody>${rows}</tbody>
          <tfoot><tr><th colspan="3">Money in ${money(tin)} · Money out ${money(tout)}</th><th colspan="7">Net ${money(tin - tout)}</th></tr></tfoot>
        </table></div>` : '<p class="v-empty">Nothing recorded yet.</p>'}
      </section>`;
  }

  // ─── TREASURER REPORT ───
  function reportData() {
    const r = crew.report;
    const inRange = t => (!r.from || t.date >= r.from) && (!r.to || t.date <= r.to);
    const period = crew.ledger.filter(inRange);
    const income = period.filter(t => t.type === 'in').reduce((s, t) => s + num(t.amount), 0);
    const expenses = period.filter(t => t.type === 'out').reduce((s, t) => s + num(t.amount), 0);
    const p = positionCalc();
    const acts = crew.activities.filter(a => a.status !== 'Draft').map(a => ({ a, c: activityCalc(a) }));
    const horizon = new Date(); horizon.setDate(horizon.getDate() + 60);
    const hz = horizon.toISOString().split('T')[0];
    const now = today();
    const deadlines = [];
    crew.activities.forEach(a => {
      if (a.status === 'Closed') return;
      const c = activityCalc(a);
      c.lines.forEach(x => { if (x.line.due && x.line.due <= hz) deadlines.push({ date: x.line.due, what: `${a.name || 'Activity'}: ${x.line.label}`, amount: x.total, past: x.line.due < now }); });
      a.payments.forEach(pm => { if (pm.due && pm.due <= hz) deadlines.push({ date: pm.due, what: `${a.name || 'Activity'}: participant ${pm.label || 'payment'} due`, amount: num(pm.amount) * c.people, past: pm.due < now, incoming: true }); });
    });
    if (crew.info.renewalDue && crew.info.renewalDue <= hz) {
      const oc = operatingCalc();
      deadlines.push({ date: crew.info.renewalDue, what: 'Unit charter and membership renewal', amount: oc.renewalBase + oc.cardFee, past: crew.info.renewalDue < now });
    }
    deadlines.sort((x, y) => x.date.localeCompare(y.date));
    return { income, expenses, p, acts, deadlines };
  }

  function renderReport() {
    const d = reportData();
    const r = crew.report;
    return `
      <div class="v-actions no-print v-sticky"><div class="toolbar-spacer"></div>
        <button class="btn btn-secondary" data-act="print">🖨️ Print / PDF</button>
        <button class="btn btn-secondary" data-act="email-report">✉️ Email</button></div>
      <section class="v-card v-form">
        <div class="v-form-title"><h3>Treasurer Report</h3><div class="v-muted">${esc(crewLabel())} · prepared by ${esc(crew.info.treasurer || 'the Treasurer')}</div></div>
        <div class="v-grid no-print">
          ${field('Period from', 'report.from', { type: 'date' })}
          ${field('Period to', 'report.to', { type: 'date' })}
        </div>
        <p class="print-only">Period: ${esc(fmtDate(r.from) || 'start')} to ${esc(fmtDate(r.to))}</p>
        <div class="v-summary">
          <div><span>Account balance (as of ${esc(fmtDate(crew.position.asOf))})</span><strong>${money(d.p.balance)}</strong></div>
          <div><span>Income received this period</span><strong>${money(d.income)}</strong></div>
          <div><span>Expenses paid this period</span><strong>${money(d.expenses)}</strong></div>
          <div><span>Outstanding bills</span><strong>${money(d.p.owed)}</strong></div>
          <div><span>Committed to activities</span><strong>${money(d.p.committed)}</strong></div>
          <div><span>Restricted funds</span><strong>${money(d.p.restricted)}</strong></div>
          <div class="v-highlight"><span>Available to spend</span><strong>${money(d.p.available)}</strong></div>
        </div>
        <h4 class="v-sub">Activities: budget vs. actual</h4>
        ${d.acts.length ? `<div class="v-table-wrap"><table class="v-table">
          <thead><tr><th>Activity</th><th>Status</th><th class="num">Budget</th><th class="num">Spent</th><th class="num">Difference</th><th class="num">Expected from participants</th><th class="num">Collected</th></tr></thead>
          <tbody>${d.acts.map(({ a, c }) => `<tr><td>${esc(a.name || 'Untitled')}</td><td>${a.status}</td><td class="num">${money(c.total)}</td><td class="num">${money(c.actualSpent)}</td><td class="num ${c.actualSpent > c.total ? 'v-neg' : ''}">${money(c.total - c.actualSpent)}</td><td class="num">${money(c.participantShare)}</td><td class="num">${money(c.collected)}</td></tr>`).join('')}</tbody>
        </table></div>` : '<p class="v-muted">No submitted or approved activities yet.</p>'}
        <h4 class="v-sub">Upcoming deadlines (next 60 days)</h4>
        ${d.deadlines.length ? `<div class="v-table-wrap"><table class="v-table">
          <thead><tr><th>Date</th><th>What</th><th class="num">Amount</th></tr></thead>
          <tbody>${d.deadlines.map(x => `<tr class="${x.past ? 'v-past' : ''}"><td>${esc(fmtDate(x.date))}${x.past ? ' (past)' : ''}</td><td>${esc(x.what)}</td><td class="num">${x.incoming ? '+' : ''}${money(x.amount)}</td></tr>`).join('')}</tbody>
        </table></div>` : '<p class="v-muted">Nothing due in the next 60 days.</p>'}
        <label class="v-field v-wide"><span>Treasurer's notes for the officers</span>${input('report.notes', { type: 'textarea', rows: 3 })}</label>
      </section>`;
  }

  // ─── OUTPUTS ───
  function download(name, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function printView() {
    document.body.classList.add('v-printing');
    const done = () => { document.body.classList.remove('v-printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1000);
  }

  function email(subject, body) {
    const text = body + '\n\nA printable PDF can be made from ScoutBudget with "Print / PDF" and attached to this email.';
    if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
      navigator.share({ title: subject, text }).catch(() => {});
      return;
    }
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  }

  function activitySummaryText(a) {
    const c = activityCalc(a);
    const lines = c.lines.filter(x => x.total).map(x => `  ${x.line.label}: ${money(x.total)} (${money(x.perPerson)} per person, ${x.line.status.toLowerCase()})`);
    return [
      `Activity Budget: ${a.name || 'Untitled activity'}`,
      `${crewLabel()}`,
      a.location ? `Where: ${a.location}` : '',
      a.startDate ? `When: ${fmtDate(a.startDate)}${a.endDate ? ' to ' + fmtDate(a.endDate) : ''}` : '',
      `Activity Chair: ${a.chair || '-'}`,
      `Status: ${a.status}`,
      `Attending: ${num(a.youth)} youth, ${num(a.adults)} adults`,
      '',
      'Costs:', ...lines,
      `  Total: ${money(c.total)} (${money(c.perPerson)} per person)`,
      '',
      `Crew funds: ${money(c.crewFunds)}  Fundraising: ${money(c.fundraising)}  Other: ${money(c.other)}`,
      `Each participant pays: ${money(c.perParticipant)}`,
      ...a.payments.map(p => `  ${p.label || 'Payment'} due ${fmtDate(p.due)}: ${money(num(p.amount))}`),
      c.unknown ? `\n${c.unknown} cost item(s) are still unknown.` : ''
    ].filter(s => s !== '').join('\n');
  }

  function operatingSummaryText() {
    const c = operatingCalc();
    return [
      `Crew Operating Budget (Form 510-279): ${crewLabel()}, program year ${crew.info.programYear}`,
      '',
      `Total program expenses: ${money(c.expenseTotal)}`,
      `Income subtotal: ${money(c.income)}`,
      `Total fundraising need: ${money(c.need)}`,
      c.commission ? `Fundraiser sales goal at ${num(crew.operating.commission)}% commission: ${money(c.salesGoal)} (${money(c.perMember)} per Venturer)` : '',
      c.highAdventure ? `Optional high adventure: ${money(c.highAdventure)}` : ''
    ].filter(Boolean).join('\n');
  }

  function positionSummaryText() {
    const p = positionCalc();
    return [`Financial Position: ${crewLabel()} as of ${fmtDate(crew.position.asOf)}`, '',
      `Account balance: ${money(p.balance)}`, `Committed to activities: ${money(p.committed)}`,
      `Bills owed: ${money(p.owed)}`, `Restricted: ${money(p.restricted)}`, `Available to spend: ${money(p.available)}`].join('\n');
  }

  function reportSummaryText() {
    const d = reportData();
    const r = crew.report;
    return [`Treasurer Report: ${crewLabel()}`, `Period: ${fmtDate(r.from) || 'start'} to ${fmtDate(r.to)}`, '',
      `Account balance: ${money(d.p.balance)}`, `Income received: ${money(d.income)}`, `Expenses paid: ${money(d.expenses)}`,
      `Outstanding bills: ${money(d.p.owed)}`, `Committed to activities: ${money(d.p.committed)}`, `Available to spend: ${money(d.p.available)}`,
      '', 'Activities:', ...d.acts.map(({ a, c }) => `  ${a.name || 'Untitled'} (${a.status}): budget ${money(c.total)}, spent ${money(c.actualSpent)}, collected ${money(c.collected)} of ${money(c.participantShare)}`),
      '', 'Upcoming deadlines:', ...(d.deadlines.length ? d.deadlines.map(x => `  ${fmtDate(x.date)} ${x.what}: ${money(x.amount)}`) : ['  None in the next 60 days']),
      r.notes ? `\nNotes: ${r.notes}` : ''].join('\n');
  }

  function csvCell(v) { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }

  function ledgerCSV() {
    const head = ['Date', 'Type', 'From/To', 'Amount', 'Purpose', 'Activity', 'Budget item', 'Method', 'Approved by', 'Receipt'];
    const rows = crew.ledger.slice().sort((a, b) => (a.date || '').localeCompare(b.date || '')).map(t => {
      const act = crew.activities.find(a => a.id === t.activityId);
      const line = act && act.lines.find(l => l.id === t.lineId);
      return [t.date, t.type === 'in' ? 'Money in' : 'Money out', t.party, num(t.amount).toFixed(2), t.purpose,
        act ? act.name : 'General crew funds', line ? line.label : '', t.method, t.approvedBy, t.receipt ? 'Yes' : 'No'];
    });
    const csv = [head].concat(rows).map(r => r.map(csvCell).join(',')).join('\n');
    download(`${fileBase(crewLabel())}_Income_and_Expenses.csv`, new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  }

  // Excel via SheetJS, loaded only when needed
  let xlsxLoading = null;
  function loadXLSX() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (xlsxLoading) return xlsxLoading;
    xlsxLoading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      s.onload = () => resolve(window.XLSX);
      s.onerror = () => { xlsxLoading = null; reject(new Error('Excel library could not load')); };
      document.head.appendChild(s);
    });
    return xlsxLoading;
  }

  // Build a sheet from rows where a cell may be {f:'formula', v:value} or a plain value
  function makeSheet(XLSX, rows, widths) {
    const ws = {};
    let maxC = 0;
    rows.forEach((row, r) => {
      row.forEach((cell, c) => {
        if (cell === '' || cell == null) return;
        const ref = XLSX.utils.encode_cell({ r, c });
        if (typeof cell === 'object') ws[ref] = { t: 'n', f: cell.f, v: cell.v || 0, z: cell.z };
        else if (typeof cell === 'number') ws[ref] = { t: 'n', v: cell };
        else ws[ref] = { t: 's', v: String(cell) };
        maxC = Math.max(maxC, c);
      });
    });
    ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(0, rows.length - 1), c: maxC } });
    if (widths) ws['!cols'] = widths.map(w => ({ wch: w }));
    return ws;
  }

  const M = '"$"#,##0.00';

  function xlsxOperating() {
    loadXLSX().then(XLSX => {
      const c = operatingCalc();
      const o = crew.operating;
      const rows = [];
      const R = () => rows.length + 1; // next Excel row number
      rows.push([`Crew Operating Budget — ${crewLabel()}`, '', '', '', '']);
      rows.push(['Form 510-279 · Program year ' + crew.info.programYear]);
      rows.push([]);
      rows.push(['Program expenses', 'Description', 'Annual cost per person', 'No. of Venturers/Adults', 'Total unit cost']);
      const first = R();
      const addRow = (label, desc, cost, count) => { const r = R(); rows.push([label, desc || '', num(cost), num(count), { f: `C${r}*D${r}`, z: M }]); };
      c.rows.slice(0, 6).forEach(x => addRow(x.row.label, x.e.desc, x.e.cost, x.count));
      if (c.cardFee) rows.push(['Card usage fee on renewal', `${CARD_FEE_PCT}% of registration and unit renewal`, '', '', { f: `${CARD_FEE_PCT}/100*(E${first}+E${first + 1}+E${first + 3})`, z: M }]);
      rows.push(['Activities', 'Location']);
      c.acts.forEach(a => addRow(a.label, a.location, a.perPerson, a.count));
      c.rows.slice(6).forEach(x => addRow(x.row.label, x.e.desc, x.e.cost, x.count));
      c.extras.forEach(x => addRow(x.x.label, x.x.desc, x.x.cost, x.x.count));
      const last = R() - 1;
      const totRow = R();
      rows.push(['TOTAL UNIT BUDGETED PROGRAM EXPENSES', '', '', '', { f: `SUM(E${first}:E${last})`, z: M }]);
      rows.push([]);
      rows.push(['Income']);
      const inFirst = R();
      rows.push(['Annual dues', '', num(o.duesRate), num(o.duesCount), { f: `C${R()}*D${R()}`, z: M }]);
      rows.push(['Surplus from prior year (beginning fund balance)', '', num(o.surplus), 1, { f: `C${R()}*D${R()}`, z: M }]);
      if (c.participantIncome) rows.push(['Participant payments for activities', 'From Activity Budgets', Math.round(c.participantIncome * 100) / 100, 1, { f: `C${R()}*D${R()}`, z: M }]);
      rows.push([o.otherIncomeLabel || 'Other income source', '', num(o.otherIncome), 1, { f: `C${R()}*D${R()}`, z: M }]);
      const inLast = R() - 1;
      const incRow = R();
      rows.push(['INCOME SUBTOTAL', '', '', '', { f: `SUM(E${inFirst}:E${inLast})`, z: M }]);
      const needRow = R();
      rows.push(['TOTAL FUNDRAISING NEED', '', '', '', { f: `E${totRow}-E${incRow}`, z: M }]);
      rows.push([]);
      const comRow = R();
      rows.push(['FUNDRAISER CREW GOAL', 'Need ÷ commission', 'Commission %', num(o.commission), { f: `IF(D${comRow}>0,MAX(0,E${needRow})/(D${comRow}/100),0)`, z: M }]);
      rows.push(['FUNDRAISER GOAL PER MEMBER', 'Sales goal ÷ Venturers', 'No. of Venturers', c.members, { f: `IF(D${R()}>0,E${comRow}/D${R()},0)`, z: M }]);
      rows.push([]);
      rows.push(['Camp fees budget', '', num(o.campFee), num(o.campCount), { f: `C${R()}*D${R()}`, z: M }]);
      rows.push([]);
      rows.push(['OPTIONAL OPPORTUNITIES']);
      rows.push(['High adventure', o.highAdventureDesc, num(o.highAdventureCost), num(o.highAdventureCount), { f: `C${R()}*D${R()}`, z: M }]);
      rows.push([]);
      rows.push(['UNIT DETAIL']);
      rows.push(['Date budget completed', fmtDate(o.dateCompleted)]);
      rows.push(['Crew No.', crew.info.crewNumber]);
      rows.push(['District', crew.info.district]);
      rows.push(['Projected No. of Venturers', num(crew.info.youth)]);
      rows.push(['Advisor', crew.info.advisor]);
      rows.push(['Associate Advisor', crew.info.associateAdvisor]);
      rows.push(['Committee chair', crew.info.committeeChair]);
      rows.push(['Treasurer', crew.info.treasurer]);
      rows.push(['Fundraiser chair', crew.info.fundraiserChair]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, makeSheet(XLSX, rows, [44, 34, 22, 22, 18]), 'Crew Operating Budget');
      XLSX.writeFile(wb, `${fileBase(crewLabel())}_Crew_Operating_Budget_${crew.info.programYear}.xlsx`);
    }).catch(() => alert('The Excel export needs an internet connection the first time. Try again when online, or use Print / PDF.'));
  }

  function xlsxActivity(a) {
    loadXLSX().then(XLSX => {
      const c = activityCalc(a);
      const rows = [];
      const R = () => rows.length + 1;
      rows.push([`Activity Budget — ${a.name || 'Untitled activity'}`]);
      rows.push([crewLabel()]);
      rows.push(['Where', a.location]);
      rows.push(['Dates', `${fmtDate(a.startDate)}${a.endDate ? ' – ' + fmtDate(a.endDate) : ''}`]);
      rows.push(['Activity Chair', a.chair]);
      rows.push(['Status', a.status]);
      const yRow = R(); rows.push(['Youth attending', num(a.youth)]);
      const aRow = R(); rows.push(['Adults attending', num(a.adults)]);
      rows.push([]);
      rows.push(['Budget item', 'How charged', 'Youth rate', 'Adult rate', 'Shared total', '% of costs', 'Total Cost', 'Per-Person Cost', 'Status', 'Source', 'Due']);
      const first = R();
      const pctRows = [];
      c.lines.forEach(x => {
        const l = x.line; const r = R();
        let f;
        if (l.basis === 'shared') f = `E${r}`;
        else if (l.basis === 'percent') { f = null; pctRows.push(r); }
        else f = `C${r}*$B$${yRow}+D${r}*$B$${aRow}`;
        rows.push([l.label, { 'per-person': 'Per person', shared: 'Shared total', percent: '% of costs' }[l.basis],
          l.basis === 'per-person' ? num(l.youthRate) : '', l.basis === 'per-person' ? num(l.adultRate) : '',
          l.basis === 'shared' ? num(l.amount) : '', l.basis === 'percent' ? num(l.percent) : '',
          f ? { f, z: M } : null, { f: `IF(($B$${yRow}+$B$${aRow})>0,G${r}/($B$${yRow}+$B$${aRow}),0)`, z: M },
          l.status, l.source, fmtDate(l.due)]);
      });
      const last = R() - 1;
      // percent lines = percent of the non-percent lines
      const nonPct = [];
      for (let r = first; r <= last; r++) if (!pctRows.includes(r)) nonPct.push(`G${r}`);
      pctRows.forEach(r => { rows[r - 1][6] = { f: `F${r}/100*(${nonPct.join('+') || 0})`, z: M }; });
      const totRow = R();
      rows.push(['Total', '', '', '', '', '', { f: `SUM(G${first}:G${last})`, z: M }, { f: `IF(($B$${yRow}+$B$${aRow})>0,G${totRow}/($B$${yRow}+$B$${aRow}),0)`, z: M }]);
      rows.push([]);
      rows.push(['How will we pay for it?']);
      const cf = R(); rows.push(['Crew funds applied', num(a.funding.crewFunds)]);
      rows.push(['Fundraising applied', num(a.funding.fundraising)]);
      rows.push([a.funding.otherLabel || 'Other', num(a.funding.other)]);
      const ps = R(); rows.push(['Paid by participants', { f: `MAX(0,G${totRow}-SUM(B${cf}:B${cf + 2}))`, z: M }]);
      rows.push(['Each participant pays', { f: `IF(($B$${yRow}+$B$${aRow})>0,B${ps}/($B$${yRow}+$B$${aRow}),0)`, z: M }]);
      if (a.payments.length) {
        rows.push([]);
        rows.push(['Payment schedule', 'Due', 'Amount per participant']);
        a.payments.forEach(p => rows.push([p.label, fmtDate(p.due), num(p.amount)]));
      }
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, makeSheet(XLSX, rows, [30, 16, 12, 12, 13, 11, 14, 16, 12, 28, 12]), 'Activity Budget');
      XLSX.writeFile(wb, `${fileBase(crewLabel())}_${fileBase(a.name || 'Activity')}_Budget.xlsx`);
    }).catch(() => alert('The Excel export needs an internet connection the first time. Try again when online, or use Print / PDF.'));
  }

  function readJSONFile(inputEl, cb) {
    const file = inputEl.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try { cb(JSON.parse(reader.result)); }
      catch (e) { alert('That file could not be read. Make sure it is a ScoutBudget crew or activity file.'); }
    };
    reader.readAsText(file);
    inputEl.value = '';
  }

  // ─── EVENTS ───
  function onClick(e) {
    const btn = e.target.closest('[data-act], [data-tab]');
    if (!btn || !btn.closest('#screen-venturing')) return;
    if (btn.dataset.tab) { tab = btn.dataset.tab; currentActivityId = null; render(); window.scrollTo(0, 0); return; }
    const act = btn.dataset.act;
    const i = +btn.dataset.i, j = +btn.dataset.j;
    const curAct = () => crew.activities.find(a => a.id === currentActivityId);
    switch (act) {
      case 'exit': closeVenturing(); return;
      case 'print': printView(); return;
      case 'backup':
        download(`${fileBase(crewLabel())}_ScoutBudget_${today()}.json`, new Blob([JSON.stringify({ type: 'scoutbudget-crew', ...crew }, null, 2)], { type: 'application/json' }));
        return;
      case 'restore': document.getElementById('v-file').click(); return;
      case 'add-activity': { const a = newActivity(); crew.activities.push(a); currentActivityId = a.id; break; }
      case 'open-activity': currentActivityId = btn.dataset.id; break;
      case 'back-activities': currentActivityId = null; break;
      case 'del-activity':
        if (!confirm(`Delete the activity budget "${crew.activities[i].name || 'Untitled activity'}"?`)) return;
        crew.ledger.forEach(t => { if (t.activityId === crew.activities[i].id) { t.activityId = ''; t.lineId = ''; } });
        crew.activities.splice(i, 1); break;
      case 'import-activity': document.getElementById('v-activity-file').click(); return;
      case 'add-line': crew.activities[i].lines.push({ id: uid(), label: 'New item', basis: 'per-person', youthRate: '', adultRate: '', amount: '', percent: '', status: 'Estimated', source: '', due: '', notes: '' }); break;
      case 'del-line': crew.activities[i].lines.splice(j, 1); break;
      case 'add-payment': crew.activities[i].payments.push({ label: '', due: '', amount: '' }); break;
      case 'del-payment': crew.activities[i].payments.splice(j, 1); break;
      case 'xlsx-activity': xlsxActivity(curAct()); return;
      case 'email-activity': { const a = curAct(); email(`Activity Budget: ${a.name || 'Activity'} (${crewLabel()})`, activitySummaryText(a)); return; }
      case 'send-activity': {
        const a = curAct();
        download(`${fileBase(a.name || 'Activity')}_Activity_Budget.json`, new Blob([JSON.stringify({ type: 'scoutbudget-activity', activity: a }, null, 2)], { type: 'application/json' }));
        alert('Activity file saved. Email or share it with the Treasurer, who can load it with "Import from Activity Chair".');
        return;
      }
      case 'add-op-activity': crew.operating.manualActivities.push({ label: '', location: '', cost: '', count: '' }); break;
      case 'del-op-activity': crew.operating.manualActivities.splice(i, 1); break;
      case 'add-op-extra': crew.operating.extraExpenses.push({ label: '', desc: '', cost: '', count: '' }); break;
      case 'del-op-extra': crew.operating.extraExpenses.splice(i, 1); break;
      case 'fill-fees': {
        const ex = crew.operating.expenses;
        [['regYouth', FEES_2027.youth], ['regAdult', FEES_2027.adult], ['charter', FEES_2027.unit]].forEach(([k, v]) => {
          if (ex[k].cost === '' || ex[k].cost == null) ex[k].cost = String(v);
        });
        break;
      }
      case 'xlsx-operating': xlsxOperating(); return;
      case 'email-operating': email(`Crew Operating Budget ${crew.info.programYear} (${crewLabel()})`, operatingSummaryText()); return;
      case 'add-pos': crew.position[btn.dataset.key].push({ desc: '', amount: '' }); break;
      case 'del-pos': crew.position[btn.dataset.key].splice(i, 1); break;
      case 'email-position': email(`Financial Position (${crewLabel()})`, positionSummaryText()); return;
      case 'add-ledger': crew.ledger.push({ id: uid(), date: today(), type: btn.dataset.type, party: '', amount: '', purpose: '', activityId: '', lineId: '', method: '', approvedBy: '', receipt: false }); break;
      case 'del-ledger': if (!confirm('Delete this entry?')) return; crew.ledger.splice(i, 1); break;
      case 'csv-ledger': ledgerCSV(); return;
      case 'email-report': email(`Treasurer Report (${crewLabel()})`, reportSummaryText()); return;
      default: return;
    }
    save();
    render();
  }

  let rerenderTimer = null;
  function onChange(e) {
    const el = e.target;
    if (el.id === 'v-file') {
      readJSONFile(el, data => {
        if (data.type !== 'scoutbudget-crew') { alert('That is not a ScoutBudget crew file.'); return; }
        if (!confirm('Replace the crew data in this browser with this file?')) return;
        delete data.type;
        crew = migrate(Object.assign(blankCrew(), data));
        currentActivityId = null; save(); render();
      });
      return;
    }
    if (el.id === 'v-activity-file') {
      readJSONFile(el, data => {
        const a = data.activity || (data.type === 'scoutbudget-crew' ? null : data);
        if (!a || !Array.isArray(a.lines)) { alert('That is not a ScoutBudget activity file.'); return; }
        const existing = crew.activities.findIndex(x => x.id === a.id);
        if (existing >= 0) {
          if (!confirm(`Replace your copy of "${a.name}" with the one in this file?`)) return;
          crew.activities[existing] = a;
        } else crew.activities.push(a);
        currentActivityId = a.id; save(); render();
      });
      return;
    }
    const path = el.dataset && el.dataset.k;
    if (!path) return;
    const [o, k] = getParent(path);
    if (!o) return;
    if (el.type === 'checkbox') o[k] = el.checked;
    else o[k] = el.value;
    // Changing a ledger entry's activity resets its budget item
    if (/^ledger\.\d+\.(activityId|type)$/.test(path)) o.lineId = '';
    save();
    // Re-render after focus has moved, then restore focus to the same field
    clearTimeout(rerenderTimer);
    rerenderTimer = setTimeout(() => {
      const active = document.activeElement;
      const focusKey = active && active.dataset ? active.dataset.k : null;
      const sel = active && typeof active.selectionStart === 'number' ? [active.selectionStart, active.selectionEnd] : null;
      const y = window.scrollY;
      render();
      window.scrollTo(0, y);
      if (focusKey) {
        const again = document.querySelector(`[data-k="${CSS.escape(focusKey)}"]`);
        if (again) {
          again.focus({ preventScroll: true });
          if (sel) { try { again.setSelectionRange(sel[0], sel[1]); } catch (err) { /* not a text field */ } }
        }
      }
    }, 0);
  }

  // Live text in text fields is saved on input without re-rendering
  function onInput(e) {
    const el = e.target;
    const path = el.dataset && el.dataset.k;
    if (!path || el.type === 'number' || el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'date') return;
    const [o, k] = getParent(path);
    if (o) { o[k] = el.value; save(); }
  }

  function init() {
    const screen = document.getElementById('screen-venturing');
    if (!screen) return;
    screen.addEventListener('click', onClick);
    screen.addEventListener('change', onChange);
    screen.addEventListener('input', onInput);
    const headerBtn = document.getElementById('btn-venturing');
    if (headerBtn) headerBtn.addEventListener('click', openVenturing);
    let mode = null;
    try { mode = localStorage.getItem(MODE_KEY); } catch (e) { /* ignore */ }
    if (mode === 'venturing') openVenturing();
  }

  window.openVenturing = openVenturing;
  init();
})();
