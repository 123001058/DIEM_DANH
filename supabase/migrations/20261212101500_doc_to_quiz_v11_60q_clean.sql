-- Rebuild all 60 ABU Robocon 2027 V1.1 quiz questions using doc-to-quiz skill standards
-- Grounded directly in ABU_Robocon_2027_Rulebook_V1.1-1.pdf & ABU_Robocon_2027_Appendix_V1.1-1.pdf
-- Eliminates purchasing-note traps (Q05), ±5%/±20% trivia, compound 3-4 rule dumps, and duplicates

BEGIN;

UPDATE public.robocon_quiz_questions SET
  category = 'Sân & Cấu kiện',
  difficulty = 'easy',
  question_text = 'Kích thước tổng thể của Sân thi đấu (Game Field) ABU Robocon 2027 là bao nhiêu?',
  options = '["10000 mm × 10000 mm", "11000 mm × 11000 mm", "12000 mm × 12000 mm", "11000 mm × 10000 mm"]'::jsonb,
  correct_index = 1,
  explanation = 'Sân thi đấu có kích thước tổng thể 11000 mm × 11000 mm, chia đối xứng thành hai phần sân rộng 5500 mm cho mỗi đội Đỏ và Xanh.',
  rule_reference = 'Rulebook V1.1 · Mục 2, tr. 7; Appendix V1.1 · Mục 3.1, tr. 4',
  image_url = 'images/robocon2027/fig1_field_overview.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q01';

UPDATE public.robocon_quiz_questions SET
  category = 'Sân & Cấu kiện',
  difficulty = 'easy',
  question_text = 'Mỗi đội có hai vùng Start/Retry Zone ở Ground Area với kích thước mỗi vùng là bao nhiêu?',
  options = '["700 mm × 700 mm", "800 mm × 800 mm", "1000 mm × 1000 mm", "600 mm × 600 mm"]'::jsonb,
  correct_index = 0,
  explanation = 'Mỗi đội có hai Start/Retry Zone kích thước 700 mm × 700 mm ở Ground Area, dùng cho cả xuất phát đầu trận và Retry; đội tự chọn vùng nào cho TR và vùng nào cho BR.',
  rule_reference = 'Rulebook V1.1 · Mục 2, tr. 7; Appendix V1.1 · Mục 3.2, tr. 5',
  image_url = 'images/robocon2027/fig1_field_overview.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q02';

UPDATE public.robocon_quiz_questions SET
  category = 'Sân & Cấu kiện',
  difficulty = 'easy',
  question_text = 'Khu vực Lưu trữ (Storage Area) của mỗi đội có kích thước bao nhiêu và chứa bao nhiêu Khối Đất (Earth Block) ban đầu?',
  options = '["1000 mm × 2000 mm, chứa 12 Khối Đất", "1200 mm × 2000 mm, chứa 20 Khối Đất", "1000 mm × 2000 mm, chứa 20 Khối Đất", "1000 mm × 1500 mm, chứa 16 Khối Đất"]'::jsonb,
  correct_index = 2,
  explanation = 'Storage Area nằm riêng ở phần sân Ground Area của từng đội, kích thước 1000 mm × 2000 mm và chứa 20 Khối Đất (Earth Block) của đội đó.',
  rule_reference = 'Rulebook V1.1 · Mục 2, tr. 8; Appendix V1.1 · Mục 3.2, tr. 5',
  image_url = 'images/robocon2027/fig2_field_dimensions.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q03';

UPDATE public.robocon_quiz_questions SET
  category = 'Sân & Cấu kiện',
  difficulty = 'easy',
  question_text = 'Thông số kích thước và khối lượng xấp xỉ của một Khối Đất (Earth Block) là bao nhiêu?',
  options = '["300 mm × 300 mm × 300 mm, nặng khoảng 500 g", "350 mm × 350 mm × 350 mm, nặng khoảng 400 g", "400 mm × 400 mm × 400 mm, nặng khoảng 600 g", "350 mm × 350 mm × 350 mm, nặng khoảng 600 g"]'::jsonb,
  correct_index = 3,
  explanation = 'Earth Block là hộp carton sóng 3 lớp dạng lập phương 350 mm × 350 mm × 350 mm, nặng khoảng 600 g, dùng làm tầng đáy và tầng giữa của tháp.',
  rule_reference = 'Rulebook V1.1 · Mục 2, tr. 8; Appendix V1.1 · Mục 2, tr. 3',
  image_url = 'images/robocon2027/fig5_appendix_objects.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q04';

UPDATE public.robocon_quiz_questions SET
  category = 'Sân & Cấu kiện',
  difficulty = 'easy',
  question_text = 'Số lượng, kích thước và màu sắc của Khối Trời (Sky Block) trên sân thi đấu được quy định như thế nào?',
  options = '["12 khối mỗi đội, kích thước 200 mm × 200 mm × 200 mm, một màu riêng theo đội", "12 khối dùng chung, kích thước 200 mm × 200 mm × 200 mm, một phía đỏ và một phía xanh", "20 khối dùng chung, kích thước 200 mm × 200 mm × 200 mm, một phía đỏ và một phía xanh", "12 khối dùng chung, kích thước 250 mm × 250 mm × 250 mm, một phía đỏ và một phía xanh"]'::jsonb,
  correct_index = 1,
  explanation = 'Toàn sân có 12 Sky Block dùng chung đặt tại Ground Shared Area, kích thước 200 mm × 200 mm × 200 mm (nặng ~220 g), có một phía màu đỏ và phía đối diện màu xanh để hai đội có thể lật đổi điểm.',
  rule_reference = 'Rulebook V1.1 · Mục 2, tr. 8; Appendix V1.1 · Mục 2, tr. 3',
  image_url = 'images/robocon2027/fig5_appendix_objects.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q05';

UPDATE public.robocon_quiz_questions SET
  category = 'Sân & Cấu kiện',
  difficulty = 'easy',
  question_text = 'Vật phẩm Mustika sử dụng loại bóng nào theo quy định chính thức?',
  options = '["Bóng chuyền Mikasa V300W cỡ 5 nguyên bản (Ø≈210 mm, nặng 260–280 g)", "Bóng chuyền Mikasa V200W cỡ 5 sơn phủ vàng (Ø≈210 mm, nặng 260–280 g)", "Bóng nhựa PVC đường kính 210 mm, nặng khoảng 220–250 g", "Bóng chuyền Mikasa V300W cỡ 4 nguyên bản (Ø≈200 mm, nặng 240–260 g)"]'::jsonb,
  correct_index = 0,
  explanation = 'Mustika là bóng chuyền Mikasa V300W cỡ 5 nguyên bản (không sơn hay phủ thêm lớp nào), đường kính xấp xỉ 210 mm, chu vi 65–67 cm, nặng 260–280 g.',
  rule_reference = 'Rulebook V1.1 · Mục 2, tr. 9 & Mục 14, tr. 31',
  image_url = 'images/robocon2027/fig5_appendix_objects.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q06';

UPDATE public.robocon_quiz_questions SET
  category = 'Sân & Cấu kiện',
  difficulty = 'medium',
  question_text = 'Độ cao của sàn Level 1 (L1) và sàn Level 2 (L2) tính từ mặt sàn Ground Area lần lượt là bao nhiêu?',
  options = '["Level 1 cao 500 mm; Level 2 cao 800 mm", "Level 1 cao 600 mm; Level 2 cao 1200 mm", "Level 1 cao 600 mm; Level 2 cao 900 mm", "Level 1 cao 500 mm; Level 2 cao 900 mm"]'::jsonb,
  correct_index = 2,
  explanation = 'Level 1 cao 600 mm so với Ground Area, còn Level 2 cao hơn Level 1 thêm 300 mm — tức cao tổng cộng 900 mm so với Ground Area.',
  rule_reference = 'Rulebook V1.1 · Mục 2, tr. 9; Appendix V1.1 · Mục 3.5, tr. 8',
  image_url = 'images/robocon2027/fig8_appendix_sideviews.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q07';

UPDATE public.robocon_quiz_questions SET
  category = 'Sân & Cấu kiện',
  difficulty = 'easy',
  question_text = 'Các ô đặt tháp (Building Spot) trên Level 1 và Level 2 có hình dạng, màu sắc và kích thước như thế nào?',
  options = '["Hình vuông màu vàng, kích thước 500 mm × 500 mm", "Hình vuông màu xanh lá, kích thước 400 mm × 400 mm", "Hình tròn màu xanh lá, đường kính 500 mm", "Hình vuông màu xanh lá, kích thước 500 mm × 500 mm"]'::jsonb,
  correct_index = 3,
  explanation = 'Building Spot là các ô vuông màu xanh lá (RGB 40-100-50) kích thước 500 mm × 500 mm có dung sai tích hợp, đặt trên cả Level 1 và Level 2.',
  rule_reference = 'Rulebook V1.1 · Mục 2, tr. 9 & Mục 14, tr. 30–31',
  image_url = 'images/robocon2027/fig6_appendix_level1.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q08';

UPDATE public.robocon_quiz_questions SET
  category = 'Sân & Cấu kiện',
  difficulty = 'medium',
  question_text = 'Chiều cao của Trụ Mustika (ở Ground Area) và Trụ Trung tâm (trên Level 2) lần lượt là bao nhiêu?',
  options = '["Trụ Mustika cao 500 mm; Trụ Trung tâm cao 900 mm", "Trụ Mustika cao 500 mm; Trụ Trung tâm cao 800 mm", "Trụ Mustika cao 600 mm; Trụ Trung tâm cao 800 mm", "Trụ Mustika cao 400 mm; Trụ Trung tâm cao 700 mm"]'::jsonb,
  correct_index = 1,
  explanation = 'Trụ Mustika ở Ground Area cao 500 mm, còn Trụ Trung tâm đặt trên sàn Level 2 cao 800 mm (đỉnh trụ cao 1700 mm so với Ground Area). Cả hai đều có đường kính Ø270 mm và hốc lõm Ø180 mm sâu 100 mm.',
  rule_reference = 'Rulebook V1.1 · Mục 2, tr. 8 & 10; Appendix V1.1 · Mục 3.4, tr. 7',
  image_url = 'images/robocon2027/fig7_appendix_pillars.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q09';

UPDATE public.robocon_quiz_questions SET
  category = 'Sân & Cấu kiện',
  difficulty = 'medium',
  question_text = 'Lối di chuyển từ Ground Area lên Level 1 và từ Level 1 lên Level 2 được bố trí như thế nào?',
  options = '["Từ Ground lên L1 có dốc dài 3500 mm hoặc cầu thang; từ L1 lên L2 không có cầu thang, BR tự leo từ bất kỳ vị trí nào trên L1", "Từ Ground lên L1 chỉ có cầu thang 4 bậc; từ L1 lên L2 có dốc nghiêng cố định ở chính giữa sân", "Từ Ground lên L1 có dốc dài 3500 mm hoặc cầu thang; từ L1 lên L2 bắt buộc đi qua cầu thang riêng ở mỗi bên", "Từ Ground lên L1 chỉ có dốc dài 3000 mm; từ L1 lên L2 không có cầu thang, BR phải leo qua 4 góc sân"]'::jsonb,
  correct_index = 0,
  explanation = 'BR lên Level 1 từ Ground Area qua dốc (dài 3500 mm) hoặc cầu thang (mỗi bậc 300 × 1000 × 150 mm). Giữa Level 1 và Level 2 không có cầu thang hay dốc; BR được phép leo lên L2 từ bất kỳ vị trí nào trên L1.',
  rule_reference = 'Rulebook V1.1 · Mục 2, tr. 9; Appendix V1.1 · Mục 3.5, tr. 8',
  image_url = 'images/robocon2027/fig6_appendix_level1.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q10';

UPDATE public.robocon_quiz_questions SET
  category = 'Quy trình trận đấu',
  difficulty = 'easy',
  question_text = 'Thời gian chuẩn bị (setup) trước trận và thời gian thi đấu chính thức của mỗi trận là bao nhiêu?',
  options = '["1 phút chuẩn bị và 3 phút (180 giây) thi đấu", "2 phút chuẩn bị và 3 phút (180 giây) thi đấu", "1 phút chuẩn bị và 2 phút 30 giây (150 giây) thi đấu", "3 phút chuẩn bị và 3 phút (180 giây) thi đấu"]'::jsonb,
  correct_index = 0,
  explanation = 'Trước trận, mỗi đội có 1 phút setup robot và chiến thuật trên sân (Mục 4.1.1). Mỗi trận đấu kéo dài chính xác 3 phút (180 giây) theo Mục 4.2.2.',
  rule_reference = 'Rulebook V1.1 · Mục 4.1.1 & 4.2.2, tr. 14',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q11';

UPDATE public.robocon_quiz_questions SET
  category = 'Quy trình trận đấu',
  difficulty = 'easy',
  question_text = 'Trong thời gian setup, đội thi được phép xếp chồng 20 Khối Đất trong Storage Area theo giới hạn nào?',
  options = '["Không được xếp chồng, phải đặt rời toàn bộ 20 khối sát mặt sàn", "Được xếp chồng tối đa 2 khối mỗi cột và nằm gọn trong ranh giới Storage Area", "Được xếp chồng tối đa 3 khối mỗi cột miễn là nằm gọn trong Storage Area", "Bắt buộc xếp thành đúng 2 hàng ngang, mỗi hàng 10 khối sát vạch biên"]'::jsonb,
  correct_index = 1,
  explanation = 'Theo Mục 4.1.3, đội tự sắp xếp 20 Earth Block trong Storage Area và được phép xếp chồng tối đa 2 khối mỗi cột, mọi cột phải nằm hoàn toàn trong ranh giới Storage Area.',
  rule_reference = 'Rulebook V1.1 · Mục 4.1.3, tr. 14',
  image_url = 'images/robocon2027/fig2_field_dimensions.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q12';

UPDATE public.robocon_quiz_questions SET
  category = 'Quy trình trận đấu',
  difficulty = 'medium',
  question_text = 'Trước khi thời gian setup bắt đầu, 12 Khối Trời (Sky Block) tại Ground Shared Area được Ban tổ chức xếp theo kiểu nào?',
  options = '["Xếp thành 2 hàng dọc sát vạch giữa theo màu của từng đội", "Xếp bàn cờ xen kẽ trên lưới 5×5, chừa trống ô giữa, màu đối xứng gương", "Xếp trên lưới 4×4 chừa 4 ô góc và hướng toàn bộ mặt Đỏ lên trên", "Xếp chồng thành 4 cột cao 3 khối tại 4 góc của Ground Shared Area"]'::jsonb,
  correct_index = 1,
  explanation = 'Ban tổ chức đặt sẵn 12 Sky Block trên lưới 5×5 (ô 200 × 200 mm) theo kiểu bàn cờ xen kẽ, để trống ô chính giữa và bố trí màu đối xứng gương giữa đội Đỏ và đội Xanh.',
  rule_reference = 'Rulebook V1.1 · Mục 4.1.4 & Hình 4, tr. 14–15',
  image_url = 'images/robocon2027/fig4_sky_block_layout.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q13';

UPDATE public.robocon_quiz_questions SET
  category = 'Quy trình trận đấu',
  difficulty = 'medium',
  question_text = 'Phạm vi hoạt động hợp lệ của Transporter Robot (TR) trong suốt trận đấu là khu vực nào?',
  options = '["Chỉ được hoạt động ở Ground Area, không được tiến vào Transfer Area", "Được hoạt động ở Ground Area và tiến vào Transfer Area; cấm vào phần còn lại của L1 và L2", "Được hoạt động ở Ground Area, Transfer Area và toàn bộ phần sân riêng trên L1", "Được tự do di chuyển giữa Ground Area và L1 miễn là không leo lên L2"]'::jsonb,
  correct_index = 1,
  explanation = 'TR chỉ được hoạt động ở Ground Area và đi vào Transfer Area; nghiêm cấm bất kỳ bộ phận nào của TR vượt sang phần còn lại của Level 1 hoặc Level 2.',
  rule_reference = 'Rulebook V1.1 · Mục 3.2.1, tr. 11 & Mục 4.3.1, tr. 15',
  image_url = 'images/robocon2027/fig3_labeled_areas.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q14';

UPDATE public.robocon_quiz_questions SET
  category = 'Quy trình trận đấu',
  difficulty = 'medium',
  question_text = 'Giới hạn số lượng khối tối đa mỗi robot được phép mang cùng lúc (và quy định khi mang Mustika) là gì?',
  options = '["TR mang tối đa 3 khối, BR tối đa 2 khối; khi mang Mustika không được mang thêm khối nào", "TR mang tối đa 4 khối, BR tối đa 2 khối; khi mang Mustika được mang thêm 1 Sky Block", "Cả TR và BR đều mang tối đa 3 khối; chỉ TR bị cấm mang khối kèm Mustika", "TR mang tối đa 2 khối, BR tối đa 2 khối; được mang kèm khối miễn không quá kích thước"]'::jsonb,
  correct_index = 0,
  explanation = 'Tại mọi thời điểm, TR được mang tối đa 3 khối và BR tối đa 2 khối. Robot đang mang Mustika bị cấm mang theo bất kỳ khối nào khác cùng lúc.',
  rule_reference = 'Rulebook V1.1 · Mục 3.4.3–3.4.6, tr. 12 & Mục 4.4.2, tr. 16',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q15';

UPDATE public.robocon_quiz_questions SET
  category = 'Quy trình trận đấu',
  difficulty = 'hard',
  question_text = 'Khi chuyển giao vật phẩm từ TR sang BR tại Transfer Area, quy định đối với Mustika khác với Earth/Sky Block ở điểm nào?',
  options = '["Cả Block và Mustika đều được phép đặt xuống sàn Transfer Area để BR tự đến lấy", "Cả Block và Mustika đều bắt buộc trao trực tiếp từ tay TR sang tay BR, cấm chạm sàn", "Block được trao trực tiếp hoặc đặt sàn Transfer Area; Mustika bắt buộc trao trực tiếp, không được chạm sàn", "TR được phép đứng ở Ground Area vươn tay đặt Block xuống sàn Transfer Area, riêng Mustika phải chạy vào trong"]'::jsonb,
  correct_index = 2,
  explanation = 'Với Block, TR có thể trao trực tiếp hoặc đặt xuống sàn Transfer Area (nhưng cấm đặt khi TR vẫn chạm Ground Area). Riêng Mustika bắt buộc trao trực tiếp từ TR sang BR và TR chỉ được nhả khi BR đã đỡ; chạm sàn bị tính là rơi Mustika.',
  rule_reference = 'Rulebook V1.1 · Mục 3.4.5, tr. 12 & Mục 4.4.3, tr. 16',
  image_url = 'images/robocon2027/fig3_labeled_areas.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q16';

UPDATE public.robocon_quiz_questions SET
  category = 'Quy trình trận đấu',
  difficulty = 'easy',
  question_text = 'Một Tháp Hoàn chỉnh (Complete Tower) phải có cấu trúc xếp chồng như thế nào trên Building Spot?',
  options = '["2 Khối Đất xếp dọc ở dưới và 1 Khối Trời đúng màu đội hướng lên ở đỉnh", "1 Khối Đất ở đáy và 2 Khối Trời xếp chồng lên trên", "3 Khối Đất xếp chồng theo chiều dọc, không cần Khối Trời", "1 Khối Đất ở đáy, 1 Khối Trời ở giữa và 1 Khối Đất ở đỉnh"]'::jsonb,
  correct_index = 0,
  explanation = 'Complete Tower gồm đúng 2 Earth Block xếp dọc (tầng đáy và tầng giữa) và 1 Sky Block đặt trên đỉnh theo đúng trình tự trên Building Spot, mặt màu đội hướng lên trên.',
  rule_reference = 'Rulebook V1.1 · Mục 2, tr. 10 & Mục 3.5.2, tr. 12',
  image_url = 'images/robocon2027/fig1_field_overview.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q17';

UPDATE public.robocon_quiz_questions SET
  category = 'Quy trình trận đấu',
  difficulty = 'medium',
  question_text = 'Điều kiện để hoàn thành Sanctuary Mandate (mở khóa quyền lấy Mustika) là gì và có bị mất nếu đối phương lật tháp sau đó không?',
  options = '["Có ít nhất 2 Tháp Hoàn chỉnh đứng cùng lúc (≥ 1 tháp ở Shared Area); đạt rồi giữ hiệu lực vĩnh viễn", "Chỉ cần từng xây tổng cộng 2 Tháp Hoàn chỉnh trong trận; sẽ mất quyền nếu đối phương lật Khối Trời", "Có ít nhất 3 Tháp Hoàn chỉnh đứng cùng lúc và toàn bộ đều phải nằm trên L2 Shared Area", "Chỉ cần 1 Tháp Hoàn chỉnh tại L2 Shared Area là đủ và giữ hiệu lực vĩnh viễn"]'::jsonb,
  correct_index = 0,
  explanation = 'Đội hoàn thành Sanctuary Mandate khi có ít nhất 2 Complete Tower đứng đồng thời, trong đó ít nhất 1 tháp thuộc L1 Shared Area hoặc L2 Shared Area. Khi đã đạt, điều kiện này có hiệu lực vĩnh viễn kể cả nếu đối phương lật tháp sau đó.',
  rule_reference = 'Rulebook V1.1 · Mục 3.6.1–3.6.2, tr. 13 & Mục 4.5.1, tr. 16',
  image_url = 'images/robocon2027/fig1_field_overview.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q18';

UPDATE public.robocon_quiz_questions SET
  category = 'Quy trình trận đấu',
  difficulty = 'medium',
  question_text = 'Để đặt một Khối Trời (Sky Block) lên tháp tại Khu vực Chung Tầng 2 (L2 Shared Area), BR phải đáp ứng yêu cầu vị trí nào?',
  options = '["BR có thể đứng hoàn toàn trên L1 và vươn tay máy lên L2 để đặt", "BR bắt buộc phải hiện diện trực tiếp (physically present) trên Tầng 2 (L2)", "BR chỉ cần có hình chiếu đứng chạm vào mép ngoài của L2", "TR và BR phải cùng đứng trên L1 để phối hợp nâng khối lên L2"]'::jsonb,
  correct_index = 1,
  explanation = 'Theo Mục 3.5.4, BR không được đứng từ L1 với tay lên L2 để đặt Sky Block; robot bắt buộc phải hiện diện trực tiếp về mặt vật lý trên sàn Level 2.',
  rule_reference = 'Rulebook V1.1 · Mục 3.5.4, tr. 12',
  image_url = 'images/robocon2027/fig7_appendix_pillars.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q19';

UPDATE public.robocon_quiz_questions SET
  category = 'Quy trình trận đấu',
  difficulty = 'hard',
  question_text = 'Khi một đội nhấc Khối Trời (Sky Block) trên tháp của đối phương để lật đổi màu, quy tắc nào sau đây là ĐÚNG?',
  options = '["Có thể mang Khối Trời vừa nhấc sang đặt ở tháp khác cùng tầng để ghi điểm", "Phải đặt lại đúng tháp ban đầu; điểm của tháp chỉ đổi sau khi việc lật hoàn tất", "Điểm của tháp chuyển ngay lập tức vào thời điểm robot nhấc Khối Trời lên khỏi tháp", "Chỉ được lật Khối Trời tại L1 Shared Area, nghiêm cấm lật Khối Trời trên L2"]'::jsonb,
  correct_index = 1,
  explanation = 'Theo Mục 3.5.8, Sky Block chỉ được nhấc khỏi tháp để lật và bắt buộc đặt lại đúng tháp cũ (không được chuyển sang tháp khác). Điểm tháp chỉ thay đổi khi thao tác lật hoàn tất, không phải lúc mới nhấc lên.',
  rule_reference = 'Rulebook V1.1 · Mục 3.5.8, tr. 13',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q20';

UPDATE public.robocon_quiz_questions SET
  category = 'Retry',
  difficulty = 'easy',
  question_text = 'Khi một đội muốn chủ động xin Retry trong trận đấu, quy trình thực hiện nào sau đây đúng quy định?',
  options = '["Bất kỳ thành viên nào hô \"Retry!\" rồi lập tức bước vào sân mang robot về", "Đội trưởng giơ tay hô \"Retry!\" và chỉ bắt đầu Retry sau khi trọng tài xác nhận", "Người lái TR bấm nút STOP trên robot, tự mang về vùng Retry rồi mới báo trọng tài", "Đội trưởng giơ tay xin phép và phải chờ đối phương đặt xong khối hiện tại mới được Retry"]'::jsonb,
  correct_index = 1,
  explanation = 'Đội có thể xin Retry bất kỳ lúc nào (Mục 5.2.1), nhưng bắt buộc đội trưởng phải giơ tay hô "Retry!" (5.2.2) và chỉ được bắt đầu sau khi trọng tài xác nhận (5.2.3).',
  rule_reference = 'Rulebook V1.1 · Mục 5.2.1–5.2.3, tr. 17',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q21';

UPDATE public.robocon_quiz_questions SET
  category = 'Retry',
  difficulty = 'easy',
  question_text = 'Khi trọng tài tuyên bố Forced Retry (Retry bắt buộc) đối với một robot phạm lỗi, đội thi phải làm gì ngay lập tức?',
  options = '["Hoàn thành nốt thao tác đặt khối đang làm dở rồi mới đưa robot về vùng Retry", "Chỉ cần bấm Freeze từ xa giữ nguyên vị trí robot trên sân trong 5 giây", "Lập tức dừng robot vi phạm và đưa robot đó về Retry Zone tương ứng", "Đưa cả hai robot TR và BR cùng quay về Start/Retry Zone bất kể robot nào phạm lỗi"]'::jsonb,
  correct_index = 2,
  explanation = 'Khi trọng tài gọi lỗi vi phạm (Forced Retry), thành viên đội phải dừng ngay robot vi phạm và đưa robot đó về Retry Zone tương ứng theo đúng quy trình Retry.',
  rule_reference = 'Rulebook V1.1 · Mục 5.1.2, tr. 17 & Mục 6, tr. 19',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q22';

UPDATE public.robocon_quiz_questions SET
  category = 'Retry',
  difficulty = 'medium',
  question_text = 'Nếu một đội xin Retry hoặc bị Forced Retry đúng lúc robot đang giữ Mustika, quả Mustika đó được xử lý thế nào?',
  options = '["Bị trọng tài/trợ lý loại khỏi sân và Trụ Mustika được nạp một quả Mustika mới", "Robot được giữ lại Mustika trên tay gắp khi đưa về Retry Zone để chạy lại", "Thành viên đội phải tự tay đặt quả Mustika đó trả lại lên Trụ Mustika", "Để nguyên Mustika tại vị trí robot vừa dừng để TR hoặc BR nhặt lại sau"]'::jsonb,
  correct_index = 0,
  explanation = 'Theo Mục 5.1.3 và 5.3.2, khác với Earth/Sky Block, Mustika đang được giữ khi Retry bắt buộc phải loại khỏi sân bởi trọng tài/trợ lý, và Trụ Mustika sẽ được nạp quả mới.',
  rule_reference = 'Rulebook V1.1 · Mục 5.1.3 & 5.3.2, tr. 17',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q23';

UPDATE public.robocon_quiz_questions SET
  category = 'Retry',
  difficulty = 'hard',
  question_text = 'Khi một Khối Đất (Earth Block) bị tính lỗi "Failure" (chạm sàn ngoài vùng hợp lệ hoặc đặt sai thứ tự), hậu quả là gì?',
  options = '["Robot bị Forced Retry, Khối Đất bị loại khỏi sân và đội mất 5 điểm Transfer", "Chỉ tính Failure nếu khối đã rời tay robot; nếu vẫn đang kẹp chạm sàn thì không sao", "Khối Đất bị loại khỏi sân, robot bị Forced Retry nhưng đội giữ 5 điểm Transfer", "KHÔNG bị Forced Retry; Khối Đất bị loại khỏi sân nhưng 5 điểm Transfer vẫn giữ nguyên"]'::jsonb,
  correct_index = 3,
  explanation = 'Theo Mục 5.1.4, Failure xảy ra khi Earth Block chạm sàn ngoài Storage/Transfer/Building Spot (dù đã thả hay vẫn đang giữ) hoặc đặt sai thứ tự. Điểm mấu chốt: Failure KHÔNG dẫn đến Forced Retry và điểm Transfer (5 điểm) đã ghi vẫn còn hiệu lực.',
  rule_reference = 'Rulebook V1.1 · Mục 2, tr. 9 & Mục 5.1.4, tr. 17',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q24';

UPDATE public.robocon_quiz_questions SET
  category = 'Retry',
  difficulty = 'medium',
  question_text = 'Builder Robot (BR) chỉ được phép đưa về L1 Retry Zone (thay vì Start/Retry Zone) khi đáp ứng điều kiện nào?',
  options = '["Bất kỳ lúc nào trong trận đấu, không cần điều kiện kèm theo", "Khi BR đã từng tiến vào hoàn toàn Level 1 ít nhất một lần trong trận đấu", "Khi BR đã đặt thành công ít nhất một khối lên Building Spot ở Level 1", "Khi đội đã hoàn thành tối thiểu một Tháp Hoàn chỉnh ở Level 1"]'::jsonb,
  correct_index = 1,
  explanation = 'Theo Mục 5.3.1, TR luôn phải về Start/Retry Zone; còn BR có thể chọn Start/Retry Zone hoặc L1 Retry Zone với điều kiện BR đã từng tiến vào hoàn toàn Level 1 ít nhất 1 lần trong trận.',
  rule_reference = 'Rulebook V1.1 · Mục 5.3.1, tr. 17',
  image_url = 'images/robocon2027/fig3_labeled_areas.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q25';

UPDATE public.robocon_quiz_questions SET
  category = 'Retry',
  difficulty = 'medium',
  question_text = 'Trong một lần chủ động xin Retry thông thường, các Khối Đất hoặc Khối Trời mà robot đang giữ (hợp lệ) được xử lý như thế nào?',
  options = '["Tất cả các khối đang cầm trên robot đều bị trọng tài thu hồi và loại khỏi sân", "Chỉ được giữ lại Khối Đất; mọi Khối Trời đang cầm đều bị trả về Ground Shared Area", "Robot được phép giữ lại các khối đang cầm để tiếp tục thi đấu khi khởi động lại", "Các khối đang cầm và cả các khối đã đặt trên sàn Transfer Area đều bị dọn sạch"]'::jsonb,
  correct_index = 2,
  explanation = 'Theo Mục 5.3.2, khi xin Retry thông thường, các Earth/Sky Block mà robot đang giữ hợp lệ có thể được giữ lại trên robot khi khởi động lại; các khối đã đặt đúng trên Building Spot hoặc sàn Transfer Area (không bị robot chạm lúc Retry) giữ nguyên vị trí.',
  rule_reference = 'Rulebook V1.1 · Mục 5.3.2, tr. 17–18',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q26';

UPDATE public.robocon_quiz_questions SET
  category = 'Retry',
  difficulty = 'easy',
  question_text = 'Sau khi đưa robot về đúng Retry Zone, thời điểm nào robot được phép khởi động lại (Restart)?',
  options = '["Ngay lập tức sau khi được trọng tài xác nhận", "Sau khi chờ đếm ngược đủ 5 giây kể từ lúc đặt vào Retry Zone", "Ngay khi đặt xong vào vạch Retry Zone mà không cần trọng tài xác nhận", "Phải chờ trọng tài kiểm tra xong tất cả tháp trên sân của hai đội"]'::jsonb,
  correct_index = 0,
  explanation = 'Theo Mục 5.3.3, robot có thể khởi động lại ngay lập tức sau khi được trọng tài xác nhận (acknowledged by the referee), không có thời gian phạt đếm ngược cố định.',
  rule_reference = 'Rulebook V1.1 · Mục 5.3.3, tr. 18',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q27';

UPDATE public.robocon_quiz_questions SET
  category = 'Retry',
  difficulty = 'medium',
  question_text = 'Quy tắc Không cản trở (Non-Interference) khi có đội đang Retry quy định nghĩa vụ và hình phạt ra sao?',
  options = '["Chỉ đội đang Retry phải tránh đối phương; đội còn lại không có nghĩa vụ nhường đường", "Mọi hành vi vô tình hay cố ý cản trở khi Retry đều bị truất quyền thi đấu ngay", "Trọng tài sẽ tạm dừng đồng hồ trận đấu để hai đội không va chạm lúc Retry", "Cả hai đội phải nỗ lực tránh cản trở nhau; vi phạm bị cảnh cáo hoặc Forced Retry"]'::jsonb,
  correct_index = 3,
  explanation = 'Theo Mục 5.3.4, không đội nào được cố ý cản trở quá trình Retry và cả hai đội phải nỗ lực hợp lý tránh ảnh hưởng hành động của nhau; vi phạm bị cảnh cáo hoặc Forced Retry theo quyết định trọng tài.',
  rule_reference = 'Rulebook V1.1 · Mục 5.3.4, tr. 18',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q28';

UPDATE public.robocon_quiz_questions SET
  category = 'Retry',
  difficulty = 'medium',
  question_text = 'Sau khi trận đấu bắt đầu, thành viên đội thi CHỈ được phép chạm vào robot trong những tình huống nào?',
  options = '["Khi muốn chỉnh lại hướng Khối Trời bị lệch hoặc gỡ Khối Đất bị kẹt trên sân", "Khi Retry được phép, bấm nút STOP theo lệnh trọng tài/an toàn, hoặc bấm Start BR lúc bắt đầu/Retry", "Bất cứ lúc nào cần thay pin nhanh cho TR hoặc chỉnh lại cảm biến cho BR", "Khi BR đang ở trên Level 2 và cần đỡ tháp khỏi đổ trước khi hết giờ"]'::jsonb,
  correct_index = 1,
  explanation = 'Mục 4.2.4 cấm chạm robot/sân/vật phẩm sau khi bắt đầu trận, trừ lúc Retry được phép hoặc bấm nút STOP vì an toàn/lệnh trọng tài. Mục 11.19 bổ sung quyền bấm công tắc khởi động BR lúc bắt đầu hoặc khi Retry được xác nhận.',
  rule_reference = 'Rulebook V1.1 · Mục 4.2.4, tr. 15 & Mục 11.19, tr. 27',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q29';

UPDATE public.robocon_quiz_questions SET
  category = 'Retry',
  difficulty = 'medium',
  question_text = 'Chức năng Freeze/Resume từ xa trên BR được sử dụng theo quy tắc nào khi có người cần vào Shared Area để Retry?',
  options = '["Đội tự bấm Freeze/Resume bất cứ khi nào thấy đối phương vào Shared Area mà không cần báo", "Bị tính là can thiệp thủ công nên mỗi đội chỉ được bấm tối đa 1 lần mỗi trận", "Chỉ dùng khi trọng tài chỉ thị/cho phép và không bị tính là can thiệp thủ công hay giao tiếp", "Dùng để ngắt nguồn khẩn cấp từ xa thay thế hoàn toàn cho nút STOP vật lý trên BR"]'::jsonb,
  correct_index = 2,
  explanation = 'Theo Mục 11.4, Freeze/Resume chỉ được kích hoạt và chạy lại khi trọng tài hướng dẫn hoặc cho phép (ví dụ khi có thành viên vào Shared Area để Retry), và việc này không bị coi là can thiệp thủ công hay giao tiếp trái phép.',
  rule_reference = 'Rulebook V1.1 · Mục 11.4, tr. 26',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q30';

UPDATE public.robocon_quiz_questions SET
  category = 'Vi phạm & Truất quyền',
  difficulty = 'easy',
  question_text = 'Trọng tài xác định lỗi Vi phạm Khu vực (Area Violation) của robot dựa trên tiêu chí nào?',
  options = '["Hình chiếu thẳng đứng của bất kỳ bộ phận nào (kể cả cơ cấu) vượt vào vùng cấm → Forced Retry", "Chỉ tính lỗi khi toàn bộ khung gầm và bánh xe của robot chạm xuống mặt sàn vùng cấm", "Chỉ tính lỗi khi robot chạm vào vật phẩm của đối phương; vươn tay máy qua không khí vẫn hợp lệ", "Chỉ nhắc nhở ở lần đầu tiên và chỉ gọi Forced Retry từ lần vi phạm thứ hai trở đi"]'::jsonb,
  correct_index = 0,
  explanation = 'Theo Mục 4.3.3 và 6.1, vi phạm khu vực được xét theo hình chiếu đứng của bất kỳ bộ phận nào của robot vượt vào khu vực cấm (TR vào L1 ngoài Transfer Area/L2, hoặc robot sang sân riêng đối phương), dẫn đến Forced Retry.',
  rule_reference = 'Rulebook V1.1 · Mục 4.3.3, tr. 15 & Mục 6.1, tr. 19',
  image_url = 'images/robocon2027/fig3_labeled_areas.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q31';

UPDATE public.robocon_quiz_questions SET
  category = 'Vi phạm & Truất quyền',
  difficulty = 'easy',
  question_text = 'Điều gì xảy ra nếu TR làm rơi Mustika xuống sàn trong lúc chuyền tay cho BR tại Transfer Area?',
  options = '["BR được phép nhặt lại Mustika từ sàn Transfer Area và tiếp tục mang lên L2", "Đội làm rơi bị truất quyền thi đấu và xử thua 0 điểm ngay lập tức", "Mustika bị mất hiệu lực, trọng tài đưa ra khỏi sân và nạp quả mới lên Mustika Pillar", "Trọng tài nhặt Mustika đặt lại vào tay kẹp của TR để chuyền lại cho BR"]'::jsonb,
  correct_index = 2,
  explanation = 'Theo Mục 3.4.5 và 6.2, Mustika bắt buộc phải trao trực tiếp giữa TR và BR; nếu bị rơi chạm sàn ở bất kỳ vị trí nào (kể cả trong Transfer Area), Mustika đó bị loại khỏi sân và Mustika Pillar được nạp quả mới.',
  rule_reference = 'Rulebook V1.1 · Mục 3.4.5, tr. 12 & Mục 6.2, tr. 19',
  image_url = 'images/robocon2027/fig3_labeled_areas.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q32';

UPDATE public.robocon_quiz_questions SET
  category = 'Vi phạm & Truất quyền',
  difficulty = 'hard',
  question_text = 'Tại Ground Shared Area, TR vô tình hất văng cùng lúc 3 Khối Trời ra ngoài mà không nhấc mang theo. Trọng tài xử lý thế nào?',
  options = '["Cả 3 Khối Trời đều bị loại khỏi sân và TR bị gọi Forced Retry", "TR bị Forced Retry; chỉ 1 Khối Trời bị loại, 2 khối còn lại trả về ô trống Ground Shared Area", "Không gọi Forced Retry vì là sự cố vô ý; cả 3 Khối Trời được xếp trả lại vị trí cũ", "TR được giữ lại 1 Khối Trời để mang đi tiếp, 2 khối còn lại bị loại khỏi sân"]'::jsonb,
  correct_index = 1,
  explanation = 'Theo Mục 6.3, đẩy/hất/kéo Sky Block ra khỏi Ground Shared Area bị Forced Retry và hủy khối; nhưng nếu nhiều Sky Block rời khu vực trong cùng một sự cố, chỉ 1 khối bị loại khỏi sân, các khối còn lại được trả về ô trống bất kỳ trong Ground Shared Area.',
  rule_reference = 'Rulebook V1.1 · Mục 6.3, tr. 19',
  image_url = 'images/robocon2027/fig4_sky_block_layout.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q33';

UPDATE public.robocon_quiz_questions SET
  category = 'Vi phạm & Truất quyền',
  difficulty = 'medium',
  question_text = 'BR nhấc Khối Trời từ Tháp A để lật đổi màu nhưng làm rơi hoặc đặt nhầm sang Tháp B. Quy định xử lý trường hợp này ra sao?',
  options = '["Khối Trời bị mất hiệu lực vĩnh viễn và đưa ra khỏi sân như mọi trường hợp rơi khác", "Đội có BR vi phạm bị truất quyền thi đấu vì tự ý di chuyển khối giữa các tháp", "Tháp B vẫn được tính điểm theo màu mới, còn BR chỉ bị trọng tài nhắc nhở", "Khối Trời KHÔNG bị hủy; BR bị Forced Retry và Khối Trời được trả về Tháp A ban đầu"]'::jsonb,
  correct_index = 3,
  explanation = 'Mục 3.5.8 và ngoại lệ tại Mục 6.3 quy định: Sky Block nhấc từ tháp để lật không bị vô hiệu hóa; nếu làm rơi hoặc đặt sang tháp khác, BR bị Forced Retry và Sky Block được khôi phục về đúng tháp ban đầu.',
  rule_reference = 'Rulebook V1.1 · Mục 3.5.8, tr. 13 & Mục 6.3, tr. 19',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q34';

UPDATE public.robocon_quiz_questions SET
  category = 'Vi phạm & Truất quyền',
  difficulty = 'medium',
  question_text = 'Nếu TR mang 4 khối cùng lúc, hoặc một robot đang mang Mustika lại cầm thêm 1 khối nữa, trọng tài xử lý thế nào?',
  options = '["Forced Retry; khối vượt giới hạn (hoặc khối mang kèm Mustika) bị hủy, riêng Mustika cũng bị loại khỏi sân", "Toàn bộ số khối đang cầm trên robot đều bị hủy và robot phải khởi động lại với tay không", "Robot bị Forced Retry nhưng vẫn được giữ nguyên toàn bộ số khối đang cầm để chạy tiếp", "Đội vi phạm bị trừ trực tiếp 20 điểm và không phải thực hiện Retry"]'::jsonb,
  correct_index = 0,
  explanation = 'Theo Mục 6.4, vi phạm Carry Limit bị Forced Retry; các khối nhặt sau cùng vượt giới hạn (hoặc khối mang kèm Mustika) bị hủy, robot chạy lại với số khối hợp lệ. Kết hợp Mục 5.1.3 & 6.2: vì bị Forced Retry khi đang mang Mustika nên quả Mustika đó cũng bị loại khỏi sân và Trụ Mustika được nạp quả mới.',
  rule_reference = 'Rulebook V1.1 · Mục 6.4, tr. 19–20; Mục 5.1.3 & 6.2',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q35';

UPDATE public.robocon_quiz_questions SET
  category = 'Vi phạm & Truất quyền',
  difficulty = 'easy',
  question_text = 'Tại các Khu vực Dùng chung (Shared Areas), hành vi nào bị xác định là lỗi Cản trở và Can thiệp (Blocking and Interference)?',
  options = '["Bất kỳ lúc nào hai robot của hai đội cùng ở trong Shared Area tại cùng thời điểm", "Việc BR của một đội lật Khối Trời trên tháp của đối phương ở L1 Shared Area", "Mọi tiếp xúc vật lý hoặc hành động cản trở rõ rệt thao tác xử lý vật phẩm của đối phương", "Việc robot tự động đứng chờ ngoài ranh giới Shared Area để nhường đường cho đối phương"]'::jsonb,
  correct_index = 2,
  explanation = 'Theo Mục 6.5, hai đội được phép cùng hoạt động trong Shared Area, nhưng mọi tiếp xúc vật lý hoặc hành động cản trở rõ rệt việc đối phương xử lý vật phẩm đều bị coi là vi phạm và dẫn đến Forced Retry.',
  rule_reference = 'Rulebook V1.1 · Mục 6.5, tr. 20',
  image_url = 'images/robocon2027/fig3_labeled_areas.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q36';

UPDATE public.robocon_quiz_questions SET
  category = 'Vi phạm & Truất quyền',
  difficulty = 'hard',
  question_text = 'Khi BR Đội Đỏ đang đặt một khối mới thì làm đổ tháp, và đúng lúc đó BR Đội Xanh cũng đang tiếp xúc với tháp này. Trọng tài xử lý thế nào?',
  options = '["Chỉ BR Đội Đỏ phải Retry; các khối rơi từ tháp bị tính Failure và loại khỏi sân", "Cả hai robot đều phải Retry; tháp được phục hồi nguyên trạng, riêng khối đang đặt bị hủy", "Không robot nào phải Retry vì là sự cố vô ý; tháp giữ nguyên trạng thái sau khi đổ", "Đội Đỏ bị truất quyền thi đấu ngay lập tức do làm sập tháp đã hoàn thành"]'::jsonb,
  correct_index = 1,
  explanation = 'Theo Mục 6.6.1–6.6.2, nếu robot cả hai đội cùng chạm vào tháp lúc bị đổ/dịch chuyển thì cả hai đều phải Retry; tháp được phục hồi đúng trạng thái trước sự cố (không tính Failure), chỉ khối đang được đặt tại thời điểm đó bị hủy.',
  rule_reference = 'Rulebook V1.1 · Mục 6.6.1–6.6.2, tr. 20',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q37';

UPDATE public.robocon_quiz_questions SET
  category = 'Vi phạm & Truất quyền',
  difficulty = 'medium',
  question_text = 'Nếu một robot làm dịch chuyển quả Mustika đã an vị trên Trụ Trung tâm (Central Pillar), hậu quả theo Mục 6.6.3 là gì?',
  options = '["Đội có robot vi phạm bị truất quyền thi đấu và xử thua 0 điểm", "Mustika bị hủy khỏi sân và đội đã đặt mất toàn bộ 250 điểm", "Robot gây dịch chuyển bị Forced Retry và Mustika được phục hồi lại trên Trụ Trung tâm", "Trọng tài cộng thêm 250 điểm phạt cho đối phương và giữ nguyên vị trí Mustika mới"]'::jsonb,
  correct_index = 2,
  explanation = 'Theo Mục 6.6.3, robot làm dịch chuyển Mustika đã an vị trên Central Pillar sẽ bị Forced Retry và trọng tài/trợ lý đặt phục hồi lại Mustika về đúng vị trí.',
  rule_reference = 'Rulebook V1.1 · Mục 6.6.3, tr. 20',
  image_url = 'images/robocon2027/fig7_appendix_pillars.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q38';

UPDATE public.robocon_quiz_questions SET
  category = 'Vi phạm & Truất quyền',
  difficulty = 'medium',
  question_text = 'Khi nào robot của một đội được phép tự chỉnh lại vị trí Khối Đất (Earth Block) của chính đội mình trên Building Spot?',
  options = '["Khi không có bất kỳ khối nào của đối phương nằm ở phía trên Khối Đất đó", "Bị cấm tuyệt đối chạm lại vào Khối Đất sau khi đã thả xuống Building Spot", "Được tự chỉnh bất kỳ lúc nào, kể cả khi đối phương đã đặt khối lên phía trên", "Chỉ được tự chỉnh lại Khối Đất ở Level 1, nghiêm cấm chỉnh ở Level 2"]'::jsonb,
  correct_index = 0,
  explanation = 'Theo Mục 3.5.5, đối phương bị cấm chạm vào Earth Block đã đặt đúng, nhưng robot của chính đội đó được phép tự chỉnh lại Earth Block của mình miễn là chưa có khối của đối phương nằm ở trên.',
  rule_reference = 'Rulebook V1.1 · Mục 3.5.5, tr. 12',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q39';

UPDATE public.robocon_quiz_questions SET
  category = 'Vi phạm & Truất quyền',
  difficulty = 'medium',
  question_text = 'Hành vi nào dưới đây dẫn đến hình phạt Truất quyền thi đấu (Disqualification — xử thua 0 điểm) theo Mục 7?',
  options = '["Vô tình làm rơi Khối Đất ra ngoài Transfer Area trong lúc vận chuyển", "Cố ý làm mất hiệu lực Khối Trời hoặc tự ý chạm robot/sân không có phép trọng tài", "Vô tình làm đổ tháp của đối phương khi đang di chuyển trên Level 2", "Để TR mang nhầm 4 khối cùng lúc khi lấy khối từ Storage Area"]'::jsonb,
  correct_index = 1,
  explanation = 'Mục 7 quy định 4 nhóm lỗi bị Truất quyền (0 điểm): cố ý gây hư hại (7.1), vi phạm an toàn (7.2), hành vi phi thể thao gồm cố ý hủy Sky Block (7.3), và tự ý chạm robot/sân/vật phẩm không có phép trọng tài hoặc tuyên bố Retry (7.4). Ba phương án còn lại chỉ bị Failure hoặc Forced Retry.',
  rule_reference = 'Rulebook V1.1 · Mục 7.1–7.4, tr. 21',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q40';

UPDATE public.robocon_quiz_questions SET
  category = 'Tính điểm & Thắng thua',
  difficulty = 'easy',
  question_text = 'TR đưa 2 Khối Đất vào Transfer Area và thả gọn bên trong. Sau đó BR lấy 1 khối đi xây tháp, còn TR nhấc khối thứ 2 lên rồi thả lại vào Transfer Area. Tổng điểm Chuyển giao (Transfer Points) từ 2 khối này là bao nhiêu?',
  options = '["5 điểm, vì khối thứ 1 đã bị BR lấy đi nên không còn nằm trong Transfer Area", "10 điểm, vì mỗi khối chỉ tính 5 điểm một lần duy nhất và được giữ vĩnh viễn", "15 điểm, vì khối thứ 2 được thả lại vào Transfer Area thêm một lần nữa", "0 điểm, vì điểm Chuyển giao chỉ tính cho các khối còn nằm trong Transfer Area lúc hết giờ"]'::jsonb,
  correct_index = 1,
  explanation = 'Theo Mục 8.1, mỗi khối được TR thả gọn trong Transfer Area nhận 5 điểm ngay lập tức và giữ vĩnh viễn dù BR lấy đi sau đó. Mỗi khối chỉ tính 1 lần duy nhất nên nhấc lên thả lại không cộng thêm điểm.',
  rule_reference = 'Rulebook V1.1 · Mục 8.1, tr. 22',
  image_url = 'images/robocon2027/fig3_labeled_areas.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q41';

UPDATE public.robocon_quiz_questions SET
  category = 'Tính điểm & Thắng thua',
  difficulty = 'easy',
  question_text = 'Không tính điểm Chuyển giao, một đội tự xây 1 Tháp Hoàn chỉnh trên L1 và 1 Tháp Hoàn chỉnh trên L2 sẽ ghi được bao nhiêu điểm đặt khối?',
  options = '["L1 đạt 60 điểm, L2 đạt 120 điểm; tổng 180 điểm", "L1 đạt 75 điểm, L2 đạt 150 điểm; tổng 225 điểm", "L1 đạt 70 điểm, L2 đạt 140 điểm; tổng 210 điểm", "L1 đạt 80 điểm, L2 đạt 160 điểm; tổng 240 điểm"]'::jsonb,
  correct_index = 2,
  explanation = 'Theo bảng điểm Mục 8.2: trên L1 gồm Earth 1 (10) + Earth 2 (20) + Sky (40) = 70 điểm; trên L2 gấp đôi gồm Earth 1 (20) + Earth 2 (40) + Sky (80) = 140 điểm. Tổng hai tháp là 210 điểm.',
  rule_reference = 'Rulebook V1.1 · Mục 8.2, tr. 22',
  image_url = 'images/robocon2027/fig6_appendix_level1.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q42';

UPDATE public.robocon_quiz_questions SET
  category = 'Tính điểm & Thắng thua',
  difficulty = 'hard',
  question_text = 'Trên một Building Spot ở L2, Đội Đỏ đặt Earth Block tầng 1, Đội Xanh đặt Earth Block tầng 2, Đội Đỏ đặt Sky Block mặt Đỏ lên đỉnh, sau đó Đội Xanh lật Sky Block sang mặt Xanh đến hết trận. Không tính điểm Transfer, riêng tháp này hai đội được bao nhiêu điểm?',
  options = '["Đội Đỏ: 20 điểm; Đội Xanh: 120 điểm", "Đội Đỏ: 0 điểm; Đội Xanh: 140 điểm", "Đội Đỏ: 60 điểm; Đội Xanh: 80 điểm", "Đội Đỏ: 100 điểm; Đội Xanh: 40 điểm"]'::jsonb,
  correct_index = 0,
  explanation = 'Điểm Earth Block khóa vĩnh viễn cho đội đã đặt (Mục 8.3.1 & 8.4): Đỏ giữ 20 điểm (Earth 1 L2), Xanh được 40 điểm (Earth 2 L2). Điểm Sky Block L2 (80 điểm) thuộc về đội có màu hướng lên lúc hết giờ (Xanh). Tổng: Đỏ 20 điểm, Xanh 40 + 80 = 120 điểm.',
  rule_reference = 'Rulebook V1.1 · Mục 8.2–8.4, tr. 22–23',
  image_url = 'images/robocon2027/fig3_labeled_areas.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q43';

UPDATE public.robocon_quiz_questions SET
  category = 'Tính điểm & Thắng thua',
  difficulty = 'medium',
  question_text = 'Nếu một Khối Trời đã đặt đúng trên đỉnh tháp nhưng sau đó bị xoay nghiêng khiến không có mặt màu của đội nào hướng lên trên nữa, điểm Khối Trời tính cho ai?',
  options = '["Cả hai đội đều nhận 0 điểm vì mặt trên không còn phẳng một màu", "Điểm của Khối Trời được chia đôi đều cho cả Đội Đỏ và Đội Xanh", "Thuộc về đội đã đặt hai Khối Đất làm nền móng bên dưới", "Vẫn thuộc về đội có màu hướng lên trên gần nhất trước khi bị xoay"]'::jsonb,
  correct_index = 3,
  explanation = 'Theo Mục 3.5.6, Sky Block chỉ ghi điểm khi đặt phẳng một màu; nhưng nếu một Sky Block đã đặt đúng sau đó bị xoay khiến không màu nào hướng lên, điểm vẫn giữ cho đội có màu hướng lên gần nhất.',
  rule_reference = 'Rulebook V1.1 · Mục 3.5.6, tr. 12–13',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q44';

UPDATE public.robocon_quiz_questions SET
  category = 'Tính điểm & Thắng thua',
  difficulty = 'medium',
  question_text = 'Để nhận được 250 điểm nhiệm vụ Mustika (Mustika Enshrinement), đội thi cần đáp ứng đầy đủ điều kiện nào?',
  options = '["Chỉ cần đặt Mustika lên Central Pillar ở L2, không phụ thuộc số tháp đã xây", "Đã hoàn thành Sanctuary Mandate, là quả Mustika đầu tiên an vị và ổn định trên Central Pillar lúc hết giờ", "Đặt Mustika lên Central Pillar trước đối phương để lập tức kết thúc trận và nhận 250 điểm", "Xây đủ 2 Tháp Hoàn chỉnh ở sân riêng và đặt Mustika lên Mustika Pillar ở Ground Area"]'::jsonb,
  correct_index = 1,
  explanation = 'Theo Mục 8.5.1–8.5.3, 250 điểm chỉ được trao khi đội đã đạt Sanctuary Mandate, đặt quả Mustika đầu tiên hợp lệ lên Central Pillar (L2) và quả đó vẫn nằm ổn định lúc hết giờ.',
  rule_reference = 'Rulebook V1.1 · Mục 8.5.1–8.5.3, tr. 23',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q45';

UPDATE public.robocon_quiz_questions SET
  category = 'Tính điểm & Thắng thua',
  difficulty = 'hard',
  question_text = 'TR đã thả hợp lệ 1 Khối Đất vào Transfer Area; BR mang khối này đặt vào tầng đáy Building Spot L1 nhưng đúng lúc còi hết 3 phút vang lên, tay kẹp BR vẫn còn chạm vào khối. Đội nhận tổng cộng bao nhiêu điểm cho khối này?',
  options = '["15 điểm (5 điểm Transfer + 10 điểm đặt khối tầng 1 trên L1)", "10 điểm (chỉ tính điểm đặt khối trên L1, mất 5 điểm Transfer)", "5 điểm (giữ 5 điểm Transfer, nhận 0 điểm đặt khối trên Building Spot)", "0 điểm (mất cả điểm Transfer lẫn điểm đặt khối vì robot còn chạm)"]'::jsonb,
  correct_index = 2,
  explanation = 'Theo Mục 8.1, 5 điểm Transfer được chốt vĩnh viễn ngay khi TR thả khối hợp lệ. Theo Mục 8.6.1 và 9.4.2, vật thể vẫn còn bị robot chạm/đỡ khi còi hết giờ vang lên nhận 0 điểm cho nhiệm vụ đó (không tính 10 điểm L1). Vậy tổng là 5 điểm.',
  rule_reference = 'Rulebook V1.1 · Mục 8.1, 8.6.1 & 9.4.2, tr. 22–25',
  image_url = 'images/robocon2027/fig6_appendix_level1.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q46';

UPDATE public.robocon_quiz_questions SET
  category = 'Tính điểm & Thắng thua',
  difficulty = 'medium',
  question_text = 'Trong các tình huống sau đây theo Mục 8.6, trường hợp nào khối VẪN ĐƯỢC TÍNH ĐIỂM?',
  options = '["Các khối rơi từ tháp bị đổ nhưng đã được trọng tài hoặc trợ lý khôi phục nguyên trạng", "Khối Trời được BR đặt trực tiếp lên Khối Đất tầng 1 (chưa có Khối Đất tầng 2)", "Khối Đất được BR đẩy trượt dọc mặt sàn Level 1 vào đúng ô Building Spot", "Khối Đất được đặt ngay ngắn trên sàn Level 1 nhưng nằm ngoài ô Building Spot"]'::jsonb,
  correct_index = 0,
  explanation = 'Mục 8.6.3 nêu rõ các khối bị đánh bật khỏi Building Spot không được tính điểm, TRỪ KHI tháp được trọng tài/trợ lý phục hồi. Đặt sai trình tự, đặt ngoài Building Spot (8.6.2) hay đẩy trượt trên sàn (8.6.4) đều bị 0 điểm.',
  rule_reference = 'Rulebook V1.1 · Mục 8.6.2–8.6.4, tr. 23',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q47';

UPDATE public.robocon_quiz_questions SET
  category = 'Tính điểm & Thắng thua',
  difficulty = 'easy',
  question_text = 'Ở phút thứ 2:10, Đội Xanh hoàn thành Sanctuary Mandate và an vị thành công Mustika lên Central Pillar. Điều gì xảy ra tiếp theo?',
  options = '["Trận đấu kết thúc ngay lập tức và Đội Xanh thắng tuyệt đối (Instant Win)", "Trọng tài dừng đồng hồ chốt 250 điểm rồi cho đấu tiếp 50 giây tính giải phụ", "Đội Đỏ bị cấm xây thêm tháp mới, chỉ được phép lật Khối Trời hiện có", "Trận đấu không kết thúc sớm; hai đội vẫn thi đấu ghi điểm cho đến hết đủ 3 phút"]'::jsonb,
  correct_index = 3,
  explanation = 'Theo Mục 4.2.3 và 9.1.2, ABU Robocon 2027 không có chiến thắng sớm (Instant Win). Dù Mustika đã an vị, trận đấu vẫn chạy hết đủ 3 phút để các đội tiếp tục ghi điểm chuyển giao và điểm tháp.',
  rule_reference = 'Rulebook V1.1 · Mục 4.2.3, tr. 15 & Mục 9.1.2, tr. 24',
  image_url = 'images/robocon2027/fig7_appendix_pillars.png',
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q48';

UPDATE public.robocon_quiz_questions SET
  category = 'Tính điểm & Thắng thua',
  difficulty = 'hard',
  question_text = 'Nếu hai đội bằng tổng điểm khi hết 3 phút, thứ tự ưu tiên giảm dần của các tiêu chí phân định hòa (Tie-breaker) là gì?',
  options = '["1) Tổng khối trên L2 → 2) Mustika → 3) Số Sky Block đúng màu → 4) Tổng khối trên L1 → 5) Ban giám khảo", "1) Mustika → 2) Số Sky Block đúng màu → 3) Tổng khối trên L2 → 4) Tổng khối trên L1 → 5) Ban giám khảo", "1) Mustika → 2) Tổng khối trên L2 → 3) Tổng khối trên L1 → 4) Số Sky Block đúng màu → 5) Đấu hiệp phụ", "1) Số Sky Block đúng màu → 2) Mustika → 3) Tổng khối trên L2 → 4) Tổng khối trên L1 → 5) Bốc thăm"]'::jsonb,
  correct_index = 1,
  explanation = 'Mục 9.3.1–9.3.5 quy định thứ tự ưu tiên khi hòa điểm: (1) Đội an vị Mustika; (2) Số Sky Block hiển thị đúng màu đội nhiều hơn; (3) Tổng số khối đúng trên L2 nhiều hơn; (4) Tổng số khối đúng trên L1 nhiều hơn; (5) Ban giám khảo quyết định.',
  rule_reference = 'Rulebook V1.1 · Mục 9.3.1–9.3.5, tr. 24',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q49';

UPDATE public.robocon_quiz_questions SET
  category = 'Tính điểm & Thắng thua',
  difficulty = 'medium',
  question_text = 'Nếu phát sinh sự khác biệt về thông số giữa Appendix V1.1 và Rulebook V1.1, tài liệu nào được ưu tiên áp dụng?',
  options = '["Appendix luôn được ưu tiên vì chứa bản vẽ CAD chi tiết mới nhất", "Đội thi được quyền chọn áp dụng số liệu nào có lợi hơn cho thiết kế robot", "Rulebook được ưu tiên áp dụng, trừ khi Ban Tổ chức có thông báo khác", "Lấy giá trị trung bình cộng giữa số liệu của Rulebook và Appendix"]'::jsonb,
  correct_index = 2,
  explanation = 'Theo Appendix V1.1 Mục 1.3 (trang 2), nếu có bất kỳ sự khác biệt nào giữa Appendix và Rulebook, Rulebook sẽ được ưu tiên áp dụng trừ khi Ban Tổ chức công bố khác.',
  rule_reference = 'Appendix V1.1 · Mục 1.3, tr. 2',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q50';

UPDATE public.robocon_quiz_questions SET
  category = 'Đội tuyển, Robot & An toàn',
  difficulty = 'easy',
  question_text = 'Số lượng đội đại diện của mỗi quốc gia/vùng lãnh thổ và của nước chủ nhà Indonesia tại ABU Robocon 2027 là bao nhiêu?',
  options = '["Mỗi quốc gia/vùng lãnh thổ cử 2 đội; chủ nhà Indonesia cử 3 đội", "Mỗi quốc gia/vùng lãnh thổ cử 1 đội; chủ nhà Indonesia cử 2 đội", "Mỗi quốc gia/vùng lãnh thổ cử 1 đội; chủ nhà Indonesia cũng cử 1 đội", "Mỗi quốc gia/vùng lãnh thổ cử tối đa 2 đội tùy số trường tham dự"]'::jsonb,
  correct_index = 1,
  explanation = 'Theo Mục 10.1, mỗi quốc gia/vùng lãnh thổ tham gia được đại diện bởi 1 đội; riêng nước đăng cai Indonesia được cử 2 đội.',
  rule_reference = 'Rulebook V1.1 · Mục 10.1, tr. 25',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q51';

UPDATE public.robocon_quiz_questions SET
  category = 'Đội tuyển, Robot & An toàn',
  difficulty = 'medium',
  question_text = 'Quy định nào sau đây ĐÚNG về nhân sự một đội tuyển và Pit Crew tại ABU Robocon 2027?',
  options = '["3 sinh viên (gồm cả cao học) + 1 giảng viên; Pit Crew được đứng trên sân suốt trận", "Tối đa 4 sinh viên + 1 giảng viên; Pit Crew có thể mượn sinh viên từ trường khác", "Đúng 3 sinh viên + 1 giảng viên cùng trường, tối đa 3 Pit Crew cùng trường; cấm sau đại học", "3 sinh viên + tối đa 2 giảng viên; chỉ thành viên chính thức mới bị cấm học sau đại học"]'::jsonb,
  correct_index = 2,
  explanation = 'Theo Mục 10.2–10.4, đội gồm đúng 3 sinh viên + 1 giảng viên cùng trường, tối đa 3 Pit Crew cùng trường (chỉ hỗ trợ setup, trong trận ở Pit Area); cả thành viên đội và Pit Crew chỉ dành cho bậc đại học/cao đẳng, nghiêm cấm sau đại học.',
  rule_reference = 'Rulebook V1.1 · Mục 10.2–10.4, tr. 25',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q52';

UPDATE public.robocon_quiz_questions SET
  category = 'Đội tuyển, Robot & An toàn',
  difficulty = 'medium',
  question_text = 'Chế độ vận hành của Transporter Robot (TR) và Builder Robot (BR) được quy định như thế nào?',
  options = '["TR bắt buộc lái tay; BR tự động hoàn toàn và bị cấm trang bị chức năng dừng từ xa", "Cả TR và BR đều bắt buộc phải vận hành tự động hoàn toàn không có người lái", "BR được phép chuyển sang lái tay khi gặp sự cố và bấm Freeze tự do khi cần", "TR có thể lái tay hoặc tự động; BR bắt buộc tự động hoàn toàn và có Freeze/Resume từ xa"]'::jsonb,
  correct_index = 3,
  explanation = 'Theo Mục 11.2–11.4, TR có thể điều khiển thủ công hoặc tự động; BR bắt buộc phải tự động hoàn toàn không can thiệp thủ công, đồng thời phải có chức năng Freeze/Resume từ xa chỉ dùng khi trọng tài cho phép.',
  rule_reference = 'Rulebook V1.1 · Mục 11.2–11.4, tr. 26',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q53';

UPDATE public.robocon_quiz_questions SET
  category = 'Đội tuyển, Robot & An toàn',
  difficulty = 'easy',
  question_text = 'Giới hạn kích thước ban đầu (trước trận) và kích thước mở rộng tối đa trong trận của cả TR và BR lần lượt là bao nhiêu?',
  options = '["Ban đầu: 700 × 700 × 700 mm; Mở rộng tối đa: 1400 × 1000 × 1200 mm", "Ban đầu: 700 × 700 × 1000 mm; Mở rộng tối đa: 1400 × 1200 × 1200 mm", "Ban đầu: 600 × 600 × 700 mm; Mở rộng tối đa: 1200 × 1000 × 1400 mm", "Ban đầu: 700 × 700 × 700 mm; Mở rộng tối đa: 1500 × 1000 × 1200 mm"]'::jsonb,
  correct_index = 0,
  explanation = 'Theo Mục 11.5–11.7, trước khi bắt đầu trận, mỗi robot phải nằm gọn trong 700 × 700 × 700 mm (Dài × Rộng × Cao); khi mở rộng tối đa trong trận, cả TR và BR không được vượt quá 1400 × 1000 × 1200 mm.',
  rule_reference = 'Rulebook V1.1 · Mục 11.5–11.7, tr. 26',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q54';

UPDATE public.robocon_quiz_questions SET
  category = 'Đội tuyển, Robot & An toàn',
  difficulty = 'medium',
  question_text = 'Giới hạn tổng trọng lượng của hai robot (TR và BR) theo Mục 11.8 được tính như thế nào?',
  options = '["Tổng cả 2 robot ≤ 60 kg, đã tính cả laptop và nút bấm khởi động ngoài dùng khi setup", "Mỗi robot tối đa 50 kg, không tính trọng lượng pin và tay cầm điều khiển", "Tổng cả 2 robot ≤ 60 kg (gồm pin, tay cầm, cáp dùng trong trận), không tính thiết bị setup/retry", "Tổng cả 2 robot ≤ 50 kg, bao gồm toàn bộ pin, tay cầm và dây cáp"]'::jsonb,
  correct_index = 2,
  explanation = 'Mục 11.8 giới hạn tổng trọng lượng TR + BR (gồm pin, tay cầm và cáp dùng trong trận) tối đa 60 kg. Các thiết bị chỉ dùng để setup, kích hoạt và retry (như laptop, nút bấm ngoài) được loại trừ và phải mang khỏi sân trước khi robot chạy.',
  rule_reference = 'Rulebook V1.1 · Mục 11.8, tr. 26',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q55';

UPDATE public.robocon_quiz_questions SET
  category = 'Đội tuyển, Robot & An toàn',
  difficulty = 'medium',
  question_text = 'Các đội CHỈ được phép sử dụng những chuẩn giao tiếp vô tuyến (RF) nào cho điều khiển tay TR, công tắc khởi động BR và Freeze/Resume?',
  options = '["Wi-Fi (IEEE 802.11), LoRa và Bluetooth; Ban tổ chức đảm bảo không có nhiễu sóng", "Wi-Fi (IEEE 802.11), Zigbee (IEEE 802.15.4) và Bluetooth; Ban tổ chức không đảm bảo môi trường tín hiệu", "Chỉ sóng RF 2.4 GHz tùy chỉnh và Zigbee; nghiêm cấm Wi-Fi và Bluetooth", "Wi-Fi, Zigbee và mạng 4G/5G; Ban tổ chức cấp phát kênh tần số riêng cho mỗi đội"]'::jsonb,
  correct_index = 1,
  explanation = 'Theo Mục 11.9–11.10, chỉ cho phép Wi-Fi (IEEE 802.11), Zigbee (IEEE 802.15.4) và Bluetooth; Ban tổ chức không kiểm soát hay đảm bảo chất lượng môi trường sóng tại nhà thi đấu.',
  rule_reference = 'Rulebook V1.1 · Mục 11.9–11.10, tr. 26',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q56';

UPDATE public.robocon_quiz_questions SET
  category = 'Đội tuyển, Robot & An toàn',
  difficulty = 'hard',
  question_text = 'Quy định nào sau đây ĐÚNG về giao tiếp giữa TR và BR cũng như cách BR thu nhận thông tin sân đấu?',
  options = '["Thành viên đội có thể gửi lệnh đổi chiến thuật cho BR trong trận qua thiết bị kích hoạt ngoài", "TR được phép gửi tọa độ các khối cho BR qua Bluetooth nội bộ nếu không có người can thiệp", "BR bị cấm dùng mọi loại cảm biến nhìn thấy TR để tránh bị coi là giao tiếp gián tiếp", "Nghiêm cấm TR–BR giao tiếp; BR được dùng cảm biến trên thân tự quan sát sân để quyết định độc lập"]'::jsonb,
  correct_index = 3,
  explanation = 'Theo Mục 11.11, cấm mọi hình thức giao tiếp (kể cả gửi tín hiệu/thông tin mã hóa có chủ đích) giữa TR và BR; tuy nhiên BR được phép dùng cảm biến trên thân tự quan sát trạng thái sân, vật phẩm và robot khác để ra quyết định độc lập.',
  rule_reference = 'Rulebook V1.1 · Mục 11.11, tr. 26–27',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q57';

UPDATE public.robocon_quiz_questions SET
  category = 'Đội tuyển, Robot & An toàn',
  difficulty = 'hard',
  question_text = 'Giới hạn điện áp pin và điện áp tối đa trong mạch động lực của robot theo Mục 11.13–11.14 là bao nhiêu?',
  options = '["Điện áp danh định pin (kể cả mắc nối tiếp) ≤ 24V; điện áp thực tế tối đa mỗi mạch cách ly ≤ 42V", "Pin tối đa 24V mỗi viên nhưng khi mắc nối tiếp được lên tới 48V nếu mạch động lực dưới 48V", "Điện áp danh định pin ≤ 24V và điện áp mạch động lực tối đa trên toàn robot là 36V", "Điện áp danh định pin ≤ 24V và tổng điện áp của tất cả các mạch cách ly cộng lại ≤ 42V"]'::jsonb,
  correct_index = 0,
  explanation = 'Mục 11.13 quy định điện áp danh định pin (bao gồm tổng khi mắc nối tiếp) ≤ 24V. Mục 11.14 quy định điện áp thực tế tối đa trong mạch động lực ≤ 42V, áp dụng riêng trên từng mạch cách ly nếu có nhiều hệ thống cách ly.',
  rule_reference = 'Rulebook V1.1 · Mục 11.13–11.14, tr. 27',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q58';

UPDATE public.robocon_quiz_questions SET
  category = 'Đội tuyển, Robot & An toàn',
  difficulty = 'medium',
  question_text = 'Quy định về áp suất khí nén và tiêu chuẩn laser sử dụng trên robot (Mục 11.15–11.16) là gì?',
  options = '["Áp suất khí nén ≤ 600 kPa; nghiêm cấm sử dụng mọi loại laser trên robot", "Áp suất khí nén ≤ 800 kPa; cho phép dùng laser Class 3R nếu đeo kính bảo hộ", "Áp suất khí nén ≤ 600 kPa; chỉ được dùng laser Class 1 hoặc Class 2 chuẩn IEC 60825-1", "Áp suất khí nén ≤ 500 kPa; được dùng tự do mọi loại laser dưới 5 mW không cần tiêu chuẩn"]'::jsonb,
  correct_index = 2,
  explanation = 'Theo Mục 11.15, hệ thống khí nén tối đa 600 kPa (dùng bình chuyên dụng hoặc chai nhựa nguyên vẹn an toàn). Theo Mục 11.16.2, nếu dùng laser thì bắt buộc phải là sản phẩm Class 1 hoặc Class 2 đạt chuẩn IEC 60825-1.',
  rule_reference = 'Rulebook V1.1 · Mục 11.15 & 11.16.2, tr. 27',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q59';

UPDATE public.robocon_quiz_questions SET
  category = 'Đội tuyển, Robot & An toàn',
  difficulty = 'easy',
  question_text = 'Quy định bắt buộc về nút dừng khẩn cấp (STOP) trên robot theo Mục 12.2 là gì?',
  options = '["Cả TR và BR đều cần nút STOP đỏ nhưng được khuyến khích dùng nút dừng khẩn cấp từ xa", "Cả TR và BR phải có nút STOP màu đỏ vật lý nối dây cứng trên thân; cấm dừng khẩn cấp từ xa", "Chỉ BR tự động mới bắt buộc có nút STOP vật lý nối dây; TR lái tay có thể dùng dừng từ xa", "Chỉ cần một nút STOP chung cho cả đội đặt tại khu vực điều khiển ngoài sân"]'::jsonb,
  correct_index = 1,
  explanation = 'Theo Mục 12.2, tất cả robot (cả TR và BR) phải lắp nút dừng khẩn cấp ''STOP'' màu đỏ dễ thấy, dễ bấm, là nút vật lý đấu dây trực tiếp (hardwired) trên thân robot; không cho phép dừng khẩn cấp từ xa.',
  rule_reference = 'Rulebook V1.1 · Mục 12.2, tr. 28',
  image_url = NULL,
  is_active = TRUE,
  updated_at = now()
WHERE code = 'RB27-Q60';

COMMIT;
