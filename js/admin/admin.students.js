/* =====================================================================
   LH-NaviX Admin — admin.students.js
   Quản lý sinh viên, nhóm, lịch ME, điểm danh, phiên, mật khẩu
   (Tách từ admin.html; các file nạp theo thứ tự, không đổi thứ tự.)
   ===================================================================== */
/* ==========================================================
   QUẢN LÝ SINH VIÊN & ĐỒNG BỘ LỊCH ME THEO KHOẢNG NGÀY
   ========================================================== */
let studentsManagementFilter = 'all';
let pendingMeStudent = null;
let currentDeleteTarget = null;

if (typeof window.sleep !== 'function') {
  window.sleep = ms => new Promise(r => setTimeout(r, ms));
}
if (typeof sleep !== 'function') {
  var sleep = window.sleep;
}

function normalizeMeTime(value) {
  let time = String(value || '').trim().replace(' ', 'T');
  if (/[+-]\d{2}$/.test(time)) time += ':00';
  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(time)) return time;
  return time + '+07:00';
}

function generateWeeklyDates(startStr, endStr) {
  const dates = [];
  const start = new Date(startStr + 'T00:00:00+07:00');
  const end = new Date(endStr + 'T23:59:59+07:00');
  let curr = new Date(start);
  while (curr <= end) {
    const y = curr.getFullYear();
    const m = String(curr.getMonth() + 1).padStart(2, '0');
    const d = String(curr.getDate()).padStart(2, '0');
    dates.push(`${y}-${m}-${d}`);
    curr.setDate(curr.getDate() + 7);
  }
  return dates;
}

function deduplicateSchedules(list) {
  const map = new Map();
  for (const item of list) {
    const key = `${item.mssv}_${item.start_time}_${item.end_time}_${item.subject_name}`;
    const existing = map.get(key);
    if (!existing || (Number(item.tinh_trang) || 0) > (Number(existing.tinh_trang) || 0)) {
      map.set(key, item);
    }
  }
  return Array.from(map.values());
}

function getStoredSemesterDateRange() {
  const startInput = document.getElementById('schedRangeStart');
  const endInput = document.getElementById('schedRangeEnd');
  let start = startInput?.value || '';
  let end = endInput?.value || '';

  if (!start || !end) {
    try {
      const cached = JSON.parse(localStorage.getItem('me_sync_date_range') || '{}');
      if (cached.start && cached.end) {
        start = cached.start;
        end = cached.end;
      }
    } catch (e) {}
  }

  if (!start) start = '2026-10-12';
  if (!end) end = '2027-02-03';
  return { start, end };
}

function refreshEmbeddedMeTimetable() {
  const frame = document.getElementById('meTimetableFrame');
  if (!frame || !frame.getAttribute('src')) return;
  try {
    frame.contentWindow.location.reload();
  } catch (error) {
    // Keep refresh working if the frame is temporarily unavailable.
    frame.src = `lichhoc.html?embed=1&refresh=${Date.now()}`;
  }
}

async function loadSemesterSettings() {
  try {
    let start = '2026-10-12';
    let end = '2027-02-03';
    const { data } = await supabase.rpc('get_semester_settings');
    if (data && data.ok && data.start_date && data.end_date) {
      start = data.start_date;
      end = data.end_date;
    } else {
      const cached = JSON.parse(localStorage.getItem('me_sync_date_range') || '{}');
      if (cached.start && cached.end) { start = cached.start; end = cached.end; }
    }

    localStorage.setItem('me_sync_date_range', JSON.stringify({ start, end }));
    const sEl = document.getElementById('schedRangeStart');
    const eEl = document.getElementById('schedRangeEnd');
    if (sEl) sEl.value = start;
    if (eEl) eEl.value = end;
  } catch (e) {
    console.warn('loadSemesterSettings error:', e);
  }
}

async function saveSemesterDateRange() {
  const startEl = document.getElementById('schedRangeStart');
  const endEl = document.getElementById('schedRangeEnd');
  if (!startEl || !endEl) return;
  const start = startEl.value;
  const end = endEl.value;

  if (!start || !end || start > end) {
    toast('warn', 'Khoảng ngày không hợp lệ', 'Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.');
    return;
  }

  localStorage.setItem('me_sync_date_range', JSON.stringify({ start, end }));

  try {
    const { data, error } = await supabase.rpc('admin_save_semester_settings', {
      p_start_date: start,
      p_end_date: end
    });
    if (error || !data?.ok) {
      console.warn('admin_save_semester_settings error:', error || data);
      toast('ok', 'Đã lưu cục bộ', `Đã lưu khoảng ngày ${start} → ${end} vào trình duyệt.`);
    } else {
      toast('ok', 'Đã lưu cấu hình', `Đã lưu khoảng ngày ${start} → ${end} lên Supabase.`);
    }
  } catch (e) {
    toast('ok', 'Đã lưu cục bộ', `Đã lưu khoảng ngày ${start} → ${end} vào trình duyệt.`);
  }
}

function setStudentFilter(filter) {
  studentsManagementFilter = filter;
  document.querySelectorAll('#view-students .filters .filter').forEach(f => f.classList.remove('active'));
  const btn = document.getElementById('stuFilter' + (filter === 'all' ? 'All' : (filter === 'active' ? 'Active' : 'Inactive')));
  if (btn) btn.classList.add('active');
  renderStudentsTable();
}

let studentTeamsMap = new Map();
let currentAssigningMssv = null;

async function openTeamsListModal() {
  document.getElementById('teamsListModal').classList.add('show');
  await loadTeamGroups();
}
function closeTeamsListModal() {
  document.getElementById('teamsListModal').classList.remove('show');
}

function openAssignTeamModal(mssv) {
  currentAssigningMssv = mssv;
  const stu = students.find(s => s.mssv === mssv);
  const infoEl = document.getElementById('assignTeamStudentInfo');
  if (infoEl) infoEl.textContent = stu ? `${stu.name} (${stu.mssv})` : `MSSV: ${mssv}`;

  const sel = document.getElementById('assignTeamSelect');
  if (sel) {
    let html = '<option value="">-- Chưa vào nhóm (Rời nhóm) --</option>';
    (teamGroups || []).forEach(g => {
      html += `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}${g.field ? ' (' + escapeHtml(g.field) + ')' : ''}</option>`;
    });
    sel.innerHTML = html;
    const currentTeams = studentTeamsMap.get(mssv) || [];
    sel.value = currentTeams.length > 0 ? currentTeams[0].id : '';
  }
  document.getElementById('assignTeamModal').classList.add('show');
}

function closeAssignTeamModal() {
  document.getElementById('assignTeamModal').classList.remove('show');
  currentAssigningMssv = null;
}

async function saveStudentTeamAssignment() {
  if (!currentAssigningMssv) return;
  const sel = document.getElementById('assignTeamSelect');
  const newTeamId = sel ? sel.value : '';
  const mssv = currentAssigningMssv;
  const btn = document.getElementById('btnSaveAssignTeam');
  if (btn) { btn.disabled = true; btn.textContent = 'Đang lưu...'; }

  try {
    const { error: delErr } = await supabase.from('team_group_members').delete().eq('mssv', mssv);
    if (delErr) throw delErr;

    if (newTeamId) {
      const { error: insErr } = await supabase.from('team_group_members').insert({ team_id: newTeamId, mssv });
      if (insErr) throw insErr;
    }

    toast('ok', 'Cập nhật thành công', 'Đã lưu nhóm cho sinh viên ' + mssv);
    closeAssignTeamModal();
    await refreshStudentTeamsData();
    renderStudentsTable();
  } catch (err) {
    toast('err', 'Lỗi lưu nhóm', err.message || 'Không thể cập nhật nhóm.');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '💾 Lưu'; }
  }
}

function toggleAddStudentCard(show) {
  const card = document.getElementById('cardAddStudent');
  if (!card) return;
  const isCurrentlyHidden = card.style.display === 'none' || !card.style.display;
  const nextShow = typeof show === 'boolean' ? show : isCurrentlyHidden;
  card.style.display = nextShow ? 'block' : 'none';
  if (nextShow) {
    const input = document.getElementById('inputSearchMssv');
    if (input) setTimeout(() => input.focus(), 60);
  }
}

let collapsedTeamsSet = new Set();

function toggleTeamAccordion(teamId) {
  if (collapsedTeamsSet.has(teamId)) {
    collapsedTeamsSet.delete(teamId);
  } else {
    collapsedTeamsSet.add(teamId);
  }
  const body = document.getElementById('teamBody_' + teamId);
  const icon = document.getElementById('teamIcon_' + teamId);
  const isCollapsed = collapsedTeamsSet.has(teamId);
  if (body) body.style.display = isCollapsed ? 'none' : 'block';
  if (icon) icon.style.transform = isCollapsed ? 'rotate(-90deg)' : 'rotate(0deg)';
}

function toggleAllTeamAccordions(expand) {
  if (expand) {
    collapsedTeamsSet.clear();
  } else {
    (teamGroups || []).forEach(g => collapsedTeamsSet.add(g.id));
    collapsedTeamsSet.add('none');
  }
  renderStudentsTable();
}

async function refreshStudentTeamsData() {
  try {
    const [{ data: tg }, { data: tgm }] = await Promise.all([
      supabase.from('team_groups').select('id,name,field,leader_mssv,morning_late_after').order('name'),
      supabase.from('team_group_members').select('team_id,mssv')
    ]);
    teamGroups = tg || [];
    studentTeamsMap.clear();
    const groupMap = new Map((tg || []).map(g => [g.id, g.name]));
    (tgm || []).forEach(m => {
      if (!studentTeamsMap.has(m.mssv)) studentTeamsMap.set(m.mssv, []);
      const tName = groupMap.get(m.team_id);
      if (tName) studentTeamsMap.get(m.mssv).push({ id: m.team_id, name: tName });
    });
  } catch (e) {
    console.warn('[refreshStudentTeamsData error]', e);
  }
}

async function loadStudentsManagement() {
  const loaded = await loadStudents();
  if (!loaded) {
    ['stuKpiTotal', 'stuKpiGroups', 'stuKpiActive', 'stuKpiInactive', 'countFilterAll', 'countFilterActive', 'countFilterInactive']
      .forEach(id => { const el = document.getElementById(id); if (el) el.textContent = '—'; });
    const container = document.getElementById('studentsGroupContainer');
    if (container) container.innerHTML = '<div style="text-align:center;padding:24px;color:var(--err)">Không tải được danh sách. Xem thông báo lỗi phía trên.</div>';
    const countBadge = document.getElementById('stuTableCount');
    if (countBadge) countBadge.textContent = 'Chưa tải được dữ liệu';
    return;
  }
  const total = students.length;
  const activeCount = students.filter(s => s.is_active !== false).length;
  const inactiveCount = students.filter(s => s.is_active === false).length;

  const totalEl = document.getElementById('stuKpiTotal');
  const activeEl = document.getElementById('stuKpiActive');
  const inactiveEl = document.getElementById('stuKpiInactive');
  if (totalEl) totalEl.textContent = total;
  if (activeEl) activeEl.textContent = activeCount;
  if (inactiveEl) inactiveEl.textContent = inactiveCount;

  const cAll = document.getElementById('countFilterAll');
  const cAct = document.getElementById('countFilterActive');
  const cIna = document.getElementById('countFilterInactive');
  if (cAll) cAll.textContent = total;
  if (cAct) cAct.textContent = activeCount;
  if (cIna) cIna.textContent = inactiveCount;

  await refreshStudentTeamsData();
  await refreshStudentFaceDataMap();

  const groupsEl = document.getElementById('stuKpiGroups');
  if (groupsEl) groupsEl.textContent = (teamGroups || []).length;

  renderStudentsTable();
}

let studentFaceDataMap = new Map();

async function refreshStudentFaceDataMap() {
  try {
    const { data } = await supabase.from('student_face_data').select('mssv, descriptors, thumbnails, updated_at');
    studentFaceDataMap.clear();
    (data || []).forEach(row => {
      const valid = (row.descriptors || []).filter(d => d);
      if (valid.length > 0) {
        studentFaceDataMap.set(row.mssv, {
          count: valid.length,
          thumbnails: row.thumbnails || [],
          updated_at: row.updated_at
        });
      }
    });
  } catch(e) {
    console.warn('[refreshStudentFaceDataMap]', e);
  }
}

async function renderStudentsTable() {
  const container = document.getElementById('studentsGroupContainer');
  const searchInput = document.getElementById('stuTableSearch');
  const countBadge = document.getElementById('stuTableCount');
  if (!container) return;

  const q = (searchInput?.value || '').toLowerCase().trim();
  const isSearching = !!q;

  const filtered = students.filter(s => {
    const isActive = s.is_active !== false;
    if (studentsManagementFilter === 'active' && !isActive) return false;
    if (studentsManagementFilter === 'inactive' && isActive) return false;
    if (!q) return true;
    return s.mssv.toLowerCase().includes(q) || (s.name || '').toLowerCase().includes(q);
  });

  if (countBadge) countBadge.textContent = `${filtered.length} / ${students.length} sinh viên`;

  if (filtered.length === 0) {
    container.innerHTML = '<div style="text-align:center;padding:32px;color:var(--muted);background:var(--surface-2);border-radius:10px">Không tìm thấy sinh viên nào khớp với bộ lọc.</div>';
    return;
  }

  // Phân bổ sinh viên vào từng nhóm
  const teamStudentsMap = new Map();
  (teamGroups || []).forEach(g => teamStudentsMap.set(g.id, []));
  const unassignedList = [];

  filtered.forEach(s => {
    const myTeams = studentTeamsMap.get(s.mssv) || [];
    if (myTeams.length === 0) {
      unassignedList.push(s);
    } else {
      myTeams.forEach(t => {
        if (!teamStudentsMap.has(t.id)) teamStudentsMap.set(t.id, []);
        teamStudentsMap.get(t.id).push(s);
      });
    }
  });

  // Render bảng thành viên cho từng nhóm
  function renderMemberTableHtml(memberList, teamId) {
    if (!memberList || memberList.length === 0) {
      return '<div style="padding:16px 20px;color:var(--muted);font-size:12.5px;font-style:italic">Chưa có thành viên nào trong nhóm này. Bấm “Phân ca & Chi tiết” hoặc gán sinh viên để thêm.</div>';
    }

    const rows = memberList.map((s, idx) => {
      const isActive = s.is_active !== false;
      const team = teamGroups.find(t => t.id === teamId);
      const isLeader = team && team.leader_mssv === s.mssv;

      const statusBadge = isActive
        ? '<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:99px;background:var(--ok-bg);color:var(--ok);font-size:11px;font-weight:700">🟢 Hoạt động</span>'
        : '<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:99px;background:var(--surface-2);color:var(--muted);border:1px solid var(--border);font-size:11px;font-weight:700">⚪ Đã ngừng</span>';

      const faceInfo = studentFaceDataMap.get(s.mssv);
      const faceBadge = faceInfo
        ? `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:99px;background:#dcfce7;color:#166534;font-size:11px;font-weight:700" title="Đã lưu ${faceInfo.count}/5 góc mặt">🟢 ${faceInfo.count}/5 góc</span>`
        : `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:99px;background:var(--surface-2);color:var(--muted);border:1px solid var(--border);font-size:11px;font-weight:700">⚪ Chưa có</span>`;

      const avatarSrc = s.avatar || `images/faces/${s.mssv}.png`;
      const avatarHtml = `<img src="${escapeHtml(avatarSrc)}" onerror="this.src='images/logo.png'" style="width:28px;height:28px;border-radius:50%;object-fit:cover;border:1.5px solid var(--border);flex-shrink:0;">`;

      const toggleActionBtn = isActive
        ? `<button class="btn btn-secondary btn-sm" onclick="toggleStudentActive('${s.mssv}', true)" title="Tạm dừng hoạt động sinh viên" style="font-size:11px;padding:3px 7px">⏸ Ngừng</button>`
        : `<button class="btn btn-secondary btn-sm" onclick="toggleStudentActive('${s.mssv}', false)" title="Khôi phục hoạt động" style="font-size:11px;padding:3px 7px;color:var(--ok)">▶ Bật</button>`;

      return `
        <tr style="${!isActive ? 'opacity:0.65;background:rgba(0,0,0,0.01)' : ''}">
          <td style="color:var(--muted);font-size:11.5px;width:35px">${idx + 1}</td>
          <td style="font-family:monospace;font-weight:700;font-size:12.5px;width:105px">${escapeHtml(s.mssv)}</td>
          <td>
            <div style="display:flex;align-items:center;gap:8px">
              ${avatarHtml}
              <div>
                <span style="font-weight:700;font-size:13px">${escapeHtml(s.name)}</span>
                ${isLeader ? '<span style="font-size:10px;font-weight:800;color:#d97706;background:#fef3c7;padding:1px 5px;border-radius:4px;border:1px solid #fde68a;margin-left:4px;">⭐ Đội trưởng</span>' : ''}
              </div>
            </div>
          </td>
          <td style="width:105px">${faceBadge}</td>
          <td style="width:110px">${statusBadge}</td>
          <td style="width:85px">
            <span style="font-size:12px;color:var(--muted)" id="schedCount_${s.mssv}">—</span>
          </td>
          <td style="text-align:right;width:290px">
            <div style="display:inline-flex;gap:5px;align-items:center;flex-wrap:wrap;justify-content:flex-end">
              <button class="btn btn-secondary btn-sm" onclick="openAdminFaceEnrollModal('${escapeJsAttr(s.mssv)}')" title="Chụp & huấn luyện khuôn mặt AI cho sinh viên này" style="font-size:11px;padding:3px 7px">
                📷 Mẫu mặt
              </button>
              <button class="btn btn-secondary btn-sm" onclick="openAssignTeamModal('${escapeJsAttr(s.mssv)}')" title="Đổi hoặc gán nhóm cho sinh viên" style="font-size:11px;padding:3px 7px">
                👥 Nhóm
              </button>
              <button class="btn btn-secondary btn-sm" onclick="syncStudentScheduleSingle('${s.mssv}')" title="Đồng bộ lịch ME riêng" style="font-size:11px;padding:3px 7px">
                🔄 Lịch
              </button>
              ${toggleActionBtn}
              <button class="btn btn-danger btn-sm" onclick="openStudentDeleteModal('${s.mssv}')" title="Xóa vĩnh viễn" style="font-size:11px;padding:3px 6px">
                🗑
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    return `
      <div class="tbl-wrap" style="border:none;border-top:1px solid var(--border);border-radius:0">
        <table style="font-size:12.5px">
          <thead>
            <tr style="background:var(--surface)">
              <th style="width:35px">STT</th>
              <th style="width:105px">MSSV</th>
              <th>Họ và tên</th>
              <th style="width:105px">Mẫu mặt AI</th>
              <th style="width:110px">Trạng thái</th>
              <th style="width:85px">Lịch ME</th>
              <th style="width:260px;text-align:right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
    `;
  }

  let htmlCards = '';

  // 1. Render từng nhóm chuyên môn
  (teamGroups || []).forEach(team => {
    const members = teamStudentsMap.get(team.id) || [];
    if (isSearching && members.length === 0) return;

    const leaderObj = students.find(s => s.mssv === team.leader_mssv);
    const leaderText = leaderObj ? leaderObj.name : 'Chưa chỉ định';
    const isCollapsed = isSearching ? false : collapsedTeamsSet.has(team.id);
    const morningLateHhmm = team.morning_late_after ? String(team.morning_late_after).slice(0, 5) : '';
    const morningLateBadge = morningLateHhmm
      ? `<span class="count-badge" style="font-size:11px;padding:2px 8px;font-weight:700;background:#e0f2fe;color:#0369a1;border:1px solid #bae6fd" title="Thành viên nhóm này điểm danh Ca Sáng sau giờ này mới bắt đầu tính đi muộn & phạt tiền">⏰ Ca sáng phạt sau ${escapeHtml(morningLateHhmm)}</span>`
      : '';

    htmlCards += `
      <div class="team-group-card" id="teamCard_${team.id}" style="background:var(--surface);border:1px solid var(--border);border-radius:10px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.02)">
        <div class="team-group-head" onclick="toggleTeamAccordion('${team.id}')" style="display:flex;justify-content:space-between;align-items:center;padding:11px 16px;background:var(--surface-2);cursor:pointer;user-select:none;transition:background 0.15s">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span class="team-accordion-icon" id="teamIcon_${team.id}" style="font-size:12px;color:var(--muted);display:inline-block;transition:transform 0.2s;transform:${isCollapsed ? 'rotate(-90deg)' : 'rotate(0deg)'}">▼</span>
            <span style="font-size:14px;font-weight:800;color:var(--text)">👥 ${escapeHtml(team.name)}</span>
            ${team.field && team.field !== team.name ? `<span style="font-size:11px;color:var(--muted);background:var(--surface);padding:2px 7px;border-radius:5px;border:1px solid var(--border)">${escapeHtml(team.field)}</span>` : ''}
            <span class="count-badge" style="font-size:11px;padding:2px 8px;font-weight:700">${members.length} bạn</span>
            ${morningLateBadge}
            <span style="font-size:11.5px;color:var(--muted)">· ⭐ Đội trưởng: <b style="color:var(--text)">${escapeHtml(leaderText)}</b></span>
          </div>
          <div style="display:flex;align-items:center;gap:6px" onclick="event.stopPropagation()">
            <button class="btn btn-secondary btn-sm" onclick="openTeamGroup('${team.id}')" title="Quản lý chi tiết nhóm và lịch trực/rảnh" style="font-size:11px;padding:3px 8px">
              ⚙️ Phân ca & Chi tiết
            </button>
          </div>
        </div>
        <div class="team-group-body" id="teamBody_${team.id}" style="display:${isCollapsed ? 'none' : 'block'}">
          ${renderMemberTableHtml(members, team.id)}
        </div>
      </div>
    `;
  });

  // 2. Render nhóm sinh viên chưa phân nhóm
  if (!isSearching || unassignedList.length > 0) {
    const isNoneCollapsed = isSearching ? false : collapsedTeamsSet.has('none');
    htmlCards += `
      <div class="team-group-card" id="teamCard_none" style="background:var(--surface);border:1px dashed var(--border-strong);border-radius:10px;overflow:hidden">
        <div class="team-group-head" onclick="toggleTeamAccordion('none')" style="display:flex;justify-content:space-between;align-items:center;padding:11px 16px;background:var(--surface-2);cursor:pointer;user-select:none;transition:background 0.15s">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span class="team-accordion-icon" id="teamIcon_none" style="font-size:12px;color:var(--muted);display:inline-block;transition:transform 0.2s;transform:${isNoneCollapsed ? 'rotate(-90deg)' : 'rotate(0deg)'}">▼</span>
            <span style="font-size:14px;font-weight:800;color:var(--warn)">⚪ Sinh viên chưa phân nhóm</span>
            <span class="count-badge" style="font-size:11px;padding:2px 8px;font-weight:700;background:#fef3c7;color:#b45309">${unassignedList.length} bạn</span>
          </div>
          <div style="font-size:11.5px;color:var(--muted)">Bấm để mở danh sách & gán nhóm</div>
        </div>
        <div class="team-group-body" id="teamBody_none" style="display:${isNoneCollapsed ? 'none' : 'block'}">
          ${renderMemberTableHtml(unassignedList, null)}
        </div>
      </div>
    `;
  }

  container.innerHTML = htmlCards;

  loadStudentsScheduleCounts(filtered.map(s => s.mssv));
}

async function loadStudentsScheduleCounts(mssvList) {
  if (!mssvList || !mssvList.length) return;
  try {
    const { data } = await supabase.from('student_schedules').select('mssv');
    if (!data) return;
    const counts = {};
    data.forEach(r => { counts[r.mssv] = (counts[r.mssv] || 0) + 1; });
    mssvList.forEach(m => {
      const el = document.getElementById('schedCount_' + m);
      if (el) el.textContent = (counts[m] || 0) + ' tiết';
    });
  } catch (e) {}
}

async function lookupStudentFromME() {
  const input = document.getElementById('inputSearchMssv');
  const statusEl = document.getElementById('lookupMeStatus');
  const previewBox = document.getElementById('studentMePreviewBox');
  const btn = document.getElementById('btnLookupMe');
  if (!input) return;
  const mssv = input.value.trim();
  if (!mssv) {
    if (statusEl) statusEl.innerHTML = '<span style="color:var(--err)">Vui lòng nhập MSSV để tra cứu.</span>';
    return;
  }

  // Kiểm tra MSSV đã tồn tại trong Supabase chưa
  const existing = students.find(s => s.mssv === mssv);
  if (existing) {
    if (statusEl) {
      statusEl.innerHTML = `<span style="color:var(--warn)">⚠️ MSSV <b>${escapeHtml(mssv)}</b> đã có trong danh sách lớp: <b>${escapeHtml(existing.name)}</b> (${existing.is_active ? '🟢 Đang hoạt động' : '⚪ Đã ngừng'}). Không cần thêm mới.</span>`;
    }
    if (previewBox) previewBox.style.display = 'none';
    return;
  }

  const range = getStoredSemesterDateRange();
  const oldText = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Đang tra cứu…'; }
  if (statusEl) statusEl.innerHTML = '<span style="color:var(--muted)">Đang kết nối hệ thống ME trường Đại học Lạc Hồng…</span>';
  if (previewBox) previewBox.style.display = 'none';

  try {
    const reqDate = `${range.start}T00:00:00+07:00`;
    const res = await fetch('https://tapi.lhu.edu.vn/calen/auth/XemLich_LichSinhVien', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ StudentID: mssv, Ngay: reqDate, PageIndex: 1, PageSize: 100 })
    });

    if (!res.ok) {
      let errMsg = 'Mã sinh viên không tồn tại trên hệ thống ME.';
      try {
        const errJson = await res.json();
        if (errJson.Message) errMsg = errJson.Message;
      } catch (e) {}
      throw new Error(errMsg);
    }

    const json = await res.json();
    const studentInfo = json.data?.[0]?.[0];
    if (!studentInfo || !studentInfo.HoTen) {
      throw new Error('Hệ thống ME không tìm thấy thông tin sinh viên với MSSV: ' + mssv);
    }

    const studentName = studentInfo.HoTen.trim();
    if (statusEl) statusEl.innerHTML = `<span style="color:var(--ok)">✅ Tìm thấy: <b>${escapeHtml(studentName)}</b>. Đang lấy lịch học trong khoảng ${range.start} đến ${range.end}…</span>`;

    const weekDates = generateWeeklyDates(range.start, range.end);
    const rawSchedules = [];

    if (!Array.isArray(json.data?.[2])) throw new Error('ME trả cấu trúc thời khóa biểu không hợp lệ.');
    rawSchedules.push(...json.data[2]);

    for (let i = 1; i < weekDates.length; i++) {
      await sleep(100);
      const wDate = `${weekDates[i]}T00:00:00+07:00`;
      const wRes = await fetch('https://tapi.lhu.edu.vn/calen/auth/XemLich_LichSinhVien', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ StudentID: mssv, Ngay: wDate, PageIndex: 1, PageSize: 100 })
      });
      if (!wRes.ok) {
        let message = `ME trả lỗi HTTP ${wRes.status} ở tuần ${weekDates[i]}.`;
        try { message = (await wRes.json()).Message || message; } catch (e) {}
        throw new Error(message);
      }
      const wJson = await wRes.json();
      if (!wJson.data?.[0]?.[0]?.HoTen || !Array.isArray(wJson.data?.[2])) {
        throw new Error(`ME trả dữ liệu không đầy đủ ở tuần ${weekDates[i]}. Chưa lưu sinh viên.`);
      }
      rawSchedules.push(...wJson.data[2]);
    }

    const startBound = new Date(`${range.start}T00:00:00+07:00`).getTime();
    const endBound = new Date(`${range.end}T23:59:59+07:00`).getTime();

    const formattedList = [];
    rawSchedules.forEach(c => {
      const start = normalizeMeTime(c.ThoiGianBD);
      const end = normalizeMeTime(c.ThoiGianKT);
      const startTimeMs = new Date(start).getTime();
      if (startTimeMs >= startBound && startTimeMs <= endBound) {
        formattedList.push({
          mssv: mssv,
          subject_name: (c.TenMonHoc || 'Chưa rõ').trim(),
          room_name: (c.TenPhong || 'Online').trim(),
          teacher_name: (c.GiaoVien || '').trim(),
          start_time: start,
          end_time: end,
          day_of_week: c.Thu || 0,
          buoi: Number(c.Buoi) || null,
          tinh_trang: Number(c.TinhTrang) || 0
        });
      }
    });

    const deduped = deduplicateSchedules(formattedList);
    pendingMeStudent = {
      mssv: mssv,
      name: studentName,
      schedules: deduped,
      start: range.start,
      end: range.end
    };

    document.getElementById('previewStudentName').textContent = studentName;
    document.getElementById('previewStudentMssv').textContent = `MSSV: ${mssv} · Lớp ME: ${studentInfo.TenLop || 'Chưa rõ'}`;
    document.getElementById('previewScheduleCount').textContent = `${deduped.length} tiết học tìm thấy`;
    document.getElementById('previewDateRangeNote').textContent = `Khoảng ngày đồng bộ: ${range.start} → ${range.end} (${weekDates.length} tuần)`;

    const schedListEl = document.getElementById('previewScheduleList');
    if (deduped.length === 0) {
      schedListEl.innerHTML = '<div style="color:var(--muted);text-align:center;padding:12px">Không có môn học nào trong khoảng ngày này trên ME. Vẫn có thể lưu sinh viên vào danh sách lớp.</div>';
    } else {
      const bySubject = {};
      deduped.forEach(s => {
        bySubject[s.subject_name] = (bySubject[s.subject_name] || 0) + 1;
      });
      schedListEl.innerHTML = `
        <div style="font-weight:700;margin-bottom:6px;color:var(--text)">Các môn học tìm được (${Object.keys(bySubject).length} môn):</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px">
          ${Object.entries(bySubject).map(([sub, count]) => `
            <div style="padding:6px 10px;background:var(--surface-2);border:1px solid var(--border);border-radius:6px">
              <b>${escapeHtml(sub)}</b>
              <div style="font-size:11px;color:var(--muted)">${count} buổi học</div>
            </div>
          `).join('')}
        </div>
      `;
    }

    if (previewBox) previewBox.style.display = 'block';
    if (statusEl) statusEl.innerHTML = '<span style="color:var(--ok)">✅ Tra cứu hoàn tất. Vui lòng kiểm tra thông tin và nhấn xác nhận bên dưới.</span>';

  } catch (err) {
    console.error('lookupStudentFromME error:', err);
    if (statusEl) statusEl.innerHTML = `<span style="color:var(--err)">❌ ${escapeHtml(err.message)}</span>`;
    if (previewBox) previewBox.style.display = 'none';
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = oldText; }
  }
}

async function confirmAddStudentFromME() {
  if (!pendingMeStudent) return;
  const btn = document.getElementById('btnConfirmAddStudent');
  const oldText = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Đang lưu vào Supabase…'; }

  try {
    const { data: addRes, error: addErr } = await supabase.rpc('admin_add_student', {
      p_mssv: pendingMeStudent.mssv,
      p_name: pendingMeStudent.name
    });
    if (addErr || !addRes?.ok) {
      throw new Error(addRes?.message || addErr?.message || 'Không thể thêm sinh viên vào Supabase.');
    }

    let schedMsg = '';
    if (pendingMeStudent.schedules.length > 0) {
      const { data: syncRes, error: syncErr } = await supabase.rpc('admin_sync_student_schedules_for_range', {
        p_schedules: pendingMeStudent.schedules,
        p_from_date: pendingMeStudent.start,
        p_to_date: pendingMeStudent.end,
        p_mssv: pendingMeStudent.mssv
      });
      if (syncErr || !syncRes?.ok) {
        console.warn('Lưu lịch lỗi:', syncErr || syncRes);
        schedMsg = ' (Lưu lịch gặp lỗi: ' + (syncRes?.message || syncErr?.message) + ')';
      } else {
        schedMsg = ` và lưu ${syncRes.count} tiết học`;
      }
    }

    toast('ok', 'Đã thêm sinh viên thành công!', `Đã thêm ${pendingMeStudent.name} (${pendingMeStudent.mssv})${schedMsg}.`);

    document.getElementById('inputSearchMssv').value = '';
    document.getElementById('studentMePreviewBox').style.display = 'none';
    document.getElementById('lookupMeStatus').innerHTML = '<span style="color:var(--ok)">✅ Sinh viên đã được lưu thành công vào cơ sở dữ liệu.</span>';
    pendingMeStudent = null;

    await loadStudents();
    await loadStudentsManagement();
    renderAll();

  } catch (err) {
    console.error('confirmAddStudentFromME error:', err);
    toast('err', 'Thêm sinh viên thất bại', err.message);
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = oldText; }
  }
}

function cancelAddStudentPreview() {
  const previewBox = document.getElementById('studentMePreviewBox');
  if (previewBox) previewBox.style.display = 'none';
  pendingMeStudent = null;
  const statusEl = document.getElementById('lookupMeStatus');
  if (statusEl) statusEl.textContent = '';
}


async function toggleStudentActive(mssv, currentActive) {
  const newActive = !currentActive;
  const actionText = newActive ? 'khôi phục' : 'ngừng hoạt động';
  if (!confirm(`Bạn có chắc chắn muốn ${actionText} sinh viên MSSV ${mssv}?`)) return;

  try {
    const { data, error } = await supabase.rpc('admin_set_student_active', {
      p_mssv: mssv,
      p_is_active: newActive
    });
    if (error || !data?.ok) throw new Error(data?.message || error?.message || 'Không thể cập nhật trạng thái.');

    toast('ok', 'Cập nhật thành công', `Sinh viên ${data.name || mssv} đã được ${actionText}.`);
    await loadStudentsManagement();
    renderAll();
  } catch (err) {
    console.error('toggleStudentActive error:', err);
    toast('err', 'Thao tác thất bại', err.message);
  }
}

async function openStudentDeleteModal(mssv) {
  const stu = students.find(s => s.mssv === mssv);
  currentDeleteTarget = { mssv, name: stu?.name || mssv };

  const modal = document.getElementById('studentDeleteModal');
  const subtitle = document.getElementById('stuDeleteModalSubtitle');
  const content = document.getElementById('stuDeleteImpactContent');
  const input = document.getElementById('stuDeleteConfirmMssv');
  const btn = document.getElementById('btnConfirmDeleteStudent');

  if (subtitle) subtitle.textContent = `Sinh viên: ${currentDeleteTarget.name} (${mssv})`;
  if (input) input.value = '';
  if (btn) { btn.disabled = true; btn.style.opacity = '0.5'; btn.style.cursor = 'not-allowed'; }
  if (content) content.innerHTML = '<div style="text-align:center;padding:16px;color:var(--muted)"><span class="spin"></span> Đang kiểm tra dữ liệu liên kết trên hệ thống...</div>';

  if (modal) modal.classList.add('show');

  try {
    const { data, error } = await supabase.rpc('admin_get_student_delete_impact', { p_mssv: mssv });
    if (error || !data?.ok) throw new Error(data?.message || error?.message || 'Không thể kiểm tra tác động xóa.');

    content.innerHTML = `
      <div style="background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:12px">
        <div style="font-weight:700;margin-bottom:8px">Chi tiết dữ liệu liên kết sẽ bị xóa:</div>
        <ul style="margin:0;padding-left:20px;display:grid;gap:4px">
          <li><b>${data.schedules_count}</b> tiết lịch học đã đồng bộ (student_schedules)</li>
          <li><b>${data.leave_count}</b> đơn xin nghỉ phép (leave_requests)</li>
          <li><b>${data.group_member_count}</b> nhóm dự án đang tham gia (team_group_members)</li>
          <li><b>${data.task_assign_count}</b> nhiệm vụ được giao (team_task_assignments)</li>
          <li><b>${data.reset_req_count}</b> yêu cầu đặt lại mật khẩu (password_reset_requests)</li>
          <li><b>${data.attendance_count}</b> bản ghi điểm danh (lịch sử điểm danh giữ nguyên nhưng không còn liên kết sinh viên)</li>
        </ul>
      </div>
    `;
  } catch (err) {
    if (content) content.innerHTML = `<div style="color:var(--err)">Không thể lấy chi tiết tác động: ${escapeHtml(err.message)}</div>`;
  }
}

function closeStudentDeleteModal() {
  const modal = document.getElementById('studentDeleteModal');
  if (modal) modal.classList.remove('show');
  currentDeleteTarget = null;
}

function checkStudentDeleteConfirmInput() {
  const input = document.getElementById('stuDeleteConfirmMssv');
  const btn = document.getElementById('btnConfirmDeleteStudent');
  if (!input || !btn || !currentDeleteTarget) return;

  const matches = input.value.trim() === currentDeleteTarget.mssv;
  btn.disabled = !matches;
  btn.style.opacity = matches ? '1' : '0.5';
  btn.style.cursor = matches ? 'pointer' : 'not-allowed';
}

async function executeStudentDelete() {
  if (!currentDeleteTarget) return;
  const btn = document.getElementById('btnConfirmDeleteStudent');
  const oldText = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Đang xóa…'; }

  try {
    const { data, error } = await supabase.rpc('admin_delete_student', { p_mssv: currentDeleteTarget.mssv });
    if (error || !data?.ok) throw new Error(data?.message || error?.message || 'Không thể xóa sinh viên.');

    toast('ok', 'Đã xóa sinh viên', `Đã xóa vĩnh viễn sinh viên ${currentDeleteTarget.name} (${currentDeleteTarget.mssv}).`);
    closeStudentDeleteModal();
    await loadStudents();
    await loadStudentsManagement();
    renderAll();
  } catch (err) {
    console.error('executeStudentDelete error:', err);
    toast('err', 'Xóa thất bại', err.message);
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = oldText; }
  }
}

async function syncStudentScheduleSingle(mssv) {
  const range = getStoredSemesterDateRange();
  toast('info', 'Đang kết nối ME…', `Đang đồng bộ TKB MSSV ${mssv} trong khoảng ${range.start} → ${range.end}.`);

  try {
    const weekDates = generateWeeklyDates(range.start, range.end);
    const rawSchedules = [];

    for (let w = 0; w < weekDates.length; w++) {
      await sleep(100);
      const wDate = `${weekDates[w]}T00:00:00+07:00`;
      const res = await fetch('https://tapi.lhu.edu.vn/calen/auth/XemLich_LichSinhVien', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ StudentID: mssv, Ngay: wDate, PageIndex: 1, PageSize: 100 })
      });
      if (!res.ok) {
        let message = `ME trả lỗi HTTP ${res.status} ở tuần ${weekDates[w]}.`;
        try { message = (await res.json()).Message || message; } catch (e) {}
        throw new Error(message);
      }
      const json = await res.json();
      if (!json.data?.[0]?.[0]?.HoTen || !Array.isArray(json.data?.[2])) {
        throw new Error(`ME trả dữ liệu không đầy đủ ở tuần ${weekDates[w]}. Lịch cũ được giữ nguyên.`);
      }
      rawSchedules.push(...json.data[2]);
    }

    const startBound = new Date(`${range.start}T00:00:00+07:00`).getTime();
    const endBound = new Date(`${range.end}T23:59:59+07:00`).getTime();

    const formatted = [];
    rawSchedules.forEach(c => {
      const sTime = normalizeMeTime(c.ThoiGianBD);
      const eTime = normalizeMeTime(c.ThoiGianKT);
      const sTimeMs = new Date(sTime).getTime();
      if (sTimeMs >= startBound && sTimeMs <= endBound) {
        formatted.push({
          mssv: mssv,
          subject_name: (c.TenMonHoc || 'Chưa rõ').trim(),
          room_name: (c.TenPhong || 'Online').trim(),
          teacher_name: (c.GiaoVien || '').trim(),
          start_time: sTime,
          end_time: eTime,
          day_of_week: c.Thu || 0,
          buoi: Number(c.Buoi) || null,
          tinh_trang: Number(c.TinhTrang) || 0
        });
      }
    });

    const deduped = deduplicateSchedules(formatted);

    const { data: syncRes, error: syncErr } = await supabase.rpc('admin_sync_student_schedules_for_range', {
      p_schedules: deduped,
      p_from_date: range.start,
      p_to_date: range.end,
      p_mssv: mssv
    });

    if (syncErr || !syncRes?.ok) throw new Error(syncRes?.message || syncErr?.message || 'Lỗi lưu lịch.');

    toast('ok', 'Đồng bộ xong!', `Đã cập nhật ${syncRes.count} tiết học cho MSSV ${mssv}.`);
    refreshEmbeddedMeTimetable();
    await renderStudentsTable();
    await loadTodaySchoolSchedule();

  } catch (err) {
    console.error('syncStudentScheduleSingle error:', err);
    toast('err', 'Đồng bộ thất bại', err.message);
  }
}

async function syncSchedulesForConfiguredRange(sourceButton = null, quiet = false) {
  const range = getStoredSemesterDateRange();
  const btn = sourceButton || document.getElementById('btnSyncRangeME');
  const oldText = btn ? btn.innerHTML : '';
  const progressEl = document.getElementById('schedRangeSyncProgress');

  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Đang đồng bộ…'; }
  if (progressEl) {
    progressEl.style.display = 'block';
    progressEl.innerHTML = '<span class="spin"></span> Đang khởi tạo đồng bộ khoảng ngày ' + range.start + ' đến ' + range.end + '…';
  }

  if (!quiet) toast('info', 'Bắt đầu đồng bộ ME', `Đang đồng bộ TKB từ ${range.start} đến ${range.end} cho cả lớp.`);

  try {
    const list = students.filter(s => s.is_active !== false);
    if (!list.length) throw new Error('Không có sinh viên nào đang hoạt động để đồng bộ.');

    const weekDates = generateWeeklyDates(range.start, range.end);
    const allSchedules = [];
    let successCount = 0;
    const failedStudents = [];

    const startBound = new Date(`${range.start}T00:00:00+07:00`).getTime();
    const endBound = new Date(`${range.end}T23:59:59+07:00`).getTime();

    for (let i = 0; i < list.length; i += 5) {
      const chunk = list.slice(i, i + 5);
      if (progressEl) {
        const pct = Math.round((i / list.length) * 100);
        progressEl.innerHTML = `<span class="spin"></span> Đang xử lý: ${i}/${list.length} sinh viên (${pct}%)…`;
      }

      await Promise.all(chunk.map(async stu => {
        try {
          const stuSchedules = [];
          for (let w = 0; w < weekDates.length; w++) {
            await sleep(100);
            const wDate = `${weekDates[w]}T00:00:00+07:00`;
            const res = await fetch('https://tapi.lhu.edu.vn/calen/auth/XemLich_LichSinhVien', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json; charset=utf-8' },
              body: JSON.stringify({ StudentID: stu.mssv, Ngay: wDate, PageIndex: 1, PageSize: 100 })
            });
            if (!res.ok) {
              let message = `ME trả lỗi HTTP ${res.status} ở tuần ${weekDates[w]}.`;
              try { message = (await res.json()).Message || message; } catch (e) {}
              throw new Error(message);
            }
            const json = await res.json();
            if (!json.data?.[0]?.[0]?.HoTen || !Array.isArray(json.data?.[2])) {
              throw new Error(`ME trả dữ liệu không đầy đủ ở tuần ${weekDates[w]}.`);
            }
            json.data[2].forEach(c => {
                  const sTime = normalizeMeTime(c.ThoiGianBD);
                  const eTime = normalizeMeTime(c.ThoiGianKT);
                  const sTimeMs = new Date(sTime).getTime();
                  if (sTimeMs >= startBound && sTimeMs <= endBound) {
                    stuSchedules.push({
                      mssv: stu.mssv,
                      subject_name: (c.TenMonHoc || 'Chưa rõ').trim(),
                      room_name: (c.TenPhong || 'Online').trim(),
                      teacher_name: (c.GiaoVien || '').trim(),
                      start_time: sTime,
                      end_time: eTime,
                      day_of_week: c.Thu || 0,
                      buoi: Number(c.Buoi) || null,
                      tinh_trang: Number(c.TinhTrang) || 0
                    });
                  }
            });
          }
          const dedupedStu = deduplicateSchedules(stuSchedules);
          allSchedules.push(...dedupedStu);
          successCount++;
        } catch (e) {
          failedStudents.push(stu.mssv);
          console.warn('Đồng bộ thất bại MSSV ' + stu.mssv, e);
        }
      }));
    }

    if (failedStudents.length) {
      const shown = failedStudents.slice(0, 8).join(', ');
      const more = failedStudents.length > 8 ? ` và ${failedStudents.length - 8} MSSV khác` : '';
      throw new Error(`ME đồng bộ lỗi ${failedStudents.length}/${list.length} sinh viên (${shown}${more}). Không lưu dữ liệu để giữ nguyên lịch cũ.`);
    }

    const finalDeduped = deduplicateSchedules(allSchedules);

    const { data: syncRes, error: syncErr } = await supabase.rpc('admin_sync_student_schedules_for_range', {
      p_schedules: finalDeduped,
      p_from_date: range.start,
      p_to_date: range.end,
      p_mssv: null
    });

    if (syncErr || !syncRes?.ok) {
      throw new Error(syncRes?.message || syncErr?.message || 'Lỗi khi lưu lịch vào Supabase.');
    }

    localStorage.setItem('last_me_sync_range', Date.now().toString());
    localStorage.setItem('last_me_sync', Date.now().toString());
    if (progressEl) {
      progressEl.innerHTML = `<span style="color:var(--ok)">✅ Đã đồng bộ thành công ${syncRes.count} tiết học trong khoảng ${range.start} → ${range.end}!</span>`;
    }
    if (!quiet) toast('ok', 'Đồng bộ hoàn tất!', `Đã cập nhật ${syncRes.count} tiết học cho ${successCount} sinh viên. Lịch ngoài khoảng này được giữ nguyên.`);

    refreshEmbeddedMeTimetable();
    await loadTodaySchoolSchedule();
    return true;

  } catch (err) {
    console.error('syncSchedulesForConfiguredRange error:', err);
    if (progressEl) {
      progressEl.innerHTML = `<span style="color:var(--err)">❌ Lỗi đồng bộ: ${escapeHtml(err.message)}</span>`;
    }
    toast('err', 'Đồng bộ thất bại', err.message);
    return false;
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = oldText; }
  }
}

async function syncSchedulesFromME(isAuto=false,targetDate=null,preserveOtherDays=false,sourceButton=null,quietSuccess=false){
  const btn=sourceButton||document.getElementById('btnSyncME');const oldText=btn?btn.innerHTML:'';
  if (!targetDate) return syncSchedulesForConfiguredRange(btn, isAuto);
  if(btn){btn.disabled=true;btn.innerHTML='<span class="spin"></span> Đang đồng bộ…';}
  if(!isAuto)toast('info','Đang kết nối ME…','Đang lấy thời khóa biểu '+(targetDate?'ngày '+targetDate:'mới nhất')+' cho '+(students?.length||31)+' sinh viên.');
  try{
    const list=students?.length?students:[
      {mssv:'123000555'},{mssv:'123000078'},{mssv:'125001579'},{mssv:'124000534'},
      {mssv:'125001875'},{mssv:'124000737'},{mssv:'125001809'},{mssv:'124001238'},
      {mssv:'124001851'},{mssv:'124000354'},{mssv:'124001589'},{mssv:'125000568'},
      {mssv:'125002381'},{mssv:'123000651'},{mssv:'125001648'},{mssv:'125000372'},
      {mssv:'123000722'},{mssv:'123001058'},{mssv:'123000185'},{mssv:'123000872'},
      {mssv:'125000798'},{mssv:'123001188'},{mssv:'125000550'},{mssv:'123000432'},
      {mssv:'123000375'},{mssv:'123001394'},{mssv:'125000890'},{mssv:'125001087'},
      {mssv:'124001273'},{mssv:'122000426'},{mssv:'125001343'}
    ];
    const allSchedules=[];let successfulCalendarResponses=0;const failedCalendarStudents=[];
    const requestDate=targetDate?`${targetDate}T00:00:00+07:00`:new Date().toISOString();
    for(let i=0;i<list.length;i+=6){
      const chunk=list.slice(i,i+6);
      const results=await Promise.all(chunk.map(async student=>{
        try{
          const res=await fetch('https://tapi.lhu.edu.vn/calen/auth/XemLich_LichSinhVien',{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify({StudentID:student.mssv,Ngay:requestDate,PageIndex:1,PageSize:100})});
          if(!res.ok){failedCalendarStudents.push(student.mssv);return [];}
          const json=await res.json(),items=json.data?.[2];if(!Array.isArray(items)){failedCalendarStudents.push(student.mssv);return [];}
          successfulCalendarResponses++;
          return items.map(c=>{
            const normalizeTime=value=>{let time=String(value||'').trim().replace(' ','T');if(/[+-]\d{2}$/.test(time))time+=':00';if(/[zZ]$|[+-]\d{2}:?\d{2}$/.test(time))return time;return time+'+07:00';};
            const start=normalizeTime(c.ThoiGianBD),end=normalizeTime(c.ThoiGianKT);
            return {mssv:student.mssv,subject_name:(c.TenMonHoc||'Chưa rõ').trim(),room_name:(c.TenPhong||'Online').trim(),teacher_name:(c.GiaoVien||'').trim(),start_time:start,end_time:end,day_of_week:c.Thu||0,buoi:Number(c.Buoi)||null,tinh_trang:Number(c.TinhTrang)||0};
          });
        }catch(e){failedCalendarStudents.push(student.mssv);console.warn('Lỗi lấy lịch MSSV '+student.mssv,e);return [];}
      }));
      results.forEach(rows=>allSchedules.push(...rows));
    }
    if(!successfulCalendarResponses)throw new Error('Không kết nối được ME hoặc ME không trả dữ liệu hợp lệ.');
    if(preserveOtherDays&&targetDate){
      if(failedCalendarStudents.length)throw new Error(`ME chưa trả đủ lịch (${failedCalendarStudents.length}/${list.length} sinh viên). Lịch cũ được giữ nguyên; hãy thử đồng bộ lại.`);
      const dateRows=allSchedules.filter(r=>r.start_time&&vietnamDateKeyFromTimestamp(r.start_time)===targetDate);
      const {data,error}=await supabase.rpc('admin_sync_student_schedules_for_date',{p_schedules:dateRows,p_date:targetDate});
      if(error||!data?.ok)throw new Error(data?.message||error?.message||'Không thể cập nhật lịch ngày đã chọn.');
      localStorage.setItem('last_me_sync_'+targetDate,Date.now().toString());
      if(!quietSuccess)toast('ok','Lịch ngày mai đã cập nhật',`Đồng bộ ${data.count} tiết học ngày ${targetDate} từ ME.`);
    }else{
      if(!allSchedules.length)throw new Error('ME không trả về lịch học để đồng bộ.');
      const {data,error}=await supabase.rpc('admin_sync_student_schedules',{p_schedules:allSchedules});
      if(error||!data?.ok)throw new Error(data?.message||error?.message||'Lỗi khi lưu vào Supabase.');
      localStorage.setItem('last_me_sync',Date.now().toString());
      toast('ok','Đã đồng bộ xong!',`Đã cập nhật ${data.count} tiết học từ ME.`);
    }
    refreshEmbeddedMeTimetable();
    await loadTodaySchoolSchedule();
    return true;
  }catch(err){console.error('syncSchedulesFromME error:',err);toast('err','Đồng bộ thất bại',err.message);return false;}
  finally{if(btn){btn.disabled=false;btn.innerHTML=oldText;}}
}
function startCountdown(){
  clearInterval(countdownTimer);
  tickCountdown();
  countdownTimer = setInterval(tickCountdown, 1000);
}
let _autoPhaseSyncing = false;
const SCHEDULED_SHIFT_PRESETS = {
  morning: {
    shift_code: 'morning',
    label: 'Ca Sáng',
    openTime: '07:30',
    startTime: '08:00',
    checkoutTime: '11:30',
    closeTime: '12:00'
  },
  afternoon: {
    shift_code: 'afternoon',
    label: 'Ca Chiều',
    openTime: '12:30',
    startTime: '13:30',
    checkoutTime: '16:00',
    closeTime: '16:30'
  },
  evening: {
    shift_code: 'evening',
    label: 'Ca Tối',
    openTime: '16:30',
    startTime: '17:00',
    checkoutTime: '19:30',
    closeTime: '20:00'
  }
};

function buildVnIsoTimestamp(dateKey, hhmm) {
  const d = String(dateKey || '').trim();
  const t = String(hhmm || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
  if (!/^\d{2}:\d{2}(:\d{2})?$/.test(t)) return '';
  const timePart = t.length === 5 ? `${t}:00` : t;
  return `${d}T${timePart}+07:00`;
}

function buildScheduledPresetPayload(dateKey, shiftCode) {
  const preset = SCHEDULED_SHIFT_PRESETS[shiftCode];
  if (!preset) throw new Error(`Preset ca không hợp lệ: ${shiftCode}`);
  const d = String(dateKey || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new Error('Ngày không hợp lệ (YYYY-MM-DD).');
  const [yyyy, mm, dd] = d.split('-');
  return {
    p_name: `${preset.label} (${dd}/${mm}/${yyyy})`,
    p_shift_code: preset.shift_code,
    p_open_at: buildVnIsoTimestamp(d, preset.openTime),
    p_shift_start_at: buildVnIsoTimestamp(d, preset.startTime),
    p_checkout_start_at: buildVnIsoTimestamp(d, preset.checkoutTime),
    p_close_at: buildVnIsoTimestamp(d, preset.closeTime)
  };
}

function validateScheduledSessionTimes({ openAt, shiftStartAt, checkoutStartAt, closeAt }) {
  const oTs = openAt ? new Date(openAt).getTime() : NaN;
  const sTs = shiftStartAt ? new Date(shiftStartAt).getTime() : NaN;
  const cTs = checkoutStartAt ? new Date(checkoutStartAt).getTime() : NaN;
  const eTs = closeAt ? new Date(closeAt).getTime() : NaN;
  if ([oTs, sTs, cTs, eTs].some(v => Number.isNaN(v))) {
    return { ok: false, message: 'Vui lòng nhập đầy đủ và hợp lệ cả 4 mốc thời gian.' };
  }
  if (oTs > sTs) {
    return { ok: false, message: 'Giờ mở phải trước hoặc bằng giờ vào ca đúng giờ.' };
  }
  if (sTs >= cTs) {
    return { ok: false, message: 'Giờ vào ca phải trước giờ bắt đầu Checkout.' };
  }
  if (cTs >= eTs) {
    return { ok: false, message: 'Giờ bắt đầu Checkout phải trước giờ tự đóng & chốt phạt.' };
  }
  return { ok: true };
}

function extractVnDateAndTime(iso) {
  if (!iso) return { dateKey: '', timeKey: '' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { dateKey: '', timeKey: '' };
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(d);
  const get = type => parts.find(p => p.type === type)?.value || '';
  const yyyy = get('year');
  const mm = get('month');
  const dd = get('day');
  const hhRaw = get('hour');
  const hh = hhRaw === '24' ? '00' : hhRaw;
  const mi = get('minute');
  return {
    dateKey: (yyyy && mm && dd) ? `${yyyy}-${mm}-${dd}` : '',
    timeKey: (hh && mi) ? `${hh}:${mi}` : ''
  };
}

function classifyScheduledSessionItem(item) {
  const st = String(item?.status || '').toLowerCase();
  if (st === 'cancelled') {
    return { visible: false, active: false, state: 'cancelled', label: '', canEdit: false, canDelete: false };
  }
  if (st === 'closed' || (st === 'opened' && item?.session_is_open === false)) {
    return { visible: true, active: false, state: 'closed', label: '✅ Đã đóng', canEdit: false, canDelete: false };
  }
  if (st === 'opened' || st === 'running' || st === 'active') {
    return { visible: true, active: true, state: 'running', label: '🟢 Đang chạy', canEdit: true, canDelete: true };
  }
  return { visible: true, active: true, state: 'scheduled', label: '⏳ Chờ mở', canEdit: true, canDelete: true };
}

let _currentSchedShiftCode = 'morning';
let _schedFormInitialized = false;
let _schedNameUserEdited = false;
let _editingScheduledId = null;
let _scheduledSessionsMap = new Map();

function _formatSchedTimeVn(iso) {
  const { timeKey } = extractVnDateAndTime(iso);
  return timeKey || '--:--';
}

function _formatSchedDateVn(iso) {
  const { dateKey } = extractVnDateAndTime(iso);
  if (!dateKey) return '—';
  const [yyyy, mm, dd] = dateKey.split('-');
  return `${dd}/${mm}/${yyyy}`;
}

function _syncSchedPresetButtons(shiftCode) {
  document.querySelectorAll('#scheduledSessionsCard [data-sched-preset]').forEach(btn => {
    const active = btn.getAttribute('data-sched-preset') === shiftCode;
    btn.style.background = active ? 'rgba(37,99,235,0.12)' : '';
    btn.style.borderColor = active ? '#2563eb' : '';
    btn.style.color = active ? '#1d4ed8' : '';
  });
}

function _highlightEditingScheduledRow() {
  document.querySelectorAll('#scheduledSessionsList [data-sched-id]').forEach(row => {
    const isEditing = Boolean(_editingScheduledId && row.getAttribute('data-sched-id') === _editingScheduledId);
    row.style.border = isEditing ? '1.5px solid #2563eb' : '1px solid var(--border)';
    row.style.background = isEditing ? 'rgba(37,99,235,0.06)' : 'var(--surface-2)';
  });
}

function _setScheduledEditUi(item) {
  const banner = document.getElementById('schedEditBanner');
  const bannerText = document.getElementById('schedEditBannerText');
  const submitBtn = document.getElementById('btnCreateScheduledSession');
  const cancelBtn = document.getElementById('btnCancelEditScheduled');
  const fullDayBtn = document.getElementById('btnCreateFullDayScheduled');

  if (item) {
    _editingScheduledId = item.id;
    const isRunning = String(item.status || '').toLowerCase() === 'opened';
    if (banner) banner.style.display = 'flex';
    if (bannerText) {
      bannerText.textContent = isRunning
        ? `✏️ Đang sửa lịch đang chạy: ${item.session_name || 'Phiên tự động'} (sẽ đồng bộ phiên hiện tại)`
        : `✏️ Đang chỉnh sửa lịch: ${item.session_name || 'Phiên tự động'}`;
    }
    if (submitBtn) submitBtn.textContent = '💾 Lưu thay đổi';
    if (cancelBtn) cancelBtn.style.display = 'inline-flex';
    if (fullDayBtn) fullDayBtn.style.display = 'none';
  } else {
    _editingScheduledId = null;
    if (banner) banner.style.display = 'none';
    if (submitBtn) submitBtn.textContent = '+ Đặt lịch ca này';
    if (cancelBtn) cancelBtn.style.display = 'none';
    if (fullDayBtn) fullDayBtn.style.display = '';
  }
  _highlightEditingScheduledRow();
}

function editScheduledSession(id) {
  const item = _scheduledSessionsMap.get(id);
  if (!item) return;

  // Mở rộng khung form nếu đang thu gọn
  const body = document.getElementById('scheduledSessionsBody');
  const toggleBtn = document.getElementById('btnToggleSchedBody');
  if (body && body.style.display === 'none') {
    body.style.display = 'flex';
    if (toggleBtn) toggleBtn.textContent = '▾ Thu gọn';
  }

  const openParts = extractVnDateAndTime(item.open_at);
  const startParts = extractVnDateAndTime(item.shift_start_at);
  const coParts = extractVnDateAndTime(item.checkout_start_at);
  const closeParts = extractVnDateAndTime(item.close_at);

  const dateEl = document.getElementById('schedDate');
  const nameEl = document.getElementById('schedName');
  const openEl = document.getElementById('schedOpenTime');
  const startEl = document.getElementById('schedStartTime');
  const coEl = document.getElementById('schedCheckoutTime');
  const closeEl = document.getElementById('schedCloseTime');

  if (dateEl && openParts.dateKey) dateEl.value = openParts.dateKey;
  if (nameEl) nameEl.value = item.session_name || '';
  if (openEl && openParts.timeKey) openEl.value = openParts.timeKey;
  if (startEl && startParts.timeKey) startEl.value = startParts.timeKey;
  if (coEl && coParts.timeKey) coEl.value = coParts.timeKey;
  if (closeEl && closeParts.timeKey) closeEl.value = closeParts.timeKey;

  _currentSchedShiftCode = item.shift_code || 'custom';
  _schedNameUserEdited = true;
  _syncSchedQuickDateActive(openParts.dateKey);
  _syncSchedPresetButtons(_currentSchedShiftCode);
  _setScheduledEditUi(item);

  const card = document.getElementById('scheduledSessionsCard');
  if (card && typeof card.scrollIntoView === 'function') {
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  if (nameEl && typeof nameEl.focus === 'function') {
    nameEl.focus();
  }
}
window.editScheduledSession = editScheduledSession;

function cancelEditScheduledSession(keepForm) {
  _setScheduledEditUi(null);
  if (!keepForm) {
    applyScheduledPreset('morning');
  }
}
window.cancelEditScheduledSession = cancelEditScheduledSession;

function toggleScheduledSessionsBody() {
  const body = document.getElementById('scheduledSessionsBody');
  const btn = document.getElementById('btnToggleSchedBody');
  if (!body) return;
  const isHidden = body.style.display === 'none';
  body.style.display = isHidden ? 'flex' : 'none';
  if (btn) btn.textContent = isHidden ? '▾ Thu gọn' : '▸ Mở rộng';
}
window.toggleScheduledSessionsBody = toggleScheduledSessionsBody;

function markSchedCustomIfEdited() {
  _schedNameUserEdited = true;
}
window.markSchedCustomIfEdited = markSchedCustomIfEdited;

function _syncSchedQuickDateActive(dateKey) {
  const today = typeof getVietnamDateKey === 'function' ? getVietnamDateKey(0) : getVnDateKey();
  const tomorrow = typeof getVietnamDateKey === 'function' ? getVietnamDateKey(1) : today;
  const bToday = document.getElementById('btnSchedToday');
  const bTomorrow = document.getElementById('btnSchedTomorrow');
  if (bToday) bToday.style.borderColor = dateKey === today ? '#2563eb' : '';
  if (bTomorrow) bTomorrow.style.borderColor = dateKey === tomorrow ? '#2563eb' : '';
}

function initScheduledSessionsForm() {
  if (_schedFormInitialized) return;
  const dateEl = document.getElementById('schedDate');
  if (!dateEl) return;
  _schedFormInitialized = true;
  const today = typeof getVietnamDateKey === 'function' ? getVietnamDateKey(0) : getVnDateKey();
  if (!dateEl.value) dateEl.value = today;
  _syncSchedQuickDateActive(dateEl.value);
  applyScheduledPreset('morning');
}
window.initScheduledSessionsForm = initScheduledSessionsForm;

function setSchedQuickDate(offsetDays) {
  const dateKey = typeof getVietnamDateKey === 'function' ? getVietnamDateKey(offsetDays) : getVnDateKey(Date.now() + offsetDays * 86400000);
  const dateEl = document.getElementById('schedDate');
  if (dateEl) dateEl.value = dateKey;
  onSchedDateChange();
}
window.setSchedQuickDate = setSchedQuickDate;

function onSchedDateChange() {
  const dateEl = document.getElementById('schedDate');
  const dateKey = dateEl?.value || (typeof getVietnamDateKey === 'function' ? getVietnamDateKey(0) : '');
  _syncSchedQuickDateActive(dateKey);
  if (!_schedNameUserEdited && SCHEDULED_SHIFT_PRESETS[_currentSchedShiftCode] && dateKey) {
    const [yyyy, mm, dd] = dateKey.split('-');
    const nameEl = document.getElementById('schedName');
    if (nameEl) nameEl.value = `${SCHEDULED_SHIFT_PRESETS[_currentSchedShiftCode].label} (${dd}/${mm}/${yyyy})`;
  }
}
window.onSchedDateChange = onSchedDateChange;

function applyScheduledPreset(shiftCode) {
  const preset = SCHEDULED_SHIFT_PRESETS[shiftCode];
  if (!preset) return;
  _currentSchedShiftCode = preset.shift_code;
  _schedNameUserEdited = false;
  const dateEl = document.getElementById('schedDate');
  const today = typeof getVietnamDateKey === 'function' ? getVietnamDateKey(0) : getVnDateKey();
  const dateKey = (dateEl && dateEl.value) ? dateEl.value : today;
  if (dateEl && !dateEl.value) dateEl.value = dateKey;

  const [yyyy, mm, dd] = dateKey.split('-');
  const nameEl = document.getElementById('schedName');
  const openEl = document.getElementById('schedOpenTime');
  const startEl = document.getElementById('schedStartTime');
  const coEl = document.getElementById('schedCheckoutTime');
  const closeEl = document.getElementById('schedCloseTime');
  if (nameEl) nameEl.value = `${preset.label} (${dd}/${mm}/${yyyy})`;
  if (openEl) openEl.value = preset.openTime;
  if (startEl) startEl.value = preset.startTime;
  if (coEl) coEl.value = preset.checkoutTime;
  if (closeEl) closeEl.value = preset.closeTime;

  _syncSchedPresetButtons(shiftCode);
}
window.applyScheduledPreset = applyScheduledPreset;

async function loadScheduledSessions() {
  const listEl = document.getElementById('scheduledSessionsList');
  const badgeEl = document.getElementById('scheduledSessionsCountBadge');
  if (!listEl) return;
  try {
    const { data, error } = await supabase.rpc('admin_list_scheduled_sessions', { p_include_past: false });
    if (error || !data?.ok) {
      listEl.innerHTML = `<div style="font-size:12px;color:var(--err);padding:4px 0">Không tải được lịch phiên: ${escapeHtml(data?.message || error?.message || 'Lỗi không xác định')}</div>`;
      return;
    }
    const items = Array.isArray(data.items) ? data.items : [];
    const visibleItems = items
      .map(item => ({ item, meta: classifyScheduledSessionItem(item) }))
      .filter(entry => entry.meta.visible);
    _scheduledSessionsMap = new Map(visibleItems.map(({ item }) => [item.id, item]));

    if (_editingScheduledId) {
      const stillEditable = visibleItems.some(entry => entry.item.id === _editingScheduledId && entry.meta.canEdit);
      if (!stillEditable) _setScheduledEditUi(null);
    }

    const activeCount = visibleItems.filter(entry => entry.meta.active).length;

    if (badgeEl) {
      badgeEl.textContent = activeCount ? `${activeCount} lịch sắp tới` : 'Chưa có lịch hẹn';
    }
    if (!visibleItems.length) {
      listEl.innerHTML = '<div style="font-size:12px;color:var(--muted);padding:4px 0">Chưa có lịch phiên nào được hẹn. Chọn ca hoặc bấm <b>⚡ Tạo nhanh 3 ca ngày này</b>.</div>';
      return;
    }
    listEl.innerHTML = visibleItems.map(({ item, meta }) => {
      let pillStyle = 'background:#fef3c7;color:#b45309;border:1px solid #fde68a';
      if (meta.state === 'running') {
        pillStyle = 'background:#dcfce7;color:#15803d;border:1px solid #bbf7d0';
      } else if (meta.state === 'closed') {
        pillStyle = 'background:#f1f5f9;color:#475569;border:1px solid #cbd5e1';
      }
      const pillHtml = `<span style="font-size:11px;font-weight:800;padding:2px 8px;border-radius:99px;${pillStyle};white-space:nowrap">${meta.label}</span>`;
      const editBtnHtml = meta.canEdit
        ? `<button type="button" class="btn btn-secondary btn-sm" onclick="editScheduledSession('${escapeJsAttr(item.id)}')" style="padding:4px 9px;font-size:11.5px;white-space:nowrap;border-color:rgba(37,99,235,0.35);color:#1d4ed8">✏️ Sửa</button>`
        : '';
      const deleteBtnHtml = meta.canDelete
        ? `<button type="button" class="btn btn-danger btn-sm" onclick="deleteScheduledSession('${escapeJsAttr(item.id)}')" style="padding:4px 9px;font-size:11.5px;white-space:nowrap">🗑 Xóa</button>`
        : '';
      const actionsHtml = (editBtnHtml || deleteBtnHtml)
        ? `<div style="display:flex;align-items:center;gap:6px;flex-shrink:0">${editBtnHtml}${deleteBtnHtml}</div>`
        : '';
      const isEditing = Boolean(_editingScheduledId && item.id === _editingScheduledId);
      const rowBorder = isEditing ? '1.5px solid #2563eb' : '1px solid var(--border)';
      const rowBg = isEditing ? 'rgba(37,99,235,0.06)' : 'var(--surface-2)';
      const dateStr = _formatSchedDateVn(item.open_at);
      const timeSummary = `Mở ${_formatSchedTimeVn(item.open_at)} · Vào ca ${_formatSchedTimeVn(item.shift_start_at)} · Checkout ${_formatSchedTimeVn(item.checkout_start_at)} · Đóng ${_formatSchedTimeVn(item.close_at)}`;
      return `
        <div data-sched-id="${escapeHtml(item.id)}" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:8px;background:${rowBg};border:${rowBorder}">
          <div style="min-width:0;flex:1">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              ${pillHtml}
              <strong style="font-size:12.5px;color:var(--text)">${escapeHtml(item.session_name || 'Phiên tự động')}</strong>
              <span style="font-size:11px;color:var(--muted)">📅 ${escapeHtml(dateStr)}</span>
            </div>
            <div style="font-size:11.5px;color:var(--muted);margin-top:3px">${escapeHtml(timeSummary)}</div>
          </div>
          ${actionsHtml}
        </div>
      `;
    }).join('');
  } catch (e) {
    console.warn('[loadScheduledSessions]', e);
    listEl.innerHTML = `<div style="font-size:12px;color:var(--err);padding:4px 0">Lỗi kết nối: ${escapeHtml(e.message)}</div>`;
  }
}
window.loadScheduledSessions = loadScheduledSessions;

async function createScheduledSession() {
  const btn = document.getElementById('btnCreateScheduledSession');
  const dateKey = document.getElementById('schedDate')?.value?.trim() || '';
  const name = document.getElementById('schedName')?.value?.trim() || '';
  const openTime = document.getElementById('schedOpenTime')?.value?.trim() || '';
  const startTime = document.getElementById('schedStartTime')?.value?.trim() || '';
  const checkoutTime = document.getElementById('schedCheckoutTime')?.value?.trim() || '';
  const closeTime = document.getElementById('schedCloseTime')?.value?.trim() || '';

  if (!dateKey) return toast('warn', 'Thiếu ngày', 'Vui lòng chọn ngày hẹn lịch.');
  if (!name) return toast('warn', 'Thiếu tên phiên', 'Vui lòng nhập tên phiên điểm danh.');

  const openAt = buildVnIsoTimestamp(dateKey, openTime);
  const shiftStartAt = buildVnIsoTimestamp(dateKey, startTime);
  const checkoutStartAt = buildVnIsoTimestamp(dateKey, checkoutTime);
  const closeAt = buildVnIsoTimestamp(dateKey, closeTime);

  const check = validateScheduledSessionTimes({ openAt, shiftStartAt, checkoutStartAt, closeAt });
  if (!check.ok) {
    return toast('warn', 'Thời gian không hợp lệ', check.message);
  }

  const isEditing = Boolean(_editingScheduledId);
  if (btn) btn.disabled = true;
  try {
    const rpcName = isEditing ? 'admin_update_scheduled_session' : 'admin_create_scheduled_session';
    const payload = {
      p_name: name,
      p_shift_code: _currentSchedShiftCode || 'custom',
      p_open_at: openAt,
      p_shift_start_at: shiftStartAt,
      p_checkout_start_at: checkoutStartAt,
      p_close_at: closeAt
    };
    if (isEditing) payload.p_id = _editingScheduledId;

    const { data, error } = await supabase.rpc(rpcName, payload);
    if (error || !data?.ok) {
      if (data?.code === 'OVERLAP') {
        toast('warn', 'Trùng khung giờ lịch', data.message || 'Khung giờ này bị trùng với một lịch phiên khác.');
      } else {
        toast('err', isEditing ? 'Cập nhật lịch thất bại' : 'Đặt lịch thất bại', data?.message || error?.message || 'Không thể lưu lịch phiên.');
      }
      return;
    }
    if (isEditing) {
      toast('ok', 'Đã cập nhật lịch phiên', `"${name}" (${openTime} → ${closeTime}).`);
      cancelEditScheduledSession();
    } else {
      toast('ok', 'Đã đặt lịch phiên', `"${name}" (${openTime} → ${closeTime}).`);
    }
    await loadScheduledSessions();
    await refreshAll();
  } catch (e) {
    toast('err', 'Lỗi kết nối', e.message);
  } finally {
    if (btn) btn.disabled = false;
  }
}
window.createScheduledSession = createScheduledSession;

async function createFullDayScheduledSessions() {
  const btn = document.getElementById('btnCreateFullDayScheduled');
  const today = typeof getVietnamDateKey === 'function' ? getVietnamDateKey(0) : getVnDateKey();
  const dateKey = document.getElementById('schedDate')?.value?.trim() || today;
  const [yyyy, mm, dd] = dateKey.split('-');
  if (!confirm(`Tạo nhanh cả 3 ca (Sáng 08:00–12:00, Chiều 13:30–17:00 [CO 16:00], Tối 17:00–20:00 [Mở 16:30]) cho ngày ${dd}/${mm}/${yyyy}?`)) return;

  if (btn) btn.disabled = true;
  let created = 0;
  let overlapped = 0;
  let failedMsg = '';
  try {
    for (const code of ['morning', 'afternoon', 'evening']) {
      const payload = buildScheduledPresetPayload(dateKey, code);
      const { data, error } = await supabase.rpc('admin_create_scheduled_session', payload);
      if (!error && data?.ok) {
        created++;
      } else if (data?.code === 'OVERLAP') {
        overlapped++;
      } else {
        failedMsg = data?.message || error?.message || 'Lỗi không xác định';
      }
    }
    if (created > 0) {
      const extra = overlapped > 0 ? ` (${overlapped} ca trùng lịch đã bỏ qua)` : '';
      toast('ok', `Đã tạo ${created}/3 ca`, `Lịch ngày ${dd}/${mm}/${yyyy} đã được lưu${extra}.`);
    } else if (overlapped > 0) {
      toast('warn', 'Lịch ngày này đã tồn tại', `Cả ${overlapped} ca đều trùng khung giờ với lịch hiện có.`);
    } else {
      toast('err', 'Tạo lịch thất bại', failedMsg || 'Không thể tạo lịch 3 ca.');
    }
    await loadScheduledSessions();
    await refreshAll();
  } catch (e) {
    toast('err', 'Lỗi kết nối', e.message);
  } finally {
    if (btn) btn.disabled = false;
  }
}
window.createFullDayScheduledSessions = createFullDayScheduledSessions;

async function deleteScheduledSession(id) {
  if (!id) return;
  if (!confirm('Xóa lịch hẹn phiên này?')) return;
  try {
    const { data, error } = await supabase.rpc('admin_delete_scheduled_session', { p_id: id });
    if (error || !data?.ok) {
      toast('err', 'Xóa lịch thất bại', data?.message || error?.message || 'Không thể xóa lịch.');
      return;
    }
    if (_editingScheduledId === id) {
      cancelEditScheduledSession();
    }
    toast('ok', 'Đã xóa lịch phiên', 'Lịch hẹn đã được gỡ bỏ.');
    await loadScheduledSessions();
  } catch (e) {
    toast('err', 'Lỗi kết nối', e.message);
  }
}
window.deleteScheduledSession = deleteScheduledSession;

function syncQrPanelPhaseUi(isCheckout) {
  const qrPanel = document.getElementById('qrPanel');
  const qrTitle = document.getElementById('qrPanelTitle');
  const qrBadge = document.getElementById('qrPhaseBadge');
  if (qrTitle) {
    qrTitle.textContent = isCheckout ? '🚪 Mã QR Checkout ra về' : '✅ Mã QR Check-in đầu ca';
  }
  if (qrBadge) {
    if (isCheckout) {
      qrBadge.textContent = '🔵 ĐANG QUÉT CHECKOUT RA VỀ';
      qrBadge.style.background = '#dbeafe';
      qrBadge.style.color = '#1d4ed8';
      qrBadge.style.borderColor = '#93c5fd';
    } else {
      qrBadge.textContent = '🟢 ĐANG QUÉT CHECK-IN ĐẦU CA';
      qrBadge.style.background = '#dcfce7';
      qrBadge.style.color = '#15803d';
      qrBadge.style.borderColor = '#86efac';
    }
  }
  if (qrPanel) {
    qrPanel.style.border = isCheckout ? '2px solid #2563eb' : '2px solid #16a34a';
  }
}
window.syncQrPanelPhaseUi = syncQrPanelPhaseUi;

function updateCheckoutPhaseButton() {
  const btn = document.getElementById('btnToggleCheckoutPhase');
  if (!btn) return;
  if (!currentSession || currentSession.is_open === false) {
    btn.style.display = 'none';
    return;
  }
  btn.style.display = 'inline-flex';
  const isCheckout = currentSession.phase === 'checkout';
  if (isCheckout) {
    btn.textContent = '↩ Quay lại Check-in';
    btn.setAttribute('onclick', "toggleSessionCheckoutPhase('checkin')");
    btn.dataset.targetPhase = 'checkin';
    btn.style.background = '#d97706';
    btn.style.borderColor = '#d97706';
    btn.style.color = '#fff';
  } else {
    btn.textContent = '🚪 Bật mã Checkout';
    btn.setAttribute('onclick', "toggleSessionCheckoutPhase('checkout')");
    btn.dataset.targetPhase = 'checkout';
    btn.style.background = '#2563eb';
    btn.style.borderColor = '#2563eb';
    btn.style.color = '#fff';
  }
}
window.updateCheckoutPhaseButton = updateCheckoutPhaseButton;

async function toggleSessionCheckoutPhase(targetPhase) {
  if (!currentSession?.id) {
    toast('warn', 'Chưa có phiên', 'Không có phiên đang mở để đổi pha.');
    return;
  }
  const nextPhase = targetPhase || (currentSession.phase === 'checkout' ? 'checkin' : 'checkout');
  const confirmMsg = nextPhase === 'checkout'
    ? 'Bật mã Checkout cho phiên hiện tại?\nMã QR sẽ chuyển sang pha Checkout để sinh viên quét ra về.'
    : 'Chuyển phiên quay lại pha Check-in?\nMã QR sẽ chuyển lại pha điểm danh đầu ca.';
  if (!confirm(confirmMsg)) return;

  const btn = document.getElementById('btnToggleCheckoutPhase');
  if (btn) btn.disabled = true;
  try {
    const { data, error } = await supabase.rpc('admin_set_session_phase', {
      p_session_id: String(currentSession.id),
      p_phase: nextPhase
    });
    if (error || !data?.ok) {
      toast('err', 'Đổi pha thất bại', data?.message || error?.message || 'Không thể chuyển pha phiên.');
      return;
    }
    currentSession.phase = data.phase || nextPhase;
    if (data.qr_token) currentSession.qr_token = data.qr_token;
    if (data.qr_born_at) currentSession.qr_born_at = data.qr_born_at;
    if (Object.prototype.hasOwnProperty.call(data, 'checkout_start_at')) {
      currentSession.checkout_start_at = data.checkout_start_at;
    }
    if (Object.prototype.hasOwnProperty.call(data, 'checkout_end_at')) {
      currentSession.checkout_end_at = data.checkout_end_at;
    }
    window.currentSession = currentSession;

    // Luôn bảo đảm khung QR đang hiển thị khi bật mã Check-in / Checkout
    const mainGrid = document.querySelector('.main-grid');
    if (mainGrid) mainGrid.style.gridTemplateColumns = '';
    const qrPanel = document.getElementById('qrPanel');
    if (qrPanel) qrPanel.style.display = '';
    const chip = document.getElementById('countdownChip');
    if (chip) chip.style.display = 'inline-flex';
    const btnClose = document.getElementById('btnCloseSession');
    if (btnClose) btnClose.style.display = '';

    renderQR();
    syncQrPanelPhaseUi(currentSession.phase === 'checkout');
    updateCheckoutPhaseButton();
    startCountdown();
    tickCountdown();
    await loadAttendance();
    renderAll();
    toast('ok',
      currentSession.phase === 'checkout' ? 'Đã bật mã Checkout' : 'Đã quay lại Check-in',
      currentSession.phase === 'checkout'
        ? 'Mã QR đã chuyển sang pha Checkout.'
        : 'Mã QR đã chuyển lại pha điểm danh Check-in.'
    );
  } catch (e) {
    toast('err', 'Lỗi kết nối', e.message);
  } finally {
    if (btn) btn.disabled = false;
  }
}
window.toggleSessionCheckoutPhase = toggleSessionCheckoutPhase;

function tickCountdown(){
  if (!currentSession || currentSession.is_open === false) return;
  const chip = document.getElementById('countdownChip');
  const txt = document.getElementById('countdownText');
  const warnEl = document.getElementById('qrWarning');
  const lateDisp = document.getElementById('sessionLateDisplay');
  const qrTitle = document.getElementById('qrPanelTitle');
  const sPill = document.getElementById('sessionBarPill');

  const start = new Date(currentSession.started_at).getTime();
  const now = typeof getServerNowMs === 'function' ? getServerNowMs() : Date.now();
  const coStartTs = currentSession.checkout_start_at ? new Date(currentSession.checkout_start_at).getTime() : null;
  const coEndTs = currentSession.checkout_end_at ? new Date(currentSession.checkout_end_at).getTime() : null;
  const isCheckout = currentSession.phase === 'checkout' || (coStartTs && now >= coStartTs);

  // Khi vừa vượt qua mốc checkout_start_at nhưng session local vẫn ở pha checkin -> sync ngay để nhận mã QR Checkout mới
  if (coStartTs && now >= coStartTs && currentSession.phase !== 'checkout' && !_autoPhaseSyncing) {
    _autoPhaseSyncing = true;
    refreshAll().finally(() => { _autoPhaseSyncing = false; });
    return;
  }

  syncQrPanelPhaseUi(isCheckout);
  if (sPill) {
    sPill.className = 'session-pill pill-on';
    sPill.innerHTML = isCheckout
      ? '<span class="net-dot"></span>🔵 Pha Checkout'
      : '<span class="net-dot"></span>Đang mở';
  }
  updateCheckoutPhaseButton();

  // Cập nhật hiển thị tiến độ đi muộn / checkout trên thanh Session Meta
  if (lateDisp) {
    if (isCheckout) {
      lateDisp.innerHTML = '<span style="color:#1d4ed8;font-weight:800">Đang mở Checkout (không quét = phạt 50.000đ)</span>';
    } else if (currentSession.shift_start_at) {
      const shiftStartTs = new Date(currentSession.shift_start_at).getTime();
      const shiftGraceEnd = shiftStartTs + 60000;
      if (now < shiftGraceEnd) {
        const leftUntilLate = Math.max(0, Math.ceil((shiftGraceEnd - now) / 1000));
        lateDisp.innerHTML = 'Vào ca ' + fmtClock(new Date(shiftStartTs)) + ' <span style="font-size:11.5px;color:var(--ok);font-weight:600">(còn ' + fmtTime(leftUntilLate) + ' đúng giờ)</span>';
      } else {
        const lateDiffMin = Math.max(1, Math.floor((now - shiftStartTs) / 60000));
        const finePreview = lateDiffMin <= 30 ? lateDiffMin * 1000 : 50000;
        const otPreview = typeof calcSessionOvertimeHours === 'function' ? calcSessionOvertimeHours(lateDiffMin, currentSession) : 0;
        const otTag = otPreview > 0 ? ' · Tăng ca +' + otPreview + 'h' : '';
        lateDisp.innerHTML = '<span style="font-size:11.5px;color:#b91c1c;font-weight:700">Trễ +' + lateDiffMin + 'p (Phạt ' + formatVnd(finePreview) + otTag + ')</span>';
      }
    } else {
      const lateMin = Math.max(1, currentSession.warn_before_min || 30);
      const lateDeadline = start + lateMin * 60000;
      const lateGraceEnd = lateDeadline + 60000;
      if (now < lateGraceEnd) {
        const leftUntilLate = Math.max(0, Math.ceil((lateGraceEnd - now) / 1000));
        lateDisp.innerHTML = lateMin + ' phút <span style="font-size:11.5px;color:var(--ok);font-weight:600">(còn ' + fmtTime(leftUntilLate) + ' đúng giờ)</span>';
      } else {
        const lateDiffMin = Math.max(1, Math.floor((now - lateDeadline) / 60000));
        lateDisp.innerHTML = lateMin + ' phút <span style="font-size:11.5px;color:#d97706;font-weight:700">(đang tính Đi muộn +' + lateDiffMin + 'p)</span>';
      }
    }
  }

  const end = coEndTs || (currentSession.duration_min ? start + currentSession.duration_min * 60000 : null);
  if (!end){ txt.textContent = '∞'; chip.className = 'countdown-chip'; warnEl.classList.remove('show'); return; }
  const left = Math.max(0, Math.floor((end - now) / 1000));
  if (left === 0){
    txt.textContent = '00:00'; chip.className = 'countdown-chip danger'; warnEl.classList.add('show');
    if (!_closingSession){ _closingSession = true; toast('warn', 'Phiên đã tự đóng', 'Hết thời gian mở phiên — đang chốt phạt.'); autoCloseSession(); }
    return;
  }
  txt.textContent = fmtTime(left);
  // Cảnh báo đỏ khi còn <= 5 phút (300s) đóng phiên, cảnh báo vàng khi còn <= 10 phút (600s)
  if (left <= 300){ chip.className = 'countdown-chip danger'; warnEl.classList.add('show'); }
  else if (left <= 600){ chip.className = 'countdown-chip warn'; warnEl.classList.remove('show'); }
  else { chip.className = 'countdown-chip'; warnEl.classList.remove('show'); }
}
function setupRealtime(){
  if (realtimeChannel) { supabase.removeChannel(realtimeChannel); }
  realtimeChannel = supabase.channel('admin-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance' }, async payload => {
      if (!currentSession) return;
      if (payload.new && payload.new.session_id !== currentSession.id) return;
      await loadAttendance(); renderAll();
      if (payload.eventType === 'INSERT' && payload.new.mssv && !_lastMssvSet.has(payload.new.mssv)){
        _lastMssvSet.add(payload.new.mssv);
        const s = students.find(x => x.mssv === payload.new.mssv);
        toast('ok', 'SV vừa điểm danh', (s?.name || payload.new.mssv) + ' · ' + fmtClock(new Date()));
      }
    }).subscribe();
}
function renderAll(){ updateStats(); renderTable(); renderGroupsTableIfVisible(); }
async function refreshAll(){
  initScheduledSessionsForm();
  await loadScheduledSessions();
  await loadSession();
  if (!currentSession){ showEmpty(); return; }
  const mainGrid = document.querySelector('.main-grid');
  if (mainGrid) mainGrid.style.gridTemplateColumns = '';
  const qrPanel = document.getElementById('qrPanel');
  if (qrPanel) qrPanel.style.display = '';
  const dz = document.querySelector('.danger-zone');
  if (dz) dz.style.display = 'flex';
  const btnClose = document.getElementById('btnCloseSession');
  if (btnClose) btnClose.style.display = '';
  const btnReopen = document.getElementById('btnReopenSession');
  if (btnReopen) btnReopen.style.display = 'none';
  const btnBack = document.getElementById('btnBackToActive');
  if (btnBack) btnBack.style.display = 'none';
  const chip = document.getElementById('countdownChip');
  if (chip) chip.style.display = 'inline-flex';
  const sPill = document.getElementById('sessionBarPill');
  if (sPill) {
    sPill.className = 'session-pill pill-on';
    sPill.innerHTML = '<span class="net-dot"></span>Đang mở';
  }
  const topbarPill = document.getElementById('topbarSessionPill');
  if (topbarPill) {
    topbarPill.className = 'session-pill pill-on';
    topbarPill.innerHTML = '<span class="net-dot"></span><span>Đang mở</span>';
  }
  showDashboard();
  switchSessionTab('students');
  document.getElementById('sessionBarName').textContent = currentSession.session_name;
  document.getElementById('sessionStartTime').textContent = new Date(currentSession.started_at).toLocaleString('vi-VN');
  document.getElementById('sessionIdDisplay').textContent = String(currentSession.id).slice(0, 8);
  document.getElementById('sessionDurationDisplay').textContent = currentSession.duration_min ? currentSession.duration_min + ' phút' : 'Không giới hạn';
  const lateDisp = document.getElementById('sessionLateDisplay');
  if (lateDisp) {
    const lateVal = currentSession.warn_before_min || localStorage.getItem('admin_late_minutes') || 30;
    lateDisp.textContent = lateVal + ' phút';
  }
  _lastMssvSet = new Set();
  await loadAttendance();
  Object.keys(attendanceMap).forEach(m => _lastMssvSet.add(m));
  renderQR(); updateCheckoutPhaseButton(); renderAll(); startCountdown();
  _closingSession = false;
}

window.backFromPastSession = async function() {
  await loadSession();
  if (currentSession && currentSession.id) {
    await refreshAll();
  } else {
    showEmpty();
    const rCard = document.getElementById('attendanceReportCard');
    if (rCard) rCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

window.viewPastSession = async function(sid, forceRefresh = false) {
  if (!sid) return;

  // Dừng ngay countdownTimer của phiên trước để không bao giờ tự đóng nhầm phiên đang mở khi xem lịch sử
  if (typeof countdownTimer !== 'undefined' && countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }

  // 1. Luôn tải đầy đủ cột phiên từ Supabase (tránh cache _todaySessionsMap thiếu qr_token/phase/duration_min)
  const { data: sess, error: sessErr } = await supabase.from('sessions').select('*').eq('id', sid).maybeSingle();
  if (sessErr || !sess) {
    toast('warn', 'Không tìm thấy phiên', 'Không thể tải thông tin phiên điểm danh này.');
    return;
  }

  // 2. Chuyển sang xem phiên trên toàn trang Dashboard to đầy đủ
  currentSession = sess;
  window.currentSession = sess;

  // Nếu phiên đang MỞ -> vẫn hiển thị đầy đủ khung Mã QR Check-in/Checkout + đồng hồ đếm ngược;
  // Chỉ ẩn QR & dàn rộng 100% khi xem lại phiên lịch sử ĐÃ ĐÓNG.
  const isOpenSession = Boolean(sess.is_open);
  const mainGrid = document.querySelector('.main-grid');
  if (mainGrid) mainGrid.style.gridTemplateColumns = isOpenSession ? '' : '1fr';
  const qrPanel = document.getElementById('qrPanel');
  if (qrPanel) qrPanel.style.display = isOpenSession ? '' : 'none';
  const dz = document.querySelector('.danger-zone');
  if (dz) dz.style.display = isOpenSession ? 'flex' : 'none';
  const btnClose = document.getElementById('btnCloseSession');
  if (btnClose) btnClose.style.display = isOpenSession ? '' : 'none';
  updateCheckoutPhaseButton();
  const btnReopen = document.getElementById('btnReopenSession');
  if (btnReopen) btnReopen.style.display = isOpenSession ? 'none' : 'inline-flex';
  const btnBack = document.getElementById('btnBackToActive');
  if (btnBack) {
    btnBack.style.display = 'inline-flex';
    btnBack.innerHTML = '← Quay lại danh sách';
  }
  const chip = document.getElementById('countdownChip');
  if (chip) chip.style.display = isOpenSession ? 'inline-flex' : 'none';

  const sPill = document.getElementById('sessionBarPill');
  if (sPill) {
    sPill.className = isOpenSession ? 'session-pill pill-on' : 'session-pill pill-off';
    sPill.innerHTML = isOpenSession
      ? (sess.phase === 'checkout' ? '<span class="net-dot"></span>🔵 Pha Checkout' : '<span class="net-dot"></span>Đang mở')
      : '<span class="net-dot"></span>Đã đóng';
  }

  const nameEl = document.getElementById('sessionBarName');
  if (nameEl) nameEl.textContent = sess.session_name || 'Phiên điểm danh';
  const startEl = document.getElementById('sessionStartTime');
  if (startEl) startEl.textContent = sess.started_at ? new Date(sess.started_at).toLocaleString('vi-VN') : '—';
  const idEl = document.getElementById('sessionIdDisplay');
  if (idEl) idEl.textContent = String(sess.id).slice(0, 8);
  const durEl = document.getElementById('sessionDurationDisplay');
  if (durEl) durEl.textContent = sess.duration_min ? sess.duration_min + ' phút' : 'Không giới hạn';
  const lateDisp = document.getElementById('sessionLateDisplay');
  if (lateDisp) lateDisp.textContent = (sess.warn_before_min || 30) + ' phút';

  // Hiển thị Dashboard to
  const emptyState = document.getElementById('emptyState');
  if (emptyState) emptyState.style.display = 'none';
  const dashboard = document.getElementById('dashboard');
  if (dashboard) dashboard.style.display = 'block';

  // Nạp dữ liệu điểm danh và hiển thị đầy đủ bảng sinh viên, bộ lọc, phân trang
  _lastMssvSet = new Set();
  await loadAttendance();
  Object.keys(attendanceMap).forEach(m => _lastMssvSet.add(m));
  if (isOpenSession) {
    renderQR();
    syncQrPanelPhaseUi(sess.phase === 'checkout');
    startCountdown();
    tickCountdown();
  }
  renderAll();
  switchSessionTab('students');

  // Cuộn mượt lên đầu dashboard to để người dùng xem và chỉnh sửa
  if (!forceRefresh) {
    dashboard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast('info', 'Xem toàn trang', `Đang mở toàn trang phiên: "${sess.session_name}"`);
  }
};

function formatPastSessionDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  }).format(date);
}

function formatShortFineVnd(vnd) {
  const n = Math.max(0, Math.round(Number(vnd) || 0));
  if (n === 0) return '0đ';
  if (n >= 1000 && n % 1000 === 0) return (n / 1000) + 'k';
  if (n >= 1000 && n % 100 === 0) return (n / 1000) + 'k';
  return n.toLocaleString('vi-VN') + 'đ';
}

function buildShortStudentNameMap(allStudents) {
  const lastWordCount = new Map();
  const list = Array.isArray(allStudents) ? allStudents : [];
  for (const s of list) {
    const parts = String(s.name || s.mssv || '').trim().split(/\s+/).filter(Boolean);
    const last = (parts[parts.length - 1] || '').toLowerCase();
    lastWordCount.set(last, (lastWordCount.get(last) || 0) + 1);
  }
  const map = new Map();
  for (const s of list) {
    const parts = String(s.name || s.mssv || '').trim().split(/\s+/).filter(Boolean);
    const last = parts[parts.length - 1] || String(s.mssv || '');
    const isDup = (lastWordCount.get(last.toLowerCase()) || 0) > 1;
    const shortName = isDup && parts.length >= 2 ? parts.slice(-2).join(' ') : last;
    map.set(String(s.mssv), shortName);
  }
  return map;
}

function buildQuickFineSummaryLine(finedEntries, allStudents) {
  const valid = (finedEntries || []).filter(e => Number(e.fineVnd) > 0 || Number(e.overtimeHours) > 0);
  if (!valid.length) return 'Không có ai bị phạt (0đ)';
  const shortMap = buildShortStudentNameMap(allStudents);
  const sorted = [...valid].sort((a, b) => (b.fineVnd - a.fineVnd) || ((b.overtimeHours || 0) - (a.overtimeHours || 0)) || String(a.name).localeCompare(String(b.name), 'vi'));
  return sorted.map(e => {
    const otSuffix = Number(e.overtimeHours) > 0 ? ` (+${Number(e.overtimeHours)}h bù)` : '';
    return `${shortMap.get(String(e.mssv)) || e.name} ${formatShortFineVnd(e.fineVnd)}${otSuffix}`;
  }).join(' - ');
}

function getAttendanceExportSortRank(st, category, fineVnd) {
  if (st === 'vắng có phép' && (category === 'Học trường' || category === 'Lịch ngoài')) return 0; // Đi học
  if (st === 'vắng có phép') return 1; // Vắng có phép (0đ)
  if ((st === 'có mặt' || st === 'đi muộn') && fineVnd === 0) return 2; // Có mặt / miễn phạt 0đ
  if (fineVnd > 0) return 3; // BỊ PHẠT (> 0đ) — gom chung 1 cụm ngay trên TỔNG CỘNG
  return 4; // Chưa quét (0đ)
}

window.copyFineSummaryLine = async function() {
  if (!currentSession) return toast('warn', 'Chưa có phiên', 'Vui lòng mở hoặc chọn một phiên điểm danh trước.');
  const activeList = (students || []).filter(s => s.is_active !== false);
  const fined = [];
  for (const s of activeList) {
    const a = attendanceMap[s.mssv];
    const fine = typeof computeAttendanceFineSnapshot === 'function' ? computeAttendanceFineSnapshot(a, currentSession) : { totalFineVnd: 0, overtimeHours: 0 };
    if (fine.totalFineVnd > 0 || fine.overtimeHours > 0) {
      fined.push({ mssv: s.mssv, name: s.name || s.mssv, fineVnd: fine.totalFineVnd, overtimeHours: fine.overtimeHours || 0 });
    }
  }
  const line = buildQuickFineSummaryLine(fined, activeList);
  try {
    await navigator.clipboard.writeText(line);
    toast('ok', 'Đã sao chép dòng phạt', line);
  } catch (_) {
    window.prompt('Copy dòng phạt nhanh bên dưới:', line);
  }
};

function getAttendanceExportStatus(status, category) {
  return status === 'vắng có phép' && (category === 'Học trường' || category === 'Lịch ngoài') ? 'Đi học' : status;
}

function getAttendanceExportCategory(category, status) {
  if (category === 'Admin') return 'Admin tích';
  if (category === 'Khuôn mặt') return 'Quét mặt';
  if (category === 'Xưởng') return 'Chưa quét';
  if (category === 'Học trường') return 'Lịch trường';
  if (category === 'Lịch ngoài') return 'Lịch ngoài';
  if (category === 'Xin nghỉ') return 'Nghỉ phép';
  if (status === 'có mặt' || status === 'đi muộn') return 'Quét QR';
  if (status === 'vắng không phép' || status === 'Chưa điểm danh') return 'Chưa quét';
  return category || '—';
}
window.getAttendanceExportCategory = getAttendanceExportCategory;

function applyAttendanceExportRowFill(worksheet, rowIndex, status, category, columnCount) {
  let rgb;
  if (status === 'vắng không phép') rgb = 'F4CCCC';
  else if (status === 'đi muộn') rgb = 'FFF2CC';
  else if (category === 'Học trường' || category === 'Lịch ngoài') rgb = 'D9EAD3';
  if (!rgb) return;

  for (let columnIndex = 0; columnIndex < columnCount; columnIndex++) {
    const address = XLSX.utils.encode_cell({ r: rowIndex, c: columnIndex });
    const cell = worksheet[address];
    if (cell) {
      cell.s = { ...(cell.s || {}), fill: { patternType: 'solid', fgColor: { rgb } } };
    }
  }
}

function styleAttendanceWorksheet(worksheet, opts) {
  const {
    colCount,
    titleRowIdx = 0,
    metaRowIndices = [],
    headerRowIdx = 4,
    dataStartIdx = 5,
    dataEndIdx = 4,
    totalRowIdx = null,
    centerCols = [],
    moneyCols = [],
    wrapCols = [],
    totalFineColIdx = null,
    rowStates = []
  } = opts;

  const thinBorder = {
    top: { style: 'thin', color: { rgb: 'CBD5E1' } },
    bottom: { style: 'thin', color: { rgb: 'CBD5E1' } },
    left: { style: 'thin', color: { rgb: 'CBD5E1' } },
    right: { style: 'thin', color: { rgb: 'CBD5E1' } }
  };

  // Merge & style Title Banner
  worksheet['!merges'] = worksheet['!merges'] || [];
  if (colCount > 1) {
    worksheet['!merges'].push({ s: { r: titleRowIdx, c: 0 }, e: { r: titleRowIdx, c: colCount - 1 } });
  }
  for (let c = 0; c < colCount; c++) {
    const addr = XLSX.utils.encode_cell({ r: titleRowIdx, c });
    if (!worksheet[addr]) worksheet[addr] = { t: 's', v: '' };
    worksheet[addr].s = {
      font: { name: 'Arial', sz: 13, bold: true, color: { rgb: 'FFFFFF' } },
      fill: { patternType: 'solid', fgColor: { rgb: '1E3A5F' } },
      alignment: { horizontal: 'center', vertical: 'center' }
    };
  }

  // Meta / Summary rows
  metaRowIndices.forEach(rIdx => {
    for (let c = 0; c < colCount; c++) {
      const addr = XLSX.utils.encode_cell({ r: rIdx, c });
      if (!worksheet[addr]) continue;
      const isLabel = typeof worksheet[addr].v === 'string' && worksheet[addr].v.endsWith(':');
      worksheet[addr].s = {
        font: { name: 'Arial', sz: 10, bold: isLabel || c === 0, color: { rgb: '1E293B' } },
        fill: { patternType: 'solid', fgColor: { rgb: 'F1F5F9' } },
        alignment: { horizontal: isLabel ? 'right' : 'left', vertical: 'center' }
      };
    }
  });

  // Table Header row
  for (let c = 0; c < colCount; c++) {
    const addr = XLSX.utils.encode_cell({ r: headerRowIdx, c });
    if (!worksheet[addr]) worksheet[addr] = { t: 's', v: '' };
    worksheet[addr].s = {
      font: { name: 'Arial', sz: 10.5, bold: true, color: { rgb: 'FFFFFF' } },
      fill: { patternType: 'solid', fgColor: { rgb: '2563EB' } },
      alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
      border: thinBorder
    };
  }

  // Data rows
  for (let r = dataStartIdx; r <= dataEndIdx; r++) {
    const meta = rowStates[r - dataStartIdx] || {};
    const isEven = (r - dataStartIdx) % 2 === 1;
    let fillRgb = isEven ? 'F8FAFC' : 'FFFFFF';
    if (meta.status === 'vắng không phép') fillRgb = 'F4CCCC';
    else if (meta.status === 'đi muộn') fillRgb = 'FFF2CC';
    else if (meta.category === 'Học trường' || meta.category === 'Lịch ngoài') fillRgb = 'D9EAD3';

    for (let c = 0; c < colCount; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (!worksheet[addr]) worksheet[addr] = { t: 's', v: '' };
      const isMoney = moneyCols.includes(c);
      const isCenter = centerCols.includes(c);
      const isWrap = wrapCols.includes(c);
      const isFinePositive = isMoney && Number(worksheet[addr].v || 0) > 0;
      if (isMoney && typeof worksheet[addr].v === 'number') {
        worksheet[addr].z = '#,##0';
      }
      worksheet[addr].s = {
        font: {
          name: 'Arial',
          sz: 10,
          bold: (c === totalFineColIdx && isFinePositive),
          color: { rgb: isFinePositive ? 'B91C1C' : '0F172A' }
        },
        fill: { patternType: 'solid', fgColor: { rgb: fillRgb } },
        alignment: {
          horizontal: isMoney ? 'right' : (isCenter ? 'center' : 'left'),
          vertical: 'center',
          wrapText: isWrap
        },
        border: thinBorder
      };
    }
  }

  // Totals row
  if (totalRowIdx !== null) {
    for (let c = 0; c < colCount; c++) {
      const addr = XLSX.utils.encode_cell({ r: totalRowIdx, c });
      if (!worksheet[addr]) worksheet[addr] = { t: 's', v: '' };
      const isMoney = moneyCols.includes(c);
      if (isMoney && typeof worksheet[addr].v === 'number') {
        worksheet[addr].z = '#,##0';
      }
      worksheet[addr].s = {
        font: {
          name: 'Arial',
          sz: 10.5,
          bold: true,
          color: { rgb: (c === totalFineColIdx && Number(worksheet[addr].v || 0) > 0) ? 'B91C1C' : '1E3A8A' }
        },
        fill: { patternType: 'solid', fgColor: { rgb: 'DBEAFE' } },
        alignment: { horizontal: isMoney ? 'right' : (c <= 2 ? 'center' : 'left'), vertical: 'center' },
        border: {
          top: { style: 'medium', color: { rgb: '2563EB' } },
          bottom: { style: 'medium', color: { rgb: '2563EB' } },
          left: thinBorder.left,
          right: thinBorder.right
        }
      };
    }
  }

  // Row heights
  const rowsMeta = [];
  rowsMeta[titleRowIdx] = { hpt: 28 };
  metaRowIndices.forEach(idx => { rowsMeta[idx] = { hpt: 20 }; });
  rowsMeta[headerRowIdx] = { hpt: 26 };
  for (let r = dataStartIdx; r <= dataEndIdx; r++) rowsMeta[r] = { hpt: 22 };
  if (totalRowIdx !== null) rowsMeta[totalRowIdx] = { hpt: 25 };
  worksheet['!rows'] = rowsMeta;
}
window.styleAttendanceWorksheet = styleAttendanceWorksheet;

function formatShortClockVn(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  }).format(d);
}
window.formatShortClockVn = formatShortClockVn;

window.exportPastSessionExcel = async function(sid, button) {
  const oldText = button?.innerHTML || '';
  if (button) { button.disabled = true; button.textContent = 'Đang xuất...'; }
  try {
    if (typeof XLSX === 'undefined') await loadSheetJS();

    const [{ data: attData, error: attError }, { data: sessionData }] = await Promise.all([
      supabase.from('attendance')
        .select('mssv,full_name,status,category,note,created_at,late_minutes,late_fine_vnd,checked_out_at,early_leave,early_leave_fine_vnd,absent_fine_vnd,total_fine_vnd,fine_override,fine_override_reason')
        .eq('session_id', sid)
        .order('mssv'),
      supabase.from('sessions')
        .select('session_name,started_at,is_open,checkout_start_at')
        .eq('id', sid)
        .maybeSingle()
    ]);

    if (attError) throw attError;

    const session = sessionData || window._todaySessionsMap?.[sid] || {};
    const sessionName = session.session_name || 'Phiên điểm danh';
    const startedTime = session.started_at ? formatPastSessionDateTime(session.started_at) : '—';

    const rowsByMssv = new Map((attData || []).map(row => [String(row.mssv), row]));
    const studentByMssv = new Map((students || []).map(student => [String(student.mssv), student]));
    (attData || []).forEach(row => {
      if (!studentByMssv.has(String(row.mssv))) studentByMssv.set(String(row.mssv), { mssv: row.mssv, name: row.full_name || row.mssv });
    });
    const rawEntries = Array.from(studentByMssv.values()).map(student => {
      const row = rowsByMssv.get(String(student.mssv));
      const cleanNoteRaw = typeof getStudentCleanNote === 'function' ? getStudentCleanNote(row?.note) : (row?.note || '');
      let st = row?.status || 'Chưa điểm danh';
      let cat = row?.category || '';
      // Nếu chưa điểm danh hoặc vắng K.phép mà ghi chú có ghi "có phép" -> hiểu là Vắng có phép (0đ)
      if ((st === 'Chưa điểm danh' || st === 'vắng không phép') && /có phép/i.test(cleanNoteRaw)) {
        st = 'vắng có phép';
        cat = 'Xin nghỉ';
      }
      const effectiveRow = row ? { ...row, status: st, category: cat } : (st === 'vắng có phép' ? { status: st, category: cat, total_fine_vnd: 0 } : null);
      const fine = typeof computeAttendanceFineSnapshot === 'function'
        ? computeAttendanceFineSnapshot(effectiveRow, session)
        : { lateMinutes: 0, lateFineVnd: 0, earlyLeave: false, earlyLeaveFineVnd: 0, absentFineVnd: st === 'vắng không phép' ? 100000 : 0, totalFineVnd: st === 'vắng không phép' ? 100000 : 0, overtimeHours: 0 };
      const rank = getAttendanceExportSortRank(st, cat, fine.totalFineVnd);
      return { student, row, st, cat, cleanNoteRaw, fine, rank };
    });

    // Gom nhóm: Đi học -> Vắng có phép -> Có mặt (0đ) -> BỊ PHẠT (giảm dần tiền phạt) -> Chưa quét (0đ)
    rawEntries.sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      if (a.rank === 3 && a.fine.totalFineVnd !== b.fine.totalFineVnd) {
        return b.fine.totalFineVnd - a.fine.totalFineVnd;
      }
      return String(a.student.name || a.student.mssv).localeCompare(String(b.student.name || b.student.mssv), 'vi');
    });

    let countPresent = 0, countLate = 0, countExcused = 0, countUnexcused = 0, countCheckedOut = 0;
    let sumLateFine = 0, sumEarlyFine = 0, sumAbsentFine = 0, sumTotalFine = 0;
    const finedForSummary = [];

    const rowStates = [];
    const tableRows = rawEntries.map((entry, idx) => {
      const { student, row, st, cat, cleanNoteRaw, fine } = entry;
      if (st === 'có mặt') countPresent++;
      else if (st === 'đi muộn') countLate++;
      else if (st === 'vắng có phép') countExcused++;
      else if (st === 'vắng không phép') countUnexcused++;
      if (row?.checked_out_at) countCheckedOut++;

      sumLateFine += fine.lateFineVnd;
      sumEarlyFine += fine.earlyLeaveFineVnd;
      sumAbsentFine += fine.absentFineVnd;
      sumTotalFine += fine.totalFineVnd;
      if (fine.totalFineVnd > 0 || fine.overtimeHours > 0) {
        finedForSummary.push({ mssv: student.mssv, name: student.name || row?.full_name || student.mssv, fineVnd: fine.totalFineVnd, overtimeHours: fine.overtimeHours || 0 });
      }

      const fineReason = fine.fineOverride && fine.fineOverrideReason ? fine.fineOverrideReason : '';
      const otNote = fine.overtimeHours > 0 ? `[Tăng ca bù: +${fine.overtimeHours}h]` : '';
      const exportNote = [otNote, cleanNoteRaw, fineReason && !cleanNoteRaw.includes(fineReason) ? `[Chỉnh phạt: ${fineReason}]` : ''].filter(Boolean).join(' · ');
      const checkinClock = (st === 'có mặt' || st === 'đi muộn') && row?.created_at ? formatShortClockVn(row.created_at) : '—';
      const checkoutClock = row?.checked_out_at
        ? formatShortClockVn(row.checked_out_at)
        : (fine.earlyLeave ? 'Về sớm' : ((st === 'có mặt' || st === 'đi muộn') ? 'Chưa CO' : '—'));

      rowStates.push({ status: st, category: cat });
      return [
        idx + 1,
        String(student.mssv || ''),
        String(student.name || row?.full_name || student.mssv || ''),
        getAttendanceExportStatus(st, cat),
        getAttendanceExportCategory(cat, st),
        checkinClock,
        checkoutClock,
        fine.lateMinutes > 0 ? fine.lateMinutes : 0,
        fine.lateFineVnd,
        fine.earlyLeaveFineVnd,
        fine.absentFineVnd,
        fine.totalFineVnd,
        exportNote || '—'
      ];
    });

    const totalSv = rawEntries.length;
    const attended = countPresent + countLate;
    const pRate = totalSv ? Math.round(attended * 100 / totalSv) : 0;
    const quickFineLine = buildQuickFineSummaryLine(finedForSummary, rawEntries.map(e => e.student));

    const totalRow = [
      '', 'TỔNG CỘNG', `${totalSv} sinh viên`, `Có mặt: ${attended}`, `Đã CO: ${countCheckedOut}`, '', '', '',
      sumLateFine, sumEarlyFine, sumAbsentFine, sumTotalFine, ''
    ];
    const quickCopyRow = ['COPY PHẠT:', quickFineLine, null, null, null, null, null, null, null, null, null, null, null];

    const sheetData = [
      ['BÁO CÁO ĐIỂM DANH & TIỀN PHẠT PHIÊN — LH-NAVIX ROBOCON'],
      ['Tên phiên:', sessionName, null, 'Mở phiên:', startedTime, null, 'Trạng thái:', session.is_open ? 'Đang mở' : 'Đã đóng', null, 'Tổng phạt:', sumTotalFine.toLocaleString('vi-VN') + 'đ', null, null],
      ['Tổng SV:', totalSv, 'Có mặt:', countPresent, 'Đi muộn:', countLate, 'Có phép:', countExcused, 'Vắng K.phép:', countUnexcused, 'Chuyên cần:', pRate + '%', null],
      [],
      ['STT', 'MSSV', 'Họ và tên', 'Trạng thái', 'Phân loại', 'Giờ vào', 'Giờ Checkout', 'Trễ (phút)', 'Phạt trễ (đ)', 'Phạt về sớm (đ)', 'Phạt vắng (đ)', 'Tổng phạt (đ)', 'Ghi chú'],
      ...tableRows,
      totalRow,
      [],
      quickCopyRow
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
    worksheet['!cols'] = [
      { wch: 6 },  // STT
      { wch: 14 }, // MSSV
      { wch: 26 }, // Họ và tên
      { wch: 17 }, // Trạng thái
      { wch: 13 }, // Phân loại
      { wch: 12 }, // Giờ vào
      { wch: 13 }, // Giờ Checkout
      { wch: 11 }, // Trễ (phút)
      { wch: 14 }, // Phạt trễ
      { wch: 16 }, // Phạt về sớm
      { wch: 14 }, // Phạt vắng
      { wch: 16 }, // Tổng phạt
      { wch: 30 }  // Ghi chú
    ];
    worksheet['!merges'] = [
      { s: { r: 1, c: 1 }, e: { r: 1, c: 2 } },
      { s: { r: 1, c: 4 }, e: { r: 1, c: 5 } },
      { s: { r: 1, c: 7 }, e: { r: 1, c: 8 } },
      { s: { r: 1, c: 10 }, e: { r: 1, c: 12 } }
    ];
    const dataStartIdx = 5;
    const dataEndIdx = 5 + tableRows.length - 1;
    const totalRowIdx = 5 + tableRows.length;
    const quickCopyRowIdx = totalRowIdx + 2;
    worksheet['!merges'].push({ s: { r: quickCopyRowIdx, c: 1 }, e: { r: quickCopyRowIdx, c: 12 } });
    worksheet['!autofilter'] = { ref: 'A5:M' + Math.max(5, dataEndIdx + 1) };

    styleAttendanceWorksheet(worksheet, {
      colCount: 13,
      titleRowIdx: 0,
      metaRowIndices: [1, 2],
      headerRowIdx: 4,
      dataStartIdx,
      dataEndIdx,
      totalRowIdx,
      centerCols: [0, 1, 3, 4, 5, 6, 7],
      moneyCols: [8, 9, 10, 11],
      wrapCols: [12],
      totalFineColIdx: 11,
      rowStates
    });

    // Style 1-click quick-copy fine summary row
    const qcLabelAddr = XLSX.utils.encode_cell({ r: quickCopyRowIdx, c: 0 });
    const qcValAddr = XLSX.utils.encode_cell({ r: quickCopyRowIdx, c: 1 });
    if (worksheet[qcLabelAddr]) {
      worksheet[qcLabelAddr].s = {
        font: { bold: true, color: { rgb: '92400E' }, sz: 10 },
        fill: { patternType: 'solid', fgColor: { rgb: 'FDE68A' } },
        alignment: { horizontal: 'center', vertical: 'center' }
      };
    }
    for (let c = 1; c < 13; c++) {
      const addr = XLSX.utils.encode_cell({ r: quickCopyRowIdx, c });
      if (!worksheet[addr]) worksheet[addr] = { t: 's', v: '' };
      worksheet[addr].s = {
        font: { bold: true, color: { rgb: '78350F' }, sz: 11 },
        fill: { patternType: 'solid', fgColor: { rgb: 'FEF3C7' } },
        alignment: { horizontal: 'left', vertical: 'center', wrapText: true }
      };
    }

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Điểm danh & Phạt');

    const safeName = sessionName.replace(/[<>:\"\/\\|?*]/g, '_').slice(0, 60);
    const dateStamp = typeof getVnDateKey === 'function'
      ? getVnDateKey(session.started_at || new Date())
      : new Date(session.started_at || Date.now()).toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
    XLSX.writeFile(workbook, `DiemDanh_${safeName}_${dateStamp}.xlsx`);
    toast('ok', 'Đã xuất file Excel', `Đã tải về "DiemDanh_${safeName}_${dateStamp}.xlsx" (Tổng phạt: ${sumTotalFine.toLocaleString('vi-VN')}đ).`);
  } catch (error) {
    toast('err', 'Xuất Excel thất bại', error.message || 'Không tạo được file .xlsx.');
  } finally {
    if (button) { button.disabled = false; button.innerHTML = oldText; }
  }
};
function runAdminStartupTask(name, task, onTimeout) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${name} phản hồi quá lâu.`)), 12000);
  });
  return Promise.race([task, timeout]).catch(error => {
    console.error(`[admin startup] ${name}:`, error);
    if (onTimeout) onTimeout(error);
  }).finally(() => clearTimeout(timer));
}

document.addEventListener('DOMContentLoaded', async () => {
  let user;
  try {
    user = await runAdminStartupTask('Xác thực tài khoản', checkAuth(), error => {
      const subtitle = document.getElementById('heroSessionSubtitle');
      if (subtitle) subtitle.textContent = 'Không kết nối được máy chủ xác thực. Vui lòng tải lại trang.';
      const rules = document.getElementById('roboconRulesList');
      if (rules) rules.innerHTML = '<div class="schedule-loading">Máy chủ xác thực phản hồi quá lâu. Vui lòng tải lại trang.</div>';
      const tasks = document.getElementById('overviewGroupTasksSummary');
      if (tasks) tasks.textContent = 'Chưa xác thực được tài khoản nên chưa thể tải nhiệm vụ.';
      const total = document.getElementById('kpiTotalStudents');
      if (total) total.textContent = '—';
    });
  } catch (error) {
    console.error('[admin startup] authentication failed:', error);
    return;
  }
  if (!user) return;

  const rulesContainer = document.getElementById('roboconRulesList');
  runAdminStartupTask('Nội quy xưởng', loadRoboconRules(), error => {
    if (rulesContainer) rulesContainer.innerHTML = `<div class="schedule-loading">${escapeHtml(error.message)} Vui lòng thử tải lại.</div>`;
  });

  runAdminStartupTask('Danh sách sinh viên và nhóm', (async () => {
    await loadStudents();
    await loadSemesterSettings();
    const kpiTotalEl = document.getElementById('kpiTotalStudents');
    if (kpiTotalEl) kpiTotalEl.textContent = students.filter(s => s.is_active !== false).length;
    await loadTeamGroups();
    if (teamAvailabilityTimer) clearInterval(teamAvailabilityTimer);
    teamAvailabilityTimer = setInterval(() => {
      if (document.visibilityState === 'visible') loadTeamGroups();
    }, 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') loadTeamGroups();
    });
    renderAll();
  })(), error => toast('err', 'Tải dữ liệu chậm', escapeHtml(error.message)));

  runAdminStartupTask('Phiên điểm danh', refreshAll(), error => {
    const subtitle = document.getElementById('heroSessionSubtitle');
    if (subtitle) subtitle.textContent = `${error.message} Vui lòng thử tải lại.`;
  });
  runAdminStartupTask('Lịch sử điểm danh', loadTodayHistory());
  runAdminStartupTask('Lịch học hôm nay', loadTodaySchoolSchedule());
  runAdminStartupTask('Nhiệm vụ chung', loadOverviewGroupTasks(), error => {
    const summary = document.getElementById('overviewGroupTasksSummary');
    if (summary) summary.textContent = `${error.message} Vui lòng thử tải lại.`;
  });
  runAdminStartupTask('Yêu cầu đặt lại mật khẩu', fetchResetRequests());
  setupRealtime();

  // Tự động kiểm tra và đồng bộ ngầm từ ME nếu dữ liệu cũ hơn 24 giờ
  const lastSync = parseInt(localStorage.getItem('last_me_sync') || '0', 10);
  if (Date.now() - lastSync > 24 * 3600 * 1000) {
    setTimeout(() => syncSchedulesFromME(true), 2500);
  }

  document.getElementById('filters').addEventListener('click', e => {
    const btn = e.target.closest('.filter');
    if (!btn) return;
    document.querySelectorAll('.filter').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.status;
    currentPage = 1;
    renderTable();
  });
  document.getElementById('searchInput').addEventListener('input', e => {
    currentSearch = e.target.value.trim();
    currentPage = 1;
    renderTable();
  });
  document.getElementById('pagerSize').addEventListener('change', e => {
    pageSize = parseInt(e.target.value, 10);
    currentPage = 1;
    renderTable();
  });
  document.getElementById('pagerPrev').addEventListener('click', () => { currentPage = Math.max(1, currentPage - 1); renderTable(); });
  document.getElementById('pagerNext').addEventListener('click', () => { currentPage++; renderTable(); });

  window.addEventListener('online', () => {
    document.getElementById('netBadge').className = 'net-badge net-online';
    document.getElementById('netBadge').innerHTML = '<span class="net-dot"></span><span>Online</span>';
    document.getElementById('offlineBanner').classList.remove('show');
  });
  window.addEventListener('offline', () => {
    document.getElementById('netBadge').className = 'net-badge net-offline';
    document.getElementById('netBadge').innerHTML = '<span class="net-dot"></span><span>Offline</span>';
    document.getElementById('offlineBanner').classList.add('show');
  });

  pollTimer = setInterval(() => { if (currentSession) loadAttendance().then(renderAll); }, 30000);

  // Cleanup khi tab bị đóng/navigate đi
  window.addEventListener('beforeunload', () => {
    clearInterval(countdownTimer);
    clearInterval(pollTimer);
    if (realtimeChannel) supabase.removeChannel(realtimeChannel);
  });
});

function renderGroupsTableIfVisible(){
  const panel = document.getElementById('groupsTabPanel');
  if (panel && panel.style.display !== 'none') {
    renderGroupsTable();
  }
}

function renderGroupsTable(){
  const tbody = document.getElementById('groupsTbody');
  if (!tbody) return;

  if (!teamGroups.length) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:32px;color:var(--muted)">Chưa có nhóm nào</td></tr>';
    return;
  }

  const names = Object.fromEntries(students.map(s => [s.mssv, s.name]));
  const rows = teamGroups.map(team => {
    const memberMssvs = teamMembersCache.get(team.id) || [];
    const leaderName = names[team.leader_mssv] || 'Chưa chọn';
    
    let present = 0, late = 0, absent = 0, excused = 0, unmarked = 0;
    memberMssvs.forEach(mssv => {
      const a = attendanceMap[mssv];
      if (!a) unmarked++;
      else if (a.status === 'có mặt') present++;
      else if (a.status === 'đi muộn') late++;
      else if (a.status === 'vắng có phép') excused++;
      else absent++;
    });
    
    const total = memberMssvs.length;
    const rate = total ? Math.round(((present + late) / total) * 100) : 0;
    const rateColor = rate >= 80 ? 'var(--ok)' : (rate >= 50 ? 'var(--warn)' : 'var(--err)');
    
    return '<tr style="cursor:pointer" onclick="openGroupDetail(\'' + escapeJsAttr(team.id) + '\')">' +
      '<td>' +
        '<div style="font-weight:700">' + escapeHtml(team.name) + '</div>' +
        '<div style="font-size:11px;color:var(--muted)">' + escapeHtml(team.field) + ' · ĐT: ' + escapeHtml(leaderName) + '</div>' +
      '</td>' +
      '<td class="td-mono" style="font-weight:700">' + total + '</td>' +
      '<td class="td-mono" style="color:var(--ok);font-weight:700">' + present + '</td>' +
      '<td class="td-mono" style="color:var(--warn);font-weight:700">' + late + '</td>' +
      '<td class="td-mono" style="color:var(--err);font-weight:700">' + absent + '</td>' +
      '<td class="td-mono" style="color:var(--info);font-weight:700">' + excused + '</td>' +
      '<td class="td-mono" style="color:var(--muted);font-weight:700">' + unmarked + '</td>' +
      '<td><span style="color:' + rateColor + ';font-weight:800;font-size:13px">' + rate + '%</span></td>' +
    '</tr>';
  }).join('');

  tbody.innerHTML = rows || '<tr><td colspan="8" style="text-align:center;padding:32px;color:var(--muted)">Không có dữ liệu</td></tr>';
}

function openGroupDetail(teamId){
  const team = teamGroups.find(t => t.id === teamId);
  if (!team) return;
  
  const memberMssvs = teamMembersCache.get(teamId) || [];
  const names = Object.fromEntries(students.map(s => [s.mssv, s.name]));
  const panel = document.getElementById('groupDetailPanel');
  
  const statusLabelMap = {
    'có mặt': 'Có mặt',
    'đi muộn': 'Đi muộn',
    'vắng có phép': 'Vắng có phép',
    'vắng không phép': 'Vắng không phép',
    'unmarked': 'Chưa điểm danh'
  };

  const rows = memberMssvs.map(mssv => {
    const a = attendanceMap[mssv];
    const rawStatus = a?.status || 'unmarked';
    const selClass = rawStatus === 'có mặt' ? 'st-ok' : (rawStatus === 'đi muộn' ? 'st-late' : (rawStatus === 'vắng có phép' ? 'st-warn' : (rawStatus === 'unmarked' ? 'st-none' : 'st-no')));
    const methodRow = renderAttendanceMethodBadge(a);
    const timeHtml = a?.time || '—';
    const statusLabel = statusLabelMap[rawStatus] || escapeHtml(rawStatus);
    
    return '<tr>' +
      '<td><div class="student-cell"><div class="avt">' + (names[mssv]?.trim().slice(-1) || '?') + '</div><div><div class="td-name">' + escapeHtml(names[mssv] || mssv) + '</div>' + methodRow + '</div></div></td>' +
      '<td class="td-mono">' + escapeHtml(mssv) + '</td>' +
      '<td><span class="status-select ' + selClass + '" style="display:inline-flex;align-items:center;justify-content:center;cursor:default;pointer-events:none;appearance:none;-webkit-appearance:none;background-image:none;padding:4px 10px;min-width:110px;">' + statusLabel + '</span></td>' +
      '<td class="td-mono">' + timeHtml + '</td>' +
    '</tr>';
  }).join('');

  let present = 0, late = 0, absent = 0, excused = 0, unmarked = 0;
  memberMssvs.forEach(mssv => {
    const a = attendanceMap[mssv];
    if (!a) unmarked++;
    else if (a.status === 'có mặt') present++;
    else if (a.status === 'đi muộn') late++;
    else if (a.status === 'vắng có phép') excused++;
    else absent++;
  });
  const total = memberMssvs.length;
  const rate = total ? Math.round(((present + late) / total) * 100) : 0;

  panel.style.display = 'block';
  panel.innerHTML = '<div class="card" style="padding:16px 20px">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px">' +
      '<div>' +
        '<div style="font-size:15px;font-weight:800">👥 ' + escapeHtml(team.name) + ' <span style="font-size:12px;font-weight:500;color:var(--muted)">(' + team.field + ')</span></div>' +
        '<div style="font-size:11.5px;color:var(--muted);margin-top:2px">Đội trưởng: ' + escapeHtml(names[team.leader_mssv] || 'Chưa chọn') + ' · Tổng: ' + total + ' thành viên · Tỷ lệ: <b style="color:' + (rate >= 80 ? 'var(--ok)' : (rate >= 50 ? 'var(--warn)' : 'var(--err)')) + '">' + rate + '%</b></div>' +
      '</div>' +
      '<button class="btn btn-secondary" onclick="closeGroupDetail()">✕ Đóng</button>' +
    '</div>' +
    '<div class="tbl-wrap">' +
      '<div class="tbl-scroll">' +
        '<table><thead><tr><th style="width:40%">Sinh viên</th><th style="width:18%">MSSV</th><th style="width:24%">Trạng thái</th><th style="width:18%">Thời gian</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '</div>' +
    '</div>' +
  '</div>';
  
  // Scroll to detail panel
  panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closeGroupDetail(){
  const panel = document.getElementById('groupDetailPanel');
  if (panel) {
    panel.style.display = 'none';
    panel.innerHTML = '';
  }
}

