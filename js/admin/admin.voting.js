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
                Có mặt: <b style="color:#15803d">${top1.present_count}</b> · Đi muộn: <b style="color:#b45309">${top1.late_count}</b> · Có phép: <b>${top1.excused_count}</b> · Vắng K.phép: <b style="color:${top1.unexcused_count > 0 ? '#b91c1c' : '#15803d'}">${top1.unexcused_count}</b>${top1Ot > 0 ? ` · Tăng ca bù: <b style="color:#7e22ce">+${top1Ot}h</b>` : ''} · Tiền phạt (trễ): <b style="color:${top1ActualFine > 0 ? '#b91c1c' : '#15803d'}">${vaFmtVnd(top1ActualFine)}</b> · Mức phạt xếp hạng: <b style="color:#0f766e">${vaFmtVnd(top1RankFine)}</b>
              </div>
            </div>
            <div style="text-align:right;padding:10px 14px;border-radius:10px;background:var(--surface);border:1px solid var(--border);">
              <div style="font-size:11px;font-weight:700;color:var(--muted);">TỔNG TIỀN PHẠT ĐI TRỄ TRONG KỲ</div>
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
      return `
        <tr style="${rowBg}">
          <td style="text-align:center;font-weight:700">${rankCell}</td>
          <td><code>${vaEscape(item.mssv)}</code></td>
          <td style="font-weight:700">${vaEscape(item.name)}${isTop1 ? ' <span class="badge" style="background:#fef3c7;color:#92400e;font-size:10.5px">Chuyên cần nhất</span>' : ''}</td>
          <td style="text-align:center;color:#15803d;font-weight:700">${item.present_count}</td>
          <td style="text-align:center;color:#b45309;font-weight:700">${item.late_count}</td>
          <td style="text-align:center">${item.excused_count}</td>
          <td style="text-align:center;color:${item.unexcused_count > 0 ? '#b91c1c' : 'var(--muted)'};font-weight:700">${item.unexcused_count}</td>
          <td style="text-align:center">${otCell}</td>
          <td style="text-align:right;font-weight:700;color:${actualFine > 0 ? '#b91c1c' : '#15803d'}">${vaFmtVnd(actualFine)}</td>
          <td style="text-align:right;font-weight:800;color:${rankFine === 0 ? '#15803d' : '#0f766e'}">${vaFmtVnd(rankFine)}</td>
        </tr>
      `;
    }).join('');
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
      'Tiền phạt đi trễ (VNĐ)': Number(x.total_fine_vnd || 0),
      'Mức phạt xếp hạng (VNĐ)': calcRankingFineVnd(x)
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
})();
