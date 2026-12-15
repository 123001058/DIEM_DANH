/* =====================================================================
   LH-NaviX Student — student.voting.js
   Bầu chọn thành viên ra sân thi đấu (1 người bầu 1 người, được tự bầu
   cho bản thân, bầu kín) & xem kết quả công bố Top 8 + Chuyên cần nhất.
   ===================================================================== */

(function () {
  const voteState = {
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

  async function initStudentVotingView(silent) {
    const root = document.getElementById('studentVotingRoot');
    if (!silent && root) {
      root.innerHTML = '<div class="history-empty">Đang tải thông tin bầu chọn...</div>';
    }
    try {
      const { data, error } = await supabase.rpc('get_student_voting_overview');
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không tải được dữ liệu bầu chọn.');

      voteState.overview = data;
      for (const r of (data.rounds || [])) {
        if (r.my_vote && !voteState.selectedByRound[r.id]) {
          voteState.selectedByRound[r.id] = r.my_vote.candidate_mssv;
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
    const dil = Array.isArray(r.diligence) ? r.diligence : [];
    const topList = lb.filter(x => x.is_top_n);
    const hasTie = lb.some(x => x.is_tie_at_cutoff);
    const mostDiligent = dil[0] || null;

    const topHtml = topList.length
      ? topList.map(item => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;background:var(--surface);border:1px solid ${item.is_tie_at_cutoff ? '#f59e0b' : 'var(--border)'};">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;">
              <span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:999px;font-size:12px;font-weight:800;background:${item.rank <= 3 ? '#fef3c7' : '#e0f2fe'};color:${item.rank <= 3 ? '#b45309' : '#0369a1'};flex:none;">#${item.rank}</span>
              <div style="min-width:0;">
                <div style="font-weight:800;font-size:13.5px;color:var(--text);">${vEscape(item.name)}</div>
                <div style="font-size:11.5px;color:var(--muted);"><code>${vEscape(item.mssv)}</code></div>
              </div>
            </div>
            <span style="font-size:13px;font-weight:800;color:#15803d;background:#dcfce7;padding:4px 10px;border-radius:999px;white-space:nowrap;">${item.vote_count} phiếu</span>
          </div>
        `).join('')
      : '<div style="font-size:12.5px;color:var(--muted);">Chưa có phiếu bầu nào.</div>';

    const diligenceHtml = mostDiligent
      ? `
        <div style="margin-top:14px;padding:14px;border-radius:12px;background:linear-gradient(135deg,rgba(245,158,11,0.12),rgba(16,185,129,0.08));border:1px solid rgba(245,158,11,0.35);">
          <div style="font-size:12px;font-weight:800;color:#b45309;margin-bottom:6px;">🌟 THÀNH VIÊN CHUYÊN CẦN NHẤT (TÍNH TỰ ĐỘNG TỪ ĐIỂM DANH)</div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div>
              <div style="font-size:16px;font-weight:900;color:var(--text);">${vEscape(mostDiligent.name)} <code style="font-size:12px;font-weight:700;color:var(--muted);">${vEscape(mostDiligent.mssv)}</code></div>
              <div style="font-size:12px;color:var(--muted);margin-top:3px;">
                Có mặt: <b>${mostDiligent.present_count}</b> · Đi muộn: <b>${mostDiligent.late_count}</b> · Vắng K.phép: <b>${mostDiligent.unexcused_count}</b> · Phạt: <b>${vFmtVnd(mostDiligent.total_fine_vnd)}</b>
              </div>
            </div>
            <span style="padding:4px 10px;border-radius:999px;background:#fef3c7;color:#92400e;font-size:12px;font-weight:800;">🏆 Hạng #1 Chuyên cần</span>
          </div>
        </div>
      `
      : '';

    return `
      <div style="margin-top:14px;padding:14px;border-radius:12px;background:var(--surface-2, #f8fafc);border:1px solid var(--border);">
        <div style="font-size:13px;font-weight:800;color:var(--primary);margin-bottom:10px;">🏆 KẾT QUẢ CÔNG BỐ — TOP ${Number(r.top_n)} THÀNH VIÊN RA SÂN THI ĐẤU</div>
        ${hasTie ? '<div style="margin-bottom:8px;padding:8px 10px;border-radius:8px;background:#fef3c7;color:#92400e;font-size:12px;font-weight:700;">⚠️ Có tình huống hòa phiếu ngay mốc Top ' + Number(r.top_n) + ' — Admin sẽ quyết định theo tiêu chí phụ.</div>' : ''}
        <div style="display:grid;gap:8px;">${topHtml}</div>
        ${diligenceHtml}
      </div>
    `;
  }

  function renderStudentVoting() {
    const root = document.getElementById('studentVotingRoot');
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
      const selectedMssv = voteState.selectedByRound[r.id] || (r.my_vote ? r.my_vote.candidate_mssv : '');
      const eligibleCandidates = candidates.filter(c => {
        if (!r.allow_self_vote && c.mssv === myMssv) return false;
        if (searchVal) {
          return `${c.name} ${c.mssv}`.toLowerCase().includes(searchVal);
        }
        return true;
      });

      const statusBadge = r.is_accepting_votes
        ? '<span style="padding:3px 10px;border-radius:999px;background:#dcfce7;color:#15803d;font-size:11.5px;font-weight:800;">🟢 Đang mở bầu chọn</span>'
        : (r.is_published
          ? '<span style="padding:3px 10px;border-radius:999px;background:#dbeafe;color:#1d4ed8;font-size:11.5px;font-weight:800;">📢 Đã công bố kết quả</span>'
          : '<span style="padding:3px 10px;border-radius:999px;background:#f1f5f9;color:#475569;font-size:11.5px;font-weight:800;">🔒 Đã đóng (chờ công bố)</span>');

      const myVoteBanner = r.my_vote
        ? `<div style="margin:10px 0;padding:10px 12px;border-radius:10px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;font-size:13px;font-weight:700;">
             ✅ Bạn đã bầu cho: <b>${vEscape(r.my_vote.candidate_name)}</b> (<code>${vEscape(r.my_vote.candidate_mssv)}</code>)
             ${r.is_accepting_votes ? '<span style="font-weight:500;color:#047857;"> · Có thể đổi lựa chọn trước khi đóng đợt.</span>' : ''}
           </div>`
        : (r.is_accepting_votes
          ? `<div style="margin:10px 0;padding:10px 12px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe;color:#1e40af;font-size:12.5px;font-weight:600;">
               🗳️ Bầu kín — mỗi thành viên chọn đúng <b>1 người</b>${r.allow_self_vote ? ' (được phép tự bầu cho bản thân)' : ''}. Kết quả lấy <b>Top ${Number(r.top_n)}</b> phiếu cao nhất.
             </div>`
          : '');

      const votingFormHtml = r.is_accepting_votes
        ? `
          <div style="margin-top:12px;">
            <input type="text" value="${vEscape(voteState.searchByRound[r.id] || '')}" placeholder="Tìm tên hoặc MSSV thành viên..." oninput="onStudentVoteSearch('${vEscape(r.id)}', this.value)" style="width:100%;box-sizing:border-box;padding:9px 12px;border:1px solid var(--border-strong);border-radius:10px;font-size:13px;background:var(--surface);color:var(--text);margin-bottom:10px;">
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;max-height:340px;overflow-y:auto;padding:2px;">
              ${eligibleCandidates.map(c => {
                const isSel = selectedMssv === c.mssv;
                const isMe = c.mssv === myMssv;
                return `
                  <label onclick="selectStudentVoteCandidate('${vEscape(r.id)}', '${vEscape(c.mssv)}')" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;cursor:pointer;border:2px solid ${isSel ? 'var(--primary)' : 'var(--border)'};background:${isSel ? 'rgba(37,99,235,0.08)' : 'var(--surface)'};transition:border-color 0.15s;">
                    <input type="radio" name="vote_cand_${vEscape(r.id)}" value="${vEscape(c.mssv)}" ${isSel ? 'checked' : ''} style="accent-color:var(--primary);width:16px;height:16px;flex:none;">
                    <div style="min-width:0;flex:1;">
                      <div style="font-weight:700;font-size:13px;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${vEscape(c.name)}${isMe ? ' <span style="font-size:10.5px;color:var(--primary);font-weight:800;">(Bạn)</span>' : ''}</div>
                      <div style="font-size:11.5px;color:var(--muted);"><code>${vEscape(c.mssv)}</code></div>
                    </div>
                  </label>
                `;
              }).join('')}
            </div>
            <div style="margin-top:12px;display:flex;justify-content:flex-end;">
              <button type="button" class="btn-main" onclick="submitStudentVote('${vEscape(r.id)}')" ${!selectedMssv || voteState.submitting ? 'disabled' : ''} style="padding:10px 18px;font-size:13.5px;font-weight:800;">
                ${r.my_vote ? '✏️ Cập nhật phiếu bầu' : '🗳️ Xác nhận gửi phiếu bầu'}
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
            <span>🏆 Chọn: <b>Top ${Number(r.top_n)}</b></span>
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

  function selectStudentVoteCandidate(roundId, candidateMssv) {
    voteState.selectedByRound[roundId] = candidateMssv;
    renderStudentVoting();
  }

  async function submitStudentVote(roundId) {
    const candidateMssv = voteState.selectedByRound[roundId];
    if (!candidateMssv) {
      alert('Vui lòng chọn 1 thành viên trước khi gửi phiếu.');
      return;
    }
    voteState.submitting = true;
    renderStudentVoting();
    try {
      const { data, error } = await supabase.rpc('student_cast_team_vote', {
        p_round_id: roundId,
        p_candidate_mssv: candidateMssv,
        p_note: ''
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không gửi được phiếu bầu.');
      if (typeof showToast === 'function') showToast(data.message || 'Đã gửi phiếu bầu thành công!', 'ok');
      else alert(data.message || 'Đã gửi phiếu bầu thành công!');
      await initStudentVotingView(false);
    } catch (err) {
      if (typeof showToast === 'function') showToast(err.message || 'Lỗi gửi phiếu bầu.', 'err');
      else alert(err.message || 'Lỗi gửi phiếu bầu.');
    } finally {
      voteState.submitting = false;
      renderStudentVoting();
    }
  }

  window.initStudentVotingView = initStudentVotingView;
  window.onStudentVoteSearch = onStudentVoteSearch;
  window.selectStudentVoteCandidate = selectStudentVoteCandidate;
  window.submitStudentVote = submitStudentVote;
})();
