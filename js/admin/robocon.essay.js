/* =====================================================================
   LH-NaviX Admin — robocon.essay.js
   Ngân hàng 25 câu hỏi Tự luận & Vấn đáp Luật ABU Robocon 2027 V1.1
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
        'Freeze/Resume là tín hiệu không dây riêng cho BR (dùng Wi-Fi / Zigbee IEEE 802.15.4 / Bluetooth) để tạm dừng toàn bộ cơ cấu truyền động và cho chạy lại.',
        'CHỈ được bấm Freeze/Resume khi trọng tài yêu cầu hoặc cho phép (vd: khi thành viên cần vào Shared Area để Retry), và chỉ Resume khi trọng tài cho phép.',
        'Dùng đúng quy định không bị tính là giao tiếp trái phép hay can thiệp thủ công.'
      ],
      model_answer: 'E-Stop bắt buộc là nút bấm vật lý đi dây cứng trên thân robot để ngắt an toàn tuyệt đối (cấm E-Stop từ xa). Ngược lại, Freeze/Resume là chức năng điều khiển từ xa bắt buộc có trên BR để tạm đóng băng các cơ cấu khi trọng tài yêu cầu hoặc cho phép (thường khi có người bước vào Shared Area để Retry), và chỉ được Resume khi có lệnh trọng tài. Dùng đúng mục đích này không phạm luật 11.11.',
      rule_ref: 'Rulebook V1.1 · Điều 11.4, Điều 11.9, Điều 11.11 & Điều 12.2'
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
      model_answer: 'TR chỉ được ở Ground Area và Transfer Area (cấm vào L1 ngoài TA và L2). BR hoạt động ở Transfer Area, L1 và L2 (chỉ chạm Ground khi Retry hoặc lúc mới leo từ Ground lên L1 qua dốc/cầu thang). Hai đội không được vào phần sân riêng của nhau. Trọng tài chấm vi phạm khu vực (Điều 6.1) dựa trên hình chiếu thẳng đứng của bất kỳ bộ phận nào của robot lọt vào vùng cấm — robot vi phạm nhận Forced Retry.',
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
      model_answer: 'TR mang tối đa 3 khối, BR tối đa 2 khối; hễ mang Mustika thì không được mang thêm bất kỳ khối nào. Tại Transfer Area, khối Đất/Trời có thể trao thẳng hoặc đặt xuống sàn TA cho BR nhặt (lưu ý: TR không được đặt lên TA nếu bánh xe/chân còn chạm mặt đất Ground Area). Riêng Mustika bắt buộc phải trao trực tiếp TR → BR trong TA mà không chạm sàn — nếu chạm sàn bị tính là rơi Mustika, phải loại bỏ và nạp quả mới lên Trụ Mustika.',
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
      model_answer: 'Mọi tháp phải xếp đúng thứ tự Earth → Earth → Sky và khối bắt buộc phải được nhấc mang, tuyệt đối không đẩy hoặc kéo trượt trên sàn tới Building Spot/TA. Đối với Khối Đất đã đặt trên Building Spot, đội không được chạm vào khối của đối thủ, và chỉ được tự chỉnh Khối Đất do chính đội mình đặt khi phía trên nó chưa có Khối Trời của đội bạn.',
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
