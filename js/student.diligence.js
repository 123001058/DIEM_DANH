/* =====================================================================
   LH-NaviX Student — student.diligence.js
   Bảng xếp hạng Chuyên cần tuần & bấm xem chi tiết lý do phạt từng ca
   dành cho Sinh viên (tách biệt hoàn toàn khỏi phiếu bầu kín).
   ===================================================================== */

(function () {
  const stDilState = {
    fromDate: '',
    toDate: '',
    myMssv: '',
    totalFundVnd: 0,
    diligence: [],
    detailData: null,
    detailFilter: 'penalized' // 'penalized' | 'all'
  };

  function sdEscape(str) {
    if (typeof escapeHtml === 'function') return escapeHtml(str);
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sdFmtVnd(val) {
    return Number(val || 0).toLocaleString('vi-VN') + 'đ';
  }

  function sdFmtPenaltyPts(rankingFineVnd) {
    return Math.round(Number(rankingFineVnd || 0) / 1000) + ' điểm';
  }

  function sdCleanReason(txt) {
    return String(txt || '—')
      .replace(/\(\+10k XH\)/g, '(+10 điểm trừ)')
      .replace(/\(\+100k XH\)/g, '(+100 điểm trừ)');
  }

  function sdFmtDateShort(ymd) {
    if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return ymd || '—';
    const [, m, d] = ymd.split('-');
    return `${d}/${m}`;
  }

  function sdFmtClock(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (_) {
      return '';
    }
  }

  function sdCleanNote(raw) {
    const text = String(raw || '').trim();
    if (!text) return '';
    return text
      .replace(/Chưa điểm danh \(tự động đóng phiên\)\s*·?\s*/gi, '')
      .replace(/Admin checkout\s*\d{1,2}:\d{2}(:\d{2})?\s*·?\s*/gi, '')
      .replace(/Về sớm\s*\/\s*không checkout\s*\(\+?50[.,]000đ\)\s*·?\s*/gi, '')
      .replace(/^\s*·\s*|\s*·\s*$/g, '')
      .trim();
  }

  async function initStudentDiligenceView(customFrom, customTo) {
    const root = document.getElementById('studentDiligenceRoot');
    if (!root) return;
    const fromArg = customFrom !== undefined ? (customFrom || null) : (stDilState.fromDate || null);
    const toArg = customTo !== undefined ? (customTo || null) : (stDilState.toDate || null);

    root.innerHTML = '<div class="history-empty">⏳ Đang tải Bảng xếp hạng Chuyên cần...</div>';
    try {
      const { data, error } = await supabase.rpc('student_get_diligence_ranking', {
        p_from: fromArg,
        p_to: toArg
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không tải được BXH Chuyên cần.');

      stDilState.fromDate = data.from_date || '';
      stDilState.toDate = data.to_date || '';
      stDilState.myMssv = data.my_mssv || '';
      stDilState.totalFundVnd = Number(data.total_fund_vnd || 0);
      stDilState.diligence = Array.isArray(data.diligence) ? data.diligence : [];
      renderStudentDiligenceView();
    } catch (err) {
      root.innerHTML = `<div class="history-empty" style="color:var(--err)">❌ ${sdEscape(err.message || 'Lỗi kết nối máy chủ.')}</div>`;
    }
  }

  function reloadStudentDiligenceRange() {
    const f = document.getElementById('stDilFrom')?.value || null;
    const t = document.getElementById('stDilTo')?.value || null;
    initStudentDiligenceView(f, t);
  }

  function renderStudentDiligenceView() {
    const root = document.getElementById('studentDiligenceRoot');
    if (!root) return;
    const list = stDilState.diligence || [];
    const top1 = list[0] || null;
    const myRow = list.find(x => String(x.mssv) === String(stDilState.myMssv)) || null;

    const mySummaryHtml = myRow
      ? `
        <div style="margin-bottom:12px;padding:12px 14px;border-radius:12px;background:rgba(37,99,235,0.08);border:1.5px solid rgba(37,99,235,0.28);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div>
            <div style="font-size:11.5px;font-weight:800;color:var(--primary);text-transform:uppercase;">👤 Thứ hạng của bạn (${sdEscape(sdFmtDateShort(stDilState.fromDate))} → ${sdEscape(sdFmtDateShort(stDilState.toDate))})</div>
            <div style="font-size:15px;font-weight:900;color:var(--text);margin-top:2px;">Hạng #${myRow.rank} · ${sdEscape(myRow.name)}</div>
            <div style="font-size:12.5px;color:var(--muted);margin-top:3px;">
              Có mặt: <b style="color:#15803d">${myRow.present_count}</b> · Muộn: <b style="color:#b45309">${myRow.late_count}</b> · Có phép: <b>${myRow.excused_count}</b> · Vắng K.P: <b style="color:${myRow.unexcused_count > 0 ? '#b91c1c' : '#15803d'}">${myRow.unexcused_count}</b>${Number(myRow.overtime_hours || 0) > 0 ? ` · Bù: <b style="color:#7e22ce">+${myRow.overtime_hours}h</b>` : ''}
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="text-align:right;">
              <div style="font-size:11px;color:var(--muted);font-weight:700;">Tiền phạt / Điểm trừ</div>
              <div style="font-size:14px;font-weight:900;color:${Number(myRow.total_fine_vnd || 0) > 0 ? '#b91c1c' : '#15803d'};">${sdFmtVnd(myRow.total_fine_vnd)} <span style="color:#0f766e;font-weight:800;">/ ${sdFmtPenaltyPts(myRow.ranking_fine_vnd)}</span></div>
            </div>
            <button type="button" class="btn-main" style="padding:7px 12px;font-size:12px;width:auto;" onclick="openStudentDiligenceDetail('${sdEscape(myRow.mssv).replace(/'/g, "\\'")}', '${sdEscape(myRow.name).replace(/'/g, "\\'")}')">🔍 Xem lý do</button>
          </div>
        </div>
      `
      : '';

    const top1Html = top1
      ? `
        <div style="margin-bottom:12px;padding:12px 14px;border-radius:12px;background:rgba(245,158,11,0.10);border:1px solid rgba(245,158,11,0.35);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div>
            <div style="font-size:11px;font-weight:800;color:#b45309;">🌟 CHUYÊN CẦN NHẤT KỲ (${sdEscape(sdFmtDateShort(stDilState.fromDate))} → ${sdEscape(sdFmtDateShort(stDilState.toDate))})</div>
            <div style="font-size:16px;font-weight:900;color:var(--text);margin-top:2px;">${sdEscape(top1.name)} <code style="font-size:12px;color:var(--muted);">${sdEscape(top1.mssv)}</code></div>
          </div>
          <div style="font-size:12.5px;font-weight:800;color:#0f766e;">Điểm trừ: ${sdFmtPenaltyPts(top1.ranking_fine_vnd)}</div>
        </div>
      `
      : '';

    const rowsHtml = list.length
      ? list.map(item => {
          const isTop1 = item.rank === 1;
          const isMe = String(item.mssv) === String(stDilState.myMssv);
          const rowBg = isMe
            ? 'background:rgba(37,99,235,0.08);'
            : (isTop1 ? 'background:rgba(245,158,11,0.08);' : '');
          const actualFine = Number(item.total_fine_vnd || 0);
          const rankFine = Number(item.ranking_fine_vnd || 0);
          const ot = Number(item.overtime_hours || 0);
          const safeMssv = String(item.mssv || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
          const safeName = String(item.name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
          return `
            <tr style="${rowBg}cursor:pointer;" title="Bấm để xem chi tiết lý do phạt" onclick="openStudentDiligenceDetail('${safeMssv}', '${safeName}')">
              <td style="text-align:center;font-weight:800;padding:8px 6px;">${isTop1 ? '🌟 #1' : '#' + item.rank}</td>
              <td style="padding:8px 8px;font-weight:700;white-space:nowrap;">
                ${sdEscape(item.name)}${isMe ? ' <span style="font-size:10.5px;color:var(--primary);font-weight:800;">(Bạn)</span>' : ''} <span style="font-size:11px;color:var(--muted);">🔍</span>
              </td>
              <td style="text-align:center;padding:8px 6px;color:#15803d;font-weight:700;">${item.present_count}</td>
              <td style="text-align:center;padding:8px 6px;color:#b45309;font-weight:700;">${item.late_count}</td>
              <td style="text-align:center;padding:8px 6px;">${item.excused_count}</td>
              <td style="text-align:center;padding:8px 6px;color:${item.unexcused_count > 0 ? '#b91c1c' : 'var(--muted)'};font-weight:700;">${item.unexcused_count}</td>
              <td style="text-align:center;padding:8px 6px;">${ot > 0 ? `<span style="padding:2px 6px;border-radius:6px;background:#f3e8ff;color:#7e22ce;font-size:11px;font-weight:800;">+${ot}h</span>` : '<span style="color:var(--muted)">—</span>'}</td>
              <td style="text-align:right;padding:8px 8px;font-weight:700;color:${actualFine > 0 ? '#b91c1c' : '#15803d'};white-space:nowrap;">${sdFmtVnd(actualFine)}</td>
              <td style="text-align:right;padding:8px 8px;font-weight:800;color:${rankFine === 0 ? '#15803d' : '#0f766e'};white-space:nowrap;">${sdFmtPenaltyPts(rankFine)}</td>
            </tr>
          `;
        }).join('')
      : '<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--muted);">Chưa có dữ liệu điểm danh trong khoảng ngày này.</td></tr>';

    root.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        <div style="font-size:15px;font-weight:900;color:var(--text);">🏆 Bảng xếp hạng Chuyên cần & Phạt</div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <input type="date" id="stDilFrom" value="${sdEscape(stDilState.fromDate)}" style="padding:6px 8px;border:1px solid var(--border-strong);border-radius:8px;font-size:12.5px;background:var(--surface);color:var(--text);">
          <span style="color:var(--muted);font-size:12px;">→</span>
          <input type="date" id="stDilTo" value="${sdEscape(stDilState.toDate)}" style="padding:6px 8px;border:1px solid var(--border-strong);border-radius:8px;font-size:12.5px;background:var(--surface);color:var(--text);">
          <button type="button" class="btn-main" style="padding:6px 12px;font-size:12.5px;width:auto;" onclick="reloadStudentDiligenceRange()">Xem</button>
        </div>
      </div>
      <div style="font-size:12px;color:var(--muted);margin-bottom:10px;">💡 Bấm trực tiếp vào bất kỳ dòng thành viên nào để xem <b>chi tiết từng ca bị phạt / đi muộn / vắng</b>.</div>
      ${mySummaryHtml}
      ${top1Html}
      <div style="overflow-x:auto;border:1px solid var(--border);border-radius:12px;background:var(--surface);">
        <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
          <thead>
            <tr style="background:var(--surface-2);border-bottom:1px solid var(--border);color:var(--muted);font-size:11px;text-transform:uppercase;">
              <th style="padding:9px 6px;text-align:center;">Hạng</th>
              <th style="padding:9px 8px;text-align:left;">Họ và tên</th>
              <th style="padding:9px 6px;text-align:center;">Mặt</th>
              <th style="padding:9px 6px;text-align:center;">Muộn</th>
              <th style="padding:9px 6px;text-align:center;">Phép</th>
              <th style="padding:9px 6px;text-align:center;">K.P</th>
              <th style="padding:9px 6px;text-align:center;">Bù</th>
              <th style="padding:9px 8px;text-align:right;">Tiền phạt</th>
              <th style="padding:9px 8px;text-align:right;">Điểm trừ ↑</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  }

  function ensureStudentDiligenceDetailModal() {
    let overlay = document.getElementById('studentDiligenceDetailModal');
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'studentDiligenceDetailModal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,0.55);display:none;align-items:center;justify-content:center;padding:12px;';
    overlay.onclick = (e) => { if (e.target === overlay) closeStudentDiligenceDetail(); };
    overlay.innerHTML = `
      <div style="background:var(--surface,#fff);color:var(--text,#0f172a);border-radius:14px;max-width:720px;width:100%;max-height:88vh;display:flex;flex-direction:column;padding:16px;box-shadow:0 20px 50px rgba(0,0,0,0.25);">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:10px;">
          <div>
            <div id="stDilDetailTitle" style="font-size:15.5px;font-weight:900;">🔍 Chi tiết lý do phạt</div>
            <div id="stDilDetailSub" style="font-size:12px;color:var(--muted);margin-top:2px;"></div>
          </div>
          <button type="button" onclick="closeStudentDiligenceDetail()" style="border:none;background:var(--surface-2,#f1f5f9);color:var(--muted,#64748b);width:32px;height:32px;border-radius:8px;cursor:pointer;font-size:16px;font-weight:800;flex:none;">✕</button>
        </div>
        <div id="stDilDetailSummary" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;"></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
          <button type="button" id="stDilBtnPen" onclick="setStudentDiligenceDetailFilter('penalized')" style="padding:6px 10px;border-radius:8px;border:1px solid var(--border-strong);font-size:12px;font-weight:800;cursor:pointer;">⚠️ Chỉ ca bị phạt / vắng</button>
          <button type="button" id="stDilBtnAll" onclick="setStudentDiligenceDetailFilter('all')" style="padding:6px 10px;border-radius:8px;border:1px solid var(--border-strong);font-size:12px;font-weight:800;cursor:pointer;">📋 Tất cả các ca</button>
        </div>
        <div style="overflow:auto;flex:1;border:1px solid var(--border);border-radius:10px;">
          <table style="width:100%;border-collapse:collapse;font-size:12px;">
            <thead>
              <tr style="background:var(--surface-2,#f8fafc);border-bottom:1px solid var(--border);color:var(--muted);font-size:11px;text-transform:uppercase;">
                <th style="padding:8px;text-align:left;">Ngày & Ca</th>
                <th style="padding:8px;text-align:center;">Trạng thái</th>
                <th style="padding:8px;text-align:right;">Tiền phạt</th>
                <th style="padding:8px;text-align:right;">Điểm trừ</th>
                <th style="padding:8px;text-align:left;">Lý do cụ thể / Ghi chú</th>
              </tr>
            </thead>
            <tbody id="stDilDetailTbody"></tbody>
          </table>
        </div>
        <div style="display:flex;justify-content:flex-end;margin-top:12px;">
          <button type="button" onclick="closeStudentDiligenceDetail()" style="padding:7px 14px;border-radius:8px;border:1px solid var(--border-strong);background:var(--surface-2);color:var(--text);font-size:12.5px;font-weight:700;cursor:pointer;">Đóng</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    return overlay;
  }

  function renderStudentDiligenceDetailBody() {
    const d = stDilState.detailData;
    const sumEl = document.getElementById('stDilDetailSummary');
    const tbody = document.getElementById('stDilDetailTbody');
    const btnPen = document.getElementById('stDilBtnPen');
    const btnAll = document.getElementById('stDilBtnAll');
    if (btnPen) {
      btnPen.style.background = stDilState.detailFilter === 'penalized' ? 'var(--primary,#2563eb)' : 'var(--surface-2,#f1f5f9)';
      btnPen.style.color = stDilState.detailFilter === 'penalized' ? '#fff' : 'var(--text,#0f172a)';
    }
    if (btnAll) {
      btnAll.style.background = stDilState.detailFilter === 'all' ? 'var(--primary,#2563eb)' : 'var(--surface-2,#f1f5f9)';
      btnAll.style.color = stDilState.detailFilter === 'all' ? '#fff' : 'var(--text,#0f172a)';
    }
    if (!d || !tbody) return;

    const s = d.summary || {};
    const allItems = Array.isArray(d.items) ? d.items : [];
    const penItems = allItems.filter(x => x.is_penalized);
    if (btnPen) btnPen.textContent = `⚠️ Chỉ ca bị phạt / vắng (${penItems.length})`;
    if (btnAll) btnAll.textContent = `📋 Tất cả các ca (${allItems.length})`;

    if (sumEl) {
      const ot = Number(s.overtime_hours || 0);
      sumEl.innerHTML = `
        <span style="padding:4px 9px;border-radius:999px;background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;font-size:11.5px;font-weight:800;">Tiền phạt: ${sdFmtVnd(s.total_fine_vnd)}</span>
        <span style="padding:4px 9px;border-radius:999px;background:#f0fdfa;color:#0f766e;border:1px solid #99f6e4;font-size:11.5px;font-weight:800;">Điểm trừ: ${sdFmtPenaltyPts(s.ranking_fine_vnd)}</span>
        ${ot > 0 ? `<span style="padding:4px 9px;border-radius:999px;background:#f3e8ff;color:#7e22ce;border:1px solid #d8b4fe;font-size:11.5px;font-weight:800;">⏱ Tăng ca bù: +${ot}h</span>` : ''}
      `;
    }

    const list = stDilState.detailFilter === 'penalized' ? penItems : allItems;
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:22px;color:#15803d;font-weight:700;">✅ Không có ca nào bị phạt hoặc vắng trong khoảng ngày này!</td></tr>';
      return;
    }

    const badge = (item) => {
      if (item.status === 'có mặt') return '<span style="padding:2px 7px;border-radius:6px;background:#dcfce7;color:#15803d;font-weight:700;">Có mặt</span>';
      if (item.status === 'đi muộn') return `<span style="padding:2px 7px;border-radius:6px;background:#fef3c7;color:#b45309;font-weight:800;">Muộn${item.late_minutes > 0 ? ' +' + item.late_minutes + 'p' : ''}</span>`;
      if (item.status === 'vắng có phép') return '<span style="padding:2px 7px;border-radius:6px;background:#e0f2fe;color:#0369a1;font-weight:700;">Có phép</span>';
      return '<span style="padding:2px 7px;border-radius:6px;background:#fee2e2;color:#b91c1c;font-weight:800;">Vắng K.P</span>';
    };

    tbody.innerHTML = list.map(item => {
      const clock = (item.status === 'có mặt' || item.status === 'đi muộn') ? sdFmtClock(item.checkin_at) : '';
      const lateFine = Number(item.late_fine_vnd || 0);
      const rankFine = Number(item.ranking_fine_vnd || 0);
      const ot = Number(item.overtime_hours || 0);
      const note = sdCleanNote(item.note);
      return `
        <tr style="border-bottom:1px solid var(--border);">
          <td style="padding:8px;white-space:nowrap;">
            <div style="font-weight:800;">${sdEscape(sdFmtDateShort(item.sess_date))} · ${sdEscape(item.session_name)}</div>
            ${clock ? `<div style="font-size:10.5px;color:var(--muted);">Quét lúc ${sdEscape(clock)}</div>` : ''}
          </td>
          <td style="padding:8px;text-align:center;white-space:nowrap;">${badge(item)}</td>
          <td style="padding:8px;text-align:right;font-weight:700;color:${lateFine > 0 ? '#b91c1c' : '#15803d'};white-space:nowrap;">${sdFmtVnd(lateFine)}</td>
          <td style="padding:8px;text-align:right;font-weight:800;color:${rankFine > 0 ? '#0f766e' : '#15803d'};white-space:nowrap;">${sdFmtPenaltyPts(rankFine)}</td>
          <td style="padding:8px;">
            <div style="font-weight:600;">${sdEscape(sdCleanReason(item.reason_text))}${ot > 0 ? ` <span style="padding:1px 6px;border-radius:5px;background:#f3e8ff;color:#7e22ce;font-size:10.5px;font-weight:800;">⏱ +${ot}h bù</span>` : ''}</div>
            ${note ? `<div style="margin-top:2px;font-size:11px;color:var(--muted);">📝 ${sdEscape(note)}</div>` : ''}
          </td>
        </tr>
      `;
    }).join('');
  }

  async function openStudentDiligenceDetail(mssv, name) {
    const overlay = ensureStudentDiligenceDetailModal();
    const titleEl = document.getElementById('stDilDetailTitle');
    const subEl = document.getElementById('stDilDetailSub');
    const sumEl = document.getElementById('stDilDetailSummary');
    const tbody = document.getElementById('stDilDetailTbody');

    stDilState.detailData = null;
    stDilState.detailFilter = 'penalized';

    if (titleEl) titleEl.textContent = `🔍 Chi tiết phạt: ${name || mssv} (${mssv})`;
    if (subEl) subEl.textContent = `Khoảng thời gian: ${stDilState.fromDate || '—'} → ${stDilState.toDate || '—'}`;
    if (sumEl) sumEl.innerHTML = '';
    if (tbody) tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:22px;color:var(--muted);">⏳ Đang tải chi tiết từng ca...</td></tr>';

    overlay.style.display = 'flex';

    try {
      const { data, error } = await supabase.rpc('student_get_diligence_details', {
        p_mssv: mssv,
        p_from: stDilState.fromDate || null,
        p_to: stDilState.toDate || null
      });
      if (error || !data?.ok) throw new Error(data?.message || error?.message || 'Không tải được chi tiết phạt.');
      stDilState.detailData = data;
      if (subEl) subEl.textContent = `Khoảng thời gian: ${data.from_date || stDilState.fromDate} → ${data.to_date || stDilState.toDate}`;
      renderStudentDiligenceDetailBody();
    } catch (err) {
      if (tbody) tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:20px;color:#b91c1c;font-weight:700;">❌ ${sdEscape(err.message)}</td></tr>`;
    }
  }

  function closeStudentDiligenceDetail() {
    const overlay = document.getElementById('studentDiligenceDetailModal');
    if (overlay) overlay.style.display = 'none';
  }

  function setStudentDiligenceDetailFilter(mode) {
    stDilState.detailFilter = mode === 'all' ? 'all' : 'penalized';
    renderStudentDiligenceDetailBody();
  }

  window.initStudentDiligenceView = initStudentDiligenceView;
  window.reloadStudentDiligenceRange = reloadStudentDiligenceRange;
  window.openStudentDiligenceDetail = openStudentDiligenceDetail;
  window.closeStudentDiligenceDetail = closeStudentDiligenceDetail;
  window.setStudentDiligenceDetailFilter = setStudentDiligenceDetailFilter;
})();
