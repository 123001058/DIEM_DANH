/* =====================================================================
   LH-NaviX Admin — admin.quiz.js
   Quản lý đợt kiểm tra Luật ABU Robocon 2027 (Admin mở đợt theo nhu cầu),
   xem kết quả, xuất Excel, xem lịch sử tổng hợp, xóa đợt/lượt làm bài,
   Admin tự làm bài, và quản lý ngân hàng câu hỏi.
   ===================================================================== */

(function () {
  const adminQuizState = {
    tab: 'results', // 'results' | 'history' | 'take' | 'bank' | 'rules' | 'essay' | 'reports'
    selectedRoundId: null,
    rounds: [],
    results: [],
    questions: [],
    students: [],
    selectedTargetMssvs: new Set(),
    historyRounds: [],
    historyAttempts: [],
    historySearch: '',
    historyStatusFilter: 'all',
    resultFilter: 'all',
    resultSearch: '',
    bankCategory: 'all',
    bankSearch: '',
    reports: [],
    reportCounts: { total: 0, open: 0, replied: 0, resolved: 0, dismissed: 0 },
    reportStatusFilter: 'all'
  };

  function aEscape(str) {
    if (typeof escapeHtml === 'function') return escapeHtml(str);
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function aToast(title, text, type) {
    const typeMap = {
      success: 'ok',
      ok: 'ok',
      error: 'err',
      err: 'err',
      warning: 'warn',
      warn: 'warn',
      info: 'info'
    };
    const mapped = typeMap[type] || 'info';
    if (typeof toast === 'function') {
      toast(mapped, title, text);
    } else {
      alert(`${title}: ${text}`);
    }
  }

  function fmtDateVN(iso) {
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

  async function initAdminQuizView(roundIdOverride) {
    const targetRound = roundIdOverride !== undefined ? roundIdOverride : adminQuizState.selectedRoundId;
    try {
      const { data, error } = await supabase.rpc('admin_get_quiz_dashboard', {
        p_round_id: targetRound || null
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không tải được dữ liệu kiểm tra luật.');

      adminQuizState.selectedRoundId = data.selected_round_id;
      adminQuizState.rounds = data.rounds || [];
      adminQuizState.results = data.results || [];
      adminQuizState.questions = data.questions || [];
      adminQuizState.students = data.students || [];

      renderAdminQuizDashboard();
      loadAdminQuizReports(true);
      if (adminQuizState.tab === 'history') {
        await loadAdminQuizHistory();
      } else if (adminQuizState.tab === 'take') {
        mountAdminSelfQuiz();
      } else if (adminQuizState.tab === 'rules') {
        if (typeof mountRoboconRulesBank === 'function') mountRoboconRulesBank('adminRulesBankRoot');
      } else if (adminQuizState.tab === 'essay') {
        if (typeof mountRoboconEssayBank === 'function') mountRoboconEssayBank('adminEssayBankRoot');
      } else if (adminQuizState.tab === 'reports') {
        await loadAdminQuizReports(false);
      }
    } catch (err) {
      aToast('Lỗi tải Quiz Robocon', err.message || 'Không thể tải dữ liệu.', 'error');
    }
  }

  function mountAdminSelfQuiz() {
    if (typeof initStudentQuizView === 'function') {
      initStudentQuizView({
        rootId: 'adminSelfQuizRoot',
        onSubmitted: () => {
          initAdminQuizView(adminQuizState.selectedRoundId);
        }
      });
    }
  }

  function switchAdminQuizTab(tabName) {
    const allowed = ['results', 'history', 'take', 'bank', 'rules', 'essay', 'reports'];
    adminQuizState.tab = allowed.includes(tabName) ? tabName : 'results';

    const btnMap = {
      results: 'quizTabResultsBtn',
      history: 'quizTabHistoryBtn',
      take: 'quizTabTakeBtn',
      bank: 'quizTabBankBtn',
      rules: 'quizTabRulesBtn',
      essay: 'quizTabEssayBtn',
      reports: 'quizTabReportsBtn'
    };
    const panelMap = {
      results: 'quizResultsPanel',
      history: 'quizHistoryPanel',
      take: 'quizTakePanel',
      bank: 'quizBankPanel',
      rules: 'quizRulesPanel',
      essay: 'quizEssayPanel',
      reports: 'quizReportsPanel'
    };

    for (const key of allowed) {
      const btn = document.getElementById(btnMap[key]);
      const panel = document.getElementById(panelMap[key]);
      if (btn) btn.className = adminQuizState.tab === key ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
      if (panel) panel.style.display = adminQuizState.tab === key ? 'block' : 'none';
    }

    if (adminQuizState.tab === 'history') {
      loadAdminQuizHistory();
    } else if (adminQuizState.tab === 'take') {
      mountAdminSelfQuiz();
    } else if (adminQuizState.tab === 'rules') {
      if (typeof mountRoboconRulesBank === 'function') mountRoboconRulesBank('adminRulesBankRoot');
    } else if (adminQuizState.tab === 'essay') {
      if (typeof mountRoboconEssayBank === 'function') mountRoboconEssayBank('adminEssayBankRoot');
    } else if (adminQuizState.tab === 'reports') {
      loadAdminQuizReports(false);
    }
  }

  function renderAdminQuizDashboard() {
    const allowed = ['results', 'history', 'take', 'bank', 'rules', 'essay', 'reports'];
    const btnMap = {
      results: 'quizTabResultsBtn',
      history: 'quizTabHistoryBtn',
      take: 'quizTabTakeBtn',
      bank: 'quizTabBankBtn',
      rules: 'quizTabRulesBtn',
      essay: 'quizTabEssayBtn',
      reports: 'quizTabReportsBtn'
    };
    const panelMap = {
      results: 'quizResultsPanel',
      history: 'quizHistoryPanel',
      take: 'quizTakePanel',
      bank: 'quizBankPanel',
      rules: 'quizRulesPanel',
      essay: 'quizEssayPanel',
      reports: 'quizReportsPanel'
    };
    for (const key of allowed) {
      const btn = document.getElementById(btnMap[key]);
      const panel = document.getElementById(panelMap[key]);
      if (btn) btn.className = adminQuizState.tab === key ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
      if (panel) panel.style.display = adminQuizState.tab === key ? 'block' : 'none';
    }
    renderRoundSelectorAndStatus();
    renderQuizResultsTable();
    renderQuizBankTable();
  }

  function renderRoundSelectorAndStatus() {
    const sel = document.getElementById('quizRoundSelect');
    const infoEl = document.getElementById('quizRoundMetaInfo');
    const toggleBtn = document.getElementById('btnToggleQuizRound');
    const deleteBtn = document.getElementById('btnDeleteQuizRound');
    if (!sel) return;

    const rounds = adminQuizState.rounds;
    sel.innerHTML = rounds.length
      ? rounds.map(r => {
          const modeTag = r.mode === 'manual' ? '[Admin mở]' : '[Lưu trữ]';
          const openTag = r.is_open ? '🟢' : '🔒';
          const catSuffix = r.category_filter ? ` · ${r.category_filter}` : '';
          const targets = Array.isArray(r.target_mssvs) ? r.target_mssvs : [];
          const targetSuffix = targets.length > 0
            ? ` [👤 ${targets.length === 1 ? 'Cá nhân' : targets.length + ' người'}]`
            : '';
          return `<option value="${aEscape(r.id)}" ${r.id === adminQuizState.selectedRoundId ? 'selected' : ''}>${openTag} ${modeTag} ${aEscape(r.title)}${aEscape(catSuffix)}${aEscape(targetSuffix)}</option>`;
        }).join('')
      : '<option value="">Chưa có đợt kiểm tra</option>';

    const current = rounds.find(r => r.id === adminQuizState.selectedRoundId);
    if (current) {
      if (infoEl) {
        const catLabel = current.category_filter ? current.category_filter : 'Tất cả chủ đề';
        const targets = Array.isArray(current.target_mssvs) ? current.target_mssvs : [];
        let targetBadge = `<span class="badge" style="background:#f1f5f9;color:#475569;font-weight:700">👥 Đối tượng: Cả nhóm</span>`;
        if (targets.length > 0) {
          const nameMap = new Map((adminQuizState.students || []).map(s => [s.mssv, s.name]));
          const label = targets.length === 1
            ? `Cá nhân (${nameMap.get(targets[0]) || targets[0]})`
            : `${targets.length} thành viên (${targets.slice(0, 2).map(m => nameMap.get(m) || m).join(', ')}${targets.length > 2 ? '…' : ''})`;
          targetBadge = `<span class="badge" style="background:#f3e8ff;color:#6b21a8;font-weight:700">👤 Đối tượng: ${aEscape(label)}</span>`;
        }
        infoEl.innerHTML = `
          <span class="badge" style="background:#e0f2fe;color:#0369a1;font-weight:700">🏷️ Chủ đề: ${aEscape(catLabel)}</span>
          ${targetBadge}
          <span>⏱ <b>${Number(current.duration_minutes)}</b> phút · <b>${Number(current.question_count)}</b> câu ngẫu nhiên</span>
          <span>Mở: ${fmtDateVN(current.opens_at)} → Đóng: ${fmtDateVN(current.closes_at)}</span>
          <span>Trạng thái: <b>${current.is_open ? 'Đang mở' : 'Đã đóng'}</b></span>
        `;
      }
      if (toggleBtn) {
        toggleBtn.style.display = 'inline-flex';
        toggleBtn.textContent = current.is_open ? '🔒 Đóng đợt này' : '🔓 Mở lại đợt';
        toggleBtn.className = current.is_open ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm';
      }
      if (deleteBtn) {
        deleteBtn.style.display = 'inline-flex';
      }
    } else {
      if (infoEl) infoEl.textContent = 'Chưa có đợt kiểm tra nào.';
      if (toggleBtn) toggleBtn.style.display = 'none';
      if (deleteBtn) deleteBtn.style.display = 'none';
    }
  }

  function onAdminQuizRoundChanged() {
    const sel = document.getElementById('quizRoundSelect');
    if (!sel) return;
    initAdminQuizView(sel.value || null);
  }

  function renderQuizResultsTable() {
    const results = adminQuizState.results || [];
    const totalStudents = results.length;
    const finished = results.filter(r => r.status === 'submitted' || r.status === 'expired');
    const notStarted = results.filter(r => r.status === 'not_started').length;
    const avgPct = finished.length
      ? (finished.reduce((acc, r) => acc + Number(r.percentage || 0), 0) / finished.length).toFixed(1)
      : '0';
    const passCount = finished.filter(r => !r.knockout_failed && Number(r.percentage || 0) >= 70).length;
    const passRate = finished.length ? Math.round((passCount * 100) / finished.length) : 0;

    const kpiDone = document.getElementById('quizKpiDone');
    const kpiAvg = document.getElementById('quizKpiAvg');
    const kpiPass = document.getElementById('quizKpiPass');
    const kpiTodo = document.getElementById('quizKpiTodo');
    if (kpiDone) kpiDone.textContent = `${finished.length}/${totalStudents}`;
    if (kpiAvg) kpiAvg.textContent = `${avgPct}%`;
    if (kpiPass) kpiPass.textContent = `${passRate}%`;
    if (kpiTodo) kpiTodo.textContent = `${notStarted}`;

    const search = (adminQuizState.resultSearch || '').trim().toLowerCase();
    const filter = adminQuizState.resultFilter || 'all';

    const filtered = results.filter(r => {
      if (filter === 'done' && r.status !== 'submitted' && r.status !== 'expired') return false;
      if (filter === 'pending' && r.status !== 'not_started' && r.status !== 'in_progress') return false;
      if (search) {
        const hay = `${r.mssv} ${r.name}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const tbody = document.getElementById('quizResultsTbody');
    if (!tbody) return;
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--muted)">Không có thành viên phù hợp bộ lọc.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map((r, i) => {
      let statusBadge = '<span class="badge" style="background:#f1f5f9;color:#475569">Chưa làm</span>';
      if (r.status === 'in_progress') {
        statusBadge = '<span class="badge" style="background:#fef3c7;color:#b45309">Đang làm dở</span>';
      } else if (r.status === 'submitted' || r.status === 'expired') {
        const pct = Number(r.percentage || 0);
        const koFailed = Boolean(r.knockout_failed);
        const bg = (!koFailed && pct >= 70) ? '#dcfce7' : '#fee2e2';
        const col = (!koFailed && pct >= 70) ? '#15803d' : '#b91c1c';
        const statusTxt = koFailed
          ? `🚩 LIỆT (${pct}%)`
          : `${r.status === 'expired' ? 'Hết giờ' : 'Đã nộp'} (${pct}%)`;
        statusBadge = `<span class="badge" style="background:${bg};color:${col}">${statusTxt}</span>`;
      }

      const adminTag = r.is_admin
        ? ' <span class="badge" style="background:#ede9fe;color:#6d28d9;font-size:10.5px">Admin</span>'
        : '';
      const scoreText = r.attempt_id && r.total_questions > 0
        ? `<b>${r.score}/${r.total_questions}</b>`
        : '—';

      const viewBtn = r.attempt_id && (r.status === 'submitted' || r.status === 'expired')
        ? `<button type="button" class="btn btn-secondary btn-sm" onclick="openAdminQuizReview('${aEscape(r.attempt_id)}')">Xem bài</button>`
        : '';
      const delBtn = r.attempt_id
        ? `<button type="button" class="btn btn-secondary btn-sm" style="color:var(--err)" title="Xóa lượt làm bài để làm lại" onclick="deleteAdminQuizAttempt('${aEscape(r.attempt_id)}', '${aEscape(r.name)}')">🗑️ Xóa</button>`
        : '';
      const actionCell = (viewBtn || delBtn)
        ? `<div style="display:inline-flex;gap:6px;flex-wrap:wrap;justify-content:center">${viewBtn}${delBtn}</div>`
        : '<span style="color:var(--muted);font-size:12px">—</span>';

      return `
        <tr>
          <td style="text-align:center">${i + 1}</td>
          <td><code>${aEscape(r.mssv)}</code></td>
          <td style="font-weight:700">${aEscape(r.name)}${adminTag}</td>
          <td style="text-align:center">${statusBadge}</td>
          <td style="text-align:center">${scoreText}</td>
          <td style="text-align:center">${fmtDateVN(r.submitted_at || r.started_at)}</td>
          <td style="text-align:center">${actionCell}</td>
        </tr>
      `;
    }).join('');
  }

  function filterAdminQuizResults() {
    adminQuizState.resultSearch = document.getElementById('quizResultSearch')?.value || '';
    adminQuizState.resultFilter = document.getElementById('quizResultFilter')?.value || 'all';
    renderQuizResultsTable();
  }

  async function exportAdminQuizRoundExcel() {
    const current = adminQuizState.rounds.find(r => r.id === adminQuizState.selectedRoundId);
    const results = adminQuizState.results || [];
    if (!current) {
      aToast('Chưa chọn đợt', 'Vui lòng chọn hoặc mở một đợt kiểm tra trước khi xuất Excel.', 'warning');
      return;
    }
    if (!results.length) {
      aToast('Chưa có dữ liệu', 'Đợt này chưa có danh sách thành viên để xuất Excel.', 'warning');
      return;
    }

    try {
      if (typeof window.XLSX === 'undefined' && typeof loadSheetJS === 'function') {
        await loadSheetJS();
      }
      const XLSX = window.XLSX;
      if (!XLSX) {
        throw new Error('Thư viện SheetJS (XLSX) chưa sẵn sàng.');
      }

      const catLabel = current.category_filter || 'Tất cả chủ đề';
      const statusTextMap = {
        submitted: 'Đã nộp',
        expired: 'Hết giờ',
        in_progress: 'Đang làm dở',
        not_started: 'Chưa làm'
      };

      const sheetData = [
        ['BẢNG ĐIỂM KIỂM TRA LUẬT ABU ROBOCON 2027'],
        [`Đợt: ${current.title}`, `Chủ đề: ${catLabel}`, `Ngày xuất: ${new Date().toLocaleString('vi-VN')}`],
        [],
        ['STT', 'MSSV', 'Họ tên', 'Vai trò', 'Trạng thái', 'Điểm', 'Tổng câu', 'Tỉ lệ %', 'Điểm liệt', 'Thời gian nộp']
      ];

      results.forEach((r, idx) => {
        const hasAttempt = Boolean(r.attempt_id && r.total_questions > 0);
        const pctVal = hasAttempt && r.percentage !== null && r.percentage !== undefined
          ? `${r.percentage}%`
          : '';
        const koExcel = hasAttempt
          ? (r.knockout_failed ? `LIỆT (sai ${Number(r.knockout_wrong_count || 1)} câu)` : 'Không sai câu liệt')
          : '';
        sheetData.push([
          idx + 1,
          String(r.mssv || ''),
          String(r.name || ''),
          r.is_admin ? 'Admin / GV' : 'Sinh viên',
          statusTextMap[r.status] || 'Chưa làm',
          hasAttempt ? Number(r.score ?? 0) : '',
          hasAttempt ? Number(r.total_questions) : '',
          pctVal,
          koExcel,
          r.submitted_at || r.started_at ? fmtDateVN(r.submitted_at || r.started_at) : '—'
        ]);
      });

      const ws = XLSX.utils.aoa_to_sheet(sheetData);
      ws['!cols'] = [
        { wch: 6 },   // STT
        { wch: 14 },  // MSSV
        { wch: 26 },  // Họ tên
        { wch: 14 },  // Vai trò
        { wch: 15 },  // Trạng thái
        { wch: 8 },   // Điểm
        { wch: 10 },  // Tổng câu
        { wch: 10 },  // Tỉ lệ %
        { wch: 22 },  // Điểm liệt
        { wch: 20 }   // Thời gian nộp
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'KetQuaQuiz');

      const safeTitle = String(current.title || 'DotKiemTra')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 40) || 'DotKiemTra';
      const dateStr = typeof getVnDateKey === 'function' ? getVnDateKey() : new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
      const fileName = `KetQua_LuatRobocon_${safeTitle}_${dateStr}.xlsx`;
      XLSX.writeFile(wb, fileName);
      aToast('Đã xuất file Excel', `Đã tải về "${fileName}".`, 'success');
    } catch (err) {
      aToast('Xuất Excel thất bại', err.message || 'Không tạo được file Excel.', 'error');
    }
  }

  /* ==========================================================
     TAB LỊCH SỬ TỔNG HỢP (CÁC ĐỢT + NHẬT KÝ BÀI LÀM)
     ========================================================== */
  async function loadAdminQuizHistory() {
    const roundsTbody = document.getElementById('quizHistoryRoundsTbody');
    const attemptsTbody = document.getElementById('quizHistoryAttemptsTbody');
    if (roundsTbody) roundsTbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:20px;color:var(--muted)">Đang tải lịch sử các đợt...</td></tr>';
    if (attemptsTbody) attemptsTbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:20px;color:var(--muted)">Đang tải nhật ký bài làm...</td></tr>';

    try {
      const { data, error } = await supabase.rpc('admin_get_quiz_history', { p_limit: 120 });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không tải được lịch sử.');

      adminQuizState.historyRounds = data.rounds_summary || [];
      adminQuizState.historyAttempts = data.attempts_log || [];
      renderAdminQuizHistory();
    } catch (err) {
      if (roundsTbody) roundsTbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:20px;color:var(--err)">${aEscape(err.message)}</td></tr>`;
      if (attemptsTbody) attemptsTbody.innerHTML = '';
    }
  }

  function renderAdminQuizHistory() {
    const roundsTbody = document.getElementById('quizHistoryRoundsTbody');
    const rounds = adminQuizState.historyRounds || [];
    if (roundsTbody) {
      if (!rounds.length) {
        roundsTbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--muted)">Chưa có đợt kiểm tra nào.</td></tr>';
      } else {
        roundsTbody.innerHTML = rounds.map(r => {
          const modeBadge = r.mode === 'manual'
            ? '<span class="badge" style="background:#fef3c7;color:#b45309">Admin mở</span>'
            : '<span class="badge" style="background:#dbeafe;color:#1d4ed8">Lưu trữ</span>';
          const stBadge = r.is_open
            ? '<span class="badge" style="background:#dcfce7;color:#15803d">Đang mở</span>'
            : '<span class="badge" style="background:#f1f5f9;color:#475569">Đã đóng</span>';
          const passPct = r.submitted_count > 0 ? Math.round((r.pass_count * 100) / r.submitted_count) : 0;
          const catText = r.category_filter || 'Tất cả chủ đề';

          return `
            <tr>
              <td>
                <div style="font-weight:700;color:var(--text)">${aEscape(r.title)}</div>
                <div style="font-size:11.5px;color:var(--muted)">🏷️ ${aEscape(catText)} · ${Number(r.question_count)} câu · ${Number(r.duration_minutes)} phút · Tạo bởi ${aEscape(r.created_by || 'Admin')}</div>
              </td>
              <td style="text-align:center">${modeBadge}</td>
              <td style="font-size:12px;color:var(--muted)">${fmtDateVN(r.opens_at)}<br>→ ${fmtDateVN(r.closes_at)}</td>
              <td style="text-align:center"><b>${r.submitted_count}</b> / ${r.attempt_count} lượt</td>
              <td style="text-align:center"><b>${r.avg_percentage}%</b> <span style="font-size:11px;color:var(--muted)">(Đạt ${passPct}%)</span></td>
              <td style="text-align:center">${stBadge}</td>
              <td style="text-align:center;white-space:nowrap">
                <button type="button" class="btn btn-secondary btn-sm" onclick="jumpToQuizRoundResults('${aEscape(r.id)}')">Xem KQ</button>
                <button type="button" class="btn btn-secondary btn-sm" style="color:var(--err)" onclick="deleteAdminQuizRound('${aEscape(r.id)}', '${aEscape(r.title)}', ${Number(r.attempt_count || 0)})">🗑️ Xóa</button>
              </td>
            </tr>
          `;
        }).join('');
      }
    }

    const attemptsTbody = document.getElementById('quizHistoryAttemptsTbody');
    if (!attemptsTbody) return;
    const search = (adminQuizState.historySearch || '').trim().toLowerCase();
    const statusFilter = adminQuizState.historyStatusFilter || 'all';

    const filtered = (adminQuizState.historyAttempts || []).filter(a => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (search) {
        const hay = `${a.mssv} ${a.full_name} ${a.round_title}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      attemptsTbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--muted)">Chưa có lượt làm bài nào khớp bộ lọc.</td></tr>';
      return;
    }

    attemptsTbody.innerHTML = filtered.map((a, i) => {
      const pct = Number(a.percentage || 0);
      let badge = '<span class="badge" style="background:#fef3c7;color:#b45309">Đang làm</span>';
      if (a.status === 'submitted' || a.status === 'expired') {
        const koFailed = Boolean(a.knockout_failed);
        const bg = (!koFailed && pct >= 70) ? '#dcfce7' : '#fee2e2';
        const col = (!koFailed && pct >= 70) ? '#15803d' : '#b91c1c';
        badge = `<span class="badge" style="background:${bg};color:${col}">${koFailed ? `🚩 LIỆT (${pct}%)` : `${a.status === 'expired' ? 'Hết giờ' : 'Đã nộp'} (${pct}%)`}</span>`;
      }
      const adminTag = a.is_admin
        ? ' <span class="badge" style="background:#ede9fe;color:#6d28d9;font-size:10.5px">Admin</span>'
        : '';
      const viewBtn = (a.status === 'submitted' || a.status === 'expired')
        ? `<button type="button" class="btn btn-secondary btn-sm" onclick="openAdminQuizReview('${aEscape(a.attempt_id)}')">Xem bài</button>`
        : '';

      return `
        <tr>
          <td style="text-align:center">${i + 1}</td>
          <td>
            <div style="font-weight:700">${aEscape(a.full_name)}${adminTag}</div>
            <div style="font-size:11.5px;color:var(--muted)"><code>${aEscape(a.mssv)}</code></div>
          </td>
          <td style="font-size:12.5px">${aEscape(a.round_title)}</td>
          <td style="text-align:center"><b>${a.score}/${a.total_questions}</b></td>
          <td style="text-align:center">${badge}</td>
          <td style="text-align:center;font-size:12px">${fmtDateVN(a.submitted_at || a.started_at)}</td>
          <td style="text-align:center;white-space:nowrap">
            ${viewBtn}
            <button type="button" class="btn btn-secondary btn-sm" style="color:var(--err)" onclick="deleteAdminQuizAttempt('${aEscape(a.attempt_id)}', '${aEscape(a.full_name)}')">🗑️ Xóa</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  function filterAdminQuizHistory() {
    adminQuizState.historySearch = document.getElementById('quizHistorySearch')?.value || '';
    adminQuizState.historyStatusFilter = document.getElementById('quizHistoryStatusFilter')?.value || 'all';
    renderAdminQuizHistory();
  }

  function jumpToQuizRoundResults(roundId) {
    adminQuizState.tab = 'results';
    initAdminQuizView(roundId);
  }

  /* ==========================================================
     XÓA ĐỢT KIỂM TRA & XÓA LƯỢT LÀM BÀI
     ========================================================== */
  async function deleteCurrentQuizRound() {
    const current = adminQuizState.rounds.find(r => r.id === adminQuizState.selectedRoundId);
    if (!current) return;
    await deleteAdminQuizRound(current.id, current.title, Number(current.attempt_count || 0));
  }

  async function deleteAdminQuizRound(roundId, title, attemptCount) {
    const warnExtra = attemptCount > 0
      ? `\n\n⚠️ CẢNH BÁO: Đợt này đang có ${attemptCount} lượt làm bài! Xóa đợt sẽ xóa toàn bộ ${attemptCount} bài làm đó.`
      : '';
    if (!confirm(`Bạn có chắc muốn xóa đợt kiểm tra:\n"${title}"?${warnExtra}`)) return;

    try {
      const { data, error } = await supabase.rpc('admin_delete_quiz_round', { p_round_id: roundId });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không xóa được đợt kiểm tra.');

      aToast('Đã xóa đợt kiểm tra', `Đã xóa "${data.deleted_title}" (${data.deleted_attempts || 0} bài làm).`, 'success');
      if (adminQuizState.selectedRoundId === roundId) {
        adminQuizState.selectedRoundId = null;
      }
      await initAdminQuizView(adminQuizState.selectedRoundId);
    } catch (err) {
      aToast('Lỗi xóa đợt', err.message, 'error');
    }
  }

  async function deleteAdminQuizAttempt(attemptId, memberName) {
    if (!confirm(`Xóa lượt làm bài của "${memberName}"?\nSau khi xóa, người này có thể vào làm lại đề mới cho đợt đó.`)) return;

    try {
      const { data, error } = await supabase.rpc('admin_delete_quiz_attempt', { p_attempt_id: attemptId });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không xóa được lượt làm bài.');

      aToast('Đã xóa lượt làm bài', `Đã xóa bài làm của ${memberName}.`, 'success');
      await initAdminQuizView(adminQuizState.selectedRoundId);
      if (adminQuizState.tab === 'history') {
        await loadAdminQuizHistory();
      }
    } catch (err) {
      aToast('Lỗi xóa bài làm', err.message, 'error');
    }
  }

  /* ==========================================================
     TAB NGÂN HÀNG CÂU HỎI & MODALS
     ========================================================== */
  function renderQuizBankTable() {
    const questions = adminQuizState.questions || [];
    const activeCount = questions.filter(q => q.is_active).length;
    const koCount = questions.filter(q => q.is_knockout).length;
    const countLabel = document.getElementById('quizBankCountLabel');
    if (countLabel) countLabel.textContent = `${activeCount}/${questions.length} câu đang bật · 🚩 ${koCount} câu điểm liệt`;

    const catSel = document.getElementById('quizBankCategoryFilter');
    if (catSel) {
      const prev = adminQuizState.bankCategory || 'all';
      const cats = Array.from(new Set(questions.map(q => q.category).filter(Boolean)));
      catSel.innerHTML = '<option value="all">Tất cả chủ đề</option>' +
        cats.map(c => `<option value="${aEscape(c)}" ${c === prev ? 'selected' : ''}>${aEscape(c)}</option>`).join('');
    }

    const search = (adminQuizState.bankSearch || '').trim().toLowerCase();
    const cat = adminQuizState.bankCategory || 'all';

    const filtered = questions.filter(q => {
      if (cat !== 'all' && q.category !== cat) return false;
      if (search) {
        const hay = `${q.code} ${q.category} ${q.question_text} ${q.rule_reference}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const tbody = document.getElementById('quizBankTbody');
    if (!tbody) return;
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--muted)">Không tìm thấy câu hỏi nào.</td></tr>';
      return;
    }

    const letters = ['A', 'B', 'C', 'D'];
    tbody.innerHTML = filtered.map(q => {
      const opts = Array.isArray(q.options) ? q.options : [];
      const correctTxt = opts[q.correct_index] || '';
      const imgBadge = q.image_url ? ' <span class="badge" style="background:#e0f2fe;color:#0369a1;font-size:10.5px">🖼️ Có sơ đồ</span>' : '';
      const koBadge = q.is_knockout ? ' <span class="badge" style="background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;font-size:10.5px;font-weight:800">🚩 Điểm liệt</span>' : '';
      return `
        <tr style="${q.is_active ? '' : 'opacity:0.55'}">
          <td><code>${aEscape(q.code)}</code></td>
          <td><span class="badge" style="background:var(--surface-2);color:var(--text)">${aEscape(q.category)}</span>${koBadge}${imgBadge}</td>
          <td>
            <div style="font-weight:700;color:var(--text);margin-bottom:4px">${aEscape(q.question_text)}</div>
            <div style="font-size:11.5px;color:#15803d">✓ <b>${letters[q.correct_index] || 'A'}:</b> ${aEscape(correctTxt)}</div>
          </td>
          <td style="font-size:12px;color:var(--muted)">${aEscape(q.rule_reference || '—')}</td>
          <td style="text-align:center">${q.is_active ? '🟢 Bật' : '⏸ Ẩn'}</td>
          <td style="text-align:center;white-space:nowrap">
            <button type="button" class="btn btn-secondary btn-sm" onclick="openQuizQuestionModal('${aEscape(q.id)}')">Sửa</button>
            <button type="button" class="btn btn-secondary btn-sm" style="color:var(--err)" onclick="deleteAdminQuizQuestion('${aEscape(q.id)}', '${aEscape(q.code)}')">Xóa</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  function filterAdminQuizBank() {
    adminQuizState.bankSearch = document.getElementById('quizBankSearch')?.value || '';
    adminQuizState.bankCategory = document.getElementById('quizBankCategoryFilter')?.value || 'all';
    renderQuizBankTable();
  }

  function getQuizNewRoundScope() {
    const checked = document.querySelector('input[name="quizNewRoundScope"]:checked');
    return checked ? checked.value : 'all';
  }

  function onQuizRoundScopeChanged() {
    const scope = getQuizNewRoundScope();
    const wrap = document.getElementById('quizNewRoundTargetsWrap');
    if (wrap) wrap.style.display = scope === 'targeted' ? 'block' : 'none';
    if (scope === 'targeted') renderQuizRoundTargetList();
  }

  function renderQuizRoundTargetList() {
    const listEl = document.getElementById('quizNewRoundTargetList');
    const countEl = document.getElementById('quizNewRoundTargetCount');
    if (countEl) countEl.textContent = `Đã chọn: ${adminQuizState.selectedTargetMssvs.size}`;
    if (!listEl) return;

    const query = (document.getElementById('quizNewRoundTargetSearch')?.value || '').trim().toLowerCase();
    const students = adminQuizState.students || [];
    const filtered = students.filter(s => {
      if (!query) return true;
      return `${s.name || ''} ${s.mssv || ''}`.toLowerCase().includes(query);
    });

    if (!filtered.length) {
      listEl.innerHTML = '<div style="padding:10px;text-align:center;font-size:12px;color:var(--muted);">Không có thành viên phù hợp.</div>';
      return;
    }

    listEl.innerHTML = filtered.map(s => {
      const checked = adminQuizState.selectedTargetMssvs.has(s.mssv) ? 'checked' : '';
      return `
        <label style="display:flex;align-items:center;gap:8px;padding:5px 6px;border-radius:6px;cursor:pointer;font-size:12.5px;">
          <input type="checkbox" value="${aEscape(s.mssv)}" ${checked} onchange="toggleQuizRoundTarget('${aEscape(s.mssv)}', this.checked)">
          <span style="font-weight:700;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${aEscape(s.name || s.mssv)}</span>
          <code style="font-size:11.5px;color:var(--muted);">${aEscape(s.mssv)}</code>
        </label>
      `;
    }).join('');
  }

  function toggleQuizRoundTarget(mssv, checked) {
    if (!mssv) return;
    if (checked) {
      adminQuizState.selectedTargetMssvs.add(mssv);
    } else {
      adminQuizState.selectedTargetMssvs.delete(mssv);
    }
    const countEl = document.getElementById('quizNewRoundTargetCount');
    if (countEl) countEl.textContent = `Đã chọn: ${adminQuizState.selectedTargetMssvs.size}`;
  }

  function selectAllQuizRoundTargets(selectAll) {
    const query = (document.getElementById('quizNewRoundTargetSearch')?.value || '').trim().toLowerCase();
    const students = adminQuizState.students || [];
    const targetList = students.filter(s => !query || `${s.name || ''} ${s.mssv || ''}`.toLowerCase().includes(query));
    if (selectAll) {
      for (const s of targetList) adminQuizState.selectedTargetMssvs.add(s.mssv);
    } else {
      if (!query) {
        adminQuizState.selectedTargetMssvs.clear();
      } else {
        for (const s of targetList) adminQuizState.selectedTargetMssvs.delete(s.mssv);
      }
    }
    renderQuizRoundTargetList();
  }

  function openOpenQuizRoundModal() {
    const m = document.getElementById('quizOpenRoundModal');
    const titleEl = document.getElementById('quizNewRoundTitle');
    const catEl = document.getElementById('quizNewRoundCategory');
    const searchEl = document.getElementById('quizNewRoundTargetSearch');
    const allRadio = document.querySelector('input[name="quizNewRoundScope"][value="all"]');
    if (titleEl) titleEl.value = '';
    if (catEl) catEl.value = 'all';
    if (searchEl) searchEl.value = '';
    if (allRadio) allRadio.checked = true;
    adminQuizState.selectedTargetMssvs = new Set();
    onQuizRoundScopeChanged();
    renderQuizRoundTargetList();
    if (m) m.classList.add('show');
  }

  function closeOpenQuizRoundModal() {
    document.getElementById('quizOpenRoundModal')?.classList.remove('show');
  }

  async function submitOpenQuizRound() {
    const title = document.getElementById('quizNewRoundTitle')?.value || '';
    const catRaw = document.getElementById('quizNewRoundCategory')?.value || 'all';
    const categoryFilter = catRaw && catRaw !== 'all' ? catRaw : null;
    const qcount = parseInt(document.getElementById('quizNewRoundCount')?.value || '10', 10);
    const dur = parseInt(document.getElementById('quizNewRoundDuration')?.value || '10', 10);
    const hours = parseInt(document.getElementById('quizNewRoundHours')?.value || '48', 10);
    const scope = getQuizNewRoundScope();
    const targetMssvs = scope === 'targeted' ? Array.from(adminQuizState.selectedTargetMssvs) : null;

    if (scope === 'targeted' && (!targetMssvs || !targetMssvs.length)) {
      aToast('Chưa chọn thành viên', 'Vui lòng chọn ít nhất 1 thành viên để mở đợt kiểm tra cá nhân.', 'warning');
      return;
    }

    try {
      const { data, error } = await supabase.rpc('admin_open_quiz_round', {
        p_title: title,
        p_question_count: qcount,
        p_duration_minutes: dur,
        p_hours_open: hours,
        p_category_filter: categoryFilter,
        p_target_mssvs: targetMssvs
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không mở được đợt mới.');

      closeOpenQuizRoundModal();
      aToast('Đã mở đợt kiểm tra', data.round?.title || 'Thành công', 'success');
      await initAdminQuizView(data.round?.id || null);
    } catch (err) {
      aToast('Lỗi mở đợt kiểm tra', err.message, 'error');
    }
  }

  async function toggleCurrentQuizRound() {
    const current = adminQuizState.rounds.find(r => r.id === adminQuizState.selectedRoundId);
    if (!current) return;
    const nextOpen = !current.is_open;
    try {
      const { data, error } = await supabase.rpc('admin_toggle_quiz_round', {
        p_round_id: current.id,
        p_is_open: nextOpen
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Thao tác thất bại.');

      aToast('Đã cập nhật đợt', nextOpen ? 'Đã mở lại đợt kiểm tra.' : 'Đã đóng đợt kiểm tra.', 'success');
      await initAdminQuizView(current.id);
    } catch (err) {
      aToast('Lỗi', err.message, 'error');
    }
  }

  function openQuizQuestionModal(questionId) {
    const q = questionId ? adminQuizState.questions.find(item => item.id === questionId) : null;
    document.getElementById('quizEditQId').value = q ? q.id : '';
    document.getElementById('quizQCodeInput').value = q ? q.code : '';
    document.getElementById('quizQCatInput').value = q ? q.category : 'Quy trình trận đấu';
    document.getElementById('quizQDiffInput').value = q ? q.difficulty : 'medium';
    document.getElementById('quizQTextInput').value = q ? q.question_text : '';
    const opts = q && Array.isArray(q.options) ? q.options : ['', '', '', ''];
    document.getElementById('quizQOpt0').value = opts[0] || '';
    document.getElementById('quizQOpt1').value = opts[1] || '';
    document.getElementById('quizQOpt2').value = opts[2] || '';
    document.getElementById('quizQOpt3').value = opts[3] || '';
    document.getElementById('quizQCorrectInput').value = q ? String(q.correct_index) : '0';
    document.getElementById('quizQRefInput').value = q ? (q.rule_reference || '') : '';
    const imgEl = document.getElementById('quizQImageInput');
    if (imgEl) imgEl.value = q ? (q.image_url || '') : '';
    document.getElementById('quizQExpInput').value = q ? (q.explanation || '') : '';
    document.getElementById('quizQActiveInput').checked = q ? Boolean(q.is_active) : true;
    const koEl = document.getElementById('quizQKnockoutInput');
    if (koEl) koEl.checked = q ? Boolean(q.is_knockout) : false;
    document.getElementById('quizQuestionModalTitle').textContent = q ? `Sửa câu hỏi ${q.code}` : 'Thêm câu hỏi luật mới';
    document.getElementById('quizQuestionModal')?.classList.add('show');
  }

  function closeQuizQuestionModal() {
    document.getElementById('quizQuestionModal')?.classList.remove('show');
  }

  async function saveAdminQuizQuestion() {
    const id = document.getElementById('quizEditQId').value || null;
    const code = document.getElementById('quizQCodeInput').value.trim();
    const category = document.getElementById('quizQCatInput').value.trim();
    const difficulty = document.getElementById('quizQDiffInput').value;
    const questionText = document.getElementById('quizQTextInput').value.trim();
    const options = [
      document.getElementById('quizQOpt0').value.trim(),
      document.getElementById('quizQOpt1').value.trim(),
      document.getElementById('quizQOpt2').value.trim(),
      document.getElementById('quizQOpt3').value.trim()
    ];
    const correctIndex = parseInt(document.getElementById('quizQCorrectInput').value || '0', 10);
    const ruleRef = document.getElementById('quizQRefInput').value.trim();
    const imageUrl = (document.getElementById('quizQImageInput')?.value || '').trim();
    const explanation = document.getElementById('quizQExpInput').value.trim();
    const isActive = document.getElementById('quizQActiveInput').checked;
    const isKnockout = Boolean(document.getElementById('quizQKnockoutInput')?.checked);

    if (!questionText || options.some(o => !o)) {
      aToast('Thiếu dữ liệu', 'Cần nhập đầy đủ câu hỏi và cả 4 đáp án.', 'warning');
      return;
    }

    try {
      const { data, error } = await supabase.rpc('admin_upsert_quiz_question', {
        p_id: id,
        p_code: code || null,
        p_category: category || 'Chung',
        p_difficulty: difficulty,
        p_question_text: questionText,
        p_options: options,
        p_correct_index: correctIndex,
        p_explanation: explanation,
        p_rule_reference: ruleRef,
        p_is_active: isActive,
        p_image_url: imageUrl || null,
        p_is_knockout: isKnockout
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không lưu được câu hỏi.');

      closeQuizQuestionModal();
      aToast('Đã lưu câu hỏi', data.question?.code || 'Thành công', 'success');
      await initAdminQuizView();
    } catch (err) {
      aToast('Lỗi lưu câu hỏi', err.message, 'error');
    }
  }

  async function deleteAdminQuizQuestion(id, code) {
    if (!confirm(`Xóa câu hỏi ${code || ''} khỏi ngân hàng?`)) return;
    try {
      const { data, error } = await supabase.rpc('admin_delete_quiz_question', { p_id: id });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không xóa được.');
      aToast('Đã xóa câu hỏi', code || '', 'success');
      await initAdminQuizView();
    } catch (err) {
      aToast('Lỗi xóa câu hỏi', err.message, 'error');
    }
  }

  function openQuizImportModal() {
    document.getElementById('quizImportJsonInput').value = '';
    document.getElementById('quizImportModal')?.classList.add('show');
  }

  function closeQuizImportModal() {
    document.getElementById('quizImportModal')?.classList.remove('show');
  }

  async function submitQuizJsonImport() {
    const raw = document.getElementById('quizImportJsonInput')?.value.trim();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error('JSON phải là một mảng [...] câu hỏi.');
      const { data, error } = await supabase.rpc('admin_import_quiz_questions', {
        p_questions: parsed
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Import thất bại.');

      closeQuizImportModal();
      aToast('Import thành công', `Đã nạp/cập nhật ${data.imported_count} câu hỏi.`, 'success');
      await initAdminQuizView();
    } catch (err) {
      aToast('Lỗi Import JSON', err.message, 'error');
    }
  }

  async function openAdminQuizReview(attemptId) {
    const modal = document.getElementById('quizReviewModal');
    const body = document.getElementById('quizReviewModalBody');
    if (body) body.innerHTML = '<div style="padding:20px;text-align:center;color:var(--muted)">Đang tải bài làm...</div>';
    if (modal) modal.classList.add('show');

    try {
      const { data, error } = await supabase.rpc('get_robocon_quiz_attempt_review', {
        p_attempt_id: attemptId
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không tải được bài làm.');

      const letters = ['A', 'B', 'C', 'D'];
      const itemsHtml = (data.review || []).map((item, idx) => {
        const chosenTxt = item.chosen_index !== null && item.chosen_index !== undefined
          ? `${letters[item.chosen_index]}: ${item.options?.[item.chosen_index] || ''}`
          : 'Chưa chọn';
        const correctTxt = item.correct_display_index !== null && item.correct_display_index !== undefined
          ? `${letters[item.correct_display_index]}: ${item.options?.[item.correct_display_index] || ''}`
          : '—';
        const koTag = item.is_knockout
          ? ` <span class="badge" style="background:#fef2f2;color:#b91c1c;border:1px solid #fca5a5;font-size:10.5px;font-weight:800">${item.is_correct ? '🚩 Câu điểm liệt' : '🚩 SAI CÂU LIỆT'}</span>`
          : '';
        return `
          <div style="padding:10px 12px;border:1px solid var(--border);border-left:4px solid ${item.is_correct ? 'var(--ok)' : 'var(--err)'};border-radius:8px;margin-bottom:8px;background:var(--surface)">
            <div style="font-size:12px;font-weight:700;color:var(--muted);display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
              <span>Câu ${idx + 1} · ${item.is_correct ? '✅ Đúng' : '❌ Sai'}${koTag}</span>
              <span>${aEscape(item.rule_reference || '')}</span>
            </div>
            <div style="font-size:13px;font-weight:700;margin:4px 0;line-height:1.5">${aEscape(item.question_text)}</div>
            ${item.image_url && /^(images\/[a-zA-Z0-9_.\-/]+|https:\/\/[^\s"'<>]+)$/i.test(item.image_url) ? `<div style="margin:6px 0"><img src="${aEscape(item.image_url)}" alt="Sơ đồ sân" style="max-width:100%;max-height:180px;border-radius:8px;border:1px solid var(--border);cursor:zoom-in" onclick="if(typeof openQuizImageLightbox==='function')openQuizImageLightbox('${aEscape(item.image_url)}')"></div>` : ''}
            <div style="font-size:12px;color:${item.is_correct ? '#15803d' : '#b91c1c'}">Người làm chọn: <b>${aEscape(chosenTxt)}</b></div>
            ${!item.is_correct ? `<div style="font-size:12px;color:#15803d">Đáp án đúng: <b>${aEscape(correctTxt)}</b></div>` : ''}
            ${typeof window.renderRoboconRuleChips === 'function' ? window.renderRoboconRuleChips(item.rule_reference) : ''}
          </div>
        `;
      }).join('');

      const koBanner = data.knockout_failed
        ? `<div style="font-size:12.5px;font-weight:800;color:#b91c1c;margin-top:3px">🚩 LIỆT (sai ${Number(data.knockout_wrong_count || 1)} câu điểm liệt)</div>`
        : '';

      body.innerHTML = `
        <div style="padding:10px 12px;background:${data.knockout_failed ? '#fef2f2' : 'var(--surface-2)'};border:1px solid ${data.knockout_failed ? '#fca5a5' : 'transparent'};border-radius:10px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <div style="font-weight:800;font-size:14px">${aEscape(data.student_name)} (${aEscape(data.mssv)})</div>
            <div style="font-size:12px;color:var(--muted)">${aEscape(data.round_title)}</div>
            ${koBanner}
          </div>
          <div style="font-size:18px;font-weight:800;color:${data.knockout_failed ? '#b91c1c' : 'var(--primary)'}">${data.score}/${data.total_questions} (${data.percentage}%)</div>
        </div>
        ${itemsHtml}
      `;
    } catch (err) {
      if (body) body.innerHTML = `<div style="padding:16px;color:var(--err)">${aEscape(err.message)}</div>`;
    }
  }

  function closeAdminQuizReviewModal() {
    document.getElementById('quizReviewModal')?.classList.remove('show');
  }

  function updateAdminQuizReportsBadge() {
    const badge = document.getElementById('quizReportsOpenBadge');
    const openCount = Number(adminQuizState.reportCounts?.open || 0);
    if (badge) {
      badge.textContent = openCount;
      badge.style.display = openCount > 0 ? 'inline-flex' : 'none';
    }
  }

  async function loadAdminQuizReports(silent) {
    const listEl = document.getElementById('adminQuizReportsList');
    if (!silent && listEl) {
      listEl.innerHTML = '<div style="padding:20px;text-align:center;color:var(--muted)">Đang tải danh sách báo cáo câu sai...</div>';
    }
    try {
      const { data, error } = await supabase.rpc('admin_get_quiz_reports', {
        p_status: adminQuizState.reportStatusFilter || 'all'
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không tải được báo cáo.');

      adminQuizState.reports = data.reports || [];
      adminQuizState.reportCounts = data.counts || { total: 0, open: 0, replied: 0, resolved: 0, dismissed: 0 };
      updateAdminQuizReportsBadge();
      if (!silent || adminQuizState.tab === 'reports') {
        renderAdminQuizReports();
      }
    } catch (err) {
      if (!silent) {
        aToast('Lỗi tải báo cáo', err.message || 'Không thể tải báo cáo câu sai.', 'error');
        if (listEl) listEl.innerHTML = `<div style="padding:20px;text-align:center;color:var(--err)">${aEscape(err.message)}</div>`;
      }
    }
  }

  function filterAdminQuizReports(statusVal) {
    adminQuizState.reportStatusFilter = statusVal || 'all';
    loadAdminQuizReports(false);
  }

  function formatAdminReportStatus(status) {
    if (status === 'resolved') return '<span class="badge" style="background:#dcfce7;color:#15803d;font-weight:800">✅ Đã sửa / Hoàn tất</span>';
    if (status === 'replied') return '<span class="badge" style="background:#dbeafe;color:#1d4ed8;font-weight:800">💬 Đã phản hồi</span>';
    if (status === 'dismissed') return '<span class="badge" style="background:#f1f5f9;color:#475569;font-weight:800">ℹ️ Đã giải đáp / Giữ nguyên</span>';
    return '<span class="badge" style="background:#fee2e2;color:#b91c1c;font-weight:800">⏳ Chờ xử lý</span>';
  }

  function renderAdminQuizReports() {
    const listEl = document.getElementById('adminQuizReportsList');
    const summaryEl = document.getElementById('adminQuizReportsSummary');
    if (!listEl) return;

    const c = adminQuizState.reportCounts || {};
    if (summaryEl) {
      summaryEl.innerHTML = `Tổng: <b>${c.total || 0}</b> · <span style="color:#b91c1c;font-weight:700">Chờ xử lý: ${c.open || 0}</span> · <span style="color:#1d4ed8;font-weight:700">Đã phản hồi: ${c.replied || 0}</span> · <span style="color:#15803d;font-weight:700">Đã sửa: ${c.resolved || 0}</span>`;
    }

    const list = adminQuizState.reports || [];
    if (!list.length) {
      listEl.innerHTML = '<div style="padding:28px;text-align:center;color:var(--muted)">Chưa có báo cáo câu sai nào trong bộ lọc này.</div>';
      return;
    }

    const letters = ['A', 'B', 'C', 'D'];
    listEl.innerHTML = list.map(r => {
      const q = r.question;
      const correctAnswerText = q && Array.isArray(q.options) && q.options[q.correct_index] !== undefined
        ? `${letters[q.correct_index]}: ${q.options[q.correct_index]}`
        : '';

      return `
        <div class="quiz-report-card status-${aEscape(r.status || 'open')}">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="rb-sec-pill">${aEscape(r.question_code || 'CÂU HỎI')}</span>
              <span class="rb-src-pill">${aEscape(r.category_tag || 'Mâu thuẫn luật')}</span>
              <span style="font-size:12.5px;font-weight:700;color:var(--text)">👤 ${aEscape(r.reporter_name || r.reporter_mssv)} (${aEscape(r.reporter_mssv)})</span>
              <span style="font-size:11.5px;color:var(--muted)">· ${fmtDateVN(r.created_at)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              ${formatAdminReportStatus(r.status)}
              ${q ? `<button type="button" class="btn btn-secondary btn-sm" onclick="openQuizQuestionModal('${aEscape(q.id)}')">✏️ Sửa câu hỏi này</button>` : ''}
            </div>
          </div>

          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;font-size:12.5px;line-height:1.5">
            <div style="font-weight:800;color:#0f172a">${aEscape(q?.question_text || r.question_snapshot || '(Câu hỏi đã xóa)')}</div>
            ${correctAnswerText ? `<div style="margin-top:4px;color:#15803d"><b>✓ Đáp án đúng hiện tại:</b> ${aEscape(correctAnswerText)}</div>` : ''}
            ${q?.rule_reference ? `<div style="margin-top:2px;color:#475569"><b>📖 Trích dẫn:</b> ${aEscape(q.rule_reference)}</div>` : ''}
          </div>

          <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:10px 12px;font-size:13px;color:#7f1d1d">
            <b>🚩 Lý do người làm báo cáo:</b> ${aEscape(r.reason)}
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;padding-top:4px">
            <label style="font-size:12px;font-weight:800;color:var(--muted)">💬 Phản hồi của Admin (người báo cáo sẽ thấy ngay trong mục Báo cáo của tôi):</label>
            <textarea id="adminReportReply_${aEscape(r.id)}" class="quiz-report-textarea" style="min-height:68px;font-size:13px" placeholder="Nhập phản hồi giải thích luật hoặc xác nhận đã sửa câu hỏi...">${aEscape(r.admin_reply || '')}</textarea>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:flex-end">
              <select id="adminReportStatus_${aEscape(r.id)}" style="padding:7px 10px;border:1px solid var(--border-strong);border-radius:8px;font-size:12.5px;font-weight:700;background:var(--surface);color:var(--text)">
                <option value="replied" ${r.status === 'replied' || r.status === 'open' ? 'selected' : ''}>💬 Đã phản hồi</option>
                <option value="resolved" ${r.status === 'resolved' ? 'selected' : ''}>✅ Đã sửa câu hỏi / Hoàn tất</option>
                <option value="dismissed" ${r.status === 'dismissed' ? 'selected' : ''}>ℹ️ Đã giải đáp / Giữ nguyên câu</option>
                <option value="open" ${r.status === 'open' ? '' : ''}>⏳ Đặt lại Chờ xử lý</option>
              </select>
              <button type="button" class="btn btn-primary btn-sm" onclick="submitAdminQuizReportReply('${aEscape(r.id)}')">💾 Lưu phản hồi</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  async function submitAdminQuizReportReply(reportId) {
    const replyEl = document.getElementById(`adminReportReply_${reportId}`);
    const statusEl = document.getElementById(`adminReportStatus_${reportId}`);
    if (!replyEl || !statusEl) return;

    const reply = replyEl.value.trim();
    const status = statusEl.value || 'replied';
    try {
      const { data, error } = await supabase.rpc('admin_reply_quiz_report', {
        p_report_id: reportId,
        p_reply: reply,
        p_status: status
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không lưu được phản hồi.');
      aToast('Đã lưu phản hồi', 'Phản hồi đã được gửi tới người báo cáo.', 'success');
      await loadAdminQuizReports(false);
    } catch (err) {
      aToast('Lỗi lưu phản hồi', err.message || 'Thao tác thất bại.', 'error');
    }
  }

  window.initAdminQuizView = initAdminQuizView;
  window.switchAdminQuizTab = switchAdminQuizTab;
  window.loadAdminQuizReports = loadAdminQuizReports;
  window.filterAdminQuizReports = filterAdminQuizReports;
  window.submitAdminQuizReportReply = submitAdminQuizReportReply;
  window.onAdminQuizRoundChanged = onAdminQuizRoundChanged;
  window.filterAdminQuizResults = filterAdminQuizResults;
  window.exportAdminQuizRoundExcel = exportAdminQuizRoundExcel;
  window.loadAdminQuizHistory = loadAdminQuizHistory;
  window.filterAdminQuizHistory = filterAdminQuizHistory;
  window.jumpToQuizRoundResults = jumpToQuizRoundResults;
  window.deleteCurrentQuizRound = deleteCurrentQuizRound;
  window.deleteAdminQuizRound = deleteAdminQuizRound;
  window.deleteAdminQuizAttempt = deleteAdminQuizAttempt;
  window.filterAdminQuizBank = filterAdminQuizBank;
  window.onQuizRoundScopeChanged = onQuizRoundScopeChanged;
  window.renderQuizRoundTargetList = renderQuizRoundTargetList;
  window.toggleQuizRoundTarget = toggleQuizRoundTarget;
  window.selectAllQuizRoundTargets = selectAllQuizRoundTargets;
  window.openOpenQuizRoundModal = openOpenQuizRoundModal;
  window.closeOpenQuizRoundModal = closeOpenQuizRoundModal;
  window.submitOpenQuizRound = submitOpenQuizRound;
  window.toggleCurrentQuizRound = toggleCurrentQuizRound;
  window.openQuizQuestionModal = openQuizQuestionModal;
  window.closeQuizQuestionModal = closeQuizQuestionModal;
  window.saveAdminQuizQuestion = saveAdminQuizQuestion;
  window.deleteAdminQuizQuestion = deleteAdminQuizQuestion;
  window.openQuizImportModal = openQuizImportModal;
  window.closeQuizImportModal = closeQuizImportModal;
  window.submitQuizJsonImport = submitQuizJsonImport;
  window.openAdminQuizReview = openAdminQuizReview;
  window.closeAdminQuizReviewModal = closeAdminQuizReviewModal;
})();
