/* =====================================================================
   LH-NaviX Student — student.quiz.js
   Kiểm tra Luật ABU Robocon 2027 (các đợt Admin mở theo nhu cầu)
   Random câu hỏi & đáp án hoàn toàn ở server-side (Supabase RPC).
   ===================================================================== */

(function () {
  const quizState = {
    rootId: 'studentQuizRoot',
    onSubmitted: null,
    overview: null,
    activeAttempt: null, // { attempt_id, round_title, questions, answers, expires_at, ... }
    currentIndex: 0,
    timerId: null,
    saveTimerId: null,
    submitting: false,
    reviewData: null,
    serverOffsetMs: 0
  };

  function notifyQuizError(msg) {
    if (typeof showResult === 'function') {
      showResult('error', qEscape(msg));
    } else if (typeof toast === 'function') {
      toast('Lỗi kiểm tra luật', msg, 'error');
    } else {
      alert(msg);
    }
  }

  function safeQuizImageUrl(url) {
    const u = String(url ?? '').trim();
    if (!u) return '';
    if (/^images\/[a-zA-Z0-9_.\-/]+$/i.test(u) || /^https:\/\/[^\s"'<>]+$/i.test(u)) {
      return u;
    }
    return '';
  }

  function renderQuizImageBlock(url, compact) {
    const safe = safeQuizImageUrl(url);
    if (!safe) return '';
    const esc = qEscape(safe);
    return `
      <div class="quiz-question-img-wrap ${compact ? 'compact' : ''}">
        <img src="${esc}" alt="Sơ đồ sân ABU Robocon 2027" class="quiz-question-img" loading="lazy" onclick="openQuizImageLightbox('${esc}')">
        <div class="quiz-question-img-hint">🔍 Bấm vào sơ đồ để phóng to</div>
      </div>
    `;
  }

  function openQuizImageLightbox(url) {
    const safe = safeQuizImageUrl(url);
    if (!safe) return;
    let overlay = document.getElementById('quizImageLightbox');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'quizImageLightbox';
      overlay.className = 'quiz-img-lightbox';
      overlay.onclick = (e) => {
        if (e.target === overlay || e.target.classList.contains('quiz-img-lightbox-close')) {
          closeQuizImageLightbox();
        }
      };
      overlay.innerHTML = `
        <button type="button" class="quiz-img-lightbox-close" aria-label="Đóng ảnh">×</button>
        <img id="quizImageLightboxImg" src="" alt="Sơ đồ sân ABU Robocon 2027 phóng to">
      `;
      document.body.appendChild(overlay);
    }
    const imgEl = document.getElementById('quizImageLightboxImg');
    if (imgEl) imgEl.src = safe;
    overlay.classList.add('show');
  }

  function closeQuizImageLightbox() {
    document.getElementById('quizImageLightbox')?.classList.remove('show');
  }

  function qEscape(str) {
    if (typeof escapeHtml === 'function') return escapeHtml(str);
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateTimeVN(isoStr) {
    if (!isoStr) return '—';
    try {
      return new Date(isoStr).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return String(isoStr);
    }
  }

  function formatCountdown(sec) {
    const s = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function stopQuizTimers() {
    if (quizState.timerId) {
      clearInterval(quizState.timerId);
      quizState.timerId = null;
    }
    if (quizState.saveTimerId) {
      clearTimeout(quizState.saveTimerId);
      quizState.saveTimerId = null;
    }
  }

  function getRoot() {
    return document.getElementById(quizState.rootId || 'studentQuizRoot');
  }

  function updateQuizNavBadge(rounds) {
    const pendingCount = (rounds || []).filter(r => !r.attempt || r.attempt.status === 'in_progress').length;
    const badge = document.getElementById('snavQuizBadge');
    if (badge) {
      badge.textContent = pendingCount;
      badge.style.display = pendingCount > 0 ? 'inline-flex' : 'none';
    }
  }

  async function initStudentQuizView(options) {
    if (options && typeof options === 'object') {
      if (options.rootId) quizState.rootId = options.rootId;
      if (typeof options.onSubmitted === 'function') quizState.onSubmitted = options.onSubmitted;
    }
    const root = getRoot();
    if (!root) return;

    if (quizState.activeAttempt) {
      renderActiveQuiz();
      return;
    }
    if (quizState.reviewData) {
      renderQuizReview(quizState.reviewData);
      return;
    }

    root.innerHTML = '<div class="history-empty">Đang tải thông tin kiểm tra luật Robocon...</div>';
    try {
      const { data, error } = await supabase.rpc('get_student_quiz_overview');
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không tải được dữ liệu kiểm tra.');

      quizState.overview = data;
      if (data.server_now) {
        quizState.serverOffsetMs = new Date(data.server_now).getTime() - Date.now();
      }
      updateQuizNavBadge(data.rounds || []);
      renderQuizOverview();
    } catch (err) {
      root.innerHTML = `<div class="history-empty" style="color:var(--err)">Lỗi: ${qEscape(err.message || 'Không thể kết nối máy chủ.')}</div>`;
    }
  }

  function renderQuizOverview() {
    const root = getRoot();
    if (!root) return;
    const data = quizState.overview || {};
    const rounds = data.rounds || [];
    const history = data.history || [];
    const activeBankCount = Number(data.active_question_count || 0);

    const roundsHtml = rounds.length
      ? rounds.map(r => {
          const att = r.attempt;
          const modeLabel = r.mode === 'manual' ? '🔥 Đợt kiểm tra' : '📁 Đợt lưu trữ';
          const modeClass = r.mode === 'manual' ? 'quiz-badge-manual' : 'quiz-badge-auto';
          const catLabel = r.category_filter ? r.category_filter : 'Tất cả chủ đề';

          let statusHtml = '';
          let actionHtml = '';

          if (!att) {
            statusHtml = `<span class="quiz-chip quiz-chip-open">Chưa làm</span>`;
            actionHtml = `<button type="button" class="btn-main quiz-btn-start" onclick="startOrResumeQuiz('${qEscape(r.id)}')">🚀 Bắt đầu làm bài (${Number(r.question_count)} câu · ${Number(r.duration_minutes)} phút)</button>`;
          } else if (att.status === 'in_progress') {
            statusHtml = `<span class="quiz-chip quiz-chip-warn">Đang làm dở</span>`;
            actionHtml = `<button type="button" class="btn-main quiz-btn-start" onclick="startOrResumeQuiz('${qEscape(r.id)}')">▶ Tiếp tục làm bài</button>`;
          } else {
            const pct = att.total_questions > 0 ? Math.round((att.score * 100) / att.total_questions) : 0;
            const passCls = pct >= 70 ? 'quiz-chip-ok' : 'quiz-chip-warn';
            statusHtml = `<span class="quiz-chip ${passCls}">Đã xong: ${att.score}/${att.total_questions} (${pct}%)</span>`;
            actionHtml = `<button type="button" class="quiz-btn-outline" onclick="openQuizReviewById('${qEscape(att.id)}')">📖 Xem lại bài &amp; Giải thích</button>`;
          }

          return `
            <div class="quiz-round-card">
              <div class="quiz-round-top">
                <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                  <span class="quiz-badge ${modeClass}">${modeLabel}</span>
                  <span class="quiz-badge" style="background:#e0f2fe;color:#0369a1">🏷️ ${qEscape(catLabel)}</span>
                </div>
                ${statusHtml}
              </div>
              <div class="quiz-round-title">${qEscape(r.title)}</div>
              <div class="quiz-round-meta">
                <span>⏱ ${Number(r.duration_minutes)} phút · ${Number(r.question_count)} câu ngẫu nhiên</span>
                <span>Mở đến: ${formatDateTimeVN(r.closes_at)}</span>
              </div>
              <div class="quiz-round-actions">${actionHtml}</div>
            </div>
          `;
        }).join('')
      : '<div class="history-empty">Hiện chưa có đợt kiểm tra nào đang mở. Admin sẽ mở đợt mới khi có lịch kiểm tra.</div>';

    const historyHtml = history.length
      ? history.map(h => {
          const pct = Number(h.percentage || 0);
          const chipCls = h.status === 'in_progress'
            ? 'quiz-chip-warn'
            : (pct >= 70 ? 'quiz-chip-ok' : 'quiz-chip-bad');
          const statusLabel = h.status === 'in_progress'
            ? 'Đang làm'
            : `${h.score}/${h.total_questions} (${pct}%)`;
          const actionBtn = h.status === 'in_progress'
            ? `<button type="button" class="quiz-link-btn" onclick="startOrResumeQuiz('${qEscape(h.round_id)}')">Làm tiếp →</button>`
            : `<button type="button" class="quiz-link-btn" onclick="openQuizReviewById('${qEscape(h.attempt_id)}')">Xem đáp án</button>`;

          return `
            <div class="quiz-history-item">
              <div style="min-width:0;flex:1">
                <div class="quiz-history-title">${qEscape(h.round_title)}</div>
                <div class="quiz-history-date">${formatDateTimeVN(h.submitted_at || h.started_at)}</div>
              </div>
              <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
                <span class="quiz-chip ${chipCls}">${statusLabel}</span>
                ${actionBtn}
              </div>
            </div>
          `;
        }).join('')
      : '<div class="history-empty">Bạn chưa hoàn thành bài kiểm tra luật nào.</div>';

    root.innerHTML = `
      <div class="quiz-header-box">
        <div>
          <div style="font-size:15px;font-weight:800;color:var(--text);display:flex;align-items:center;gap:6px">
            🧠 Kiểm tra Luật ABU Robocon 2027
          </div>
          <div style="font-size:12px;color:var(--muted);margin-top:3px">
            Admin mở các đợt kiểm tra theo nhu cầu (toàn bộ luật hoặc theo từng chủ đề).
            Câu hỏi &amp; thứ tự đáp án A/B/C/D xáo trộn ngẫu nhiên theo từng lượt.
          </div>
        </div>
        <div class="quiz-bank-pill">📚 ${activeBankCount} câu hỏi (V1.1)</div>
      </div>

      <div class="quiz-section-label">Đợt kiểm tra đang mở</div>
      <div class="quiz-rounds-list">${roundsHtml}</div>

      <div class="quiz-section-label" style="margin-top:18px">Lịch sử làm bài gần đây</div>
      <div class="quiz-history-list">${historyHtml}</div>
    `;
  }

  async function startOrResumeQuiz(roundId) {
    const root = getRoot();
    if (!root) return;

    root.innerHTML = '<div class="history-empty">Đang khởi tạo đề ngẫu nhiên từ máy chủ...</div>';
    try {
      const { data, error } = await supabase.rpc('start_robocon_quiz_attempt', {
        p_round_id: roundId
      });
      if (error) throw error;

      if (!data?.ok) {
        if ((data?.already_submitted || data?.expired) && data?.attempt_id) {
          await openQuizReviewById(data.attempt_id);
          return;
        }
        throw new Error(data?.message || 'Không thể mở bài kiểm tra.');
      }

      if (data.server_now) {
        quizState.serverOffsetMs = new Date(data.server_now).getTime() - Date.now();
      }

      quizState.reviewData = null;
      quizState.activeAttempt = {
        attempt_id: data.attempt_id,
        round_id: data.round_id,
        round_title: data.round_title,
        category_filter: data.category_filter || null,
        duration_minutes: data.duration_minutes,
        expires_at: data.expires_at,
        questions: data.questions || [],
        answers: data.answers && typeof data.answers === 'object' ? { ...data.answers } : {}
      };
      quizState.currentIndex = 0;

      renderActiveQuiz();
      startCountdownTimer();
    } catch (err) {
      notifyQuizError(err.message || 'Không thể bắt đầu bài kiểm tra.');
      quizState.activeAttempt = null;
      await initStudentQuizView();
    }
  }

  function startCountdownTimer() {
    if (quizState.timerId) {
      clearInterval(quizState.timerId);
      quizState.timerId = null;
    }
    const tick = () => {
      const att = quizState.activeAttempt;
      if (!att) {
        stopQuizTimers();
        return;
      }
      const serverNow = Date.now() + quizState.serverOffsetMs;
      const remainSec = Math.ceil((new Date(att.expires_at).getTime() - serverNow) / 1000);
      const timerEl = document.getElementById('quizTimerValue');
      if (timerEl) {
        timerEl.textContent = formatCountdown(remainSec);
        timerEl.classList.toggle('urgent', remainSec <= 60);
      }
      if (remainSec <= 0 && !quizState.submitting) {
        stopQuizTimers();
        submitActiveQuiz(true);
      }
    };
    tick();
    quizState.timerId = setInterval(tick, 1000);
  }

  function renderActiveQuiz() {
    const root = getRoot();
    const att = quizState.activeAttempt;
    if (!root || !att) return;

    const questions = att.questions || [];
    if (!questions.length) {
      root.innerHTML = '<div class="history-empty">Đề thi không có câu hỏi.</div>';
      return;
    }

    const idx = Math.max(0, Math.min(quizState.currentIndex, questions.length - 1));
    quizState.currentIndex = idx;
    const q = questions[idx];
    const chosen = att.answers[q.question_id];
    const answeredCount = questions.filter(item => att.answers[item.question_id] !== undefined && att.answers[item.question_id] !== null).length;
    const letters = ['A', 'B', 'C', 'D'];

    const navDotsHtml = questions.map((item, i) => {
      const isAnswered = att.answers[item.question_id] !== undefined && att.answers[item.question_id] !== null;
      const isCurrent = i === idx;
      return `<button type="button" class="quiz-dot ${isCurrent ? 'current' : ''} ${isAnswered ? 'answered' : ''}" onclick="jumpToQuizQuestion(${i})" aria-label="Câu ${i + 1}">${i + 1}</button>`;
    }).join('');

    const optionsHtml = (q.options || []).map((optText, optIdx) => {
      const isSelected = Number(chosen) === optIdx;
      return `
        <button type="button" class="quiz-option-btn ${isSelected ? 'selected' : ''}" onclick="selectQuizOption('${qEscape(q.question_id)}', ${optIdx})">
          <span class="quiz-option-letter">${letters[optIdx] || optIdx + 1}</span>
          <span class="quiz-option-text">${qEscape(optText)}</span>
        </button>
      `;
    }).join('');

    root.innerHTML = `
      <div class="quiz-active-bar">
        <div style="min-width:0">
          <div class="quiz-active-title">${qEscape(att.round_title)}</div>
          <div class="quiz-active-progress">Đã chọn ${answeredCount}/${questions.length} câu${att.category_filter ? ` · 🏷️ ${qEscape(att.category_filter)}` : ''}</div>
        </div>
        <div class="quiz-timer-pill" id="quizTimerValue">--:--</div>
      </div>

      <div class="quiz-dots-wrap" aria-label="Danh sách câu hỏi">${navDotsHtml}</div>

      <div class="quiz-question-card">
        <div class="quiz-question-meta">
          <span>Câu ${idx + 1}/${questions.length}</span>
          <span>${qEscape(q.category || 'Luật Robocon')}</span>
        </div>
        <div class="quiz-question-text">${qEscape(q.question_text)}</div>
        ${renderQuizImageBlock(q.image_url, false)}
        <div class="quiz-options-list">${optionsHtml}</div>
      </div>

      <div class="quiz-nav-actions">
        <button type="button" class="quiz-btn-outline" ${idx === 0 ? 'disabled' : ''} onclick="jumpToQuizQuestion(${idx - 1})">← Câu trước</button>
        ${idx < questions.length - 1
          ? `<button type="button" class="btn-main" style="flex:1;padding:11px" onclick="jumpToQuizQuestion(${idx + 1})">Câu tiếp →</button>`
          : `<button type="button" class="btn-main quiz-btn-submit" id="quizSubmitBtn" onclick="submitActiveQuiz(false)">✓ Nộp bài (${answeredCount}/${questions.length})</button>`
        }
      </div>

      ${idx < questions.length - 1 ? `
        <div style="margin-top:10px">
          <button type="button" class="quiz-btn-outline" style="width:100%" id="quizSubmitBtn" onclick="submitActiveQuiz(false)">Nộp bài ngay (${answeredCount}/${questions.length} câu)</button>
        </div>
      ` : ''}
    `;
  }

  function jumpToQuizQuestion(newIdx) {
    const att = quizState.activeAttempt;
    if (!att) return;
    quizState.currentIndex = Math.max(0, Math.min(newIdx, att.questions.length - 1));
    renderActiveQuiz();
    startCountdownTimer();
  }

  function selectQuizOption(questionId, optIdx) {
    const att = quizState.activeAttempt;
    if (!att || quizState.submitting) return;

    att.answers[questionId] = optIdx;
    renderActiveQuiz();
    startCountdownTimer();

    if (quizState.saveTimerId) clearTimeout(quizState.saveTimerId);
    quizState.saveTimerId = setTimeout(async () => {
      try {
        await supabase.rpc('save_robocon_quiz_progress', {
          p_attempt_id: att.attempt_id,
          p_answers: att.answers
        });
      } catch (_) {}
    }, 450);
  }

  async function submitActiveQuiz(isAutoExpire) {
    const att = quizState.activeAttempt;
    if (!att || quizState.submitting) return;

    const total = (att.questions || []).length;
    const answered = (att.questions || []).filter(q => att.answers[q.question_id] !== undefined && att.answers[q.question_id] !== null).length;

    if (!isAutoExpire && answered < total) {
      const ok = confirm(`Bạn mới chọn ${answered}/${total} câu. Bạn có chắc muốn nộp bài ngay bây giờ không?`);
      if (!ok) return;
    }

    quizState.submitting = true;
    stopQuizTimers();
    const btn = document.getElementById('quizSubmitBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Đang chấm điểm...';
    }

    try {
      const { data, error } = await supabase.rpc('submit_robocon_quiz_attempt', {
        p_attempt_id: att.attempt_id,
        p_answers: att.answers
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Nộp bài thất bại.');

      quizState.activeAttempt = null;
      quizState.reviewData = data;
      renderQuizReview(data);
      if (typeof quizState.onSubmitted === 'function') {
        try { quizState.onSubmitted(data); } catch (_) {}
      }
    } catch (err) {
      notifyQuizError(err.message || 'Lỗi khi nộp bài.');
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Nộp bài';
      }
      if (!isAutoExpire) {
        startCountdownTimer();
      }
    } finally {
      quizState.submitting = false;
    }
  }

  async function openQuizReviewById(attemptId) {
    const root = getRoot();
    if (!root) return;
    root.innerHTML = '<div class="history-empty">Đang tải chi tiết bài làm và giải thích luật...</div>';
    try {
      const { data, error } = await supabase.rpc('get_robocon_quiz_attempt_review', {
        p_attempt_id: attemptId
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không xem được chi tiết bài làm.');

      quizState.activeAttempt = null;
      quizState.reviewData = data;
      renderQuizReview(data);
    } catch (err) {
      root.innerHTML = `<div class="history-empty" style="color:var(--err)">${qEscape(err.message)}</div>
        <button type="button" class="quiz-btn-outline" style="width:100%;margin-top:10px" onclick="backToQuizOverview()">← Quay lại danh sách đợt</button>`;
    }
  }

  function renderQuizReview(data) {
    const root = getRoot();
    if (!root || !data) return;

    const score = Number(data.score || 0);
    const total = Number(data.total_questions || 0);
    const pct = Number(data.percentage || (total > 0 ? Math.round((score * 100) / total) : 0));
    const isGood = pct >= 70;
    const letters = ['A', 'B', 'C', 'D'];
    const review = data.review || [];

    const itemsHtml = review.map((item, idx) => {
      const opts = item.options || [];
      const chosen = item.chosen_index;
      const correctIdx = item.correct_display_index;
      const isOk = Boolean(item.is_correct);

      const optsHtml = opts.map((optText, i) => {
        let cls = 'quiz-review-opt';
        let tag = '';
        if (i === correctIdx) {
          cls += ' is-correct';
          tag = '✓ Đáp án đúng';
        }
        if (chosen !== null && chosen !== undefined && i === Number(chosen) && i !== correctIdx) {
          cls += ' is-wrong';
          tag = '✕ Bạn chọn';
        } else if (chosen !== null && chosen !== undefined && i === Number(chosen) && i === correctIdx) {
          tag = '✓ Bạn chọn (Đúng)';
        }
        return `
          <div class="${cls}">
            <span class="quiz-option-letter">${letters[i] || i + 1}</span>
            <span style="flex:1">${qEscape(optText)}</span>
            ${tag ? `<span class="quiz-review-tag">${tag}</span>` : ''}
          </div>
        `;
      }).join('');

      return `
        <div class="quiz-review-card ${isOk ? 'ok' : 'bad'}">
          <div class="quiz-question-meta">
            <span>Câu ${idx + 1} · ${isOk ? '✅ Đúng' : '❌ Sai'}</span>
            <span>${qEscape(item.rule_reference || item.category || '')}</span>
          </div>
          <div class="quiz-question-text" style="font-size:13.5px;margin-bottom:10px">${qEscape(item.question_text)}</div>
          ${renderQuizImageBlock(item.image_url, true)}
          <div style="display:flex;flex-direction:column;gap:6px">${optsHtml}</div>
          ${item.explanation ? `<div class="quiz-explanation">💡 <b>Giải thích:</b> ${qEscape(item.explanation)}</div>` : ''}
        </div>
      `;
    }).join('');

    root.innerHTML = `
      <div class="quiz-score-banner ${isGood ? 'pass' : 'fail'}">
        <div style="font-size:12px;font-weight:700;opacity:0.9">${qEscape(data.round_title || 'Kết quả kiểm tra luật')}</div>
        <div class="quiz-score-big">${score} / ${total} câu đúng (${pct}%)</div>
        <div style="font-size:12px;margin-top:4px">${isGood ? '🎉 Nắm luật tốt! Tiếp tục duy trì.' : '📘 Cần xem lại các điều luật bên dưới để tránh mất điểm oan trên sân.'}</div>
      </div>

      <button type="button" class="btn-main" style="margin-bottom:14px;padding:11px" onclick="backToQuizOverview()">← Quay lại danh sách đợt kiểm tra</button>

      <div style="display:flex;flex-direction:column;gap:12px">${itemsHtml}</div>
    `;
  }

  function backToQuizOverview() {
    stopQuizTimers();
    quizState.activeAttempt = null;
    quizState.reviewData = null;
    initStudentQuizView();
  }

  window.initStudentQuizView = initStudentQuizView;
  window.startOrResumeQuiz = startOrResumeQuiz;
  window.jumpToQuizQuestion = jumpToQuizQuestion;
  window.selectQuizOption = selectQuizOption;
  window.submitActiveQuiz = submitActiveQuiz;
  window.openQuizReviewById = openQuizReviewById;
  window.backToQuizOverview = backToQuizOverview;
  window.openQuizImageLightbox = openQuizImageLightbox;
  window.closeQuizImageLightbox = closeQuizImageLightbox;
})();
