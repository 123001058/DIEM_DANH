/* =====================================================================
   LH-NaviX — js/robocon.rules.js
   Ngân hàng Luật ABU Robocon 2027 (Rulebook V1.1 + Appendix V1.1 + Redline)
   Dùng chung cho cả Admin (admin.html) và Sinh viên (checkin.html).
   Hỗ trợ:
   - Tìm kiếm từ khóa song ngữ EN–VI không phân biệt dấu (vd: "earth", "khối đất", "mustika")
   - Tra cứu chính xác theo số mục (vd: "1.1", "3.5.4", "6.6.2", "APP-1.3" — không dính nhầm "1.10")
   - Đếm tổng số điều luật liên quan, nổi bật các luật ngoại lệ / xung đột & thay đổi V1.1
   - Nhảy nhanh theo liên kết chéo giữa các điều luật
   ===================================================================== */

(function () {
  let rulesBankCache = null;
  let rulesBankPromise = null;
  const instanceState = {};

  function rEscape(str) {
    if (typeof escapeHtml === 'function') return escapeHtml(str);
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeText(str) {
    return String(str ?? '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/\s+/g, ' ')
      .trim();
  }

  async function loadRulesBank() {
    if (rulesBankCache) return rulesBankCache;
    if (!rulesBankPromise) {
      rulesBankPromise = fetch('data/robocon_2027_rules_bank.json?v=3')
        .then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then(data => {
          rulesBankCache = data;
          return data;
        })
        .catch(err => {
          rulesBankPromise = null;
          throw err;
        });
    }
    return rulesBankPromise;
  }

  function parseSectionQuery(rawQuery) {
    const cleaned = normalizeText(rawQuery)
      .replace(/^(muc|rule|dieu|section|sec|appendix|phu luc)\s+/i, '')
      .trim();
    const faqM = cleaned.match(/^(?:faq[- ]?)?(\d+[a-z])$/i);
    if (faqM) {
      return {
        isAppendix: false,
        isFaq: true,
        num: faqM[1].toLowerCase(),
        full: `faq-${faqM[1].toLowerCase()}`
      };
    }
    const m = cleaned.match(/^(app[- ]?)?(\d+(?:\.\d+)*)$/i);
    if (!m) return null;
    return {
      isAppendix: Boolean(m[1]),
      isFaq: false,
      num: m[2],
      full: m[1] ? `app-${m[2]}` : m[2]
    };
  }

  function matchesSectionId(ruleId, secQuery) {
    const idLow = String(ruleId || '').toLowerCase();
    if (secQuery.isFaq) {
      return idLow === secQuery.full || idLow.replace(/^faq-/, '') === secQuery.num;
    }
    if (idLow.startsWith('faq-')) return false;
    const idBare = idLow.replace(/^app-/, '');
    if (secQuery.isAppendix) {
      if (!idLow.startsWith('app-')) return false;
      return idBare === secQuery.num || idBare.startsWith(secQuery.num + '.');
    }
    return idBare === secQuery.num || idBare.startsWith(secQuery.num + '.');
  }

  function searchRoboconRules(rules, rawQuery, filterMode) {
    const list = Array.isArray(rules) ? rules : [];
    const q = String(rawQuery ?? '').trim();
    const filter = filterMode || 'all';

    let matched = [];
    let isSectionMode = false;

    if (!q) {
      matched = list.map(r => ({ rule: r, matchType: 'all', score: 0 }));
    } else {
      const secQuery = parseSectionQuery(q);
      if (secQuery) {
        isSectionMode = true;
        const directIds = new Set();
        for (const r of list) {
          if (matchesSectionId(r.id, secQuery)) {
            directIds.add(r.id);
            const exact = String(r.id).toLowerCase().replace(/^app-/, '') === secQuery.num;
            matched.push({ rule: r, matchType: exact ? 'exact_id' : 'sub_id', score: exact ? 100 : 80 });
          }
        }
        // Also include rules whose conflicts/related_ids point to matched sections
        for (const r of list) {
          if (directIds.has(r.id)) continue;
          const hasConflictRef = (r.conflicts || []).some(c => directIds.has(c.target_id) || matchesSectionId(c.target_id, secQuery));
          const hasRelRef = (r.related_ids || []).some(rid => directIds.has(rid) || matchesSectionId(rid, secQuery));
          if (hasConflictRef) {
            matched.push({ rule: r, matchType: 'conflict_ref', score: 50 });
          } else if (hasRelRef) {
            matched.push({ rule: r, matchType: 'related_ref', score: 30 });
          }
        }
      } else {
        const normQ = normalizeText(q);
        const tokens = normQ.split(' ').filter(Boolean);
        const directIds = new Set();

        for (const r of list) {
          const hayId = normalizeText(r.id);
          const hayTitle = normalizeText(`${r.title_vi} ${r.title_en}`);
          const hayKw = normalizeText((r.keywords || []).join(' '));
          const hayBody = normalizeText(`${r.body_vi} ${r.body_en} ${r.redline_note || ''} ${r.faq_note || ''}`);
          const hayConf = normalizeText((r.conflicts || []).map(c => `${c.label} ${c.note} ${c.target_id}`).join(' '));
          const hayAll = `${hayId} ${hayTitle} ${hayKw} ${hayBody} ${hayConf}`;

          if (tokens.every(t => hayAll.includes(t))) {
            directIds.add(r.id);
            let score = 10;
            if (hayTitle.includes(normQ)) score += 40;
            if (hayKw.includes(normQ)) score += 30;
            if (hayConf.includes(normQ)) score += 20;
            if ((r.conflicts || []).length > 0) score += 8;
            matched.push({ rule: r, matchType: 'keyword', score });
          }
        }

        // Surface any rule that explicitly conflicts with a directly matched rule (so user never misses conflicts!)
        for (const r of list) {
          if (directIds.has(r.id)) continue;
          const pointsToDirect = (r.conflicts || []).some(c => directIds.has(c.target_id));
          if (pointsToDirect) {
            matched.push({ rule: r, matchType: 'conflict_ref', score: 15 });
          }
        }
      }
    }

    // Apply chip filter
    let filtered = matched;
    if (filter === 'faq') {
      filtered = matched.filter(m => Boolean(m.rule.is_faq_v10) || m.rule.source === 'FAQ V1.0' || (m.rule.amended_by || []).length > 0);
    } else if (filter === 'conflicts') {
      filtered = matched.filter(m => (m.rule.conflicts || []).length > 0 || m.matchType === 'conflict_ref');
    } else if (filter === 'redline') {
      filtered = matched.filter(m => Boolean(m.rule.is_redline_v11));
    } else if (filter === 'rulebook') {
      filtered = matched.filter(m => m.rule.source === 'Rulebook V1.1');
    } else if (filter === 'appendix') {
      filtered = matched.filter(m => m.rule.source === 'Appendix V1.1');
    }

    if (q) {
      filtered.sort((a, b) => b.score - a.score);
    }

    const conflictCount = matched.filter(m => (m.rule.conflicts || []).length > 0 || m.matchType === 'conflict_ref').length;
    const redlineCount = matched.filter(m => Boolean(m.rule.is_redline_v11)).length;
    const faqCount = matched.filter(m => Boolean(m.rule.is_faq_v10) || m.rule.source === 'FAQ V1.0').length;

    return {
      items: filtered,
      totalMatched: matched.length,
      conflictCount,
      redlineCount,
      faqCount,
      isSectionMode
    };
  }

  function getConflictTypeBadge(type) {
    if (type === 'conflict') return '⚠️ Xung đột / Dễ nhầm';
    if (type === 'exception') return '🔀 Ngoại lệ luật';
    if (type === 'override') return '⚖️ Thứ tự ưu tiên';
    if (type === 'redline') return '🆕 Thay đổi V1.1';
    if (type === 'condition') return '📌 Điều kiện áp dụng';
    return '🔗 Liên quan chặt';
  }

  function renderRulesBank(rootId) {
    const root = document.getElementById(rootId);
    if (!root) return;

    const st = instanceState[rootId] || { query: '', filter: 'all', showEn: {}, highlightId: '' };
    instanceState[rootId] = st;

    if (!rulesBankCache) {
      root.innerHTML = '<div class="history-empty" style="padding:24px;text-align:center">Đang tải Ngân hàng Luật ABU Robocon 2027 (V1.1)...</div>';
      return;
    }

    const rules = rulesBankCache.rules || [];
    const res = searchRoboconRules(rules, st.query, st.filter);
    const quickChips = ['FAQ-3g', 'FAQ-3l', 'FAQ-6e', 'FAQ-11g', 'earth', 'sky', 'mustika', 'retry', 'transfer', '3.5', '6.6', '11.4'];

    const filterButtons = [
      { id: 'all', label: `Tất cả (${res.totalMatched})` },
      { id: 'faq', label: `📌 FAQ V1.0 (${res.faqCount})` },
      { id: 'conflicts', label: `⚠️ Ngoại lệ & Xung đột (${res.conflictCount})` },
      { id: 'redline', label: `🆕 Thay đổi V1.1 (${res.redlineCount})` },
      { id: 'rulebook', label: '📘 Rulebook V1.1' },
      { id: 'appendix', label: '📐 Appendix V1.1' }
    ];

    const summaryText = st.query
      ? `Tìm thấy <b>${res.totalMatched}</b> điều luật liên quan đến "<b>${rEscape(st.query)}</b>"${res.isSectionMode ? ' (tra cứu mã mục chính xác)' : ''} · <span style="color:#0f766e;font-weight:700">📌 ${res.faqCount} mục FAQ V1.0</span> · <span style="color:#b45309;font-weight:700">⚠️ ${res.conflictCount} ngoại lệ/xung đột</span>`
      : `Tổng cộng <b>${rules.length}</b> điều luật chính thức (Rulebook V1.1 + Appendix V1.1 + <b>FAQ V1.0</b>) · <span style="color:#0f766e;font-weight:700">📌 ${res.faqCount} mục FAQ V1.0</span> · <span style="color:#b45309;font-weight:700">⚠️ ${res.conflictCount} ngoại lệ/xung đột</span>`;

    const cardsHtml = res.items.length
      ? res.items.map(({ rule: r, matchType }) => {
          const isHighlighted = st.highlightId && st.highlightId === r.id;
          const isApp = r.source === 'Appendix V1.1';
          const isFaq = Boolean(r.is_faq_v10) || r.source === 'FAQ V1.0';
          const refTagHtml = matchType === 'conflict_ref'
            ? '<span class="rb-badge rb-badge-warn">⚠️ Luật xung đột / Ngoại lệ liên quan</span>'
            : matchType === 'related_ref'
              ? '<span class="rb-badge rb-badge-info">🔗 Tham chiếu chéo</span>'
              : '';

          const faqUpdateHtml = (r.faq_note || (r.amended_by && r.amended_by.length))
            ? `<div class="rb-faq-box">📌 <b>Cập nhật FAQ V1.0:</b> ${rEscape(r.faq_note || 'Điều luật này đã được FAQ V1.0 bổ sung/làm rõ.')} ${(r.amended_by || []).map(fid => `<button type="button" class="rb-rel-chip" onclick="jumpToRoboconRule('${rEscape(rootId)}', '${rEscape(fid)}')">Xem ${rEscape(fid)} →</button>`).join(' ')}</div>`
            : '';

          const imgHtml = r.image_url
            ? `<details class="rb-img-details"><summary>🖼️ Xem hình minh họa CAD chuẩn FAQ V1.0</summary><a href="${rEscape(r.image_url)}" target="_blank" rel="noopener"><img src="${rEscape(r.image_url)}" alt="${rEscape(r.title_vi)}" class="rb-rule-img" loading="lazy" /></a></details>`
            : '';

          const conflictsHtml = (r.conflicts || []).map(c => `
            <div class="rb-conflict-box">
              <div class="rb-conflict-head">
                <span class="rb-conflict-tag">${rEscape(getConflictTypeBadge(c.type))}</span>
                <button type="button" class="rb-jump-btn" onclick="jumpToRoboconRule('${rEscape(rootId)}', '${rEscape(c.target_id)}')">Xem Mục ${rEscape(c.target_id)} →</button>
              </div>
              <div class="rb-conflict-title">${rEscape(c.label)}</div>
              <div class="rb-conflict-note">${rEscape(c.note)}</div>
            </div>
          `).join('');

          const redlineHtml = r.is_redline_v11 && r.redline_note
            ? `<div class="rb-redline-box">🆕 <b>Thay đổi V1.1 (Redline):</b> ${rEscape(r.redline_note)}</div>`
            : '';

          const relatedHtml = (r.related_ids || []).length
            ? `<div class="rb-related-row"><span style="font-size:11px;font-weight:700;color:var(--muted)">🔗 Liên quan:</span>${r.related_ids.map(rid => `<button type="button" class="rb-rel-chip" onclick="jumpToRoboconRule('${rEscape(rootId)}', '${rEscape(rid)}')">Mục ${rEscape(rid)}</button>`).join('')}</div>`
            : '';

          return `
            <article class="rb-rule-card ${isHighlighted ? 'rb-highlight' : ''}" data-rule-id="${rEscape(r.id)}">
              <div class="rb-rule-head">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  <span class="rb-sec-pill ${isApp ? 'is-app' : ''} ${isFaq ? 'is-faq' : ''}">${isFaq ? rEscape(r.id) : 'Mục ' + rEscape(r.id)}</span>
                  <span class="rb-src-pill">${rEscape(r.source)} · Tr.${rEscape(r.page)}</span>
                  ${isFaq ? '<span class="rb-badge rb-badge-faq">📌 FAQ V1.0</span>' : ''}
                  ${r.is_redline_v11 ? '<span class="rb-badge rb-badge-v11">🆕 V1.1</span>' : ''}
                  ${refTagHtml}
                </div>
                <span class="rb-chap-label">${rEscape(r.chapter_vi)}</span>
              </div>
              <div class="rb-rule-title">${rEscape(r.title_vi)}</div>
              <div class="rb-rule-body-vi">${rEscape(r.body_vi)}</div>
              <details class="rb-en-details">
                <summary>📄 Xem nguyên văn tiếng Anh (${rEscape(r.title_en)})</summary>
                <div class="rb-rule-body-en">${rEscape(r.body_en)}</div>
              </details>
              ${faqUpdateHtml}
              ${imgHtml}
              ${redlineHtml}
              ${conflictsHtml}
              ${relatedHtml}
            </article>
          `;
        }).join('')
      : `<div class="history-empty" style="padding:28px 16px;text-align:center">Không tìm thấy điều luật nào khớp với "<b>${rEscape(st.query)}</b>". Thử từ khóa ngắn hơn (vd: <code>earth</code>, <code>sky</code>, <code>mustika</code>, <code>1.1</code>, <code>6.3</code>).</div>`;

    root.innerHTML = `
      <div class="rb-wrap">
        <div class="rb-search-bar">
          <div class="rb-search-input-wrap">
            <span class="rb-search-icon">🔍</span>
            <input
              type="text"
              id="${rEscape(rootId)}_searchInput"
              class="rb-search-input"
              placeholder="Tìm từ khóa (vd: earth, sky, mustika, khối đất, lật...) hoặc số mục (vd: 1.1, 3.5.4, 6.3)..."
              value="${rEscape(st.query)}"
              oninput="onRoboconRulesSearch('${rEscape(rootId)}', this.value)"
            />
            ${st.query ? `<button type="button" class="rb-clear-btn" onclick="onRoboconRulesSearch('${rEscape(rootId)}', '')" title="Xóa từ khóa">✕</button>` : ''}
          </div>
          <div class="rb-quick-row">
            <span style="font-size:11px;font-weight:700;color:var(--muted)">Gợi ý nhanh:</span>
            ${quickChips.map(c => `<button type="button" class="rb-quick-chip ${normalizeText(st.query) === normalizeText(c) ? 'active' : ''}" onclick="setRoboconRulesQuickQuery('${rEscape(rootId)}', '${rEscape(c)}')">${rEscape(c)}</button>`).join('')}
          </div>
          <div class="rb-filter-row">
            ${filterButtons.map(b => `<button type="button" class="rb-filter-btn ${st.filter === b.id ? 'active' : ''}" onclick="setRoboconRulesFilter('${rEscape(rootId)}', '${rEscape(b.id)}')">${b.label}</button>`).join('')}
          </div>
          <div class="rb-summary-bar">${summaryText}</div>
        </div>
        <div class="rb-list">${cardsHtml}</div>
      </div>
    `;

    // Keep cursor at end of search input if user was typing
    const inp = document.getElementById(`${rootId}_searchInput`);
    if (inp && st._keepFocus) {
      inp.focus();
      const len = inp.value.length;
      try { inp.setSelectionRange(len, len); } catch (_) {}
      st._keepFocus = false;
    }
  }

  async function mountRoboconRulesBank(rootId, initialQuery) {
    const root = document.getElementById(rootId);
    if (!root) return;
    if (!instanceState[rootId]) {
      instanceState[rootId] = { query: '', filter: 'all', highlightId: '' };
    }
    if (typeof initialQuery === 'string') {
      instanceState[rootId].query = initialQuery;
      instanceState[rootId].filter = 'all';
    }
    renderRulesBank(rootId);
    try {
      await loadRulesBank();
      renderRulesBank(rootId);
    } catch (err) {
      root.innerHTML = `<div class="history-empty" style="color:var(--err);padding:20px">Không tải được Ngân hàng Luật V1.1 (${rEscape(err.message)}).</div>`;
    }
  }

  function onRoboconRulesSearch(rootId, val) {
    if (!instanceState[rootId]) instanceState[rootId] = { query: '', filter: 'all', highlightId: '' };
    instanceState[rootId].query = String(val ?? '');
    instanceState[rootId].highlightId = '';
    instanceState[rootId]._keepFocus = true;
    renderRulesBank(rootId);
  }

  function setRoboconRulesQuickQuery(rootId, q) {
    if (!instanceState[rootId]) instanceState[rootId] = { query: '', filter: 'all', highlightId: '' };
    instanceState[rootId].query = q;
    instanceState[rootId].filter = 'all';
    instanceState[rootId].highlightId = '';
    renderRulesBank(rootId);
  }

  function setRoboconRulesFilter(rootId, filterId) {
    if (!instanceState[rootId]) instanceState[rootId] = { query: '', filter: 'all', highlightId: '' };
    instanceState[rootId].filter = filterId;
    renderRulesBank(rootId);
  }

  function jumpToRoboconRule(rootId, targetId) {
    if (!instanceState[rootId]) instanceState[rootId] = { query: '', filter: 'all', highlightId: '' };
    instanceState[rootId].query = targetId;
    instanceState[rootId].filter = 'all';
    instanceState[rootId].highlightId = targetId;
    renderRulesBank(rootId);
    const el = document.querySelector(`#${rootId} [data-rule-id="${CSS.escape ? CSS.escape(targetId) : targetId}"]`);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function extractRuleIdsFromRef(ruleRef) {
    const raw = String(ruleRef || '');
    if (!raw) return [];
    // Loại bỏ version "V1.1" / "V1.0" trước khi tách mã mục
    const cleaned = raw.replace(/\bV\d+\.\d+\b/gi, ' ');
    const matches = cleaned.match(/(?:FAQ-\d+[a-z]|APP-\d+(?:\.\d+)*|\b\d+\.\d+(?:\.\d+)*)/gi) || [];
    const seen = new Set();
    const out = [];
    for (const m of matches) {
      const id = /^faq-/i.test(m)
        ? 'FAQ-' + m.slice(4).toLowerCase()
        : m.toUpperCase();
      if (!seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    }
    return out;
  }

  function renderRoboconRuleChips(ruleRef) {
    const ids = extractRuleIdsFromRef(ruleRef);
    if (!ids.length) return '';
    const chips = ids.map(id => {
      const safe = rEscape(id);
      return `<button type="button" class="rb-ref-chip" onclick="openRoboconRuleModal('${safe}')" title="Bấm để xem nguyên văn luật tiếng Anh PDF">📖 Sec. ${safe}</button>`;
    }).join('');
    return `<div class="rb-ref-chip-row"><span class="rb-ref-chip-label">📄 Luật gốc PDF (EN/VI):</span>${chips}</div>`;
  }

  function closeRoboconRuleModal() {
    const el = document.getElementById('rbRuleLookupModal');
    if (el) el.remove();
  }

  async function openRoboconRuleModal(ruleRefOrId) {
    const ids = extractRuleIdsFromRef(ruleRefOrId);
    if (!ids.length) return;

    closeRoboconRuleModal();
    const overlay = document.createElement('div');
    overlay.id = 'rbRuleLookupModal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:10020;background:rgba(15,23,42,0.68);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:14px';
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeRoboconRuleModal(); });
    overlay.innerHTML = `
      <div style="width:100%;max-width:680px;max-height:86vh;background:var(--surface,#fff);color:var(--text,#0f172a);border-radius:14px;border:1px solid var(--border,#e2e8f0);box-shadow:0 20px 50px rgba(0,0,0,0.3);display:flex;flex-direction:column;overflow:hidden">
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--border,#e2e8f0);background:var(--surface-2,#f8fafc)">
          <div style="font-weight:800;font-size:14px">📖 Đối chiếu Luật Gốc ABU Robocon 2027 (EN / VI)</div>
          <button type="button" onclick="closeRoboconRuleModal()" style="border:1px solid var(--border-strong,#cbd5e1);background:var(--surface,#fff);color:var(--text,#0f172a);border-radius:8px;padding:4px 10px;font-weight:700;cursor:pointer">✕ Đóng</button>
        </div>
        <div id="rbRuleLookupBody" style="padding:14px 16px;overflow-y:auto;display:flex;flex-direction:column;gap:12px">
          <div style="font-size:13px;color:var(--muted,#64748b)">Đang tải nguyên văn điều luật...</div>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const body = document.getElementById('rbRuleLookupBody');
    try {
      const bank = await loadRulesBank();
      const byId = new Map((bank.rules || []).map(r => [String(r.id).toUpperCase(), r]));
      const found = ids.map(id => byId.get(String(id).toUpperCase())).filter(Boolean);

      if (!found.length) {
        body.innerHTML = `<div style="font-size:13px;color:var(--muted,#64748b)">Không tìm thấy mã mục <b>${rEscape(ids.join(', '))}</b> trong Ngân hàng Luật.</div>`;
        return;
      }

      body.innerHTML = found.map(r => {
        const conflictsHtml = (r.conflicts || []).length
          ? `<div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:#fff7ed;border:1px solid #fed7aa;font-size:12px;color:#9a3412">
              <b>⚠️ Lưu ý / Ngoại lệ liên quan:</b>
              ${r.conflicts.map(c => `<div style="margin-top:4px">• <button type="button" onclick="openRoboconRuleModal('${rEscape(c.target_id)}')" style="border:0;background:transparent;color:#c2410c;font-weight:800;text-decoration:underline;cursor:pointer;padding:0">Sec. ${rEscape(c.target_id)}</button>: ${rEscape(c.note)}</div>`).join('')}
            </div>`
          : '';
        const faqModalHtml = (r.faq_note || (r.amended_by && r.amended_by.length))
          ? `<div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:#ecfdf5;border:1px solid #6ee7b7;font-size:12px;color:#065f46">
              <b>📌 Cập nhật FAQ V1.0:</b> ${rEscape(r.faq_note || 'Xem mục FAQ V1.0 liên quan:')}
              ${(r.amended_by || []).map(fid => `<button type="button" onclick="openRoboconRuleModal('${rEscape(fid)}')" style="border:0;background:transparent;color:#047857;font-weight:800;text-decoration:underline;cursor:pointer;padding:0 4px">${rEscape(fid)}</button>`).join('')}
            </div>`
          : '';
        const imgModalHtml = r.image_url
          ? `<div style="margin-top:8px"><a href="${rEscape(r.image_url)}" target="_blank" rel="noopener"><img src="${rEscape(r.image_url)}" alt="${rEscape(r.title_vi)}" style="width:100%;border-radius:8px;border:1px solid #cbd5e1;display:block" /></a></div>`
          : '';
        return `
          <div style="border:1px solid var(--border,#e2e8f0);border-radius:10px;padding:12px 14px;background:var(--surface,#fff)">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
              <span style="display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:800;color:#1d4ed8;background:#eff6ff;border:1px solid #bfdbfe;padding:2px 9px;border-radius:999px">Sec. ${rEscape(r.id)} · ${rEscape(r.source)} (Page ${rEscape(r.page)})</span>
              <span style="font-size:11.5px;color:var(--muted,#64748b);font-weight:600">${rEscape(r.chapter || r.chapter_vi || '')}</span>
            </div>
            <div style="font-size:13.5px;font-weight:800;margin-bottom:8px;color:var(--text,#0f172a)">${rEscape(r.title_en)} <span style="font-weight:600;color:var(--muted,#64748b)">(${rEscape(r.title_vi)})</span></div>
            <div style="padding:10px 12px;border-radius:8px;background:#f8fafc;border-left:3.5px solid #2563eb;font-size:12.5px;line-height:1.58;color:#0f172a;white-space:pre-wrap"><b>[Official English PDF — Page ${rEscape(r.page)}]</b>\n${rEscape(r.body_en)}</div>
            <div style="margin-top:8px;font-size:12.5px;line-height:1.55;color:var(--text,#334155)"><b>[Tiếng Việt]</b> ${rEscape(r.body_vi)}</div>
            ${faqModalHtml}
            ${imgModalHtml}
            ${conflictsHtml}
          </div>
        `;
      }).join('');
    } catch (err) {
      if (body) body.innerHTML = `<div style="font-size:13px;color:var(--err,#dc2626)">Lỗi tải Ngân hàng Luật: ${rEscape(err?.message || err)}</div>`;
    }
  }

  window.mountRoboconRulesBank = mountRoboconRulesBank;
  window.onRoboconRulesSearch = onRoboconRulesSearch;
  window.setRoboconRulesQuickQuery = setRoboconRulesQuickQuery;
  window.setRoboconRulesFilter = setRoboconRulesFilter;
  window.jumpToRoboconRule = jumpToRoboconRule;
  window.extractRuleIdsFromRef = extractRuleIdsFromRef;
  window.renderRoboconRuleChips = renderRoboconRuleChips;
  window.openRoboconRuleModal = openRoboconRuleModal;
  window.closeRoboconRuleModal = closeRoboconRuleModal;
  window._roboconRulesSearchEngine = { parseSectionQuery, searchRoboconRules, normalizeText, extractRuleIdsFromRef };
})();
