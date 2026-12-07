/* =====================================================================
   LH-NaviX Admin — admin.quiz.js
   Quản lý đợt kiểm tra Luật ABU Robocon 2027 (2 đợt/tuần + mở đợt thủ công),
   xem kết quả từng thành viên và quản lý ngân hàng câu hỏi.
   ===================================================================== */

(function () {
  const adminQuizState = {
    tab: 'results', // 'results' | 'bank'
    selectedRoundId: null,
    rounds: [],
    results: [],
    questions: [],
    resultFilter: 'all',
    resultSearch: '',
    bankCategory: 'all',
    bankSearch: ''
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
    if (typeof toast === 'function') {
      toast(title, text, type || 'info');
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

      renderAdminQuizDashboard();
    } catch (err) {
      aToast('Lỗi tải Quiz Robocon', err.message || 'Không thể tải dữ liệu.', 'error');
    }
  }

  function switchAdminQuizTab(tabName) {
    adminQuizState.tab = tabName === 'bank' ? 'bank' : 'results';
    const tabRes = document.getElementById('quizTabResultsBtn');
    const tabBank = document.getElementById('quizTabBankBtn');
    const panelRes = document.getElementById('quizResultsPanel');
    const panelBank = document.getElementById('quizBankPanel');

    if (tabRes) tabRes.className = adminQuizState.tab === 'results' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
    if (tabBank) tabBank.className = adminQuizState.tab === 'bank' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
    if (panelRes) panelRes.style.display = adminQuizState.tab === 'results' ? 'block' : 'none';
    if (panelBank) panelBank.style.display = adminQuizState.tab === 'bank' ? 'block' : 'none';
  }

  function renderAdminQuizDashboard() {
    switchAdminQuizTab(adminQuizState.tab);
    renderRoundSelectorAndStatus();
    renderQuizResultsTable();
    renderQuizBankTable();
  }

  function renderRoundSelectorAndStatus() {
    const sel = document.getElementById('quizRoundSelect');
    const infoEl = document.getElementById('quizRoundMetaInfo');
    const toggleBtn = document.getElementById('btnToggleQuizRound');
    if (!sel) return;

    const rounds = adminQuizState.rounds;
    sel.innerHTML = rounds.length
      ? rounds.map(r => {
          const modeTag = r.mode === 'manual' ? '[Mở thêm]' : '[Tuần]';
          const openTag = r.is_open ? '🟢' : '🔒';
          return `<option value="${aEscape(r.id)}" ${r.id === adminQuizState.selectedRoundId ? 'selected' : ''}>${openTag} ${modeTag} ${aEscape(r.title)}</option>`;
        }).join('')
      : '<option value="">Chưa có đợt kiểm tra</option>';

    const current = rounds.find(r => r.id === adminQuizState.selectedRoundId);
    if (current) {
      if (infoEl) {
        infoEl.innerHTML = `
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
    } else {
      if (infoEl) infoEl.textContent = 'Chưa có đợt kiểm tra nào.';
      if (toggleBtn) toggleBtn.style.display = 'none';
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
    const passCount = finished.filter(r => Number(r.percentage || 0) >= 70).length;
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
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--muted)">Không có thành viên phù hợp bộ lọc.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map((r, i) => {
      let statusBadge = '<span class="badge" style="background:#f1f5f9;color:#475569">Chưa làm</span>';
      if (r.status === 'in_progress') {
        statusBadge = '<span class="badge" style="background:#fef3c7;color:#b45309">Đang làm dở</span>';
      } else if (r.status === 'submitted' || r.status === 'expired') {
        const pct = Number(r.percentage || 0);
        const bg = pct >= 70 ? '#dcfce7' : '#fee2e2';
        const col = pct >= 70 ? '#15803d' : '#b91c1c';
        statusBadge = `<span class="badge" style="background:${bg};color:${col}">${r.status === 'expired' ? 'Hết giờ' : 'Đã nộp'} (${pct}%)</span>`;
      }

      const scoreText = r.attempt_id && r.total_questions > 0
        ? `<b>${r.score}/${r.total_questions}</b>`
        : '—';
      const actionBtn = r.attempt_id && (r.status === 'submitted' || r.status === 'expired')
        ? `<button type="button" class="btn btn-secondary btn-sm" onclick="openAdminQuizReview('${aEscape(r.attempt_id)}')">Xem bài</button>`
        : '<span style="color:var(--muted);font-size:12px">—</span>';

      return `
        <tr>
          <td style="text-align:center">${i + 1}</td>
          <td><code>${aEscape(r.mssv)}</code></td>
          <td style="font-weight:700">${aEscape(r.name)}</td>
          <td style="text-align:center">${statusBadge}</td>
          <td style="text-align:center">${scoreText}</td>
          <td style="text-align:center">${fmtDateVN(r.submitted_at || r.started_at)}</td>
          <td style="text-align:center">${actionBtn}</td>
        </tr>
      `;
    }).join('');
  }

  function filterAdminQuizResults() {
    adminQuizState.resultSearch = document.getElementById('quizResultSearch')?.value || '';
    adminQuizState.resultFilter = document.getElementById('quizResultFilter')?.value || 'all';
    renderQuizResultsTable();
  }

  function renderQuizBankTable() {
    const questions = adminQuizState.questions || [];
    const activeCount = questions.filter(q => q.is_active).length;
    const countLabel = document.getElementById('quizBankCountLabel');
    if (countLabel) countLabel.textContent = `${activeCount}/${questions.length} câu đang bật`;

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
      return `
        <tr style="${q.is_active ? '' : 'opacity:0.55'}">
          <td><code>${aEscape(q.code)}</code></td>
          <td><span class="badge" style="background:var(--surface-2);color:var(--text)">${aEscape(q.category)}</span></td>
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

  function openOpenQuizRoundModal() {
    const m = document.getElementById('quizOpenRoundModal');
    const titleEl = document.getElementById('quizNewRoundTitle');
    if (titleEl) titleEl.value = '';
    if (m) m.classList.add('show');
  }

  function closeOpenQuizRoundModal() {
    document.getElementById('quizOpenRoundModal')?.classList.remove('show');
  }

  async function submitOpenQuizRound() {
    const title = document.getElementById('quizNewRoundTitle')?.value || '';
    const qcount = parseInt(document.getElementById('quizNewRoundCount')?.value || '10', 10);
    const dur = parseInt(document.getElementById('quizNewRoundDuration')?.value || '10', 10);
    const hours = parseInt(document.getElementById('quizNewRoundHours')?.value || '48', 10);

    try {
      const { data, error } = await supabase.rpc('admin_open_quiz_round', {
        p_title: title,
        p_question_count: qcount,
        p_duration_minutes: dur,
        p_hours_open: hours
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
    document.getElementById('quizQExpInput').value = q ? (q.explanation || '') : '';
    document.getElementById('quizQActiveInput').checked = q ? Boolean(q.is_active) : true;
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
    const explanation = document.getElementById('quizQExpInput').value.trim();
    const isActive = document.getElementById('quizQActiveInput').checked;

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
        p_is_active: isActive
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
        return `
          <div style="padding:10px 12px;border:1px solid var(--border);border-left:4px solid ${item.is_correct ? 'var(--ok)' : 'var(--err)'};border-radius:8px;margin-bottom:8px;background:var(--surface)">
            <div style="font-size:12px;font-weight:700;color:var(--muted);display:flex;justify-content:space-between">
              <span>Câu ${idx + 1} · ${item.is_correct ? '✅ Đúng' : '❌ Sai'}</span>
              <span>${aEscape(item.rule_reference || '')}</span>
            </div>
            <div style="font-size:13px;font-weight:700;margin:4px 0">${aEscape(item.question_text)}</div>
            <div style="font-size:12px;color:${item.is_correct ? '#15803d' : '#b91c1c'}">Sinh viên chọn: <b>${aEscape(chosenTxt)}</b></div>
            ${!item.is_correct ? `<div style="font-size:12px;color:#15803d">Đáp án đúng: <b>${aEscape(correctTxt)}</b></div>` : ''}
          </div>
        `;
      }).join('');

      body.innerHTML = `
        <div style="padding:10px 12px;background:var(--surface-2);border-radius:10px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <div style="font-weight:800;font-size:14px">${aEscape(data.student_name)} (${aEscape(data.mssv)})</div>
            <div style="font-size:12px;color:var(--muted)">${aEscape(data.round_title)}</div>
          </div>
          <div style="font-size:18px;font-weight:800;color:var(--primary)">${data.score}/${data.total_questions} (${data.percentage}%)</div>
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

  window.initAdminQuizView = initAdminQuizView;
  window.switchAdminQuizTab = switchAdminQuizTab;
  window.onAdminQuizRoundChanged = onAdminQuizRoundChanged;
  window.filterAdminQuizResults = filterAdminQuizResults;
  window.filterAdminQuizBank = filterAdminQuizBank;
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
