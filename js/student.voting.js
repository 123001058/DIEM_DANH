/* =====================================================================
   LH-NaviX Student — student.voting.js
   Bầu chọn thành viên ra sân thi đấu (1 người bầu 1 người, được tự bầu
   cho bản thân, bầu kín) & xem kết quả công bố Top 8 + Chuyên cần nhất.
   ===================================================================== */

(function () {
  const voteState = {
    rootId: 'studentVotingRoot',
    onVoted: null,
    overview: null,
    searchByRound: {},
    selectedByRound: {},
    submitting: false
  };

  function vEscape(str) {
    if (typeof escapeHtml === 'function') return escapeHtml(str);
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function vFmtDate(iso) {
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

  function vFmtVnd(val) {
    const n = Number(val || 0);
    return n.toLocaleString('vi-VN') + 'đ';
  }

  function updateVotingNavBadge(rounds) {
    const badge = document.getElementById('snavVotingBadge');
    if (!badge) return;
    const pendingCount = (rounds || []).filter(r => r.is_accepting_votes && !r.my_vote).length;
    if (pendingCount > 0) {
      badge.textContent = String(pendingCount);
      badge.style.display = 'inline-block';
    } else {
      badge.style.display = 'none';
    }
  }

  async function initStudentVotingView(arg) {
    let silent = false;
    if (typeof arg === 'boolean') {
      silent = arg;
    } else if (arg && typeof arg === 'object') {
      if (arg.rootId) voteState.rootId = arg.rootId;
      if (typeof arg.onVoted === 'function') voteState.onVoted = arg.onVoted;
      if (arg.silent) silent = true;
    } else {
      voteState.rootId = 'studentVotingRoot';
    }

    const root = document.getElementById(voteState.rootId);
    if (!silent && root) {
      root.innerHTML = '<div class="history-empty">Đang tải thông tin bầu chọn...</div>';
    }
    try {
      const { data, error } = await supabase.rpc('get_student_voting_overview');
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không tải được dữ liệu bầu chọn.');

      voteState.overview = data;
      for (const r of (data.rounds || [])) {
        if (!voteState.selectedByRound[r.id]) {
          const prev = Array.isArray(r.my_votes) ? r.my_votes.map(v => v.candidate_mssv) : (r.my_vote ? [r.my_vote.candidate_mssv] : []);
          voteState.selectedByRound[r.id] = new Set(prev);
        }
      }
      updateVotingNavBadge(data.rounds || []);
      if (!silent) renderStudentVoting();
    } catch (err) {
      if (!silent && root) {
        root.innerHTML = `<div class="history-empty" style="color:var(--err)">Lỗi: ${vEscape(err.message || 'Không kết nối được máy chủ.')}</div>`;
      }
    }
  }

  function renderPublishedSection(r) {
    const lb = Array.isArray(r.leaderboard) ? r.leaderboard : [];
    const hasTie = lb.some(x => x.is_tie_at_cutoff);

    const rowsHtml = lb.length
      ? lb.map(item => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;background:${item.is_top_n ? 'rgba(22,163,74,0.06)' : 'var(--surface)'};border:1px solid ${item.is_tie_at_cutoff ? '#f59e0b' : (item.is_top_n ? '#86efac' : 'var(--border)')};">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;">
              <span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:999px;font-size:12px;font-weight:800;background:${item.is_top_n ? (item.rank <= 3 ? '#fef3c7' : '#dcfce7') : '#f1f5f9'};color:${item.is_top_n ? (item.rank <= 3 ? '#b45309' : '#15803d') : '#64748b'};flex:none;">#${item.rank}</span>
              <div style="min-width:0;">
                <div style="font-weight:800;font-size:13.5px;color:var(--text);">${vEscape(item.name)}${item.is_top_n ? ' <span style="font-size:11px;color:#15803d;font-weight:800;">🏆 Top ' + Number(r.top_n) + '</span>' : ''}</div>
                <div style="font-size:11.5px;color:var(--muted);"><code>${vEscape(item.mssv)}</code></div>
              </div>
            </div>
            <span style="font-size:13px;font-weight:800;color:${item.is_top_n ? '#15803d' : '#475569'};background:${item.is_top_n ? '#dcfce7' : '#f1f5f9'};padding:4px 10px;border-radius:999px;white-space:nowrap;">${item.vote_count} phiếu</span>
          </div>
        `).join('')
      : '<div style="font-size:12.5px;color:var(--muted);">Chưa có phiếu bầu nào.</div>';

    return `
      <div style="margin-top:14px;padding:14px;border-radius:12px;background:var(--surface-2, #f8fafc);border:1px solid var(--border);">
        <div style="font-size:13px;font-weight:800;color:var(--primary);margin-bottom:10px;">🏆 KẾT QUẢ BẦU CHỌN — LẤY TOP ${Number(r.top_n)} PHIẾU CAO NHẤT</div>
        ${hasTie ? '<div style="margin-bottom:8px;padding:8px 10px;border-radius:8px;background:#fef3c7;color:#92400e;font-size:12px;font-weight:700;">⚠️ Có tình huống hòa phiếu ngay mốc Top ' + Number(r.top_n) + ' — Admin sẽ quyết định.</div>' : ''}
        <div style="display:grid;gap:8px;">${rowsHtml}</div>
      </div>
    `;
  }

  function renderStudentVoting() {
    const root = document.getElementById(voteState.rootId);
    if (!root) return;
    const data = voteState.overview;
    if (!data) {
      root.innerHTML = '<div class="history-empty">Chưa có dữ liệu bầu chọn.</div>';
      return;
    }

    const rounds = data.rounds || [];
    const candidates = data.candidates || [];
    const myMssv = data.mssv || '';

    if (!rounds.length) {
      root.innerHTML = `
        <div class="card" style="padding:28px 20px;text-align:center;">
          <div style="font-size:34px;margin-bottom:8px;">🗳️</div>
          <div style="font-size:16px;font-weight:800;color:var(--text);margin-bottom:4px;">Hiện chưa có đợt bầu chọn nào đang mở</div>
          <div style="font-size:13px;color:var(--muted);">Khi Admin mở đợt bầu chọn thành viên ra sân thi đấu, bạn sẽ thấy ngay tại đây.</div>
        </div>
      `;
      return;
    }

    root.innerHTML = rounds.map(r => {
      const searchVal = (voteState.searchByRound[r.id] || '').trim().toLowerCase();
      const maxChoices = Math.max(1, Number(r.max_choices || 10));
      if (!(voteState.selectedByRound[r.id] instanceof Set)) {
        const initArr = Array.isArray(r.my_votes) ? r.my_votes.map(v => v.candidate_mssv) : [];
        voteState.selectedByRound[r.id] = new Set(initArr);
      }
      const selectedSet = voteState.selectedByRound[r.id];
      const roundCandidates = Array.isArray(r.candidates) && r.candidates.length ? r.candidates : candidates;
      const allEligibleCandidates = roundCandidates.filter(c => r.allow_self_vote || c.mssv !== myMssv);
      const requiredChoices = allEligibleCandidates.length > 0 ? Math.min(maxChoices, allEligibleCandidates.length) : maxChoices;
      const eligibleCandidates = allEligibleCandidates.filter(c => {
        if (searchVal) {
          return `${c.name} ${c.mssv}`.toLowerCase().includes(searchVal);
        }
        return true;
      });
      const myVotesList = Array.isArray(r.my_votes) ? r.my_votes : [];
      const hasVoted = myVotesList.length > 0;
      const isExact = selectedSet.size === requiredChoices;
      const remaining = Math.max(0, requiredChoices - selectedSet.size);
      const submitBtnLabel = isExact
        ? (hasVoted ? '✏️ Cập nhật phiếu bầu' : '🗳️ Xác nhận gửi phiếu bầu')
        : `Chọn thêm ${remaining} người (${selectedSet.size}/${requiredChoices})`;

      const statusBadge = r.is_accepting_votes
        ? '<span style="padding:3px 10px;border-radius:999px;background:#dcfce7;color:#15803d;font-size:11.5px;font-weight:800;">🟢 Đang mở bầu chọn</span>'
        : (r.is_published
          ? '<span style="padding:3px 10px;border-radius:999px;background:#dbeafe;color:#1d4ed8;font-size:11.5px;font-weight:800;">📢 Đã công bố kết quả</span>'
          : '<span style="padding:3px 10px;border-radius:999px;background:#f1f5f9;color:#475569;font-size:11.5px;font-weight:800;">🔒 Đã đóng (chờ công bố)</span>');

      const myVoteBanner = hasVoted
        ? `<div style="margin:10px 0;padding:10px 12px;border-radius:10px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;font-size:13px;font-weight:700;">
             ✅ Bạn đã bầu chọn <b>${myVotesList.length}/${requiredChoices} người</b>: ${myVotesList.map(v => vEscape(v.candidate_name)).join(', ')}
             ${r.is_accepting_votes ? '<span style="font-weight:500;color:#047857;"> · Có thể chỉnh lại trước khi đóng đợt.</span>' : ''}
           </div>`
        : (r.is_accepting_votes
          ? `<div style="margin:10px 0;padding:10px 12px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe;color:#1e40af;font-size:12.5px;font-weight:600;">
               🗳️ Bầu kín ẩn danh — mỗi thành viên <b>bắt buộc chọn đủ ${requiredChoices} người</b>${r.allow_self_vote ? ' (được phép tự bầu cho bản thân)' : ''}. Kết quả lấy <b>Top ${Number(r.top_n)}</b> phiếu cao nhất.
             </div>`
          : '');

      const votingFormHtml = r.is_accepting_votes
        ? `
          <div style="margin-top:12px;">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px;">
              <input type="text" value="${vEscape(voteState.searchByRound[r.id] || '')}" placeholder="Tìm nhanh tên hoặc MSSV (đang hiện ${eligibleCandidates.length}/${allEligibleCandidates.length} thành viên)..." oninput="onStudentVoteSearch('${vEscape(r.id)}', this.value)" style="flex:1;min-width:200px;box-sizing:border-box;padding:9px 12px;border:1px solid var(--border-strong);border-radius:10px;font-size:13px;background:var(--surface);color:var(--text);">
              <span style="padding:7px 12px;border-radius:999px;font-size:12.5px;font-weight:800;background:${isExact ? '#dcfce7' : '#fef3c7'};color:${isExact ? '#15803d' : '#b45309'};white-space:nowrap;">${isExact ? '✅ Đã chọn đủ' : 'Đã chọn'}: ${selectedSet.size}/${requiredChoices} người</span>
              <button type="button" class="btn-main btn btn-primary" onclick="submitStudentVote('${vEscape(r.id)}')" ${!isExact || voteState.submitting ? 'disabled' : ''} style="padding:9px 16px;font-size:13px;font-weight:800;white-space:nowrap;">
                ${submitBtnLabel}
              </button>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;padding:2px;">
              ${eligibleCandidates.map((c, idx) => {
                const isSel = selectedSet.has(c.mssv);
                const isMe = c.mssv === myMssv;
                const isMaxed = !isSel && selectedSet.size >= requiredChoices;
                return `
                  <label style="display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:10px;cursor:${isMaxed ? 'not-allowed' : 'pointer'};opacity:${isMaxed ? '0.6' : '1'};border:2px solid ${isSel ? 'var(--primary)' : 'var(--border)'};background:${isSel ? 'rgba(37,99,235,0.08)' : 'var(--surface)'};transition:border-color 0.15s;">
                    <input type="checkbox" value="${vEscape(c.mssv)}" ${isSel ? 'checked' : ''} onchange="toggleStudentVoteCandidate('${vEscape(r.id)}', '${vEscape(c.mssv)}', ${requiredChoices}, this)" style="accent-color:var(--primary);width:16px;height:16px;flex:none;">
                    <div style="min-width:0;flex:1;">
                      <div style="font-weight:700;font-size:13px;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${idx + 1}. ${vEscape(c.name)}${isMe ? ' <span style="font-size:10.5px;color:var(--primary);font-weight:800;">(Bạn)</span>' : ''}</div>
                      <div style="font-size:11.5px;color:var(--muted);"><code>${vEscape(c.mssv)}</code></div>
                    </div>
                  </label>
                `;
              }).join('')}
            </div>
            <div style="margin-top:12px;position:sticky;bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;background:var(--surface);padding:8px 12px;border-radius:10px;border:1px solid var(--border);box-shadow:0 4px 12px rgba(0,0,0,0.08);">
              <span style="font-size:12.5px;font-weight:700;color:${isExact ? '#15803d' : '#b45309'};">${isExact ? `✅ Đã chọn đủ ${selectedSet.size}/${requiredChoices} thành viên` : `⚠️ Cần chọn đủ ${requiredChoices} thành viên (còn thiếu ${remaining})`}</span>
              <button type="button" class="btn-main btn btn-primary" onclick="submitStudentVote('${vEscape(r.id)}')" ${!isExact || voteState.submitting ? 'disabled' : ''} style="padding:10px 18px;font-size:13.5px;font-weight:800;">
                ${submitBtnLabel}
              </button>
            </div>
          </div>
        `
        : '';

      const publishedHtml = r.is_published ? renderPublishedSection(r) : '';

      return `
        <div class="card" style="padding:18px 20px;margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
            <div>
              <h3 style="margin:0;font-size:16px;font-weight:800;color:var(--text);">${vEscape(r.title)}</h3>
              ${r.description ? `<p style="margin:4px 0 0;font-size:12.5px;color:var(--muted);">${vEscape(r.description)}</p>` : ''}
            </div>
            ${statusBadge}
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--muted);margin-top:6px;">
            <span>👥 Đã bầu: <b>${Number(r.voted_count || 0)}/${Number(r.eligible_count || 0)}</b></span>
            <span>🏆 Lấy: <b>Top ${Number(r.top_n)}</b> / <b>${roundCandidates.length} ứng viên</b></span>
            <span>⏰ Hạn chốt: <b>${vFmtDate(r.closes_at)}</b></span>
          </div>
          ${myVoteBanner}
          ${votingFormHtml}
          ${publishedHtml}
        </div>
      `;
    }).join('');
  }

  function onStudentVoteSearch(roundId, value) {
    voteState.searchByRound[roundId] = value;
    renderStudentVoting();
  }

  function toggleStudentVoteCandidate(roundId, candidateMssv, maxChoices, checkboxEl) {
    if (!(voteState.selectedByRound[roundId] instanceof Set)) {
      voteState.selectedByRound[roundId] = new Set();
    }
    const set = voteState.selectedByRound[roundId];
    const limit = Math.max(1, Number(maxChoices || 10));
    if (checkboxEl && checkboxEl.checked) {
      if (set.size >= limit) {
        checkboxEl.checked = false;
        const msg = `Bạn chỉ được chọn tối đa ${limit} người.`;
        if (typeof showToast === 'function') showToast(msg, 'warn');
        else if (typeof toast === 'function') toast('warn', 'Đã đủ số lượng', msg);
        else alert(msg);
        return;
      }
      set.add(candidateMssv);
    } else {
      set.delete(candidateMssv);
    }
    renderStudentVoting();
  }

  async function submitStudentVote(roundId) {
    const set = voteState.selectedByRound[roundId];
    const candidateMssvs = set instanceof Set ? Array.from(set) : [];
    const data = voteState.overview || {};
    const round = (data.rounds || []).find(r => r.id === roundId);
    const maxChoices = Math.max(1, Number(round?.max_choices || 10));
    const roundCandidates = Array.isArray(round?.candidates) && round.candidates.length ? round.candidates : (data.candidates || []);
    const allEligibleCount = roundCandidates.filter(c => (round?.allow_self_vote ?? true) || c.mssv !== (data.mssv || '')).length;
    const requiredChoices = allEligibleCount > 0 ? Math.min(maxChoices, allEligibleCount) : maxChoices;

    if (candidateMssvs.length !== requiredChoices) {
      const msg = `Bạn phải chọn đủ ${requiredChoices} thành viên trước khi xác nhận (hiện mới chọn ${candidateMssvs.length}/${requiredChoices}).`;
      if (typeof showToast === 'function') showToast(msg, 'warn');
      else if (typeof toast === 'function') toast('warn', 'Chưa chọn đủ số lượng', msg);
      else alert(msg);
      return;
    }
    voteState.submitting = true;
    renderStudentVoting();
    try {
      const { data, error } = await supabase.rpc('student_cast_team_votes', {
        p_round_id: roundId,
        p_candidate_mssvs: candidateMssvs,
        p_note: ''
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không gửi được phiếu bầu.');
      if (typeof showToast === 'function') showToast(data.message || 'Đã gửi phiếu bầu thành công!', 'ok');
      else if (typeof toast === 'function') toast('ok', 'Đã gửi phiếu bầu', data.message || 'Thành công!');
      else alert(data.message || 'Đã gửi phiếu bầu thành công!');
      delete voteState.selectedByRound[roundId];
      await initStudentVotingView({ rootId: voteState.rootId, onVoted: voteState.onVoted });
      if (typeof voteState.onVoted === 'function') voteState.onVoted();
    } catch (err) {
      if (typeof showToast === 'function') showToast(err.message || 'Lỗi gửi phiếu bầu.', 'err');
      else if (typeof toast === 'function') toast('err', 'Lỗi gửi phiếu bầu', err.message || 'Thất bại.');
      else alert(err.message || 'Lỗi gửi phiếu bầu.');
    } finally {
      voteState.submitting = false;
      renderStudentVoting();
    }
  }

  window.initStudentVotingView = initStudentVotingView;
  window.onStudentVoteSearch = onStudentVoteSearch;
  window.toggleStudentVoteCandidate = toggleStudentVoteCandidate;
  window.submitStudentVote = submitStudentVote;
})();
