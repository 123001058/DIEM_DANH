/* =====================================================================
   LH-NaviX Admin — robocon.essay.js
   Ngân hàng 45 câu hỏi Tự luận & Vấn đáp Luật ABU Robocon 2027 V1.1
   (Chỉ nạp trên Admin Dashboard — bảo mật đáp án mẫu khỏi trang sinh viên)
   ===================================================================== */

(function () {
  const ESSAY_BANK = [
    // 1. NHÂN SỰ, SETUP & VAI TRÒ TRÊN SÂN
    {
      id: 'TL-01',
      category: 'Nhân sự & Setup',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Mỗi đội được cử bao nhiêu thành viên chính thức ra sân thi đấu, bao nhiêu Pit Crew lúc chuẩn bị, và nhiệm vụ cụ thể của họ là gì?',
      key_points: [
        'Thi đấu chính thức (3 phút): đúng 3 sinh viên (cùng 1 giảng viên hướng dẫn đăng ký theo đội).',
        'Chuẩn bị (1 phút Setup): tối đa 3 thành viên chính thức + tối đa 3 Pit Crew (tổng tối đa 6 sinh viên) vào sân setup.',
        'Khi trận đấu bắt đầu: Pit Crew bắt buộc rút về Pit Area; chỉ 3 sinh viên chính thức ở lại khu vực thi đấu.',
        'Nhiệm vụ: (1) Setup robot lọt 2 ô Start/Retry 700×700 mm & xếp 20 Khối Đất (tối đa 2 tầng/cột) trong Storage; (2) Lái TR (tay cầm RF hợp lệ); (3) Bấm công tắc Start BR & bấm nút Freeze/Resume (chỉ khi trọng tài cho phép); (4) Đội trưởng giơ tay hô "Retry!", đợi trọng tài xác nhận rồi bê robot về Retry Zone; (5) Bấm E-Stop vật lý khi có sự cố an toàn.'
      ],
      model_answer: 'Trong trận đấu 3 phút chỉ có đúng 3 thành viên sinh viên chính thức vận hành trên sân. Riêng trong 1 phút setup trước trận, đội được tối đa 3 thành viên chính thức + tối đa 3 Pit Crew (tổng 6 người) hỗ trợ đặt TR/BR lọt hoàn toàn trong 2 Start/Retry Zone, xếp 20 Khối Đất (≤ 2 tầng/cột) vào Storage Area và dọn thiết bị kích hoạt/setup ra khỏi sân. Hết setup, Pit Crew phải về Pit Area. Trong trận, 3 thành viên chính thức chia nhau: lái TR, khởi động/Freeze-Resume BR theo hiệu lệnh trọng tài (cấm can thiệp tay/gửi lệnh chiến thuật cho BR), và Đội trưởng hô "Retry!" khi cần thu hồi robot.',
      rule_ref: 'Rulebook V1.1 · Điều 4.1.1–4.1.6, Điều 5.2, Điều 10.2–10.4, Điều 11.4 & 11.19'
    },
    {
      id: 'TL-02',
      category: 'Nhân sự & Setup',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Trong thời gian 1 phút Setup, vị trí đặt TR/BR và cách xếp 20 Khối Đất phải tuân thủ quy tắc gì?',
      key_points: [
        'TR và BR phải nằm hoàn toàn bên trong 2 ô Start/Retry Zone (700 × 700 mm); không bộ phận nào (cơ cấu, tay kẹp, cảm biến) được nhô ra ngoài biên thẳng đứng của ô.',
        'Kích thước ban đầu của mỗi robot không vượt quá 700 × 700 × 700 mm.',
        'Đội được tự chọn ô nào cho TR và ô nào cho BR.',
        '20 Khối Đất đặt gọn trong Storage Area (1000 × 2000 mm), xếp tối đa 2 khối mỗi cột.',
        'Laptop/thiết bị kích hoạt ngoài phải mang ra khỏi sân trước khi robot chạy.'
      ],
      model_answer: 'Trước khi hết 1 phút setup, cả TR và BR phải nằm lọt hoàn toàn trong hai Start/Retry Zone 700 × 700 mm (hình chiếu thẳng đứng không phần nào vượt ra ngoài, kích thước ban đầu ≤ 700 × 700 × 700 mm); đội tự chọn ô cho từng robot. 20 Khối Đất phải xếp hoàn toàn trong Storage Area 1000 × 2000 mm, cao tối đa 2 khối/cột. Mọi thiết bị hỗ trợ setup/kích hoạt phải dọn khỏi sân trước khi còi bắt đầu.',
      rule_ref: 'Rulebook V1.1 · Điều 4.1.1–4.1.3, Điều 11.5 & 11.8'
    },
    {
      id: 'TL-03',
      category: 'Nhân sự & Setup',
      level: 'Tình huống thực chiến',
      question: 'Nút Freeze/Resume từ xa của BR khác gì với nút dừng khẩn cấp (E-Stop), và khi nào đội được phép bấm Freeze/Resume?',
      key_points: [
        'E-Stop phải là nút đỏ vật lý đi dây cứng ngay trên từng robot (TR và BR) — không chấp nhận E-Stop từ xa (Điều 12.2).',
        'Freeze/Resume là tín hiệu không dây riêng cho BR (dùng Wi-Fi / Wi-Fi HaLow 802.11ah / Zigbee / Bluetooth) để tạm dừng di chuyển & cơ cấu tay và chạy lại.',
        'CHỈ được bấm Freeze/Resume khi trọng tài yêu cầu hoặc cho phép (vd: khi thành viên cần vào Shared Area để Retry hoặc nạp lại khối theo FAQ 6f), và chỉ Resume khi trọng tài cho phép.',
        '(Cập nhật FAQ 11g & 11b): Khi Freeze, BR ĐƯỢC PHÉP tiếp tục giữ khối bằng giác hút hoặc cơ cấu kẹp; bộ điều khiển Freeze/Resume KHÔNG tính vào giới hạn 60 kg.'
      ],
      model_answer: 'E-Stop bắt buộc là nút bấm vật lý đi dây cứng trên thân robot để ngắt an toàn tuyệt đối (cấm E-Stop từ xa). Ngược lại, Freeze/Resume là chức năng điều khiển từ xa bắt buộc có trên BR để tạm dừng di chuyển và cơ cấu khi trọng tài yêu cầu hoặc cho phép, và chỉ được Resume khi có lệnh trọng tài. Theo FAQ 11g & 11b, khi Freeze, BR được phép tiếp tục giữ khối đang cầm bằng giác hút/cơ cấu kẹp, và thiết bị Freeze/Resume không tính vào giới hạn 60 kg.',
      rule_ref: 'Rulebook V1.1 · Điều 11.4, 11.9, 11.11, 12.2; FAQ V1.0 · FAQ-11b; FAQ-11g'
    },
    {
      id: 'TL-04',
      category: 'Nhân sự & Setup',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Khi nào một thành viên đội thi được phép chạm vào robot, sân hoặc vật phẩm sau khi còi bắt đầu trận đấu vang lên?',
      key_points: [
        'Mặc định bị cấm tuyệt đối (kể cả Pit Crew phải ở Pit Area).',
        'Chỉ được chạm trong 2 trường hợp: (1) Trọng tài đã xác nhận yêu cầu Retry hoặc tuyên bố Forced Retry để đưa robot về Retry Zone; (2) Bấm nút E-Stop khẩn cấp trên robot khi có lệnh trọng tài hoặc tình huống mất an toàn.'
      ],
      model_answer: 'Sau tiếng còi khai cuộc, thành viên đội thi tuyệt đối không được chạm vào robot, sân hay vật phẩm, trừ khi: (1) đang thực hiện một lượt Retry đã được trọng tài xác nhận/tuyên bố, hoặc (2) phải bấm nút dừng khẩn cấp (E-Stop) theo yêu cầu của trọng tài hoặc vì lý do an toàn. Chạm trái phép xử lý theo Điều 7.4.',
      rule_ref: 'Rulebook V1.1 · Điều 4.2.4 & Điều 7.4'
    },

    // 2. SÂN THI ĐẤU, KÍCH THƯỚC & VẬT PHẨM
    {
      id: 'TL-05',
      category: 'Sân & Cấu kiện',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Hãy nêu cấu trúc độ cao, kích thước các tầng sân (Ground, L1, L2) và lối lên xuống giữa các tầng theo Luật V1.1.',
      key_points: [
        'Toàn sân (Game Field): 11000 × 11000 mm (mỗi đội 5500 mm, ngăn bằng Center Divider).',
        'Level 1 (L1): 6000 × 6000 mm, cao 600 mm so với Ground. Lòng sàn thực tế 5940 × 5940 mm do L1 Perimeter Barrier dày 30 mm × cao 50 mm bao quanh (chỉ mở tại 2 Transfer Area).',
        'Lối lên L1: Ramp dài 3500 mm (rộng 1000 mm) và Stairs (3 bậc bước + 1 bậc lên Transfer Area 1000 × 1000 mm; mỗi bậc 300 × 1000 × 150 mm).',
        'Level 2 (L2): 3000 × 3000 mm, cao +300 mm so với L1 (tức 900 mm so với Ground); toàn bộ là L2 Shared Area.',
        'Điểm mới V1.1: Không có cầu thang từ L1 lên L2 — BR tự leo từ bất kỳ vị trí nào trên L1.'
      ],
      model_answer: 'Sân rộng 11 × 11 m. Level 1 rộng 6 × 6 m cao 600 mm, có rào chu vi 30 × 50 mm bên trong (lòng sàn 5940 × 5940 mm) và chỉ mở tại 2 ô Transfer Area 1000 × 1000 mm. Từ Ground lên L1 có đường dốc 3500 mm và cầu thang 3 bậc (300 × 1000 × 150 mm) nối vào Transfer Area. Level 2 rộng 3 × 3 m cao 900 mm (cao hơn L1 300 mm), là khu vực chung hoàn toàn và theo V1.1 không có cầu thang L1→L2.',
      rule_ref: 'Rulebook V1.1 · Mục 2, tr. 11–14; Appendix V1.1 · Mục 3.1–3.6'
    },
    {
      id: 'TL-06',
      category: 'Sân & Cấu kiện',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Phân biệt thông số và vị trí của 3 loại vật phẩm thi đấu: Khối Đất, Khối Trời và Mustika.',
      key_points: [
        'Khối Đất (Earth Block): 350 × 350 × 350 mm (±5%), ~600 g (±20%), carton 3 lớp đồng màu Đỏ hoặc Xanh; 20 khối/đội đặt ở Storage Area (1000 × 2000 mm).',
        'Khối Trời (Sky Block): 200 × 200 × 200 mm (±5%), ~220 g (±20%), carton 3 lớp một nửa Đỏ – một nửa Xanh; 12 khối dùng chung đặt tại Ground Shared Area (1200 × 1200 mm, lưới 5×5 bỏ trống ô giữa, màu Đỏ/Xanh quay ngang lúc đầu).',
        'Mustika: bóng chuyền Mikasa V300W cỡ 5 nguyên bản (Ø ≈ 210 mm, 260–280 g), đặt trên Trụ Mustika (cao 500 mm, Ø270 mm, hốc Ø180 × 100 mm) để đưa lên Trụ Trung tâm L2 (cao 800 mm -> đỉnh 1700 mm).'
      ],
      model_answer: 'Có 3 vật phẩm: (1) Khối Đất 350 mm³ (~600 g), 20 khối riêng mỗi đội tại Storage Area; (2) Khối Trời 200 mm³ (~220 g) hai mặt Đỏ/Xanh đối diện, 12 khối dùng chung xếp kiểu bàn cờ trên lưới 5×5 tại Ground Shared Area với mặt màu đặt đứng để đội nào cũng phải xoay 90° mới ghi điểm; (3) Mustika là bóng chuyền Mikasa V300W nguyên bản (Ø≈210 mm, 260–280 g) lấy từ Trụ Mustika (cao 500 mm) để an vị lên Trụ Trung tâm trên L2 (cao 800 mm, đỉnh 1700 mm).',
      rule_ref: 'Rulebook V1.1 · Mục 2 & Mục 14; Appendix V1.1 · Mục 2 & 3.2–3.4'
    },
    {
      id: 'TL-07',
      category: 'Sân & Cấu kiện',
      level: 'Tình huống thực chiến',
      question: 'Trên sân có tổng cộng bao nhiêu Building Spot và L1/L2 Retry Zone đặt ở đâu?',
      key_points: [
        'Tổng 10 Building Spot (500 × 500 mm màu xanh lá): 6 ô trên L1 (2 góc riêng Đỏ, 2 góc riêng Xanh, 2 ô trên L1 Shared Area 750 × 1000 mm nằm dọc đường trung tâm) và 4 ô góc trên L2 (cả 4 đều Shared).',
        'Mỗi đội có 2 Start/Retry Zone 700 × 700 mm ở Ground Area (dùng chung cho xuất phát và Retry).',
        'Mỗi đội có 1 L1 Retry Zone 700 × 700 mm đặt sát rào bên trong L1 trên phần sân đội mình.'
      ],
      model_answer: 'Toàn sân có 10 ô Building Spot (500 × 500 mm): 6 ô trên Level 1 (2 ô riêng của Đỏ, 2 ô riêng của Xanh và 2 ô chung nằm giữa đường biên hai đội) và 4 ô chung ở 4 góc Level 2. Về vùng Retry: mỗi đội có 2 ô Start/Retry Zone (700 × 700 mm) dưới Ground và 1 ô L1 Retry Zone (700 × 700 mm) trên sàn Level 1 đặt sát rào bên phần sân đội mình.',
      rule_ref: 'Rulebook V1.1 · Mục 2; Appendix V1.1 · Fig 3.2, 3.3 & 3.4'
    },
    {
      id: 'TL-08',
      category: 'Sân & Cấu kiện',
      level: 'Nâng cao',
      question: 'Luật V1.1 chỉnh sửa cách bố trí 12 Khối Trời ban đầu (Figure 4) so với V1.0 nhằm mục đích gì?',
      key_points: [
        'Xếp trên lưới 5×5 ô 200 × 200 mm, bỏ trống ô trung tâm (2,2), xen kẽ như bàn cờ.',
        'Chỉnh thành bố cục đối xứng gương theo đường trung tâm với màu đảo ngược (mirror-symmetric with colors swapped).',
        'Đảm bảo khi nhìn từ phía Đội Đỏ và Đội Xanh, thế lấy khối & khoảng cách tới mặt màu cần thiết hoàn toàn công bằng như nhau.'
      ],
      model_answer: 'Theo cập nhật V1.1 (Mục 4.1.4 & Figure 4), 12 Khối Trời được bố trí đối xứng gương qua đường trung tâm kèm đảo màu Đỏ/Xanh, để góc nhìn và quãng đường tiếp cận khối của Đội Đỏ và Đội Xanh công bằng tuyệt đối như nhau; đồng thời mọi khối đều đặt mặt màu quay ngang nên bắt buộc phải lật 90° khi đặt lên tháp.',
      rule_ref: 'Rulebook V1.1 · Mục 4.1.4 & Figure 4, tr. 18–19'
    },

    // 3. QUY TRÌNH VẬN HÀNH, CHUYỂN GIAO & SANCTUARY MANDATE
    {
      id: 'TL-09',
      category: 'Quy trình & Mandate',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Phân biệt phạm vi hoạt động (Operating Areas) hợp lệ của TR và BR. Lỗi xâm phạm khu vực được chấm theo tiêu chí nào?',
      key_points: [
        'TR: Chỉ được hoạt động ở Ground Area và đi vào Transfer Area; CẤM TUYỆT ĐỐI vào phần còn lại của L1 hoặc L2.',
        'BR: Được hoạt động ở Transfer Area, Level 1 và Level 2; chỉ chạm Ground Area khi Retry hoặc khi di chuyển từ Ground lên L1 (qua Ramp hoặc Stairs).',
        'Cả hai robot cấm đi vào phần sân đội bạn (trừ Shared Areas).',
        'Tiêu chí chấm (Điều 4.3.3): xét theo hình chiếu thẳng đứng của BẤT KỲ bộ phận nào của robot vượt qua ranh giới khu vực bị cấm.'
      ],
      model_answer: 'TR hoạt động ở Ground Area, đường dốc (Ramp), cầu thang (Stairs) và Transfer Area — cấm vượt sang phần còn lại của L1 và L2 (FAQ 3a & 3g). BR hoạt động ở Transfer Area, L1 và L2 (chỉ đi qua Ground/Ramp/Stairs lúc xuất phát hoặc sau khi Restart từ Start/Retry Zone cho tới khi vào hoàn toàn Transfer/L1). Hai đội không được vào phần sân riêng của nhau. Trọng tài chấm vi phạm khu vực (Điều 6.1) dựa trên hình chiếu thẳng đứng của bất kỳ bộ phận nào của robot lọt vào vùng cấm — robot vi phạm nhận Forced Retry.',
      rule_ref: 'Rulebook V1.1 · Điều 3.2, Điều 4.3.1–4.3.3 & Điều 6.1'
    },
    {
      id: 'TL-10',
      category: 'Quy trình & Mandate',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Quy định về số lượng vật phẩm mang cùng lúc và quy tắc chuyển giao tại Transfer Area khác nhau thế nào giữa Khối (Earth/Sky) và Mustika?',
      key_points: [
        'Giới hạn mang: TR tối đa 3 khối, BR tối đa 2 khối; khi đang mang Mustika KHÔNG ĐƯỢC mang bất kỳ khối nào (kể cả ngược lại).',
        'Với Khối Đất/Khối Trời: TR có thể trao trực tiếp cho BR hoặc đặt xuống sàn trong ranh giới Transfer Area (nhưng khi đang chạm Ground Area thì TR không được đặt vật phẩm lên TA).',
        'Với Mustika: BẮT BUỘC trao trực tiếp trên không từ TR sang BR trong Transfer Area (không được đặt xuống sàn; TR chỉ thả khi BR đã đỡ). Chạm sàn là Dropped Mustika.',
        'Tiếp xúc vật lý TR–BR được phép nếu phần tiếp xúc nằm trong phạm vi Transfer Area.'
      ],
      model_answer: 'TR mang tối đa 3 khối, BR tối đa 2 khối; hễ mang Mustika thì không được mang thêm bất kỳ khối nào. Tại Transfer Area, khối Đất/Trời có thể trao thẳng hoặc đặt xuống sàn Transfer Area cho BR nhặt (theo Điều 3.4.5 & FAQ 3g: TR không được đặt khối lẫn trao tay nếu còn chạm mặt sàn Ground Area; đứng trên Ramp/Stairs/Transfer Area thì hợp lệ). Riêng Mustika bắt buộc trao trực tiếp TR → BR mà không chạm sàn và phải có khoảnh khắc cả TR lẫn BR cùng chạm Mustika (FAQ 3h) — chạm sàn bị tính là rơi Mustika, phải loại bỏ và nạp quả mới lên Trụ Mustika.',
      rule_ref: 'Rulebook V1.1 · Điều 3.4.3–3.4.6 & Điều 4.4.2–4.4.3'
    },
    {
      id: 'TL-11',
      category: 'Quy trình & Mandate',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Điều kiện để mở khóa Sanctuary Mandate là gì? Nếu đã mở khóa xong mà bị đối phương lật mất 1 tháp thì đội có bị mất quyền lấy Mustika không?',
      key_points: [
        'Sanctuary Mandate: phải có ít nhất 2 Tháp Hoàn chỉnh (Complete Tower: Earth → Earth → Sky cùng màu đội hướng lên) ĐỨNG CÙNG MỘT LÚC trên sân.',
        'Trong 2 tháp đó, ít nhất 1 tháp phải nằm ở Khu vực Chung trên cao (L1 Shared Area hoặc L2 Shared Area).',
        'Tính chất vĩnh viễn (Điều 3.6.2): Một khi đã hoàn thành Sanctuary Mandate, quyền lấy Mustika được giữ VĨNH VIỄN ngay cả khi đối phương sau đó lật đổi màu hoặc phá tháp đó.'
      ],
      model_answer: 'Để mở khóa Sanctuary Mandate, đội phải có tối thiểu 2 Tháp Hoàn chỉnh (2 Khối Đất + 1 Khối Trời có mặt màu đội hướng thẳng lên trên) đứng đồng thời cùng lúc, trong đó ít nhất 1 tháp thuộc L1 Shared Area hoặc L2 Shared Area. Theo Điều 3.6.2, một khi đã đạt Mandate thì trạng thái này được khóa vĩnh viễn — kể cả sau đó đối thủ lật mất Khối Trời trên tháp của bạn, bạn vẫn có quyền lấy và an vị Mustika.',
      rule_ref: 'Rulebook V1.1 · Điều 3.6.1–3.6.2 & Điều 4.5.1'
    },
    {
      id: 'TL-12',
      category: 'Quy trình & Mandate',
      level: 'Tình huống thực chiến',
      question: 'Khi đặt Khối Trời lên tháp tại L2 Shared Area và khi lật Khối Trời trên tháp của đối phương, BR cần tuân thủ những điều kiện nào?',
      key_points: [
        'Đặt Sky Block trên L2 (Điều 3.5.4): BR bắt buộc phải có mặt vật lý trên sàn Level 2 (không được đứng dưới L1 vươn tay đặt Sky lên L2).',
        'Lật Sky Block (Điều 3.5.8): Chỉ được nhấc Sky Block khỏi tháp để lật đổi mặt màu và PHẢI đặt lại ĐÚNG tháp đó.',
        'Điểm chỉ thay đổi khi việc lật hoàn tất (đặt xuống xong), không thay đổi ngay lúc vừa nhấc lên.',
        'Đặt sang tháp khác → Forced Retry + trả Sky Block về tháp gốc; làm rơi khi đang lật → Forced Retry + khôi phục tháp.'
      ],
      model_answer: 'Để đặt Khối Trời lên tháp ở Level 2, BR phải tự leo lên đứng trên sàn Level 2 (chứ không đứng dưới L1 với lên). Còn khi lật Khối Trời của đối thủ (Điều 3.5.8), robot chỉ được nhấc khối để lật tại chỗ và bắt buộc đặt lại đúng trên tháp ban đầu; điểm số chỉ đổi khi khối đặt xong hoàn tất. Nếu mang sang tháp khác hoặc làm rơi khi đang lật, robot chịu Forced Retry và tháp được trọng tài khôi phục nguyên trạng.',
      rule_ref: 'Rulebook V1.1 · Điều 3.5.4 & Điều 3.5.8'
    },
    {
      id: 'TL-13',
      category: 'Quy trình & Mandate',
      level: 'Tình huống thực chiến',
      question: 'Quy định về thứ tự xếp tháp, tự chỉnh sửa Khối Đất của đội mình và cấm đẩy/kéo khối trên sàn như thế nào?',
      key_points: [
        'Thứ tự bắt buộc: Earth Block (tầng 1) → Earth Block (tầng 2) → Sky Block (đỉnh). Đặt sai thứ tự là Failure (với Đất) hoặc Invalid + Forced Retry (với Trời).',
        'Cấm đẩy/kéo/trượt khối trên mặt sàn đến Building Spot hay Transfer Area; phải nhấc/mang khối (Điều 3.5.3, 4.4.1).',
        'Chỉnh sửa Khối Đất (Điều 3.5.5): Cấm chạm/dịch chuyển Khối Đất đã đặt đúng của đối phương; chỉ được chỉnh lại Khối Đất của chính đội mình nếu phía trên chưa có Sky Block của đối phương.'
      ],
      model_answer: 'Mọi tháp phải xếp đúng thứ tự Earth → Earth → Sky và khối bắt buộc phải được nhấc mang, tuyệt đối không đẩy hoặc kéo trượt trên sàn tới Building Spot hay Transfer Area. Đối với Khối Đất trên sân, robot không được cầm Khối Đất của đối thủ (chạm nhẹ trên sân không cản trở thì không lỗi — FAQ 3c), và chỉ được nhấc/chỉnh lại Khối Đất do chính đội mình đặt khi phía trên nó CHƯA có bất kỳ Khối Trời nào hay khối của đối phương đè lên (FAQ 3p & 6j).',
      rule_ref: 'Rulebook V1.1 · Điều 3.5.2–3.5.5 & Điều 4.4.1'
    },

    // 4. XỬ LÝ VI PHẠM, FAILURE & RETRY
    {
      id: 'TL-14',
      category: 'Vi phạm & Retry',
      level: 'Tình huống thực chiến',
      question: 'Hãy phân biệt hậu quả khi một Khối Đất bị "Failure" (Điều 5.1.4) so với khi một Khối Trời bị vô hiệu hóa (Điều 6.3).',
      key_points: [
        'Khối Đất Failure (Điều 5.1.4): Khi chạm sàn ngoài Storage Area / Transfer Area / Building Spot (kể cả đang cầm) hoặc đặt sai thứ tự → Khối đó trở thành không hợp lệ và bị loại khỏi sân, NHƯNG KHÔNG bị Forced Retry.',
        'Khối Trời Invalid (Điều 6.3): Khi bị rơi, bị đẩy ra khỏi Ground Shared Area, chạm sàn ngoài Ground Shared Area / TA / Building Spot (kể cả đang cầm) hoặc đặt sai thứ tự → Khối bị loại khỏi sân VÀ robot bị Forced Retry ngay.',
        'Điểm chung: Điểm Transfer (+5) đã ghi hợp lệ trước đó của khối vẫn được giữ nguyên. Riêng Sky đang nhấc từ tháp để lật nếu rơi thì KHÔNG loại khối mà trả về tháp cũ + Forced Retry.'
      ],
      model_answer: 'Khối Đất phạm lỗi (chạm sàn ngoài Storage/TA/Building Spot kể cả đang cầm, hoặc đặt sai thứ tự) bị gọi là Failure: khối bị loại bỏ nhưng robot KHÔNG bị Forced Retry. Trái lại, Khối Trời phạm các lỗi tương tự (rơi, bị đẩy khỏi Ground Shared Area, chạm sàn ngoài vùng hợp lệ dù đang cầm, đặt sai thứ tự) vừa bị loại bỏ khỏi sân vừa làm robot dính Forced Retry. Tuy nhiên, điểm Transfer (+5) đã được trao hợp lệ trước đó vẫn giữ nguyên cho đội.',
      rule_ref: 'Rulebook V1.1 · Điều 2 (Failure), Điều 5.1.4 & Điều 6.3'
    },
    {
      id: 'TL-15',
      category: 'Vi phạm & Retry',
      level: 'Tình huống thực chiến',
      question: 'Khi một đội xin Retry hoặc bị Forced Retry, robot phải đưa về đâu, các khối đang cầm và Mustika trên robot được xử lý ra sao?',
      key_points: [
        'Vị trí đặt lại: TR luôn quay về Start/Retry Zone dưới Ground. BR được phép về Start/Retry Zone hoặc L1 Retry Zone (chỉ dùng L1 Retry Zone nếu BR từng vào hoàn toàn L1 ít nhất 1 lần trong trận).',
        'Khối đang cầm (Earth/Sky): Robot được GIỮ NGUYÊN các khối hợp lệ đang cầm khi restart.',
        'Mustika đang cầm (Điều 5.1.3 & 5.3.2): BẮT BUỘC loại bỏ khỏi sân và trọng tài nạp quả Mustika mới lên Trụ Mustika (không được giữ khi Retry!).',
        'Các khối đã đặt đúng trên Building Spot hoặc sàn TA (không bị robot chạm lúc Retry) giữ nguyên tại chỗ.'
      ],
      model_answer: 'TR bắt buộc đưa về Start/Retry Zone; BR có thể về Start/Retry Zone hoặc chọn L1 Retry Zone (với điều kiện BR đã từng vào hoàn toàn L1 ít nhất 1 lần trong trận). Các khối Đất/Trời robot đang giữ được phép giữ lại để tiếp tục khi restart, và các khối đã đặt trên TA/Building Spot giữ nguyên. Riêng nếu đang mang Mustika mà xảy ra Retry, quả Mustika đó bị loại bỏ khỏi sân và trọng tài sẽ đặt quả mới lên Trụ Mustika.',
      rule_ref: 'Rulebook V1.1 · Điều 5.1.3 & Điều 5.3.1–5.3.2'
    },
    {
      id: 'TL-16',
      category: 'Vi phạm & Retry',
      level: 'Nâng cao',
      question: 'Giải thích quy định "Bảo vệ tháp" (Tower Protection — Điều 6.6) khi robot vô tình làm đổ tháp hoặc làm lệch khối trên Building Spot.',
      key_points: [
        'Bất kể vô tình hay cố ý, robot làm đổ tháp hoặc làm khối trên Building Spot bị xê dịch → Forced Retry cho robot đó (nếu cả 2 đội cùng chạm lúc sự cố thì cả 2 cùng Retry).',
        'Trọng tài khôi phục lại tháp đúng trạng thái ngay trước lúc xảy ra sự cố (đúng khối, đúng thứ tự, đúng mặt màu Sky Block).',
        'Các khối vốn thuộc tháp bị rơi ra KHÔNG bị tính là Failure hay Invalid Sky Block (được đặt lại tháp); riêng khối đang được robot mang đến đặt ở thời điểm đó thì bị loại bỏ.'
      ],
      model_answer: 'Theo Điều 6.6 (Tower Protection), nếu một robot làm đổ hoặc xô lệch khối khỏi tháp đã đặt trên Building Spot thì lập tức bị Forced Retry bất kể ý định (cả hai cùng chạm thì cả hai Retry). Trọng tài sẽ dựng lại tháp y nguyên trạng thái trước khi đổ và không phạt Failure/Invalid lên các khối của tháp đó; duy chỉ khối mà robot đang đem tới để đặt tại thời điểm va chạm mới bị vô hiệu hóa.',
      rule_ref: 'Rulebook V1.1 · Điều 6.6.1–6.6.4'
    },
    {
      id: 'TL-17',
      category: 'Vi phạm & Retry',
      level: 'Nâng cao',
      question: 'Những hành vi nào dẫn đến Truất quyền thi đấu (Disqualification — xử thua 0 điểm) theo Mục 7 của Luật V1.1?',
      key_points: [
        '7.1 Intentional Damage: Cố ý gây hư hại sân, vật phẩm (Đất, Trời, Mustika) hoặc robot đối phương.',
        '7.2 Safety Violations: Vận hành robot gây nguy hiểm cho người, nhà thi đấu hoặc hạ tầng sân (mảnh sắc văng ra, khói pin, cháy).',
        '7.3 Unsportsmanlike Conduct: Không tuân lệnh trọng tài, cãi vã gay gắt, phi thể thao — BAO GỒM hành vi CỐ Ý làm mất hiệu lực các Khối Trời (Sky Block) dùng chung.',
        '7.4 Unauthorized Touching: Tự ý chạm vào robot/sân/vật phẩm khi chưa được trọng tài cho phép (quy trình cảnh cáo/xử lý chi tiết theo Participation Guideline).'
      ],
      model_answer: 'Theo Mục 7 V1.1, một đội có thể bị truất quyền (điểm bằng 0) nếu vi phạm: (7.1) Cố ý phá hoại sân, vật phẩm hoặc robot bạn; (7.2) Robot mất an toàn (cháy/khói pin, chi tiết sắc nhọn văng ra...); (7.3) Hành vi phi thể thao như chống đối trọng tài hoặc cố ý vô hiệu hóa các Sky Block dùng chung; (7.4) Chạm vào robot/sân/vật phẩm trái phép.',
      rule_ref: 'Rulebook V1.1 · Mục 7 (7.1–7.4), tr. 24–25'
    },

    // 5. TÍNH ĐIỂM, THÁP ĐA ĐỘI & PHÂN ĐỊNH HÒA
    {
      id: 'TL-18',
      category: 'Tính điểm & Hòa',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Nêu đầy đủ bảng điểm của trận đấu (Transfer, Xây tháp L1/L2, Mustika) và nguyên tắc tính điểm khi hết 3 phút.',
      key_points: [
        'Transfer Points (+5 đ/khối): tính ngay khi TR thả khối Đất/Trời nằm trọn trong TA và vĩnh viễn (BR lấy đi vẫn giữ +5), tối đa 1 lần/khối (nhặt lên thả lại không cộng thêm). Mustika ở TA = 0 điểm.',
        'Tháp L1: Đất tầng 1 = 10đ, Đất tầng 2 = 20đ, Sky trên đỉnh = 40đ (trọn tháp = 70đ).',
        'Tháp L2: nhân đôi — Đất tầng 1 = 20đ, Đất tầng 2 = 40đ, Sky trên đỉnh = 80đ (trọn tháp = 140đ).',
        'An vị Mustika lên Central Pillar: 250đ (điều kiện: đã mở Mandate, là quả đầu tiên an vị và nằm ổn định khi hết giờ).',
        'Hết giờ (3 phút): trận đấu không kết thúc sớm khi an vị Mustika; bất kỳ vật phẩm nào vẫn đang bị robot chạm/kẹp/đỡ lúc còi vang đều 0 điểm.'
      ],
      model_answer: 'Hệ thống tính điểm gồm: (1) Transfer +5đ/khối Đất hoặc Trời do TR đặt gọn trong TA (chỉ cộng 1 lần/khối và giữ vĩnh viễn dù BR mang đi xây); (2) Đặt khối trên L1: 10 + 20 + 40 = 70đ, trên L2 gấp đôi: 20 + 40 + 80 = 140đ; (3) An vị Mustika hợp lệ đầu tiên lên Central Pillar (khi đã đạt Mandate): +250đ. Trận đấu luôn chạy đủ 3 phút không thắng sớm, và mọi khối hay Mustika còn bị robot chạm/giữ khi tiếng còi vang lên đều không được tính điểm.',
      rule_ref: 'Rulebook V1.1 · Điều 8.1–8.6 & Điều 9.1–9.4'
    },
    {
      id: 'TL-19',
      category: 'Tính điểm & Hòa',
      level: 'Tình huống thực chiến',
      question: 'Trên cùng một tháp chung ở L2, Đỏ đặt Đất 1, Xanh đặt Đất 2, Đỏ đặt Sky Đỏ rồi cuối trận Xanh lật sang Sky Xanh. Điểm của mỗi đội (chưa tính Transfer) là bao nhiêu?',
      key_points: [
        'Luật tính điểm độc lập theo từng khối (Điều 8.3–8.4): Khối Đất một khi đặt đúng sẽ KHÓA điểm cho đội đã đặt nó, không bị mất khi đối phương chồng lên hay lật Sky Block.',
        'Đỏ đặt Đất tầng 1 trên L2 → +20đ (khóa cho Đỏ).',
        'Xanh đặt Đất tầng 2 trên L2 → +40đ (khóa cho Xanh).',
        'Cuối trận Sky Block quay mặt Xanh lên → Xanh nhận +80đ (và Xanh được tính là đội hoàn thành tháp đó).',
        'Tổng riêng tháp này: Đỏ 20 điểm, Xanh 120 điểm.'
      ],
      model_answer: 'Theo Điều 8.3–8.4 (tháp đa đội và tính điểm độc lập), điểm của Khối Đất luôn khóa cho đội đã đặt nó; việc lật Khối Trời không lấy mất điểm Khối Đất bên dưới. Vì vậy ở tháp L2 này, Đỏ giữ 20 điểm (Đất tầng 1), còn Xanh nhận 40 điểm (Đất tầng 2) + 80 điểm (Sky Block mặt Xanh lúc hết giờ) = 120 điểm.',
      rule_ref: 'Rulebook V1.1 · Điều 3.5.7 & Điều 8.2–8.4'
    },
    {
      id: 'TL-20',
      category: 'Tính điểm & Hòa',
      level: 'Tình huống thực chiến',
      question: 'Điều kiện để một Khối Trời ghi điểm (Điều 3.5.6) là gì, và chuyện gì xảy ra nếu nó bị xoay nghiêng khiến mặt màu không còn hướng thẳng lên trên?',
      key_points: [
        'Sky Block chỉ ghi điểm khi nằm phẳng (rests flat) với toàn bộ mặt trên chỉ hiện một màu của một đội.',
        'Ngoại lệ giữ điểm (mới ở V1.1): Nếu một Sky Block ĐÃ đặt đúng và ghi điểm trước đó, sau bị xoay/lật khiến không còn mặt màu nào hướng lên trên thì điểm VẪN THUỘC VỀ đội có màu hướng lên gần nhất trước khi bị xoay.'
      ],
      model_answer: 'Sky Block chỉ bắt đầu ghi điểm khi nằm phẳng trên đỉnh 2 Khối Đất và mặt trên là hoàn toàn một màu Đỏ hoặc Xanh. Tuy nhiên theo Điều 3.5.6 bản V1.1, nếu một Khối Trời đã đặt hợp lệ sau đó bị xoay nghiêng làm không còn màu đội nào hướng thẳng lên trên nữa, số điểm của nó vẫn tiếp tục tính cho đội có mặt màu hướng lên gần nhất trước đó.',
      rule_ref: 'Rulebook V1.1 · Điều 3.5.6, tr. 16–17'
    },
    {
      id: 'TL-21',
      category: 'Tính điểm & Hòa',
      level: 'Nâng cao',
      question: 'Nếu hai đội bằng tổng điểm khi hết 3 phút, trọng tài phân thắng bại theo thứ tự ưu tiên nào?',
      key_points: [
        '9.3.1: Đội đã an vị thành công Mustika lên Central Pillar.',
        '9.3.2: Đội có nhiều Khối Trời đang quay màu của mình lên trên hơn trên toàn sân.',
        '9.3.3: Đội có tổng số khối (Earth + Sky) đặt đúng trên các Building Spot Level 2 nhiều hơn.',
        '9.3.4: Đội có tổng số khối (Earth + Sky) đặt đúng trên các Building Spot Level 1 nhiều hơn.',
        '9.3.5: Nếu vẫn hòa → Ban giám khảo (Judges) quyết định người thắng dựa trên đánh giá kỹ thuật và tinh thần thể thao.'
      ],
      model_answer: 'Thứ tự phân định hòa giảm dần theo Điều 9.3: (1) Đội an vị Mustika trên Central Pillar; (2) Đội có nhiều Sky Block quay màu mình lên trên hơn trên toàn sân; (3) Đội có nhiều khối (Đất + Trời) hợp lệ trên Level 2 hơn; (4) Đội có nhiều khối hợp lệ trên Level 1 hơn; (5) Ban giám khảo (Judges) quyết định dựa trên chất lượng kỹ thuật và tinh thần fair-play.',
      rule_ref: 'Rulebook V1.1 · Điều 9.3 (9.3.1–9.3.5), tr. 27–28'
    },

    // 6. KỸ THUẬT ROBOT & AN TOÀN
    {
      id: 'TL-22',
      category: 'Kỹ thuật & An toàn',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Nêu các giới hạn kích thước (ban đầu & mở rộng tối đa) và giới hạn cân nặng của hai robot theo Luật V1.1.',
      key_points: [
        'Kích thước ban đầu (lúc setup trong Start/Retry Zone): mỗi robot ≤ 700 × 700 × 700 mm (D × R × C).',
        'Kích thước mở rộng tối đa trong trận (TR và BR): ≤ 1400 mm (Dài) × 1000 mm (Rộng) × 1200 mm (Cao).',
        'Cân nặng (cập nhật V1.1 Điều 11.8): TỔNG trọng lượng cả hai robot (TR + BR), bao gồm pin, bộ điều khiển tay và dây cáp dùng trong trận, không vượt quá 60 kg (thay vì 50 kg/robot như V1.0).',
        'Loại trừ cân nặng: laptop, nút kích hoạt rời dùng riêng cho setup/start/retry (phải bỏ khỏi sân trước khi chạy).'
      ],
      model_answer: 'Khi chưa chạy, mỗi robot phải lọt hộp 700 × 700 × 700 mm. Trong trận, cả TR và BR khi vươn tối đa không được vượt quá 1400 × 1000 × 1200 mm (Dài × Rộng × Cao). Theo V1.1 Điều 11.8, tổng khối lượng gộp cả hai robot (kèm pin trên xe, tay cầm, dây cáp dùng trong trận) tối đa là 60 kg; các thiết bị chỉ dùng để setup/kích hoạt/retry được loại trừ nhưng phải rút khỏi sân trước khi robot chạy.',
      rule_ref: 'Rulebook V1.1 · Điều 11.5–11.8, tr. 29'
    },
    {
      id: 'TL-23',
      category: 'Kỹ thuật & An toàn',
      level: 'Tình huống thực chiến',
      question: 'Luật quy định thế nào về giao tiếp vô tuyến, cấm giao tiếp giữa TR–BR và giới hạn của cảm biến trên BR?',
      key_points: [
        'Chuẩn RF cho phép (điều khiển tay TR, công tắc Start BR và Freeze/Resume): CHỈ Wi-Fi (IEEE 802.11), Zigbee (IEEE 802.15.4) và Bluetooth.',
        'Cấm giao tiếp TR ↔ BR (Điều 11.11): Tuyệt đối không gửi tín hiệu/thông tin mã hóa từ TR (hoặc người/thiết bị ngoài) cho BR, ngoại trừ nút Start và Freeze/Resume.',
        'Quyền tự cảm biến của BR: BR ĐƯỢC PHÉP dùng cảm biến gắn trên thân (camera, LiDAR, khoảng cách...) để tự quan sát trạng thái chung của sân, vật phẩm và robot khác nhằm tự ra quyết định độc lập.'
      ],
      model_answer: 'Chỉ được dùng Wi-Fi (802.11), Zigbee (802.15.4) và Bluetooth cho tay cầm TR, công tắc Start và Freeze/Resume của BR. Cấm tuyệt đối mọi thiết bị hoặc hành động truyền tín hiệu từ TR hay bên ngoài cho BR trong lúc thi đấu. Tuy nhiên, bản thân BR được phép trang bị cảm biến riêng để tự động quan sát sân đấu, vị trí khối và chuyển động của robot khác.',
      rule_ref: 'Rulebook V1.1 · Điều 11.9–11.11, tr. 29–30'
    },
    {
      id: 'TL-24',
      category: 'Kỹ thuật & An toàn',
      level: 'Tình huống thực chiến',
      question: 'Kể tên các giới hạn an toàn về nguồn điện, pin, khí nén, cơ cấu hút (suction) và Laser trên robot.',
      key_points: [
        'Nguồn năng lượng hợp lệ: Chỉ dùng pin, khí nén và/hoặc lực đàn hồi.',
        'Điện áp: Pin danh định tối đa ≤ 24V (kể cả khi nối tiếp); điện áp thực tế tối đa trong mọi mạch ≤ 42V.',
        'Cấm: ắc-quy chì-axit (lead-acid), pin dán keo kín (adhesive-sealed), chất nổ/nhiệt cao.',
        'Khí nén: Bình chuyên dụng hoặc chai nhựa nguyên vẹn an toàn, áp suất ≤ 600 kPa.',
        'Cơ cấu hút chân không (Điều 11.18): Được phép dùng nhưng không để lại cặn keo hay làm hư hại sân/vật phẩm.',
        'Laser: Chỉ dùng Class 1 hoặc Class 2 đạt chuẩn IEC 60825-1.'
      ],
      model_answer: 'Robot chỉ được dùng pin, khí nén hoặc lực đàn hồi. Điện áp danh định của pin (kể cả ghép nối tiếp) ≤ 24V và điện áp mạch ≤ 42V; cấm bình ắc-quy chì-axit và pin dán keo. Khí nén tối đa 600 kPa chứa trong bình chuyên dụng hoặc chai nhựa nguyên vẹn. Laser chỉ được dùng Class 1/Class 2 chuẩn IEC 60825-1. Cơ cấu hút chân không hợp lệ miễn không gây bẩn, rách hoặc hư hại mặt sân và các khối.',
      rule_ref: 'Rulebook V1.1 · Điều 11.12–11.16 & Điều 11.18'
    },
    {
      id: 'TL-25',
      category: 'Kỹ thuật & An toàn',
      level: 'Nâng cao',
      question: 'Trong thiết kế hộp vận chuyển (Transportation Box) và trường hợp có sai khác giữa Rulebook V1.1 với Appendix V1.1 thì áp dụng thế nào?',
      key_points: [
        'Hộp vận chuyển (Điều 11.17): Tối đa 1 hộp cho cả đội, kích thước tối đa 1500 × 800 × 900 mm (D × R × C), tổng trọng lượng cả hộp ≤ 180 kg.',
        'Dung sai chế tạo sân & vật phẩm (Điều 13.2): ±5% trừ khi có quy định khác (khối lượng vật phẩm ±20%).',
        'Thứ tự ưu tiên văn bản (Appendix Mục 1.3): Nếu có bất kỳ sai khác nào giữa Appendix V1.1 và Rulebook V1.1, Rulebook là văn bản có hiệu lực ưu tiên cao hơn (trừ khi BTC thông báo khác).'
      ],
      model_answer: 'Mỗi đội chuẩn bị tối đa 1 hộp vận chuyển robot kích thước không vượt quá 1500 × 800 × 900 mm và trọng lượng tổng ≤ 180 kg. Khi chế tạo sân hoặc vật phẩm, dung sai kích thước chung là ±5%. Nếu có mâu thuẫn thông số giữa Appendix V1.1 và Rulebook V1.1 thì áp dụng theo Rulebook V1.1 (trừ khi Ban tổ chức có thông báo chỉnh sửa riêng).',
      rule_ref: 'Rulebook V1.1 · Điều 11.17 & Điều 13.2; Appendix V1.1 · Mục 1.3'
    },

    // 7. MỞ RỘNG TÌNH HUỐNG THỰC CHIẾN & BẪY LUẬT V1.1 (TL-26 → TL-45)
    {
      id: 'TL-26',
      category: 'Nhân sự & Setup',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Điều kiện tư cách sinh viên của 3 thành viên chính thức và tối đa 3 thành viên Pit Crew (Điều 10.2–10.4) được quy định như thế nào?',
      key_points: [
        'Tất cả thành viên chính thức và Pit Crew phải là sinh viên cùng một trường Đại học/Cao đẳng/Học viện kỹ thuật (chưa tốt nghiệp và không phải học viên sau đại học).',
        'Trong trận đấu 3 phút: chỉ 3 thành viên sinh viên (cùng 1 giảng viên hướng dẫn đăng ký) trực tiếp ở khu vực thi đấu.',
        'Trong 1 phút Setup: tối đa 3 thành viên chính thức + tối đa 3 Pit Crew vào sân chuẩn bị; khi trận đấu bắt đầu Pit Crew phải rút về Pit Area.'
      ],
      model_answer: 'Theo Điều 10.2–10.4, toàn bộ 3 thành viên chính thức và tối đa 3 Pit Crew phải là sinh viên chưa tốt nghiệp (không phải học viên sau đại học) thuộc cùng một trường đại học/cao đẳng đại diện dự thi, kèm 1 giảng viên hướng dẫn. Chỉ 3 sinh viên chính thức ở khu vực thi đấu suốt trận 3 phút; tối đa 3 Pit Crew chỉ được hỗ trợ trong 1 phút Setup rồi rút về Pit Area.',
      rule_ref: 'Rulebook V1.1 · Điều 10.2–10.4, tr. 25'
    },
    {
      id: 'TL-27',
      category: 'Nhân sự & Setup',
      level: 'Tình huống thực chiến',
      question: 'Sau khi hết 1 phút Setup, đội có được để lại laptop, thiết bị kích hoạt hoặc thước căn chỉnh trên sân thi đấu không?',
      key_points: [
        'Không — mọi dụng cụ hỗ trợ setup, laptop, nút kích hoạt rời ngoài robot phải mang ra khỏi sân trước khi trận đấu bắt đầu.',
        'Các thiết bị chỉ dùng để setup/kích hoạt/retry được loại trừ khỏi tổng cân nặng 60 kg của TR+BR (Điều 11.8), nhưng bắt buộc rời khỏi sân khi vào trận.'
      ],
      model_answer: 'Tuyệt đối không được để lại trên sân. Theo Điều 4.1.3 và Điều 11.8, trước khi kết thúc 1 phút chuẩn bị, đội phải rút toàn bộ dụng cụ căn chỉnh, laptop và nút kích hoạt rời ra khỏi sân đấu. Các thiết bị kích hoạt rời này không tính vào tổng giới hạn 60 kg của TR và BR.',
      rule_ref: 'Rulebook V1.1 · Điều 4.1.3, tr. 14 & Điều 11.8, tr. 26'
    },
    {
      id: 'TL-28',
      category: 'Nhân sự & Setup',
      level: 'Tình huống thực chiến',
      question: 'Trong suốt trận đấu 3 phút, Giảng viên hướng dẫn và Pit Crew có được tham gia điều khiển robot hay chạy vào sân Retry giúp không?',
      key_points: [
        'Giảng viên hướng dẫn không được chạm vào robot trong trận hay điều khiển tay cầm thay sinh viên.',
        'Pit Crew phải ở lại Pit Area khi trận đấu bắt đầu, không được ở khu vực thi đấu hay thực hiện thao tác Retry trên sân.',
        'Mọi thao tác hô "Retry!", bê robot về Retry Zone và bấm Start/Freeze-Resume đều do 3 thành viên sinh viên chính thức thực hiện.'
      ],
      model_answer: 'Không. Suốt trận đấu 3 phút, Pit Crew phải rời sân về Pit Area (Điều 10.3), còn Giảng viên hướng dẫn không trực tiếp vận hành hay chạm vào robot. Chỉ 3 thành viên sinh viên chính thức được điều khiển TR, bấm Start/Freeze-Resume cho BR và thực hiện quy trình Retry theo hiệu lệnh trọng tài.',
      rule_ref: 'Rulebook V1.1 · Điều 10.2–10.3, tr. 25 & Điều 5.2, tr. 17'
    },
    {
      id: 'TL-29',
      category: 'Sân & Cấu kiện',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Hàng rào chu vi Level 1 (L1 Perimeter Barrier) có kích thước bao nhiêu, đặt bên trong hay ngoài ô 6000 × 6000 mm, và mở ở đâu?',
      key_points: [
        'Tiết diện hàng rào: dày 30 mm × cao 50 mm bao quanh chu vi Level 1.',
        'Đặt bên trong ranh giới 6000 × 6000 mm → lòng sàn chạy thực tế của Level 1 là 5940 × 5940 mm.',
        'Chỉ mở ngắt quãng tại đúng 2 vị trí Transfer Area (1000 × 1000 mm) của Đội Đỏ và Đội Xanh.'
      ],
      model_answer: 'Theo Appendix V1.1 (Mục 3.3 & 3.6), L1 Perimeter Barrier dày 30 mm, cao 50 mm và được gắn vào mép trong của mặt sàn Level 1 (6000 × 6000 mm), làm kích thước lòng sàn sử dụng thực tế còn 5940 × 5940 mm. Hàng rào này khép kín chu vi và chỉ mở tại 2 Khu vực Chuyển giao (Transfer Area).',
      rule_ref: 'Appendix V1.1 · Sec. APP-3.3 & APP-3.6 (p. 6–9)'
    },
    {
      id: 'TL-30',
      category: 'Sân & Cấu kiện',
      level: 'Tình huống thực chiến',
      question: 'So sánh thông số đường dốc (Ramp) và cầu thang (Stairs) nối Ground Area lên Level 1 theo Rulebook & Appendix V1.1.',
      key_points: [
        'Đường dốc (Ramp): dài 3500 mm, rộng 1000 mm, dốc thoải liên tục lên cao độ 600 mm của Level 1.',
        'Cầu thang (Stairs): gồm 3 bậc bước kích thước 300 mm (sâu) × 1000 mm (rộng) × 150 mm (cao mỗi bậc) dẫn lên Transfer Area ở cao độ 600 mm.',
        'BR có thể dùng Ramp hoặc Stairs để lên Level 1; riêng từ Level 1 lên Level 2 (+300 mm) theo V1.1 KHÔNG có cầu thang.'
      ],
      model_answer: 'Từ Ground (0 mm) lên Level 1 (600 mm) có hai lối cho mỗi đội: (1) Đường dốc Ramp dài 3500 mm, rộng 1000 mm; (2) Cầu thang Stairs rộng 1000 mm gồm 3 bậc bước (mỗi bậc sâu 300 mm, cao 150 mm) nối lên Transfer Area ở cao độ 600 mm. Từ L1 lên L2 hoàn toàn không có cầu thang theo bản V1.1.',
      rule_ref: 'Appendix V1.1 · Sec. APP-3.5 (p. 8)'
    },
    {
      id: 'TL-31',
      category: 'Sân & Cấu kiện',
      level: 'Tình huống thực chiến',
      question: 'Nêu kích thước và chức năng của 3 khu vực dùng chung (Shared Area) trên mặt đất, Level 1 và quanh Trụ Mustika.',
      key_points: [
        'Ground Shared Area: 1200 × 1200 mm ở trung tâm Ground Area, chứa lưới 5×5 đặt 12 Khối Trời (bỏ trống ô tâm).',
        'L1 Shared Area: các vùng rộng 750 × 1000 mm nằm dọc đường trung tâm trên L1 chứa 2 Building Spot dùng chung (và toàn bộ sàn L2 3000 × 3000 mm là L2 Shared Area).',
        'Vùng chung quanh Trụ Mustika: khu vực chung nhỏ quanh chân Trụ Mustika cho phép TR tiếp cận lấy Mustika.'
      ],
      model_answer: 'Trên sân có: (1) Ground Shared Area (1200 × 1200 mm) nơi xếp 12 Khối Trời; (2) Khu vực chung quanh Trụ Mustika để TR lấy bóng; (3) L1 Shared Area (750 × 1000 mm dọc đường phân cách chứa 2 Building Spot chung trên L1) và toàn bộ L2 (3000 × 3000 mm) là L2 Shared Area chứa 4 Building Spot và Trụ Trung tâm.',
      rule_ref: 'Appendix V1.1 · Sec. APP-3.2, APP-3.3 & APP-3.4 (p. 5–7)'
    },
    {
      id: 'TL-32',
      category: 'Chuyển giao & Mandate',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Tại sao TR không được phép chạm sàn Ground Area trong lúc đặt khối lên Transfer Area, và xử lý vi phạm này ra sao?',
      key_points: [
        'Theo Điều 3.4.5 & FAQ 3g, khi TR vẫn còn chạm mặt sàn Ground Area, TR bị CẤM cả đặt khối xuống sàn Transfer Area LẪN trao tay trực tiếp cho BR.',
        '(Cập nhật FAQ 3g): Ramp và Stairs KHÔNG thuộc Ground Area — TR chỉ cần chạy lên Ramp/Stairs/Transfer Area (0% chạm Ground Area, 0% lấn qua L1) là hợp lệ đặt khối hoặc trao tay cho BR.',
        'Cấm tuyệt đối: dùng móc treo vào sàn/thành L1, giác hút bám thành bên để nâng thân không chạm đất, nhảy lên không trung thả khối, hay ném/phóng vật phẩm (FAQ 3g, 3i).'
      ],
      model_answer: 'Theo Điều 3.4.5 và FAQ 3g, khi TR vẫn còn chạm sàn Ground Area thì bị CẤM cả đặt khối lên sàn Transfer Area lẫn trao tay trực tiếp cho BR (kế hoạch đứng dưới Ground vươn tay trao trên không hay móc thành L1 đều PHẠM LUẬT). Tuy nhiên Ramp và Stairs không tính là Ground Area: TR chỉ cần chạy lên Ramp/Stairs sao cho toàn bộ bánh rời hẳn sàn Ground Area (và 0% bộ phận lấn sang L1) là hợp lệ.',
      rule_ref: 'Rulebook V1.1 · Sec. 3.4.5 (p. 12); FAQ V1.0 · FAQ-3g; FAQ-3i; FAQ-3j'
    },
    {
      id: 'TL-33',
      category: 'Chuyển giao & Mandate',
      level: 'Tình huống thực chiến',
      question: 'Trong quá trình chuyển giao vật phẩm tại Transfer Area, TR và BR chạm vào nhau có bị phạt lỗi không? Nếu va chạm ở nơi khác thì sao?',
      key_points: [
        'Hợp lệ trong TA (Điều 4.4.3): Tiếp xúc vật lý giữa TR và BR bên trong ranh giới Transfer Area trong lúc chuyển giao là hoàn toàn được phép.',
        'Cần tránh: Sau khi nhận vật phẩm, hai xe phải tách nhau ra trước khi rời TA; đồng thời không để bộ phận TR vươn ra ngoài TA sang L1.'
      ],
      model_answer: 'Theo Điều 4.4.3, việc tiếp xúc vật lý giữa TR và BR khi đang chuyển giao khối hoặc Mustika bên trong Transfer Area là hợp lệ và không bị thổi phạt. Tuy nhiên đội vẫn phải đảm bảo hình chiếu thẳng đứng của TR không lấn ra khỏi TA vào các phần khác của L1.',
      rule_ref: 'Rulebook V1.1 · Sec. 4.4.3 (p. 16)'
    },
    {
      id: 'TL-34',
      category: 'Chuyển giao & Mandate',
      level: 'Tình huống thực chiến',
      question: 'Trụ Mustika hoạt động theo cơ chế nạp bóng như thế nào và mỗi đội được phép giữ tối đa mấy quả Mustika cùng lúc?',
      key_points: [
        'Mỗi đội chỉ được giữ tối đa 1 quả Mustika tại một thời điểm (kèm điều kiện không mang thêm bất kỳ Khối Đất/Trời nào).',
        'Ban Tổ chức chỉ nạp bổ sung quả Mustika mới lên Trụ Mustika của đội khi quả trước đó đã bị loại do lỗi hoặc Retry (Dropped/Invalid Mustika).',
        'Việc nạp bổ sung dừng lại ngay khi có 1 quả Mustika đầu tiên của một trong hai đội được an vị thành công trên Central Pillar.'
      ],
      model_answer: 'Theo Điều 3.6.6–3.6.8, mỗi đội chỉ giữ tối đa 1 quả Mustika tại cùng thời điểm. Nếu làm rơi hoặc bị Retry khi đang giữ Mustika, quả đó bị loại và trọng tài/trợ lý nạp lại quả mới lên Trụ Mustika của đội. Cơ chế nạp bổ sung này chấm dứt ngay khi có một đội an vị thành công quả Mustika đầu tiên lên Central Pillar.',
      rule_ref: 'Rulebook V1.1 · Sec. 3.6.6 & Sec. 3.6.8 (p. 13)'
    },
    {
      id: 'TL-35',
      category: 'Chuyển giao & Mandate',
      level: 'Nâng cao',
      question: 'Nếu Đội Đỏ vừa đặt thành công quả Mustika đầu tiên lên Central Pillar trong khi Đội Xanh cũng đang cầm 1 quả Mustika trên tay, quả của Đội Xanh tính thế nào?',
      key_points: [
        'Trận đấu KHÔNG dừng lại mà vẫn chạy đủ hết 3 phút; chỉ quả Mustika đầu tiên an vị hợp lệ mới ghi 250 điểm (Đội Đỏ).',
        '(Cập nhật FAQ 3u): Quả Mustika Đội Xanh đang cầm thành VÔ HIỆU nhưng vẫn bị áp luật như Mustika thường — robot giữ nó CẤM mang thêm khối, đánh rơi vẫn bị Forced Retry.',
        'Muốn bỏ quả Mustika vô hiệu để đi lấy khối tiếp, Đội Xanh bắt buộc phải xin Retry để đội viên giao lại quả Mustika đó cho trọng tài/trợ lý.'
      ],
      model_answer: 'Theo Điều 3.6.8 và FAQ 3u: trận đấu vẫn chạy đủ 3 phút, nhưng quả Mustika Đội Xanh đang cầm lập tức trở thành vô hiệu và vẫn chịu mọi ràng buộc như Mustika thường (không được mang kèm khối, đánh rơi bị Forced Retry). Để bỏ đi và tiếp tục lấy khối xây/lật tháp, Đội Xanh phải xin Retry để đội viên giao lại cho trọng tài.',
      rule_ref: 'Rulebook V1.1 · Sec. 3.6.7–3.6.8, 4.2.3 & 8.5.2; FAQ V1.0 · FAQ-3u'
    },
    {
      id: 'TL-36',
      category: 'Chuyển giao & Mandate',
      level: 'Tình huống thực chiến',
      question: 'Phân biệt hành vi Lật Sky Block hợp lệ trên tháp đối thủ (Điều 3.5.8) với hành vi mang Sky Block sang tháp khác.',
      key_points: [
        'Hợp lệ: BR nhấc Khối Trời ngay tại đỉnh tháp đó, xoay/lật để mặt màu đội mình hướng lên trên, rồi đặt lại ĐÚNG vào chính tháp đó.',
        'Cấm: Nhặt Khối Trời từ tháp này mang sang đặt lên một tháp khác, hoặc làm rơi Khối Trời trong lúc đang lật.',
        'Hình phạt nếu mang đi/làm rơi: Robot bị Forced Retry, khối bị rơi có thể bị loại và tháp gốc được khôi phục nguyên trạng.'
      ],
      model_answer: 'Theo Điều 3.5.8, BR chỉ được nhấc Khối Trời của một tháp lên để lật đổi màu và bắt buộc đặt trở lại đúng chính tháp ban đầu (điểm đổi sau khi đặt xong hoàn chỉnh). Nếu BR nhấc Khối Trời mang sang Building Spot khác hoặc làm rơi trong quá trình lật, trọng tài thổi Forced Retry và khôi phục lại tháp gốc.',
      rule_ref: 'Rulebook V1.1 · Sec. 3.5.8 (p. 12)'
    },
    {
      id: 'TL-37',
      category: 'Vi phạm & Retry',
      level: 'Nâng cao',
      question: 'Nếu một robot vô tình va chạm làm 3 Khối Trời (Sky Block) cùng văng ra khỏi Ground Shared Area trong cùng một sự cố, trọng tài xử lý số khối này ra sao?',
      key_points: [
        'Robot phạm lỗi nhận ngay 1 lượt Forced Retry (Điều 6.3).',
        'Để tránh làm cạn kiệt nguồn Khối Trời chung do một pha va chạm vô ý: CHỈ 1 Khối Trời bị loại vĩnh viễn.',
        '2 Khối Trời còn lại được trọng tài đặt trả về các ô trống hợp lệ trong Ground Shared Area khi khu vực an toàn.'
      ],
      model_answer: 'Điều 6.3 quy định rõ ngoại lệ cho va chạm tập thể trên Ground Shared Area: robot vẫn chịu Forced Retry, nhưng chỉ có 1 Khối Trời bị loại bỏ; tất cả các Khối Trời khác rời khỏi vùng cùng sự cố đó sẽ được trọng tài đặt trả lại các ô trống trên Ground Shared Area ngay khi an toàn.',
      rule_ref: 'Rulebook V1.1 · Sec. 6.3 (p. 19)'
    },
    {
      id: 'TL-38',
      category: 'Vi phạm & Retry',
      level: 'Tình huống thực chiến',
      question: 'Nếu TR nhặt 4 khối cùng lúc, hoặc một robot đang cầm Mustika lại kẹp thêm 1 Khối Đất/Trời, trọng tài xử lý từng vật phẩm thế nào?',
      key_points: [
        'Vi phạm Carry Limit (Điều 6.4): TR tối đa 3 khối, BR tối đa 2 khối; khi cầm Mustika thì giới hạn mang khối = 0.',
        'Robot bị Forced Retry ngay lập tức.',
        'Nếu vượt số khối (vd 4 khối ở TR): chỉ khối lấy sau cùng vượt giới hạn bị loại; robot giữ lại 3 khối hợp lệ khi Retry. Nếu cầm khối kèm Mustika: khối mang kèm bị loại theo 6.4 và Mustika đang giữ cũng bị loại rồi nạp lại theo 5.1.3 & 6.2.'
      ],
      model_answer: 'Theo Điều 6.4 kết hợp Điều 5.1.3 và 6.2: robot vi phạm giới hạn mang bị Forced Retry; khối lấy sau cùng vượt mức (hoặc khối mang kèm Mustika) bị hủy bỏ. Riêng nếu đang giữ Mustika khi bị Forced Retry thì quả Mustika đó cũng bị loại khỏi sân và được nạp quả mới lên Trụ Mustika.',
      rule_ref: 'Rulebook V1.1 · Sec. 6.4 (p. 19–20), Sec. 5.1.3 (p. 17) & Sec. 6.2 (p. 19)'
    },
    {
      id: 'TL-39',
      category: 'Vi phạm & Retry',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Trong tình huống Retry (tự xin hoặc Forced Retry), khi nào Builder Robot (BR) mới được quyền đặt về L1 Retry Zone trên Level 1?',
      key_points: [
        'TR luôn bắt buộc phải quay về một trong 2 ô Start/Retry Zone dưới Ground Area.',
        'BR được tự chọn về Start/Retry Zone dưới Ground HOẶC L1 Retry Zone (700 × 700 mm trên L1).',
        'Điều kiện bắt buộc để dùng L1 Retry Zone: BR phải đã từng di chuyển vào hoàn toàn sàn Level 1 ít nhất 1 lần trước đó trong trận đấu.'
      ],
      model_answer: 'Theo Điều 5.3.1, TR luôn phải về Start/Retry Zone dưới Ground. Riêng BR chỉ được phép chọn đặt về L1 Retry Zone trên sàn Level 1 nếu trong trận đấu đó BR đã từng tiến vào hoàn toàn trên Level 1 ít nhất một lần; nếu chưa từng lên L1 hoàn toàn thì BR vẫn phải về Start/Retry Zone dưới mặt đất.',
      rule_ref: 'Rulebook V1.1 · Sec. 5.3.1 (p. 17)'
    },
    {
      id: 'TL-40',
      category: 'Vi phạm & Retry',
      level: 'Nâng cao',
      question: 'Trong pha tranh chấp trên Building Spot chung, nếu cả BR Đỏ và BR Xanh cùng lúc chạm làm đổ một tháp đã xây, trọng tài xử lý sao?',
      key_points: [
        'Cả hai robot tham gia va chạm đều bị tuyên bố Forced Retry (Điều 6.6).',
        'Tháp bị đổ được trọng tài khôi phục lại nguyên trạng trước thời điểm xảy ra va chạm; các khối thuộc tháp đó KHÔNG bị tính là Failure/Invalid.',
        'Nếu có khối mới đang được robot mang đến đặt trong lúc va chạm thì khối đang mang đó có thể bị loại tùy theo lỗi cụ thể.'
      ],
      model_answer: 'Theo quy tắc Bảo vệ Tháp (Điều 6.6.1–6.6.4), khi cả hai robot cùng tác động làm đổ tháp thì cả hai đều chịu Forced Retry. Trọng tài sẽ dựng lại nguyên trạng tháp trước va chạm (các khối vốn nằm trên tháp không bị hủy), chỉ loại khối đang được mang tới đặt khi sự cố xảy ra.',
      rule_ref: 'Rulebook V1.1 · Sec. 6.6.1–6.6.4 (p. 20)'
    },
    {
      id: 'TL-41',
      category: 'Tính điểm & Hòa',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Nếu TR đã đặt thành công 1 Khối Đất gọn vào Transfer Area (+5đ), sau đó BR nhấc lên nhưng làm rơi xuống sàn L1, đội có bị trừ lại 5 điểm Transfer không?',
      key_points: [
        'Không bị trừ — Điểm Transfer (+5đ/khối) được cộng ngay khi khối nằm gọn hợp lệ trong Transfer Area và được giữ VĨNH VIỄN.',
        'Mỗi khối chỉ được tính điểm Transfer tối đa 1 lần trong cả trận (lấy ra đặt vào lại TA không được cộng thêm +5đ nữa).',
        'Khối Đất bị làm rơi sẽ bị loại theo lỗi Failure (Điều 5.1.4), riêng robot BR không bị Forced Retry.'
      ],
      model_answer: 'Theo Điều 8.1, điểm Transfer (+5đ) một khi đã ghi nhận hợp lệ tại Transfer Area là giữ vĩnh viễn và không bị thu hồi dù sau đó khối bị Failure hay robot bị Retry. Tuy nhiên mỗi khối chỉ ăn điểm Transfer tối đa 1 lần trong trận, không thể thả lại để tính điểm lần hai.',
      rule_ref: 'Rulebook V1.1 · Sec. 8.1 (p. 22) & Sec. 5.1.4 (p. 17)'
    },
    {
      id: 'TL-42',
      category: 'Tính điểm & Hòa',
      level: 'Nâng cao',
      question: 'Một đội chỉ đặt toàn Khối Đất trên 2 tháp L1 (không đặt Sky Block) thì có mở được Sanctuary Mandate để ghi điểm Mustika 250đ không?',
      key_points: [
        'Không — điều kiện mở Sanctuary Mandate (Điều 3.6.1) yêu cầu tối thiểu 2 THÁP HOÀN CHỈNH (đủ Đất 1 + Đất 2 + Sky Block mặt đội mình hướng lên trên).',
        'Trong đó ít nhất 1 Tháp Hoàn chỉnh phải nằm ở L1 Shared Area hoặc L2 Shared Area.',
        'Vì vậy thiếu Sky Block trên đỉnh thì tháp chỉ ghi điểm khối Đất rời (10đ/20đ), chưa tính là Tháp Hoàn chỉnh.'
      ],
      model_answer: 'Không. Theo Điều 3.6.1 và định nghĩa Tháp Hoàn chỉnh (Điều 3.5.7), đội bắt buộc phải hoàn thành đủ cấu trúc Đất → Đất → Sky Block (mặt màu mình hướng lên trên) ở ít nhất 2 tháp đứng cùng lúc, trong đó tối thiểu 1 tháp thuộc L1 Shared Area hoặc L2 Shared Area thì mới mở khóa được Sanctuary Mandate.',
      rule_ref: 'Rulebook V1.1 · Sec. 3.5.7 (p. 12) & Sec. 3.6.1 (p. 13)'
    },
    {
      id: 'TL-43',
      category: 'Tính điểm & Hòa',
      level: 'Tình huống thực chiến',
      question: 'Đúng lúc còi kết thúc 3 phút vang lên, BR vẫn đang chạm nhẹ vào quả Mustika đã đặt trên đỉnh Central Pillar (hoặc đang đỡ Khối Trời trên đỉnh tháp L2). Điểm phần đó tính thế nào?',
      key_points: [
        '0 điểm cho vật phẩm vẫn còn bị robot của CHÍNH ĐỘI HƯỞNG ĐIỂM chạm/đỡ (Điều 8.6.1 & 9.2).',
        '(Cập nhật FAQ 3r): Robot chạm vào khối ghi điểm của ĐỐI PHƯƠNG lúc hết giờ KHÔNG hủy điểm đối phương; cú lật Sky Block chưa xong giữ nguyên màu ngửa cuối cùng.',
        '(Cập nhật FAQ 6k): Mustika được thả TRƯỚC tiếng còi mà tự lăn/rơi nằm yên trong ổ Central Pillar SAU tiếng còi (buzzer beater) VẪN TÍNH ĐIỂM.'
      ],
      model_answer: 'Theo Điều 8.6.1 và FAQ 3r, vật phẩm còn bị robot của chính đội ghi điểm chạm vào lúc còi kêu sẽ tính 0 điểm — nhưng robot chạm vào vật phẩm của đối phương không hủy điểm đối phương, và cú lật dở giữ màu cũ. Riêng Mustika thả trước còi mà tự rơi vào ổ sau còi (buzzer beater — FAQ 6k) vẫn tính 250 điểm.',
      rule_ref: 'Rulebook V1.1 · Sec. 8.6.1 & 9.2; FAQ V1.0 · FAQ-3r; FAQ-6k'
    },
    {
      id: 'TL-44',
      category: 'Kỹ thuật & An toàn',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Builder Robot (BR) được phép khởi động như thế nào theo Điều 11.19, và đội thường dễ trượt kiểm tra kỹ thuật ở các lỗi cân nặng/kích thước nào?',
      key_points: [
        'Khởi động BR (Điều 11.19): chỉ bằng một thao tác bấm công tắc Start (trên thân BR hoặc thiết bị kích hoạt rời) khi có hiệu lệnh bắt đầu hoặc sau Retry; sau đó cấm mọi can thiệp thủ công.',
        'Lỗi cân nặng thường gặp: tổng 60 kg (Điều 11.8) tính gộp CẢ hai robot TR + BR cùng pin dự phòng trên xe, tay cầm và dây cáp dùng trong trận.',
        'Lỗi kích thước ban đầu: mỗi xe ≤ 700 × 700 × 700 mm kể cả dây, ống khí, ăng-ten hay phần tay kẹp gập lại.'
      ],
      model_answer: 'Theo Điều 11.19, BR chỉ được khởi động bằng thao tác bấm công tắc Start khi bắt đầu trận hoặc khi Retry được xác nhận. Khi kiểm tra kỹ thuật (Inspection), đội cần nhớ mức 60 kg là tổng khối lượng của CẢ hai robot kèm tay cầm và dây cáp dùng trong trận, đồng thời kích thước gập gọn ban đầu mỗi xe không được thò chi tiết nào vượt quá khối lập phương 700 mm.',
      rule_ref: 'Rulebook V1.1 · Sec. 11.5–11.8 & Sec. 11.19 (p. 26–27)'
    },
    {
      id: 'TL-45',
      category: 'Kỹ thuật & An toàn',
      level: 'Nâng cao',
      question: 'Những tình huống phát sinh trên sân chưa được nêu rõ trong Rulebook sẽ do ai quyết định cuối cùng, và đội gửi thắc mắc luật chính thức qua đâu?',
      key_points: [
        'Mọi tình huống chưa được đề cập rõ trong Rulebook thuộc quyền quyết định cuối cùng của Ban Giám khảo (Judges) và Ban Tổ chức (Điều 13.1).',
        'Ban Tổ chức có quyền bổ sung quy định an toàn trong trường hợp cần thiết (Điều 13.2/13.4).',
        'Mọi câu hỏi chính thức về luật thi đấu gửi qua website ABU Robocon 2027 để BTC phản hồi và cập nhật vào mục FAQ (Điều 13.3).'
      ],
      model_answer: 'Theo Mục 13 (Điều 13.1 & 13.3), mọi tình huống chưa quy định cụ thể trong Rulebook sẽ do Ban Giám khảo và Ban Tổ chức đưa ra quyết định cuối cùng tại hiện trường. Trước giải đấu, các câu hỏi chính thức về giải thích luật phải gửi thông qua website chính thức của ABU Robocon 2027 để cập nhật vào mục FAQ chung.',
      rule_ref: 'Rulebook V1.1 · Sec. 13.1 & Sec. 13.3 (p. 29)'
    },
    // 7. CẬP NHẬT THỰC CHIẾN FAQ VERSION 1.0 (12/2026)
    {
      id: 'TL-46',
      category: 'Cập nhật FAQ V1.0',
      level: 'Tình huống thực chiến',
      question: 'TR có bắt buộc phải leo hết lên mặt phẳng Transfer Area mới được đặt khối hoặc trao tay cho BR không? Chế móc bám thành L1 để nhấc bánh khỏi Ground Area có được không?',
      key_points: [
        'KHÔNG bắt buộc leo hết lên Transfer Area: Ramp và Stairs không thuộc Ground Area — chỉ cần mọi bánh/điểm chạm của TR đang nằm trên Ramp, Stairs hoặc Transfer Area và 0% chạm sàn Ground Area là hợp lệ.',
        'PHÁ SẢN phương án móc/hút thành L1: FAQ 3g cấm tuyệt đối treo bằng móc vào sàn/thành L1, cấm giác hút bám thành bên, cấm nhảy trên không thả khối và cấm ném/phóng.',
        'Ranh giới L1: 0% bộ phận của TR được vượt qua mép Transfer Area sang Level 1 (Luật 6.1.1); khi trao tay trực tiếp, BR phải vươn tay sang vùng trời Transfer Area để đón.'
      ],
      model_answer: 'Theo FAQ 3g, TR không cần leo hết lên đỉnh Transfer Area: chỉ cần chạy lên dốc Ramp (hoặc Stairs) sao cho 100% bánh rời hẳn sàn Ground Area là được đặt khối hoặc trao tay cho BR, miễn không bộ phận nào của TR lấn sang Level 1. Ngược lại, mọi cơ cấu móc treo vào sàn/thành L1, giác hút bám thành bên để nhấc thân khỏi Ground Area, hay nhảy lên không trung thả khối đều bị cấm tuyệt đối.',
      rule_ref: 'FAQ V1.0 · FAQ-3g; FAQ-3i; FAQ-3j; Rulebook V1.1 · Sec. 3.4.5 & 6.1.1'
    },
    {
      id: 'TL-47',
      category: 'Cập nhật FAQ V1.0',
      level: 'Tình huống thực chiến',
      question: 'Khi TR trao quả Mustika cho BR và khi cả 2 cùng giữ 1 khối lúc trao tay, cần thỏa mãn điều kiện nào để không bị lỗi?',
      key_points: [
        'Trao Mustika (FAQ 3h): bắt buộc có khoảnh khắc CẢ TR và BR cùng chạm vào quả Mustika đồng thời; cấm thả rơi vào phễu hứng hay ném sang BR.',
        'Vị trí trao (FAQ 3j): 1 robot có thể đứng ngoài Transfer Area miễn khối và phần tiếp xúc nằm trong Transfer Area (và TR không chạm Ground Area).',
        'Giới hạn mang (FAQ 4c): lúc cả TR và BR cùng cầm 1 khối thì khối đó tính vào giới hạn mang của TR; khi TR nhả hẳn mới tính cho BR.'
      ],
      model_answer: 'Theo FAQ 3h, khi trao Mustika bắt buộc phải có khoảnh khắc cả TR và BR cùng chạm vào bóng đồng thời (cấm thả rơi hoặc ném). Theo FAQ 4c, trong lúc cả hai robot cùng giữ 1 khối, khối đó tính vào giới hạn mang của TR và chỉ chuyển sang tính cho BR khi TR đã nhả hẳn.',
      rule_ref: 'FAQ V1.0 · FAQ-3h; FAQ-3j; FAQ-4c'
    },
    {
      id: 'TL-48',
      category: 'Cập nhật FAQ V1.0',
      level: 'Tình huống thực chiến',
      question: 'Thế nào mới được tính là "hiện diện vật lý trên Level 2"? Nếu BR chưa hiện diện trên L2 mà đặt Earth Block hoặc Sky Block thì phạt khác nhau ra sao?',
      key_points: [
        'Hiện diện vật lý trên L2 (FAQ 3l): MỌI bộ phận tiếp xúc sân của BR phải chạm mặt sàn L2 — không chạm L1 và không chạm thành đứng 300mm của L2. Tay/phần trên được phép nhô ra vùng trời L1 của chính đội mình.',
        'KHÔNG tính là hiện diện trên L2: đứng L1 vươn tay lên (FAQ 3o), treo mép/móc lên L2, chạm thành đứng, hoặc đang nhảy trên không (FAQ 3l). Áp dụng cho cả đặt khối lẫn lật Sky Block ở L2.',
        'Hình phạt (FAQ 3m): đặt Sky Block → Forced Retry + hủy khối; đặt Earth Block → lỗi Failure + gỡ bỏ khối khỏi sân.'
      ],
      model_answer: 'Theo FAQ 3l–3o, BR chỉ được tính là hiện diện vật lý trên Level 2 khi toàn bộ điểm tiếp xúc sân của BR nằm trên mặt sàn L2 (không chạm L1, không chạm thành đứng 300mm, không bám mép hay nhảy), trong khi tay máy/khung phía trên cao ĐƯỢC PHÉP vươn ra vùng trời L1 của chính đội mình. Nếu vi phạm: đặt Sky Block bị Forced Retry + hủy khối, còn đặt Earth Block bị Failure + gỡ khối.',
      rule_ref: 'FAQ V1.0 · FAQ-3l; FAQ-3m; FAQ-3n; FAQ-3o; Rulebook V1.1 · Sec. 3.5.4'
    },
    {
      id: 'TL-49',
      category: 'Cập nhật FAQ V1.0',
      level: 'Tình huống thực chiến',
      question: 'Luật Ưu tiên vào trước (Priority) áp dụng ở những khu vực nào trên sân và KHÔNG áp dụng ở đâu? Nếu 2 BR vào cùng lúc không phân định được thì xử lý sao?',
      key_points: [
        'CÓ ưu tiên vào trước (FAQ 6e): toàn bộ mỗi ô L1 Shared Area (1000×750 mm) và từng Building Spot trên L2 — tính từ lúc BR hoặc khối BR cầm vào khu/vùng trời cho đến khi rời hoàn toàn.',
        'Đối phương xâm nhập khu đang có ưu tiên → Forced Retry. Nếu trọng tài không xác định được ai vào trước → CẢ HAI BR đều bị Forced Retry.',
        'KHÔNG có ưu tiên (FAQ 6d, 6e): Central Pillar (trụ giữa L2), Ground Shared Area và vùng quanh Mustika Pillar (2 đội vào cùng lúc được, nhưng cấm chạm vật đối phương đang cầm).'
      ],
      model_answer: 'Theo FAQ 6d & 6e, quyền ưu tiên vào trước chỉ áp dụng cho toàn bộ mỗi ô L1 Shared Area và từng Building Spot trên L2 (tính cả BR, khối đang cầm và vùng trời). Đối phương xâm nhập bị Forced Retry; nếu không rõ ai vào trước thì cả 2 BR đều bị Forced Retry. Riêng Central Pillar và Ground Shared Area không có luật ưu tiên.',
      rule_ref: 'FAQ V1.0 · FAQ-6d; FAQ-6e; Rulebook V1.1 · Sec. 6.5'
    },
    {
      id: 'TL-50',
      category: 'Cập nhật FAQ V1.0',
      level: 'Tình huống thực chiến',
      question: 'Nếu BR hoặc TR của ta bị đối phương phạm luật ưu tiên/cản trở làm rơi khối đang cầm, khối đó có bị hủy hoặc tính Failure không?',
      key_points: [
        'KHÔNG bị hủy và KHÔNG tính Failure; robot đối phương bị Forced Retry (FAQ 6f, 6g).',
        'Với BR đang định đặt khối lên Building Spot: trọng tài/trợ lý đặt hộ khối đúng vị trí và TÍNH ĐIỂM cho đội bị hại.',
        'Với khối chưa đặt được (hoặc rơi ngoài Building Spot ở L2 / khối của TR ở Ground Shared): đội viên được NẠP LẠI khối lên robot ngay tại vị trí hiện tại khi robot dừng/Freeze theo lệnh trọng tài.'
      ],
      model_answer: 'Theo FAQ 6f & 6g, khối rơi do lỗi ưu tiên hoặc vi phạm của đối phương không bị hủy và không tính Failure (đối phương nhận Forced Retry). Trọng tài sẽ đặt hộ và tính điểm các khối BR đang chuẩn bị đặt lên Building Spot; các khối còn lại (của BR hoặc TR) được đội viên nạp lại trực tiếp lên robot tại chỗ khi robot dừng/Freeze theo hiệu lệnh trọng tài.',
      rule_ref: 'FAQ V1.0 · FAQ-6f; FAQ-6g; Rulebook V1.1 · Sec. 6.5'
    },
    {
      id: 'TL-51',
      category: 'Cập nhật FAQ V1.0',
      level: 'Tình huống thực chiến',
      question: 'Khi đặt tháp 3 tầng lên Building Spot 500×500 mm, các khối có bắt buộc phải vuông góc và nằm gọn 100% trong ô xanh cả 3 tầng không?',
      key_points: [
        'Earth Block đáy (tầng 1): bắt buộc nằm phẳng và nằm 100% BÊN TRONG Building Spot 500×500 mm, nhưng xoay chéo góc bất kỳ đều hợp lệ (FAQ 3q, 8b).',
        'Earth Block giữa (tầng 2) và Sky Block (tầng 3): chỉ cần nằm phẳng trên khối dưới hợp lệ và ĐƯỢC PHÉP NHÔ RA NGOÀI biên Building Spot (FAQ 8b).',
        'BR được đặt 2 khối cùng lúc (FAQ 3k) miễn giữ đúng thứ tự và giới hạn mang; khối đặt trên khối không hợp lệ không có điểm.'
      ],
      model_answer: 'Không cần cả 3 tầng nằm trong ô và không cần vuông góc. Theo FAQ 3q & 8b, chỉ Earth Block đáy phải nằm phẳng và gọn 100% trong Building Spot (xoay góc tùy ý). Earth Block tầng 2 và Sky Block tầng 3 chỉ cần nằm phẳng trên khối dưới hợp lệ và được phép nhô ra ngoài viền Building Spot.',
      rule_ref: 'FAQ V1.0 · FAQ-3k; FAQ-3q; FAQ-8b; Rulebook V1.1 · Sec. 8.2'
    },
    {
      id: 'TL-52',
      category: 'Cập nhật FAQ V1.0',
      level: 'Tình huống thực chiến',
      question: 'Trong tình huống lật Sky Block đối phương, BR được rút khối vào trong thân xe xoay không? Và chuyện gì xảy ra nếu đặt nhầm thêm 1 Sky Block thành tầng 4?',
      key_points: [
        'Rút vào thân để xoay (FAQ 3s): ĐƯỢC PHÉP đưa Sky Block vào trong thân BR để xoay lật, nhưng bắt buộc trả lại đúng tháp cũ; CẤM giữ giấu trong thân hay đặt sang tháp khác; CẤM nhấc Sky Block đang ngửa màu đội mình.',
        'Đặt thêm Sky Block tầng 4 lên Tháp hoàn chỉnh (FAQ 6c): robot đặt bị Forced Retry + hủy khối tầng 4; Sky Block tầng 3 VẪN GIỮ NGUYÊN ĐIỂM (bất kể đội nào đặt tầng 4).'
      ],
      model_answer: 'Theo FAQ 3s, BR được đưa Sky Block đối phương vào trong thân để xoay lật rồi đặt lại đúng tháp đó (cấm giấu trong thân, cấm đổi tháp, cấm nhấc khối đang ngửa màu mình). Theo FAQ 6c, nếu đặt nhầm thêm Sky Block tầng 4 lên tháp hoàn chỉnh, robot đặt bị Forced Retry và khối tầng 4 bị hủy, nhưng Sky Block tầng 3 vẫn giữ nguyên điểm.',
      rule_ref: 'FAQ V1.0 · FAQ-3s; FAQ-6c; Rulebook V1.1 · Sec. 3.5.8 & 6.3'
    },
    {
      id: 'TL-53',
      category: 'Cập nhật FAQ V1.0',
      level: 'Tình huống thực chiến',
      question: 'Phân biệt chính xác khi nào BR xâm phạm vùng trời bị phạt (FAQ 3b, 6a, 6b) và khi nào BR mới được phép chạm khối ở Transfer Area?',
      key_points: [
        'Sau khi BR đã vào hoàn toàn Transfer Area hoặc L1, bất kỳ bộ phận nào của BR quay lại vùng trời Ground Area / Ramp / Stairs đều VI PHẠM (ngoại lệ duy nhất: lúc đang restart từ L1 Retry Zone — FAQ 5a). Riêng khối BR cầm nhô ra vùng trời Ground không tự thành lỗi (FAQ 6a).',
        'BR đang nằm hoàn toàn trên L2 mà bất kỳ bộ phận nào nhô sang vùng trời L1 của ĐỐI PHƯƠNG → VI PHẠM Luật 6.1.2 (FAQ 6b).',
        'BR chỉ được chạm khối trong Transfer Area SAU KHI đã ít nhất 1 lần nằm hoàn toàn trong Transfer Area hoặc L1 (áp dụng cả sau restart từ Start/Retry Zone — FAQ 3b).'
      ],
      model_answer: 'Theo FAQ 3b, 6a & 6b: (1) BR phải vào hoàn toàn Transfer Area hoặc L1 ít nhất 1 lần rồi mới được chạm khối ở Transfer Area; (2) sau đó cấm bất kỳ bộ phận nào của BR lùi vào vùng trời Ground/Ramp/Stairs (trừ lúc restart từ L1 Retry Zone); (3) khi đứng trên L2 cấm nhô bộ phận sang vùng trời L1 đối phương.',
      rule_ref: 'FAQ V1.0 · FAQ-3b; FAQ-6a; FAQ-6b; Rulebook V1.1 · Sec. 3.2.2 & 6.1.2'
    },
    {
      id: 'TL-54',
      category: 'Cập nhật FAQ V1.0',
      level: 'Tình huống thực chiến',
      question: 'Khi BR chạm vào tháp đang đứng, trường hợp nào bị tính lỗi Bảo vệ Tháp (Collapse) và trường hợp nào KHÔNG bị phạt?',
      key_points: [
        'KHÔNG phạt (FAQ 6i, 6j): đi vào vùng trời trên ô trống, không chạm tháp, hoặc chạm nhẹ làm tháp xê dịch nhưng Earth Block đáy vẫn nằm phẳng trong Building Spot.',
        'BỊ PHẠT Forced Retry + Khôi phục tháp (FAQ 6j): làm Earth Block (đối phương hoặc của mình) chạm sàn ngoài Building Spot hoặc không còn nằm phẳng; cầm Earth Block đối phương; cầm Earth Block mình khi đã có Sky Block/khối đối phương đè lên; nhấc Sky Block đang ngửa màu mình hoặc đặt Sky Block sang tháp khác.'
      ],
      model_answer: 'Theo FAQ 6i & 6j, chạm nhẹ hoặc làm tháp xê dịch trong khi Earth Block đáy vẫn nằm phẳng trong Building Spot không bị tính lỗi. Bảo vệ Tháp (Forced Retry + khôi phục) chỉ kích hoạt khi làm khối rơi chạm sàn ngoài ô, không còn nằm phẳng, cầm khối đối phương, cầm khối đáy của mình đã có tầng khác đè lên, hoặc thao tác sai với Sky Block.',
      rule_ref: 'FAQ V1.0 · FAQ-6i; FAQ-6j; Rulebook V1.1 · Sec. 6.6'
    },
    {
      id: 'TL-55',
      category: 'Cập nhật FAQ V1.0',
      level: 'Tình huống thực chiến',
      question: 'Khi đối phương đã an vị Mustika trước trong lúc TR của ta vẫn đang cầm 1 quả Mustika khác, TR có được vứt quả đó đi hoặc lấy thêm khối không? Và TR có được đứng chờ sẵn cạnh Mustika Pillar trước Sanctuary Mandate không?',
      key_points: [
        'Mustika vô hiệu vẫn áp luật như Mustika thường (FAQ 3u): robot đang giữ nó CẤM mang thêm khối, đánh rơi vẫn bị Forced Retry. Muốn bỏ đi bắt buộc phải xin Retry để đội viên giao lại cho trọng tài.',
        'Cấm đứng chờ (FAQ 3t, 6h): TR chỉ được vào vùng 1000×1000 mm quanh Mustika Pillar SAU KHI đội đạt Sanctuary Mandate và không đang cầm Mustika; trước đó cấm đứng chờ trong vùng này.'
      ],
      model_answer: 'Theo FAQ 3u, Mustika đã vô hiệu vẫn bị xử như Mustika thường: không được mang thêm khối, làm rơi vẫn bị Forced Retry; muốn bỏ phải xin Retry để đội viên giao trọng tài. Đồng thời theo FAQ 3t & 6h, TR không được đứng chờ trong vùng 1000×1000 mm quanh Mustika Pillar trước khi đội hoàn thành Sanctuary Mandate.',
      rule_ref: 'FAQ V1.0 · FAQ-3t; FAQ-3u; FAQ-6h; Rulebook V1.1 · Sec. 3.6.6–3.6.8'
    },
    {
      id: 'TL-56',
      category: 'Cập nhật FAQ V1.0',
      level: 'Tình huống thực chiến',
      question: 'Khi Restart sau Retry/Forced Retry, quy định vị trí trong Retry Zone, chọn ô và giữ khối khác gì so với lúc Setup đầu trận?',
      key_points: [
        'Vị trí (FAQ 5a): khác với Setup (lọt gọn 100% hình chiếu đứng), khi Restart sau Retry chỉ cần MỌI BỘ PHẬN CHẠM SÀN nằm trong Retry Zone (tay máy/khung phía trên cao ĐƯỢC PHÉP vươn ra ngoài ô).',
        'Chọn ô (FAQ 5d): robot được dùng bất kỳ 1 trong 2 Start/Retry Zone còn trống (không bắt buộc về lại ô xuất phát ban đầu).',
        'Giữ khối (FAQ 5e): đội được chọn giữ lại khối đang cầm (trong giới hạn mang, trừ khối vô hiệu) và được cố định lại; khối nào không giữ (Earth/Sky) sẽ bị HỦY. Mustika luôn bị thu hồi & nạp lại trụ (FAQ 5b).'
      ],
      model_answer: 'Theo FAQ 5a, 5d & 5e: khi Restart sau Retry/Forced Retry, chỉ các bộ phận chạm sàn cần nằm trong Retry Zone (tay máy/khung phía trên cao ĐƯỢC PHÉP vươn ra ngoài ô), và robot được chọn 1 trong 2 Start/Retry Zone còn trống. Đội được chọn giữ khối đang cầm và cố định lại trên xe; khối không giữ bị hủy, còn Mustika luôn bị thu hồi và nạp lại trụ.',
      rule_ref: 'FAQ V1.0 · FAQ-5a; FAQ-5b; FAQ-5d; FAQ-5e; Rulebook V1.1 · Sec. 5.3'
    },
    {
      id: 'TL-57',
      category: 'Cập nhật FAQ V1.0',
      level: 'Tình huống thực chiến',
      question: 'Trong trận đấu TR có được xếp chồng Earth Block cao 3 tầng trong Storage Area và xếp chồng khối trong Transfer Area không?',
      key_points: [
        'Storage Area (FAQ 4a, 5c): giới hạn ≤ 2 tầng chỉ áp dụng trong 1 phút Setup (được xếp lệch). Khi trận đấu đã bắt đầu, TR ĐƯỢC PHÉP xếp chồng Earth Block cao ≥ 3 tầng bên trong Storage Area (nhưng rơi chạm sàn ngoài Storage vẫn là Failure).',
        'Transfer Area (FAQ 8a): TR ĐƯỢC PHÉP xếp chồng khối lên khối khác trong Transfer Area, miễn TR đã nhả ra và khối nằm gọn trong biên thẳng đứng của Transfer Area.'
      ],
      model_answer: 'Cả hai đều ĐƯỢC PHÉP. Theo FAQ 5c, giới hạn 2 tầng ở Storage Area chỉ áp dụng lúc Setup — trong trận TR được xếp ≥ 3 tầng bên trong Storage Area. Theo FAQ 8a, TR cũng được xếp chồng khối trong Transfer Area miễn đã nhả và khối nằm gọn trong biên thẳng đứng của Transfer Area.',
      rule_ref: 'FAQ V1.0 · FAQ-4a; FAQ-5c; FAQ-8a'
    },
    {
      id: 'TL-58',
      category: 'Cập nhật FAQ V1.0',
      level: 'Tình huống thực chiến',
      question: 'BR có được gửi trạng thái/telemetry (pin, tọa độ, số khối) về tay cầm TR hoặc PC trong trận không? Và có được cắm laptop vào BR lúc Setup/Retry không?',
      key_points: [
        'Gửi trạng thái trong trận (FAQ 11e): CẤM TUYỆT ĐỐI — BR không được gửi trạng thái về tay cầm TR, PC hay đội viên trong trận (tránh đội viên truyền tin gián tiếp cho TR). Radio chỉ dùng cho 3 việc: lái tay TR, nút Start BR, Freeze/Resume.',
        'Cắm laptop lúc Setup/Retry (FAQ 11c): ĐƯỢC PHÉP — đội viên được cắm laptop/thiết bị ngoài vào BR trong lúc Setup hoặc Retry/Forced Retry để chỉnh tham số, cập nhật code (bắt buộc rút ra trước khi robot chạy).'
      ],
      model_answer: 'Theo FAQ 11e, nghiêm cấm BR gửi trạng thái/telemetry về tay cầm TR, PC hay đội viên trong trận vì có thể bị truyền tin gián tiếp sang TR. Tuy nhiên theo FAQ 11c, đội viên được phép cắm laptop vào BR trong thời gian Setup và khi Retry/Forced Retry để chỉnh tham số hoặc nạp lại phần mềm, miễn rút ra trước khi robot khởi động lại.',
      rule_ref: 'FAQ V1.0 · FAQ-11c; FAQ-11e; Rulebook V1.1 · Sec. 11.8, 11.9 & 11.11'
    },
    {
      id: 'TL-59',
      category: 'Cập nhật FAQ V1.0',
      level: 'Cơ bản — Nên hỏi trước',
      question: 'Quy định mới trong FAQ V1.0 về tay cầm có dây TR, Wi-Fi HaLow (802.11ah), cân nặng 60 kg (Freeze/AP) và khung bảo vệ (bumper) như thế nào?',
      key_points: [
        'Tay cầm có dây TR (FAQ 11a): CẤM.',
        'Wi-Fi HaLow IEEE 802.11ah (FAQ 11d): ĐƯỢC PHÉP (thuộc họ 802.11, tuân thủ quy định tần số Indonesia).',
        'Cân nặng 60 kg (FAQ 11b): Thiết bị Freeze/Resume và Access Point chỉ dùng lúc setup/retry (không gắn trên xe) KHÔNG tính vào 60 kg; AP dùng điều khiển TR trong trận CÓ tính; đội viên được đeo AP trên lưng (đứng đúng khu).',
        'Bumper (FAQ 11f): KHÔNG bắt buộc lắp khung bảo vệ (nhưng vẫn phải tuân thủ an toàn Mục 12).'
      ],
      model_answer: 'Theo FAQ 11a, 11b, 11d & 11f: cấm tay cầm có dây cho TR; Wi-Fi HaLow (802.11ah) được phép dùng; bộ Freeze/Resume và AP chỉ dùng lúc setup/retry không tính vào giới hạn 60 kg (AP dùng trong trận cho TR có tính, đội viên được đeo AP trên lưng); và không bắt buộc lắp khung bảo vệ (bumper) trên robot.',
      rule_ref: 'FAQ V1.0 · FAQ-11a; FAQ-11b; FAQ-11d; FAQ-11f'
    },
    {
      id: 'TL-60',
      category: 'Cập nhật FAQ V1.0',
      level: 'Tình huống thực chiến',
      question: 'Khối bị vướng vào thân xe (không nằm trên tay kẹp) có tính vào giới hạn mang không? Và robot có được nhô tay ra ngoài biên sân trên không không?',
      key_points: [
        'Khối vướng vào thân xe (FAQ 3e, 3f): CÓ tính là đang cầm (held) và tính vào giới hạn mang miễn khối đó chỉ chạm robot (không chạm sân) — dễ dính lỗi quá tải Luật 6.4 nếu không để ý.',
        'Nhô ra ngoài biên sân trên không (FAQ 4b): ĐƯỢC PHÉP miễn không chạm bất kỳ vật gì hoặc người ngoài sân và không gây mất an toàn/cản trở đối phương (nếu chạm → Forced Retry + hủy vật phẩm bị chạm).'
      ],
      model_answer: 'Theo FAQ 3e & 3f, bất kỳ khối nào chỉ chạm robot (không chạm sân), kể cả bị vướng hoặc kẹt vào thân xe ngoài cơ cấu gắp, đều tính là đang cầm và cộng vào giới hạn mang. Theo FAQ 4b, robot được nhô trên không ra ngoài Game Field Boundary miễn không chạm vật/người ngoài sân (chạm sẽ bị Forced Retry và hủy vật phẩm liên quan).',
      rule_ref: 'FAQ V1.0 · FAQ-3e; FAQ-3f; FAQ-4b; Rulebook V1.1 · Sec. 6.4'
    }
  ];

  const essayState = {
    rootId: 'adminEssayBankRoot',
    items: [],
    loadedFromDb: false,
    loading: false,
    category: 'all',
    search: '',
    showAllAnswers: false,
    openAnswerIds: new Set(),
    spotlightId: 'TL-01',
    spotlightShowAnswer: false
  };

  function normalizeEssayRow(row) {
    const pts = Array.isArray(row.key_points) ? row.key_points : [];
    const code = row.code || row.id || '';
    return {
      id: code,
      db_id: row.id && row.code ? row.id : (row.db_id || null),
      code: code,
      category: row.category || 'Nhân sự & Setup',
      level: row.level || 'Tình huống thực chiến',
      question: row.question || '',
      key_points: pts,
      model_answer: row.model_answer || '',
      rule_ref: row.rule_ref || '',
      is_active: row.is_active !== false
    };
  }

  function getEssayList() {
    return essayState.items.length ? essayState.items : ESSAY_BANK.map(normalizeEssayRow);
  }

  function eToast(title, text, type) {
    const map = { success: 'ok', ok: 'ok', error: 'err', err: 'err', warning: 'warn', warn: 'warn', info: 'info' };
    if (typeof toast === 'function') {
      toast(map[type] || 'info', title, text);
    } else {
      alert(`${title}: ${text}`);
    }
  }

  function eEscape(str) {
    if (typeof escapeHtml === 'function') return escapeHtml(str);
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getFilteredEssays() {
    const q = (essayState.search || '').trim().toLowerCase();
    return getEssayList().filter(item => {
      if (essayState.category !== 'all' && item.category !== essayState.category) return false;
      if (q) {
        const hay = `${item.id} ${item.category} ${item.level} ${item.question} ${item.model_answer} ${item.rule_ref}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderEssayCardHtml(item, isSpotlight) {
    const isShown = isSpotlight
      ? essayState.spotlightShowAnswer
      : (essayState.showAllAnswers || essayState.openAnswerIds.has(item.id));
    const levelColor = item.level.startsWith('Cơ bản')
      ? 'background:#dcfce7;color:#15803d'
      : (item.level.startsWith('Nâng cao') ? 'background:#ede9fe;color:#6d28d9' : 'background:#fef3c7;color:#b45309');

    const inactiveTag = item.is_active === false
      ? '<span class="badge" style="background:#f1f5f9;color:#64748b;">Đang ẩn</span>'
      : '';

    const pointsHtml = (item.key_points || []).map(pt =>
      `<li style="margin-bottom:4px;line-height:1.5">${eEscape(pt)}</li>`
    ).join('');

    const crudBtns = !isSpotlight && essayState.loadedFromDb && item.db_id
      ? `<button type="button" class="btn btn-secondary btn-sm" onclick="openEssayQuestionModal('${eEscape(item.id)}')">✏️ Sửa</button>
         <button type="button" class="btn btn-secondary btn-sm" style="color:var(--err)" onclick="deleteAdminEssayQuestion('${eEscape(item.db_id)}', '${eEscape(item.code)}')">🗑️ Xóa</button>`
      : '';

    return `
      <article style="padding:16px 18px;border:1px solid ${isSpotlight ? '#2563eb' : 'var(--border)'};border-left:4px solid ${isSpotlight ? '#2563eb' : 'var(--primary)'};border-radius:12px;background:var(--surface);text-align:left;${item.is_active === false ? 'opacity:0.75;' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid var(--border);">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <code style="font-weight:800;font-size:12px;padding:2px 7px;border-radius:6px;background:var(--surface-2);color:var(--text);">${eEscape(item.id)}</code>
            <span class="badge" style="background:var(--surface-2);color:var(--text);">${eEscape(item.category)}</span>
            <span class="badge" style="${levelColor}">${eEscape(item.level)}</span>
            ${inactiveTag}
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="${isSpotlight ? 'toggleSpotlightEssayAnswer()' : `toggleEssayAnswer('${eEscape(item.id)}')`}">
              ${isShown ? '🙈 Ẩn đáp án' : '👁️ Xem đáp án chuẩn'}
            </button>
            ${crudBtns}
          </div>
        </div>

        <div style="font-size:15px;font-weight:700;color:var(--text);line-height:1.58;overflow-wrap:break-word;margin-bottom:${isShown ? '12px' : '0'};">
          ${eEscape(item.question)}
        </div>

        ${isShown ? `
          <div style="padding:12px 14px;border-radius:10px;background:var(--surface-2);border:1px solid var(--border);margin-top:8px;">
            <div style="font-size:12px;font-weight:800;color:#15803d;margin-bottom:6px;">✅ Ý CHẤM ĐIỂM NHANH (KHI HỎI MIỆNG):</div>
            <ul style="margin:0 0 10px 18px;padding:0;font-size:13px;color:var(--text);">
              ${pointsHtml}
            </ul>
            <div style="font-size:12px;font-weight:800;color:var(--primary);margin-bottom:4px;">📘 ĐÁP ÁN MẪU ĐẦY ĐỦ:</div>
            <div style="font-size:13px;color:var(--text);line-height:1.6;margin-bottom:8px;">${eEscape(item.model_answer)}</div>
            <div style="font-size:11.5px;color:var(--muted);font-weight:600;">📖 Căn cứ: ${eEscape(item.rule_ref)}</div>
          </div>
        ` : ''}
      </article>
    `;
  }

  function renderEssayBank() {
    const root = document.getElementById(essayState.rootId);
    if (!root) return;

    const list = getEssayList();
    const cats = Array.from(new Set(list.map(x => x.category).filter(Boolean)));
    const filtered = getFilteredEssays();
    const spotlightItem = list.find(x => x.id === essayState.spotlightId) || list[0];

    root.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <div>
          <h3 style="font-size:15px;font-weight:800;margin:0;color:var(--text);">🎤 Bộ ${list.length} câu hỏi Tự luận &amp; Vấn đáp (kèm Đáp án chuẩn V1.1)</h3>
          <div style="font-size:12px;color:var(--muted);margin-top:3px;">Chỉ hiển thị trong giao diện Admin để đội trưởng bốc câu hỏi miệng trực tiếp hoặc thêm/sửa/xóa bộ câu vấn đáp.</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <button type="button" class="btn btn-primary btn-sm" onclick="openEssayQuestionModal()">+ Thêm câu tự luận</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="pickRandomEssayQuestion()">🎲 Bốc ngẫu nhiên 1 câu để hỏi</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="toggleAllEssayAnswers()">
            ${essayState.showAllAnswers ? '🙈 Ẩn tất cả đáp án' : '👁️ Hiện tất cả đáp án'}
          </button>
        </div>
      </div>

      ${spotlightItem ? `
        <div style="margin-bottom:16px;padding:12px;border-radius:12px;background:rgba(37,99,235,0.05);border:1px dashed rgba(37,99,235,0.35);">
          <div style="font-size:12px;font-weight:800;color:var(--primary);margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
            <span>🎯 CÂU HỎI ĐANG CHỌN ĐỂ HỎI VẤN ĐÁP</span>
            <span style="font-weight:600;color:var(--muted);">Bấm "Bốc ngẫu nhiên" để đổi câu khác</span>
          </div>
          ${renderEssayCardHtml(spotlightItem, true)}
        </div>
      ` : ''}

      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px;">
        <select id="essayCategorySelect" onchange="filterRoboconEssayBank()" style="padding:7px 10px;border:1px solid var(--border-strong);border-radius:8px;font-size:12.5px;font-weight:600;background:var(--surface);color:var(--text);">
          <option value="all" ${essayState.category === 'all' ? 'selected' : ''}>Tất cả chủ đề (${list.length})</option>
          ${cats.map(c => `<option value="${eEscape(c)}" ${essayState.category === c ? 'selected' : ''}>${eEscape(c)}</option>`).join('')}
        </select>
        <div class="search-wrap" style="flex:1;min-width:200px;">
          <input type="text" id="essaySearchInput" value="${eEscape(essayState.search)}" placeholder="Tìm nhanh từ khóa (vd: Pit Crew, Mustika, Failure, 60 kg...)" oninput="filterRoboconEssayBank()">
        </div>
        <span style="font-size:12px;color:var(--muted);font-weight:600;">Hiển thị ${filtered.length}/${list.length} câu</span>
      </div>

      <div style="display:flex;flex-direction:column;gap:12px;">
        ${filtered.length ? filtered.map(item => renderEssayCardHtml(item, false)).join('') : '<div style="padding:20px;text-align:center;color:var(--muted);">Không tìm thấy câu hỏi phù hợp.</div>'}
      </div>
    `;
  }

  async function loadEssayBankFromDb(force) {
    if (essayState.loading) return;
    if (essayState.loadedFromDb && !force) {
      renderEssayBank();
      return;
    }
    essayState.loading = true;
    try {
      if (typeof supabase !== 'undefined' && supabase?.rpc) {
        const { data, error } = await supabase.rpc('admin_list_essay_questions');
        if (error) throw error;
        if (!data?.ok) throw new Error(data?.message || 'Không tải được ngân hàng tự luận.');
        essayState.items = (data.items || []).map(normalizeEssayRow);
        essayState.loadedFromDb = true;
      } else {
        essayState.items = ESSAY_BANK.map(normalizeEssayRow);
      }
    } catch (err) {
      if (!essayState.items.length) {
        essayState.items = ESSAY_BANK.map(normalizeEssayRow);
      }
      eToast('Lưu ý ngân hàng tự luận', err.message || 'Đang dùng dữ liệu mặc định.', 'warning');
    } finally {
      essayState.loading = false;
      renderEssayBank();
    }
  }

  function mountRoboconEssayBank(rootId) {
    if (rootId) essayState.rootId = rootId;
    renderEssayBank();
    loadEssayBankFromDb(false);
  }

  function openEssayQuestionModal(idOrCode) {
    const list = getEssayList();
    const item = idOrCode ? list.find(x => x.id === idOrCode || x.db_id === idOrCode) : null;
    const modal = document.getElementById('quizEssayModal');
    if (!modal) return;

    document.getElementById('quizEditEssayId').value = item && item.db_id ? item.db_id : '';
    document.getElementById('quizEssayCodeInput').value = item ? item.code : '';
    document.getElementById('quizEssayCatInput').value = item ? item.category : 'Nhân sự & Setup';
    document.getElementById('quizEssayLevelInput').value = item ? item.level : 'Tình huống thực chiến';
    document.getElementById('quizEssayQuestionInput').value = item ? item.question : '';
    document.getElementById('quizEssayKeyPointsInput').value = item && Array.isArray(item.key_points) ? item.key_points.join('\n') : '';
    document.getElementById('quizEssayModelAnswerInput').value = item ? item.model_answer : '';
    document.getElementById('quizEssayRuleRefInput').value = item ? item.rule_ref : '';
    document.getElementById('quizEssayActiveInput').checked = item ? item.is_active !== false : true;
    document.getElementById('quizEssayModalTitle').textContent = item
      ? `Sửa câu hỏi tự luận ${item.code}`
      : 'Thêm câu hỏi tự luận / vấn đáp mới';
    modal.classList.add('show');
  }

  function closeEssayQuestionModal() {
    document.getElementById('quizEssayModal')?.classList.remove('show');
  }

  async function saveAdminEssayQuestion() {
    const dbId = (document.getElementById('quizEditEssayId')?.value || '').trim() || null;
    const code = (document.getElementById('quizEssayCodeInput')?.value || '').trim();
    const category = (document.getElementById('quizEssayCatInput')?.value || '').trim();
    const level = (document.getElementById('quizEssayLevelInput')?.value || '').trim();
    const question = (document.getElementById('quizEssayQuestionInput')?.value || '').trim();
    const rawPoints = document.getElementById('quizEssayKeyPointsInput')?.value || '';
    const keyPoints = rawPoints.split(/\r?\n/).map(s => s.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
    const modelAnswer = (document.getElementById('quizEssayModelAnswerInput')?.value || '').trim();
    const ruleRef = (document.getElementById('quizEssayRuleRefInput')?.value || '').trim();
    const isActive = Boolean(document.getElementById('quizEssayActiveInput')?.checked);

    if (!question || !modelAnswer) {
      eToast('Thiếu thông tin', 'Cần nhập đầy đủ nội dung câu hỏi và đáp án mẫu.', 'warning');
      return;
    }

    try {
      const { data, error } = await supabase.rpc('admin_upsert_essay_question', {
        p_id: dbId,
        p_code: code || null,
        p_category: category || 'Nhân sự & Setup',
        p_level: level || 'Tình huống thực chiến',
        p_question: question,
        p_key_points: keyPoints,
        p_model_answer: modelAnswer,
        p_rule_ref: ruleRef,
        p_is_active: isActive
      });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không lưu được câu hỏi tự luận.');

      closeEssayQuestionModal();
      eToast('Đã lưu câu tự luận', `Câu hỏi ${data.item?.code || ''} đã được cập nhật.`, 'success');
      if (data.item?.code) essayState.spotlightId = data.item.code;
      await loadEssayBankFromDb(true);
    } catch (err) {
      eToast('Lỗi lưu câu tự luận', err.message || 'Thao tác thất bại.', 'error');
    }
  }

  async function deleteAdminEssayQuestion(dbId, code) {
    if (!dbId) return;
    if (!confirm(`Xóa câu hỏi tự luận "${code}"? Thao tác này không thể hoàn tác.`)) return;

    try {
      const { data, error } = await supabase.rpc('admin_delete_essay_question', { p_id: dbId });
      if (error) throw error;
      if (!data?.ok) throw new Error(data?.message || 'Không xóa được câu hỏi tự luận.');

      eToast('Đã xóa câu tự luận', `Đã xóa ${data.deleted_code || code}.`, 'success');
      if (essayState.spotlightId === code) {
        essayState.spotlightId = '';
        essayState.spotlightShowAnswer = false;
      }
      await loadEssayBankFromDb(true);
    } catch (err) {
      eToast('Lỗi xóa câu tự luận', err.message || 'Thao tác thất bại.', 'error');
    }
  }

  function filterRoboconEssayBank() {
    essayState.category = document.getElementById('essayCategorySelect')?.value || 'all';
    essayState.search = document.getElementById('essaySearchInput')?.value || '';
    renderEssayBank();
    const input = document.getElementById('essaySearchInput');
    if (input && document.activeElement !== input && essayState.search) {
      input.focus();
      input.setSelectionRange(essayState.search.length, essayState.search.length);
    }
  }

  function toggleEssayAnswer(id) {
    if (essayState.openAnswerIds.has(id)) essayState.openAnswerIds.delete(id);
    else essayState.openAnswerIds.add(id);
    renderEssayBank();
  }

  function toggleSpotlightEssayAnswer() {
    essayState.spotlightShowAnswer = !essayState.spotlightShowAnswer;
    renderEssayBank();
  }

  function toggleAllEssayAnswers() {
    essayState.showAllAnswers = !essayState.showAllAnswers;
    if (!essayState.showAllAnswers) essayState.openAnswerIds.clear();
    renderEssayBank();
  }

  function pickRandomEssayQuestion() {
    const activePool = getFilteredEssays().filter(x => x.is_active !== false);
    const fallbackPool = getEssayList().filter(x => x.is_active !== false);
    const list = activePool.length ? activePool : (fallbackPool.length ? fallbackPool : getEssayList());
    const candidates = list.length > 1 ? list.filter(x => x.id !== essayState.spotlightId) : list;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] || list[0];
    if (chosen) {
      essayState.spotlightId = chosen.id;
      essayState.spotlightShowAnswer = false;
    }
    renderEssayBank();
  }

  window.ROBOCON_ESSAY_BANK = ESSAY_BANK;
  window.mountRoboconEssayBank = mountRoboconEssayBank;
  window.openEssayQuestionModal = openEssayQuestionModal;
  window.closeEssayQuestionModal = closeEssayQuestionModal;
  window.saveAdminEssayQuestion = saveAdminEssayQuestion;
  window.deleteAdminEssayQuestion = deleteAdminEssayQuestion;
  window.filterRoboconEssayBank = filterRoboconEssayBank;
  window.toggleEssayAnswer = toggleEssayAnswer;
  window.toggleSpotlightEssayAnswer = toggleSpotlightEssayAnswer;
  window.toggleAllEssayAnswers = toggleAllEssayAnswers;
  window.pickRandomEssayQuestion = pickRandomEssayQuestion;
})();
