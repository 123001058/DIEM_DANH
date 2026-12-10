-- Migration: 20261210190000_robocon_quiz_v11_fixes_and_question_reports.sql
-- 1) Đồng bộ 60 câu hỏi ABU Robocon 2027 V1.1 sau kiểm toán (xóa Mục 9.4.3 đã bị bỏ ở V1.1,
--    sửa mâu thuẫn Q31 Mustika+Carry Limit, làm rõ Q25/Q27/Q29/Q33/Q36/Q39/Q05 & số trang).
-- 2) Tạo bảng & RPC cho tính năng Báo cáo câu sai khi làm bài + Admin xem lại & phản hồi.

BEGIN;

-- ==========================================================
-- 1. UPSERT 60 CÂU HỎI ĐÃ CHUẨN HÓA THEO RULEBOOK + APPENDIX V1.1
-- ==========================================================
INSERT INTO public.robocon_quiz_questions (
  code, category, difficulty, question_text, options, correct_index, explanation, rule_reference, image_url, is_active
) VALUES
  ('RB27-Q01', 'Sân & Cấu kiện', 'easy', 'Kích thước tổng thể của Sân thi đấu (Game Field) ABU Robocon 2027 là bao nhiêu?', '["11000 mm × 11000 mm", "12000 mm × 12000 mm", "10000 mm × 10000 mm", "14000 mm × 14000 mm"]'::jsonb, 0, 'Sân thi đấu chính của ABU Robocon 2027 có kích thước vuông 11000 mm × 11000 mm, được chia thành các phân vùng vận hành cụ thể cho cả hai đội.', 'Mục 2 (Game Field) · Rulebook V1.1 Trang 7 & Appendix Trang 4', 'images/robocon2027/fig1_field_overview.png', true),
  ('RB27-Q02', 'Sân & Cấu kiện', 'easy', 'Mỗi đội có bao nhiêu Vùng Xuất phát/Tái xuất phát (Start/Retry Zone) và kích thước mỗi ô là bao nhiêu?', '["2 ô, mỗi ô 1000 mm × 1000 mm", "2 ô, mỗi ô 700 mm × 700 mm", "3 ô, mỗi ô 700 mm × 700 mm", "2 ô, mỗi ô 800 mm × 800 mm"]'::jsonb, 1, 'Có hai ô Start/Retry Zone ở Khu vực Mặt đất kích thước 700 mm × 700 mm mỗi ô; đội có quyền tự do chiến thuật chọn ô nào cho TR và ô nào cho BR.', 'Mục 2 (Start/Retry Zone) · Rulebook V1.1 Trang 7 & Appendix Trang 5', 'images/robocon2027/fig1_field_overview.png', true),
  ('RB27-Q03', 'Sân & Cấu kiện', 'medium', 'Khu vực Lưu trữ (Storage Area) của mỗi đội có kích thước bao nhiêu và chứa ban đầu bao nhiêu Khối Đất?', '["1200 mm × 1200 mm, chứa 12 Khối Đất", "1000 mm × 1000 mm, chứa 20 Khối Đất", "1000 mm × 2000 mm, chứa 20 Khối Đất", "1500 mm × 2000 mm, chứa 24 Khối Đất"]'::jsonb, 2, 'Khu vực Lưu trữ dành riêng nằm trong Khu vực Mặt đất của mỗi đội có kích thước 1000 mm × 2000 mm, nơi đặt ban đầu 20 Khối Đất để đội thu gom.', 'Mục 2 (Storage Area) · Rulebook V1.1 Trang 8 & Appendix Trang 5', NULL, true),
  ('RB27-Q04', 'Sân & Cấu kiện', 'medium', 'Kích thước và trọng lượng quy định của một Khối Đất (Earth Block) là bao nhiêu?', '["200 mm × 200 mm × 200 mm (±5%), nặng xấp xỉ 220 g (±20%)", "300 mm × 300 mm × 300 mm (±5%), nặng xấp xỉ 500 g (±20%)", "400 mm × 400 mm × 400 mm (±5%), nặng xấp xỉ 800 g (±20%)", "350 mm × 350 mm × 350 mm (±5%), nặng xấp xỉ 600 g (±20%)"]'::jsonb, 3, 'Khối Đất là hộp carton sóng 3 lớp hình lập phương kích thước 350 mm × 350 mm × 350 mm (±5%), trọng lượng xấp xỉ 600 gram mỗi khối (±20%).', 'Mục 2 (Earth Block) & Mục 14 · Rulebook V1.1 Trang 8, 31 & Appendix Trang 3', 'images/robocon2027/fig5_appendix_objects.png', true),
  ('RB27-Q05', 'Sân & Cấu kiện', 'medium', 'Có bao nhiêu Khối Trời (Sky Blocks) ở Khu vực Dùng chung Mặt đất và thông số kích thước, trọng lượng của mỗi khối là bao nhiêu?', '["12 khối, kích thước 200 mm × 200 mm × 200 mm (±5%), nặng xấp xỉ 220 g (±20%)", "16 khối, kích thước 250 mm × 250 mm × 250 mm (±5%), nặng xấp xỉ 300 g (±20%)", "12 khối, kích thước 350 mm × 350 mm × 350 mm (±5%), nặng xấp xỉ 600 g (±20%)", "10 khối, kích thước 200 mm × 200 mm × 200 mm (±5%), nặng xấp xỉ 260 g (±20%)"]'::jsonb, 0, 'Khu vực Dùng chung Mặt đất chính (1200 mm × 1200 mm) chứa 12 Khối Trời hình lập phương 200 mm × 200 mm × 200 mm (±5%), nặng xấp xỉ 220 g (±20%), có một mặt đỏ và một mặt xanh. (Lưu ý thêm: còn có một vùng dùng chung 1000 mm × 1000 mm quanh Trụ Mustika.)', 'Mục 2 (Sky Block) & Mục 14 · Rulebook V1.1 Trang 8, 31 & Appendix Trang 3', 'images/robocon2027/fig4_sky_block_layout.png', true),
  ('RB27-Q06', 'Sân & Cấu kiện', 'easy', 'Vật thể Mustika trong ABU Robocon 2027 sử dụng loại bóng tiêu chuẩn nào?', '["Bóng rổ da tổng hợp Size 6 (đường kính khoảng 230 mm, 500–540 g)", "Bóng chuyền Mikasa V300W (Size 5, đường kính khoảng 210 mm, 260–280 g) nguyên bản", "Bóng chuyền Mikasa V200W sơn phủ phản quang toàn phần trên bề mặt", "Quả cầu nhựa rỗng tự in 3D đường kính 180 mm, nặng khoảng 200 g"]'::jsonb, 1, 'Mustika là một quả bóng chuyền Mikasa V300W (Size 5, chu vi 65–67 cm, đường kính khoảng 210 mm, nặng xấp xỉ 260–280 g) sử dụng ở trạng thái nguyên bản không sơn hay phủ thêm lớp phủ nào khác.', 'Mục 2 (Mustika) & Mục 14 · Rulebook V1.1 Trang 9, 31 & Appendix Trang 3', 'images/robocon2027/fig5_appendix_objects.png', true),
  ('RB27-Q07', 'Sân & Cấu kiện', 'medium', 'Độ cao của sàn Tầng 1 (Level 1) và sàn Tầng 2 (Level 2) so với Khu vực Mặt đất là bao nhiêu?', '["Tầng 1 cao 500 mm; Tầng 2 cao 800 mm (cao hơn Tầng 1 là 300 mm)", "Tầng 1 cao 600 mm; Tầng 2 cao 1200 mm (cao hơn Tầng 1 là 600 mm)", "Tầng 1 cao 600 mm; Tầng 2 cao 900 mm (cao hơn Tầng 1 là 300 mm)", "Tầng 1 cao 450 mm; Tầng 2 cao 900 mm (cao hơn Tầng 1 là 450 mm)"]'::jsonb, 2, 'Sàn Tầng 1 (6000 mm × 6000 mm) cao hơn Khu vực Mặt đất 600 mm. Sàn Tầng 2 (3000 mm × 3000 mm) cao hơn Tầng 1 là 300 mm, tức cao 900 mm so với Khu vực Mặt đất.', 'Mục 2 (Level 1 & Level 2) · Rulebook V1.1 Trang 9 & Appendix Trang 8', 'images/robocon2027/fig8_appendix_sideviews.png', true),
  ('RB27-Q08', 'Sân & Cấu kiện', 'hard', 'Theo bản luật V1.1, Robot Xây dựng (BR) di chuyển từ Tầng 1 (L1) lên Tầng 2 (L2) bằng cách nào?', '["BR bắt buộc phải đi qua cầu thang cố định rộng 1000 mm nối từ Tầng 1 lên Tầng 2", "BR phải chạy qua đường dốc dài 3500 mm đặt ở biên Tầng 1 để lên Tầng 2", "BR chỉ được phép leo lên Tầng 2 qua lối cầu thang nằm ở Khu vực Dùng chung Tầng 1", "Không có cầu thang giữa L1 và L2; BR có thể leo lên Tầng 2 từ bất kỳ vị trí nào trên Tầng 1"]'::jsonb, 3, 'Bản luật V1.1 quy định rõ không có cầu thang giữa Tầng 1 và Tầng 2; BR có thể leo lên Tầng 2 từ bất kỳ vị trí nào trên Tầng 1 (cầu thang và đường dốc 3500 mm chỉ nối Khu vực Mặt đất lên Tầng 1).', 'Mục 2 (Level 2) & Mục 14 · Rulebook V1.1 Trang 9, 30–31', 'images/robocon2027/fig1_field_overview.png', true),
  ('RB27-Q09', 'Sân & Cấu kiện', 'medium', 'Vị trí Xây dựng (Building Spot) dùng để xây dựng các Tháp Hoàn chỉnh có màu sắc và kích thước quy định như thế nào?', '["Các ô vuông màu xanh lá cây kích thước 500 mm × 500 mm (có dung sai tích hợp), đặt trên Tầng 1 và Tầng 2", "Các ô vuông màu vàng nhạt kích thước 400 mm × 400 mm, chỉ đặt tại Khu vực Dùng chung Tầng 1 và Tầng 2", "Các ô vuông màu xanh lá cây kích thước 350 mm × 350 mm bằng đúng kích thước đáy một Khối Đất", "Các ô vuông màu cam kích thước 600 mm × 600 mm nằm dọc theo ranh giới giữa hai đội trên Tầng 1"]'::jsonb, 0, 'Mỗi Vị trí Xây dựng (Building Spot) là ô mục tiêu màu xanh lá cây có dung sai tích hợp kích thước 500 mm × 500 mm, đặt tại Tầng 1 (cả khu vực riêng và dùng chung) và Tầng 2 (toàn bộ là dùng chung).', 'Mục 2 (Building Spot) · Rulebook V1.1 Trang 9 & Appendix Trang 6–7', 'images/robocon2027/fig6_appendix_level1.png', true),
  ('RB27-Q10', 'Sân & Cấu kiện', 'hard', 'Trụ Mustika (ở Khu vực Mặt đất) và Trụ Trung tâm (trên Tầng 2) có chiều cao và kích thước hốc lõm ở đỉnh như thế nào?', '["Trụ Mustika cao 600 mm, Trụ Trung tâm cao 900 mm; cả hai đều Ø250 mm với hốc đỉnh Ø200 mm, sâu 80 mm", "Trụ Mustika cao 500 mm, Trụ Trung tâm cao 800 mm; cả hai đều Ø270 mm với hốc đỉnh Ø180 mm, sâu 100 mm", "Trụ Mustika cao 500 mm, Trụ Trung tâm cao 1000 mm; cả hai đều Ø300 mm với hốc đỉnh Ø210 mm, sâu 120 mm", "Cả Trụ Mustika và Trụ Trung tâm đều cao 800 mm, đường kính 270 mm và hốc đỉnh Ø180 mm, sâu 100 mm"]'::jsonb, 1, 'Trụ Mustika ở Khu vực Mặt đất cao 500 mm còn Trụ Trung tâm trên Tầng 2 cao 800 mm; cả hai trụ đều có đường kính 270 mm và hốc lõm ở đỉnh đường kính 180 mm, chiều sâu 100 mm.', 'Mục 2 (Mustika & Central Pillar) · Rulebook V1.1 Trang 8, 10 & Appendix Trang 7', 'images/robocon2027/fig7_appendix_pillars.png', true),
  ('RB27-Q11', 'Quy trình trận đấu', 'easy', 'Thời gian chuẩn bị trước trận đấu và thời lượng thi đấu chính thức của một trận ABU Robocon 2027 là bao nhiêu?', '["2 phút chuẩn bị và chính xác 3 phút (180 giây) thi đấu", "1 phút chuẩn bị và 2 phút 30 giây (150 giây) thi đấu", "1 phút chuẩn bị và chính xác 3 phút (180 giây) thi đấu", "3 phút chuẩn bị và chính xác 3 phút (180 giây) thi đấu"]'::jsonb, 2, 'Trước trận đấu, các đội được dành 1 phút để chuẩn bị robot và cấu kiện trên sân; mỗi trận đấu kéo dài chính xác 3 phút (180 giây).', 'Mục 4.1.1 & Mục 4.2.2 · Rulebook V1.1 Trang 14', NULL, true),
  ('RB27-Q12', 'Quy trình trận đấu', 'medium', 'Khi xếp 20 Khối Đất vào Khu vực Lưu trữ (Storage Area) trong thời gian chuẩn bị, quy định xếp chồng là gì?', '["Tối đa 3 Khối Đất mỗi cột và được phép nhô mép tối đa 50 mm", "Chỉ được đặt 1 lớp (không xếp chồng) trên mặt sàn 1000 mm × 2000 mm", "Xếp tự do không giới hạn số khối mỗi cột miễn không cao quá 1200 mm", "Tối đa 2 Khối Đất mỗi cột và tất cả các cột phải nằm hoàn toàn trong ranh giới Khu vực Lưu trữ"]'::jsonb, 3, 'Đội được phép xếp chồng các Khối Đất trong Storage Area nhưng giới hạn nghiêm ngặt ở chiều cao tối đa 2 Khối Đất mỗi cột, và tất cả các cột phải nằm hoàn toàn trong ranh giới Khu vực Lưu trữ.', 'Mục 4.1.3 · Rulebook V1.1 Trang 14', 'images/robocon2027/fig2_field_dimensions.png', true),
  ('RB27-Q13', 'Quy trình trận đấu', 'medium', '12 Khối Trời (Sky Blocks) ở Khu vực Dùng chung Mặt đất được Ban tổ chức bố trí ban đầu theo quy cách nào?', '["Xếp theo dạng bàn cờ xen kẽ trên lưới 5×5 và chừa trống vị trí chính giữa", "Xếp thành 2 hàng sát nhau ở hai bên đường trung tâm sân thi đấu", "Xếp chồng thành 6 cột đôi (mỗi cột 2 khối) quanh Trụ Mustika", "Xếp ngẫu nhiên theo bốc thăm của đội trưởng hai đội trước giờ thi đấu"]'::jsonb, 0, '12 Khối Trời do Ban tổ chức đặt trước khi thời gian chuẩn bị bắt đầu theo dạng bàn cờ xen kẽ trên lưới 5×5 trong Khu vực Dùng chung Mặt đất, chừa trống vị trí chính giữa.', 'Mục 4.1.4 · Rulebook V1.1 Trang 14–15', 'images/robocon2027/fig4_sky_block_layout.png', true),
  ('RB27-Q14', 'Quy trình trận đấu', 'easy', 'Phạm vi khu vực hoạt động hợp lệ của Robot Vận chuyển (TR) trong trận đấu là ở đâu?', '["Hoạt động tự do ở Khu vực Mặt đất và toàn bộ Tầng 1 (L1), chỉ bị cấm lên Tầng 2", "Hoạt động ở Khu vực Mặt đất (Ground Area) và đi vào Khu vực Chuyển giao (Transfer Area); cấm phần còn lại của L1 và L2", "Hoạt động ở Khu vực Mặt đất, chỉ được thò tay kẹp vào Transfer Area chứ không được đi vào trong đó", "Hoạt động ở cả Mặt đất, Tầng 1 và Tầng 2 miễn không chạm vào các Vị trí Xây dựng"]'::jsonb, 1, 'TR được phép hoạt động ở Khu vực Mặt đất (Ground Area) và đi vào Khu vực Chuyển giao (Transfer Area), nhưng bị nghiêm cấm tuyệt đối đi vào bất kỳ phần nào khác của Tầng 1 hoặc Tầng 2.', 'Mục 3.2.1 & Mục 4.3.1 · Rulebook V1.1 Trang 11, 15', 'images/robocon2027/fig3_labeled_areas.png', true),
  ('RB27-Q15', 'Quy trình trận đấu', 'medium', 'Tại bất kỳ thời điểm nào trong trận đấu, Robot Vận chuyển (TR) và Robot Xây dựng (BR) được phép mang tối đa bao nhiêu khối (Khối Đất hoặc Khối Trời)?', '["TR tối đa 2 khối; BR tối đa 2 khối", "TR tối đa 4 khối; BR tối đa 3 khối", "TR tối đa 3 khối; BR tối đa 2 khối", "TR tối đa 3 khối; BR tối đa 1 khối"]'::jsonb, 2, 'Theo Mục 3.4.3–3.4.4 và 4.4.2, TR được phép mang tối đa 3 khối và BR được phép mang tối đa 2 khối tại bất kỳ thời điểm nào (lưu ý: robot đang mang Mustika không được mang thêm bất kỳ khối nào).', 'Mục 3.4.3–3.4.4 & Mục 4.4.2 · Rulebook V1.1 Trang 12, 16', NULL, true),
  ('RB27-Q16', 'Quy trình trận đấu', 'hard', 'Tại Khu vực Chuyển giao (Transfer Area), cách thức chuyển giao Khối và Mustika từ TR sang BR được quy định như thế nào?', '["Cả Khối và Mustika đều bắt buộc phải đặt xuống sàn Transfer Area để BR tự thu gom, không được trao trực tiếp", "TR có thể đứng ở Khu vực Mặt đất để thả khối đặt lên sàn Transfer Area nhằm rút ngắn hành trình di chuyển", "TR và BR tuyệt đối không được tiếp xúc vật lý với nhau ngay cả khi phần tiếp xúc nằm bên trong Transfer Area", "Khối có thể trao trực tiếp hoặc đặt xuống sàn trong Transfer Area; riêng Mustika bắt buộc trao trực tiếp và không được chạm sàn"]'::jsonb, 3, 'Tại Transfer Area (1000 mm × 1000 mm), TR có thể trao khối trực tiếp hoặc đặt xuống sàn trong ranh giới vùng; riêng Mustika bắt buộc phải trao trực tiếp từ TR sang BR và không được chạm sàn. Ngoài ra, TR không được đặt vật thể lên Transfer Area khi vẫn đang chạm Ground Area, và tiếp xúc vật lý giữa TR và BR chỉ được phép nếu phần tiếp xúc nằm hoàn toàn trong Transfer Area.', 'Mục 3.4.5 & Mục 4.4.3 · Rulebook V1.1 Trang 12, 16', 'images/robocon2027/fig3_labeled_areas.png', true),
  ('RB27-Q17', 'Quy trình trận đấu', 'easy', 'Một Tháp Hoàn chỉnh (Complete Tower) phải có cấu trúc và thứ tự lắp ghép như thế nào?', '["2 Khối Đất xếp chồng theo chiều dọc (đáy và giữa) và 1 Khối Trời ở đỉnh quay đúng màu của đội", "1 Khối Đất ở đáy, 1 Khối Trời ở giữa và 1 Khối Đất ở đỉnh quay đúng màu của đội", "3 Khối Đất xếp chồng theo chiều dọc lên nhau trên một Vị trí Xây dựng", "1 Khối Đất và 1 Khối Trời ở đỉnh đối với Tầng 1; 2 Khối Đất và 1 Khối Trời đối với Tầng 2"]'::jsonb, 0, 'Tháp Hoàn chỉnh luôn gồm chính xác 2 Khối Đất xếp chồng theo chiều dọc (phần móng và phần giữa) và đậy ở đỉnh bằng 1 Khối Trời quay đúng màu đội, đặt theo đúng thứ tự trên Building Spot.', 'Mục 2 (Complete Tower) & Mục 3.5.2 · Rulebook V1.1 Trang 10, 12', 'images/robocon2027/fig1_field_overview.png', true),
  ('RB27-Q18', 'Quy trình trận đấu', 'medium', 'Để mở khóa quyền lấy Mustika, đội thi đấu phải đáp ứng Điều kiện Thánh địa (Sanctuary Mandate) nào?', '["Có ít nhất 3 Tháp Hoàn chỉnh đang đứng vững cùng lúc tại Khu vực Tầng 1 của đội mình", "Có ít nhất 2 Tháp Hoàn chỉnh đứng vững cùng lúc, với ít nhất 1 tháp nằm ở L1 Shared Area hoặc L2 Shared Area", "Có ít nhất 1 Tháp Hoàn chỉnh bất kỳ được xây dựng thành công trên Khu vực Dùng chung Tầng 2", "Đặt được ít nhất 4 Khối Đất lên Tầng 2 và 1 Khối Trời đúng màu trên Tầng 1"]'::jsonb, 1, 'Sanctuary Mandate yêu cầu đội có ít nhất 2 Tháp Hoàn chỉnh đang đứng vững cùng lúc, với điều kiện ít nhất 1 trong số các tháp đó nằm ở khu vực dùng chung phía trên (L1 Shared Area hoặc L2 Shared Area).', 'Mục 2 (Sanctuary Mandate) & Mục 3.6.1 · Rulebook V1.1 Trang 10, 13', 'images/robocon2027/fig1_field_overview.png', true),
  ('RB27-Q19', 'Quy trình trận đấu', 'hard', 'Sau khi một đội đã đạt Điều kiện Thánh địa (Sanctuary Mandate), nếu đối phương lật Khối Trời làm đội đó không còn đủ 2 tháp đúng màu thì quyền lấy Mustika ra sao?', '["Đội bị tạm khóa quyền lấy Mustika ngay lập tức cho đến khi xây thêm hoặc lật lại đủ 2 Tháp Hoàn chỉnh", "Nếu TR chưa kịp chạm vào Mustika thì phải dừng lại, còn nếu đã cầm Mustika trên tay thì vẫn được đi tiếp", "Điều kiện Thánh địa vẫn được coi là hoàn thành vĩnh viễn ngay cả khi các tháp của đội bị đối phương can thiệp sau đó", "Đội chỉ bị tước quyền lấy Mustika nếu tháp vừa bị đối phương lật Khối Trời là tháp nằm trên Tầng 2"]'::jsonb, 2, 'Theo Mục 3.6.2, một khi Điều kiện Thánh địa đã đạt được, điều kiện này được coi là hoàn thành vĩnh viễn ngay cả khi các tháp của đội sau đó bị đối phương can thiệp hoặc thay đổi.', 'Mục 3.6.2 · Rulebook V1.1 Trang 13', NULL, true),
  ('RB27-Q20', 'Quy trình trận đấu', 'hard', 'Khi đặt một Khối Trời lên tháp nằm ở Khu vực Dùng chung Tầng 2 (L2 Shared Area), Robot Xây dựng (BR) phải đáp ứng điều kiện vị trí nào?', '["BR có thể đứng trên Tầng 1 và vươn tay máy qua mép sàn để đặt Khối Trời lên đỉnh tháp Tầng 2", "BR chỉ cần có một phần bánh xe hoặc khung gầm chạm vào vách bên Tầng 2 trong lúc thả Khối Trời", "Không quy định vị trí của BR miễn sao Khối Trời được đặt trúng đỉnh tháp trên Tầng 2", "BR bắt buộc phải hiện diện trực tiếp (vật lý) trên mặt sàn Tầng 2 (L2)"]'::jsonb, 3, 'Theo Mục 3.5.4, để đặt một Khối Trời lên tháp nằm ở Khu vực Dùng chung Tầng 2 (L2 Shared Area), BR phải hiện diện trực tiếp (vật lý) trên Tầng 2.', 'Mục 3.5.4 · Rulebook V1.1 Trang 12', 'images/robocon2027/fig7_appendix_pillars.png', true),
  ('RB27-Q21', 'Quy trình trận đấu', 'hard', 'Khi thực hiện thao tác lật Khối Trời (Sky Block) để ''cướp'' tháp của đối phương, quy tắc nào phải được tuân thủ?', '["Chỉ được nhấc Khối Trời khỏi tháp để lật mặt và phải đặt lại trên chính tháp đó; không được chuyển sang tháp khác", "Được phép nhấc Khối Trời từ tháp đối phương mang sang đặt lên đỉnh tháp Khối Đất chưa hoàn thiện của đội mình", "Chỉ được phép lật Khối Trời bằng cách đẩy trượt ngang khi khối chưa tách khỏi mặt Khối Đất bên dưới", "Mỗi tháp hoàn chỉnh chỉ được phép lật mặt Khối Trời tối đa một lần duy nhất trong suốt trận đấu"]'::jsonb, 0, 'Đội được phép lật Khối Trời trên bất kỳ tháp nào để mặt màu mình hướng lên trên, nhưng Khối Trời chỉ được nhấc khỏi tháp nhằm mục đích lật mặt và phải đặt lại trên chính tháp đó. Đặt sang tháp khác hoặc làm rơi khi nhấc lật sẽ bị Forced Retry và phục hồi tháp.', 'Mục 3.5.8 · Rulebook V1.1 Trang 13', NULL, true),
  ('RB27-Q22', 'Quy trình trận đấu', 'medium', 'Khi quả Mustika đầu tiên được đặt an vị ổn định trong hốc Trụ Trung tâm, hiệu lực các quả Mustika khác và diễn biến trận đấu được xử lý thế nào?', '["Trận đấu kết thúc ngay lập tức tại thời điểm quả Mustika đầu tiên được đặt an vị trên Trụ Trung tâm", "Quả đầu tiên an vị là quả hợp lệ duy nhất (các quả khác mất hiệu lực), và trận đấu vẫn tiếp tục đến hết 3 phút", "Quả thứ hai của đội còn lại vẫn có giá trị hợp lệ và được tính 125 điểm nếu đặt trước khi hết giờ", "Cả hai đội đều được phép đặt tối đa 1 quả Mustika vào hốc Trụ Trung tâm để cùng nhận 250 điểm"]'::jsonb, 1, 'Theo Mục 3.6.8, 4.2.3 và 9.1.2, chỉ quả Mustika đầu tiên được thả ra và nằm ổn định trong hốc Trụ Trung tâm là hợp lệ; từ thời điểm đó mọi quả Mustika khác mất hiệu lực (được đưa ra khỏi sân khi an toàn). Trận đấu không kết thúc sớm mà tiếp tục hết toàn bộ 3 phút.', 'Mục 3.6.8, Mục 4.2.3 & Mục 9.1.2 · Rulebook V1.1 Trang 13, 15, 24', NULL, true),
  ('RB27-Q23', 'Retry', 'easy', 'Khi đội muốn chủ động yêu cầu Tái xuất phát (Retry), đội trưởng phải thực hiện quy trình nào?', '["Tự chạy vào sân đưa robot về ô xuất phát rồi mới báo lại cho trọng tài", "Bấm nút STOP đỏ trên robot để tự kích hoạt chu trình Retry mà không cần báo trọng tài", "Giơ tay ra hiệu cho trọng tài và hô lớn ''Retry!''; lượt tái xuất phát chỉ bắt đầu sau khi trọng tài xác nhận", "Hô ''Retry!'' và lập tức vào sân nhấc robot ngay cả khi trọng tài chưa kịp ra hiệu xác nhận"]'::jsonb, 2, 'Theo Mục 5.2.2–5.2.3, đội trưởng phải ra hiệu cho trọng tài bằng cách giơ tay và hô lớn ''Retry!''. Lượt tái xuất phát chỉ chính thức bắt đầu sau khi trọng tài xác nhận yêu cầu.', 'Mục 5.2.2–5.2.3 · Rulebook V1.1 Trang 17', NULL, true),
  ('RB27-Q24', 'Retry', 'medium', 'Trong quy trình Tái xuất phát (Retry), Robot Xây dựng (BR) được phép đặt lại ở những khu vực nào và với điều kiện gì?', '["Bắt buộc luôn phải đưa BR quay về Start/Retry Zone dưới Khu vực Mặt đất giống hệt như quy định đối với TR", "Đội được tự do đặt BR vào L1 Retry Zone ngay từ đầu trận đấu kể cả khi BR chưa từng di chuyển lên Tầng 1", "Đội có thể chọn đặt lại BR tại Start/Retry Zone, L1 Retry Zone hoặc bất kỳ vị trí trống nào trên L2 Shared Area", "Ở Start/Retry Zone dưới Mặt đất hoặc L1 Retry Zone trên Tầng 1, nhưng L1 Retry Zone chỉ dùng được nếu BR đã từng đi vào hoàn toàn Tầng 1 ít nhất 1 lần"]'::jsonb, 3, 'TR luôn phải được đưa về Start/Retry Zone dưới Mặt đất. BR có thể đưa về Start/Retry Zone hoặc L1 Retry Zone tùy đội chọn, với điều kiện BR phải từng đi vào hoàn toàn Tầng 1 (L1) ít nhất một lần trong trận đấu.', 'Mục 5.3.1 · Rulebook V1.1 Trang 17–18', 'images/robocon2027/fig3_labeled_areas.png', true),
  ('RB27-Q25', 'Retry', 'hard', 'Trong một lượt Tái xuất phát (Retry) thông thường theo Mục 5.3.2, các Khối Đất, Khối Trời và Mustika đang được robot giữ tại thời điểm Retry được xử lý ra sao?', '["Khối Đất hoặc Khối Trời đang giữ có thể được robot giữ lại khi xuất phát lại; riêng Mustika đang mang bắt buộc bị loại bỏ khỏi sân", "Tất cả Khối Đất, Khối Trời và Mustika đang được robot giữ đều bắt buộc phải trả về vị trí ban đầu trên sân", "Cả Khối Đất, Khối Trời lẫn Mustika đang được robot giữ đều được phép giữ nguyên trên robot để xuất phát lại", "Chỉ Khối Đất được giữ lại trên robot khi xuất phát lại; còn Khối Trời và Mustika đang mang đều bị loại bỏ khỏi sân"]'::jsonb, 0, 'Theo Mục 5.1.3 và 5.3.2, trong lượt Retry thông thường, các khối (Khối Đất hoặc Khối Trời) robot đang giữ có thể được giữ lại khi xuất phát lại; riêng Mustika đang mang bắt buộc bị loại bỏ khỏi sân (và Trụ Mustika được nạp quả mới). Ngoại lệ khi Forced Retry do vi phạm: khối vượt giới hạn mang (Mục 6.4), Khối Trời rơi/vi phạm (Mục 6.3, trừ lúc nhấc lật), hoặc khối đang đặt khi làm đổ tháp (Mục 6.6.2) sẽ bị mất hiệu lực.', 'Mục 5.1.3 & Mục 5.3.2 · Rulebook V1.1 Trang 17–18', NULL, true),
  ('RB27-Q26', 'Retry', 'hard', 'Lỗi Failure đối với Khối Đất (Earth Block) xảy ra trong tình huống nào và hậu quả xử lý ra sao?', '["Khi Khối Đất bị rơi trên đường di chuyển; robot gây ra bị phạt Forced Retry ngay lập tức và bị trừ 5 điểm Chuyển giao", "Khi Khối Đất chạm sàn ngoài Storage/Transfer/Building Spot hoặc đặt sai thứ tự tháp; khối mất hiệu lực và bị đưa ra khỏi sân, KHÔNG dẫn đến Forced Retry", "Chỉ tính lỗi Failure khi robot đã buông Khối Đất ra sàn; nếu khối chạm sàn ngoài vùng quy định nhưng vẫn đang được kẹp giữ thì không bị tính", "Khi Khối Đất chạm sàn ngoài vùng quy định hoặc đặt sai thứ tự; khối mất hiệu lực và robot phải thực hiện Forced Retry về Start/Retry Zone"]'::jsonb, 1, 'Failure xảy ra khi Khối Đất chạm sàn ngoài Storage Area, Transfer Area hoặc Building Spot (dù đã buông hay vẫn đang được giữ) hoặc đặt sai thứ tự tháp. Khối mất hiệu lực và được đưa ra khỏi sân khi an toàn, nhưng KHÔNG dẫn đến Forced Retry và điểm Chuyển giao đã trao cho khối này vẫn giữ nguyên.', 'Mục 2 (Failure) & Mục 5.1.4 · Rulebook V1.1 Trang 9, 17', NULL, true),
  ('RB27-Q27', 'Retry', 'medium', 'Khi đội đối phương được trọng tài chấp thuận Tái xuất phát (Retry), trách nhiệm của đội còn lại là gì?', '["Phải lập tức sử dụng chức năng Freeze/Resume để tạm dừng toàn bộ robot của đội mình trong suốt quá trình đối phương Retry", "Phải điều khiển robot rút ra khỏi mọi Khu vực Dùng chung cho đến khi đối phương hoàn tất đặt lại robot", "Không được cố ý cản trở quá trình tái xuất phát của đối phương và phải nỗ lực hợp lý để không làm ảnh hưởng hành động của họ", "Được phép chủ động chặn lối ra trước Start/Retry Zone của đối phương nếu robot đang hoạt động hợp lệ trên Mặt đất"]'::jsonb, 2, 'Mục 5.3.4 quy định không đội nào được cố ý cản trở quá trình Retry của đối phương và cả hai đội phải nỗ lực hợp lý tránh ảnh hưởng nhau. Lưu ý phân biệt với Mục 11.4: chức năng Freeze/Resume chỉ áp dụng cho BR và CHỈ kích hoạt khi trọng tài yêu cầu/cho phép (ví dụ khi có người vào Khu vực Dùng chung để Retry), không tự ý bấm cho toàn bộ robot.', 'Mục 5.3.4 & Mục 11.4 · Rulebook V1.1 Trang 18, 26', NULL, true),
  ('RB27-Q28', 'Retry', 'medium', 'Khi trận đấu đã bắt đầu, thành viên đội được phép chạm trực tiếp vào robot trong những trường hợp ngoại lệ nào?', '["Bất kỳ lúc nào nếu robot đứng yên tại chỗ quá 5 giây hoặc mất kết nối tay cầm điều khiển trong khu vực đội nhà", "Khi cần chỉnh lại hướng anten vô tuyến hoặc thay pin dự phòng cho robot ngay bên trong Vùng Xuất phát", "Khi Robot Xây dựng (BR) bị kẹt trên Tầng 2, thành viên đội được tự chạy lên đỡ robot xuống mà không cần báo trọng tài", "Chỉ khi thực hiện Retry được phép hoặc để nhấn nút dừng khẩn cấp khi có yêu cầu từ trọng tài hoặc vì lý do an toàn"]'::jsonb, 3, 'Theo Mục 4.2.4 và 11.19, sau khi trận đấu bắt đầu, thành viên bị nghiêm cấm chạm vào robot, sân hoặc vật thể, ngoại trừ: bấm công tắc khởi động BR khi có hiệu lệnh bắt đầu hoặc khi Retry được xác nhận, thực hiện Retry được phép, hoặc nhấn nút dừng khẩn cấp theo yêu cầu trọng tài / vì lý do an toàn.', 'Mục 4.2.4 & Mục 11.19 · Rulebook V1.1 Trang 15, 27', NULL, true),
  ('RB27-Q29', 'Vi phạm & Truất quyền', 'medium', 'Vi phạm Khu vực (Area Violation) được trọng tài đánh giá dựa trên tiêu chí hình học nào?', '["Hình chiếu thẳng đứng của bất kỳ bộ phận nào của robot (kể cả cơ cấu, tay kẹp) lấn qua ranh giới vào khu vực bị cấm", "Chỉ tính vi phạm khi bánh xe hoặc chân đế của robot tiếp xúc trực tiếp với mặt sàn bên trong khu vực bị cấm", "Chỉ tính vi phạm khi quá 50% diện tích thân chính của robot di chuyển vượt qua ranh giới khu vực bị cấm", "Chỉ áp dụng hình chiếu thẳng đứng cho phần thân khung chính, không tính phần tay kẹp hoặc cảm biến nhô ra"]'::jsonb, 0, 'Mục 4.3.3 và 6.1 quy định vi phạm khu vực được đánh giá theo hình chiếu thẳng đứng của bất kỳ bộ phận nào của robot vượt qua ranh giới vào vùng cấm. Lưu ý ngoại lệ: BR được phép chạm Ground Area khi Retry hoặc di chuyển từ Mặt đất lên L1 qua dốc/cầu thang (Mục 4.3.2), và tiếp xúc TR–BR khi chuyển giao hợp lệ nếu phần tiếp xúc nằm trong Transfer Area (Mục 4.4.3).', 'Mục 4.3.3 & Mục 6.1 · Rulebook V1.1 Trang 15, 19', 'images/robocon2027/fig3_labeled_areas.png', true),
  ('RB27-Q30', 'Vi phạm & Truất quyền', 'hard', 'Nếu trong một sự cố va chạm, có nhiều Khối Trời cùng bị đẩy rời khỏi Khu vực Dùng chung Mặt đất (Ground Shared Area) mà không được nâng/mang, trọng tài xử lý thế nào?', '["Tất cả các Khối Trời bị văng ra đều mất hiệu lực vĩnh viễn và đội gây ra bị truất quyền thi đấu ngay lập tức", "Robot gây ra bị Forced Retry; chỉ một Khối Trời mất hiệu lực (bị đưa ra khỏi sân), các khối khác được trả về vị trí trống", "Không khối nào bị mất hiệu lực, toàn bộ các Khối Trời được trọng tài đặt lại như trạng thái ban đầu", "Đội gây ra va chạm bị trừ 40 điểm trực tiếp cho mỗi Khối Trời bị đẩy rời khỏi Ground Shared Area"]'::jsonb, 1, 'Theo Mục 6.3, nếu nhiều Khối Trời cùng rời Ground Shared Area trong một sự cố không do nâng/mang, robot bị Forced Retry, chỉ MỘT khối mất hiệu lực (đưa ra khỏi sân), các khối còn lại được trả về vị trí trống.', 'Mục 6.3 · Rulebook V1.1 Trang 19', 'images/robocon2027/fig4_sky_block_layout.png', true),
  ('RB27-Q31', 'Vi phạm & Truất quyền', 'hard', 'Nếu một robot mang vượt quá số khối cho phép (TR > 3, BR > 2) hoặc mang bất kỳ khối nào cùng lúc với Mustika, hình phạt áp dụng như thế nào?', '["Đội bị truất quyền thi đấu ngay lập tức và điểm số cả trận đấu bị đưa về 0", "Robot bị Forced Retry và toàn bộ các khối đang mang trên robot đều bị hủy hiệu lực", "Robot bị Forced Retry; (các) khối nhấc sau cùng vượt giới hạn mất hiệu lực (nếu mang kèm Mustika thì khối đó mất hiệu lực và Mustika cũng bị loại khỏi sân)", "Trọng tài chỉ nhắc nhở bằng miệng và yêu cầu robot tự thả bớt khối thừa xuống sàn sân đấu"]'::jsonb, 2, 'Theo Mục 6.4, mang quá giới hạn (TR > 3, BR > 2) hoặc mang bất kỳ khối nào cùng Mustika đều bị Forced Retry: (1) nếu quá số khối, (các) khối nhấc sau cùng vượt mức mất hiệu lực và robot xuất phát lại với số khối hợp lệ; (2) nếu mang khối kèm Mustika, khối đó mất hiệu lực (Mục 6.4) ĐỒNG THỜI vì robot bị Forced Retry khi đang mang Mustika nên Mustika cũng bị loại bỏ khỏi sân và Trụ Mustika được nạp quả mới (Mục 5.1.3 & 6.2).', 'Mục 6.4, Mục 5.1.3 & Mục 6.2 · Rulebook V1.1 Trang 17, 19–20', NULL, true),
  ('RB27-Q32', 'Vi phạm & Truất quyền', 'medium', 'Tại các Khu vực Dùng chung (Ground Shared Area, L1 Shared Area, L2 Shared Area), hành vi cản trở đối phương bị xử lý như thế nào?', '["Hai robot được phép va chạm đẩy nhau thoải mái vì các Khu vực Dùng chung là vùng tranh chấp tự do của hai đội", "Chỉ bị xử phạt Forced Retry nếu va chạm gây hư hỏng kết cấu cơ khí hoặc làm gãy cảm biến của robot đối phương", "Khi có va chạm xảy ra bên trong Khu vực Dùng chung, cả hai robot có mặt tại đó đều bị Forced Retry đồng thời", "Mọi tiếp xúc vật lý hoặc hành động cản trở rõ rệt thao tác xử lý vật thể của đối phương đều bị Forced Retry đối với robot vi phạm"]'::jsonb, 3, 'Mục 6.5 quy định tại các Khu vực Dùng chung, mọi tiếp xúc vật lý hoặc hành động dẫn đến cản trở rõ rệt thao tác xử lý vật thể của đối phương là vi phạm và bị áp dụng Forced Retry lên robot vi phạm.', 'Mục 6.5 · Rulebook V1.1 Trang 20', 'images/robocon2027/fig3_labeled_areas.png', true),
  ('RB27-Q33', 'Vi phạm & Truất quyền', 'hard', 'Theo quy tắc Bảo vệ Tháp (Mục 6.6), nếu robot làm đổ tháp hoặc làm dịch chuyển bất kỳ khối nào của tháp khỏi Vị trí Xây dựng thì xử lý ra sao?', '["Robot bị Forced Retry (nếu cả 2 đội cùng chạm tháp lúc đó thì cả 2 đều retry); tháp được phục hồi như trước sự cố, riêng khối đang đặt mất hiệu lực", "Mọi Khối Đất bị rơi từ tháp xuống sàn do va chạm đều lập tức bị tính là lỗi Failure và đưa ra khỏi sân thi đấu", "Nếu xác định là va chạm vô ý trong lúc xây tháp, robot không bị Forced Retry và tháp giữ nguyên hiện trạng bị đổ", "Đội làm đổ tháp bị xử thua trận đấu ngay lập tức theo điều khoản Truất quyền thi đấu của Ban Tổ chức"]'::jsonb, 0, 'Theo Mục 6.6.1–6.6.2, làm đổ hoặc dịch chuyển tháp bị Forced Retry bất kể cố ý hay vô ý (cả 2 cùng chạm thì cả 2 cùng Retry). Tháp được phục hồi như trước sự cố; các khối rơi khỏi tháp không tính Failure/mất hiệu lực, chỉ khối đang đặt tại thời điểm sự cố mất hiệu lực. (Ngoại lệ: lật Khối Trời tại chỗ không bị coi là dịch chuyển trừ khi làm sập tháp theo Mục 6.6.4; đội tự chỉnh Khối Đất của chính mình khi chưa có khối đối phương ở trên theo Mục 3.5.5.)', 'Mục 6.6.1–6.6.2 · Rulebook V1.1 Trang 20', NULL, true),
  ('RB27-Q34', 'Vi phạm & Truất quyền', 'medium', 'Nếu một robot làm dịch chuyển quả Mustika đã được an vị trên Trụ Trung tâm, trọng tài sẽ xử lý như thế nào?', '["Quả Mustika mất hiệu lực và đội vừa làm dịch chuyển phải lấy quả mới từ Trụ Mustika", "Công bố lệnh Forced Retry đối với robot vi phạm và phục hồi lại quả Mustika trên Trụ Trung tâm", "Đội làm dịch chuyển mất toàn bộ 250 điểm Mustika dù trước đó chính đội đó đã đặt thành công", "Trận đấu tạm dừng và đội đối phương lập tức được cộng thêm 250 điểm Mustika"]'::jsonb, 1, 'Mục 6.6.3 quy định rõ nếu robot làm dịch chuyển Mustika đã được an vị trên Trụ Trung tâm, lệnh Forced Retry sẽ được công bố đối với robot đó và Mustika được phục hồi lại.', 'Mục 6.6.3 · Rulebook V1.1 Trang 20', NULL, true),
  ('RB27-Q35', 'Vi phạm & Truất quyền', 'easy', 'Khi một đội bị Truất quyền thi đấu (Disqualification) theo Mục 7, kết quả trận đấu của đội đó được xử lý thế nào?', '["Chỉ bị trừ 50% tổng số điểm hiện có trên sân khi kết thúc trận đấu", "Vẫn giữ nguyên điểm Chuyển giao và chỉ bị hủy điểm Tháp cùng điểm Mustika", "Bị truất quyền thi đấu, xử thua trận đấu và điểm số bị đưa về 0", "Bị phạt trừ 100 điểm nhưng vẫn có thể thắng nếu tổng điểm còn lại cao hơn đối phương"]'::jsonb, 2, 'Theo Mục 7, đội vi phạm các lỗi truất quyền (cố ý hư hại, vi phạm an toàn, thiếu tinh thần thể thao như cố ý làm mất hiệu lực Khối Trời, chạm không được phép) sẽ bị truất quyền thi đấu, xử thua trận đấu và điểm số đưa về 0.', 'Mục 7 & Mục 7.1–7.4 · Rulebook V1.1 Trang 21', NULL, true),
  ('RB27-Q36', 'Vi phạm & Truất quyền', 'medium', 'Hành vi đẩy, kéo lê hoặc trượt khối dọc theo sàn đến Vị trí Xây dựng (Building Spot) hoặc Khu vực Chuyển giao có được phép không?', '["Được phép đối với Khối Đất nặng 600 g, chỉ nghiêm cấm đối với Khối Trời nhẹ 220 g", "Được phép trong Khu vực Lưu trữ và trên sàn Tầng 1 nếu khoảng cách đẩy dưới 500 mm", "Được phép nếu khối được đẩy trượt hoàn toàn bằng bánh xe hoặc thanh gạt cao su mềm", "Không được phép; robot bắt buộc phải nâng và mang các khối để di chuyển chúng"]'::jsonb, 3, 'Mục 3.5.3, 4.4.1 và 8.6.4 nghiêm cấm đẩy, kéo lê hoặc trượt khối dọc sàn đến Transfer Area hoặc Building Spot (không được tính điểm). Lưu ý cập nhật V1.1 (đã bỏ Mục 6.1 No-Pushing cũ): đẩy trượt Khối Đất ra ngoài vùng quy định bị Failure (Mục 5.1.4, KHÔNG Forced Retry), còn đẩy trượt Khối Trời ra khỏi Ground Shared Area hoặc ngoài vùng quy định bị Forced Retry + mất hiệu lực (Mục 6.3).', 'Mục 3.5.3, 4.4.1, 5.1.4, 6.3 & 8.6.4 · Rulebook V1.1 Trang 12, 16, 17, 19, 23', NULL, true),
  ('RB27-Q37', 'Vi phạm & Truất quyền', 'medium', 'Robot của đội có được phép tự điều chỉnh lại vị trí các Khối Đất do chính đội mình đã đặt trên Vị trí Xây dựng không?', '["Được phép điều chỉnh lại vị trí các Khối Đất của mình trên Building Spot, với điều kiện không có khối nào của đối phương ở phía trên chúng", "Không được phép điều chỉnh lại; một khi Khối Đất đã chạm mặt sàn Building Spot thì không robot nào được phép chạm lại", "Chỉ được phép điều chỉnh lại Khối Đất nếu khối đó bị đặt lệch quá 50% diện tích ra ngoài ô vuông 500 mm × 500 mm", "Được phép tự do điều chỉnh lại Khối Đất tầng đáy của đội mình ngay cả khi đối phương đã đặt khối tầng giữa lên phía trên"]'::jsonb, 0, 'Theo Mục 3.5.5, đội đối phương bị cấm di chuyển hoặc can thiệp các Khối Đất đã đặt đúng; còn robot của chính đội đó có thể điều chỉnh lại vị trí các Khối Đất của mình trên Building Spot, với điều kiện không có khối nào của đối phương ở phía trên chúng.', 'Mục 3.5.5 · Rulebook V1.1 Trang 12', NULL, true),
  ('RB27-Q38', 'Vi phạm & Truất quyền', 'medium', 'Trong quá trình cố gắng lật Khối Trời tại chỗ trên đỉnh tháp, nếu một robot vô tình làm sập tháp thì xử lý ra sao?', '["Thao tác lật Khối Trời được miễn trừ hoàn toàn trách nhiệm nên robot không bị phạt nếu lỡ làm sập tháp", "Lệnh Forced Retry được công bố đối với robot đó và tháp được trọng tài phục hồi về trạng thái trước sự cố", "Tháp bị sập không được phục hồi lại và toàn bộ các khối rơi khỏi tháp đều tính là lỗi Failure", "Trọng tài chỉ nhắc nhở bằng miệng nếu đây là lần đầu tiên robot làm sập tháp trong trận đấu"]'::jsonb, 1, 'Mục 6.6.4 nêu rõ thao tác lật Khối Trời tại chỗ trên cùng một tháp không bị coi là làm dịch chuyển, nhưng nếu nỗ lực lật làm sập tháp thì lệnh Forced Retry sẽ được công bố và tháp được phục hồi.', 'Mục 6.6.4 · Rulebook V1.1 Trang 20', NULL, true),
  ('RB27-Q39', 'Tính điểm & Thắng thua', 'easy', 'Điểm Chuyển giao (Transfer Points) cho mỗi khối được TR đưa thành công đến Khu vực Chuyển giao là bao nhiêu?', '["10 điểm cho mỗi Khối Đất và 20 điểm cho mỗi Khối Trời đặt vào Khu vực Chuyển giao", "5 điểm cho mỗi khối, nhưng sẽ bị trừ lại nếu BR làm rơi khối đó khi xây tháp", "5 điểm cho mỗi khối (Khối Đất hoặc Khối Trời), chỉ được trao duy nhất một lần cho mỗi khối", "2 điểm cho Khối Đất và 5 điểm cho Khối Trời, tính lại mỗi lần thả vào Transfer Area"]'::jsonb, 2, 'Mỗi khối (Khối Đất hoặc Khối Trời) sau khi TR thả/nhả ra và nằm hoàn toàn bên trong ranh giới thẳng đứng của Khu vực Chuyển giao (1000 mm × 1000 mm) được thưởng ngay 5 điểm vĩnh viễn, chỉ tính duy nhất 1 lần cho mỗi khối kể cả khi sau đó BR lấy đi, Khối Đất bị Failure (Mục 5.1.4) hoặc Khối Trời bị mất hiệu lực (Mục 6.3).', 'Mục 8.1, Mục 5.1.4 & Mục 6.3 · Rulebook V1.1 Trang 17, 19, 22', NULL, true),
  ('RB27-Q40', 'Tính điểm & Thắng thua', 'medium', 'Bảng điểm đặt các khối vào Tháp trên Tầng 1 (L1) lần lượt cho Khối Đất lớp 1 (đáy), Khối Đất lớp 2 (giữa) và Khối Trời là bao nhiêu?', '["Đáy: 5 điểm; Giữa: 15 điểm; Khối Trời: 30 điểm", "Đáy: 20 điểm; Giữa: 40 điểm; Khối Trời: 80 điểm", "Đáy: 10 điểm; Giữa: 10 điểm; Khối Trời: 50 điểm", "Đáy: 10 điểm; Giữa: 20 điểm; Khối Trời: 40 điểm"]'::jsonb, 3, 'Trên Tầng 1 (L1): Khối Đất lớp 1 (đáy) = 10 điểm, Khối Đất lớp 2 (giữa) = 20 điểm, Khối Trời (lớp trên cùng) = 40 điểm. Trên Tầng 2 (L2) các mức điểm gấp đôi tương ứng là 20, 40 và 80 điểm.', 'Mục 8.2 · Rulebook V1.1 Trang 22', 'images/robocon2027/fig2_field_dimensions.png', true),
  ('RB27-Q41', 'Tính điểm & Thắng thua', 'medium', 'Một Tháp Hoàn chỉnh được một đội tự đặt cả 2 Khối Đất và 1 Khối Trời trên Tầng 2 (L2) mang lại tổng cộng bao nhiêu điểm đặt tháp (không tính điểm Chuyển giao)?', '["140 điểm (20 + 40 + 80)", "70 điểm (10 + 20 + 40)", "120 điểm (20 + 40 + 60)", "155 điểm (bao gồm điểm thưởng hoàn thành tháp trên L2)"]'::jsonb, 0, 'Trên Tầng 2 (L2): Khối Đất đáy (20) + Khối Đất giữa (40) + Khối Trời (80) = 140 điểm thành phần tháp (nếu cộng cả 15 điểm Chuyển giao cho 3 khối sẽ là 155 điểm, nhưng riêng điểm đặt tháp là 140 điểm).', 'Mục 8.2 · Rulebook V1.1 Trang 22', 'images/robocon2027/fig2_field_dimensions.png', true),
  ('RB27-Q42', 'Tính điểm & Thắng thua', 'easy', 'Đặt thành công Mustika an vị trên Trụ Trung tâm (Tầng 2) khi đã đạt Điều kiện Thánh địa mang lại bao nhiêu điểm?', '["200 điểm", "250 điểm", "300 điểm", "150 điểm"]'::jsonb, 1, 'Theo Mục 8.5.1–8.5.3 và 9.2.3, đặt thành công quả Mustika hợp lệ đầu tiên an vị ổn định trên Trụ Trung tâm (L2) khi đã hoàn thành Sanctuary Mandate mang lại 250 điểm.', 'Mục 8.5.1–8.5.3 · Rulebook V1.1 Trang 23', NULL, true),
  ('RB27-Q43', 'Tính điểm & Thắng thua', 'hard', 'Trên Khu vực Dùng chung L2, Đội Đỏ đặt Khối Đất thứ nhất (đáy), Đội Xanh xếp Khối Đất thứ hai (giữa), rồi Đội Xanh đặt tiếp Khối Trời ngửa mặt Xanh, sau đó Đội Đỏ lật mặt Khối Trời thành mặt Đỏ trước khi hết giờ. Điểm đặt tháp của hai đội là bao nhiêu?', '["Đội Đỏ được toàn bộ 140 điểm vì đang sở hữu Khối Trời ở đỉnh tháp", "Đội Xanh được 120 điểm (40 + 80); Đội Đỏ được 20 điểm", "Đội Đỏ được 100 điểm (20 + 80); Đội Xanh được 40 điểm", "Cả hai đội đều nhận 0 điểm vì đây là tháp đa đội không hợp lệ"]'::jsonb, 2, 'Khối Đất khóa điểm vĩnh viễn cho đội đã đặt nó (Đỏ đặt đáy L2 = 20 điểm, Xanh đặt giữa L2 = 40 điểm). Khối Trời tính điểm theo màu hướng lên cuối trận (Đỏ lật mặt Đỏ = 80 điểm). Tổng điểm đặt tháp: Đỏ = 20 + 80 = 100 điểm, Xanh = 40 điểm.', 'Mục 8.3 & Mục 8.4 · Rulebook V1.1 Trang 22–23', 'images/robocon2027/fig3_labeled_areas.png', true),
  ('RB27-Q44', 'Tính điểm & Thắng thua', 'hard', 'Nếu một Khối Trời đã đặt đúng sau đó bị xoay khiến tại thời điểm kết thúc trận đấu không có màu của đội nào hướng lên trên, điểm của Khối Trời đó được xử lý thế nào?', '["Không đội nào được tính điểm cho Khối Trời đó (0 điểm)", "Điểm số của Khối Trời được chia đều 50/50 cho cả Đội Đỏ và Đội Xanh", "Khối Trời đó bị coi là lỗi đặt sai và làm mất hiệu lực cả tháp bên dưới", "Điểm số vẫn thuộc về đội có màu hướng lên trên gần nhất trước đó"]'::jsonb, 3, 'Theo Mục 3.5.6, nếu một Khối Trời đã đặt đúng sau đó bị xoay khiến không có màu của đội nào hướng lên trên, điểm số vẫn thuộc về đội có màu hướng lên trên gần nhất trước đó.', 'Mục 3.5.6 · Rulebook V1.1 Trang 12–13', NULL, true),
  ('RB27-Q45', 'Tính điểm & Thắng thua', 'medium', 'Tại thời điểm còi kết thúc trận đấu 3 phút vang lên, nếu một khối hoặc Mustika vẫn đang bị robot chạm vào, kẹp giữ hoặc nâng đỡ thì được tính điểm thế nào?', '["Vật thể đó không được tính điểm (nhận 0 điểm cho nhiệm vụ tương ứng)", "Vẫn được tính đủ điểm nếu robot đã dừng chuyển động hoàn toàn khi còi vang lên", "Chỉ được tính 50% điểm số của vật thể đó khi tổng kết biên bản trận đấu", "Robot bị phạt Forced Retry ngay sau khi hết giờ và đội bị trừ 10 điểm"]'::jsonb, 0, 'Mục 4.6.3, 8.6.1 và 9.4.2 quy định rõ: bất kỳ vật thể nào vẫn đang bị robot chạm vào, kẹp giữ hoặc chịu sự nâng đỡ vật lý khi còi báo kết thúc 3 phút vang lên sẽ nhận 0 điểm (bị loại khỏi tổng điểm cuối cùng).', 'Mục 4.6.3, Mục 8.6.1 & Mục 9.4.2 · Rulebook V1.1 Trang 16, 23, 25', NULL, true),
  ('RB27-Q46', 'Tính điểm & Thắng thua', 'hard', 'Khi hai đội bằng Tổng Điểm sau 3 phút thi đấu, thứ tự ưu tiên giảm dần của các tiêu chí phân định thắng thua (Tie-break) là gì?', '["Tổng số khối trên L2 → Đội đặt được Mustika → Số Khối Trời ngửa màu mình → Tổng số khối trên L1 → Bốc thăm", "Đội đặt được Mustika → Số Khối Trời ngửa màu mình nhiều hơn → Tổng số khối đặt đúng trên L2 → Tổng số khối đặt đúng trên L1 → Ban giám khảo đánh giá", "Số lần Retry ít hơn → Đội đặt được Mustika → Số Khối Trời ngửa màu mình → Tổng số khối đặt đúng trên L1 → Ban giám khảo đánh giá", "Đội có tổng trọng lượng hai robot nhẹ hơn → Đội đặt được Mustika → Tổng số khối đặt đúng trên L2 → Tổng số khối đặt đúng trên L1"]'::jsonb, 1, 'Mục 9.3 quy định thứ tự tie-break giảm dần: (1) Đội đặt thành công Mustika trên Trụ Trung tâm → (2) Số Khối Trời ngửa màu mình nhiều hơn trên toàn sân → (3) Tổng số khối đặt đúng trên L2 nhiều hơn → (4) Tổng số khối đặt đúng trên L1 nhiều hơn → (5) Đánh giá cuối cùng của Ban giám khảo về kỹ thuật & tinh thần thể thao.', 'Mục 9.3.1–9.3.5 · Rulebook V1.1 Trang 24', NULL, true),
  ('RB27-Q47', 'Tính điểm & Thắng thua', 'medium', 'Khi có sự khác biệt giữa Phụ lục (Appendix V1.1) và Sách Luật chính thức (Rulebook V1.1), tài liệu nào có giá trị ưu tiên áp dụng theo Mục 1.3 Phụ lục V1.1?', '["Phụ lục (Appendix V1.1) luôn có giá trị ưu tiên cao hơn vì được phát hành riêng và có bản vẽ chi tiết hơn", "Trọng tài chính của từng trận đấu có toàn quyền tự chọn áp dụng tài liệu nào theo tình huống thực tế", "Sách Luật chính thức (Rulebook V1.1) có giá trị ưu tiên áp dụng, trừ khi Ban Tổ chức có thông báo khác", "Hai tài liệu tự động vô hiệu hóa điều khoản mâu thuẫn và quay lại áp dụng quy định của bản Rulebook V1.0"]'::jsonb, 2, 'Theo Mục 1.3 của Appendix V1.1 (Trang 2), nếu có bất kỳ sự khác biệt nào giữa Phụ lục và Sách Luật (Rulebook V1.1), Sách Luật luôn có giá trị ưu tiên áp dụng trừ khi Ban Tổ chức thông báo khác. (Lưu ý: Mục 9.4.3 cũ về ký biên bản ở bản V1.0 đã được xóa trong bản V1.1.)', 'Appendix V1.1 Mục 1.3 & Rulebook V1.1 Mục 13.6 · Trang 2, 29', NULL, true),
  ('RB27-Q48', 'Đội tuyển, Robot & An toàn', 'easy', 'Thành phần nhân sự chính thức và đội hỗ trợ kỹ thuật (Pit Crew) của mỗi đội tuyển ABU Robocon 2027 được quy định như thế nào?', '["Chính xác 4 sinh viên + 1 giảng viên hướng dẫn, và tối đa 2 sinh viên Pit Crew cùng trường (cho phép học viên cao học làm Pit Crew)", "Chính xác 3 sinh viên + 1 giảng viên hướng dẫn, không được đăng ký thêm Pit Crew vào khu vực chuẩn bị sân", "Tối đa 3 sinh viên chính thức + 2 giảng viên hướng dẫn, và tối đa 4 sinh viên Pit Crew hỗ trợ trong suốt trận đấu", "Chính xác 3 sinh viên + 1 giảng viên hướng dẫn, và tối đa 3 sinh viên Pit Crew cùng trường (chỉ bậc đại học/cao đẳng, cấm sau đại học)"]'::jsonb, 3, 'Mỗi đội gồm chính xác 3 sinh viên và 1 người hướng dẫn (giảng viên) cùng cơ sở giáo dục, cộng thêm tối đa 3 sinh viên Pit Crew (được hỗ trợ setup nhưng trong trận phải ở lại Pit Area). Sinh viên sau đại học (cao học/nghiên cứu sinh) bị nghiêm cấm tuyệt đối tham gia ở các vai trò này.', 'Mục 10.2–10.4 & Mục 4.1.6 · Rulebook V1.1 Trang 14, 25', NULL, true),
  ('RB27-Q49', 'Đội tuyển, Robot & An toàn', 'medium', 'Robot Xây dựng (BR) bắt buộc phải vận hành theo chế độ nào và phải trang bị chức năng điều khiển từ xa nào?', '["BR tự động hoàn toàn và bắt buộc có chức năng Freeze/Resume điều khiển từ xa để tạm dừng/chạy lại theo lệnh trọng tài", "BR có thể điều khiển bằng tay ở Tầng 1 và chỉ bắt buộc chuyển sang tự động hoàn toàn khi di chuyển lên Tầng 2", "BR tự động hoàn toàn và bị nghiêm cấm trang bị mọi loại tín hiệu điều khiển từ xa, kể cả chức năng Freeze/Resume", "BR tự động hoàn toàn trong lúc xây tháp, nhưng được phép điều khiển thủ công khi đặt Mustika lên Trụ Trung tâm"]'::jsonb, 0, 'Theo Mục 11.3–11.4, BR bắt buộc phải là robot tự động hoàn toàn không can thiệp thủ công, nhưng phải có chức năng Đóng băng/Tiếp tục (Freeze/Resume) điều khiển từ xa để tạm dừng hoặc chạy lại khi có chỉ dẫn hoặc cho phép của trọng tài (dùng Freeze/Resume không bị coi là vi phạm giao tiếp).', 'Mục 11.3–11.4 · Rulebook V1.1 Trang 26', NULL, true),
  ('RB27-Q50', 'Đội tuyển, Robot & An toàn', 'medium', 'Kích thước ban đầu tối đa và kích thước giương/mở rộng tối đa trong trận đấu của TR và BR là bao nhiêu?', '["Ban đầu: 800 × 800 × 800 mm; Khi mở rộng tối đa: 1500 × 1200 × 1500 mm (Dài × Rộng × Cao)", "Ban đầu: 700 × 700 × 700 mm; Khi mở rộng tối đa: 1400 × 1000 × 1200 mm (Dài × Rộng × Cao)", "Ban đầu: 700 × 700 × 1000 mm; Khi mở rộng tối đa: 1200 × 1200 × 1500 mm (Dài × Rộng × Cao)", "Ban đầu: 700 × 700 × 700 mm; Khi mở rộng tối đa chỉ giới hạn 1400 × 1000 mm mặt bằng, không giới hạn chiều cao"]'::jsonb, 1, 'Cả TR và BR đều phải nằm gọn hoàn toàn trong giới hạn 700 × 700 × 700 mm trước khi trận đấu bắt đầu, và khi giương/mở rộng tối đa trong trận không được vượt quá 1400 × 1000 × 1200 mm (Dài × Rộng × Cao).', 'Mục 11.5–11.7 · Rulebook V1.1 Trang 26', NULL, true),
  ('RB27-Q51', 'Đội tuyển, Robot & An toàn', 'medium', 'Theo Luật V1.1 (Mục 11.8), giới hạn tổng trọng lượng của cả hai robot (TR và BR) khi thi đấu là bao nhiêu?', '["Tổng trọng lượng cả hai robot không quá 60 kg (không tính trọng lượng pin và tay cầm điều khiển)", "Mỗi robot riêng lẻ không quá 50 kg, không giới hạn tổng trọng lượng cả hai robot", "Tổng trọng lượng cả hai robot không quá 60 kg (bao gồm pin, thiết bị điều khiển tay và dây cáp dùng trong trận; trừ thiết bị setup/retry)", "Tổng trọng lượng cả hai robot không quá 50 kg (bao gồm cả laptop cài đặt và thùng vận chuyển)"]'::jsonb, 2, 'Bản Luật V1.1 (Mục 11.8) đã bỏ giới hạn 50 kg từng robot của V1.0 và quy định tổng trọng lượng cả hai robot (TR và BR), bao gồm pin, thiết bị điều khiển bằng tay và dây cáp dùng trong trận, không được vượt quá 60 kg. Các thiết bị chỉ dùng để setup, kích hoạt và retry được miễn trừ.', 'Mục 11.8 · Rulebook V1.1 Trang 26', NULL, true),
  ('RB27-Q52', 'Đội tuyển, Robot & An toàn', 'hard', 'Trong quá trình thi đấu, quy định về giao tiếp và truyền thông tin giữa Robot Vận chuyển (TR) và Robot Xây dựng (BR) là gì?', '["TR được phép gửi tín hiệu kích hoạt không dây sang BR sau khi đã đặt xong Khối Đất vào Khu vực Chuyển giao", "TR và BR được phép trao đổi tọa độ vị trí qua Bluetooth hoặc Wi-Fi, miễn không truyền dữ liệu hình ảnh camera", "Cấm giao tiếp qua sóng vô tuyến RF, nhưng TR và BR được phép truyền tín hiệu đồng bộ qua tia hồng ngoại hoặc laser", "Nghiêm cấm tuyệt đối TR và BR giao tiếp với nhau; chỉ công tắc khởi động và chức năng Freeze/Resume được truyền tới BR"]'::jsonb, 3, 'Mục 11.11 nghiêm cấm tuyệt đối TR và BR truyền thông/giao tiếp với nhau trong quá trình thi đấu. BR chỉ có thể tự động quan sát môi trường bằng cảm biến trên thân; không thông tin nào được truyền tới BR ngoại trừ công tắc khởi động và chức năng Freeze/Resume.', 'Mục 11.11 & Mục 11.19 · Rulebook V1.1 Trang 26–27', NULL, true),
  ('RB27-Q53', 'Đội tuyển, Robot & An toàn', 'medium', 'Giới hạn điện áp danh định của pin và điện áp thực tế tối đa trong các mạch động lực/mạch nguồn của robot là bao nhiêu?', '["Pin danh định (kể cả khi nối tiếp) không quá 24V; điện áp thực tế tối đa trong mạch động lực không quá 42V", "Pin danh định (kể cả khi nối tiếp) không quá 36V; điện áp thực tế tối đa trong mạch động lực không quá 48V", "Pin danh định không quá 24V và điện áp tối đa trong mọi mạch động lực cũng không được vượt quá 24V", "Pin danh định không quá 12V mỗi khối (nối tiếp tối đa 24V); điện áp mạch động lực không quá 36V"]'::jsonb, 0, 'Theo Mục 11.13–11.14, điện áp danh định của bất kỳ pin nào (và tổng khi nối tiếp) không vượt quá 24V; điện áp thực tế tối đa trong các mạch động lực/mạch nguồn (kể cả khi có nhiều mạch cách ly riêng biệt) không vượt quá 42V.', 'Mục 11.13–11.14 · Rulebook V1.1 Trang 27', NULL, true),
  ('RB27-Q54', 'Đội tuyển, Robot & An toàn', 'medium', 'Quy định về nút dừng khẩn cấp ''STOP'' trên cả Robot Vận chuyển (TR) và Robot Xây dựng (BR) như thế nào?', '["Chỉ cần trang bị nút dừng khẩn cấp không dây qua sóng RF để trọng tài và đội viên kích hoạt từ ngoài biên sân", "Cả TR và BR bắt buộc phải có nút STOP màu đỏ vật lý nối dây trực tiếp, hiển thị rõ ràng và dễ tiếp cận; nút từ xa không được phép thay thế", "Chỉ TR điều khiển bằng tay mới bắt buộc có nút STOP vật lý bên ngoài; BR tự động chỉ cần công tắc nguồn chính", "Nút STOP vật lý được phép lắp ẩn bên trong khoang thân robot dưới nắp che để tránh bị va chạm ngoài ý muốn"]'::jsonb, 1, 'Mục 12.2 quy định cả TR và BR phải được trang bị nút dừng khẩn cấp ''STOP'' màu đỏ đặt ở vị trí hiển thị rõ ràng và dễ tiếp cận. Nút dừng khẩn cấp bắt buộc phải là nút vật lý nối dây trực tiếp trên robot; nút dừng khẩn cấp từ xa không được phép chấp nhận/thay thế.', 'Mục 12.2 · Rulebook V1.1 Trang 28', NULL, true),
  ('RB27-Q55', 'Đội tuyển, Robot & An toàn', 'easy', 'Theo quy định an toàn trong thiết kế robot (Mục 12.6), các đội có được phép sử dụng cơ cấu bay hoặc drone để vận chuyển khối hay leo tầng không?', '["Được phép dùng cơ cấu bay hoặc drone cho TR ở Khu vực Mặt đất miễn không bay cao quá 1200 mm", "Được phép dùng drone cỡ nhỏ cho BR để bay từ Tầng 1 lên Tầng 2 sau khi đã bỏ cầu thang L2", "Nghiêm cấm tuyệt đối việc sử dụng các cơ cấu bay hoặc drone trong thiết kế robot", "Được phép sử dụng cơ cấu bay hỗ trợ lấy Mustika nếu tổng trọng lượng cả robot vẫn dưới 50 kg"]'::jsonb, 2, 'Mục 12.6 quy định nghiêm cấm tuyệt đối việc sử dụng các cơ cấu bay hoặc drone trong thiết kế robot do lo ngại về an toàn và xung đột với cơ chế thi đấu chung.', 'Mục 12.6 · Rulebook V1.1 Trang 28', NULL, true),
  ('RB27-Q56', 'Sân & Cấu kiện', 'hard', 'Theo Phụ lục V1.1 (Appendix), hàng rào viền Tầng 1 (L1 Perimeter Barrier) dày bao nhiêu và kích thước lòng sàn thực tế bên trong Tầng 1 là bao nhiêu?', '["Hàng rào dày 50 mm; lòng sàn thực tế Tầng 1 là 5900 mm × 5900 mm", "Hàng rào dày 30 mm đặt bên trong khung 6000 × 6000 mm; lòng sàn thực tế Tầng 1 là 5940 mm × 5940 mm", "Hàng rào dày 30 mm đặt ngoài khung 6000 × 6000 mm; lòng sàn thực tế Tầng 1 vẫn là 6000 mm × 6000 mm", "Hàng rào dày 20 mm đặt bên trong khung 6000 × 6000 mm; lòng sàn thực tế Tầng 1 là 5960 mm × 5960 mm"]'::jsonb, 1, 'Theo Appendix V1.1 (Mục 3.3 & 3.6), kích thước 6000 × 6000 mm của Tầng 1 đo đến mặt ngoài hàng rào viền. Vì hàng rào dày 30 mm đặt bên trong mép Tầng 1 nên lòng sàn thực tế là 5940 × 5940 mm; các ô Building Spot và L1 Retry Zone đặt sát mặt trong hàng rào này.', 'Appendix V1.1 Mục 3.3 & Mục 3.6 · Trang 6, 9', 'images/robocon2027/fig6_appendix_level1.png', true),
  ('RB27-Q57', 'Sân & Cấu kiện', 'medium', 'Cầu thang nối Khu vực Mặt đất lên Tầng 1 có kích thước mỗi bậc và đường dốc (Ramp) bên cạnh có chiều dài bao nhiêu?', '["Mỗi bậc 250 mm (dài) × 1000 mm (rộng) × 150 mm (cao); đường dốc dài 3000 mm", "Mỗi bậc 300 mm (dài) × 800 mm (rộng) × 200 mm (cao); đường dốc dài 3500 mm", "Mỗi bậc 300 mm (dài) × 1000 mm (rộng) × 150 mm (cao); đường dốc dài 3500 mm", "Mỗi bậc 350 mm (dài) × 1000 mm (rộng) × 150 mm (cao); đường dốc dài 4000 mm"]'::jsonb, 2, 'Theo Rulebook V1.1 (Mục 2 - Level 1) và Appendix V1.1 (Hình 3.7–3.8), cầu thang lên Tầng 1 gồm các bậc kích thước 300 mm (dài) × 1000 mm (rộng) × 150 mm (cao) nối vào Transfer Area 1000 × 1000 mm; đường dốc (Ramp) dài 3500 mm.', 'Mục 2 (Level 1) · Rulebook V1.1 Trang 9 & Appendix Trang 8', 'images/robocon2027/fig8_appendix_sideviews.png', true),
  ('RB27-Q58', 'Sân & Cấu kiện', 'medium', 'Theo Luật V1.1 và Phụ lục V1.1, quy cách bề mặt và màu sắc của Khối Đất (Earth Block) và Khối Trời (Sky Block) là gì?', '["Hộp carton sóng 3 lớp giữ nguyên màu gốc sản xuất (không dán sticker, bỏ móc/ngàm gia cố ở Khối Trời); màu Khối Trời khác nhẹ so với Khối Đất", "Hộp gỗ ép dán decal màu đỏ/xanh kín cả 6 mặt và gắn sẵn ngàm nhựa gia cố ở 4 góc Khối Trời", "Hộp nhựa ABS đúc nguyên khối có dán sticker phản quang trên mặt trên để cảm biến dễ nhận diện", "Hộp carton 5 lớp sơn phủ dầu màu đỏ/xanh đồng nhất tuyệt đối giữa Khối Đất và Khối Trời"]'::jsonb, 0, 'Bản V1.1 sửa quy cách Khối Đất và Khối Trời thành hộp carton sóng 3 lớp dùng màu gốc của nhà sản xuất (bỏ dán sticker 6 mặt và bỏ ngàm/móc gia cố của V1.0). Phụ lục V1.1 lưu ý màu Khối Trời khác nhẹ so với màu Khối Đất.', 'Mục 2, Mục 14 · Rulebook V1.1 Trang 8, 31 & Appendix Trang 3, 10', 'images/robocon2027/fig5_appendix_objects.png', true),
  ('RB27-Q59', 'Đội tuyển, Robot & An toàn', 'medium', 'Các chuẩn giao tiếp vô tuyến nào được phép sử dụng cho điều khiển tay TR, công tắc khởi động BR và chức năng Freeze/Resume theo Mục 11.9 V1.1?', '["Wi-Fi (IEEE 802.11), LoRa 433 MHz và Bluetooth", "Chỉ cho phép dùng Bluetooth và sóng RF 2.4 GHz tự chế, cấm Wi-Fi", "Wi-Fi (IEEE 802.11), Zigbee (IEEE 802.15.4) và Bluetooth", "Mọi tần số vô tuyến công nghiệp miễn dưới 500 mW công suất phát"]'::jsonb, 2, 'Mục 11.9 bản V1.1 quy định chỉ được phép sử dụng Wi-Fi (IEEE 802.11), Zigbee (chuẩn chính xác IEEE 802.15.4) và Bluetooth cho điều khiển tay TR, công tắc khởi động BR và chức năng Freeze/Resume.', 'Mục 11.9 · Rulebook V1.1 Trang 26', NULL, true),
  ('RB27-Q60', 'Đội tuyển, Robot & An toàn', 'hard', 'Áp suất khí nén tối đa cho phép trên robot (Mục 11.15) và kích thước, trọng lượng tối đa của thùng vận chuyển robot (Mục 11.17) là bao nhiêu?', '["Khí nén tối đa 800 kPa; thùng vận chuyển tối đa 1600 × 900 × 1000 mm, nặng tối đa 200 kg", "Khí nén tối đa 600 kPa; thùng vận chuyển tối đa 1500 × 800 × 900 mm (Dài × Rộng × Cao), trọng lượng cả bì tối đa 180 kg", "Khí nén tối đa 400 kPa; thùng vận chuyển tối đa 1400 × 1000 × 1200 mm, nặng tối đa 150 kg", "Khí nén tối đa 600 kPa; mỗi đội được mang 2 thùng vận chuyển riêng cho TR và BR, mỗi thùng tối đa 100 kg"]'::jsonb, 1, 'Mục 11.15 giới hạn áp suất hệ thống khí nén tối đa 600 kPa. Mục 11.17 quy định mỗi đội chỉ được chuẩn bị tối đa 1 thùng vận chuyển kích thước tối đa 1500 × 800 × 900 mm (Dài × Rộng × Cao) với tổng trọng lượng cả bì không quá 180 kg.', 'Mục 11.15 & Mục 11.17 · Rulebook V1.1 Trang 27', NULL, true)
ON CONFLICT (code) DO UPDATE SET
  category = EXCLUDED.category,
  difficulty = EXCLUDED.difficulty,
  question_text = EXCLUDED.question_text,
  options = EXCLUDED.options,
  correct_index = EXCLUDED.correct_index,
  explanation = EXCLUDED.explanation,
  rule_reference = EXCLUDED.rule_reference,
  image_url = EXCLUDED.image_url,
  is_active = EXCLUDED.is_active,
  updated_at = now();

-- ==========================================================
-- 2. BẢNG BÁO CÁO CÂU HỎI SAI & PHẢN HỒI CỦA ADMIN
-- ==========================================================
CREATE TABLE IF NOT EXISTS public.robocon_quiz_question_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid REFERENCES public.robocon_quiz_questions(id) ON DELETE SET NULL,
  question_code text NOT NULL DEFAULT '',
  attempt_id uuid REFERENCES public.robocon_quiz_attempts(id) ON DELETE SET NULL,
  round_id uuid REFERENCES public.robocon_quiz_rounds(id) ON DELETE SET NULL,
  reporter_mssv text NOT NULL REFERENCES public.students(mssv) ON DELETE CASCADE,
  reporter_name text NOT NULL DEFAULT '',
  category_tag text NOT NULL DEFAULT 'Mâu thuẫn luật',
  reason text NOT NULL CHECK (char_length(trim(reason)) >= 5),
  question_snapshot text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'replied', 'resolved', 'dismissed')),
  admin_reply text NOT NULL DEFAULT '',
  replied_by text NOT NULL DEFAULT '',
  replied_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_robocon_quiz_reports_status_created
  ON public.robocon_quiz_question_reports (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_robocon_quiz_reports_reporter
  ON public.robocon_quiz_question_reports (reporter_mssv, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_robocon_quiz_reports_qcode
  ON public.robocon_quiz_question_reports (question_code);

ALTER TABLE public.robocon_quiz_question_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "robocon_quiz_reports_select_own_or_admin" ON public.robocon_quiz_question_reports;
CREATE POLICY "robocon_quiz_reports_select_own_or_admin"
  ON public.robocon_quiz_question_reports
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR reporter_mssv = (SELECT p.mssv FROM public.profiles p WHERE p.user_id = auth.uid())
  );

REVOKE ALL ON TABLE public.robocon_quiz_question_reports FROM public, anon;
GRANT SELECT ON TABLE public.robocon_quiz_question_reports TO authenticated;
GRANT ALL ON TABLE public.robocon_quiz_question_reports TO service_role;

-- ==========================================================
-- 3. RPC: NGƯỜI LÀM BÀI BÁO CÁO CÂU SAI
-- ==========================================================
CREATE OR REPLACE FUNCTION public.student_report_quiz_question(
  p_question_id uuid DEFAULT NULL,
  p_question_code text DEFAULT '',
  p_reason text DEFAULT '',
  p_category_tag text DEFAULT 'Mâu thuẫn luật',
  p_attempt_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_mssv text;
  v_name text;
  v_reason text := trim(coalesce(p_reason, ''));
  v_tag text := trim(coalesce(p_category_tag, 'Mâu thuẫn luật'));
  v_qid uuid := p_question_id;
  v_qcode text := trim(coalesce(p_question_code, ''));
  v_qtext text := '';
  v_round_id uuid := NULL;
  v_report_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Bạn chưa đăng nhập.');
  END IF;

  SELECT p.mssv, coalesce(s.full_name, p.mssv)
  INTO v_mssv, v_name
  FROM public.profiles p
  LEFT JOIN public.students s ON s.mssv = p.mssv
  WHERE p.user_id = v_uid;

  IF v_mssv IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy hồ sơ thành viên.');
  END IF;

  IF char_length(v_reason) < 5 THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Vui lòng nhập lý do chi tiết ít nhất 5 ký tự.');
  END IF;

  IF char_length(v_reason) > 1500 THEN
    v_reason := left(v_reason, 1500);
  END IF;

  IF v_tag = '' THEN
    v_tag := 'Mâu thuẫn luật';
  END IF;

  IF v_qid IS NOT NULL THEN
    SELECT id, code, question_text INTO v_qid, v_qcode, v_qtext
    FROM public.robocon_quiz_questions
    WHERE id = v_qid;
  ELSIF v_qcode <> '' THEN
    SELECT id, code, question_text INTO v_qid, v_qcode, v_qtext
    FROM public.robocon_quiz_questions
    WHERE code = v_qcode;
  END IF;

  IF p_attempt_id IS NOT NULL THEN
    SELECT round_id INTO v_round_id
    FROM public.robocon_quiz_attempts
    WHERE id = p_attempt_id AND (mssv = v_mssv OR public.is_admin());
  END IF;

  INSERT INTO public.robocon_quiz_question_reports (
    question_id, question_code, attempt_id, round_id,
    reporter_mssv, reporter_name, category_tag, reason, question_snapshot, status
  ) VALUES (
    v_qid,
    coalesce(nullif(v_qcode, ''), 'UNKNOWN'),
    p_attempt_id,
    v_round_id,
    v_mssv,
    coalesce(v_name, v_mssv),
    v_tag,
    v_reason,
    coalesce(v_qtext, ''),
    'open'
  )
  RETURNING id INTO v_report_id;

  RETURN jsonb_build_object(
    'ok', true,
    'report_id', v_report_id,
    'status', 'open',
    'message', 'Đã gửi báo cáo câu hỏi tới Admin. Cảm ơn bạn đã góp ý!'
  );
END;
$$;

-- ==========================================================
-- 4. RPC: NGƯỜI LÀM BÀI XEM CÁC BÁO CÁO & PHẢN HỒI CỦA MÌNH
-- ==========================================================
CREATE OR REPLACE FUNCTION public.student_get_my_quiz_reports()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_mssv text;
  v_reports jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Bạn chưa đăng nhập.');
  END IF;

  SELECT p.mssv INTO v_mssv FROM public.profiles p WHERE p.user_id = v_uid;
  IF v_mssv IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy hồ sơ thành viên.');
  END IF;

  SELECT coalesce(jsonb_agg(
    jsonb_build_object(
      'id', r.id,
      'question_id', r.question_id,
      'question_code', r.question_code,
      'category_tag', r.category_tag,
      'reason', r.reason,
      'question_snapshot', coalesce(nullif(r.question_snapshot, ''), q.question_text, ''),
      'status', r.status,
      'admin_reply', r.admin_reply,
      'replied_by', r.replied_by,
      'replied_at', r.replied_at,
      'created_at', r.created_at
    ) ORDER BY r.created_at DESC
  ), '[]'::jsonb)
  INTO v_reports
  FROM public.robocon_quiz_question_reports r
  LEFT JOIN public.robocon_quiz_questions q ON q.id = r.question_id
  WHERE r.reporter_mssv = v_mssv;

  RETURN jsonb_build_object('ok', true, 'reports', v_reports);
END;
$$;

-- ==========================================================
-- 5. RPC: ADMIN XEM DANH SÁCH BÁO CÁO CÂU SAI
-- ==========================================================
CREATE OR REPLACE FUNCTION public.admin_get_quiz_reports(
  p_status text DEFAULT 'all'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_reports jsonb;
  v_open int := 0;
  v_replied int := 0;
  v_resolved int := 0;
  v_dismissed int := 0;
  v_total int := 0;
BEGIN
  IF NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền xem danh sách báo cáo.');
  END IF;

  SELECT
    count(*),
    count(*) FILTER (WHERE status = 'open'),
    count(*) FILTER (WHERE status = 'replied'),
    count(*) FILTER (WHERE status = 'resolved'),
    count(*) FILTER (WHERE status = 'dismissed')
  INTO v_total, v_open, v_replied, v_resolved, v_dismissed
  FROM public.robocon_quiz_question_reports;

  SELECT coalesce(jsonb_agg(
    jsonb_build_object(
      'id', r.id,
      'question_id', r.question_id,
      'question_code', r.question_code,
      'attempt_id', r.attempt_id,
      'round_id', r.round_id,
      'reporter_mssv', r.reporter_mssv,
      'reporter_name', r.reporter_name,
      'category_tag', r.category_tag,
      'reason', r.reason,
      'question_snapshot', r.question_snapshot,
      'status', r.status,
      'admin_reply', r.admin_reply,
      'replied_by', r.replied_by,
      'replied_at', r.replied_at,
      'created_at', r.created_at,
      'question', CASE WHEN q.id IS NOT NULL THEN jsonb_build_object(
        'id', q.id,
        'code', q.code,
        'category', q.category,
        'difficulty', q.difficulty,
        'question_text', q.question_text,
        'options', q.options,
        'correct_index', q.correct_index,
        'explanation', q.explanation,
        'rule_reference', q.rule_reference,
        'is_active', q.is_active
      ) ELSE NULL END
    ) ORDER BY (CASE WHEN r.status = 'open' THEN 0 ELSE 1 END), r.created_at DESC
  ), '[]'::jsonb)
  INTO v_reports
  FROM public.robocon_quiz_question_reports r
  LEFT JOIN public.robocon_quiz_questions q ON q.id = r.question_id
  WHERE (coalesce(nullif(trim(p_status), ''), 'all') = 'all' OR r.status = trim(p_status));

  RETURN jsonb_build_object(
    'ok', true,
    'counts', jsonb_build_object(
      'total', v_total,
      'open', v_open,
      'replied', v_replied,
      'resolved', v_resolved,
      'dismissed', v_dismissed
    ),
    'reports', v_reports
  );
END;
$$;

-- ==========================================================
-- 6. RPC: ADMIN PHẢN HỒI & CẬP NHẬT TRẠNG THÁI BÁO CÁO
-- ==========================================================
CREATE OR REPLACE FUNCTION public.admin_reply_quiz_report(
  p_report_id uuid,
  p_reply text,
  p_status text DEFAULT 'replied'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_admin_name text := 'Admin';
  v_reply text := trim(coalesce(p_reply, ''));
  v_status text := trim(coalesce(p_status, 'replied'));
  v_updated public.robocon_quiz_question_reports%rowtype;
BEGIN
  IF NOT public.is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Chỉ Admin mới có quyền phản hồi báo cáo.');
  END IF;

  IF v_status NOT IN ('open', 'replied', 'resolved', 'dismissed') THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Trạng thái không hợp lệ.');
  END IF;

  IF char_length(v_reply) > 2000 THEN
    v_reply := left(v_reply, 2000);
  END IF;

  SELECT coalesce(s.full_name, p.mssv, 'Admin')
  INTO v_admin_name
  FROM public.profiles p
  LEFT JOIN public.students s ON s.mssv = p.mssv
  WHERE p.user_id = v_uid;

  UPDATE public.robocon_quiz_question_reports
  SET
    admin_reply = v_reply,
    status = v_status,
    replied_by = coalesce(v_admin_name, 'Admin'),
    replied_at = now(),
    updated_at = now()
  WHERE id = p_report_id
  RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Không tìm thấy báo cáo cần phản hồi.');
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'message', 'Đã lưu phản hồi cho báo cáo.',
    'report', jsonb_build_object(
      'id', v_updated.id,
      'status', v_updated.status,
      'admin_reply', v_updated.admin_reply,
      'replied_by', v_updated.replied_by,
      'replied_at', v_updated.replied_at
    )
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.student_report_quiz_question(uuid, text, text, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.student_get_my_quiz_reports() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_quiz_reports(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reply_quiz_report(uuid, text, text) TO authenticated;

COMMIT;
