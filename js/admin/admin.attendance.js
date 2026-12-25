/* =====================================================================
   LH-NaviX Admin — admin.attendance.js
   Thành viên nhóm cho điểm danh & xuất Excel theo nhóm
   (Tách từ admin.html; các file nạp theo thứ tự, không đổi thứ tự.)
   ===================================================================== */
// ==========================================================
// TẢI THÀNH VIÊN NHÓM CHO ĐIỂM DANH
// ==========================================================
let teamMembersCache = new Map(); // team_id -> [mssv]

async function loadTeamMembersForAttendance(){
  if (!currentSession) return;
  const teamIds = teamGroups.map(t => t.id);
  if (!teamIds.length) return;

  const { data, error } = await supabase.from('team_group_members')
    .select('team_id, mssv')
    .in('team_id', teamIds);
  
  if (error) {
    console.error('loadTeamMembersForAttendance error:', error);
    return;
  }

  teamMembersCache.clear();
  (data || []).forEach(m => {
    if (!teamMembersCache.has(m.team_id)) teamMembersCache.set(m.team_id, []);
    teamMembersCache.get(m.team_id).push(m.mssv);
  });

  // Now render the groups table if visible
  renderGroupsTableIfVisible();
}

// ==========================================================
// XUẤT EXCEL THEO NHÓM
// ==========================================================
async function exportAttendanceByGroups(){
  if (!currentSession) return toast('warn', 'Chưa có phiên', 'Không có phiên điểm danh nào đang mở.');
  if (!teamGroups.length) return toast('warn', 'Chưa có nhóm', 'Vào mục Quản lý nhóm để tạo nhóm trước.');

  // Load members if not cached
  await loadTeamMembersForAttendance();

  // Check if SheetJS is available
  if (typeof XLSX === 'undefined') {
    // Load SheetJS dynamically
    await loadSheetJS();
  }

  try {
    const names = Object.fromEntries(students.map(s => [s.mssv, s.name]));
    const sessionName = currentSession.session_name || 'Phiên điểm danh';
    const safeName = sessionName.replace(/[<>:\"/\\|?*]/g, '_');
    
    const wb = XLSX.utils.book_new();
    
    // Sheet 1: Tổng hợp tất cả nhóm
    const summaryData = [
      ['BÁO CÁO ĐIỂM DANH & TIỀN PHẠT THEO NHÓM — LH-NAVIX'],
      ['Phiên:', sessionName, '', 'Ngày:', new Date(currentSession.started_at).toLocaleDateString('vi-VN'), '', '', '', '', '', ''],
      [],
      [],
      ['Nhóm', 'Lĩnh vực', 'Đội trưởng', 'Tổng', 'Có mặt', 'Đi muộn', 'Đã CO', 'Vắng K.phép', 'Có phép', 'Tỷ lệ (%)', 'Tổng phạt (đ)']
    ];
    
    let grandTotalSv = 0, grandPresent = 0, grandLate = 0, grandCo = 0, grandAbsent = 0, grandExcused = 0, grandFine = 0;
    teamGroups.forEach(team => {
      const memberMssvs = teamMembersCache.get(team.id) || [];
      const leaderName = names[team.leader_mssv] || 'Chưa chọn';
      
      let present = 0, late = 0, absent = 0, excused = 0, checkedOut = 0, teamFine = 0;
      memberMssvs.forEach(mssv => {
        const a = attendanceMap[mssv];
        if (!a) absent++;
        else if (a.status === 'có mặt') present++;
        else if (a.status === 'đi muộn') late++;
        else if (a.status === 'vắng có phép') excused++;
        else absent++;
        if (a?.checkedOutAt) checkedOut++;
        if (typeof computeAttendanceFineSnapshot === 'function') {
          teamFine += computeAttendanceFineSnapshot(a).totalFineVnd;
        }
      });
      
      const total = memberMssvs.length;
      const rate = total ? Math.round(((present + late) / total) * 100) : 0;
      grandTotalSv += total; grandPresent += present; grandLate += late; grandCo += checkedOut; grandAbsent += absent; grandExcused += excused; grandFine += teamFine;
      
      summaryData.push([team.name, team.field, leaderName, total, present, late, checkedOut, absent, excused, rate + '%', teamFine]);
    });
    const grandRate = grandTotalSv ? Math.round(((grandPresent + grandLate) / grandTotalSv) * 100) : 0;
    summaryData.push(['TỔNG CỘNG', '', '', grandTotalSv, grandPresent, grandLate, grandCo, grandAbsent, grandExcused, grandRate + '%', grandFine]);
    
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    wsSummary['!cols'] = [{wch:24}, {wch:16}, {wch:22}, {wch:8}, {wch:10}, {wch:10}, {wch:10}, {wch:13}, {wch:10}, {wch:11}, {wch:15}];
    if (typeof styleAttendanceWorksheet === 'function') {
      styleAttendanceWorksheet(wsSummary, {
        colCount: 11,
        titleRowIdx: 0,
        metaRowIndices: [1],
        headerRowIdx: 4,
        dataStartIdx: 5,
        dataEndIdx: 5 + teamGroups.length - 1,
        totalRowIdx: 5 + teamGroups.length,
        centerCols: [3, 4, 5, 6, 7, 8, 9],
        moneyCols: [10],
        totalFineColIdx: 10,
        rowStates: []
      });
    }
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Tổng hợp');
    const usedSheetNames = new Set(['tổng hợp', 'tất cả sv']);
    
    // Sheet cho từng nhóm
    teamGroups.forEach(team => {
      const memberMssvs = teamMembersCache.get(team.id) || [];
      if (!memberMssvs.length) return;
      
      const teamData = [
        ['DANH SÁCH CHI TIẾT: ' + team.name],
        ['Lĩnh vực:', team.field, '', 'Đội trưởng:', names[team.leader_mssv] || 'Chưa chọn', '', '', '', '', ''],
        [],
        [],
        ['STT', 'MSSV', 'Họ và tên', 'Trạng thái', 'Phân loại', 'Giờ vào', 'Giờ Checkout', 'Trễ (phút)', 'Tổng phạt (đ)', 'Ghi chú']
      ];
      const attendanceRows = [];
      let teamFineSum = 0;
      
      memberMssvs.forEach((mssv, idx) => {
        const a = attendanceMap[mssv];
        const rawStatus = a?.status || 'Chưa điểm danh';
        const rawCategory = a?.category || '';
        const category = (typeof getAttendanceExportCategory === 'function')
          ? getAttendanceExportCategory(rawCategory, rawStatus)
          : (rawCategory === 'Xưởng' ? 'Chưa quét' : rawCategory);
        const status = getAttendanceExportStatus(rawStatus, rawCategory);
        const fine = typeof computeAttendanceFineSnapshot === 'function'
          ? computeAttendanceFineSnapshot(a, currentSession)
          : { lateMinutes: 0, earlyLeave: false, totalFineVnd: 0, overtimeHours: 0 };
        teamFineSum += fine.totalFineVnd;
        const rawNote = typeof getStudentCleanNote === 'function' ? getStudentCleanNote(a?.note) : (a?.note || '');
        const fineReason = fine.fineOverride && fine.fineOverrideReason ? fine.fineOverrideReason : '';
        const otNote = fine.overtimeHours > 0 ? `[Tăng ca bù: +${fine.overtimeHours}h]` : '';
        const note = [otNote, rawNote, fineReason && !rawNote.includes(fineReason) ? `[Chỉnh phạt: ${fineReason}]` : ''].filter(Boolean).join(' · ');
        const checkinTime = (rawStatus === 'có mặt' || rawStatus === 'đi muộn') ? (a?.time || '—') : '—';
        const checkoutTime = a?.checkedOutAt
          ? (typeof formatShortClockVn === 'function' ? formatShortClockVn(a.checkedOutAt) : fmtClock(new Date(a.checkedOutAt)))
          : (fine.earlyLeave ? 'Về sớm' : ((rawStatus === 'có mặt' || rawStatus === 'đi muộn') ? 'Chưa CO' : '—'));
        
        teamData.push([idx + 1, mssv, names[mssv] || mssv, status, category, checkinTime, checkoutTime, fine.lateMinutes || 0, fine.totalFineVnd, note || '—']);
        attendanceRows.push({ status: rawStatus, category: rawCategory });
      });
      teamData.push(['', 'TỔNG CỘNG', `${memberMssvs.length} thành viên`, '', '', '', '', '', teamFineSum, '']);
      
      const ws = XLSX.utils.aoa_to_sheet(teamData);
      ws['!cols'] = [{wch:6}, {wch:13}, {wch:25}, {wch:17}, {wch:13}, {wch:12}, {wch:13}, {wch:11}, {wch:15}, {wch:28}];
      if (typeof styleAttendanceWorksheet === 'function') {
        styleAttendanceWorksheet(ws, {
          colCount: 10,
          titleRowIdx: 0,
          metaRowIndices: [1],
          headerRowIdx: 4,
          dataStartIdx: 5,
          dataEndIdx: 5 + attendanceRows.length - 1,
          totalRowIdx: 5 + attendanceRows.length,
          centerCols: [0, 1, 3, 4, 5, 6, 7],
          moneyCols: [8],
          wrapCols: [9],
          totalFineColIdx: 8,
          rowStates: attendanceRows
        });
      } else {
        attendanceRows.forEach((row, idx) => applyAttendanceExportRowFill(ws, 5 + idx, row.status, row.category, 10));
      }
      const safeSheetBase = String(team.name || 'Nhom').replace(/[:\\/?*\[\]]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 28) || 'Nhom';
      let sheetName = safeSheetBase;
      let suffix = 2;
      while (usedSheetNames.has(sheetName.toLowerCase())) {
        const tag = ` (${suffix++})`;
        sheetName = safeSheetBase.slice(0, Math.max(1, 31 - tag.length)) + tag;
      }
      usedSheetNames.add(sheetName.toLowerCase());
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    });
    
    // Sheet chi tiết tất cả sinh viên (flat, khử trùng lặp MSSV + gồm cả SV chưa thuộc nhóm)
    const allData = [
      ['DANH SÁCH ĐẦY ĐỦ TẤT CẢ SINH VIÊN — LH-NAVIX'],
      ['Phiên:', sessionName, '', 'Ngày:', new Date(currentSession.started_at).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }), '', '', '', '', '', ''],
      [],
      [],
      ['STT', 'Nhóm', 'MSSV', 'Họ và tên', 'Trạng thái', 'Phân loại', 'Giờ vào', 'Giờ Checkout', 'Trễ (phút)', 'Tổng phạt (đ)', 'Ghi chú']
    ];
    
    let stt = 1;
    let allFineSum = 0;
    const allAttendanceRows = [];
    const seenMssv = new Set();
    const pushAllStudentRow = (teamLabel, mssv) => {
      if (seenMssv.has(mssv)) return;
      seenMssv.add(mssv);
      const a = attendanceMap[mssv];
      const rawStatus = a?.status || 'Chưa điểm danh';
      const rawCategory = a?.category || '';
      const category = (typeof getAttendanceExportCategory === 'function')
        ? getAttendanceExportCategory(rawCategory, rawStatus)
        : (rawCategory === 'Xưởng' ? 'Chưa quét' : rawCategory);
      const status = getAttendanceExportStatus(rawStatus, rawCategory);
      const fine = typeof computeAttendanceFineSnapshot === 'function'
        ? computeAttendanceFineSnapshot(a)
        : { lateMinutes: 0, earlyLeave: false, totalFineVnd: 0 };
      allFineSum += fine.totalFineVnd;
      const note = typeof getStudentCleanNote === 'function' ? getStudentCleanNote(a?.note) : (a?.note || '');
      const checkinTime = (rawStatus === 'có mặt' || rawStatus === 'đi muộn') ? (a?.time || '—') : '—';
      const checkoutTime = a?.checkedOutAt
        ? (typeof formatShortClockVn === 'function' ? formatShortClockVn(a.checkedOutAt) : fmtClock(new Date(a.checkedOutAt)))
        : (fine.earlyLeave ? 'Về sớm' : ((rawStatus === 'có mặt' || rawStatus === 'đi muộn') ? 'Chưa CO' : '—'));
      allData.push([stt++, teamLabel, mssv, names[mssv] || mssv, status, category, checkinTime, checkoutTime, fine.lateMinutes || 0, fine.totalFineVnd, note || '—']);
      allAttendanceRows.push({ status: rawStatus, category: rawCategory });
    };
    teamGroups.forEach(team => {
      const memberMssvs = teamMembersCache.get(team.id) || [];
      memberMssvs.forEach(mssv => pushAllStudentRow(team.name, mssv));
    });
    (students || []).forEach(s => {
      if (s?.mssv && !seenMssv.has(s.mssv)) pushAllStudentRow('Chưa phân nhóm', s.mssv);
    });
    allData.push(['', 'TỔNG CỘNG', '', `${allAttendanceRows.length} sinh viên`, '', '', '', '', '', allFineSum, '']);
    
    const wsAll = XLSX.utils.aoa_to_sheet(allData);
    wsAll['!cols'] = [{wch:6}, {wch:20}, {wch:13}, {wch:25}, {wch:17}, {wch:13}, {wch:12}, {wch:13}, {wch:11}, {wch:15}, {wch:28}];
    if (typeof styleAttendanceWorksheet === 'function') {
      styleAttendanceWorksheet(wsAll, {
        colCount: 11,
        titleRowIdx: 0,
        metaRowIndices: [1],
        headerRowIdx: 4,
        dataStartIdx: 5,
        dataEndIdx: 5 + allAttendanceRows.length - 1,
        totalRowIdx: 5 + allAttendanceRows.length,
        centerCols: [0, 2, 4, 5, 6, 7, 8],
        moneyCols: [9],
        wrapCols: [10],
        totalFineColIdx: 9,
        rowStates: allAttendanceRows
      });
    } else {
      allAttendanceRows.forEach((row, idx) => applyAttendanceExportRowFill(wsAll, 5 + idx, row.status, row.category, 11));
    }
    XLSX.utils.book_append_sheet(wb, wsAll, 'Tất cả SV');
    
    const vnDate = typeof getVnDateKey === 'function' ? getVnDateKey(currentSession?.started_at || new Date()) : new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
    XLSX.writeFile(wb, 'DiemDanh_' + safeName + '_' + vnDate + '.xlsx');
    toast('ok', 'Đã xuất Excel', 'File bao gồm: Tổng hợp, Chi tiết từng nhóm, Danh sách đầy đủ');
  } catch (e) {
    console.error('Export error:', e);
    toast('err', 'Xuất Excel thất bại', e.message);
  }
}

function loadSheetJS(){
  return new Promise((resolve, reject) => {
    if (typeof XLSX !== 'undefined') return resolve();
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js';
    script.onload = resolve;
    script.onerror = () => reject(new Error('Không tải được SheetJS'));
    document.head.appendChild(script);
  });
}

