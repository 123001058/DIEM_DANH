const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const checkinPath = path.join(root, 'checkin.html');
const html = fs.readFileSync(checkinPath, 'utf8');

function extractInlineScript(sourceHtml) {
  const scripts = sourceHtml.match(/<script>[\s\S]*?<\/script>/gi) || [];
  assert.ok(scripts.length >= 1, 'Expected at least one inline <script> in checkin.html');
  return scripts.map(s => s.replace(/^<script>/i, '').replace(/<\/script>$/i, '')).join('\n');
}

function makeClassList(el) {
  const set = new Set();
  return {
    add(...cls) { cls.forEach(c => set.add(c)); el._syncClassName(set); },
    remove(...cls) { cls.forEach(c => set.delete(c)); el._syncClassName(set); },
    toggle(c, force) {
      if (force === undefined) {
        if (set.has(c)) set.delete(c); else set.add(c);
      } else if (force) {
        set.add(c);
      } else {
        set.delete(c);
      }
      el._syncClassName(set);
    },
    contains(c) { return set.has(c); }
  };
}

function makeElement(id, tag = 'div', parent = null) {
  const el = {
    id,
    tagName: tag.toUpperCase(),
    style: {},
    innerHTML: '',
    textContent: '',
    value: '',
    disabled: false,
    min: '',
    children: [],
    parentElement: parent,
    _className: '',
    _attrs: {},
    _listeners: {},
    _syncClassName(set) { this._className = Array.from(set).join(' '); },
    get className() { return this._className; },
    set className(val) { this._className = String(val || ''); },
    appendChild(child) { child.parentElement = this; this.children.push(child); return child; },
    addEventListener(evt, fn) { (this._listeners[evt] ||= []).push(fn); },
    setAttribute(k, v) { this._attrs[k] = String(v); },
    getAttribute(k) { return this._attrs[k] ?? null; },
    querySelectorAll() { return []; },
    focus() {},
    closest(sel) {
      let cur = this;
      while (cur) {
        if (sel === '.field' && (cur._className.split(/\s+/).includes('field') || cur.id === 'categoryField' || cur.id === 'noteField')) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    }
  };
  el.classList = makeClassList(el);
  return el;
}

function createHarness({ url = 'https://example.com/checkin.html', session = null, submitResponse = null } = {}) {
  const elements = new Map();
  const getEl = (id) => {
    if (!elements.has(id)) {
      elements.set(id, makeElement(id));
    }
    return elements.get(id);
  };

  // Pre-wire form field wrappers matching checkin.html structure
  const catWrapper = makeElement('categoryField', 'div');
  catWrapper.className = 'field';
  elements.set('categoryField', catWrapper);
  const catSelect = makeElement('category', 'select', catWrapper);
  catWrapper.appendChild(catSelect);
  elements.set('category', catSelect);

  const noteWrapper = makeElement('noteField', 'div');
  noteWrapper.className = 'field';
  elements.set('noteField', noteWrapper);
  const noteInput = makeElement('note', 'input', noteWrapper);
  noteWrapper.appendChild(noteInput);
  elements.set('note', noteInput);

  // Check if checkin.html actually defines id="categoryField" and id="noteField"
  const hasCategoryFieldId = /id=["']categoryField["']/.test(html);
  const hasNoteFieldId = /id=["']noteField["']/.test(html);
  if (!hasCategoryFieldId) elements.delete('categoryField');
  if (!hasNoteFieldId) elements.delete('noteField');

  const store = new Map();
  const rpcCalls = [];
  const replaceStateCalls = [];
  const pendingTimeouts = [];
  let activeSession = session;

  const locationObj = {
    href: url,
    get search() { return new URL(this.href).search; },
    replace(next) { this.href = next; }
  };

  const historyObj = {
    replaceState(state, title, nextUrl) {
      replaceStateCalls.push({ state, title, url: nextUrl });
      const resolved = new URL(nextUrl, locationObj.href);
      locationObj.href = resolved.href;
    }
  };

  function makeQueryBuilder(table) {
    const chain = {
      select() { return chain; },
      eq() { return chain; },
      order() { return chain; },
      limit() { return chain; },
      maybeSingle() {
        if (table === 'profiles') return Promise.resolve({ data: { full_name: 'Nguyen Van A', mssv: '12345678' }, error: null });
        if (table === 'students') return Promise.resolve({ data: { avatar: null }, error: null });
        return Promise.resolve({ data: null, error: null });
      },
      then(resolve, reject) {
        return Promise.resolve({ data: [], error: null }).then(resolve, reject);
      }
    };
    return chain;
  }

  const supabase = {
    auth: {
      async getSession() {
        return { data: { session: { user: { id: 'user-1', email: 'sv@lhu.edu.vn' } } } };
      },
      async signOut() { return { error: null }; }
    },
    from(table) { return makeQueryBuilder(table); },
    async rpc(name, params) {
      rpcCalls.push({ name, params });
      if (name === 'is_admin') return { data: false, error: null };
      if (name === 'bind_or_verify_device') return { data: { ok: true }, error: null };
      if (name === 'get_my_tasks') return { data: { ok: true, tasks: [], managed_teams: [] }, error: null };
      if (name === 'get_open_session') return { data: activeSession, error: null };
      if (name === 'get_session_summary') return { data: { ok: true, present: 5, absent: 1, unmarked: 10 }, error: null };
      if (name === 'submit_attendance') {
        const defaultRes = activeSession?.phase === 'checkout'
          ? {
              ok: true,
              code: 'CHECKOUT_OK',
              phase: 'checkout',
              name: 'Nguyen Van A',
              mssv: '12345678',
              checked_out_at: new Date().toISOString(),
              late_minutes: 0,
              late_fine_vnd: 0,
              total_fine_vnd: 0
            }
          : {
              ok: true,
              status: 'có mặt',
              name: 'Nguyen Van A',
              mssv: '12345678',
              late_minutes: 0,
              late_fine_vnd: 0,
              total_fine_vnd: 0
            };
        return { data: submitResponse || defaultRes, error: null };
      }
      return { data: null, error: null };
    },
    channel() {
      const ch = { on() { return ch; }, subscribe() { return ch; } };
      return ch;
    },
    removeChannel() {}
  };

  const bodyEl = makeElement('body', 'body');
  const documentObj = {
    body: bodyEl,
    visibilityState: 'visible',
    activeElement: null,
    getElementById(id) {
      if ((id === 'categoryField' && !hasCategoryFieldId) || (id === 'noteField' && !hasNoteFieldId)) {
        return null;
      }
      return getEl(id);
    },
    createElement(tag) { return makeElement('', tag); },
    querySelectorAll() { return []; },
    addEventListener() {}
  };

  const windowObj = {
    location: locationObj,
    history: historyObj,
    addEventListener() {},
    scrollTo() {}
  };

  const ctx = vm.createContext({
    console,
    Date,
    Math,
    Number,
    String,
    Array,
    Object,
    Promise,
    URL,
    JSON,
    RegExp,
    Error,
    decodeURIComponent,
    encodeURIComponent,
    window: windowObj,
    document: documentObj,
    location: locationObj,
    history: historyObj,
    navigator: {},
    localStorage: {
      getItem(k) { return store.has(k) ? store.get(k) : null; },
      setItem(k, v) { store.set(k, String(v)); },
      removeItem(k) { store.delete(k); }
    },
    CONFIG: { CATEGORIES: ['Cơ khí', 'Điện tử', 'Lập trình'] },
    escapeHtml: (s) => String(s ?? ''),
    formatVnd: (n) => `${Number(n || 0).toLocaleString('vi-VN')}đ`,
    getOrCreateDeviceId: () => 'dev_test_001',
    checkStudentBrowserCompliance: async () => ({ ok: true }),
    supabase,
    confirm: () => true,
    setTimeout(fn, delay) {
      const id = pendingTimeouts.length + 1;
      pendingTimeouts.push({ id, fn, delay, ran: false });
      return id;
    },
    clearTimeout() {},
    setInterval() { return 1; },
    clearInterval() {}
  });

  const scriptCode = extractInlineScript(html);
  vm.runInContext(scriptCode, ctx, { filename: 'checkin.html' });

  async function flushMicrotasks(rounds = 15) {
    for (let i = 0; i < rounds; i++) {
      await new Promise(r => setImmediate(r));
    }
  }

  async function flushTimeouts() {
    while (pendingTimeouts.some(t => !t.ran)) {
      const next = pendingTimeouts.find(t => !t.ran);
      next.ran = true;
      await next.fn();
      await flushMicrotasks();
    }
  }

  return {
    ctx,
    getEl,
    catWrapper,
    noteWrapper,
    rpcCalls,
    replaceStateCalls,
    locationObj,
    setSession(next) { activeSession = next; },
    flushMicrotasks,
    flushTimeouts
  };
}

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL: ${name}\n  -> ${err.message}`);
  }
}

(async () => {
  await test('Inline <script> in checkin.html has valid syntax, fullscreen QR camera CSS, no #categoryField, and preserves logout/penalty guards', async () => {
    const code = extractInlineScript(html);
    new Function(code);
    assert.doesNotMatch(html, /id=["']categoryField["']/, '#categoryField team/category selector must be removed from checkin UI');
    assert.match(html, /\.scanner\s*\{[\s\S]*?position:\s*fixed;[\s\S]*?inset:\s*0;/, 'QR scanner must use fullscreen fixed overlay');
    assert.match(html, /#qrReader video\s*\{[\s\S]*?height:\s*100%\s*!important;/, 'QR camera video must fill 100% viewport height');
    assert.match(code, /formatsToSupport:\s*qrOnly/, 'QR scanner should restrict decoding to QR_CODE');
    assert.match(code, /formatVnd\(totalFine\)/, 'Penalty summary display must remain intact');
    assert.match(code, /function logoutStudent/, 'logoutStudent must exist in checkin.html');
    assert.doesNotMatch(code, /Tài khoản sinh viên được khóa cố định trên thiết bị này và không thể đăng xuất/, 'Students must be allowed to log out now that login device lock is disabled');
    assert.match(code, /snav-logout/, 'Hidden logout element handling must remain intact');
    assert.match(code, /headerLogoutBtn/, 'Hidden header logout handling must remain intact');
  });

  await test('(a) Checkout phase: hides Check-in-only fields and onScanSuccess auto-triggers submit_attendance without clicking #btnCheckin', async () => {
    const now = Date.now();
    const h = createHarness({
      url: 'https://example.com/checkin.html',
      session: {
        id: 'sess-co-1',
        session_name: 'Ca Sáng',
        phase: 'checkout',
        started_at: new Date(now - 3 * 3600000).toISOString(),
        shift_start_at: new Date(now - 2.5 * 3600000).toISOString(),
        checkout_start_at: new Date(now - 10 * 60000).toISOString(),
        checkout_end_at: new Date(now + 60 * 60000).toISOString()
      }
    });
    await h.flushMicrotasks();

    assert.equal(h.noteWrapper.style.display, 'none', '#note wrapper must be hidden in Checkout phase');
    assert.equal(h.rpcCalls.filter(c => c.name === 'submit_attendance').length, 0, 'No auto-submit before scanning');

    await h.ctx.onScanSuccess('https://example.com/checkin.html?t=tok_checkout_123');
    await h.flushTimeouts();

    const submits = h.rpcCalls.filter(c => c.name === 'submit_attendance');
    assert.equal(submits.length, 1, 'onScanSuccess must auto-trigger submit_attendance once in Checkout phase');
    assert.equal(submits[0].params.p_token, 'tok_checkout_123');
    assert.equal(submits[0].params.p_session_id, 'sess-co-1');
    assert.equal(submits[0].params.p_mssv, '12345678');
    assert.equal(submits[0].params.p_category, 'Checkout', 'Checkout must send default p_category = Checkout');
    assert.match(h.getEl('resultBox').innerHTML, /Checkout thành công/, 'Checkout result banner must be shown');

    // Switching phase back to checkin restores the hidden note field
    h.setSession({
      id: 'sess-co-1',
      session_name: 'Ca Sáng',
      phase: 'checkin',
      started_at: new Date(now - 5 * 60000).toISOString(),
      shift_start_at: new Date(now + 10 * 60000).toISOString(),
      checkout_start_at: new Date(now + 180 * 60000).toISOString(),
      checkout_end_at: new Date(now + 240 * 60000).toISOString()
    });
    await h.ctx.loadSession();
    await h.flushMicrotasks();
    assert.notEqual(h.noteWrapper.style.display, 'none', '#note wrapper must be shown again in Check-in phase');
  });

  await test('(b) Check-in phase: note stays visible, #btnCheckin stays hidden, and onScanSuccess auto-submits 0-tap with default category', async () => {
    const now = Date.now();
    const h = createHarness({
      url: 'https://example.com/checkin.html',
      session: {
        id: 'sess-ci-1',
        session_name: 'Ca Chiều',
        phase: 'checkin',
        started_at: new Date(now - 5 * 60000).toISOString(),
        shift_start_at: new Date(now + 10 * 60000).toISOString(),
        checkout_start_at: new Date(now + 180 * 60000).toISOString(),
        checkout_end_at: new Date(now + 240 * 60000).toISOString()
      }
    });
    await h.flushMicrotasks();

    assert.notEqual(h.noteWrapper.style.display, 'none', '#note wrapper must be visible in Check-in phase');
    assert.equal(h.getEl('btnCheckin').style.display, 'none', '#btnCheckin must remain hidden (0-tap scan)');

    await h.ctx.onScanSuccess('https://example.com/checkin.html?t=tok_checkin_456');
    await h.flushTimeouts();

    const submits = h.rpcCalls.filter(c => c.name === 'submit_attendance');
    assert.equal(submits.length, 1, 'Check-in phase must auto-submit 0-tap on scan');
    assert.equal(submits[0].params.p_token, 'tok_checkin_456');
    assert.equal(submits[0].params.p_category, 'Chung', 'Check-in must send default p_category = Chung');
    assert.equal(h.getEl('btnCheckin').style.display, 'none', '#btnCheckin must stay hidden after scan');
  });

  await test('(c) Opening page with ?t=<token> during Checkout phase auto-triggers submit_attendance once and cleans ?t= via history.replaceState', async () => {
    const now = Date.now();
    const h = createHarness({
      url: 'https://example.com/checkin.html?t=url_co_tok_789&ref=kiosk',
      session: {
        id: 'sess-co-2',
        session_name: 'Ca Tối',
        phase: 'checkout',
        started_at: new Date(now - 3 * 3600000).toISOString(),
        shift_start_at: new Date(now - 2.5 * 3600000).toISOString(),
        checkout_start_at: new Date(now - 10 * 60000).toISOString(),
        checkout_end_at: new Date(now + 50 * 60000).toISOString()
      }
    });
    await h.flushMicrotasks();
    await h.flushTimeouts();

    const submits = h.rpcCalls.filter(c => c.name === 'submit_attendance');
    assert.equal(submits.length, 1, 'URL ?t= in Checkout phase must auto-trigger submit_attendance once');
    assert.equal(submits[0].params.p_token, 'url_co_tok_789');
    assert.equal(submits[0].params.p_session_id, 'sess-co-2');
    assert.ok(h.replaceStateCalls.length >= 1, 'history.replaceState must be called to clean ?t=');
    assert.doesNotMatch(h.locationObj.href, /[?&]t=/, 'URL must not retain ?t= after auto-checkout');
    assert.match(h.locationObj.href, /[?&]ref=kiosk/, 'Unrelated query params should be preserved');
  });

  await test('(d) Opening page with ?t=<token> during Check-in phase auto-submits 0-tap and cleans ?t=', async () => {
    const now = Date.now();
    const h = createHarness({
      url: 'https://example.com/checkin.html?t=url_ci_tok_000',
      session: {
        id: 'sess-ci-2',
        session_name: 'Ca Sáng',
        phase: 'checkin',
        started_at: new Date(now - 5 * 60000).toISOString(),
        shift_start_at: new Date(now + 10 * 60000).toISOString(),
        checkout_start_at: new Date(now + 180 * 60000).toISOString(),
        checkout_end_at: new Date(now + 240 * 60000).toISOString()
      }
    });
    await h.flushMicrotasks();
    await h.flushTimeouts();

    const submits = h.rpcCalls.filter(c => c.name === 'submit_attendance');
    assert.equal(submits.length, 1, 'URL ?t= in Check-in phase must auto-submit 0-tap once');
    assert.equal(submits[0].params.p_token, 'url_ci_tok_000');
    assert.doesNotMatch(h.locationObj.href, /[?&]t=/, 'URL must clean ?t= after auto check-in');
  });

  await test('(e) Fast init(): does NOT call get_my_tasks on checkin tab and hides #checkinActionArea when no session is open', async () => {
    const h = createHarness({
      url: 'https://example.com/checkin.html',
      session: null
    });
    await h.flushMicrotasks();

    assert.equal(h.rpcCalls.filter(c => c.name === 'get_my_tasks').length, 0, 'init() must lazy-load tasks instead of blocking loadSession()');
    assert.equal(h.getEl('checkinActionArea').style.display, 'none', '#checkinActionArea must be hidden when no session is open');
    assert.equal(h.getEl('noSessionActions').style.display, 'block', '#noSessionActions must be shown when no session is open');
  });

  await test('(f) Kiosk QR ?t= scan recovers when currentSession was null and auto-triggers Checkout 0-tap', async () => {
    const now = Date.now();
    const h = createHarness({
      url: 'https://example.com/checkin.html',
      session: null
    });
    await h.flushMicrotasks();

    // Session opens in checkout phase while page was idle
    h.setSession({
      id: 'sess-co-late',
      session_name: 'Ca Tối',
      phase: 'checkout',
      started_at: new Date(now - 3 * 3600000).toISOString(),
      shift_start_at: new Date(now - 2.5 * 3600000).toISOString(),
      checkout_start_at: new Date(now - 5 * 60000).toISOString(),
      checkout_end_at: new Date(now + 45 * 60000).toISOString()
    });

    await h.ctx.onScanSuccess('https://example.com/checkin.html?t=tok_kiosk_co_999');
    await h.flushTimeouts();

    const submits = h.rpcCalls.filter(c => c.name === 'submit_attendance');
    assert.equal(submits.length, 1, 'onScanSuccess must refresh session and auto-submit Checkout');
    assert.equal(submits[0].params.p_session_id, 'sess-co-late');
    assert.equal(submits[0].params.p_token, 'tok_kiosk_co_999');
  });

  await test('(g) Check-in via URL ?t= cleans ?t= from URL after doCheckin() succeeds', async () => {
    const now = Date.now();
    const h = createHarness({
      url: 'https://example.com/checkin.html?t=tok_ci_clean_111',
      session: {
        id: 'sess-ci-3',
        session_name: 'Ca Chiều',
        phase: 'checkin',
        started_at: new Date(now - 5 * 60000).toISOString(),
        shift_start_at: new Date(now + 10 * 60000).toISOString(),
        checkout_start_at: new Date(now + 180 * 60000).toISOString(),
        checkout_end_at: new Date(now + 240 * 60000).toISOString()
      }
    });
    await h.flushMicrotasks();

    await h.ctx.doCheckin();
    await h.flushMicrotasks();

    assert.equal(h.rpcCalls.filter(c => c.name === 'submit_attendance').length, 1);
    assert.equal(h.rpcCalls.filter(c => c.name === 'submit_attendance')[0].params.p_category, 'Chung');
    assert.doesNotMatch(h.locationObj.href, /[?&]t=/, 'URL must clean ?t= after Check-in succeeds so reload does not resubmit old token');
  });

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
})();
