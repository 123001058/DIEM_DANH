/* =====================================================================
   LH-NaviX Admin — admin.voting.js
   Quản lý đợt Bầu chọn thành viên ra sân thi đấu (Top 8, 1 người = 1 phiếu,
   cho phép tự bầu) và Bảng xếp hạng Thành viên chuyên cần nhất tách riêng.
   ===================================================================== */

(function () {
  const voteAdminState = {
    tab: 'voting', // 'voting' | 'diligence'
    selectedRoundId: null,
    rounds: [],
    selectedRound: null,
    students: [],
    selectedCandMssvs: new Set(),
    leaderboard: [],
    voters: [],
    diligence: [],
    diligenceFrom: '',
    diligenceTo: '',
    totalFundVnd: 0,
    voterFilter: 'all',
    voterSearch: ''
  };

  function vaEscape(str) {
    if (typeof escapeHtml === 'function') return escapeHtml(str);
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function vaToast(title, text, type) {
    const map = { success: 'ok', ok: 'ok', error: 'err', err: 'err', warning: 'warn', warn: 'warn', info: 'info' };
    if (typeof toast === 'function') toast(map[type] || 'info', title, text);
    else alert(`${title}: ${text}`);
  }

  function vaFmtDate(iso) {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return String(iso);
    }
  }

  function vaFmtVnd(val) {
    return Number(val || 0).toLocaleString('vi-VN') + 'đ';
  }

  function vaPenaltyPts(rankingFineVnd) {
    return Math.round(Number(rankingFineVnd || 0) / 1000);
  }

  function vaFmtPenaltyPts(rankingFineVnd) {
    return vaPenaltyPts(rankingFineVnd) + ' điểm';
  }

  function vaCleanReasonText(txt) {
    return String(txt || '—')
      .replace(/\(\+10k XH\)/g, '(+10 điểm trừ)')
      .replace(/\(\+100k XH\)/g, '(+100 điểm trừ)');
  }

  function calcRankingFineVnd(item) {
    if (item && item.ranking_fine_vnd !== undefined && item.ranking_fine_vnd !== null) {
      return Number(item.ranking_fine_vnd) || 0;
    }
    const lateFine = Number(item?.total_fine_vnd || 0);
    const excused = Number(item?.excused_count || 0);
    const unexcused = Number(item?.unexcused_count || 0);
    return lateFine + excused * 10000 + unexcused * 100000;
  }

  async function initAdminVotingView(roundIdOverride, customFrom, customTo) {
    const targetRound = roundIdOverride !== undefined ? roundIdOverride : voteAdminState.selectedRoundId;
    const fromArg = customFrom !== undefined ? (customFrom || null) : (voteAdminState.diligenceFrom || null);
    const toArg = customTo !== undefined ? (customTo || null) : (voteAdminState.diligenceTo || null);

    try {
      const { data, error } = await supabase.rpc('admin_get_voting_dashboard', {
        p_round_id: targetRound || null,
        p_diligence_from: fromArg,
        p_diligence_to: toArg
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không tải được dữ liệu bầu chọn.');

      voteAdminState.selectedRoundId = data.selected_round_id || null;
      voteAdminState.selectedRound = data.selected_round || null;
      voteAdminState.rounds = data.rounds || [];
      voteAdminState.students = data.students || [];
      voteAdminState.leaderboard = data.leaderboard || [];
      voteAdminState.voters = data.voters || [];
      voteAdminState.diligence = data.diligence || [];
      voteAdminState.diligenceFrom = data.diligence_from || '';
      voteAdminState.diligenceTo = data.diligence_to || '';
      voteAdminState.totalFundVnd = Number(data.total_fund_vnd || 0);

      renderAdminVotingDashboard();
    } catch (err) {
      vaToast('Lỗi tải Bầu chọn', err.message || 'Không thể kết nối.', 'error');
    }
  }

  function mountAdminSelfVote() {
    if (typeof initStudentVotingView === 'function') {
      initStudentVotingView({
        rootId: 'adminSelfVoteRoot',
        onVoted: () => {
          initAdminVotingView(voteAdminState.selectedRoundId);
        }
      });
    }
  }

  function switchAdminVotingTab(tabName) {
    const allowed = ['voting', 'cast', 'diligence'];
    voteAdminState.tab = allowed.includes(tabName) ? tabName : 'voting';
    const map = {
      voting: { btn: 'voteTabVotingBtn', panel: 'votePanelVoting' },
      cast: { btn: 'voteTabCastBtn', panel: 'votePanelCast' },
      diligence: { btn: 'voteTabDiligenceBtn', panel: 'votePanelDiligence' }
    };
    for (const key of allowed) {
      const btn = document.getElementById(map[key].btn);
      const panel = document.getElementById(map[key].panel);
      if (btn) btn.className = voteAdminState.tab === key ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
      if (panel) panel.style.display = voteAdminState.tab === key ? 'block' : 'none';
    }
    if (voteAdminState.tab === 'cast') {
      mountAdminSelfVote();
    }
  }

  function renderAdminVotingDashboard() {
    switchAdminVotingTab(voteAdminState.tab);
    renderVotingRoundHeader();
    renderVotingLeaderboard();
    renderVotingVotersTable();
    renderDiligenceSection();
  }

  function renderVotingRoundHeader() {
    const sel = document.getElementById('voteRoundSelect');
    const metaEl = document.getElementById('voteRoundMetaInfo');
    const btnOpen = document.getElementById('btnToggleVoteRoundOpen');
    const btnPub = document.getElementById('btnToggleVoteRoundPublish');
    const btnDel = document.getElementById('btnDeleteVoteRound');

    if (sel) {
      sel.innerHTML = voteAdminState.rounds.length
        ? voteAdminState.rounds.map(r => {
            const icon = r.is_open ? '🟢' : (r.is_published ? '📢' : '🔒');
            return `<option value="${vaEscape(r.id)}" ${r.id === voteAdminState.selectedRoundId ? 'selected' : ''}>${icon} ${vaEscape(r.title)} (${Number(r.vote_count || 0)} phiếu)</option>`;
          }).join('')
        : '<option value="">Chưa có đợt bầu chọn nào</option>';
    }

    const cur = voteAdminState.selectedRound;
    if (cur) {
      if (metaEl) {
        const candCount = Array.isArray(cur.candidate_mssvs) && cur.candidate_mssvs.length
          ? `${cur.candidate_mssvs.length} ứng viên`
          : 'Tất cả thành viên';
        metaEl.innerHTML = `
          <span class="badge" style="background:#e0f2fe;color:#0369a1;font-weight:700">🏆 Lấy Top ${Number(cur.top_n)} / ${candCount}</span>
          <span class="badge" style="background:#f3e8ff;color:#6b21a8;font-weight:700">☑️ Mỗi bạn bầu đủ ${Number(cur.max_choices || 10)} người</span>
          <span class="badge" style="background:${cur.allow_self_vote ? '#dcfce7' : '#f1f5f9'};color:${cur.allow_self_vote ? '#15803d' : '#475569'};font-weight:700">${cur.allow_self_vote ? '✅ Được tự bầu' : '🚫 Không tự bầu'}</span>
          <span>Mở: ${vaFmtDate(cur.opens_at)} → Hạn: ${vaFmtDate(cur.closes_at)}</span>
          <span>Trạng thái: <b>${cur.is_open ? 'Đang mở' : 'Đã đóng'}</b> · <b>🔒 Chỉ Admin xem số phiếu</b></span>
        `;
      }
      if (btnOpen) {
        btnOpen.style.display = 'inline-flex';
        btnOpen.textContent = cur.is_open ? '🔒 Đóng bầu chọn' : '🔓 Mở lại';
      }
      if (btnPub) {
        btnPub.style.display = 'none';
      }
      if (btnDel) btnDel.style.display = 'inline-flex';
    } else {
      if (metaEl) metaEl.textContent = 'Bấm "+ Mở đợt bầu chọn mới" để bắt đầu bình chọn Top 8 ra sân.';
      if (btnOpen) btnOpen.style.display = 'none';
      if (btnPub) btnPub.style.display = 'none';
      if (btnDel) btnDel.style.display = 'none';
    }
  }

  function renderVotingLeaderboard() {
    const cur = voteAdminState.selectedRound;
    const voters = voteAdminState.voters || [];
    const votedCount = voters.filter(v => v.has_voted).length;
    const totalEligible = voters.length;
    const notVotedCount = Math.max(0, totalEligible - votedCount);

    const kDone = document.getElementById('voteKpiDone');
    const kTodo = document.getElementById('voteKpiTodo');
    const kTopN = document.getElementById('voteKpiTopN');
    const kState = document.getElementById('voteKpiState');
    if (kDone) kDone.textContent = `${votedCount}/${totalEligible}`;
    if (kTodo) kTodo.textContent = `${notVotedCount}`;
    if (kTopN) kTopN.textContent = cur ? `Top ${cur.top_n}` : 'Top 8';
    if (kState) {
      kState.textContent = !cur ? 'Chưa mở' : (cur.is_open ? 'Đang mở' : (cur.is_published ? 'Đã công bố' : 'Đã đóng'));
      kState.style.color = !cur ? 'var(--muted)' : (cur.is_open ? '#16a34a' : '#2563eb');
    }

    const tieEl = document.getElementById('voteTieBanner');
    const lb = voteAdminState.leaderboard || [];
    const hasTie = lb.some(x => x.is_tie_at_cutoff);
    if (tieEl) {
      if (cur && hasTie) {
        tieEl.style.display = 'block';
        tieEl.innerHTML = `⚠️ <b>Cảnh báo hòa phiếu ngay mốc Top ${Number(cur.top_n)}:</b> Có nhiều thành viên bằng phiếu ở vị trí chốt sổ, Admin nên cân nhắc tiêu chí chuyên cần hoặc mở vòng phụ.`;
      } else {
        tieEl.style.display = 'none';
      }
    }

    const tbody = document.getElementById('voteLeaderboardTbody');
    if (!tbody) return;
    if (!cur || !lb.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--muted)">Chưa có dữ liệu đợt bầu chọn.</td></tr>';
      return;
    }

    const topN = Number(cur.top_n || 8);
    tbody.innerHTML = lb.map(item => {
      const pct = votedCount > 0 ? Math.round((item.vote_count * 100) / votedCount) : 0;
      const inTop = item.is_top_n;
      const rowBg = inTop ? 'background:rgba(22,163,74,0.06);' : '';
      const rankBadge = inTop
        ? `<span class="badge" style="background:${item.rank <= 3 ? '#fef3c7' : '#dcfce7'};color:${item.rank <= 3 ? '#b45309' : '#15803d'};font-weight:800">#${item.rank}</span>`
        : `<span style="color:var(--muted);font-weight:700">#${item.rank}</span>`;
      const slotBadge = inTop
        ? (item.is_tie_at_cutoff
          ? '<span class="badge" style="background:#fef3c7;color:#b45309;font-weight:700">⚠️ Hòa mốc Top ' + topN + '</span>'
          : '<span class="badge" style="background:#dcfce7;color:#15803d;font-weight:800">🏆 Ra sân (Top ' + topN + ')</span>')
        : (item.is_tie_at_cutoff
          ? '<span class="badge" style="background:#fef3c7;color:#b45309;font-weight:700">⚠️ Đồng phiếu Top ' + topN + '</span>'
          : '<span style="color:var(--muted);font-size:12px">—</span>');

      return `
        <tr style="${rowBg}">
          <td style="text-align:center">${rankBadge}</td>
          <td><code>${vaEscape(item.mssv)}</code></td>
          <td style="font-weight:700">${vaEscape(item.name)}</td>
          <td style="text-align:center"><b>${item.vote_count}</b> <span style="font-size:11.5px;color:var(--muted)">(${pct}%)</span></td>
          <td style="text-align:center">${slotBadge}</td>
        </tr>
      `;
    }).join('');
  }

  function renderVotingVotersTable() {
    const tbody = document.getElementById('voteVotersTbody');
    if (!tbody) return;
    const voters = voteAdminState.voters || [];
    const filter = voteAdminState.voterFilter || 'all';
    const q = (voteAdminState.voterSearch || '').trim().toLowerCase();

    const filtered = voters.filter(v => {
      if (filter === 'voted' && !v.has_voted) return false;
      if (filter === 'pending' && v.has_voted) return false;
      if (q) {
        const hay = `${v.mssv} ${v.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:20px;color:var(--muted)">Không có thành viên phù hợp bộ lọc.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map((v, idx) => {
      const statusBadge = v.has_voted
        ? '<span class="badge" style="background:#dcfce7;color:#15803d;font-weight:700">✅ Đã bầu</span>'
        : '<span class="badge" style="background:#fee2e2;color:#b91c1c;font-weight:700">⏳ Chưa bầu</span>';

      return `
        <tr>
          <td style="text-align:center">${idx + 1}</td>
          <td><b>${vaEscape(v.name)}</b> <code style="font-size:11px;color:var(--muted)">${vaEscape(v.mssv)}</code></td>
          <td style="text-align:center">${statusBadge}</td>
          <td style="text-align:center;font-size:12px">${vaFmtDate(v.voted_at)}</td>
        </tr>
      `;
    }).join('');
  }

  function renderDiligenceSection() {
    const fromEl = document.getElementById('voteDiligenceFrom');
    const toEl = document.getElementById('voteDiligenceTo');
    if (fromEl && voteAdminState.diligenceFrom) fromEl.value = voteAdminState.diligenceFrom;
    if (toEl && voteAdminState.diligenceTo) toEl.value = voteAdminState.diligenceTo;

    const dil = voteAdminState.diligence || [];
    const top1 = dil[0] || null;
    const spotEl = document.getElementById('voteDiligenceSpotlight');
    if (spotEl) {
      if (top1) {
        const top1RankFine = calcRankingFineVnd(top1);
        const top1ActualFine = Number(top1.total_fine_vnd || 0);
        const top1Ot = Number(top1.overtime_hours || 0);
        spotEl.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
            <div>
              <div style="font-size:12px;font-weight:800;color:#b45309;margin-bottom:4px;">🌟 THÀNH VIÊN CHUYÊN CẦN NHẤT TUẦN (${vaEscape(voteAdminState.diligenceFrom)} → ${vaEscape(voteAdminState.diligenceTo)})</div>
              <div style="font-size:20px;font-weight:900;color:var(--text);">${vaEscape(top1.name)} <code style="font-size:13px;font-weight:700;color:var(--muted);">${vaEscape(top1.mssv)}</code></div>
              <div style="font-size:13px;color:var(--muted);margin-top:4px;">
                Có mặt: <b style="color:#15803d">${top1.present_count}</b> · Đi muộn: <b style="color:#b45309">${top1.late_count}</b> · Có phép: <b>${top1.excused_count}</b> · Vắng K.phép: <b style="color:${top1.unexcused_count > 0 ? '#b91c1c' : '#15803d'}">${top1.unexcused_count}</b>${top1Ot > 0 ? ` · Tăng ca bù: <b style="color:#7e22ce">+${top1Ot}h</b>` : ''} · Tiền phạt: <b style="color:${top1ActualFine > 0 ? '#b91c1c' : '#15803d'}">${vaFmtVnd(top1ActualFine)}</b> · Điểm trừ: <b style="color:#0f766e">${vaFmtPenaltyPts(top1RankFine)}</b>
              </div>
            </div>
            <div style="text-align:right;padding:10px 14px;border-radius:10px;background:var(--surface);border:1px solid var(--border);">
              <div style="font-size:11px;font-weight:700;color:var(--muted);">TỔNG QUỸ PHẠT</div>
              <div style="font-size:20px;font-weight:900;color:#dc2626;margin-top:2px;">${vaFmtVnd(voteAdminState.totalFundVnd)}</div>
            </div>
          </div>
        `;
      } else {
        spotEl.innerHTML = '<div style="color:var(--muted);font-size:13px;">Chưa có dữ liệu điểm danh trong khoảng ngày này.</div>';
      }
    }

    const tbody = document.getElementById('voteDiligenceTbody');
    if (!tbody) return;
    if (!dil.length) {
      tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;padding:24px;color:var(--muted)">Chưa có dữ liệu chuyên cần.</td></tr>';
      return;
    }

    tbody.innerHTML = dil.map(item => {
      const isTop1 = item.rank === 1;
      const rowBg = isTop1 ? 'background:rgba(245,158,11,0.10);' : '';
      const rankCell = isTop1
        ? '<span class="badge" style="background:#fef3c7;color:#b45309;font-weight:800">🌟 #1</span>'
        : `#${item.rank}`;
      const actualFine = Number(item.total_fine_vnd || 0);
      const rankFine = calcRankingFineVnd(item);
      const otHours = Number(item.overtime_hours || 0);
      const otCell = otHours > 0
        ? `<span class="badge" style="background:#f3e8ff;color:#7e22ce;font-weight:800">+${otHours}h</span>`
        : '<span style="color:var(--muted)">—</span>';
      const safeMssvAttr = String(item.mssv || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      const safeNameAttr = String(item.name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      return `
        <tr style="${rowBg}cursor:pointer;transition:background .15s;" title="Bấm để xem chi tiết lý do phạt từng ca" onclick="openDiligenceDetailModal('${safeMssvAttr}', '${safeNameAttr}')">
          <td style="text-align:center;font-weight:700">${rankCell}</td>
          <td><code>${vaEscape(item.mssv)}</code></td>
          <td style="font-weight:700">${vaEscape(item.name)}${isTop1 ? ' <span class="badge" style="background:#fef3c7;color:#92400e;font-size:10.5px">Chuyên cần nhất</span>' : ''} <span style="font-size:11px;color:var(--muted);font-weight:600">🔍</span></td>
          <td style="text-align:center;color:#15803d;font-weight:700">${item.present_count}</td>
          <td style="text-align:center;color:#b45309;font-weight:700">${item.late_count}</td>
          <td style="text-align:center">${item.excused_count}</td>
          <td style="text-align:center;color:${item.unexcused_count > 0 ? '#b91c1c' : 'var(--muted)'};font-weight:700">${item.unexcused_count}</td>
          <td style="text-align:center">${otCell}</td>
          <td style="text-align:right;font-weight:700;color:${actualFine > 0 ? '#b91c1c' : '#15803d'}">${vaFmtVnd(actualFine)}</td>
          <td style="text-align:right;font-weight:800;color:${rankFine === 0 ? '#15803d' : '#0f766e'}">${vaFmtPenaltyPts(rankFine)}</td>
        </tr>
      `;
    }).join('');
  }

  let _diligenceDetailData = null;
  let _diligenceDetailFilter = 'penalized'; // 'penalized' | 'all'

  function ensureDiligenceDetailModal() {
    let overlay = document.getElementById('diligenceDetailModal');
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'diligenceDetailModal';
    overlay.className = 'modal-bg';
    overlay.onclick = (e) => { if (e.target === overlay) closeDiligenceDetailModal(); };
    overlay.innerHTML = `
      <div class="modal" style="max-width:780px;width:95%;text-align:left;max-height:88vh;display:flex;flex-direction:column;">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px;">
          <div>
            <div id="diligenceDetailTitle" style="font-size:16px;font-weight:900;color:var(--text);">🔍 Chi tiết lý do phạt</div>
            <div id="diligenceDetailSub" style="font-size:12.5px;color:var(--muted);margin-top:2px;"></div>
          </div>
          <button type="button" onclick="closeDiligenceDetailModal()" style="border:none;background:var(--surface-2);color:var(--muted);width:32px;height:32px;border-radius:8px;cursor:pointer;font-size:16px;font-weight:700;flex:none">✕</button>
        </div>
        <div id="diligenceDetailSummary" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;"></div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <div style="display:flex;gap:6px;">
            <button type="button" id="dilDetailBtnPenalized" class="btn btn-primary btn-sm" onclick="setDiligenceDetailFilter('penalized')">⚠️ Chỉ ca bị phạt / vắng</button>
            <button type="button" id="dilDetailBtnAll" class="btn btn-secondary btn-sm" onclick="setDiligenceDetailFilter('all')">📋 Tất cả các ca</button>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="copyDiligenceDetailText()">📋 Copy lý do phạt</button>
        </div>
        <div style="overflow:auto;flex:1;border:1px solid var(--border);border-radius:10px;">
          <table class="data-table" style="width:100%;margin:0;font-size:12.5px;">
            <thead>
              <tr>
                <th style="text-align:left;padding:8px 10px;">Ngày & Ca</th>
                <th style="text-align:center;padding:8px 8px;">Trạng thái</th>
                <th style="text-align:right;padding:8px 8px;">Tiền phạt</th>
                <th style="text-align:right;padding:8px 8px;">Điểm trừ</th>
                <th style="text-align:left;padding:8px 10px;">Lý do cụ thể / Ghi chú</th>
                <th style="text-align:center;padding:8px 8px;">Sửa</th>
              </tr>
            </thead>
            <tbody id="diligenceDetailTbody"></tbody>
          </table>
        </div>
        <div style="display:flex;justify-content:flex-end;margin-top:12px;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="closeDiligenceDetailModal()">Đóng</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    return overlay;
  }

  function formatDiligenceDateShort(ymd) {
    if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return ymd || '—';
    const [, m, d] = ymd.split('-');
    return `${d}/${m}`;
  }

  function formatDiligenceClock(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (_) {
      return '';
    }
  }

  function renderDiligenceDetailBody() {
    const d = _diligenceDetailData;
    const sumEl = document.getElementById('diligenceDetailSummary');
    const tbody = document.getElementById('diligenceDetailTbody');
    const btnPen = document.getElementById('dilDetailBtnPenalized');
    const btnAll = document.getElementById('dilDetailBtnAll');
    if (btnPen) btnPen.className = _diligenceDetailFilter === 'penalized' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
    if (btnAll) btnAll.className = _diligenceDetailFilter === 'all' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
    if (!d || !tbody) return;

    const s = d.summary || {};
    const allItems = Array.isArray(d.items) ? d.items : [];
    const penItems = allItems.filter(x => x.is_penalized);
    if (btnPen) btnPen.textContent = `⚠️ Chỉ ca bị phạt / vắng (${penItems.length})`;
    if (btnAll) btnAll.textContent = `📋 Tất cả các ca (${allItems.length})`;

    if (sumEl) {
      const ot = Number(s.overtime_hours || 0);
      sumEl.innerHTML = `
        <span class="badge" style="background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;font-weight:800;padding:5px 10px;">Tiền phạt: ${vaFmtVnd(s.total_fine_vnd)}</span>
        <span class="badge" style="background:#f0fdfa;color:#0f766e;border:1px solid #99f6e4;font-weight:800;padding:5px 10px;">Điểm trừ: ${vaFmtPenaltyPts(s.ranking_fine_vnd)}</span>
        ${ot > 0 ? `<span class="badge" style="background:#f3e8ff;color:#7e22ce;border:1px solid #d8b4fe;font-weight:800;padding:5px 10px;">⏱ Tăng ca bù: +${ot}h</span>` : ''}
        <span class="badge" style="background:var(--surface-2);color:var(--text);font-weight:700;padding:5px 10px;">Có mặt: ${Number(s.present_count || 0)} · Đi muộn: ${Number(s.late_count || 0)} · Có phép: ${Number(s.excused_count || 0)} · Vắng K.P: ${Number(s.unexcused_count || 0)}</span>
      `;
    }

    const list = _diligenceDetailFilter === 'penalized' ? penItems : allItems;
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;color:#15803d;font-weight:700;">✅ Không có ca nào bị phạt hoặc vắng trong khoảng ngày này!</td></tr>`;
      return;
    }

    const statusBadge = (item) => {
      if (item.status === 'có mặt') return '<span class="badge" style="background:#dcfce7;color:#15803d;font-weight:700">Có mặt</span>';
      if (item.status === 'đi muộn') return `<span class="badge" style="background:#fef3c7;color:#b45309;font-weight:800">Đi muộn${item.late_minutes > 0 ? ' +' + item.late_minutes + 'p' : ''}</span>`;
      if (item.status === 'vắng có phép') return '<span class="badge" style="background:#e0f2fe;color:#0369a1;font-weight:700">Vắng có phép</span>';
      return '<span class="badge" style="background:#fee2e2;color:#b91c1c;font-weight:800">Vắng K.phép</span>';
    };

    tbody.innerHTML = list.map(item => {
      const clock = (item.status === 'có mặt' || item.status === 'đi muộn') ? formatDiligenceClock(item.checkin_at) : '';
      const lateFine = Number(item.late_fine_vnd || 0);
      const rankFine = Number(item.ranking_fine_vnd || 0);
      const ot = Number(item.overtime_hours || 0);
      const rawNote = typeof getStudentCleanNote === 'function' ? getStudentCleanNote(item.note) : String(item.note || '').trim();
      const noteHtml = rawNote ? `<div style="margin-top:3px;font-size:11.5px;color:var(--muted);">📝 ${vaEscape(rawNote)}</div>` : '';
      const otHtml = ot > 0 ? ` <span class="badge" style="background:#f3e8ff;color:#7e22ce;font-size:10.5px;font-weight:800;">⏱ +${ot}h bù</span>` : '';
      const safeSid = String(item.session_id || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      return `
        <tr style="cursor:pointer;" title="Bấm để sửa tiền phạt / đè Vắng có phép cho ca này" onclick="openDiligenceItemEdit('${safeSid}')">
          <td style="padding:8px 10px;white-space:nowrap;">
            <div style="font-weight:800;color:var(--text);">${vaEscape(formatDiligenceDateShort(item.sess_date))} · ${vaEscape(item.session_name)}</div>
            ${clock ? `<div style="font-size:11px;color:var(--muted);">Quét lúc ${vaEscape(clock)}</div>` : ''}
          </td>
          <td style="text-align:center;padding:8px 8px;white-space:nowrap;">${statusBadge(item)}</td>
          <td style="text-align:right;padding:8px 8px;font-weight:700;color:${lateFine > 0 ? '#b91c1c' : '#15803d'};white-space:nowrap;">${vaFmtVnd(lateFine)}</td>
          <td style="text-align:right;padding:8px 8px;font-weight:800;color:${rankFine > 0 ? '#0f766e' : '#15803d'};white-space:nowrap;">${vaFmtPenaltyPts(rankFine)}</td>
          <td style="padding:8px 10px;">
            <div style="font-weight:600;color:var(--text);">${vaEscape(vaCleanReasonText(item.reason_text))}${otHtml}</div>
            ${noteHtml}
          </td>
          <td style="text-align:center;padding:8px 8px;white-space:nowrap;">
            <button type="button" class="btn btn-secondary btn-sm" style="padding:3px 8px;font-size:11px;font-weight:700;" onclick="event.stopPropagation();openDiligenceItemEdit('${safeSid}')">✏️ Sửa</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  let _diligenceQuickEditItem = null;

  function ensureDiligenceQuickEditModal() {
    let overlay = document.getElementById('diligenceQuickEditModal');
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'diligenceQuickEditModal';
    overlay.className = 'modal-bg';
    overlay.style.zIndex = '10020';
    overlay.onclick = (e) => { if (e.target === overlay) closeDiligenceItemEdit(); };
    overlay.innerHTML = `
      <div class="modal" style="max-width:440px;width:94%;text-align:left">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px">
          <div style="font-size:15px;font-weight:800;color:var(--text)">✏️ Sửa tiền phạt / trạng thái ca</div>
          <button type="button" onclick="closeDiligenceItemEdit()" style="border:none;background:var(--surface-2);color:var(--muted);width:30px;height:30px;border-radius:8px;cursor:pointer;font-size:15px;font-weight:700">✕</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px">
          <div id="dilQuickEditInfo" style="padding:10px 12px;background:var(--surface-2);border-radius:10px;font-size:12.5px;line-height:1.45"></div>
          <div>
            <label for="dilQuickEditAmount" style="display:block;font-size:12px;font-weight:800;color:var(--muted);margin-bottom:6px">Số tiền phạt mới (VNĐ):</label>
            <input type="number" id="dilQuickEditAmount" min="0" max="500000" step="1000" oninput="onDiligenceQuickEditAmountInput()" style="width:100%;box-sizing:border-box;padding:9px 12px;border:1.5px solid var(--border-strong);border-radius:8px;font-size:16px;font-weight:800;background:var(--surface);color:var(--text)">
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
              <button type="button" class="btn btn-secondary btn-sm" style="background:#fef3c7;color:#b45309;border-color:#fcd34d;font-weight:800" onclick="toggleDiligenceQuickEditExcused(true)">📋 Vắng có phép (0đ)</button>
              <button type="button" class="btn btn-secondary btn-sm" style="background:#dcfce7;color:#15803d;border-color:#86efac;font-weight:800" onclick="setDiligenceQuickEditPreset(0)">0đ (Miễn phạt)</button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="setDiligenceQuickEditPreset(10000)">10.000đ</button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="setDiligenceQuickEditPreset(20000)">20.000đ</button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="setDiligenceQuickEditPreset(50000)">50.000đ</button>
            </div>
            <label for="dilQuickEditExcusedCheck" style="display:flex;align-items:flex-start;gap:8px;margin-top:10px;padding:9px 11px;border-radius:8px;background:#fffbeb;border:1px solid #fde68a;cursor:pointer;font-size:12.5px;color:#92400e;line-height:1.4">
              <input type="checkbox" id="dilQuickEditExcusedCheck" onchange="toggleDiligenceQuickEditExcused(this.checked)" style="margin-top:2px;width:15px;height:15px;accent-color:#d97706;cursor:pointer">
              <span><b>Đè trạng thái thành "Vắng có phép" (0đ)</b> — xóa phạt vắng K.phép và chuyển sang Có phép (+10 điểm trừ).</span>
            </label>
          </div>
          <div>
            <label for="dilQuickEditReason" style="display:block;font-size:12px;font-weight:800;color:var(--muted);margin-bottom:6px">Lý do điều chỉnh:</label>
            <input type="text" id="dilQuickEditReason" maxlength="200" placeholder="VD: Xin nghỉ có phép / Web lag" style="width:100%;box-sizing:border-box;padding:8px 11px;border:1.5px solid var(--border-strong);border-radius:8px;font-size:13.5px;background:var(--surface);color:var(--text)">
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px">
          <button type="button" class="btn btn-secondary" onclick="closeDiligenceItemEdit()">Hủy</button>
          <button type="button" class="btn btn-primary" id="btnSaveDilQuickEdit" onclick="submitDiligenceItemEdit()">💾 Lưu thay đổi</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    return overlay;
  }

  function openDiligenceItemEdit(sessionId) {
    const d = _diligenceDetailData;
    if (!d || !Array.isArray(d.items)) return;
    const item = d.items.find(x => String(x.session_id) === String(sessionId));
    if (!item) return;

    _diligenceQuickEditItem = { mssv: d.mssv, name: d.name, item };
    const overlay = ensureDiligenceQuickEditModal();
    const infoEl = document.getElementById('dilQuickEditInfo');
    const amtEl = document.getElementById('dilQuickEditAmount');
    const excEl = document.getElementById('dilQuickEditExcusedCheck');
    const rsnEl = document.getElementById('dilQuickEditReason');

    if (infoEl) {
      infoEl.innerHTML = `<b>${vaEscape(d.name)}</b> (<code>${vaEscape(d.mssv)}</code>)<br>` +
        `Ca: <b>${vaEscape(formatDiligenceDateShort(item.sess_date))} · ${vaEscape(item.session_name)}</b><br>` +
        `<span style="color:var(--muted)">Hiện tại: <b>${vaEscape(item.status)}</b> · Tiền phạt: <b style="color:#b91c1c">${vaFmtVnd(item.late_fine_vnd)}</b> · Điểm trừ: <b style="color:#0f766e">${vaFmtPenaltyPts(item.ranking_fine_vnd)}</b></span>`;
    }
    const initFine = item.status === 'vắng không phép' ? 100000 : Number(item.late_fine_vnd || 0);
    if (amtEl) amtEl.value = String(initFine);
    if (excEl) excEl.checked = item.status === 'vắng có phép';
    if (rsnEl) rsnEl.value = item.fine_override_reason || '';

    overlay.classList.add('show');
    if (amtEl) setTimeout(() => { amtEl.focus(); amtEl.select(); }, 40);
  }

  function closeDiligenceItemEdit() {
    document.getElementById('diligenceQuickEditModal')?.classList.remove('show');
    _diligenceQuickEditItem = null;
  }

  function toggleDiligenceQuickEditExcused(checked) {
    const excEl = document.getElementById('dilQuickEditExcusedCheck');
    const amtEl = document.getElementById('dilQuickEditAmount');
    const rsnEl = document.getElementById('dilQuickEditReason');
    const isChecked = !!checked;
    if (excEl) excEl.checked = isChecked;
    if (isChecked) {
      if (amtEl) amtEl.value = '0';
      if (rsnEl && !rsnEl.value.trim()) rsnEl.value = 'Vắng có phép';
    }
  }

  function onDiligenceQuickEditAmountInput() {
    const amtEl = document.getElementById('dilQuickEditAmount');
    const excEl = document.getElementById('dilQuickEditExcusedCheck');
    if (excEl && Number(amtEl?.value) > 0) excEl.checked = false;
  }

  function setDiligenceQuickEditPreset(val) {
    const amtEl = document.getElementById('dilQuickEditAmount');
    const excEl = document.getElementById('dilQuickEditExcusedCheck');
    if (amtEl) amtEl.value = String(Math.max(0, Number(val) || 0));
    if (excEl) excEl.checked = false;
  }

  async function submitDiligenceItemEdit() {
    if (!_diligenceQuickEditItem) return;
    const { mssv, name, item } = _diligenceQuickEditItem;
    const amtEl = document.getElementById('dilQuickEditAmount');
    const excEl = document.getElementById('dilQuickEditExcusedCheck');
    const rsnEl = document.getElementById('dilQuickEditReason');
    const btn = document.getElementById('btnSaveDilQuickEdit');

    const markExcused = !!excEl?.checked;
    const fineVal = markExcused ? 0 : Math.round(Number(amtEl?.value));
    const reason = (rsnEl?.value || '').trim();

    if (!Number.isFinite(fineVal) || fineVal < 0 || fineVal > 500000) {
      vaToast('Số tiền không hợp lệ', 'Nhập số tiền từ 0 đến 500.000đ.', 'warning');
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu...'; }
    try {
      const { data, error } = await supabase.rpc('admin_set_attendance_fine', {
        p_session_id: String(item.session_id),
        p_mssv: mssv,
        p_total_fine_vnd: fineVal,
        p_reason: reason,
        p_mark_excused: markExcused
      });
      if (error || !data?.ok) {
        vaToast('Lưu thất bại', data?.message || error?.message || 'Lỗi không xác định.', 'error');
        return;
      }
      vaToast(
        markExcused ? 'Đã chuyển sang Vắng có phép' : 'Đã cập nhật tiền phạt',
        `${name} (${formatDiligenceDateShort(item.sess_date)}): ${markExcused ? 'Vắng có phép (0đ)' : vaFmtVnd(fineVal)}`,
        'success'
      );
      closeDiligenceItemEdit();
      await Promise.all([
        openDiligenceDetailModal(mssv, name),
        initAdminVotingView(voteAdminState.selectedRoundId, voteAdminState.diligenceFrom, voteAdminState.diligenceTo)
      ]);
    } catch (err) {
      vaToast('Lỗi kết nối', err.message || 'Không thể lưu.', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '💾 Lưu thay đổi'; }
    }
  }

  async function openDiligenceDetailModal(mssv, name) {
    const overlay = ensureDiligenceDetailModal();
    const titleEl = document.getElementById('diligenceDetailTitle');
    const subEl = document.getElementById('diligenceDetailSub');
    const sumEl = document.getElementById('diligenceDetailSummary');
    const tbody = document.getElementById('diligenceDetailTbody');

    _diligenceDetailData = null;
    _diligenceDetailFilter = 'penalized';

    if (titleEl) titleEl.textContent = `🔍 Chi tiết phạt: ${name || mssv} (${mssv})`;
    if (subEl) subEl.textContent = `Khoảng thời gian: ${voteAdminState.diligenceFrom || '—'} → ${voteAdminState.diligenceTo || '—'}`;
    if (sumEl) sumEl.innerHTML = '';
    if (tbody) tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--muted);">⏳ Đang tải chi tiết từng ca...</td></tr>';

    overlay.classList.add('show');

    try {
      const { data, error } = await supabase.rpc('admin_get_student_diligence_details', {
        p_mssv: mssv,
        p_from: voteAdminState.diligenceFrom || null,
        p_to: voteAdminState.diligenceTo || null
      });
      if (error || !data?.ok) {
        throw new Error(data?.message || error?.message || 'Không tải được chi tiết phạt.');
      }
      _diligenceDetailData = data;
      if (subEl) subEl.textContent = `Khoảng thời gian: ${data.from_date || voteAdminState.diligenceFrom} → ${data.to_date || voteAdminState.diligenceTo}`;
      renderDiligenceDetailBody();
    } catch (err) {
      if (tbody) tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:20px;color:#b91c1c;font-weight:700;">❌ ${vaEscape(err.message)}</td></tr>`;
    }
  }

  function closeDiligenceDetailModal() {
    document.getElementById('diligenceDetailModal')?.classList.remove('show');
  }

  function setDiligenceDetailFilter(mode) {
    _diligenceDetailFilter = mode === 'all' ? 'all' : 'penalized';
    renderDiligenceDetailBody();
  }

  async function copyDiligenceDetailText() {
    const d = _diligenceDetailData;
    if (!d) return;
    const pen = (d.items || []).filter(x => x.is_penalized);
    const s = d.summary || {};
    const lines = [
      `Chi tiết phạt ${d.name} (${d.mssv}) [${d.from_date} → ${d.to_date}]:`,
      ...(pen.length
        ? pen.map(x => `- ${formatDiligenceDateShort(x.sess_date)} (${x.session_name}): ${vaCleanReasonText(x.reason_text)}${x.late_fine_vnd > 0 ? ' · Tiền phạt ' + vaFmtVnd(x.late_fine_vnd) : ''}${x.overtime_hours > 0 ? ' · Bù +' + x.overtime_hours + 'h' : ''}`)
        : ['- Không có ca nào bị phạt/vắng.']),
      `=> Tổng tiền phạt: ${vaFmtVnd(s.total_fine_vnd)} | Điểm trừ: ${vaFmtPenaltyPts(s.ranking_fine_vnd)}${Number(s.overtime_hours || 0) > 0 ? ' | Tăng ca bù: +' + s.overtime_hours + 'h' : ''}`
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      vaToast('Đã sao chép', 'Đã copy chi tiết lý do phạt để dán vào Zalo.', 'success');
    } catch (_) {
      vaToast('Không copy được', 'Trình duyệt chặn clipboard.', 'warning');
    }
  }

  function onAdminVoteRoundChanged() {
    const id = document.getElementById('voteRoundSelect')?.value || null;
    initAdminVotingView(id);
  }

  function filterAdminVoters() {
    voteAdminState.voterFilter = document.getElementById('voteVoterFilter')?.value || 'all';
    voteAdminState.voterSearch = document.getElementById('voteVoterSearch')?.value || '';
    renderVotingVotersTable();
  }

  function reloadAdminDiligenceRange() {
    const f = document.getElementById('voteDiligenceFrom')?.value || null;
    const t = document.getElementById('voteDiligenceTo')?.value || null;
    initAdminVotingView(voteAdminState.selectedRoundId, f, t);
  }

  function getVoteCandScope() {
    const el = document.querySelector('input[name="voteCandScope"]:checked');
    return el ? el.value : 'all';
  }

  function onVoteCandidateScopeChanged() {
    const scope = getVoteCandScope();
    const wrap = document.getElementById('voteCandPickerWrap');
    if (wrap) wrap.style.display = scope === 'custom' ? 'block' : 'none';
    if (scope === 'custom') renderVoteCandPickerList();
  }

  function renderVoteCandPickerList() {
    const listEl = document.getElementById('voteCandPickerList');
    const countEl = document.getElementById('voteCandCount');
    if (countEl) countEl.textContent = `Đã chọn: ${voteAdminState.selectedCandMssvs.size} ứng viên`;
    if (!listEl) return;

    const q = (document.getElementById('voteCandSearch')?.value || '').trim().toLowerCase();
    const list = (voteAdminState.students || []).filter(s => !q || `${s.name} ${s.mssv}`.toLowerCase().includes(q));
    if (!list.length) {
      listEl.innerHTML = '<div style="padding:10px;text-align:center;font-size:12px;color:var(--muted)">Không có thành viên phù hợp.</div>';
      return;
    }

    listEl.innerHTML = list.map(s => {
      const checked = voteAdminState.selectedCandMssvs.has(s.mssv) ? 'checked' : '';
      return `
        <label style="display:flex;align-items:center;gap:8px;padding:5px 6px;border-radius:6px;cursor:pointer;font-size:12.5px;">
          <input type="checkbox" value="${vaEscape(s.mssv)}" ${checked} onchange="toggleVoteCand('${vaEscape(s.mssv)}', this.checked)">
          <span style="font-weight:700;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${vaEscape(s.name)}</span>
          <code style="font-size:11.5px;color:var(--muted);">${vaEscape(s.mssv)}</code>
        </label>
      `;
    }).join('');
  }

  function toggleVoteCand(mssv, checked) {
    if (!mssv) return;
    if (checked) voteAdminState.selectedCandMssvs.add(mssv);
    else voteAdminState.selectedCandMssvs.delete(mssv);
    const countEl = document.getElementById('voteCandCount');
    if (countEl) countEl.textContent = `Đã chọn: ${voteAdminState.selectedCandMssvs.size} ứng viên`;
  }

  function selectAllVoteCandidates(selectAll) {
    if (selectAll) {
      for (const s of (voteAdminState.students || [])) voteAdminState.selectedCandMssvs.add(s.mssv);
    } else {
      voteAdminState.selectedCandMssvs.clear();
    }
    renderVoteCandPickerList();
  }

  function openCreateVoteRoundModal() {
    const m = document.getElementById('votingCreateModal');
    const titleEl = document.getElementById('voteNewTitle');
    const descEl = document.getElementById('voteNewDesc');
    const topNEl = document.getElementById('voteNewTopN');
    const maxChEl = document.getElementById('voteNewMaxChoices');
    const hoursEl = document.getElementById('voteNewHours');
    const selfEl = document.getElementById('voteNewAllowSelf');
    const searchEl = document.getElementById('voteCandSearch');
    const allRadio = document.querySelector('input[name="voteCandScope"][value="all"]');

    if (titleEl) titleEl.value = '';
    if (descEl) descEl.value = 'Mỗi thành viên bầu chọn tối đa 10 người (được tự bầu cho bản thân). Bầu kín ẩn danh, lấy Top 8 cao phiếu nhất.';
    if (topNEl) topNEl.value = '8';
    if (maxChEl) maxChEl.value = '10';
    if (hoursEl) hoursEl.value = '24';
    if (selfEl) selfEl.checked = true;
    if (searchEl) searchEl.value = '';
    if (allRadio) allRadio.checked = true;
    voteAdminState.selectedCandMssvs = new Set();
    onVoteCandidateScopeChanged();
    renderVoteCandPickerList();
    if (m) m.classList.add('show');
  }

  function closeCreateVoteRoundModal() {
    document.getElementById('votingCreateModal')?.classList.remove('show');
  }

  async function submitCreateVoteRound() {
    const title = (document.getElementById('voteNewTitle')?.value || '').trim();
    const desc = (document.getElementById('voteNewDesc')?.value || '').trim();
    const topN = parseInt(document.getElementById('voteNewTopN')?.value || '8', 10);
    const maxChoices = parseInt(document.getElementById('voteNewMaxChoices')?.value || '10', 10);
    const hours = parseInt(document.getElementById('voteNewHours')?.value || '24', 10);
    const allowSelf = Boolean(document.getElementById('voteNewAllowSelf')?.checked);
    const scope = getVoteCandScope();
    const candMssvs = scope === 'custom' ? Array.from(voteAdminState.selectedCandMssvs) : null;

    if (scope === 'custom' && (!candMssvs || candMssvs.length < 2)) {
      vaToast('Chưa đủ ứng viên', 'Vui lòng chọn ít nhất 2 ứng viên (VD: 10 người để bầu lấy 8).', 'warning');
      return;
    }

    try {
      const { data, error } = await supabase.rpc('admin_create_vote_round', {
        p_title: title,
        p_description: desc,
        p_top_n: topN,
        p_hours_open: hours,
        p_allow_self_vote: allowSelf,
        p_candidate_mssvs: candMssvs,
        p_max_choices: maxChoices
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không mở được đợt bầu chọn.');

      closeCreateVoteRoundModal();
      vaToast('Đã mở đợt bầu chọn', data.round?.title || 'Thành công', 'success');
      await initAdminVotingView(data.round?.id || null);
    } catch (err) {
      vaToast('Lỗi mở đợt bầu chọn', err.message, 'error');
    }
  }

  async function toggleVoteRoundOpen() {
    const cur = voteAdminState.selectedRound;
    if (!cur) return;
    const nextOpen = !cur.is_open;
    try {
      const { data, error } = await supabase.rpc('admin_update_vote_round_state', {
        p_round_id: cur.id,
        p_is_open: nextOpen
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Thao tác thất bại.');
      vaToast('Đã cập nhật', nextOpen ? 'Đã mở lại đợt bầu chọn.' : 'Đã đóng đợt bầu chọn.', 'success');
      await initAdminVotingView(cur.id);
    } catch (err) {
      vaToast('Lỗi', err.message, 'error');
    }
  }

  async function toggleVoteRoundPublish() {
    const cur = voteAdminState.selectedRound;
    if (!cur) return;
    const nextPub = !cur.is_published;
    try {
      const { data, error } = await supabase.rpc('admin_update_vote_round_state', {
        p_round_id: cur.id,
        p_is_published: nextPub
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Thao tác thất bại.');
      vaToast('Đã cập nhật công bố', nextPub ? 'Sinh viên đã có thể xem Top ra sân & Chuyên cần nhất.' : 'Đã ẩn kết quả khỏi trang sinh viên.', 'success');
      await initAdminVotingView(cur.id);
    } catch (err) {
      vaToast('Lỗi', err.message, 'error');
    }
  }

  async function deleteCurrentVoteRound() {
    const cur = voteAdminState.selectedRound;
    if (!cur) return;
    if (!confirm(`Xóa đợt bầu chọn "${cur.title}" cùng toàn bộ phiếu bầu của đợt này?`)) return;
    try {
      const { data, error } = await supabase.rpc('admin_delete_vote_round', { p_round_id: cur.id });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không xóa được đợt bầu chọn.');
      vaToast('Đã xóa đợt bầu chọn', data.deleted_title || cur.title, 'success');
      voteAdminState.selectedRoundId = null;
      await initAdminVotingView(null);
    } catch (err) {
      vaToast('Lỗi xóa đợt', err.message, 'error');
    }
  }

  function exportAdminVotingExcel() {
    if (typeof XLSX === 'undefined') {
      vaToast('Thiếu thư viện Excel', 'Không tìm thấy SheetJS (XLSX).', 'error');
      return;
    }
    const wb = XLSX.utils.book_new();
    const lbRows = (voteAdminState.leaderboard || []).map(x => ({
      'Hạng': x.rank,
      'MSSV': x.mssv,
      'Họ và tên': x.name,
      'Số phiếu': x.vote_count,
      'Kết quả': x.is_top_n ? `Top ${voteAdminState.selectedRound?.top_n || 8} ra sân` : ''
    }));
    const dilRows = (voteAdminState.diligence || []).map(x => ({
      'Hạng': x.rank,
      'MSSV': x.mssv,
      'Họ và tên': x.name,
      'Có mặt': x.present_count,
      'Đi muộn': x.late_count,
      'Có phép': x.excused_count,
      'Vắng K.phép': x.unexcused_count,
      'Tăng ca bù (giờ)': Number(x.overtime_hours || 0),
      'Tiền phạt (VNĐ)': Number(x.total_fine_vnd || 0),
      'Điểm trừ xếp hạng': vaPenaltyPts(calcRankingFineVnd(x))
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(lbRows), 'Top_Bau_Chon');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dilRows), 'Bang_Chuyen_Can');
    XLSX.writeFile(wb, `BauChon_ChuyenCan_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  window.initAdminVotingView = initAdminVotingView;
  window.switchAdminVotingTab = switchAdminVotingTab;
  window.onAdminVoteRoundChanged = onAdminVoteRoundChanged;
  window.filterAdminVoters = filterAdminVoters;
  window.reloadAdminDiligenceRange = reloadAdminDiligenceRange;
  window.onVoteCandidateScopeChanged = onVoteCandidateScopeChanged;
  window.renderVoteCandPickerList = renderVoteCandPickerList;
  window.toggleVoteCand = toggleVoteCand;
  window.selectAllVoteCandidates = selectAllVoteCandidates;
  window.openCreateVoteRoundModal = openCreateVoteRoundModal;
  window.closeCreateVoteRoundModal = closeCreateVoteRoundModal;
  window.submitCreateVoteRound = submitCreateVoteRound;
  window.toggleVoteRoundOpen = toggleVoteRoundOpen;
  window.toggleVoteRoundPublish = toggleVoteRoundPublish;
  window.deleteCurrentVoteRound = deleteCurrentVoteRound;
  window.exportAdminVotingExcel = exportAdminVotingExcel;
  window.openDiligenceDetailModal = openDiligenceDetailModal;
  window.closeDiligenceDetailModal = closeDiligenceDetailModal;
  window.setDiligenceDetailFilter = setDiligenceDetailFilter;
  window.copyDiligenceDetailText = copyDiligenceDetailText;
  window.openDiligenceItemEdit = openDiligenceItemEdit;
  window.closeDiligenceItemEdit = closeDiligenceItemEdit;
  window.toggleDiligenceQuickEditExcused = toggleDiligenceQuickEditExcused;
  window.onDiligenceQuickEditAmountInput = onDiligenceQuickEditAmountInput;
  window.setDiligenceQuickEditPreset = setDiligenceQuickEditPreset;
  window.submitDiligenceItemEdit = submitDiligenceItemEdit;
})();
