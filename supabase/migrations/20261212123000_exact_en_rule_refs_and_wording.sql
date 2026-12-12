-- Sync exact English PDF section references (matched 100% to robocon_2027_rules_bank.json) and PDF-faithful wording across all 60 questions
BEGIN;

UPDATE public.robocon_quiz_questions SET
  question_text = 'Kích thước tổng thể của Sân thi đấu (Game Field) ABU Robocon 2027 là bao nhiêu?',
  options = '["10000 mm × 10000 mm", "11000 mm × 11000 mm", "12000 mm × 12000 mm", "11000 mm × 10000 mm"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 2.1 Game Field (p. 7); Appendix V1.1 · Sec. APP-3.1 (p. 4)',
  updated_at = now()
WHERE code = 'RB27-Q01';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Mỗi đội có hai vùng Start/Retry Zone ở Ground Area với kích thước mỗi vùng là bao nhiêu?',
  options = '["700 mm × 700 mm", "800 mm × 800 mm", "1000 mm × 1000 mm", "600 mm × 600 mm"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 2.3 Start/Retry Zone (p. 7); Appendix V1.1 · Sec. APP-3.2 (p. 5)',
  updated_at = now()
WHERE code = 'RB27-Q02';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Khu vực Lưu trữ (Storage Area) của mỗi đội có kích thước bao nhiêu và chứa bao nhiêu Khối Đất (Earth Block) ban đầu?',
  options = '["1000 mm × 2000 mm, chứa 12 Khối Đất", "1200 mm × 2000 mm, chứa 20 Khối Đất", "1000 mm × 2000 mm, chứa 20 Khối Đất", "1000 mm × 1500 mm, chứa 16 Khối Đất"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 2.5 Storage Area (p. 8); Appendix V1.1 · Sec. APP-3.2 (p. 5)',
  updated_at = now()
WHERE code = 'RB27-Q03';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Thông số kích thước và khối lượng xấp xỉ của một Khối Đất (Earth Block) là bao nhiêu?',
  options = '["300 mm × 300 mm × 300 mm, nặng khoảng 500 g", "350 mm × 350 mm × 350 mm, nặng khoảng 400 g", "400 mm × 400 mm × 400 mm, nặng khoảng 600 g", "350 mm × 350 mm × 350 mm, nặng khoảng 600 g"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 2.10 Earth Block (p. 8); Appendix V1.1 · Sec. APP-2 (p. 3)',
  updated_at = now()
WHERE code = 'RB27-Q04';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Số lượng, kích thước và màu sắc của Khối Trời (Sky Block) trên sân thi đấu được quy định như thế nào?',
  options = '["12 khối mỗi đội, kích thước 200 mm × 200 mm × 200 mm, một màu riêng theo đội", "12 khối dùng chung, kích thước 200 mm × 200 mm × 200 mm, một phía đỏ và một phía xanh", "20 khối dùng chung, kích thước 200 mm × 200 mm × 200 mm, một phía đỏ và một phía xanh", "12 khối dùng chung, kích thước 250 mm × 250 mm × 250 mm, một phía đỏ và một phía xanh"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 2.11 Sky Block (p. 8); Appendix V1.1 · Sec. APP-2 (p. 3)',
  updated_at = now()
WHERE code = 'RB27-Q05';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Vật phẩm Mustika sử dụng loại bóng nào theo quy định chính thức?',
  options = '["Bóng chuyền Mikasa V300W cỡ 5 nguyên bản (Ø≈210 mm, nặng 260–280 g)", "Bóng chuyền Mikasa V200W cỡ 5 sơn phủ vàng (Ø≈210 mm, nặng 260–280 g)", "Bóng nhựa PVC đường kính 210 mm, nặng khoảng 220–250 g", "Bóng chuyền Mikasa V300W cỡ 4 nguyên bản (Ø≈200 mm, nặng 240–260 g)"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 2.12 Mustika (p. 9) & Sec. 14.1 (p. 31)',
  updated_at = now()
WHERE code = 'RB27-Q06';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Độ cao của sàn Level 1 (L1) và sàn Level 2 (L2) tính từ mặt sàn Ground Area lần lượt là bao nhiêu?',
  options = '["Level 1 cao 500 mm; Level 2 cao 800 mm", "Level 1 cao 600 mm; Level 2 cao 1200 mm", "Level 1 cao 600 mm; Level 2 cao 900 mm", "Level 1 cao 500 mm; Level 2 cao 900 mm"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 2.13, 2.14 Level 1 & Level 2 (p. 9); Appendix V1.1 · Sec. APP-3.5 (p. 8)',
  updated_at = now()
WHERE code = 'RB27-Q07';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Các ô đặt tháp (Building Spot) trên Level 1 và Level 2 có hình dạng, màu sắc và kích thước như thế nào?',
  options = '["Hình vuông màu vàng, kích thước 500 mm × 500 mm", "Hình vuông màu xanh lá, kích thước 400 mm × 400 mm", "Hình tròn màu xanh lá, đường kính 500 mm", "Hình vuông màu xanh lá, kích thước 500 mm × 500 mm"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 2.16 Building Spot (p. 9) & Sec. 14.1 (p. 30–31)',
  updated_at = now()
WHERE code = 'RB27-Q08';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Chiều cao của Trụ Mustika (ở Ground Area) và Trụ Trung tâm (trên Level 2) lần lượt là bao nhiêu?',
  options = '["Trụ Mustika cao 500 mm; Trụ Trung tâm cao 900 mm", "Trụ Mustika cao 500 mm; Trụ Trung tâm cao 800 mm", "Trụ Mustika cao 600 mm; Trụ Trung tâm cao 800 mm", "Trụ Mustika cao 400 mm; Trụ Trung tâm cao 700 mm"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 2.7 Mustika Pillar (p. 8) & Sec. 2.17 Central Pillar (p. 10); Appendix V1.1 · Sec. APP-3.4 (p. 7)',
  updated_at = now()
WHERE code = 'RB27-Q09';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Lối di chuyển từ Ground Area lên Level 1 và từ Level 1 lên Level 2 được bố trí như thế nào?',
  options = '["Từ Ground lên L1 có dốc dài 3500 mm hoặc cầu thang; từ L1 lên L2 không có cầu thang, BR tự leo từ bất kỳ vị trí nào trên L1", "Từ Ground lên L1 chỉ có cầu thang 4 bậc; từ L1 lên L2 có dốc nghiêng cố định ở chính giữa sân", "Từ Ground lên L1 có dốc dài 3500 mm hoặc cầu thang; từ L1 lên L2 bắt buộc đi qua cầu thang riêng ở mỗi bên", "Từ Ground lên L1 chỉ có dốc dài 3000 mm; từ L1 lên L2 không có cầu thang, BR phải leo qua 4 góc sân"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 2.13, 2.14 Stairs, Ramp & L2 (p. 9); Appendix V1.1 · Sec. APP-3.5 (p. 8)',
  updated_at = now()
WHERE code = 'RB27-Q10';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Thời gian chuẩn bị (setup) trước trận và thời gian thi đấu chính thức của mỗi trận là bao nhiêu?',
  options = '["1 phút chuẩn bị và 3 phút (180 giây) thi đấu", "2 phút chuẩn bị và 3 phút (180 giây) thi đấu", "1 phút chuẩn bị và 2 phút 30 giây (150 giây) thi đấu", "3 phút chuẩn bị và 3 phút (180 giây) thi đấu"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 4.1.1 Setup & Sec. 4.2.2 Match Duration (p. 14)',
  updated_at = now()
WHERE code = 'RB27-Q11';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Trong thời gian setup, đội thi được phép xếp chồng 20 Khối Đất trong Storage Area theo giới hạn nào?',
  options = '["Không được xếp chồng, phải đặt rời toàn bộ 20 khối sát mặt sàn", "Được xếp chồng tối đa 2 khối mỗi cột và nằm gọn trong ranh giới Storage Area", "Được xếp chồng tối đa 3 khối mỗi cột miễn là nằm gọn trong Storage Area", "Bắt buộc xếp thành đúng 2 hàng ngang, mỗi hàng 10 khối sát vạch biên"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 4.1.3 Storage Area Setup (p. 14)',
  updated_at = now()
WHERE code = 'RB27-Q12';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Trước khi thời gian setup bắt đầu, 12 Khối Trời (Sky Block) tại Ground Shared Area được Ban tổ chức xếp theo kiểu nào?',
  options = '["Xếp thành 2 hàng dọc sát vạch giữa theo màu của từng đội", "Xếp bàn cờ xen kẽ trên lưới 5×5, chừa trống ô giữa, màu đối xứng gương", "Xếp trên lưới 4×4 chừa 4 ô góc và hướng toàn bộ mặt Đỏ lên trên", "Xếp chồng thành 4 cột cao 3 khối tại 4 góc của Ground Shared Area"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 4.1.4 Sky Block Initial Layout (p. 14–15); Appendix V1.1 · Sec. APP-3.2 (p. 5)',
  updated_at = now()
WHERE code = 'RB27-Q13';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Phạm vi hoạt động hợp lệ của Transporter Robot (TR) trong suốt trận đấu là khu vực nào?',
  options = '["Chỉ được hoạt động ở Ground Area, không được tiến vào Transfer Area", "Được hoạt động ở Ground Area và tiến vào Transfer Area; cấm vào phần còn lại của L1 và L2", "Được hoạt động ở Ground Area, Transfer Area và toàn bộ phần sân riêng trên L1", "Được tự do di chuyển giữa Ground Area và L1 miễn là không leo lên L2"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 3.2.1 (p. 11) & Sec. 4.3.1 TR Operating Areas (p. 15)',
  updated_at = now()
WHERE code = 'RB27-Q14';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Giới hạn số lượng khối tối đa mỗi robot được phép mang cùng lúc (và quy định khi mang Mustika) là gì?',
  options = '["TR mang tối đa 3 khối, BR tối đa 2 khối; khi mang Mustika không được mang thêm khối nào", "TR mang tối đa 4 khối, BR tối đa 2 khối; khi mang Mustika được mang thêm 1 Sky Block", "Cả TR và BR đều mang tối đa 3 khối; chỉ TR bị cấm mang khối kèm Mustika", "TR mang tối đa 2 khối, BR tối đa 2 khối; được mang kèm khối miễn không quá kích thước"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 3.4.3, 3.4.4, 3.4.6 (p. 12) & Sec. 4.4.2 Carry Limit (p. 16)',
  updated_at = now()
WHERE code = 'RB27-Q15';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Khi chuyển giao vật phẩm từ TR sang BR tại Transfer Area, quy định đối với Mustika khác với Earth/Sky Block ở điểm nào?',
  options = '["Cả Block và Mustika đều được phép đặt xuống sàn Transfer Area để BR tự đến lấy", "Cả Block và Mustika đều bắt buộc trao trực tiếp từ tay TR sang tay BR, cấm chạm sàn", "Block được trao trực tiếp hoặc đặt sàn Transfer Area; Mustika bắt buộc trao trực tiếp, không được chạm sàn", "TR được phép đứng ở Ground Area vươn tay đặt Block xuống sàn Transfer Area, riêng Mustika phải chạy vào trong"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 3.4.5 (p. 12) & Sec. 4.4.3 Transfer Protocol (p. 16)',
  updated_at = now()
WHERE code = 'RB27-Q16';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Một Tháp Hoàn chỉnh (Complete Tower) phải có cấu trúc xếp chồng như thế nào trên Building Spot?',
  options = '["2 Khối Đất xếp dọc ở dưới và 1 Khối Trời đúng màu đội hướng lên ở đỉnh", "1 Khối Đất ở đáy và 2 Khối Trời xếp chồng lên trên", "3 Khối Đất xếp chồng theo chiều dọc, không cần Khối Trời", "1 Khối Đất ở đáy, 1 Khối Trời ở giữa và 1 Khối Đất ở đỉnh"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 2.18 Complete Tower (p. 10) & Sec. 3.5.2 (p. 12)',
  updated_at = now()
WHERE code = 'RB27-Q17';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Điều kiện để hoàn thành Sanctuary Mandate (mở khóa quyền lấy Mustika) là gì và có bị mất nếu đối phương lật tháp sau đó không?',
  options = '["Có ít nhất 2 Tháp Hoàn chỉnh đứng cùng lúc (≥ 1 tháp ở Shared Area); đạt rồi giữ hiệu lực vĩnh viễn", "Chỉ cần từng xây tổng cộng 2 Tháp Hoàn chỉnh trong trận; sẽ mất quyền nếu đối phương lật Khối Trời", "Có ít nhất 3 Tháp Hoàn chỉnh đứng cùng lúc và toàn bộ đều phải nằm trên L2 Shared Area", "Chỉ cần 1 Tháp Hoàn chỉnh tại L2 Shared Area là đủ và giữ hiệu lực vĩnh viễn"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 3.6.1, 3.6.2 Sanctuary Mandate (p. 13) & Sec. 4.5.1 (p. 16)',
  updated_at = now()
WHERE code = 'RB27-Q18';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Để đặt một Khối Trời (Sky Block) lên tháp tại Khu vực Chung Tầng 2 (L2 Shared Area), BR phải đáp ứng yêu cầu vị trí nào?',
  options = '["BR có thể đứng hoàn toàn trên L1 và vươn tay máy lên L2 để đặt", "BR bắt buộc phải hiện diện trực tiếp (physically present) trên Tầng 2 (L2)", "BR chỉ cần có hình chiếu đứng chạm vào mép ngoài của L2", "TR và BR phải cùng đứng trên L1 để phối hợp nâng khối lên L2"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 3.5.4 L2 Sky Block Placement (p. 12)',
  updated_at = now()
WHERE code = 'RB27-Q19';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Khi một đội nhấc Khối Trời (Sky Block) trên tháp của đối phương để lật đổi màu, quy tắc nào sau đây là ĐÚNG?',
  options = '["Có thể mang Khối Trời vừa nhấc sang đặt ở tháp khác cùng tầng để ghi điểm", "Phải đặt lại đúng tháp ban đầu; điểm của tháp chỉ đổi sau khi việc lật hoàn tất", "Điểm của tháp chuyển ngay lập tức vào thời điểm robot nhấc Khối Trời lên khỏi tháp", "Chỉ được lật Khối Trời tại L1 Shared Area, nghiêm cấm lật Khối Trời trên L2"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 3.5.8 Flipping a Sky Block (p. 13)',
  updated_at = now()
WHERE code = 'RB27-Q20';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Khi một đội muốn chủ động xin Retry trong trận đấu, quy trình thực hiện nào sau đây đúng quy định?',
  options = '["Bất kỳ thành viên nào hô \"Retry!\" rồi lập tức bước vào sân mang robot về", "Đội trưởng giơ tay hô \"Retry!\" và chỉ bắt đầu Retry sau khi trọng tài xác nhận", "Người lái TR bấm nút STOP trên robot, tự mang về vùng Retry rồi mới báo trọng tài", "Đội trưởng giơ tay xin phép và phải chờ đối phương đặt xong khối hiện tại mới được Retry"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 5.2.1, 5.2.2, 5.2.3 Requesting a Retry (p. 17)',
  updated_at = now()
WHERE code = 'RB27-Q21';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Khi trọng tài tuyên bố Forced Retry (Retry bắt buộc) đối với một robot phạm lỗi, đội thi phải làm gì ngay lập tức?',
  options = '["Hoàn thành nốt thao tác đặt khối đang làm dở rồi mới đưa robot về vùng Retry", "Chỉ cần bấm Freeze từ xa giữ nguyên vị trí robot trên sân trong 5 giây", "Lập tức dừng robot vi phạm và đưa robot đó về Retry Zone tương ứng", "Đưa cả hai robot TR và BR cùng quay về Start/Retry Zone bất kể robot nào phạm lỗi"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 5.1.2 Forced Retry (p. 17) & Sec. 6.6.1 (p. 20)',
  updated_at = now()
WHERE code = 'RB27-Q22';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Nếu một đội xin Retry hoặc bị Forced Retry đúng lúc robot đang giữ Mustika, quả Mustika đó được xử lý thế nào?',
  options = '["Bị trọng tài/trợ lý loại khỏi sân và Trụ Mustika được nạp một quả Mustika mới", "Robot được giữ lại Mustika trên tay gắp khi đưa về Retry Zone để chạy lại", "Thành viên đội phải tự tay đặt quả Mustika đó trả lại lên Trụ Mustika", "Để nguyên Mustika tại vị trí robot vừa dừng để TR hoặc BR nhặt lại sau"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 5.1.3 & Sec. 5.3.2 Mustika on Retry (p. 17)',
  updated_at = now()
WHERE code = 'RB27-Q23';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Khi một Khối Đất (Earth Block) bị tính lỗi "Failure" (chạm sàn ngoài vùng hợp lệ hoặc đặt sai thứ tự), hậu quả là gì?',
  options = '["Robot bị Forced Retry, Khối Đất bị loại khỏi sân và đội mất 5 điểm Transfer", "Chỉ tính Failure nếu khối đã rời tay robot; nếu vẫn đang kẹp chạm sàn thì không sao", "Khối Đất bị loại khỏi sân, robot bị Forced Retry nhưng đội giữ 5 điểm Transfer", "Không dẫn đến Forced Retry; Khối Đất bị loại khỏi sân nhưng 5 điểm Transfer vẫn còn hiệu lực"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 2.15 Failure (p. 9) & Sec. 5.1.4 Earth Block Failure (p. 17)',
  updated_at = now()
WHERE code = 'RB27-Q24';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Builder Robot (BR) chỉ được phép đưa về L1 Retry Zone (thay vì Start/Retry Zone) khi đáp ứng điều kiện nào?',
  options = '["Bất kỳ lúc nào trong trận đấu, không cần điều kiện kèm theo", "Khi BR đã từng tiến vào hoàn toàn Level 1 ít nhất một lần trong trận đấu", "Khi BR đã đặt thành công ít nhất một khối lên Building Spot ở Level 1", "Khi đội đã hoàn thành tối thiểu một Tháp Hoàn chỉnh ở Level 1"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 5.3.1 Robot Reset / L1 Retry Zone (p. 17)',
  updated_at = now()
WHERE code = 'RB27-Q25';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Trong một lần chủ động xin Retry thông thường, các Khối Đất hoặc Khối Trời mà robot đang giữ (hợp lệ) được xử lý như thế nào?',
  options = '["Tất cả các khối đang cầm trên robot đều bị trọng tài thu hồi và loại khỏi sân", "Chỉ được giữ lại Khối Đất; mọi Khối Trời đang cầm đều bị trả về Ground Shared Area", "Robot được phép giữ lại các khối đang cầm để tiếp tục thi đấu khi khởi động lại", "Các khối đang cầm và cả các khối đã đặt trên sàn Transfer Area đều bị dọn sạch"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 5.3.2 Object Handling on Retry (p. 17–18)',
  updated_at = now()
WHERE code = 'RB27-Q26';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Sau khi đưa robot về đúng Retry Zone, thời điểm nào robot được phép khởi động lại (Restart)?',
  options = '["Ngay lập tức sau khi được trọng tài xác nhận", "Sau khi chờ đếm ngược đủ 5 giây kể từ lúc đặt vào Retry Zone", "Ngay khi đặt xong vào vạch Retry Zone mà không cần trọng tài xác nhận", "Phải chờ trọng tài kiểm tra xong tất cả tháp trên sân của hai đội"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 5.3.3 Restart after Retry (p. 18)',
  updated_at = now()
WHERE code = 'RB27-Q27';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Quy tắc Không cản trở (Non-Interference) khi có đội đang Retry quy định nghĩa vụ và hình phạt ra sao?',
  options = '["Chỉ đội đang Retry phải tránh đối phương; đội còn lại không có nghĩa vụ nhường đường", "Mọi hành vi vô tình hay cố ý cản trở khi Retry đều bị truất quyền thi đấu ngay", "Trọng tài sẽ tạm dừng đồng hồ trận đấu để hai đội không va chạm lúc Retry", "Cả hai đội phải nỗ lực tránh cản trở nhau; vi phạm bị cảnh cáo hoặc Forced Retry"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 5.3.4 Non-Interference during Retry (p. 18)',
  updated_at = now()
WHERE code = 'RB27-Q28';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Sau khi trận đấu bắt đầu, thành viên đội thi CHỈ được phép chạm vào robot trong những tình huống nào?',
  options = '["Khi muốn chỉnh lại hướng Khối Trời bị lệch hoặc gỡ Khối Đất bị kẹt trên sân", "Khi Retry được phép, bấm nút STOP theo lệnh trọng tài/an toàn, hoặc bấm Start BR lúc bắt đầu/Retry", "Bất cứ lúc nào cần thay pin nhanh cho TR hoặc chỉnh lại cảm biến cho BR", "Khi BR đang ở trên Level 2 và cần đỡ tháp khỏi đổ trước khi hết giờ"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 4.2.4 Touching Prohibition (p. 15) & Sec. 11.19 BR Start Switch (p. 27)',
  updated_at = now()
WHERE code = 'RB27-Q29';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Chức năng Freeze/Resume từ xa trên BR được sử dụng theo quy tắc nào khi có người cần vào Shared Area để Retry?',
  options = '["Đội tự bấm Freeze/Resume bất cứ khi nào thấy đối phương vào Shared Area mà không cần báo", "Bị tính là can thiệp thủ công nên mỗi đội chỉ được bấm tối đa 1 lần mỗi trận", "Chỉ dùng khi trọng tài chỉ thị/cho phép và không bị tính là can thiệp thủ công hay giao tiếp", "Dùng để ngắt nguồn khẩn cấp từ xa thay thế hoàn toàn cho nút STOP vật lý trên BR"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 11.4 BR Freeze/Resume Function (p. 26)',
  updated_at = now()
WHERE code = 'RB27-Q30';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Trọng tài xác định lỗi Vi phạm Khu vực (Area Violation) của robot dựa trên tiêu chí nào?',
  options = '["Xét theo hình chiếu thẳng đứng của bất kỳ bộ phận nào của robot vượt vào khu vực cấm (dẫn đến Forced Retry)", "Chỉ tính lỗi khi toàn bộ khung gầm và bánh xe của robot chạm hẳn xuống mặt sàn khu vực cấm", "Chỉ tính lỗi khi robot chạm vào vật phẩm đối phương; vươn tay máy qua không khí vẫn hợp lệ", "Chỉ nhắc nhở ở lần đầu tiên và chỉ tuyên bố Forced Retry từ lần vi phạm thứ hai trở đi"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 4.3.3 (p. 15) & Sec. 6.1.1, 6.1.2 Area Violation (p. 19)',
  updated_at = now()
WHERE code = 'RB27-Q31';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Điều gì xảy ra nếu TR làm rơi Mustika xuống sàn trong lúc chuyền tay cho BR tại Transfer Area?',
  options = '["BR được phép nhặt lại Mustika từ sàn Transfer Area và tiếp tục mang lên L2", "Đội làm rơi bị truất quyền thi đấu và xử thua 0 điểm ngay lập tức", "Mustika bị mất hiệu lực, trọng tài đưa ra khỏi sân và nạp quả mới lên Mustika Pillar", "Trọng tài nhặt Mustika đặt lại vào tay kẹp của TR để chuyền lại cho BR"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 3.4.5 (p. 12) & Sec. 6.2 Invalidation of Mustika (p. 19)',
  updated_at = now()
WHERE code = 'RB27-Q32';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Tại Ground Shared Area, TR vô tình hất văng cùng lúc 3 Khối Trời ra ngoài mà không nhấc mang theo. Trọng tài xử lý thế nào?',
  options = '["Cả 3 Khối Trời đều bị loại khỏi sân và TR bị gọi Forced Retry", "TR bị Forced Retry; chỉ 1 Khối Trời bị loại, 2 khối còn lại trả về ô trống Ground Shared Area", "Không gọi Forced Retry vì là sự cố vô ý; cả 3 Khối Trời được xếp trả lại vị trí cũ", "TR được giữ lại 1 Khối Trời để mang đi tiếp, 2 khối còn lại bị loại khỏi sân"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 6.3 Invalidation of Sky Blocks (p. 19)',
  updated_at = now()
WHERE code = 'RB27-Q33';

UPDATE public.robocon_quiz_questions SET
  question_text = 'BR nhấc Khối Trời từ Tháp A để lật đổi màu nhưng làm rơi hoặc đặt nhầm sang Tháp B. Quy định xử lý trường hợp này ra sao?',
  options = '["Khối Trời bị mất hiệu lực vĩnh viễn và đưa ra khỏi sân như mọi trường hợp rơi khác", "Đội có BR vi phạm bị truất quyền thi đấu vì tự ý di chuyển khối giữa các tháp", "Tháp B vẫn được tính điểm theo màu mới, còn BR chỉ bị trọng tài nhắc nhở", "Khối Trời không bị mất hiệu lực; BR bị Forced Retry và Khối Trời được trả về Tháp A ban đầu"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 3.5.8 (p. 13) & Sec. 6.3 Sky Block Flip Exception (p. 19)',
  updated_at = now()
WHERE code = 'RB27-Q34';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Nếu TR mang 4 khối cùng lúc, hoặc một robot đang mang Mustika lại cầm thêm 1 khối nữa, trọng tài xử lý thế nào?',
  options = '["Forced Retry; khối vượt giới hạn (hoặc khối mang kèm Mustika) bị hủy, riêng Mustika cũng bị loại khỏi sân", "Toàn bộ số khối đang cầm trên robot đều bị hủy và robot phải khởi động lại với tay không", "Robot bị Forced Retry nhưng vẫn được giữ nguyên toàn bộ số khối đang cầm để chạy tiếp", "Đội vi phạm bị trừ trực tiếp 20 điểm và không phải thực hiện Retry"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 6.4 Carry Limit (p. 19–20), Sec. 5.1.3 & Sec. 6.2',
  updated_at = now()
WHERE code = 'RB27-Q35';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Tại các Khu vực Dùng chung (Shared Areas), hành vi nào bị xác định là lỗi Cản trở và Can thiệp (Blocking and Interference)?',
  options = '["Bất kỳ lúc nào hai robot của hai đội cùng ở trong Shared Area tại cùng thời điểm", "Việc BR của một đội lật Khối Trời trên tháp của đối phương ở L1 Shared Area", "Mọi tiếp xúc vật lý hoặc hành động cản trở rõ rệt thao tác xử lý vật phẩm của đối phương", "Việc robot tự động đứng chờ ngoài ranh giới Shared Area để nhường đường cho đối phương"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 6.5 Blocking and Interference (p. 20)',
  updated_at = now()
WHERE code = 'RB27-Q36';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Khi BR Đội Đỏ đang đặt một khối mới thì làm đổ tháp, và đúng lúc đó BR Đội Xanh cũng đang tiếp xúc với tháp này. Trọng tài xử lý thế nào?',
  options = '["Chỉ BR Đội Đỏ phải Retry; các khối rơi từ tháp bị tính Failure và loại khỏi sân", "Cả hai robot đều phải Retry; tháp được phục hồi nguyên trạng, riêng khối đang đặt bị hủy", "Không robot nào phải Retry vì là sự cố vô ý; tháp giữ nguyên trạng thái sau khi đổ", "Đội Đỏ bị truất quyền thi đấu ngay lập tức do làm sập tháp đã hoàn thành"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 6.6.1, 6.6.2 Tower Protection (p. 20)',
  updated_at = now()
WHERE code = 'RB27-Q37';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Nếu một robot làm dịch chuyển quả Mustika đã an vị trên Trụ Trung tâm (Central Pillar), hậu quả theo Mục 6.6.3 là gì?',
  options = '["Đội có robot vi phạm bị truất quyền thi đấu và xử thua 0 điểm", "Mustika bị hủy khỏi sân và đội đã đặt mất toàn bộ 250 điểm", "Robot gây dịch chuyển bị Forced Retry và Mustika được phục hồi lại trên Trụ Trung tâm", "Trọng tài cộng thêm 250 điểm phạt cho đối phương và giữ nguyên vị trí Mustika mới"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 6.6.3 Mustika Displacement (p. 20)',
  updated_at = now()
WHERE code = 'RB27-Q38';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Khi nào robot của một đội được phép tự chỉnh lại vị trí Khối Đất (Earth Block) của chính đội mình trên Building Spot?',
  options = '["Khi không có bất kỳ khối nào của đối phương nằm ở phía trên Khối Đất đó", "Bị cấm tuyệt đối chạm lại vào Khối Đất sau khi đã thả xuống Building Spot", "Được tự chỉnh bất kỳ lúc nào, kể cả khi đối phương đã đặt khối lên phía trên", "Chỉ được tự chỉnh lại Khối Đất ở Level 1, nghiêm cấm chỉnh ở Level 2"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 3.5.5 Repositioning Own Earth Block (p. 12)',
  updated_at = now()
WHERE code = 'RB27-Q39';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Hành vi nào dưới đây dẫn đến hình phạt Truất quyền thi đấu (Disqualification — xử thua 0 điểm) theo Mục 7?',
  options = '["Vô tình làm rơi Khối Đất ra ngoài Transfer Area trong lúc vận chuyển", "Cố ý làm mất hiệu lực Khối Trời hoặc tự ý chạm robot/sân không có phép trọng tài", "Vô tình làm đổ tháp của đối phương khi đang di chuyển trên Level 2", "Để TR mang nhầm 4 khối cùng lúc khi lấy khối từ Storage Area"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 7.1, 7.2, 7.3, 7.4 Disqualifications (p. 21)',
  updated_at = now()
WHERE code = 'RB27-Q40';

UPDATE public.robocon_quiz_questions SET
  question_text = 'TR đưa 2 Khối Đất vào Transfer Area và thả gọn bên trong. Sau đó BR lấy 1 khối đi xây tháp, còn TR nhấc khối thứ 2 lên rồi thả lại vào Transfer Area. Tổng điểm Chuyển giao (Transfer Points) từ 2 khối này là bao nhiêu?',
  options = '["5 điểm, vì khối thứ 1 đã bị BR lấy đi nên không còn nằm trong Transfer Area", "10 điểm, vì mỗi khối chỉ tính 5 điểm một lần duy nhất và được giữ vĩnh viễn", "15 điểm, vì khối thứ 2 được thả lại vào Transfer Area thêm một lần nữa", "0 điểm, vì điểm Chuyển giao chỉ tính cho các khối còn nằm trong Transfer Area lúc hết giờ"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 8.1 Transfer Points (p. 22)',
  updated_at = now()
WHERE code = 'RB27-Q41';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Không tính điểm Chuyển giao, một đội tự xây 1 Tháp Hoàn chỉnh trên L1 và 1 Tháp Hoàn chỉnh trên L2 sẽ ghi được bao nhiêu điểm đặt khối?',
  options = '["L1 đạt 60 điểm, L2 đạt 120 điểm; tổng 180 điểm", "L1 đạt 75 điểm, L2 đạt 150 điểm; tổng 225 điểm", "L1 đạt 70 điểm, L2 đạt 140 điểm; tổng 210 điểm", "L1 đạt 80 điểm, L2 đạt 160 điểm; tổng 240 điểm"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 8.2 Individual Block Scoring (p. 22)',
  updated_at = now()
WHERE code = 'RB27-Q42';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Trên một Building Spot ở L2, Đội Đỏ đặt Earth Block tầng 1, Đội Xanh đặt Earth Block tầng 2, Đội Đỏ đặt Sky Block mặt Đỏ lên đỉnh, sau đó Đội Xanh lật Sky Block sang mặt Xanh đến hết trận. Không tính điểm Transfer, riêng tháp này hai đội được bao nhiêu điểm?',
  options = '["Đội Đỏ: 20 điểm; Đội Xanh: 120 điểm", "Đội Đỏ: 0 điểm; Đội Xanh: 140 điểm", "Đội Đỏ: 60 điểm; Đội Xanh: 80 điểm", "Đội Đỏ: 100 điểm; Đội Xanh: 40 điểm"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 8.2, 8.3.1, 8.3.2, 8.3.3, 8.4 Multi-Team Towers (p. 22–23)',
  updated_at = now()
WHERE code = 'RB27-Q43';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Nếu một Khối Trời đã đặt đúng trên đỉnh tháp nhưng sau đó bị xoay nghiêng khiến không có mặt màu của đội nào hướng lên trên nữa, điểm Khối Trời tính cho ai?',
  options = '["Cả hai đội đều nhận 0 điểm vì mặt trên không còn phẳng một màu", "Điểm của Khối Trời được chia đôi đều cho cả Đội Đỏ và Đội Xanh", "Thuộc về đội đã đặt hai Khối Đất làm nền móng bên dưới", "Vẫn thuộc về đội có màu hướng lên trên gần nhất trước khi bị xoay"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 3.5.6 Sky Block Scoring Orientation (p. 12–13)',
  updated_at = now()
WHERE code = 'RB27-Q44';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Để nhận được 250 điểm nhiệm vụ Mustika (Mustika Enshrinement), đội thi cần đáp ứng đầy đủ điều kiện nào?',
  options = '["Chỉ cần đặt Mustika lên Central Pillar ở L2, không phụ thuộc số tháp đã xây", "Đã hoàn thành Sanctuary Mandate, là quả Mustika đầu tiên an vị và ổn định trên Central Pillar lúc hết giờ", "Đặt Mustika lên Central Pillar trước đối phương để lập tức kết thúc trận và nhận 250 điểm", "Xây đủ 2 Tháp Hoàn chỉnh ở sân riêng và đặt Mustika lên Mustika Pillar ở Ground Area"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 8.5.1, 8.5.2, 8.5.3 Mission Points - Mustika (p. 23)',
  updated_at = now()
WHERE code = 'RB27-Q45';

UPDATE public.robocon_quiz_questions SET
  question_text = 'TR đã thả hợp lệ 1 Khối Đất vào Transfer Area; BR đang hạ khối này vào tầng đáy Building Spot L1 thì đúng lúc còi hết 3 phút vang lên, tay kẹp BR vẫn còn chạm vào khối. Đội nhận tổng cộng bao nhiêu điểm cho khối này?',
  options = '["15 điểm (5 điểm Transfer + 10 điểm đặt khối tầng 1 trên L1)", "10 điểm (chỉ tính điểm đặt khối trên L1, mất 5 điểm Transfer)", "5 điểm (giữ 5 điểm Transfer, nhận 0 điểm đặt khối trên Building Spot)", "0 điểm (mất cả điểm Transfer lẫn điểm đặt khối vì robot còn chạm)"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 8.1 (p. 22), Sec. 8.6.1 (p. 23) & Sec. 9.4.2 Scoring State (p. 25)',
  updated_at = now()
WHERE code = 'RB27-Q46';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Trong các tình huống sau đây theo Mục 8.6, trường hợp nào khối VẪN ĐƯỢC TÍNH ĐIỂM?',
  options = '["Các khối rơi từ tháp bị đổ nhưng đã được trọng tài hoặc trợ lý khôi phục nguyên trạng", "Khối Trời được BR đặt trực tiếp lên Khối Đất tầng 1 (chưa có Khối Đất tầng 2)", "Khối Đất được BR đẩy trượt dọc mặt sàn Level 1 vào đúng ô Building Spot", "Khối Đất được đặt ngay ngắn trên sàn Level 1 nhưng nằm ngoài ô Building Spot"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 8.6.2, 8.6.3, 8.6.4 Invalid Scoring Scenarios (p. 23)',
  updated_at = now()
WHERE code = 'RB27-Q47';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Ở phút thứ 2:10, Đội Xanh hoàn thành Sanctuary Mandate và an vị thành công Mustika lên Central Pillar. Điều gì xảy ra tiếp theo?',
  options = '["Trận đấu kết thúc ngay lập tức và Đội Xanh thắng tuyệt đối (Instant Win)", "Trọng tài dừng đồng hồ chốt 250 điểm rồi cho đấu tiếp 50 giây tính giải phụ", "Đội Đỏ bị cấm xây thêm tháp mới, chỉ được phép lật Khối Trời hiện có", "Trận đấu không kết thúc sớm; hai đội vẫn thi đấu ghi điểm cho đến hết đủ 3 phút"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 4.2.3 (p. 15) & Sec. 9.1.2 No Instant Win (p. 24)',
  updated_at = now()
WHERE code = 'RB27-Q48';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Nếu hai đội bằng tổng điểm khi hết 3 phút, thứ tự ưu tiên giảm dần của các tiêu chí phân định hòa (Tie-breaker) là gì?',
  options = '["1) Tổng khối trên L2 → 2) Mustika → 3) Số Sky Block đúng màu → 4) Tổng khối trên L1 → 5) Ban giám khảo", "1) Mustika → 2) Số Sky Block đúng màu → 3) Tổng khối trên L2 → 4) Tổng khối trên L1 → 5) Ban giám khảo", "1) Mustika → 2) Tổng khối trên L2 → 3) Tổng khối trên L1 → 4) Số Sky Block đúng màu → 5) Đấu hiệp phụ", "1) Số Sky Block đúng màu → 2) Mustika → 3) Tổng khối trên L2 → 4) Tổng khối trên L1 → 5) Bốc thăm"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 9.3.1, 9.3.2, 9.3.3, 9.3.4, 9.3.5 Tie-breaking Criteria (p. 24)',
  updated_at = now()
WHERE code = 'RB27-Q49';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Nếu phát sinh sự khác biệt về thông số giữa Appendix V1.1 và Rulebook V1.1, tài liệu nào được ưu tiên áp dụng?',
  options = '["Appendix luôn được ưu tiên vì chứa bản vẽ CAD chi tiết mới nhất", "Đội thi được quyền chọn áp dụng số liệu nào có lợi hơn cho thiết kế robot", "Rulebook được ưu tiên áp dụng, trừ khi Ban Tổ chức có thông báo khác", "Lấy giá trị trung bình cộng giữa số liệu của Rulebook và Appendix"]'::jsonb,
  rule_reference = 'Appendix V1.1 · Sec. APP-1.3 Rulebook Prevails (p. 2)',
  updated_at = now()
WHERE code = 'RB27-Q50';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Số lượng đội đại diện của mỗi quốc gia/vùng lãnh thổ và của nước chủ nhà Indonesia tại ABU Robocon 2027 là bao nhiêu?',
  options = '["Mỗi quốc gia/vùng lãnh thổ cử 2 đội; chủ nhà Indonesia cử 3 đội", "Mỗi quốc gia/vùng lãnh thổ cử 1 đội; chủ nhà Indonesia cử 2 đội", "Mỗi quốc gia/vùng lãnh thổ cử 1 đội; chủ nhà Indonesia cũng cử 1 đội", "Mỗi quốc gia/vùng lãnh thổ cử tối đa 2 đội tùy số trường tham dự"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 10.1 Country Representation (p. 25)',
  updated_at = now()
WHERE code = 'RB27-Q51';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Quy định nào sau đây ĐÚNG về nhân sự một đội tuyển và Pit Crew tại ABU Robocon 2027?',
  options = '["Gồm 3 sinh viên (kể cả cao học) và 1 giảng viên; Pit Crew được đứng trên sân suốt trận", "Gồm tối đa 4 sinh viên và 1 giảng viên; Pit Crew có thể đăng ký sinh viên từ trường khác", "Gồm đúng 3 sinh viên và 1 giảng viên cùng trường, tối đa 3 Pit Crew cùng trường; cấm học viên sau đại học", "Gồm 3 sinh viên và tối đa 2 giảng viên; chỉ thành viên chính thức mới bị cấm là học viên sau đại học"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 10.2, 10.3, 10.4 Team & Pit Crew Eligibility (p. 25)',
  updated_at = now()
WHERE code = 'RB27-Q52';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Chế độ vận hành của Transporter Robot (TR) và Builder Robot (BR) được quy định như thế nào?',
  options = '["TR bắt buộc lái tay; BR tự động hoàn toàn và bị cấm trang bị chức năng dừng từ xa", "Cả TR và BR đều bắt buộc phải vận hành tự động hoàn toàn không có người lái", "BR được phép chuyển sang lái tay khi gặp sự cố và bấm Freeze tự do khi cần", "TR có thể lái tay hoặc tự động; BR bắt buộc tự động hoàn toàn và có Freeze/Resume từ xa"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 11.2, 11.3, 11.4 TR & BR Control Modes (p. 26)',
  updated_at = now()
WHERE code = 'RB27-Q53';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Giới hạn kích thước ban đầu (trước trận) và kích thước mở rộng tối đa trong trận của cả TR và BR lần lượt là bao nhiêu?',
  options = '["Ban đầu: 700 × 700 × 700 mm; Mở rộng tối đa: 1400 × 1000 × 1200 mm", "Ban đầu: 700 × 700 × 1000 mm; Mở rộng tối đa: 1400 × 1200 × 1200 mm", "Ban đầu: 600 × 600 × 700 mm; Mở rộng tối đa: 1200 × 1000 × 1400 mm", "Ban đầu: 700 × 700 × 700 mm; Mở rộng tối đa: 1500 × 1000 × 1200 mm"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 11.5, 11.6, 11.7 Robot Dimensions (p. 26)',
  updated_at = now()
WHERE code = 'RB27-Q54';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Giới hạn tổng trọng lượng của hai robot (TR và BR) theo Mục 11.8 được tính như thế nào?',
  options = '["Tổng cả hai robot tối đa 60 kg, tính cả laptop và nút bấm khởi động ngoài dùng khi setup", "Mỗi robot tối đa 50 kg, không tính trọng lượng pin và thiết bị điều khiển cầm tay", "Tổng cả hai robot tối đa 60 kg (gồm pin, tay cầm, cáp dùng trong trận), không tính thiết bị setup và retry", "Tổng cả hai robot tối đa 50 kg, bao gồm toàn bộ pin, tay cầm điều khiển và dây cáp"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 11.8 Total Weight Limit (p. 26)',
  updated_at = now()
WHERE code = 'RB27-Q55';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Các đội CHỈ được phép sử dụng những chuẩn giao tiếp vô tuyến (RF) nào cho điều khiển tay TR, công tắc khởi động BR và Freeze/Resume?',
  options = '["Wi-Fi (IEEE 802.11), LoRa và Bluetooth; Ban tổ chức đảm bảo không có nhiễu sóng", "Wi-Fi (IEEE 802.11), Zigbee (IEEE 802.15.4) và Bluetooth; Ban tổ chức không đảm bảo môi trường tín hiệu", "Chỉ sóng RF 2.4 GHz tùy chỉnh và Zigbee; nghiêm cấm Wi-Fi và Bluetooth", "Wi-Fi, Zigbee và mạng 4G/5G; Ban tổ chức cấp phát kênh tần số riêng cho mỗi đội"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 11.9, 11.10 Permitted RF Communication (p. 26)',
  updated_at = now()
WHERE code = 'RB27-Q56';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Quy định nào sau đây ĐÚNG về giao tiếp giữa TR và BR cũng như cách BR thu nhận thông tin sân đấu?',
  options = '["Thành viên đội có thể gửi lệnh đổi chiến thuật cho BR trong trận qua thiết bị kích hoạt ngoài", "TR được phép gửi tọa độ các khối cho BR qua Bluetooth nội bộ nếu không có người can thiệp", "BR bị cấm dùng mọi loại cảm biến nhìn thấy TR để tránh bị coi là giao tiếp gián tiếp", "Nghiêm cấm TR–BR giao tiếp; BR được dùng cảm biến trên thân tự quan sát sân để quyết định độc lập"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 11.11 No TR-BR Communication (p. 26–27)',
  updated_at = now()
WHERE code = 'RB27-Q57';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Giới hạn điện áp pin và điện áp tối đa trong mạch động lực của robot theo Mục 11.13–11.14 là bao nhiêu?',
  options = '["Điện áp danh định pin (kể cả mắc nối tiếp) ≤ 24V; điện áp thực tế tối đa mỗi mạch cách ly ≤ 42V", "Pin tối đa 24V mỗi viên nhưng khi mắc nối tiếp được lên tới 48V nếu mạch động lực dưới 48V", "Điện áp danh định pin ≤ 24V và điện áp mạch động lực tối đa trên toàn robot là 36V", "Điện áp danh định pin ≤ 24V và tổng điện áp của tất cả các mạch cách ly cộng lại ≤ 42V"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 11.13, 11.14 Voltage Limits (p. 27)',
  updated_at = now()
WHERE code = 'RB27-Q58';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Quy định về áp suất khí nén và tiêu chuẩn laser sử dụng trên robot (Mục 11.15–11.16) là gì?',
  options = '["Áp suất khí nén ≤ 600 kPa; nghiêm cấm sử dụng mọi loại laser trên robot", "Áp suất khí nén ≤ 800 kPa; cho phép dùng laser Class 3R nếu đeo kính bảo hộ", "Áp suất khí nén ≤ 600 kPa; chỉ được dùng laser Class 1 hoặc Class 2 chuẩn IEC 60825-1", "Áp suất khí nén ≤ 500 kPa; được dùng tự do mọi loại laser dưới 5 mW không cần tiêu chuẩn"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 11.15 Compressed Air & Sec. 11.16.2 Laser Safety (p. 27)',
  updated_at = now()
WHERE code = 'RB27-Q59';

UPDATE public.robocon_quiz_questions SET
  question_text = 'Quy định bắt buộc về nút dừng khẩn cấp (STOP) trên robot theo Mục 12.2 là gì?',
  options = '["Cả TR và BR đều cần nút STOP đỏ nhưng được khuyến khích dùng nút dừng khẩn cấp từ xa", "Cả TR và BR phải có nút STOP màu đỏ vật lý nối dây cứng trên thân; cấm dừng khẩn cấp từ xa", "Chỉ BR tự động mới bắt buộc có nút STOP vật lý nối dây; TR lái tay có thể dùng dừng từ xa", "Chỉ cần một nút STOP chung cho cả đội đặt tại khu vực điều khiển ngoài sân"]'::jsonb,
  rule_reference = 'Rulebook V1.1 · Sec. 12.2 Emergency STOP Button (p. 28)',
  updated_at = now()
WHERE code = 'RB27-Q60';

COMMIT;
