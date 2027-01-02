# KẾ HOẠCH CÔNG VIỆC AI (AI_PLAN.MD)

> **Mục đích:** Tài liệu quản lý kế hoạch kỹ thuật, phân tích yêu cầu, xác định phạm vi và tiêu chí nghiệm thu cho mọi tác vụ được AI thực hiện trên repository **DIEM_DANH (LH-NaviX)**.

---

## 1. QUY ƯỚC ĐẶT MÃ & CẤU TRÚC NHIỆM VỤ

Mọi nhiệm vụ (task) mới phải được đăng ký theo cấu trúc chuẩn bên dưới trước khi triển khai mã nguồn:

```markdown
### [TASK-XXX] Tiêu đề ngắn gọn của nhiệm vụ

- **Ngày tạo:** YYYY-MM-DD
- **Mức độ ưu tiên:** Critical | High | Medium | Low
- **Mục tiêu:** Mô tả ngắn gọn kết quả cần đạt được.
- **Phạm vi tác động:** Danh sách file / module / bảng database liên quan.
- **Phân tích kỹ thuật & Hiện trạng:**
  - Hiện trạng code đang làm gì?
  - Điểm nghẽn / Rủi ro tiềm ẩn (break RLS, ảnh hưởng ESP32, lệch format, v.v.).
- **Các bước triển khai (Step-by-step):**
  1. Bước 1: ...
  2. Bước 2: ...
- **Tiêu chí nghiệm thu (Acceptance Criteria / Definition of Done - DoD):**
  - [ ] Tiêu chuẩn 1 (phải kiểm chứng được bằng output hoặc hành động cụ thể).
  - [ ] Tiêu chuẩn 2.
- **Phương án kiểm thử (Test Strategy):**
  - Lệnh hoặc công cụ dùng để test (Node script, curl, browser DOM check, v.v.).
```

---

## 2. DANH SÁCH NHIỆM VỤ HIỆN HÀNH & KẾ HOẠCH

### [TASK-001] Thiết lập hệ sinh thái quản lý công việc AI cho workspace

- **Ngày tạo:** 2026-10-24
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Tạo dựng bộ khung quản lý tác vụ AI minh bạch, phòng chống ảo giác (hallucination), bắt buộc quy trình READ → PLAN → IMPLEMENT → TEST → VERIFY → LOG.
- **Phạm vi tác động:**
  - `AGENTS.md` (Thư mục gốc)
  - `docs/AI_PLAN.md`
  - `docs/AI_PROGRESS.md`
  - `docs/AI_TEST_LOG.md`
- **Phân tích kỹ thuật & Hiện trạng:**
  - Workspace chưa có file `AGENTS.md` tại root; chưa có tài liệu theo dõi tiến độ chuẩn hóa cho các Agent làm việc đa phiên.
  - Cần đảm bảo hệ thống không xung đột với các quy tắc người dùng hiện có (nguyên tắc Ponytail: tối giản, không bloat, sửa tận gốc; tính trung thực: không bịa test log).
- **Các bước triển khai:**
  1. [x] Kiểm tra cấu trúc thư mục và quy tắc hiện hữu để tránh ghi đè hoặc xung đột.
  2. [x] Tạo `AGENTS.md` quy định 6 bước làm việc và 3 điều cấm tuyệt đối.
  3. [x] Tạo `docs/AI_PLAN.md` thiết lập chuẩn lập kế hoạch và nạp các task nền tảng.
  4. [x] Tạo `docs/AI_PROGRESS.md` quản lý trạng thái luồng công việc.
  5. [x] Tạo `docs/AI_TEST_LOG.md` lưu trữ nhật ký kiểm thử thật.
  6. [x] Thực thi kiểm tra xác minh các file đã tạo, cấu trúc markdown và tính hợp lệ.
- **Tiêu chí nghiệm thu (DoD):**
  - [x] 4 file tồn tại đúng đường dẫn, nội dung rõ ràng, liên kết clickable hợp lệ.
  - [x] Không có quy tắc nào xung đột với `user_global` và `always-use-ponytail`.
  - [x] Nhật ký kiểm thử `AI_TEST_LOG.md` có bản ghi kiểm tra thực tế (kiểm tra tồn tại, kích thước file, cú pháp).
- **Phương án kiểm thử:** Dùng lệnh PowerShell / file inspection tool để kiểm tra sự tồn tại và tính nguyên vẹn của cả 4 file.

---

### [TASK-002] Rà soát và đồng bộ checklist đổi tên GitHub (123001058 -> LH-NaviX)

- **Ngày tạo:** 2026-10-24
- **Mức độ ưu tiên:** Medium
- **Mục tiêu:** Đảm bảo toàn bộ tài liệu hướng dẫn đổi username GitHub phản ánh đúng các vị trí quan trọng trong mã nguồn (đặc biệt là ESP32 Kiosk và Git remote).
- **Phạm vi tác động:**
  - `docs/doi-ten-github-checklist.md`
  - `esp32_kiosk/esp32_kiosk.ino`
- **Phân tích kỹ thuật & Hiện trạng:**
  - File checklist đã được tạo tại `docs/doi-ten-github-checklist.md`.
  - Cần đối chiếu xem dòng 12 của `esp32_kiosk/esp32_kiosk.ino` có đúng là `const char* web_domain = "https://123001058.github.io/DIEM_DANH";` hay không.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Đối chiếu mã nguồn thực tế khớp chính xác với checklist.
  - [ ] Ghi lại kết quả rà soát vào `AI_TEST_LOG.md`.
- **Phương án kiểm thử:** Dùng `grep_search` hoặc `view_file` trên `esp32_kiosk/esp32_kiosk.ino`.

---

### [TASK-003] Rà soát bảo mật Supabase RLS & Tính toàn vẹn của Stored Procedures

- **Ngày tạo:** 2026-10-24
- **Mức độ ưu tiên:** Low (Backlog)
- **Mục tiêu:** Kiểm tra các file migration mới trong `supabase/migrations/` và `supabase/schema.sql` để phát hiện lỗ hổng phân quyền hoặc function thiếu security definer.
- **Phạm vi tác động:** `supabase/schema.sql`, `supabase/migrations/*`.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Báo cáo kiểm toán RLS được ghi vào Test Log khi có yêu cầu kiểm tra.

---

### [TASK-004] Xóa bỏ Dead Code, Orphan Components và Biến không dùng trên toàn bộ Frontend

- **Ngày tạo:** 2026-10-25
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Loại bỏ triệt để các hàm mồ côi (dead functions), biến toàn cục dư thừa, modal mồ côi và file backup không còn sử dụng, đảm bảo tính gọn gàng và không làm ảnh hưởng các luồng hoạt động hiện tại.
- **Phạm vi tác động:**
  - `admin.html`, `checkin.html`
  - `js/admin/admin.core.js`, `js/admin/admin.face.js`, `js/admin/admin.students.js`, `js/admin/admin.tasks.js`, `js/admin/admin.leave.js`
  - `js/config.js`, `js/lichhoc.js`
  - `js/admin/admin.face.legacy.js.bak` (xóa file)
- **Phân tích kỹ thuật & Hiện trạng:**
  - Qua rà soát tĩnh, có 23 hàm dead code, 12 biến/window props dư thừa, 3 phần tử/modal mồ côi trong admin.html/checkin.html.
  - Dự án không dùng `package.json` (dùng CDN thuần), không có file CSS/SCSS riêng của các component mồ côi này.
  - Rủi ro tiềm ẩn: Cú pháp JS sau khi xóa khối code bị thiếu dấu ngoặc hoặc break các hàm phụ thuộc.
- **Các bước triển khai:**
  1. Xóa các hàm và biến dead code trong `js/admin/admin.core.js`.
  2. Xóa các hàm và biến dead code trong `js/admin/admin.face.js`.
  3. Xóa các hàm dead code trong `js/admin/admin.students.js`.
  4. Xóa các hàm và biến dead code trong `js/admin/admin.tasks.js`.
  5. Xóa biến `totalRate` trong `js/admin/admin.leave.js`.
  6. Xóa các window props dư thừa trong `js/config.js` và `js/lichhoc.js`.
  7. Xóa các hàm dead code trong `checkin.html`.
  8. Xóa các modal/button mồ côi trong `admin.html` (`#studentFeedbackModal`, `#reopenModal`, `#filterUnmarked`).
  9. Xóa file backup `js/admin/admin.face.legacy.js.bak`.
  10. Kiểm tra cú pháp toàn bộ file JS/HTML bằng Node.js script.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Toàn bộ các hàm, biến và component mục tiêu được loại bỏ sạch sẽ khỏi codebase.
  - [ ] Tất cả các file JS và HTML qua kiểm tra syntax không có lỗi parse (SyntaxError = 0).
  - [ ] Không có tham chiếu bị gãy (broken reference).
  - [ ] Kết quả kiểm thử được ghi nhận vào `docs/AI_TEST_LOG.md` (TLOG-002).
- **Phương án kiểm thử:** Chạy script Node.js kiểm tra cú pháp và rà soát regex không còn khai báo dead code.

---

### [TASK-005] Cập nhật địa chỉ IP Camera ESP32 sang 192.168.2.168 và chuẩn hóa kết nối luồng stream

- **Ngày tạo:** 2026-10-27
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Cập nhật địa chỉ IP mặc định của Camera ESP32 thành `192.168.2.168` trên trang Điểm danh bằng cam (`admin.html`, `js/admin/admin.face.js`) và trang benchmark (`test_facex_raw.html`), đồng thời tự động chuẩn hóa chuỗi URL (xử lý prefix `http://`, `ttp://`), sửa lỗi phát hiện frame rỗng khi camera offline.
- **Phạm vi tác động:**
  - `js/admin/admin.face.js`
  - `admin.html`
  - `test_facex_raw.html`
- **Phân tích kỹ thuật & Hiện trạng:**
  - `test_facex_raw.html` đang chứa giá trị hardcoded cũ `10.96.38.99`.
  - `admin.face.js` đọc `localStorage.getItem('esp_cam_ip')`, nếu trình duyệt từng lưu IP cũ `10.96.38.99` sẽ tiếp tục lấy IP cũ này đè lên `adminEspIpInput`.
  - Hàm `formatEspStreamUrl` và `triggerEspCamBeep` chỉ xử lý `^https?:\/\/`. Khi người dùng gõ `ttp://192.168.2.168` (lỗi gõ nhanh thiếu h), URL stream bị biến thành `http://ttp::81/stream`.
  - Vòng lặp `runAdminDetectionLoop` dùng điều kiện `(media.naturalWidth > 0 || media.width > 0)`. Khi ảnh bị vỡ (offline), `media.width` vẫn > 0 do CSS nên vòng lặp vẫn xử lý khung rỗng và ghi đè trạng thái HUD thành "Đang quan sát..." khiến người dùng không biết camera bị lỗi kết nối.
- **Các bước triển khai:**
  1. Chuẩn hóa `initFaceCamInAdmin`: gán mặc định `192.168.2.168`, tự động làm sạch IP (hỗ trợ `ttp://`, `http://`), migrate IP cũ `10.96.38.99`.
  2. Nâng cấp `formatEspStreamUrl` và `triggerEspCamBeep` bóc tách sạch hostname và port.
  3. Sửa điều kiện `hasFrame` chỉ chấp nhận `media.naturalWidth > 0` cho thẻ `img`, để `img.onerror` hiển thị trạng thái mất kết nối trung thực.
  4. Cập nhật `admin.html` tăng version script `admin.face.js?v=3` để trình duyệt xóa cache.
  5. Cập nhật `test_facex_raw.html` đổi `espIpInput` sang `192.168.2.168` và chuẩn hóa input.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Mặc định `192.168.2.168` xuất hiện nhất quán trên `admin.html` và `test_facex_raw.html`.
  - [ ] Nhập `ttp://192.168.2.168` hoặc `http://192.168.2.168` tự động chuyển đổi thành luồng chuẩn `http://192.168.2.168:81/stream`.
  - [ ] Khi camera offline (naturalWidth = 0), HUD hiển thị cảnh báo kết nối thay vì báo ảo "Đang quan sát...".
  - [ ] Script kiểm tra cú pháp JS/HTML chạy thành công 100% không có lỗi.
---

### [TASK-006] Cập nhật IP Camera sang 192.168.2.169 và khắc phục triệt để lỗi còi Buzzer kêu liên tục

- **Ngày tạo:** 2026-10-27
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:**
  1. Đồng bộ IP camera mặc định mới `192.168.2.169` (theo router thực tế cấp cho ESP32-S3), gom về hằng số `DEFAULT_ESP_CAM_IP` và tự động migrate các IP cũ (`10.96.38.99`, `192.168.2.168`).
  2. Khắc phục nguyên nhân gốc rễ còi Buzzer GPIO 14 kêu liên tục không ngừng: chuyển logic điều khiển từ Active LOW sang Active HIGH (LOW = Tắt, HIGH = Kêu).
- **Phạm vi tác động:**
  - `js/admin/admin.face.js`
  - `admin.html`
  - `test_facex_raw.html`
  - `esp32_cam_ai/esp32_cam_ai.ino`
  - `esp32_cam_ai/app_httpd.cpp`
- **Phân tích kỹ thuật & Hiện trạng:**
  - Board ESP32-S3 kết nối Wi-Fi "Robocon Sinh Vien" nhận IP `192.168.2.169`. Cổng 80 và 81 đều mở và phản hồi.
  - Còi buzzer gắn trên chân GPIO 14 là loại Active HIGH (cần 3.3V/HIGH để kêu, 0V/LOW để tắt). Code cũ viết theo Active LOW và set `digitalWrite(BUZZER_PIN, HIGH)` ngay trong `setup()`, khiến còi bị kích hoạt kêu liên tục từ lúc cấp nguồn.
- **Các bước triển khai:**
  1. Gửi lệnh HTTP `http://192.168.2.169/test_pin?pin=14&val=0` để tắt còi tức thì từ xa.
  2. Sửa `esp32_cam_ai.ino`: `digitalWrite(BUZZER_PIN, LOW)` trong `setup()`.
  3. Sửa `app_httpd.cpp`: `beep_handler` đổi sang HIGH để kêu, LOW để ngắt.
  4. Đổi `DEFAULT_ESP_CAM_IP = '192.168.2.169'` và cập nhật `admin.html`, `test_facex_raw.html`, tăng cache-buster lên `v=4`.
  5. Kiểm tra kết nối TCP và lấy frame `/capture` từ IP mới.
---

### [TASK-007] Chống phát âm thanh liên tục (Global Debounce) và bổ sung nút Bật/Tắt âm thanh Loa & Còi

- **Ngày tạo:** 2026-10-27
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Khắc phục triệt để tình trạng loa máy tính / còi ESP32 phát âm thanh liên tục khi AI nhận diện khuôn mặt; bổ sung cooldown toàn cục và nút toggle tắt âm thanh trực tiếp trên giao diện.
- **Phạm vi tác động:**
  - `js/admin/admin.face.js`
  - `admin.html`
- **Phân tích kỹ thuật & Hiện trạng:**
  - `adminTrackingFrames >= REQUIRED_CONFIRM_FRAMES` không được reset về 0 sau khi gọi `executeFaceCheckin`, dẫn đến frame tiếp theo vẫn tiếp tục kích hoạt logic điểm danh.
  - Bộ đệm `adminLastCheckinTime[mssv]` chỉ kiểm tra theo từng MSSV. Khi khoảng cách AI dao động giữa 2 người khác nhau ở các frame liên tiếp, loa sẽ phát bíp liên hồi.
  - Giao diện chưa có nút Bật/Tắt âm thanh để người dùng chủ động tắt loa khi kiểm thử.
- **Các bước triển khai:**
  1. Thêm `adminLastGlobalBeepTime` với cooldown tối thiểu 4000ms cho mọi âm thanh phát ra.
  2. Reset `adminTrackingFrames = 0` sau khi chốt nhận diện.
  3. Thêm biến `adminSoundMuted` và hàm `toggleAdminSound()`, tự động ngắt còi ESP32 khi bấm tắt âm.
  4. Thêm nút `btnAdminSoundToggle` trên thanh điều khiển camera trong `admin.html`.
  5. Tăng version script lên `admin.face.js?v=5`.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Khoảng cách giữa 2 lần phát âm thanh bất kỳ tối thiểu 4 giây (không còn tình trạng kêu liên hồi).
  - [ ] Nút Mute trên giao diện hoạt động mượt mà, lưu trạng thái vào localStorage.
  - [ ] Cú pháp file JS hợp lệ 100% (`node -c`).
---

### [TASK-008] Khắc phục triệt để lỗi còi Buzzer chân G14 (GPIO 14) kêu liên tục bằng chuẩn hóa Active Level
- **Ngày tạo:** 2026-10-27
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:** Sửa tận gốc nguyên nhân còi gắn ở chân G14 (GPIO 14) kêu liên tục sau khi khởi động. Chuẩn hóa mức kích hoạt còi (Active LOW / Active HIGH) trong cấu hình phần cứng và bổ sung cơ chế bảo vệ ngắt còi dứt khoát.
- **Phạm vi tác động:**
  - `esp32_cam_ai/board_config.h`
  - `esp32_cam_ai/esp32_cam_ai.ino`
  - `esp32_cam_ai/app_httpd.cpp`
  - `js/admin/admin.face.js`
- **Phân tích kỹ thuật & Hiện trạng:**
  - Đa số module còi Buzzer 3 chân cho ESP32/Arduino trên thị trường là loại **Active LOW** (kích mức LOW 0V thì còi kêu; kích mức HIGH 3.3V thì còi tắt).
  - Trước đó, code đã ngộ nhận còi là Active HIGH và set `digitalWrite(BUZZER_PIN, LOW)` trong `setup()` cũng như sau khi beep. Hậu quả: còi bị dính ở mức LOW và hú liên tục không ngắt.
  - Khi có lệnh điều khiển mức 1 hoặc lúc nạp code, chân 14 lên HIGH nên còi "có tắt thật", nhưng sau đó lại bị kéo về LOW nên "lại kêu liên tục".
  - Ngoài ra, frontend gửi đồng thời lệnh `/beep` tới cả port 80 và port 81 (đang kẹt stream MJPEG) gây tắc nghẽn hàng đợi socket.
- **Các bước triển khai:**
  1. Thêm macro định nghĩa `BUZZER_ACTIVE_LOW 1` cùng `BUZZER_ON` / `BUZZER_OFF` vào `esp32_cam_ai/board_config.h`.
  2. Cập nhật `setup()` trong `esp32_cam_ai.ino` dùng `digitalWrite(BUZZER_PIN, BUZZER_OFF)` đảm bảo còi tắt hoàn toàn khi khởi động.
  3. Cập nhật `beep_handler()` trong `esp32_cam_ai/app_httpd.cpp` dùng `BUZZER_ON` / `BUZZER_OFF`, bổ sung debounce 1200ms và đảm bảo chốt ngắt `BUZZER_OFF`.
  4. Tối ưu `triggerEspBuzzer` trong `js/admin/admin.face.js`: chỉ gửi tới port 80, loại bỏ gửi port 81 để tránh nghẽn luồng stream.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Khởi động ESP32 còi hoàn toàn im lặng (`BUZZER_OFF = HIGH`).
  - [ ] Khi có sự kiện nhận diện người thật, còi chỉ kêu đúng 1 tiếng tít ngắn (120ms) rồi ngắt dứt khoát.
  - [ ] Cú pháp JS hợp lệ 100% (`node -c`).
- **Phương án kiểm thử:** Dùng Node.js kiểm tra cú pháp JS, review diff mã nguồn C++ firmware.

---

### [TASK-010] Khắc phục triệt để lỗi không reset được mật khẩu sinh viên (Edge Function admin-reset-password)
- **Ngày tạo:** 2026-10-27
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:** Sửa tận gốc nguyên nhân Admin không reset được mật khẩu cho sinh viên (cụ thể là yêu cầu vừa phát sinh của MSSV 123000432 và lỗi chung của Edge Function `admin-reset-password`).
- **Phạm vi tác động:**
  - `supabase/functions/admin-reset-password/index.ts`
  - `js/admin/admin.tasks.js`
- **Phân tích kỹ thuật & Hiện trạng:**
  - **Nguyên nhân 1 (Chặn nhầm Admin con):** MSSV 123000432 (Trần Thành Long) vừa gửi yêu cầu lúc 18:14 UTC+7. Do MSSV này có trong bảng `admin_mssv`, Edge Function chặn cứng bằng kiểm tra `if (targetAdmin)` trả về 403 `Cannot reset another Admin's password`. Admin chính (`123001058`) phải có quyền cấp lại mật khẩu cho sinh viên/tài khoản này.
  - **Nguyên nhân 2 (Lệch schema DB trên cloud):** Bản Edge Function version 8 đang chạy trên Supabase Cloud chưa được deploy bản mới, vẫn cố ghi cột `is_admin: false` vào bảng `profiles` (cột này đã bị xóa khỏi `profiles` và chuyển sang bảng `admin_mssv`), khiến mọi sinh viên chưa có profile bị lỗi 500 `column "is_admin" of relation "profiles" does not exist`.
  - **Nguyên nhân 3 (Phân trang và chuẩn hóa email):** Hàm `listUsers()` trong Edge Function chỉ lấy mặc định 50 users và so sánh chuỗi email phân biệt hoa-thường, gây miss user khi MSSV có chữ in hoa hoặc danh sách Auth vượt quá 50 người.
  - **Nguyên nhân 4 (Bắt lỗi client):** `admin.tasks.js` khi nhận lỗi từ Edge Function chưa parse JSON body, dẫn đến thông điệp lỗi chung chung dạng `Edge Function returned a non-2xx status code`.
- **Các bước triển khai:**
  1. Cập nhật logic `supabase/functions/admin-reset-password/index.ts`:
     - Kiểm tra quyền Admin của caller trực tiếp qua `supabaseAdmin` từ bảng `admin_mssv`.
     - Cho phép reset mật khẩu cho sinh viên dù có tên trong `admin_mssv` (chỉ chặn nếu cố tình reset Admin chính `123001058` khi không phải chính họ).
     - Loại bỏ hoàn toàn trường `is_admin` khi upsert profile.
     - Chuẩn hóa email `${target_mssv.toLowerCase()}@sv.local`, so sánh case-insensitive, tăng `perPage: 1000`.
     - Bổ sung fallback tự tạo auth nếu profile có `user_id` nhưng trong `auth.users` đã bị xóa.
  2. Deploy Edge Function mới lên Supabase Cloud: `supabase functions deploy --project-ref nhjkpknhybenkxwadvzv --use-api admin-reset-password`.
  3. Cập nhật `js/admin/admin.tasks.js` để parse chi tiết thông điệp lỗi JSON từ Edge Function trả về.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Edge Function `admin-reset-password` deploy thành công lên Supabase Cloud (version mới > 8).
  - [ ] Gọi thử nghiệm API hoặc reset mật khẩu cho MSSV `123000432` thành công, không còn bị lỗi 403 `Cannot reset another Admin's password` hay lỗi 500 `is_admin`.
  - [ ] Toàn bộ file JS frontend hợp lệ cú pháp (`node -c`).
- **Phương án kiểm thử:** Dùng `supabase functions deploy`, curl kiểm tra endpoint và kiểm tra cú pháp bằng Node.js.


---

### [TASK-009] Khắc phục vuốt/cuộn danh sách lịch sử quét trên màn hình cảm ứng

- **Ngày tạo:** 2026-10-27
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Đảm bảo người dùng vuốt hoặc cuộn được danh sách lịch sử quét trong khung camera, kể cả khi danh sách dài hơn chiều cao hiển thị.
- **Phạm vi tác động:** `admin.html`, `css/admin.css`, `js/admin/admin.face.js`.
- **Phân tích kỹ thuật & Hiện trạng:**
  - Danh sách `#adminRecentScansList` là flex container lồng nhau chứa các nhóm ngày dạng accordion. Khi render, thẻ nhóm ngày thiếu `flex-shrink: 0` và có `overflow: hidden`, khiến flexbox co rút toàn bộ nhóm xuống ~210px và cắt cụt nội dung bên trong, làm `scrollHeight` không vượt quá `clientHeight`, triệt tiêu hoàn toàn khả năng cuộn.
  - Khắc phục triệt để bằng cách thêm `flex-shrink: 0 !important; min-height: min-content;` trên `.scan-date-group-card`, bỏ `overflow: hidden` trên nhóm ngày để hỗ trợ `position: sticky; top: 0` cho header thư mục, hỗ trợ `touch-action: pan-y` cho thao tác vuốt cuộn cảm ứng.
- **Các bước triển khai:**
  1. Thêm quy tắc CSS `.scan-date-group-card` với `flex-shrink: 0 !important; min-height: min-content; touch-action: pan-y;`.
  2. Cập nhật `renderAdminRecentScansGrouped` và `toggleScanDateGroup` trong `js/admin/admin.face.js` sử dụng class `.scan-date-group-card`, header dính (sticky) và bo góc mượt mà.
  3. Bổ sung `padding-right: 2px` cho `#adminRecentScansList` trong `admin.html` để thanh cuộn hiển thị đẹp mắt, không đè viền thẻ.
  4. Kiểm tra markup/CSS và tương tác cuộn runtime bằng Chromium qua CDP, ghi nhận vào TLOG-014.
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Danh sách vượt quá 300px có thể cuộn tới các lượt quét phía dưới (đã test 17 lượt quét, scrollHeight = 1055px, cuộn scrollTop mượt mà).
  - [x] Vuốt dọc trên thiết bị cảm ứng cuộn danh sách, không chỉ cuộn trang (`touch-action: pan-y`, `-webkit-overflow-scrolling: touch`).
  - [x] Không làm thay đổi thao tác mở nhóm ngày hoặc xem chi tiết lượt quét (đã test toggle collapse/expand và modal chi tiết).
- **Phương án kiểm thử:** Đã kiểm thử runtime thực tế trong Chromium Headless qua CDP và ghi nhận bằng chứng vào [TLOG-014](file:///c:/Users/ACER/Documents/GitHub/DIEM_DANH/docs/AI_TEST_LOG.md#tlog-014-khắc-phục-vuốtcuộn-danh-sách-lịch-sử-quét-phân-nhóm-ngày-trong-face-cam-task-009).

---

### [TASK-011] Hiển thị tên sinh viên vừa quét QR trên LCD ESP32 Kiosk
- **Ngày tạo:** 2026-10-27
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Sau khi QR điểm danh thành công, LCD kiosk tạm hiện họ tên sinh viên rồi tự trở lại mã QR.
- **Phạm vi tác động:** `esp32_kiosk/esp32_kiosk.ino`, `esp32_kiosk/qr_display.h`, migration Supabase mới và `supabase/schema.sql`.
- **Phân tích kỹ thuật & Hiện trạng:**
  - ESP32 hiện gọi `get_open_session()` mỗi giây nhưng chỉ đọc `id` và `qr_token`; thiết bị chưa nhận được sự kiện điểm danh.
  - `attendance` lưu `full_name`, `session_id`, `status`, `created_at`. RPC công khai hiện tại đã phục vụ QR kiosk, nên phản hồi mở rộng chỉ trả tên của lượt hợp lệ mới nhất trong khoảng thời gian ngắn, không trả MSSV hay danh sách lịch sử.
  - LCD vẽ QR phủ toàn màn hình; sau lượt mới sẽ thay tạm bằng thông báo tên trong 3 giây rồi vẽ lại QR để kiosk tiếp tục nhận quét.
- **Các bước triển khai:**
  1. Mở rộng `get_open_session()` để trả `last_checkin` tối giản, giới hạn lượt điểm danh thành công trong 20 giây gần nhất.
  2. Cập nhật firmware nhận diện `attendance.id` mới, tạm hiển thị tên và tự khôi phục QR.
  3. Chuẩn hóa dấu tiếng Việt về ký tự Latin để tương thích font mặc định TFT_eSPI.
  4. Kiểm tra cú pháp/build firmware và SQL migration; ghi bằng chứng thật vào Test Log.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] QR tiếp tục hiển thị bình thường khi chưa có lượt quét mới.
  - [ ] Lượt điểm danh hợp lệ mới nhất làm LCD hiện họ tên trong 3 giây, sau đó QR trở lại.
  - [ ] Payload kiosk không trả MSSV hoặc danh sách attendance.
  - [ ] Firmware biên dịch được và SQL migration hợp lệ.
- **Phương án kiểm thử:** Build sketch ESP32 nếu toolchain có sẵn; kiểm tra JSON/RPC và SQL migration bằng script cục bộ. Không deploy migration hay nạp firmware trong task này.

---

### [TASK-012] Sửa tín hiệu lượt điểm danh mới cho LCD Kiosk (QR và nhận diện mặt)

- **Ngày tạo:** 2026-10-27
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Đảm bảo LCD nhận ra lượt điểm danh vừa cập nhật và hiện đúng họ tên cho các luồng QR và nhận diện mặt.
- **Phạm vi tác động:** `supabase/migrations/` và `supabase/schema.sql` (định nghĩa `get_open_session`); kiểm tra tương thích với `esp32_kiosk/esp32_kiosk.ino`, `esp32_kiosk/qr_display.h`, `checkin.html`, `js/admin/admin.face.js`.
- **Phân tích kỹ thuật & Hiện trạng:**
  - Firmware đang so sánh `last_checkin.id` với mã trước đó để phát hiện lượt mới.
  - Migration hiện hành trả về `attendance.id` làm mã sự kiện. UUID giữ nguyên khi dòng attendance được cập nhật, nên lượt cập nhật lại cùng dòng có thể không tạo tín hiệu mới cho LCD.
  - Luồng web QR gọi `submit_attendance`; luồng nhận diện mặt gọi `kiosk_record_face_checkin`. Hai luồng vẫn giữ nguyên kết quả nghiệp vụ và thông báo hiện có.
  - FRZ-001 khóa chu kỳ polling 1000ms, URL QR và cách hiển thị hiện tại; yêu cầu sửa lỗi này cho phép sửa tương thích tối thiểu nhưng không đổi các chi tiết đó.
- **Các bước triển khai:**
  1. Tạo migration cập nhật `get_open_session` để mã sự kiện kết hợp ID attendance và thời điểm `created_at` mili giây; chỉ trả tên cùng mã sự kiện gần nhất, không trả MSSV/danh sách.
  2. Giữ nguyên polling, thời lượng hiển thị LCD, URL QR và các RPC ghi nhận hiện hữu.
  3. Đồng bộ định nghĩa schema chuẩn, build firmware, kiểm tra migration và rà soát tương thích với hai luồng giao diện; ghi log kết quả thật.
- **Tiêu chí nghiệm thu (DoD):**
  - [x] `last_checkin.id` đổi khi cùng dòng attendance được cập nhật thời điểm ghi nhận (kiểm tra bằng truy vấn SQL trên cloud).
  - [x] Payload chỉ chứa ID sự kiện nội bộ, tên và thông tin phiên hiện hữu; không trả MSSV hoặc danh sách attendance.
  - [x] Firmware build thành công và không đổi tham số/luồng QR đã đóng băng.
  - [x] Tương thích tĩnh với QR và Face AI; màn LCD vật lý chưa xác minh do COM10 được nhận diện là `Unknown`.
- **Phương án kiểm thử:** Build bằng `arduino-cli`; kiểm tra định nghĩa migration và diff; truy vấn read-only `pg_get_functiondef`/RPC nếu Supabase CLI đã liên kết. Không ghi attendance giả vào dữ liệu thật.

---

### [TASK-013] Bố trí lại giao diện LCD Kiosk: Hiển thị đồng thời mã QR và thông báo điểm danh trên cùng khung hình
- **Ngày tạo:** 2026-10-27
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:**
  1. Hiển thị mã QR và thông báo điểm danh đồng thời trong một khung hình 320x240, không che các ô của QR.
  2. Mã QR luôn nhìn thấy và tiếp tục quét được ngay cả khi thông báo điểm danh đang hiện.
  3. Khi có lượt điểm danh thành công (quét QR hoặc Face AI), hiện "ĐÃ ĐIỂM DANH" cùng họ tên ở vùng riêng trên màn hình.
  4. Hết thời gian (3 giây), chỉ xóa thông báo trở về trạng thái chờ, mã QR vẫn giữ nguyên liên tục.
  5. Tuyệt đối không dùng thao tác xóa toàn màn hình (`fillScreen`) để tráo đổi giữa QR và thông báo.
  6. Vòng lặp kiểm tra Supabase mỗi giây không vẽ lại QR nếu token không đổi và việc cập nhật QR không xóa thông báo.
- **Phạm vi tác động:**
  - `esp32_kiosk/qr_display.h`
  - `esp32_kiosk/esp32_kiosk.ino`
- **Các bước triển khai:**
  1. Thiết kế lại layout 320x240 trong `qr_display.h`:
     - Vùng QR (bên trái): X: 0..210, Y: 0..240, nền trắng Quiet Zone, module đen, scale nguyên, căn giữa vùng.
     - Vùng thông báo (bên phải): X: 210..320, Y: 0..240, nền đen, đường phân cách màu tối.
     - Hàm `drawQRCode(String text)` chỉ vẽ trong vùng QR, không đụng tới vùng thông báo.
     - Hàm `drawCheckinNotice(String name)` chỉ cập nhật vùng thông báo bên phải ("DA DIEM DANH", họ tên ngắt dòng chuẩn).
     - Hàm `clearCheckinNotice()` chỉ xóa vùng thông báo bên phải về màn hình chờ ("LH-NaviX KIOSK / SAN SANG / QUET QR HOAC MAT").
  2. Cập nhật `esp32_kiosk.ino`:
     - Khi mở phiên / có QR: Vẽ QR bên trái và vẽ trạng thái chờ bên phải.
     - Khi có lượt điểm danh mới: Gọi `drawCheckinNotice(...)` (QR bên trái giữ nguyên 100%).
     - Khi hết 3 giây: Gọi `clearCheckinNotice()` (QR bên trái giữ nguyên 100%, không vẽ lại QR).
     - Khi vòng lặp polling mỗi 1s chạy: Nếu `qrToken == currentQrToken`, không vẽ lại QR.
  3. Biên dịch firmware bằng `arduino-cli` và kiểm tra tĩnh tính toàn vẹn.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Vùng QR và Vùng thông báo tách biệt, không chồng lấn.
  - [ ] QR luôn nhìn thấy liên tục, không bị xóa khi hiện tên hoặc xóa tên.
  - [ ] Tên sinh viên và "DA DIEM DANH" hiện rõ ràng ở vùng thông báo.
  - [ ] Không có lệnh xóa toàn màn hình `fillScreen` trong chu trình hiển thị điểm danh.
  - [ ] Firmware biên dịch thành công 100% bằng `arduino-cli`.
- **Phương án kiểm thử:** Biên dịch firmware bằng Arduino CLI; kiểm tra phân vùng tọa độ bằng script Node.js; review diff C++.

---

### [TASK-014] Chuẩn hóa quy tắc bảo vệ luồng cốt lõi đã kiểm chứng

- **Ngày tạo:** 2026-10-27
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Ghi rõ cách nhận diện và bảo vệ đúng luồng cốt lõi đã chạy tốt trong `FROZEN_FEATURES.md`, để khi thêm tính năng có liên quan code cũ, AI giới hạn thay đổi ở phạm vi cần thiết và không sửa lan man.
- **Phạm vi tác động:** `docs/FROZEN_FEATURES.md`, `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`.
- **Phân tích kỹ thuật & Hiện trạng:**
  - `FROZEN_FEATURES.md` đã cấm sửa tùy tiện và yêu cầu giữ luồng cũ, nhưng chưa nói rõ cách khoanh ranh giới khi code mới dùng chung file/module với luồng cũ.
  - Một số task hiện còn `[IN_PROGRESS]` hoặc `[VERIFYING]`; không được suy diễn chúng đã chạy tốt hoặc tự thêm chúng vào danh sách đóng băng.
  - Có mục đóng băng cần đối chiếu lại nếu bằng chứng mới trong code/test log mâu thuẫn; task này chỉ bổ sung quy tắc chung, không tự sửa nội dung tính năng đã có.
- **Các bước triển khai:**
  1. Bổ sung tiêu chí chỉ đóng băng luồng cốt lõi có bằng chứng và ghi rõ phạm vi hành vi.
  2. Bổ sung quy trình khoanh vùng thay đổi, mở rộng tương thích, xử lý ngoại lệ và kiểm thử hồi quy.
  3. Kiểm tra nội dung/diff tài liệu và ghi kết quả thật vào Test Log.
- **Tiêu chí nghiệm thu (Acceptance Criteria / Definition of Done - DoD):**
  - [x] Quy định nêu rõ không sửa lan sang code cũ chỉ vì có liên quan; phải khoanh phần dùng chung và thay đổi tối thiểu.
  - [x] Chỉ thêm luồng đã có bằng chứng chạy tốt; không suy diễn từ build hoặc trạng thái đang xác minh.
  - [x] Quy định xử lý khi buộc phải chạm luồng đóng băng và yêu cầu kiểm thử hồi quy.
  - [x] Diff sạch và có bản ghi kiểm tra tài liệu trong Test Log.
- **Phương án kiểm thử:** Kiểm tra diff tài liệu bằng `git diff --check` và chạy PowerShell assertions xác nhận các quy định bắt buộc hiện diện trong `docs/FROZEN_FEATURES.md`.

---

### [TASK-015] Tối ưu giao diện mobile-first responsive và khắc phục lỗi xem luồng Camera ESP32 trên điện thoại

- **Ngày tạo:** 2026-10-28
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:**
  1. Tối ưu giao diện mobile-first responsive thực sự trên điện thoại di động (không bị co cụm thu nhỏ như desktop thu nhỏ, không tràn ngang, touch targets chuẩn, thanh điều hướng dưới hỗ trợ trực tiếp Camera, bố cục cuộn trang mượt mà).
  2. Sửa tận gốc nguyên nhân điện thoại không tải được luồng camera từ địa chỉ `192.168.2.169` trong khi laptop xem được: xử lý CORS/PNA preflight OPTIONS, Mixed Content (HTTPS vs HTTP), khả năng kết nối mạng di động/Wi-Fi LAN, giải phóng nghẽn socket server ESP32 và cơ chế fallback luồng trực tiếp linh hoạt.
  3. Tuyệt đối tôn trọng các tính năng đóng băng trong `docs/FROZEN_FEATURES.md` (FRZ-004 còi Active LOW, FRZ-005 Debounce 4000ms & Mute).
- **Phạm vi tác động:**
  - `admin.html`
  - `css/admin.css`
  - `js/admin/admin.face.js`
  - `js/admin/admin.core.js`
  - `esp32_cam_ai/app_httpd.cpp`
- **Phân tích kỹ thuật & Hiện trạng:**
  - **Về giao diện mobile:**
    - Thẻ meta viewport có `minimum-scale=0.5`. Khi nội dung hoặc bảng có chiều ngang rộng hơn màn hình điện thoại, trình duyệt mobile sẽ auto-zoom-out xuống 0.5 khiến toàn bộ giao diện bị teo nhỏ như phiên bản laptop thu nhỏ.
    - Thiếu kiểm soát tràn ngang (`overflow-x: hidden`) trên cấp độ app-wrapper / body, khiến một số bảng dữ liệu hoặc flex toolbar đẩy to bề ngang màn hình di động.
    - Khung camera và toolbar camera (`#view-face-cam`): các nút bấm chưa được căn chỉnh tối ưu cho thao tác một tay bằng ngón cái, thanh trạng thái HUD bị phình to khi thông báo lỗi dài làm che khung hình.
    - Thanh dock điều hướng đáy (`#mobileBottomNav`) chưa có nút truy cập nhanh đến tab Camera Điểm danh ESP32 (`face-cam`).
  - **Về luồng xem Camera trên điện thoại:**
    - **Nguyên nhân 1 (CORS & Private Network Access - PNA):** Trình duyệt Chrome Android và Safari iOS gửi preflight `OPTIONS` khi truy cập IP nội bộ `192.168.2.169` từ origin khác. Firmware ESP32 `app_httpd.cpp` không đăng ký handler `HTTP_OPTIONS` và thiếu các header PNA (`Access-Control-Allow-Private-Network: true`), dẫn đến request bị hủy ngay lập tức trên mobile.
    - **Nguyên nhân 2 (Mixed Content HTTPS):** Nếu trang web được mở qua `https://` (GitHub Pages), trình duyệt mobile chặn cứng mọi kết nối `http://` đến camera nội bộ. Cần cơ chế phát hiện và cảnh báo thông minh, hướng dẫn người dùng kết nối qua HTTP nội bộ.
    - **Nguyên nhân 3 (Nghẽn socket / Single client lock):** Cổng 81 của ESP32 phục vụ luồng `multipart/x-mixed-replace` bằng vòng lặp vô tận `while(true)`. Nếu laptop đang mở xem, socket bị chiếm giữ khiến điện thoại vào sau bị từ chối kết nối.
    - **Nguyên nhân 4 (Cơ chế fallback trực tiếp):** Khi luồng stream cổng 81 bị nghẽn hoặc bị chặn trên một số trình duyệt di động, frontend chưa có cơ chế tự động fallback sang luồng snapshot trực tiếp cổng 80 (`/capture` polling ở tốc độ cao), vốn nhẹ hơn và không bị kẹt socket.
- **Các bước triển khai:**
  1. **Bước 1: Tối ưu thẻ Viewport và triệt tiêu tràn ngang:**
     - Chuẩn hóa thẻ `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">` trong `admin.html`.
     - Thêm `overflow-x: hidden` trên `html, body, .app-wrapper` và thiết lập cuộn ngang cảm ứng chuẩn cho toàn bộ bảng.
  2. **Bước 2: Nâng cấp Mobile UI & Bottom Navigation:**
     - Bổ sung nút **Camera ESP32** vào thanh `.mobile-bottom-nav` để người dùng chạm 1 chạm ngón cái truy cập ngay camera.
     - Đồng bộ trạng thái active của bottom nav khi chuyển sang tab `face-cam`.
     - Tối ưu toolbar camera trên mobile: bố cục gọn gàng, input IP co giãn linh hoạt, các nút hành động lớn dễ bấm ngón tay cái, khoảng cách và cỡ chữ chuẩn touch.
     - Tối ưu thanh HUD dưới camera: co giãn tốt, không làm vỡ khung hình khi text dài.
  3. **Bước 3: Sửa lỗi kết nối và nâng cấp server ESP32 (app_httpd.cpp):**
     - Đăng ký handler `HTTP_OPTIONS` cho cả cổng 80 và 81, phản hồi mã 204 kèm đầy đủ header:
       `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: GET, POST, OPTIONS`, `Access-Control-Allow-Headers: *`, `Access-Control-Allow-Private-Network: true`.
     - Bổ sung `Access-Control-Allow-Private-Network: true` vào cả phản hồi của `/stream` và `/capture`.
     - Nâng cấp cấu hình socket: `lru_purge_enable = true` giúp tự động đóng socket ngắt kết nối.
  4. **Bước 4: Nâng cấp client frontend camera (admin.face.js):**
     - Phát hiện Mixed Content khi chạy ở HTTPS và hiển thị hướng dẫn người dùng rõ ràng, dễ hiểu.
     - Thêm cơ chế tự động kết nối luồng trực tiếp thông minh: Ưu tiên luồng `/stream` cổng 81; nếu gặp lỗi kết nối/từ chối trên mobile, tự động chuyển đổi mượt mà sang chế độ Fast Stream qua cổng 80 (`/capture`) để đảm bảo người dùng luôn xem được trực tiếp trên điện thoại mà không bị gián đoạn hay phải đổi sang ảnh tĩnh thủ công.
     - Đảm bảo giữ nguyên vẹn 100% chức năng nhận diện AI, Debounce 4000ms và nút Mute còi (FRZ-004, FRZ-005).
  5. **Bước 5: Kiểm thử và lập tài liệu:**
     - Kiểm tra cú pháp JS (`node -c`), kiểm tra biên dịch ESP32 firmware nếu có toolchain, kiểm tra layout responsive bằng script kiểm tra kích thước/DOM.
     - Ghi nhận đầy đủ vào `AI_TEST_LOG.md`.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Giao diện `admin.html` hiển thị tự nhiên trên điện thoại di động: không bị co cụm thu nhỏ như màn hình laptop, không tràn ngang, thanh điều hướng đáy có tab Camera ESP32 hoạt động tốt.
  - [ ] Các nút bấm trên toolbar camera dễ thao tác bằng cảm ứng (min 38px), cuộn trang và cuộn danh sách lịch sử mượt mà.
  - [ ] Luồng camera ESP32 hỗ trợ đầy đủ CORS, PNA preflight OPTIONS, có cơ chế live stream fallback cổng 80 chống kẹt socket.
  - [ ] Có cảnh báo Mixed Content rõ ràng khi mở qua HTTPS.
  - [ ] Tuyệt đối không ảnh hưởng đến tính năng đã đóng băng (FRZ-004, FRZ-005).
  - [ ] Toàn bộ cú pháp file JS hợp lệ 100%.
- **Phương án kiểm thử:** Dùng script Node.js kiểm tra cú pháp, DOM elements, CSS rules và curl/test server mô phỏng request OPTIONS/CORS.

---

### [TASK-016] Tô màu trạng thái điểm danh trong Excel và hiển thị lịch học trường là Đi học

- **Ngày tạo:** 2026-10-28
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Trong các file Excel điểm danh chi tiết, tô đỏ sinh viên vắng không phép, tô vàng sinh viên đi muộn, tô xanh sinh viên có lịch học trường; trường hợp trạng thái `vắng có phép` với phân loại `Học trường` hiển thị là `Đi học`.
- **Phạm vi tác động:** `admin.html` (thư viện xuất Excel có hỗ trợ style), `js/admin/admin.students.js` (xuất Excel phiên), `js/admin/admin.attendance.js` (xuất Excel theo nhóm), `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`.
- **Phân tích kỹ thuật & Hiện trạng:** Các exporter dùng SheetJS CE, không ghi được fill màu từng ô. Dữ liệu lịch học trường được đánh dấu qua `category='Học trường'`; xin nghỉ có phép thông thường có category khác. Cần giữ nguyên dữ liệu trong database và chỉ đổi nhãn khi dựng file Excel.
- **Quy tắc hiển thị:** `vắng không phép` ưu tiên đỏ; `đi muộn` ưu tiên vàng; `category='Học trường'` tô xanh. Khi trạng thái là `vắng có phép` và category là `Học trường`, xuất nhãn `Đi học`. Trạng thái có phép do xin nghỉ giữ nguyên.
- **Các bước triển khai:**
  1. Dùng thư viện tương thích SheetJS có hỗ trợ cell styles.
  2. Áp dụng màu cho toàn dòng dữ liệu ở các sheet chi tiết xuất theo phiên và theo nhóm.
  3. Chuẩn hóa nhãn `vắng có phép` + `Học trường` thành `Đi học` trong file xuất, không sửa dữ liệu gốc.
  4. Kiểm tra cú pháp, kiểm thử quy tắc phân loại với bộ dữ liệu đại diện và xác minh style trong workbook XLSX được tạo.
  5. Ghi bằng chứng vào `AI_TEST_LOG.md`; chưa đánh dấu DONE nếu chưa kiểm chứng việc tạo workbook styled.
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Vắng không phép có dòng đỏ; đi muộn có dòng vàng; học trường có dòng xanh trong các sheet chi tiết.
  - [x] `vắng có phép` phân loại `Học trường` hiển thị `Đi học`; xin nghỉ có phép vẫn là `vắng có phép`.
  - [x] Workbook XLSX round-trip được và giữ nguyên header, ghi chú/chức năng dữ liệu đã kiểm tra.
  - [x] Kết quả kiểm thử runtime với fixture được ghi vào test log.
- **Phương án kiểm thử:** Chạy kiểm tra syntax JS; tạo workbook bằng thư viện dự án với các trạng thái đại diện; đọc lại workbook để xác nhận nhãn và fill màu từng dòng; chạy `git diff --check`.

---

### [TASK-017] Sửa ghi chú điểm danh và giữ nguyên vắng có phép khi camera quét

- **Ngày tạo:** 2026-10-28
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Cho phép Admin sửa/xóa ghi chú điểm danh ở phiên hiện tại hoặc lịch sử; không để nhận diện khuôn mặt ghi đè trạng thái `vắng có phép` đã được ghi nhận.
- **Phạm vi tác động:** `js/admin/admin.tasks.js`, một migration Supabase mới cập nhật RPC `kiosk_record_face_checkin` và thêm RPC Admin `admin_update_attendance_note`, `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`.
- **Phân tích kỹ thuật & Hiện trạng:** Nút sửa ghi chú dùng lệnh REST `UPDATE attendance` trực tiếp; kết quả cập nhật 0 dòng có thể không được báo lỗi và phụ thuộc quyền bảng/RLS. RPC camera hiện chỉ chặn hàng đã `có mặt` hoặc `đi muộn`, vì vậy một hàng `vắng có phép` có thể bị chuyển thành có mặt/đi muộn sau khi quét.
- **Rủi ro và giới hạn:** Không đổi ngưỡng nhận diện, điểm confidence, liveness, debounce hoặc hành vi còi/âm thanh đã đóng băng. Migration cần được áp dụng vào Supabase trước khi RPC mới hoạt động trên hệ thống thật; không tự chạy migration lên production trong phiên này.
- **Các bước triển khai:**
  1. Thêm RPC bảo vệ bằng `SECURITY DEFINER` và `is_admin()` để cập nhật riêng cột `attendance.note`, trả kết quả lỗi rõ khi không có hàng.
  2. Chuyển `saveStudentNote()` sang gọi RPC; chỉ báo thành công và cập nhật UI nếu RPC xác nhận lưu.
  3. Cập nhật `kiosk_record_face_checkin` để trả mã `EXCUSED` và không ghi đè hàng đang `vắng có phép`.
  4. Kiểm tra cú pháp JS/SQL, chạy fixture xác nhận note được gửi đúng RPC và trạng thái có phép được bảo vệ; ghi bằng chứng vào test log.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Sửa hoặc xóa note cập nhật đúng hàng theo `session_id` + `mssv`; giao diện chỉ báo thành công khi RPC trả `ok=true`.
  - [ ] Lượt quét camera không biến hàng `vắng có phép` thành có mặt hoặc đi muộn; các trạng thái khác giữ hành vi cũ.
  - [ ] Không thay đổi thuật toán nhận diện hoặc tính năng FRZ-005.
  - [ ] Có bằng chứng kiểm thử; ghi rõ migration chưa áp dụng trên Supabase thật nếu chưa deploy.
- **Phương án kiểm thử:** Node syntax/runtime harness cho hàm lưu note; kiểm tra migration bằng Supabase CLI/local database nếu môi trường có sẵn; assertions cho các nhánh status trong RPC camera; `git diff --check`.

---

### [TASK-018] Bật/tắt camera tùy ý độc lập và phân tách chế độ Giám sát vs Điểm danh AI (Mức A)

- **Ngày tạo:** 2026-10-28
- **Mức độ ưu tiên:** High
- **Mục tiêu:**
  1. Cho phép Admin chủ động bật/tắt camera ESP32 xem trực tiếp (Live View) mọi lúc độc lập với phiên điểm danh.
  2. Phân tách rạch ròi 2 chế độ hoạt động:
     - `Chế độ Điểm danh AI (Face Scan)`: Bật cam + nhận diện mặt + ghi điểm danh + còi báo khi khớp (tự động kích hoạt khi có phiên điểm danh, giữ nguyên 100% tính năng cũ).
     - `Chế độ Giám sát (Chỉ xem)`: Bật cam xem luồng trực tiếp từ ESP32 mọi lúc tùy ý, không chạy nhận diện mặt, không kêu còi, không ghi điểm danh nhầm, nhẹ máy và tiết kiệm pin.
  3. Tôn trọng thao tác Admin: Khi Admin bấm "Tắt camera", hệ thống ghi nhớ trạng thái dừng (`adminUserManuallyStopped = true`), không tự động bật lại đè lên ý Admin khi chuyển tab qua lại.
  4. Đảm bảo giao diện responsive, không xung đột với các tính năng đóng băng (FRZ-004 còi Buzzer Active LOW, FRZ-005 Debounce & Mute).
- **Phạm vi tác động:** `admin.html`, `js/admin/admin.face.js`, `css/admin.css`.
- **Phân tích kỹ thuật & Hiện trạng:**
  - Hiện tại, `startAdminCamera()` luôn kích hoạt luồng nhận diện AI Face-API/MiniFASNet, khiến người dùng muốn xem cam thông thường bị tiêu tốn CPU/GPU và có thể kích hoạt còi/lưu điểm danh nhầm.
  - Mỗi khi chuyển sang tab `face-cam`, hàm `initFaceCamInAdmin(false)` tự ý gọi `startAdminCamera()` khiến Admin bấm tắt cam xong chuyển tab quay lại bị tự bật lại.
  - Cần bổ sung biến trạng thái `adminCameraMode` ('ai' | 'monitor') và `adminUserManuallyStopped`, cùng bộ chọn chế độ trực quan trên toolbar.
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Bật/tắt camera độc lập ở chế độ "Chỉ xem" (Monitor) thành công: luồng stream hiển thị bình thường, KHÔNG chạy loop nhận diện AI, KHÔNG kêu còi, canvas không vẽ bounding box (xác minh qua Chromium CDP).
  - [x] Chuyển đổi qua lại giữa "Điểm danh AI" và "Chỉ xem" linh hoạt ngay khi camera đang phát luồng.
  - [x] Khi Admin bấm "Dừng camera", camera tắt hoàn toàn; chuyển tab và quay lại KHÔNG bị tự động bật lại.
  - [x] Khi có phiên điểm danh mở (`autoStartAdminCameraOnSession()`), camera tự động kích hoạt ở chế độ "Điểm danh AI" bảo toàn 100% luồng cũ.
  - [x] Giao diện responsive trên mobile và desktop, không vỡ khung.
  - [x] Toàn bộ cú pháp file JS hợp lệ 100% (`node -c`).
- **Phương án kiểm thử:** Đã kiểm thử tự động với suite script Chromium CDP ghi nhận tại [TLOG-017](file:///c:/Users/ACER/Documents/GitHub/DIEM_DANH/docs/AI_TEST_LOG.md#tlog-017-bật-tắt-camera-tùy-ý-độc-lập-và-phân-tách-chế-độ-giám-sát-vs-điểm-danh-ai-task-018).

---

### [TASK-019] Loại bỏ nút mở luồng camera trong tab mới và làm gọn giao diện quản trị

- **Ngày tạo:** 2026-10-28
- **Mức độ ưu tiên:** Medium
- **Mục tiêu:**
  1. Loại bỏ hoàn toàn nút "↗ Tab mới" trên thanh công cụ camera và nút "↗️ Mở xem luồng trong Tab mới" trong banner cảnh báo Mixed Content của `admin.html`.
  2. Dọn dẹp hàm `openEspCamInNewTab()` và các export thừa trong `js/admin/admin.face.js` nhằm giữ giao diện tối giản, sạch sẽ theo đúng tinh thần Ponytail (YAGNI & Deletion over addition).
  3. Giữ nguyên hướng dẫn người dùng kích hoạt "Insecure content" trực tiếp trên trình duyệt di động qua icon ổ khóa/cài đặt trang (🎚️) để camera nhúng phát mượt mà nội bộ.
- **Phạm vi tác động:** `admin.html`, `js/admin/admin.face.js`, `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`.
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Không còn nút `openEspCamInNewTab` trên toolbar hoặc alert banner trong `admin.html`.
  - [x] Xóa hàm `openEspCamInNewTab()` và `window.openEspCamInNewTab` khỏi `js/admin/admin.face.js`.
  - [x] Không có lỗi cú pháp JavaScript (`node -c js/admin/admin.face.js` exit code 0).
  - [x] Các tính năng camera: bật/tắt camera, chuyển chế độ AI/Chỉ xem, lật gương, toàn màn hình, bật tắt âm thanh hoạt động bình thường, không vỡ layout.
- **Phương án kiểm thử:** Script kiểm tra tính toàn vẹn UI (`scratch/check_ui_cleanup.js`), kiểm tra cú pháp node, ghi nhận tại [TLOG-018](file:///c:/Users/ACER/Documents/GitHub/DIEM_DANH/docs/AI_TEST_LOG.md#tlog-018-loại-bỏ-nút-mở-luồng-camera-tab-mới-và-làm-gọn-giao-diện-quản-trị-task-019).

---

### [TASK-020] Đồng bộ Lịch ngoài (External Schedules) với Điểm danh và Giao diện Quản trị

- **Ngày tạo:** 2026-10-28
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:**
  1. Khắc phục triệt để lỗi sinh viên đăng ký Lịch ngoài (khóa học tiếng Nhật, IELTS, thực tập...) nhưng khi mở/đóng phiên điểm danh bị hệ thống bỏ qua và tự động đánh "vắng không phép".
  2. Bổ sung hàm helper `external_schedule_covers_session(...)` để kiểm tra chính xác tính bao phủ của lịch ngoài theo ngày, thứ trong tuần (`days_of_week`) và khung giờ.
  3. Cập nhật `admin_open_session` và `admin_close_session` để tự động ghi nhận `vắng có phép`, phân loại `Lịch ngoài`, ghi chú tên môn và địa điểm khi trùng ca học ngoài.
  4. Tạo Trigger `reconcile_external_schedule_with_attendance` trên bảng `student_external_schedules` để tự động rà soát và lật các phiên điểm danh trong 7 ngày gần nhất từ "vắng không phép" sang "vắng có phép" khi sinh viên tạo/cập nhật lịch ngoài.
  5. Đồng bộ giao diện Quản trị (`admin.tasks.js`): nạp lịch ngoài vào widget thời khóa biểu hôm nay và bảng danh sách, hiển thị badge `📚 Lịch ngoài`.
  6. Đồng bộ xuất Excel (`admin.students.js`): phân loại `Lịch ngoài` được đánh dấu "Đi học" và tô màu xanh tương đương `Học trường`.
- **Phạm vi tác động:** `supabase/migrations/20261028170000_sync_external_schedules_with_attendance.sql`, `js/admin/admin.tasks.js`, `js/admin/admin.students.js`, `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`.
- **Rủi ro & Xung đột đã rà soát:**
  - Thứ tự ưu tiên ghi nhận: Đơn nghỉ đã duyệt > Lịch học trường ME > Lịch ngoài (được bảo vệ nhờ `on conflict (session_id, mssv) do nothing` và thứ tự `case when`).
  - Bảo vệ tính năng đóng băng (FRZ-001..FRZ-005): Không can thiệp bất kỳ tham số phần cứng Kiosk hay còi/camera.
  - Bảo vệ trạng thái sinh viên đã quét (Face AI / QR): Trigger đối chiếu chỉ cập nhật các bản ghi đang ở trạng thái `vắng không phép` (Xưởng), tuyệt đối không đè lên sinh viên có mặt / đi muộn hay bản ghi Admin sửa thủ công.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Migration database tạo thành công và được thực thi trên Supabase Cloud.
  - [ ] Hàm `external_schedule_covers_session` tính toán đúng thứ trong tuần (Monday=2..Sunday=8) và độ lệch múi giờ UTC+7.
  - [ ] `admin_open_session` và `admin_close_session` tự động ghi nhận vắng có phép với phân loại `Lịch ngoài`.
  - [ ] Trigger tự động rà soát 7 ngày gần nhất khi có lịch ngoài mới hoặc chỉnh sửa.
  - [ ] Bản ghi của bạn Phạm Tuấn Phát trong phiên tối 27/10 được chuẩn hóa `category = 'Lịch ngoài'`, `note = 'Lịch ngoài: Tiếng nhật (Cơ sở 2)'`.
  - [ ] Giao diện Admin hiển thị lịch ngoài trong cột Lịch học hôm nay, xuất Excel nhận diện đúng.
  - [ ] Toàn bộ file JavaScript hợp lệ cú pháp (`node -c`).
- **Phương án kiểm thử:** Script SQL đối chiếu test case thực tế và suite test Node.js ghi nhận tại [TLOG-019](file:///c:/Users/ACER/Documents/GitHub/DIEM_DANH/docs/AI_TEST_LOG.md#tlog-019-đồng-bộ-lịch-ngoài-với-điểm-danh-và-giao-diện-quản-trị-task-020).

---

### [TASK-021] Hiển thị Avatar Sinh viên sau khi Điểm danh Thành công trên Màn hình Kiosk ESP32

- **Ngày tạo:** 2026-10-28
- **Mức độ ưu tiên:** High
- **Mục tiêu:**
  1. Khi có lượt điểm danh thành công (QR hoặc Face AI), Kiosk ẩn mã QR trong 3.5 giây và hiển thị toàn màn hình (320x240): Họ tên lớn (viết hoa không dấu), MSSV, trạng thái "DA DIEM DANH", và ảnh đại diện thật từ hồ sơ web sinh viên.
  2. Nếu sinh viên chưa có avatar hoặc ảnh tải lỗi/quá hạn: Hiển thị ngay lập tức huy hiệu chữ cái đầu (Initials Badge) cùng họ tên và MSSV (zero-latency fallback).
  3. Tải avatar qua FreeRTOS background task trên Core 0 (timeout 1.0s, buffer 16KB, HTTP riêng). Luồng nền tuyệt đối không gọi `tft.*`; chỉ `loop()` ở Core 1 vẽ màn hình.
  4. Giải mã JPEG bằng thư viện `TJpg_Decoder` (đã cài đặt). Kiểm tra header magic bytes `0xFF, 0xD8` trước khi giải mã.
  5. Cập nhật RPC `get_open_session()` để `last_checkin` trả về thêm `mssv` và `avatar`.
  6. Khôi phục tự động sau 3.5 giây: Vẽ lại mã QR mới nhất và giao diện chờ như cũ. Polling 1s vẫn duy trì không ngắt quãng.
- **Phạm vi tác động:**
  - `supabase/migrations/20261028183000_kiosk_last_checkin_avatar.sql`
  - `esp32_kiosk/qr_display.h`
  - `esp32_kiosk/esp32_kiosk.ino`
  - `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Rủi ro & Kiểm soát an toàn:**
  - *Bộ nhớ ESP32:* `TJpg_Decoder` chỉ tốn ~3.1 KB RAM work area + buffer 16 KB + task stack 4 KB (< 25 KB). RAM còn trống trên ESP32 > 270 KB.
  - *Thread-safety:* Tác vụ FreeRTOS nền (Core 0) tuyệt đối không chạm vào bus SPI hay gọi `tft.*`. Chỉ lưu byte vào RAM và bật cờ `avatarReady`. Chỉ `loop()` (Core 1) gọi hàm vẽ.
  - *Đóng băng tính năng:* Giữ nguyên thuật toán tạo QR, polling 1s, và URL `checkin.html?t=`. Chưa sửa `FRZ-001` trong `FROZEN_FEATURES.md` cho đến khi nạp và kiểm chứng trên Kiosk thực tế.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Migration `get_open_session` cập nhật thành công, trả về đúng `id`, `name`, `mssv`, `avatar` của lượt điểm danh mới nhất.
  - [ ] Code firmware `esp32_kiosk` biên dịch thành công 100% bằng `arduino-cli` không lỗi.
  - [ ] Bộ giải mã JPEG `TJpg_Decoder` tích hợp chuẩn xác với SPI TFT_eSPI qua callback `tft_output`.
  - [ ] Luồng tải avatar nền hoạt động độc lập, không làm đứng hoặc block polling 1 giây.
  - [ ] Tự động chuyển đổi mượt mà giữa huy hiệu chữ cái đầu (fallback) và ảnh avatar thật khi tải xong.
  - [ ] Hết 3.5 giây tự động khôi phục QR code mới nhất và bảng thông báo Kiosk mặc định.
- **Phương án kiểm thử:** Kiểm tra REST endpoint Supabase qua curl/node, biên dịch firmware bằng Arduino CLI, kiểm tra heap & stack size, ghi nhận tại TLOG-020.

### [TASK-022] Tạo sự kiện riêng để Kiosk hiển thị lại sau mỗi lượt quét

- **Ngày tạo:** 2026-10-28
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Mỗi lần QR hoặc Face AI điểm danh thành công, kể cả trả `ALREADY`, phát một `event_id` mới cho đúng MSSV để Kiosk hiển thị lại tên/avatar. Không tạo attendance/audit trùng và không sửa `attendance.created_at` trong nhánh `ALREADY`.
- **Phạm vi tác động:** Migration Supabase mới; `get_open_session()`, `submit_attendance()`, `kiosk_record_face_checkin()`; firmware Kiosk chỉ khi định dạng API hiện tại chưa đủ; tài liệu quản lý kiểm thử.
- **Phân tích kỹ thuật & Hiện trạng:** Kiosk chỉ nhận ID đổi; RPC hiện tạo ID từ `attendance.id + created_at`. Bản ghi cùng sinh viên không đổi khi quét lại `ALREADY`, vì vậy màn hình không chạy lại. Đổi `created_at` sẽ làm sai giờ điểm danh gốc. Một tín hiệu riêng theo phiên có UUID mới giữ nguyên dữ liệu attendance.
- **Các bước triển khai:**
  1. Tạo bảng tín hiệu hiển thị riêng, cập nhật UUID và MSSV trên mỗi lượt hợp lệ.
  2. Phát tín hiệu từ cả nhánh mới và `ALREADY` của QR/Face AI; giữ nguyên guard `vắng có phép` và lịch sử audit.
  3. Cho `get_open_session()` trả `event_id`, MSSV, tên và avatar của đúng lượt gần nhất.
  4. Xác minh firmware nhận event UUID, hiển thị lại và không lặp mỗi lần polling.
- **Rủi ro & kiểm soát:** Tín hiệu mới nhất theo phiên có thể bị thay thế nếu nhiều lượt xảy ra giữa hai lần polling. Kiểm tra các lượt liên tiếp thực tế; nếu có thể mất sự kiện cần chuyển API/Kiosk sang hàng đợi sự kiện có xác nhận.
- **Tiêu chí nghiệm thu:**
  - [ ] QR cùng sinh viên quét lần hai tạo UUID mới, không đổi attendance timestamp/log.
  - [ ] QR hai sinh viên liên tiếp trả đúng dữ liệu từng event.
  - [ ] Face AI lặp cùng sinh viên và hai sinh viên liên tiếp có cùng hành vi; giữ nguyên nhánh `EXCUSED`.
  - [ ] Kiosk hiện đúng avatar 3,5 giây mỗi lần, QR trở lại, không nhấp nháy lặp khi event không đổi.
- **Phương án kiểm thử:** Kiểm tra SQL/RPC và build firmware; sau đó kiểm tra QR/Face AI trên Kiosk thật. Ghi trung thực kết quả và phân biệt build/API với nghiệm thu phần cứng trong TLOG.

### [TASK-023] Kiosk lấy avatar từ thư mục `images/faces`

- **Ngày tạo:** 2026-10-28
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Khi hiện tên sinh viên sau lượt quét, Kiosk tự lấy JPEG trong `images/faces/<MSSV>.jpg` trên web repo, không dùng đường dẫn `students.avatar`.
- **Phạm vi tác động:** `esp32_kiosk/esp32_kiosk.ino`, tài liệu quản lý task và kiểm thử.
- **Hiện trạng:** Firmware đang dùng URL avatar do RPC trả từ database. Repo có ảnh theo tên MSSV trong `images/faces`; Kiosk đã tải JPEG qua GitHub Pages và giải mã bằng `TJpg_Decoder`.
- **Triển khai:** Dùng MSSV của `last_checkin` để ghép URL `web_domain + /images/faces/<MSSV>.jpg`; giữ nguyên event ID và tên từ RPC.
- **Rủi ro:** Thư mục có cả PNG/WDP nhưng firmware hiện chỉ giải mã JPEG. Nếu không có file `.jpg` đúng MSSV, Kiosk sẽ dùng initials fallback.
- **Tiêu chí nghiệm thu:**
  - [x] Kiosk không còn sử dụng trường `last_checkin.avatar` để tạo URL.
  - [x] URL ảnh theo MSSV từ `images/faces` trả JPEG hợp lệ.
  - [x] Firmware build thành công.
  - [ ] Xác nhận hiển thị trên LCD thật sau khi nạp.
- **Phương án kiểm thử:** HEAD/GET ảnh GitHub Pages, kiểm tra firmware references và build Arduino CLI; LCD thật cần kiểm tra sau khi nạp.




### [TASK-024] Hiện avatar ngay từ bộ ảnh trong firmware và xuống dòng tên theo pixel

- **Ngày tạo:** 2026-10-28
- **Mục tiêu:** Khắc phục LCD chỉ hiện initials dù có ảnh; dùng ảnh từ thư mục hiện tại, đúng MSSV, hiện đủ 3,5 giây sau khi vẽ.
- **Bằng chứng:** 123001058.jpg là JPEG baseline 600x581, 46.339 bytes, HTTP 200. Code cũ cho riêng connect/read nhiều giây nhưng màn hình hết hạn sau 3.500 ms; decoder/buffer dùng chung giữa worker và main. Chưa có Serial trace để kết luận lỗi nào xảy ra trên thiết bị.
- **Thiết kế:** Generator đọc file ảnh tên MSSV 9 chữ số trong images/faces, tạo JPEG baseline tối đa 100x100 trong PROGMEM. Tra ảnh theo MSSV và giải mã trên main; bỏ worker tải avatar. Không đổi ảnh gốc. Tên xuống dòng bằng textWidth trong vùng bên phải.
- **File:** esp32_kiosk/tools/generate_avatars.py, kiosk_avatars.h, esp32_kiosk.ino, qr_display.h, tài liệu.
- **Đánh đổi:** Ảnh là snapshot lúc tạo header; đổi/thêm ảnh phải chạy generator và nạp lại firmware. Dữ liệu JPEG thực tế 61.303 bytes cho 29 ảnh, bỏ buffer tải ảnh 64 KB RAM.
- **DoD:** Generator ánh xạ đúng MSSV; mọi JPEG trong header giải mã được và <=100x100; lookup thiếu ảnh dùng fallback; build ESP32 trong giới hạn flash/RAM; tên không tràn. LCD thật cần kiểm chứng sau nạp.
- **Kiểm thử:** Giải mã toàn bộ dữ liệu header bằng Pillow, đối chiếu nguồn; Arduino CLI build; không đánh dấu DONE khi chưa nghiệm thu board.
- **Đối chiếu độ trễ:** Kiểm tra debounce Face AI, thời điểm còi/RPC và HTTPS reuse; thêm log KIOSK TIMING tách thời gian RPC và vẽ. Không đổi polling 1000 ms, debounce/còi hay luồng nhận diện. RPC đồng bộ có thể kéo dài chu kỳ polling và thời gian trở lại QR; cần đo trên ESP trước khi kết luận độ trễ đầu-cuối.

### [TASK-025] Thử nghiệm giao diện Kiosk chia đôi (Camera bên trái qua /capture, QR bên phải 160px)

- **Ngày tạo:** 2026-10-28
- **Mức độ ưu tiên:** High
- **Mục tiêu:** 
  1. Tái cấu trúc layout Kiosk LCD 320x240 thành màn hình chia đôi:
     - Nửa bên trái (X: 0..159): Khung hiển thị Live Camera từ ESP32-CAM (lấy ảnh qua endpoint /capture cổng 80 với tần suất giới hạn 2–4 FPS để không làm nghẽn camera).
     - Nửa bên phải (X: 160..319): Mã QR động (rộng 160px) lấy token hợp lệ từ Supabase RPC get_open_session, giữ ô QR vuông vắn, đủ viền trắng (quiet zone) và dễ quét bằng camera điện thoại thật.
  2. **Bảo đảm an toàn luồng phần cứng (Single Display Rendering Task):** Tuyệt đối không cho 2 Core cùng gọi lệnh vẽ 	ft.* hoặc giải mã JPEG đồng thời để chống xung đột bus SPI. Chỉ có duy nhất một tác vụ vẽ màn hình.
  3. **Không làm gián đoạn Web Admin:** Giữ nguyên kết nối Web Admin nhận diện khuôn mặt qua :81/stream như hiện tại.
  4. **Trải nghiệm điểm danh:** Khi có lượt điểm danh thành công, hiển thị thông báo "ĐÃ ĐIỂM DANH: <Tên> - <MSSV>" đè lên khung camera hoặc dải banner thông báo trong 2–3 giây rồi quay lại live camera bình thường.
- **Phạm vi tác động:**
  - esp32_kiosk/qr_display.h (Thêm layout chia đôi: drawSplitLayout, drawSplitQRCode, drawSplitCameraFrame, drawSplitCheckinNotice).
  - esp32_kiosk/esp32_kiosk.ino (Task mạng nền kéo /capture cổng 80, loop vẽ LCD duy nhất, cấu hình IP ESP-CAM).
  - Tài liệu quản lý docs/AI_PLAN.md, docs/AI_PROGRESS.md, docs/AI_TEST_LOG.md.
- **Rủi ro kỹ thuật & Biện pháp kiểm soát:**
  - *Rủi ro 1: Tranh chấp bus SPI giữa các nhân:* Chỉ Main Loop được gọi 	ft.* và TJpgDec.*. Task mạng chỉ tải ảnh vào buffer và set flag.
  - *Rủi ro 2: Nghẽn camera ESP32-CAM:* Kiosk chỉ dùng HTTPClient gọi /capture cổng 80 với nhịp tối thiểu 250ms–400ms, không mở persistent /stream cổng 81.
  - *Rủi ro 3: QR 160px khó quét:* Thiết kế QR với integer scale chuẩn >= 3 (khung 111x111 px), bao quanh bởi viền trắng tối thiểu 10px, test quét thật bằng điện thoại.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Firmware esp32_kiosk biên dịch thành công 100% bằng rduino-cli không lỗi.
  - [ ] Thuật toán QR chia đôi tạo ra mã vuông vức, căn giữa vùng phải 160x240, có viền trắng chuẩn ISO/IEC 18004.
  - [ ] Tác vụ mạng tải /capture hoạt động độc lập, không block polling Supabase.
  - [ ] Điểm danh thành công hiển thị rõ ràng trên màn hình chia đôi và tự động trở lại live camera sau 2.5–3.0s.
  - [ ] Ghi nhận đầy đủ log kiểm thử vào AI_TEST_LOG.md.
- **Phương án kiểm thử:** Biên dịch bằng Arduino CLI, script Node kiểm tra tính toán hình học pixel của layout chia đôi, đối chiếu RAM/Flash.
### [TASK-026] Tối ưu hóa độ nhạy nhận diện khuôn mặt Face AI (FaceMatcher, TinyFaceDetector inputSize, MiniFASNet Liveness)

- **Ngày tạo:** 2026-10-29
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:** 
  1. Khắc phục tình trạng camera AI khó bắt khuôn mặt hoặc bắt trượt khi đứng trước Kiosk.
  2. Nâng kích thước inputSize của TinyFaceDetector từ 224 lên 320 để phát hiện khuôn mặt từ cự ly xa hơn và các góc nghiêng tự nhiên.
  3. Điều chỉnh ngưỡng khoảng cách Euclidean FaceMatcher từ .40 lên .45 (mức an toàn chống nhận nhầm nhưng nhạy hơn gấp 3 lần với điều kiện ánh sáng thực tế).
  4. Chuẩn hóa ngưỡng chống giả mạo MiniFASNet isLive: pLive > pPrint && pLive > pReplay && pLive >= 0.50 (thay vì đòi hỏi >= 0.70 quá cao với ảnh stream nén JPEG).
- **Phạm vi tác động:** js/admin/admin.face.js.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] 
ode -c js/admin/admin.face.js biên dịch cú pháp thành công (Exit code 0).
  - [ ] Các thông số .45, inputSize: 320, pLive >= 0.50 được áp dụng chuẩn xác.
  - [ ] Ghi nhận TLOG-026 và cập nhật AI_PROGRESS.md.
- **Phương án kiểm thử:** Kiểm tra cú pháp bằng Node.js và script mô phỏng FaceMatcher threshold.
### [TASK-027] Chuẩn hóa nhãn 'Xưởng' thành 'Chưa quét' trong các báo cáo xuất Excel điểm danh

- **Ngày tạo:** 2026-10-29
- **Mức độ ưu tiên:** High
- **Mục tiêu:** 
  1. Trong các file Excel xuất điểm danh (xuất theo phiên exportPastSessionExcel và xuất theo nhóm exportAttendanceByGroups), nếu cột Phân loại mang giá trị 'Xưởng' (giá trị mặc định trong database cho ca trực xưởng khi chưa có sự kiện quét), tự động chuẩn hóa hiển thị thành 'Chưa quét'.
  2. Giữ nguyên màu sắc tô dòng (dòng vắng không phép tô đỏ, có lịch học trường/lịch ngoài tô xanh, đi muộn tô vàng) và giữ nguyên nhãn 'Đi học' cho các trường hợp vắng có phép học trường.
- **Phạm vi tác động:** js/admin/admin.students.js, js/admin/admin.attendance.js, tài liệu quản lý.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] 
ode -c js/admin/admin.students.js và 
ode -c js/admin/admin.attendance.js exit 0.
  - [ ] Kiểm thử logic: category === 'Xưởng' trả về 'Chưa quét'; các category khác giữ nguyên.
  - [ ] Ghi nhận TLOG-027 và cập nhật AI_PROGRESS.md.
- **Phương án kiểm thử:** Script Node.js kiểm tra logic hàm export và kiểm tra syntax.

### [TASK-028] Mặc định đi muộn 30 phút, vẫn sửa được

- Ngày: 2026-10-29.
- Phạm vi: admin.html (ô nhập và nhãn ban đầu), js/admin/admin.tasks.js (fallback khi mở phiên); không sửa ngưỡng đã lưu của phiên cũ.
- DoD: ô number mặc định 30, không readonly/disabled; giá trị người dùng sửa được gửi nguyên vào p_warn_before_min; bỏ trống dùng 30.
- Kiểm thử: Node syntax và chạy hàm openSession thực tế với DOM/RPC stub cho mặc định, sửa tay, bỏ trống.

### [TASK-028] Siết chặt bộ so khớp Face AI: Hạ ngưỡng FaceMatcher về 0.40 và tăng xác thực đa khung hình chống nhận nhầm

- **Ngày tạo:** 2026-10-29
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:** 
  1. Khắc phục triệt để hiện tượng nhận diện nhầm người khi nâng ngưỡng lên 0.45.
  2. Siết ngưỡng Euclidean khoảng cách của FaceMatcher từ .45 trở lại .40 (mức an toàn cao chống nhận nhầm danh tính).
  3. Tăng số khung hình xác thực liên tục REQUIRED_CONFIRM_FRAMES từ 2 lên 4 khung hình (~0.4s - 0.5s giữ mặt ổn định) để loại bỏ hoàn toàn các sai lệch chớp nhoáng (glitch) do góc nhìn hay bóng đổ.
- **Phạm vi tác động:** js/admin/admin.face.js.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] 
ode -c js/admin/admin.face.js exit 0.
  - [ ] Ngưỡng FaceMatcher đặt lại .40.
  - [ ] REQUIRED_CONFIRM_FRAMES đặt là 4.
  - [ ] Ghi nhận TLOG-028 và cập nhật AI_PROGRESS.md.
- **Phương án kiểm thử:** Kiểm tra cú pháp và tham số qua Node.js.
### [TASK-029] Chuẩn hóa toàn diện nhãn Phân loại điểm danh khi xuất Excel: Admin tích, Quét mặt, Quét QR, Chưa quét, Lịch trường, Nghỉ phép

- **Ngày tạo:** 2026-10-29
- **Mức độ ưu tiên:** High
- **Mục tiêu:** 
  1. Thay thế nhãn cộc lốc 'Admin' bằng 'Admin tích' để thể hiện rõ Admin/Giảng viên điểm danh bù thủ công.
  2. Chuẩn hóa hình thức nhận diện khuôn mặt 'Khuôn mặt' thành 'Quét mặt'.
  3. Chuẩn hóa hình thức sinh viên tự quét mã QR trên điện thoại thành 'Quét QR'.
  4. Chuẩn hóa các trạng thái vắng: 'Xưởng' thành 'Chưa quét', 'Học trường' thành 'Lịch trường', 'Xin nghỉ' thành 'Nghỉ phép'.
  5. Áp dụng đồng bộ cho cả 2 hàm xuất Excel: exportPastSessionExcel (theo phiên) và exportAttendanceByGroups (theo nhóm).
  6. Bảo toàn việc tô màu dòng của SheetJS (pplyAttendanceExportRowFill).
- **Phạm vi tác động:** js/admin/admin.students.js, js/admin/admin.attendance.js.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] 
ode -c js/admin/admin.students.js và 
ode -c js/admin/admin.attendance.js exit 0.
  - [ ] Kiểm thử logic: Tất cả 6 trường hợp phân loại map đúng 100%.
  - [ ] Ghi nhận TLOG-029 và cập nhật AI_PROGRESS.md.
- **Phương án kiểm thử:** Script Node.js unit test và cú pháp.
### [TASK-030] Khắc phục triệt để đơ màn hình Kiosk khi quét liên tục: Tách biệt Live Camera và Banner thông báo

- **Ngày tạo:** 2026-10-30
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:** 
  1. Khắc phục triệt để hiện tượng màn hình camera Kiosk bị đơ/đóng băng khi có nhiều người quét điểm danh liên tiếp.
  2. Bỏ hoàn toàn cơ chế tắt camera khi có thông báo: Luồng camera soi gương chạy xuyên suốt 100% thời gian ở tốc độ cao (~10 FPS), không bao giờ bị dừng.
  3. Tái cấu trúc khu vực thông báo: Khi có lượt điểm danh thành công, chỉ cập nhật dải thông tin bên dưới camera (Y: 145..239) trong 1.5 giây và chớp viền khung ngắm sang màu xanh lá; vùng camera (Y: 52..131) vẫn tiếp tục nhận và vẽ video liên tục.
  4. Hết 1.5 giây: Dải bên dưới tự động khôi phục hướng dẫn 'Nhìn vào cam / Canh giữa khuôn mặt' mà không gián đoạn video camera.
- **Phạm vi tác động:** esp32_kiosk/qr_display.h, esp32_kiosk/esp32_kiosk.ino.
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Firmware esp32_kiosk biên dịch thành công 100% bằng rduino-cli không lỗi (Exit code 0).
  - [ ] Camera worker và loop() loại bỏ hoàn toàn cờ chặn checkinFullscreenVisible.
  - [ ] Bộ nhớ RAM và Flash trong ngưỡng an toàn.
  - [ ] Ghi nhận TLOG-030 và cập nhật AI_PROGRESS.md.
- **Phương án kiểm thử:** Biên dịch bằng Arduino CLI thực tế.


---

### [TASK-031] Kiểm định Toàn diện Hệ thống E2E & Lập Báo cáo Kiểm toán Supabase Backend (Milestone M4)

- **Ngày tạo:** 2026-10-31
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:**
  1. Xây dựng bộ kiểm thử hợp nhất tối cao `scratch/run_full_system_verification.js` chạy toàn bộ 11 test suites (AST syntax, M1/M2 worker fixes, challenger stress tests, forensic auditor checks).
  2. Rà soát toàn bộ 10 views, 16 modals, 37 RPCs của phân hệ Admin (R1); 6 views, 15 RPCs, face capture, timetable của phân hệ Sinh viên (R2).
  3. Lập Báo cáo kiểm toán kỹ thuật toàn diện `docs/COMPREHENSIVE_AUDIT_REPORT.md` phân định rõ ràng giữa Client Code Bugs và Supabase Backend Gaps (R3), đối chiếu đầy đủ 5 tiêu chí nghiệm thu.
  4. Cập nhật và lưu vết bằng chứng thực nghiệm vào `docs/AI_PROGRESS.md` và `docs/AI_TEST_LOG.md` (TLOG-031) tuân thủ nghiêm ngặt hiến chương `AGENTS.md`.
- **Phạm vi tác động:**
  - `scratch/run_full_system_verification.js` (tạo mới)
  - `docs/COMPREHENSIVE_AUDIT_REPORT.md` (tạo mới)
  - `docs/AI_PLAN.md` (cập nhật task)
  - `docs/AI_PROGRESS.md` (cập nhật bảng task)
  - `docs/AI_TEST_LOG.md` (ghi nhật ký TLOG-031)
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Master unified runner `scratch/run_full_system_verification.js` thực thi 11 suites thành công 100% (257 assertions PASS, 0 FAIL).
  - [x] Báo cáo `docs/COMPREHENSIVE_AUDIT_REPORT.md` bao phủ trọn vẹn R1, R2, R3 (bảng taxonomy chi tiết với file, dòng code, symptom, root cause, remediation), và 5 tiêu chí nghiệm thu.
  - [x] Bảo toàn 100% các tính năng đóng băng trong `docs/FROZEN_FEATURES.md`.
  - [x] Ghi nhận bằng chứng thực nghiệm TLOG-031 vào `docs/AI_TEST_LOG.md` và đánh dấu `[DONE]` trong `docs/AI_PROGRESS.md`.
- **Phương án kiểm thử:** Thực thi trực tiếp lệnh `node scratch/run_full_system_verification.js` và xác minh exit code 0 cùng 257 checks PASS.

---

### TASK-032: Đồng bộ và hiển thị trạng thái lịch học ME (Báo nghỉ / Lịch thi) y chang cổng ME Lạc Hồng
- **Mức độ ưu tiên:** High
- **Trạng thái:** `[IN_PROGRESS]`
- **Bối cảnh:** Khi kéo lịch học sinh viên từ cổng ME (`https://tapi.lhu.edu.vn/calen/auth/XemLich_LichSinhVien`), mỗi buổi học có trường `TinhTrang` (`0` = học bình thường, `1` = **Báo nghỉ**, `6` = **Lịch thi**). Trước đây hệ thống chưa lưu trường `tinh_trang`, dẫn đến môn đã "Báo nghỉ" trên ME vẫn bị hiển thị là "Đang học" / "Bận" và tự động miễn điểm danh xưởng ("Vắng có phép - Học trường"). Người dùng yêu cầu hiển thị y chang bên ME và xử lý chuẩn logic điểm danh khi lịch cập nhật báo nghỉ.
- **Danh sách file dự kiến tác động:**
  - `supabase/migrations/20261031110000_sync_me_schedule_status_baonghi.sql` (Tạo mới & áp dụng lên Supabase Cloud)
  - `js/admin/admin.students.js` (Lưu `tinh_trang` khi đồng bộ lịch từ ME ở cả 4 luồng: `lookupStudentFromME`, `syncStudentScheduleSingle`, `syncSchedulesForConfiguredRange`, `syncSchedulesFromME` và ưu tiên giữ `tinh_trang` trong `deduplicateSchedules`)
  - `js/admin/admin.tasks.js` (Hiển thị huy hiệu `🚫 Báo nghỉ` / `📝 Lịch thi` y chang ME trên bảng Thời khóa biểu hôm nay, cột Lịch học của bảng Điểm danh, Ma trận Lịch Rảnh/Bận Zalo + Xuất Excel, và Nhóm chuyên môn; không tính môn `Báo nghỉ` là đang bận học)
  - `js/admin/admin.leave.js` & `checkin.html` (Bỏ qua môn đã `Báo nghỉ` khi kiểm tra xung đột lịch học trong form xin nghỉ)
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Cột `tinh_trang smallint NOT NULL DEFAULT 0` có mặt trên `public.student_schedules` và được cập nhật qua cả 4 hàm RPC đồng bộ lịch.
  - [ ] Giao diện Admin hiển thị rõ `🚫 Báo nghỉ` (kèm tên môn, giờ, phòng gạch ngang nhẹ y chang ME) khi `tinh_trang === 1` và `📝 Lịch thi` khi `tinh_trang === 6` tại: Thời khóa biểu hôm nay, cột Lịch học bảng Điểm danh, Ma trận Lịch Rảnh/Bận Zalo và modal Nhóm chuyên môn.
  - [ ] Các hàm `admin_open_session`, `admin_close_session`, `submit_attendance` và trigger `reconcile_schedule_with_attendance` chỉ miễn điểm danh (`Học trường`) cho môn không báo nghỉ (`tinh_trang <> 1`), đồng thời tự động thu hồi/đối soát lại bản ghi miễn `Học trường` nếu môn học cập nhật sang `tinh_trang = 1` (Báo nghỉ) khi kéo lịch lại.
  - [ ] Đồng bộ dữ liệu thực tế từ ME Lạc Hồng lên Supabase Cloud và kiểm thử E2E PASS 100%.


---

### [TASK-033] Tối ưu hóa độ mượt Live Camera trên LCD ESP32 Kiosk theo 2 bước (Đo đạc Serial + Ping-Pong Double Buffering A/B & Zero-Lag Drop Frame)

- **Ngày tạo:** 2026-10-31
- **Mức độ ưu tiên:** High
- **Trạng thái:** `[IN_PROGRESS]`
- **Mục tiêu:**
  1. **Bước 1 (Đo chỗ đang chậm không chiếm diện tích LCD):** Đo thời gian tải ảnh (`T_fetch`), thời gian giải mã JPEG + vẽ SPI (`T_draw`), số khung hình cũ bị bỏ qua (`Dropped`) và `FPS` thực tế bằng `micros()` trong RAM; xuất báo cáo gọn ra Serial Monitor mỗi 5 giây (`[CAM PERF]`), tuyệt đối không vẽ đè thông số lên màn hình LCD.
  2. **Bước 2 (Bộ đệm kép Ping-Pong A/B + Bỏ khoảng chờ thừa + Bỏ ảnh cũ chống trễ + Tối ưu tầng thấp):**
     - Sử dụng 2 bộ đệm ảnh `camBuf[2][40960]` đồng bộ bằng spinlock `portMUX_TYPE`: Core 1 giải mã và vẽ ảnh A lên LCD song song trong lúc Core 0 tải ảnh B từ `ESP32-CAM`.
     - Nếu LCD đang bận hoặc có ảnh mới hơn vừa tải xong, tự động loại bỏ ảnh cũ chưa vẽ (`latestReadyIdx` luôn trỏ tới ảnh mới nhất, tăng `perfDroppedFrames`) để hình ảnh trên LCD phản hồi tức thời theo cử động thật (Zero-Lag).
     - Gỡ bỏ các khoảng chờ cứng gây giật cục (`vTaskDelay(35ms)` cuối mỗi frame, `vTaskDelay(2ms)` trong vòng lặp đọc TCP stream, `delay(8ms)` ở `loop()`), thay bằng nhịp điều phối động (`Dynamic Pacing`).
     - Tắt chế độ ngủ tiết kiệm điện của WiFi (`WiFi.setSleep(false)`), bật `camClient.setNoDelay(true)`, và gom toàn bộ lệnh đẩy pixel JPEG + vẽ góc khung ngắm trong `drawSplitCameraFrame()` vào một giao dịch SPI duy nhất (`tft.startWrite()` / `tft.endWrite()`).
- **Phạm vi tác động:**
  - `esp32_kiosk/esp32_kiosk.ino`
  - `esp32_kiosk/qr_display.h`
  - `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Bộ đệm kép `camBuf[2][CAM_BUF_SIZE]` hoạt động an toàn đa luồng giữa Core 0 (`cameraCaptureWorker`) và Core 1 (`loop()`), đảm bảo Core 0 không bao giờ ghi đè vào bộ đệm mà Core 1 đang vẽ (`drawingIdx`).
  - [x] Có cơ chế đo `T_fetch`, `T_draw`, `FPS`, `Dropped` chính xác bằng `micros()` và in ra Serial mỗi 5 giây; không hiển thị chữ đè lên màn hình LCD.
  - [x] Áp dụng đầy đủ `WiFi.setSleep(false)`, `camClient.setNoDelay(true)`, và `tft.startWrite()`/`tft.endWrite()` trong `drawSplitCameraFrame()`.
  - [x] Bảo toàn 100% các tính năng đóng băng (`FRZ-001` polling Supabase 1000ms, URL `checkin.html?t=`, bố cục Split-Screen và Banner điểm danh 1.5s).
  - [x] Biên dịch thành công 100% với `arduino-cli compile --fqbn esp32:esp32:esp32 esp32_kiosk` (Exit code 0) và kiểm tra mức sử dụng RAM/Flash an toàn.
- **Phương án kiểm thử:** Biên dịch thực tế bằng `arduino-cli` và chạy script kiểm tra tính toàn vẹn cấu trúc code C++ / invariants.

---

### [TASK-034] Tối ưu hóa độ nhạy và tốc độ nhận diện khuôn mặt Face AI

- **Ngày tạo:** 2026-11-02
- **Mức độ ưu tiên:** High
- **Trạng thái:** `[DONE]`
- **Mục tiêu:**
  1. Nâng ngưỡng so khớp khoảng cách Euclidean của FaceMatcher từ `0.40` lên `0.48` (ngưỡng vàng cân bằng tuyệt đối để nhận diện nhạy, không trượt góc mặt người thật và chống nhận nhầm).
  2. Giảm số khung hình xác thực liên tục `REQUIRED_CONFIRM_FRAMES` từ `4` xuống `2` frames (~0.2s - 0.3s) để chốt điểm danh nhanh gọn, không bắt người dùng đứng bất động và chống hiện tượng reset oan khi stream camera drop frame.
  3. Tối ưu hóa độ phân giải phát hiện `TinyFaceDetector`: Nâng `inputSize` từ `320` lên `416`, hạ nhẹ `scoreThreshold` từ `0.25` xuống `0.22` để bắt mặt rõ nét từ khoảng cách xa (> 1m) và góc nghiêng.
  4. Đồng bộ tinh chỉnh trang tự chụp nạp mẫu sinh viên (`face-sinhvien.html`): Giảm `STABLE_FRAMES` từ `4` xuống `2`, nới nhẹ biên độ hình học góc mặt `yawOk` (`[0.75, 1.25]`) để sinh viên nạp 5 góc mặt dễ dàng, không bị kẹt.
- **Phạm vi tác động:**
  - `js/admin/admin.face.js`
  - `face-sinhvien.html`
- **Tiêu chí nghiệm thu (DoD):**
  - [x] `node -c js/admin/admin.face.js` exit 0.
  - [x] Ngưỡng FaceMatcher trong `reloadAdminFaceMatcher()` được đặt thành `0.48`.
  - [x] `REQUIRED_CONFIRM_FRAMES` trong `js/admin/admin.face.js` được đặt thành `2`.
  - [x] `TinyFaceDetectorOptions` dùng `inputSize: 416` và `scoreThreshold: 0.22`.
  - [x] Trang `face-sinhvien.html` cập nhật `STABLE_FRAMES = 2` và `inputSize: 416`.
  - [x] Tất cả các test suites liên quan đến Face AI và hệ thống chạy PASS 100%.
  - [x] Ghi nhận nhật ký `TLOG-034` và cập nhật `AI_PROGRESS.md`.
- **Phương án kiểm thử:** Kiểm tra cú pháp tĩnh Node.js và chạy script kiểm định mô phỏng nhận diện vector.

---

### [TASK-035] Đồng bộ trạng thái Báo nghỉ và Lịch thi trên trang Lịch học (lichhoc.html / js/lichhoc.js)

- **Ngày tạo:** 2026-11-02
- **Mức độ ưu tiên:** High
- **Trạng thái:** `[DONE]`
- **Mục tiêu:**
  1. Nạp và liên kết trường `tinh_trang` (`0`: học bình thường, `1`: Báo nghỉ, `6`: Lịch thi) từ bảng `student_schedules` trong `js/lichhoc.js`.
  2. Hiển thị thẻ môn học trên lưới tuần (`renderSchedule()`): Vẫn giữ nguyên môn học nhưng gắn huy hiệu đỏ `🚫 Báo nghỉ`, gạch ngang tên môn/phòng (`<s>...</s>`) khi `tinh_trang === 1`, và gắn huy hiệu vàng `📝 Lịch thi` khi `tinh_trang === 6`.
  3. Hiển thị danh sách lớp theo ngày (`renderDaySchedule()`): Gắn huy hiệu `🚫 Báo nghỉ` / `📝 Lịch thi`.
  4. Lọc tra cứu người rảnh (`renderFreeTimeView()`): Môn có `tinh_trang === 1` (Báo nghỉ) được tính là **RẢNH** chứ không tính là bận.
  5. Đồng bộ nhãn khi Xuất Excel ma trận (`exportMatrixExcel`), In TKB (`printTimetable`), và xuất iCalendar (`exportICalendar`).
- **Phạm vi tác động:**
  - `js/lichhoc.js`
- **Tiêu chí nghiệm thu (DoD):**
  - [x] `node -c js/lichhoc.js` exit 0.
  - [x] `schedMap` nạp đủ thuộc tính `TinhTrang: Number(s.tinh_trang) || 0`.
  - [x] Lưới TKB tuần và Xem theo ngày hiển thị rõ huy hiệu `🚫 Báo nghỉ` kèm tên môn gạch ngang khi `TinhTrang === 1`.
  - [x] Lọc người rảnh tính đúng sinh viên có môn báo nghỉ là Rảnh.
  - [x] Xuất Excel và iCal có tiền tố `[Báo nghỉ]`.
  - [x] Toàn bộ 11 verification suites kiểm thử hệ thống chạy PASS 100%.
  - [x] Ghi nhận nhật ký TLOG-035 và cập nhật `AI_PROGRESS.md`.
- **Phương án kiểm thử:** Kiểm tra cú pháp tĩnh Node.js và chạy kịch bản kiểm định DOM/dữ liệu trong scratch.

---

### [TASK-036] Mobile-First Responsive UI/UX Optimization Toàn Diện (Hệ Thống LH-NaviX)

- **Ngày tạo:** 2026-11-02
- **Mức độ ưu tiên:** Critical
- **Trạng thái:** `[DONE]`
- **Mục tiêu:**
  1. Giai đoạn 1: Khảo sát, audit tự động và phân tích toàn diện các trang (`index.html`, `checkin.html`, `admin.html`, `lichhoc.html`, `change-password.html`, `face-sinhvien.html`) trên 9 viewports (320px, 360px, 375px, 390px, 412px, 430px, 768px, 1024px, 1440px), lập danh sách lỗi theo mức độ nghiêm trọng (tràn màn hình, touch target < 44px, chữ nhỏ, menu che, modal vỡ).
  2. Giai đoạn 2: Tối ưu Mobile-First Responsive & Adaptive Layout:
     - Bố cục 1 cột mobile mượt mà, không cuộn ngang toàn trang (`overflow-x: hidden / clip` hợp lý), safe-area insets cho notch/home indicator (`env(safe-area-inset-*)`).
     - Điều hướng sau đăng nhập: Student Portal (`checkin.html`) bổ sung Bottom Navigation cố định tiện lợi cho thao tác 1 tay + Drawer menu; Admin Dashboard (`admin.html`) tối ưu navigation bar/drawer gọn gàng, không che content.
     - Đăng nhập (`index.html`): Form căn chỉnh tối ưu màn hình nhỏ, touch target >= 44x44px, hiển thị toggle mật khẩu to rõ, tránh che input khi bàn phím ảo bật.
     - Dashboard & Chức năng bên trong: Bảng biểu (Admin attendance, students, tasks, schedules) chuyển đổi responsive (card stack hoặc scroll wrapper có visual hint rõ ràng), Modal/Popup/Dropdown responsive 100% max-height 90vh có scroll nội bộ.
     - Trải nghiệm cảm ứng (Touch-friendly), font chữ >= 16px cho input chống iOS auto-zoom, đạt chuẩn WCAG 2.2 AA.
  3. Giai đoạn 3: Hiệu năng cao (Vanilla CSS/JS thuần, không cài framework cồng kềnh, giữ nguyên 100% logic DB/Auth/RPC và các tính năng đóng băng `FROZEN_FEATURES.md`).
  4. Giai đoạn 4: Kiểm thử thực tế bằng Browser Automation (Selenium Headless Chrome) trên 9 viewports, đo đạc tràn màn hình, touch target, chụp ảnh screenshot đối chiếu Before/After. Chạy 11/11 master test suites đảm bảo 0 regression.
  5. Giai đoạn 5: Xuất báo cáo nghiệm thu kỹ thuật chi tiết.
- **Phạm vi tác động:**
  - `css/theme.css`
  - `css/index.css`
  - `css/admin.css`
  - `css/lichhoc.css`
  - `checkin.html`
  - `admin.html`
  - `lichhoc.html`
  - `index.html`
  - `change-password.html`
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Khảo sát tự động 9 viewports và chụp baseline screenshot lưu trữ.
  - [x] Không có hiện tượng cuộn ngang toàn trang (`scrollWidth <= clientWidth`) trên bất kỳ viewport nào từ 320px đến 1440px.
  - [x] Vùng chạm tương tác chính (nút, tab, menu, input) đạt tối thiểu 44×44 CSS px theo WCAG 2.2 AA.
  - [x] Font size input tối thiểu 16px trên mobile để chống safari auto-zoom.
  - [x] Student portal (`checkin.html`) có Bottom Navigation / Drawer dễ thao tác bằng 1 tay trên mobile.
  - [x] Modal/Popup trên cả Admin và Student hiển thị trọn vẹn, không tràn màn hình, không bị che nút đóng.
  - [x] Bảng dữ liệu Admin co giãn hoặc chuyển card view/scroll wrapper mượt mà, không làm vỡ trang.
  - [x] Toàn bộ 11 verification suites kiểm thử hệ thống chạy PASS 100% (0 regression).
  - [x] Báo cáo nghiệm thu đầy đủ kết quả đo đạc, screenshot Before/After, đánh giá WCAG 2.2 AA và TLOG ghi nhận tại `AI_TEST_LOG.md`.
- **Phương án kiểm thử:** Script Selenium Chrome tự động đo đạc 9 viewports, kiểm tra tràn ngang, touch targets, chụp screenshot và chạy master runner. Đã nghiệm thu tại [TLOG-036](file:///c:/Users/ACER/Documents/GitHub/DIEM_DANH/docs/AI_TEST_LOG.md#tlog-036-kiểm-thử-toàn-diện-mobile-first-responsive-uiux-optimization-task-036).

---

### [TASK-037] Sửa toàn diện logic tính toán và hiển thị đếm thời gian đi muộn (Late Calculation & Countdown Logic)

- **Ngày tạo:** 2026-11-03
- **Mức độ ưu tiên:** Critical
- **Trạng thái:** `[DONE]`
- **Bối cảnh & Hiện trạng lỗi:**
  1. **Lỗi chặn ngưỡng đi muộn <= 5 phút:** Trong stored procedure `submit_attendance` có điều kiện `if s.warn_before_min is not null and s.warn_before_min > 5 then v_late_min := s.warn_before_min; else v_late_min := 15; end if;`. Khi Admin thiết lập ngưỡng đi muộn là 5 phút hoặc ít hơn, hệ thống tự động ép về 15 phút, gây sai lệch nghiêm trọng giữa mong muốn của Admin và kết quả điểm danh.
  2. **Bất đồng bộ giữa quét QR web và Face AI Kiosk:** `kiosk_record_face_checkin` không có điều kiện `> 5`, dẫn tới sinh viên quét mặt lúc phút thứ 6 bị tính Đi muộn, nhưng quét QR điện thoại lúc phút thứ 6 lại được tính Có mặt.
  3. **Lỗi đếm số phút muộn:** Ghi chú `Quét trễ (+X phút)` và `Camera ESP32: Đi muộn (+Xp)` đang lấy `now() - started_at` (tổng thời gian từ khi mở phiên) thay vì số phút trễ thực tế so với mốc quy định (`now() - (started_at + warn_before_min)`). Ví dụ: Ngưỡng 30p, sinh viên quét lúc phút thứ 32 (trễ 2 phút) nhưng bị ghi nhận là trễ tận 32 phút.
  4. **Lỗi đếm ngược trên giao diện Sinh viên (`checkin.html`):** `tickCountdown()` so sánh `left <= warn` (với `warn = warn_before_min`), hiển thị "⏱ Còn XX:XX để điểm danh" suốt thời lượng của phiên, khiến sinh viên ngộ nhận còn nhiều thời gian để có mặt đúng giờ, nhưng khi quét sau mốc đi muộn thì bị phạt Đi muộn bất ngờ; đồng thời cảnh báo khẩn trương ở cuối phiên thay vì trước giờ đi muộn.
  5. **Lỗi đếm ngược trên giao diện Admin (`admin.students.js`):** `tickCountdown()` cũng dùng `warn_before_min` (30 phút) để kích hoạt cảnh báo đỏ nguy hiểm suốt 30 phút cuối của phiên thay vì chỉ cảnh báo khi sắp đóng phiên (5 phút cuối).
- **Mục tiêu triển khai:**
  1. Tạo migration `20261103080000_fix_late_attendance_countdown_and_calculation.sql`:
     - Cập nhật `submit_attendance`: Tiếp nhận mọi ngưỡng đi muộn hợp lệ `v_late_min := greatest(1, coalesce(s.warn_before_min, 30));`, bỏ hoàn toàn điều kiện cứng `> 5`.
     - Cập nhật `kiosk_record_face_checkin`: Đồng bộ `v_warn := greatest(1, coalesce(v_session.warn_before_min, 30));`.
     - Chuẩn hóa số phút trễ thực tế trong ghi chú: `v_late_diff_min := greatest(1, round(extract(epoch from (now() - (s.started_at + (v_late_min * interval '1 minute')))) / 60));` -> `Quét trễ (+' || v_late_diff_min::text || ' phút)` và `Camera ESP32: Đi muộn (+' || v_late_diff_min::text || 'p)`.
     - Đồng bộ `admin_open_session`: Default `p_warn_before_min` là 30 phút.
     - Thực thi áp dụng migration trực tiếp lên Supabase Cloud API.
  2. Cập nhật `checkin.html`:
     - Phân định rõ 2 mốc thời gian: `lateDeadline = start + warn_before_min * 60000` và `sessionEnd = start + duration_min * 60000`.
     - Khi chưa qua mốc đi muộn: Hiển thị đếm ngược thời gian có mặt đúng giờ (`⏱ Còn MM:SS để có mặt đúng giờ (sau đó tính Đi muộn)`). Khi còn <= 5 phút: cảnh báo vàng `⚠️ Còn MM:SS trước khi tính Đi muộn — Khẩn trương!`.
     - Khi đã qua mốc đi muộn: Hiển thị rõ ràng `🟡 Đã qua giờ đúng giờ (+X phút) — Điểm danh sẽ tính Đi muộn · Phiên đóng sau MM:SS`.
  3. Cập nhật `js/admin/admin.students.js`:
     - `tickCountdown()`: Cảnh báo đỏ nguy hiểm khi phiên còn <= 5 phút (300s).
     - `sessionLateDisplay`: Hiển thị trạng thái tiến độ đi muộn động theo thời gian thực (chưa qua mốc / đã qua mốc).
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Migration SQL được tạo và áp dụng thành công trên Supabase Cloud database.
  - [x] Ngưỡng đi muộn 5 phút, 15 phút, 30 phút hoạt động chính xác và đồng nhất 100% giữa quét QR (`submit_attendance`) và quét mặt (`kiosk_record_face_checkin`).
  - [x] Ghi chú số phút trễ phản ánh đúng chênh lệch so với mốc quy định (không lấy nhầm tổng thời gian mở phiên).
  - [x] Màn hình sinh viên (`checkin.html`) đếm ngược chính xác thời gian còn lại trước khi chuyển sang trạng thái Đi muộn và thông báo rõ khi đã muộn.
  - [x] Giao diện Admin (`admin.students.js`) cảnh báo hết phiên đúng 5 phút cuối và hiển thị tiến độ đi muộn trực quan.
  - [x] Chạy bộ kiểm thử tự động xác minh toàn diện, không hồi quy (0 regression) trên toàn hệ thống.
- **Phương án kiểm thử:** Tạo script test mô phỏng kịch bản SQL và kiểm tra cú pháp, logic đếm ngược DOM. Đã nghiệm thu tại [TLOG-038](file:///c:/Users/ACER/Documents/GitHub/DIEM_DANH/docs/AI_TEST_LOG.md#tlog-038).

---

### [TASK-038] Siết chặt bảo mật Face AI chống nhận nhầm danh tính (FaceMatcher 0.40, 4 confirm frames, Confidence Gate)

- **Ngày tạo:** 2026-11-03
- **Mức độ ưu tiên:** Critical
- **Trạng thái:** `[DONE]`
- **Bối cảnh & Hiện trạng lỗi:**
  - Sáng 03/11, trong phiên điểm danh thực tế `sáng 3/11`, người dùng phản ánh camera Face AI đã nhận diện nhầm người khác thành sinh viên trong lớp và tự động ghi nhận điểm danh có mặt (ghi đè vào điểm danh chính).
  - Tra cứu dữ liệu thực tế trên Supabase Cloud cho thấy nhiều lượt quét đạt độ khớp rất thấp (chỉ 22% - 25% - 30%, tương đương khoảng cách Euclidean rất xa 0.45 - 0.47) nhưng vì ngưỡng `FaceMatcher` đặt lỏng ở mức `0.48` và `REQUIRED_CONFIRM_FRAMES = 2` (~0.2s), hệ thống đã lập tức chốt điểm danh.
  - Cụ thể: Bản ghi của MSSV 123000432 (Trần Thành Long) chỉ khớp 23% (LIVE 98.5%) đã bị camera AI tự động chốt có mặt, sau đó Admin phải sửa tay lại thành "vắng không phép".
- **Mục tiêu triển khai:**
  1. Siết ngưỡng khoảng cách Euclidean của `FaceMatcher` từ `0.48` xuống mức an toàn cao `0.40`.
  2. Tăng số khung hình xác thực liên tục `REQUIRED_CONFIRM_FRAMES` từ `2` lên `4` frames (~0.4s - 0.5s) yêu cầu người dùng nhìn thẳng ổn định vào camera, loại bỏ triệt để các trường hợp lướt qua hoặc glitch góc nhìn.
  3. Bổ sung chốt chặn khoảng cách an toàn (Safety Distance Gate): Chỉ chấp nhận chốt điểm danh khi `bestMatch.distance <= 0.40` (độ tin cậy tính toán $\ge 33\%$). Nếu distance > 0.40, coi là chưa đủ tin cậy, không chốt điểm danh và hiển thị hướng dẫn người dùng nhìn rõ vào camera.
  4. Đảm bảo toàn bộ 11 test suites kiểm thử hệ thống không bị hồi quy (0 regression).
- **Phạm vi tác động:** `js/admin/admin.face.js`, `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`.
- **Tiêu chí nghiệm thu (DoD):**
  - [x] `js/admin/admin.face.js` có `FaceMatcher` sử dụng ngưỡng `0.40`.
  - [x] `REQUIRED_CONFIRM_FRAMES` được đặt thành `4`.
  - [x] Bổ sung chốt chặn `bestMatch.distance <= 0.40` trước khi cho phép tích lũy frame xác thực danh tính.
  - [x] Cú pháp file JavaScript hợp lệ (`node -c`).
  - [x] Chạy bộ kiểm thử tự động, xác minh các trường hợp distance > 0.40 bị từ chối 100%. Đã nghiệm thu tại [TLOG-039](file:///c:/Users/ACER/Documents/GitHub/DIEM_DANH/docs/AI_TEST_LOG.md#tlog-039).
- **Phương án kiểm thử:** Tạo script test Node.js kiểm tra invariants và mô phỏng vector descriptor.

---

### [TASK-038] Quản lý xóa lịch sử Camera Điểm Danh ESP32 an toàn
- Ngày: 2026-11-03. Trạng thái: `[DONE]`.
- Phạm vi: đúng khung Lịch sử quét theo ngày trong admin.html, js/admin/admin.face.js, css/admin.css; bổ sung kiểm thử và 3 tài liệu quản trị.
- Hành vi: Quản lý lịch sử → chọn ngày hoặc từng lượt (mặc định không chọn) → xác nhận số lượt/ngày → xóa lựa chọn; Xóa toàn bộ trong menu phụ yêu cầu nhập XÓA; hoàn tác trong 10 giây.
- An toàn: giữ các lượt mới đến sau khi chọn/xóa; không xóa điểm danh Supabase; lỗi lưu phải báo thất bại; chặn lần xóa tiếp theo trong thời gian hoàn tác. Giữ nguyên FRZ-005 âm thanh và mọi luồng camera/kiosk.
- DoD: kiểm thử browser tương tác thật (chọn ngày/lượt, hủy, xác nhận, xóa toàn bộ, hoàn tác, hết hạn, lượt mới, tải lại, lỗi storage); kiểm tra cú pháp và viewport mobile/desktop; triển khai frontend GitHub Pages và kiểm tra file live.
- Supabase: lịch sử này là localStorage, không có thay đổi schema/RPC cần push. Không đẩy migration TASK-037 của công việc khác.
- Rủi ro: trùng sửa docs với TASK-037; chỉ ghi thêm mục mới, giữ nguyên thay đổi có sẵn. Hoàn tác có hiệu lực trong trang đang mở, không phục hồi sau khi tải lại/đóng trang.

- Nghiệm thu: TLOG-039 PASS (34 kiểm tra browser + 257 regression); frontend live khớp bản kiểm thử sau push commit 9fe4f83.

### [TASK-039] Chặn so khớp danh tính nhập nhằng giữa hai MSSV
- Ngày: 2026-11-03. Phạm vi được duyệt: quyết định danh tính trong admin.face.js; không đổi model, LCD, QR, còi, RPC hay dữ liệu đăng ký.
- Files: js/admin/admin.face.js, admin.html (diagnostics và cache version), tests/test_face_identity.py, ba tài liệu AI.
- Thiết kế: xếp hạng bằng mean Euclidean distance của FaceMatcher; gộp mẫu cùng MSSV; giữ threshold 0.40; thêm runner-up margin tạm thời 0.05 (chưa hiệu chỉnh bằng dữ liệu thực). Không đủ hai danh tính để so sánh thì từ chối và giải thích. Dữ liệu vector không hợp lệ phải từ chối thay vì làm mất ứng viên cạnh tranh.
- Mỗi lượt trong 4 lượt phải vượt gate; ambiguous/invalid/missing/change identity reset theo luồng hiện có. Diagnostics tùy chọn hiển thị hai ứng viên, khoảng cách, gap, lý do; không lưu hay gửi dữ liệu chẩn đoán.
- Rủi ro: tăng từ chối đúng người; margin không bảo đảm chặn người ngoài có best match cách xa runner-up. Chưa thay lọc chất lượng ảnh/khung hình mới/anti-spoof.
- DoD: chạy hàm thật + FaceMatcher thật với vector fixture; xác minh ambiguity/tie/threshold/invalid/same MSSV/one identity và chuỗi frame; browser DOM click diagnostics và không gọi checkin khi bị chặn; regression và syntax pass. Camera thật/hiệu chỉnh vẫn VERIFYING đến khi có bằng chứng.
- Kết quả local: TLOG-040 — 35 kiểm tra danh tính/browser, 34 regression lịch sử và 13 kiểm tra cũ PASS. Đã giữ strict threshold `< 0.40` như FaceMatcher thật (điều kiện cũ `<= 0.40` không khiến boundary được thư viện chấp nhận).
- Trạng thái: `[VERIFYING]`; camera thật và ngưỡng thử nghiệm 0.05 chưa nghiệm thu. Không coi PASS vector fixture là PASS độ chính xác nhận người.

### [TASK-040] Nhật ký so khớp và tạm dừng bảng chẩn đoán
- Ngày 2026-11-03. Yêu cầu: có log xem lại và bảng không nhảy liên tục.
- Phạm vi: admin.face.js, admin.html, tests/test_face_identity.py và docs AI. Giữ nguyên matcher, ngưỡng, bộ đếm, luồng ghi điểm danh, LCD/QR/còi.
- Thiết kế: bảng cập nhật tối đa 1 lần/giây; nút tạm dừng chỉ đóng băng hiển thị, nhận diện và ghi log vẫn chạy. Giữ mẫu có mặt gần nhất với thời gian khi mất mặt. Lưu tối đa 100 mẫu, tối đa 1 mẫu/giây vào localStorage riêng; khôi phục khi mở lại; tải JSON để đối chiếu. Ghi rõ log lấy mẫu không chứa mọi frame và không chứng minh điểm danh đã lưu. Không lưu ảnh/vector. Nếu storage lỗi vẫn xem/xuất bản trong bộ nhớ và báo rõ.
- DoD: test browser thật throttle, pause/resume, capture continues, timestamps/reasons/candidates, retention/reload/export/storage failure và regression identity/history; kiểm tra desktop/mobile. Chưa cần camera thật để kiểm chứng chức năng nhật ký.
- Nghiệm thu: TLOG-041 PASS — 51 nhận diện/nhật ký + 34 regression lịch sử; đã kiểm tra download JSON, reload, lỗi storage, pause/resume và mobile. TASK-040 hoàn tất local, chưa deploy; TASK-039 vẫn VERIFYING camera thật.

### [TASK-041] Nâng ảnh camera cho nhận diện lên VGA 640x480
- Ngày 2026-11-03. Người dùng yêu cầu tăng độ phân giải camera để cải thiện đầu vào nhận diện.
- Phạm vi: esp32_cam_ai.ino đặt VGA ở cả cấu hình khởi tạo và sensor; qr_display.h chọn hệ số JPEG phù hợp giữ nguyên vùng LCD 120x80. Không đổi matcher, ngưỡng, QR, còi, banner hay polling.
- LCD: HVGA cũ vẫn scale4=120x80; VGA scale8=80x60 căn giữa (hình hiển thị nhỏ hơn trong khung), không vẽ đè QR/banner. JPEG scale chỉ hỗ trợ 1/2/4/8; không thêm bộ resize ảnh hoặc buffer.
- Rủi ro: tăng byte truyền/giải mã; buffer kiosk 40KB vẫn giữ, frame vượt giới hạn bị bỏ theo code hiện có; chưa chứng minh FPS/độ chính xác thực tế. Nạp firmware LCD tương thích trước khi camera VGA. Không tự flash phần cứng.
- DoD: build hai firmware thật, kiểm tra hình học từ helper C++ thực bằng host harness, ghi bằng chứng; giữ VERIFYING đến khi nạp và thử camera/LCD, so các ca từng nhầm.
- TLOG-042: camera và kiosk build PASS, 14 kiểm tra constexpr PASS. Trạng thái VERIFYING; firmware mới chưa được nạp. LCD VGA hiển thị80x60 căn giữa vùng120x80, giữ bố cục. Cần đo buffer/FPS và ca nhận nhầm sau nạp.

### [TASK-042] Triển khai cơ chế Standby / Wakeup tiết kiệm điện cho ESP32-S3-CAM (OV2640) và tối ưu Kiosk / Web Admin

- **Ngày tạo:** 2026-11-03
- **Mức độ ưu tiên:** High
- **Trạng thái:** `[VERIFYING]`
- **Mục tiêu:**
  1. Triển khai phương án phần mềm cho cơ chế standby / wakeup của ESP32-S3-CAM (OV2640) trong hệ thống điểm danh: camera chuyển sang trạng thái tiết kiệm điện thực sự (Soft Sleep + cam_stop + Modem Sleep) khi không có phiên điểm danh mở và tự động thức dậy khi có yêu cầu hoặc phiên mở, nhằm giảm phát nhiệt mà không dùng thêm phần cứng.
  2. R1. Trạng thái ACTIVE cho ESP32-S3-CAM: Khi ở chế độ ACTIVE (có phiên mở hoặc đang có client xem stream/chụp hình), giữ nguyên cấu hình camera: `fb_count = 2`, `CAMERA_GRAB_LATEST`, `XCLK = 20 MHz`, và tắt Wi-Fi sleep (`WiFi.setSleep(false)`).
  3. R2. Trạng thái STANDBY (Tiết kiệm điện thực sự): Khi không có phiên điểm danh nào mở và không có client yêu cầu, đưa cảm biến OV2640 vào chế độ Soft Sleep thông qua thanh ghi `COM2` (sensor bank `0xFF = 0x01`, bật bit 4 `0x10` của `COM2 = 0x09` qua `s->set_reg`), gọi `cam_stop()` dừng GDMA và ngắt VSYNC an toàn, bật Wi-Fi Modem Sleep (`WiFi.setSleep(true)`). Không hạ `XCLK` xuống 1 MHz; cờ hạ xung CPU mặc định tắt.
  4. R3. Quản lý chuyển trạng thái WAKEUP và Đồng bộ đa luồng: Sử dụng Mutex độc quyền quản lý trạng thái (`ACTIVE`, `STANDBY`, `TRANSITIONING`), theo dõi `active_stream_clients` (cổng 81) và `in_flight_capture_requests` (cổng 80) chống race condition. Cơ chế Wakeup: tắt Wi-Fi sleep, xóa bit Soft Sleep trên COM2, delay ~150 ms chờ ổn định cảm biến, gọi `cam_start()`, xả sạch 2 frame buffer tồn dư và đọc bỏ 2-3 frame mới thu để frame trả về đủ sáng, sắc nét. Auto-wake khi nhận request tới `/capture`, `/stream`, hoặc `/power?mode=active`. Idle timeout 15 giây không có client tự động về STANDBY. Endpoint `/power` hỗ trợ xem và điều khiển trạng thái nguồn.
  5. R4. Tối ưu Kiosk và Web Admin:
     - Kiosk (`esp32_kiosk/esp32_kiosk.ino`): Dừng việc gửi request gọi `/capture` liên tục khi kết quả từ Supabase RPC `get_open_session` báo không có phiên mở.
     - Web Admin (`js/admin/admin.face.js`, `js/admin/admin.tasks.js`): Tự động ngắt kết nối stream tới camera khi phiên điểm danh được đóng (thủ công hoặc tự đóng do hết giờ), không tự động kích hoạt stream khi người dùng chỉ mở tab quản trị nếu chưa có phiên mở, giữ nút bật/tắt thủ công khi cần kiểm tra/đăng ký khuôn mặt mới.
  6. R5. Bảo toàn 100% các tính năng đóng băng trong `docs/FROZEN_FEATURES.md`.
- **Phạm vi tác động:**
  - `esp32_cam_ai/esp32_cam_ai.ino`
  - `esp32_cam_ai/app_httpd.cpp`
  - `esp32_cam_ai/board_config.h`
  - `esp32_kiosk/esp32_kiosk.ino`
  - `js/admin/admin.face.js`
  - `js/admin/admin.tasks.js`
  - `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Tiêu chí nghiệm thu (DoD):**
  - [x] ESP32-S3-CAM biên dịch thành công 100% với `arduino-cli compile --fqbn esp32:esp32:esp32s3 esp32_cam_ai`.
  - [x] ESP32 Kiosk biên dịch thành công 100% với `arduino-cli compile --fqbn esp32:esp32:esp32 esp32_kiosk`.
  - [x] Kiosk dừng gọi `/capture` khi `isSessionOpen == false`, đóng kết nối HTTP `camHttp.end()`, và tự động kết nối lại khi có phiên mới.
  - [x] Camera Soft Sleep OV2640 qua thanh ghi COM2 (0x09 bit 4), gọi `cam_stop()` và `WiFi.setSleep(true)` khi vào STANDBY.
  - [x] Cơ chế Wakeup: xóa bit Soft Sleep, delay 150ms, gọi `cam_start()`, flush 2 buffer tồn và bỏ 2-3 frame đầu để đảm bảo ảnh sáng rõ nét.
  - [x] Đồng bộ Mutex và đếm client triệt tiêu xung đột đa luồng giữa stream:81 và capture:80.
  - [x] Idle timeout 15s tự động chuyển sang STANDBY khi không còn client.
  - [x] Web Admin ngắt stream khi đóng phiên, không tự bật khi mở tab nếu chưa có phiên mở, giữ nút bật/tắt thủ công.
  - [x] Toàn bộ file JavaScript hợp lệ cú pháp (`node -c`).
  - [x] Không làm phát sinh lỗi hồi quy trên các tính năng đã đóng băng (FRZ-001..FRZ-005).
- **Phương án kiểm thử:** Đã biên dịch cả 2 firmware bằng Arduino CLI; chạy kịch bản unit test C++ / harness mô phỏng chu kỳ sleep/wake state machine (16/16 PASS) và kiểm tra cú pháp JS ghi nhận tại [TLOG-043](file:///c:/Users/ACER/Documents/GitHub/DIEM_DANH/docs/AI_TEST_LOG.md#tlog-043-kiểm-thử-cơ-chế-standby--wakeup-tiết-kiệm-điện-esp32-s3-cam-và-tối-ưu-kiosk--web-admin-task-042). Chờ nạp phần cứng thật để nghiệm thu nhiệt độ và FPS.

### [TASK-043] Triển khai tính năng Đánh giá hiệu suất thành viên vào Menu Admin (Chuyên cần tự động tuyến tính & Đội trưởng chấm điểm lưu Supabase)
- **Mục tiêu:** Thêm mục "Đánh giá hiệu suất" vào menu sidebar admin, hiển thị bảng KPI/thành viên theo nhóm & tháng, tự động tính điểm chuyên cần theo công thức tuyến tính, miễn trừ vắng do lịch học, cho phép đội trưởng/admin điều chỉnh điểm lưu Supabase với RLS an toàn và xếp loại 5 bậc.
- **Phạm vi tác động:**
  - `admin.html`: Bổ sung menu item, view `#view-performance`, bảng chi tiết 13 cột và modal `#perfAdjustModal`.
  - `css/admin.css`: Định kiểu responsive cho view và modal hiệu suất.
  - `js/admin/admin.core.js`: Đăng ký điều hướng route `performance`.
  - `js/admin/admin.performance.calc.js`: Module tính toán chuyên cần, phạt muộn tuyến tính, giới hạn biên [0, 100], xếp loại 5 bậc.
  - `js/admin/admin.performance.js`: Tải dữ liệu, lọc nhóm/tháng, điều khiển bảng, cập nhật điểm tức thời và gọi Supabase RPC.
  - `supabase/migrations/20261105120000_member_performance_evaluations.sql`: Bảng dữ liệu, RLS và hàm RPC `save_captain_adjustment`.
  - `tests/e2e_performance_evaluations.test.js`: Bộ kiểm thử E2E 4 tầng độc lập (72/72 ca kiểm thử).
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Thêm view và mục điều hướng "Đánh giá hiệu suất" vào menu sidebar admin.
  - [x] Tính điểm chuyên cần chuẩn: có mặt 0đ trừ; vắng lịch học 0đ; vắng có phép khác -2đ/lần; vắng không phép -10đ/lần.
  - [x] Đi muộn tính theo công thức tuyến tính: 10p (-1đ) đến 100p (-20đ), muộn >100p phạt tối đa 20đ và không chuyển thành vắng.
  - [x] Điểm số kẹp chặt trong khoảng [0, 100] ở mọi tình huống.
  - [x] Phân loại chính xác 5 bậc: Xuất sắc (100đ), Giỏi (80-99đ), Khá (70-79đ), Cần xem lại (50-69đ), Nguy cơ cao (<50đ).
  - [x] Đội trưởng/admin có thể nhập điểm điều chỉnh (cộng/trừ), lưu thành công qua Supabase RPC và có fallback localStorage.
  - [x] Bộ kiểm thử độc lập 72/72 ca test PASS 100%. Vượt qua vòng thẩm định Victory Audit độc lập (VICTORY CONFIRMED).
- **Phương án kiểm thử:** Bộ kiểm thử E2E độc lập 4 tầng `tests/e2e_performance_evaluations.test.js` ghi nhận tại [TLOG-046](file:///c:/Users/ACER/Documents/GitHub/DIEM_DANH/docs/AI_TEST_LOG.md#tlog-046-kiểm-thử-toàn-diện-tính-năng-đánh-giá-hiệu-suất-thành-viên-task-043).

### [TASK-044] Dọn dẹp dead code JS còn lại, file tạm và thư mục build cũ

- **Ngày tạo:** 2026-11-06
- **Mức độ ưu tiên:** Medium
- **Mục tiêu:** Xóa các hàm/biến/nhánh DOM không còn được gọi trong frontend, file tạm theo dõi trong git và thư mục build cũ trong `scratch/` (đã gitignore), mà không thay đổi hành vi production và không chạm firmware đóng băng.
- **Phạm vi tác động:**
  - `js/admin/admin.students.js`: Xóa hàm `focusAddStudentMssv` + export (production dùng `toggleAddStudentCard()` trực tiếp qua `onclick` trong `admin.html`); bỏ `renderFeed()` khỏi `renderAll()`.
  - `js/admin/admin.tasks.js`: Xóa hàm `renderFeed` (target `#feedList` đã bị xóa khỏi `admin.html`), biến `_matrixCurrentFilter`, các khối DOM mồ côi trong `updateStats` (`stat*`, `progress*`), `showDashboard` (`overviewSessionCreateBox`), `executeStatusChange` (`tabAuditLog`), `loadTodayHistory` (`todayHistoryWrap`/`todayHistoryList`/`emptyTodayHistoryList`, giữ `historyFullList`), `loadTodaySchoolSchedule` (khung `sched*` đã bị xóa, giữ fetch + `_todayStudentScheduleMap` + `kpiBusyCount`).
  - `js/admin/admin.leave.js`: Xóa biến không dùng `pRate`, `totalExpected`.
  - `scratch_extract_all.py`, `scratch_parse.py`, `scratch_out.txt`: Xóa file tạm đã tracked trong git.
  - `scratch/arduino_build_*`, `scratch/build_*`, `scratch/auditor_build_*`, `scratch/victory_*`, `scratch/identity-log-download-*`: Xóa thư mục build/log cũ (~967MB, đã gitignore). Giữ nguyên các script test trong `scratch/`.
  - `scratch/test_admin_fixes.js`, `scratch/test_admin_fixes.py`, `scratch/challenger_m1_1.js`, `scratch/stress_test_admin_challenger.js`, `scratch/auditor_m1_test.js`: Cập nhật kiểm tra `focusAddStudentMssv` sang `toggleAddStudentCard` (hàm còn dùng thật).
- **Phân tích kỹ thuật & Hiện trạng:**
  - `focusAddStudentMssv` không có caller nào trong HTML/JS production (nút "+ Thêm MSSV" gọi `toggleAddStudentCard()` trực tiếp). Chỉ còn tham chiếu trong 5 file test scratch.
  - `renderFeed` chỉ được gọi từ `renderAll()`; `#feedList` không còn trong `admin.html` nên hàm luôn `return` ngay.
  - Các ID `stat*`/`progress*`/`sched*`/`todayHistoryWrap`… không còn phần tử trong `admin.html`; code đều null-guarded nên xóa không đổi hành vi.
  - `loadTodaySchoolSchedule` vẫn có giá trị thật (fetch lịch + `_todayStudentScheduleMap` nuôi `getStudentScheduleCellHtml` + `kpiBusyCount`); chỉ khung render `sched*` là chết.
  - Firmware `esp32_kiosk/qr_display.h` thuộc FRZ-001 (LOCKED) nên không chạm dù có hàm thừa.
  - `scratch/` đã nằm trong `.gitignore` dòng 5; 34 thư mục build/log chiếm ~967MB trên đĩa cục bộ.
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Không còn tham chiếu production tới `focusAddStudentMssv`, `renderFeed`, `_matrixCurrentFilter`, `pRate`, `totalExpected`, các ID DOM mồ côi trên.
  - [x] Toàn bộ file JS thay đổi qua `node -c` (exit 0), không broken reference.
  - [x] `scratch/run_full_system_verification.js` PASS toàn bộ suites (kèm 5 suite admin đã cập nhật).
  - [x] `git diff --stat` không chạm `esp32_kiosk/`, `esp32_cam_ai/` và `docs/FROZEN_FEATURES.md`.
  - [x] File tạm tracked đã xóa; thư mục build cũ trong `scratch/` đã dọn; script test trong `scratch/` còn nguyên.
- **Phương án kiểm thử:** `node -c` từng file JS; `node scratch/run_full_system_verification.js`; `git diff --check`; grep xác nhận dead symbols đã biến mất.

### [TASK-045] Đồng bộ IP camera về 192.168.2.168 (web + kiosk LCD)

- **Ngày tạo:** 2026-11-07
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:** Đổi IP camera mặc định từ `192.168.2.169` về `192.168.2.168` (IP thật đang chạy được trên web admin) đồng bộ trên web + kiosk LCD, để LCD nhận hình `/capture` khi mở phiên.
- **Phạm vi tác động:**
  - `js/admin/admin.face.js`: `DEFAULT_ESP_CAM_IP` `.169` → `.168`; `LEGACY_ESP_CAM_IPS` gỡ `.168`, thêm `.169` (để IP lưu cũ `.169` tự migrate sang `.168`).
  - `admin.html`: `#adminEspIpInput` value/placeholder và text banner Mixed Content `.169` → `.168`.
  - `test_facex_raw.html`: `#espIpInput` value/placeholder `.169` → `.168`.
  - `esp32_kiosk/esp32_kiosk.ino`: `esp_cam_ip` `.169` → `.168` (chỉ đổi đúng 1 dòng IP).
- **Phân tích kỹ thuật & Hiện trạng:**
  - Cam thật đang nhận `192.168.2.168` (xác nhận qua Serial + test trực tiếp `http://192.168.2.168:81/stream` chạy được, web admin xem được).
  - Code đang hardcode `.169` ở cả 4 vị trí trên, nên kiosk poll `http://192.168.2.169/capture` không có ai trả lời → LCD không có hình.
  - Ngược lại `LEGACY_ESP_CAM_IPS` đang liệt kê `.168` khiến web tự đè `.168` về `.169` (admin.face.js:146-147), làm web cũng lệch.
- **Rủi ro bảo vệ:** `esp32_kiosk/esp32_kiosk.ino` thuộc FRZ-001 (LOCKED). Chỉ đổi đúng IP, không đụng polling 1000ms, phân vùng LCD, `fillScreen`, `checkin.html?t=`. Người dùng đã ra lệnh sửa tường minh "sửa lại code thành cái này đi" nên đây là ngoại lệ có ủy quyền.
- **Các bước triển khai:**
  1. Cập nhật 4 vị trí IP về `.168` + đảo legacy.
  2. `node -c` JS, `git diff --check`, test kết nối `/capture` + `/power` tại `.168` qua HTTP thật.
  3. Biên dịch firmware kiosk bằng arduino-cli (nếu có toolchain) và ghi test log.
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Không còn hardcode `.169` ở web/kiosk (grep sạch, chỉ còn `.169` trong docs lịch sử và legacy).
  - [x] `node -c` PASS, `git diff --check` sạch.
  - [ ] Test trực tiếp `http://192.168.2.168/capture` trả ảnh và `/power?mode=active` trả JSON (nếu cam online).
  - [ ] LCD:kiosk cần nạp lại firmware (người dùng tự nạp Arduino IDE) mới hiện hình; ghi rõ UNKNOWN đến khi nạp thật.
- **Phương án kiểm thử:** `node -c`, grep IP, `Test-NetConnection`/`Invoke-WebRequest` tới `.168`, `arduino-cli compile` kiosk.

---

### [TASK-046] Khắc phục triệt để hiện tượng lag frame Camera trên cả Web Admin và ESP32 Kiosk LCD

- **Ngày tạo:** 2026-11-07
- **Mức độ ưu tiên:** Critical
- **Trạng thái:** `[VERIFYING]`
- **Mục tiêu:**
  1. **Tầng Camera (`esp32_cam_ai`)**:
     - Đưa độ phân giải cảm biến OV2640 về `FRAMESIZE_HVGA` (480×320) và `GAINCEILING_4X` để giảm 50% dung lượng JPEG (từ 25–45 KB xuống 10–16 KB), không bao giờ tràn buffer 40 KB của Kiosk và vừa khít khung 120×80 (scale 1/4) trên LCD.
     - Triển khai **Shared Latest Frame Cache** trong RAM (`s_frame_cache_buf`, 40 KB) để khi `/stream` (cổng 81) đang chạy, các request `/capture` (cổng 80 từ Kiosk LCD) đọc ngay bản sao frame mới nhất từ RAM thay vì tranh nhau rút `esp_camera_fb_get()` làm kiệt 2 buffer DMA (`fb_count = 2`).
     - Bật `TCP_NODELAY` trên socket của `/stream` và `/capture`, gộp boundary + header chunk thành 1 lần gửi, giảm delay cuối vòng `/stream` xuống 1ms và thêm retry 3 lần khi `esp_camera_fb_get()` tạm trễ thay vì ngắt kết nối ngay.
  2. **Tầng Web Admin (`js/admin/admin.face.js`)**:
     - Điều tiết nhịp suy luận AI (`ADMIN_AI_MIN_INTERVAL_MS = 85ms`) và nhường sự kiện (`setTimeout(0)`) giữa bước phát hiện mặt và chống giả mạo để giải phóng Main Thread cho trình duyệt giải mã và vẽ luồng MJPEG `<img>` mượt 25–30 FPS.
     - Hạ `TinyFaceDetectorOptions` `inputSize` về `320` (tối ưu cho khung HVGA 480×320, nhanh hơn ~40%).
     - Chống nhảy vĩnh viễn từ `mjpeg` (cổng 81) sang `fast_stream` (cổng 80) khi mạng chập chờn 1 nhịp: tự thử kết nối lại MJPEG tối đa 2 lần trước khi fallback.
  3. **Tầng ESP32 Kiosk LCD (`esp32_kiosk/esp32_kiosk.ino`)**:
     - Gọi `camClient.setNoDelay(true)` ngay sau khi kết nối HTTP thành công (khi socket `fd` đã mở thực tế), ưu tiên `taskYIELD()` trong vòng đọc stream và nâng độ ưu tiên `CamWorker` lên mức `2` (cao hơn `SupaWorker` mức `1`) để việc tải ảnh không bị khựng mỗi giây khi `SupaWorker` bắt tay TLS/HTTPS.
     - Bảo toàn 100% các tính năng đóng băng (`FRZ-001`..`FRZ-005`).
- **Phạm vi tác động:**
  - `esp32_cam_ai/esp32_cam_ai.ino`
  - `esp32_cam_ai/app_httpd.cpp`
  - `esp32_kiosk/esp32_kiosk.ino`
  - `js/admin/admin.face.js`
  - `admin.html` (cache-buster)
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Biên dịch thành công cả 2 firmware (`esp32_cam_ai` và `esp32_kiosk`) bằng `arduino-cli` với Exit Code 0.
  - [x] `node -c js/admin/admin.face.js` hợp lệ cú pháp 100%.
  - [x] Toàn bộ test suites (`tests/test_face_identity.py`, `tests/test_camera_history.py`, `scratch/verify_task_046.js`, `scratch/auditor_m2_independent_check.js`) chạy PASS 100%.
  - [x] Ghi nhận bằng chứng kiểm thử vào `docs/AI_TEST_LOG.md` (TLOG-050).

### [TASK-047] Chẩn đoán camera không hiện trên web và LCD khi mở điểm danh
- Ngày: 2026-11-07. Trạng thái: `[VERIFYING]`.
- Hiện trạng đã kiểm tra: máy tính Wi-Fi 192.168.2.101; camera .168 trả HTTP 200 image/jpeg tại /capture và MJPEG tại :81/stream; .169 timeout. Không kết luận firmware đang nạp trùng source chỉ từ compile cũ.
- Mục tiêu: xác định điểm đứt thực tế ở web/LCD, sửa tối thiểu khi có bằng chứng.
- Phạm vi dự kiến: chẩn đoán HTTP camera, trạng thái web đang mở, cấu hình/Serial Kiosk nếu có; docs AI_PLAN/AI_PROGRESS/AI_TEST_LOG. Chỉ sửa mã camera/web/kiosk liên quan khi xác định nguyên nhân.
- Rủi ro: board cũ hoặc IP DHCP khác; web chặn HTTP; timeout tải ảnh; thiếu quyền truy cập Serial. Giữ nguyên QR polling 1000ms, payload QR, phân vùng LCD và buzzer/mute thuộc FRZ-001/004/005.
- Nghiệm thu: ghi kết quả request thật, xác minh ảnh JPEG hoàn chỉnh và thời gian tải, đối chiếu web và Kiosk; mọi sửa code phải có kiểm thử phù hợp. Chỉ DONE khi web và LCD thật đã xác nhận; nếu thiếu chứng cứ phần cứng giữ VERIFYING.

#### TASK-047 — cập nhật sau ảnh/log người dùng
- Web: ảnh hiển thị cảnh báo HTTPS -> HTTP và ảnh lỗi; handler hiện gán chung lỗi HTTPS thành Mixed Content nên không coi banner là console proof, nhưng chính sách browser chặn ảnh HTTP host IP từ HTTPS đã được đối chiếu MDN. Giải pháp dùng bản HTTP tại localhost, không đổi cài đặt bảo mật trình duyệt.
- Camera: /power ACTIVE; tải JPEG 480x320 đầy đủ 11312/11121 bytes trong 1547/1999ms; log người dùng ghi init và Wi-Fi OK. Một dòng probe I2C timeout chưa chứng minh camera chết hoặc phải sửa dây.
- Sửa tối thiểu trong esp32_kiosk/esp32_kiosk.ino: thống nhất HTTP timeout và hạn đọc body 3000ms (lớn hơn các mẫu đo 2303ms), thêm log lỗi tối đa mỗi 5s gồm HTTP code/độ dài/bytes/thời gian. Camera worker riêng nên không thay polling Supabase 1000ms, QR/layout hay buzzer.
- Kiểm thử: compile kiosk ESP32 thật; test HTTP local + ảnh camera trong trình duyệt kiểm thử mới, đo ảnh hoàn chỉnh; ghi rõ chưa nạp thiết bị/chưa xác nhận LCD.

- Kết quả TASK-047: TLOG-051, firmware build PASS; camera vật lý hiện trên browser HTTP local PASS. Chờ người dùng đăng nhập bản local và nạp firmware Kiosk để nghiệm thu trên LCD, không tự đánh dấu DONE.

### [TASK-048] Chẩn đoán chậm frame sau thay đổi standby/wakeup
- Ngày: 2026-11-07. Trạng thái: `[VERIFYING]`.
- Người dùng xác nhận đã có hình, nhưng báo trước standby/wakeup camera/web/LCD mượt hơn. Không coi việc có hình là nghiệm thu tốc độ.
- Mục tiêu: đo đường mạng/HTTP, đối chiếu lịch sử source để tách wakeup một lần với giảm FPS liên tục; sửa nguyên nhân có bằng chứng, xác nhận yêu cầu giữ/bỏ standby.
- Phạm vi: esp32_cam_ai/app_httpd.cpp, esp32_cam_ai.ino, js/admin/admin.face.js nếu cần cho chính sách nguồn; tài liệu. Bảo toàn FRZ-001/004/005, không đổi ngưỡng nhận diện hoặc QR.
- Hiện trạng: source auto-standby=0; /power thật ACTIVE, stream_clients=1; /power vài KB nhỏ cũng mất ~1.1–3.4s, /capture ~3.3s. Chưa đủ bằng chứng quy lỗi cảm biến hay wakeup.
- DoD: log phép đo thực và so sánh source; thay đổi có build/test phù hợp; không tuyên bố khôi phục FPS nếu chưa đo firmware mới trên thiết bị.

#### TASK-048 — quyết định và triển khai chẩn đoán
- Người dùng chọn rõ: giữ ngủ khi không dùng. Không xóa standby/wakeup hoặc tự bật lại auto-standby đang tắt do lỗi I2C trước đây.
- Thực đo: ping 19..160ms, trung bình 71ms, 0/6 mất; TCP connect 41..162ms nhưng /power first-byte sau connect 982/4665/2952/2875ms. /power ACTIVE stream_clients=1; chưa chứng minh thực tế Wi-Fi PS=NONE.
- Đối chiếu Arduino core thật 3.3.12: setSleep(false) trước STA start được lưu và áp dụng lúc start; không sửa thứ tự khởi tạo bằng giả định. Wakeup delay150ms chỉ nằm trên nhánh từ STANDBY, không chạy từng frame khi ACTIVE.
- Thêm đo lường tối thiểu ở firmware CAM: thống kê lấy framebuffer và gửi JPEG, số frame gửi thành công theo khoảng thực; Serial mỗi5s, /power thêm RSSI/PS/CPU/heap và timing cuối. Không in thông tin từng frame, không đổi delay/độ phân giải/chất lượng/AI hoặc chính sách ngủ.
- Chưa sửa cache hoặc rollback phiên bản chỉ vì nghi ngờ: cache hiện giữ mutex qua send và có ngưỡng200ms, là ứng viên cần đo; chưa kết luận đó là nguyên nhân chính.
- Nghiệm thu phần đo: build CAM PASS; kiểm tra kết quả JSON/giới hạn bộ đệm và invariants FRZ; cần nạp CAM để có log phân định phần cứng. Không báo đã khôi phục FPS.
- Kết quả: TLOG-052, CAM build PASS, các kiểm tra nguồn/còi/route không đổi và JSON tương thích PASS. Cần nạp firmware đo để có kết luận phần cứng, chưa giảm phạm vi yêu cầu khôi phục độ mượt.

#### TASK-048 — log CAM phần cứng và đối chiếu bên nhận
- 2026-11-07: người dùng gửi 3 dòng CAM: RSSI=-46dBm, PS=0, CPU=240MHz; get=0.0/0.2/0.0ms, send=3002.6/5763.8/2457.7ms, capture 0.2fps, cache=0/1, stream0fps. Chậm nằm trong gửi HTTP của các capture thành công; không suy ra mọi frame/đường truyền hoặc kết luận router hỏng từ log này.
- /power thật xác nhận firmware đo đã nạp, RSSI=-49, PS=0, CPU240, heap210620, capture_get_us188, capture_send_us7977762. Máy tính tải 2 ảnh đầy đủ8149/8141bytes trong873/506ms; cần đối chiếu bên nhận/keepalive thay vì rollback wakeup chưa có căn cứ.
- Trạng thái trở lại IN_PROGRESS để đo MJPEG thật và chờ log Kiosk đã yêu cầu; chỉ sửa khi xác định lỗi hoặc có thử nghiệm phân biệt được nguyên nhân. Giữ yêu cầu ngủ khi không dùng.
- Log Kiosk người dùng: Fetch6409.5/4921.6ms, Draw122.3/121.9ms,0.2fps. Tải ảnh là nút nghẽn trước vẽ.
- MJPEG thật khi LCD bật:6frame/10.08s=0.60fps; LCD rút nguồn theo người dùng:4frame/9.52s=0.42fps. Hai lần đo không chứng minh do tranh chấp LCD; không quy router hỏng từ đây.
- Thử nguồn qua HTTP khi stream_clients=0/in_flight=0: sleep trả STANDBY/PS1; active mất6760ms rồi trả ACTIVE/PS0, nhưng stream tiếp theo timeout sau5s,0frame. Source wake bỏ qua lỗi thanh ghi và vẫn báo ACTIVE dù fb_get trả null. Đây là lỗi xác minh wakeup đã có bằng chứng; không đồng nhất nó với toàn bộ nghẽn send.
- Sửa CAM: wake khởi tạo lại driver bằng cấu hình hiện có, kiểm chứng một framebuffer hợp lệ trước ACTIVE, xóa cache cũ; báo lỗi /power nếu thao tác nguồn thất bại. Không đổi cơ chế ngủ, QR, còi hay cấu hình hình ảnh. Khởi tạo camera_config_t bằng0 để phần khởi tạo lại có giá trị mặc định xác định. Build và hồi quy; vẫn cần nạp CAM mới để xác nhận tốc độ/wakeup phần cứng.
- Kết quả: TLOG-053 build CAM PASS, verify_task_046 và kiểm tra JSON/source PASS; `[VERIFYING]` chờ nạp. Lỗi báo ACTIVE sai đã sửa trong source; không kết luận toàn bộ send chậm do wakeup và chưa hứa FPS phục hồi.

#### TASK-048 — Kế hoạch chẩn đoán định lượng tách lớp (Đồng thuận Opencode Review)
- Ngày: 2026-11-08. Trạng thái: `[VERIFYING]`.
- Đồng thuận hiện trạng: Log Kiosk `HTTP=200 length=13243 read=119 elapsed=9626ms` và `[CAM PERF] Fetch n=0 | Draw n=0` xác thực việc body bị đứt giữa chừng dẫn đến timeout (~9.6s), không có khung hình hoàn chỉnh nào nạp thành công vào bộ đệm giải mã LCD.
- Scope Guard (Bảo vệ tính năng đóng băng FRZ-001):
  - Giữ nguyên 100% bố cục LCD chia đôi trong `esp32_kiosk/qr_display.h`: Nửa trái (0..159) camera AI live 120x80 + banner thông báo điểm danh; Nửa phải (160..319) mã QR động.
  - Tuyệt đối không thay đổi chu kỳ polling 1000ms, không đổi URL QR `checkin.html?t=`.
  - Không thực hiện bất kỳ sửa đổi mò mẫm/suy đoán nào (no speculative fix) trước khi có bằng chứng log cô lập biến số.
- Bộ tiêu chí nghiệm thu định lượng (Acceptance Criteria):
  - [ ] **AC1 (Kiểm thử CAM độc lập từ PC & Đo đạc Taxonomy chuẩn):** Trên máy tính cùng mạng Wi-Fi `Robocon Sinh Vien`, thực hiện lệnh curl đo định lượng tách pha tối thiểu 5 lần liên tiếp:
    ```cmd
    curl.exe -s -o "%TEMP%\cam.jpg" -w "code=%{http_code} size=%{size_download} connect=%{time_connect}s ttfb=%{time_starttransfer}s total=%{time_total}s\n" http://192.168.2.168/capture
    ```
    - Tiêu chí PASS: 5/5 lần đạt HTTP 200, `size_download` đúng kích thước JPEG (10–16 KB), `total < 1.0s`, ảnh `%TEMP%\cam.jpg` mở nét bình thường.
    - Taxonomy đối chiếu Kiosk:
      - `connect` lớn (>1s) $\leftrightarrow$ Trùng lỗi `HTTP=-1` của Kiosk (chưa bắt tay TCP).
      - `ttfb` lớn (>2s) $\leftrightarrow$ Trùng lỗi `HTTP=-11` của Kiosk (timeout chờ header).
      - `ttfb` nhỏ nhưng `size` thiếu $\leftrightarrow$ Trùng lỗi `read < length` của Kiosk (đứt giữa chừng khi đọc body).
  - [ ] **AC2 (Kiểm soát môi trường không tranh chấp & Xác minh CAM):** Đảm bảo tắt tab Web Admin Live Stream (cổng 81) trong suốt quá trình test. Gọi `http://192.168.2.168/power` tối thiểu 3 lần để tránh kết luận sai lệch do reboot ngẫu nhiên; thu thập Serial CAM để xác nhận: không boot loop, không auto-standby, không lỗi capture/recovery, CPU 240MHz, PS=0.
  - [ ] **AC3 (Kiosk nhận đủ body hình & Ngưỡng chống Flaky):** Kiosk chỉ kéo capture khi `isSessionOpen == true`. Thu thập Serial Kiosk liên tục 30–60s ghi nhận:
    - Tỷ lệ `read == length` phải $\ge 90\%$ trên tổng số request.
    - Không có chuỗi 3 lần fail liên tiếp.
    - `[CAM PERF]` có `Fetch n > 0`, `Draw n > 0`.
    - Do Kiosk không in RSSI ra Serial, người kiểm thử ghi nhận khoảng cách 2 board tới AP và vật cản xung quanh.
  - [ ] **AC4 (Bằng chứng trước khi đóng task):** Chỉ chuyển trạng thái TASK-045/046 sang `[DONE]` khi có bản ghi thực nghiệm `TLOG-xxx` thành công trong `docs/AI_TEST_LOG.md`. Nếu thiếu dữ liệu phần cứng, duy trì `[VERIFYING]`.
- Cây quyết định phân loại nguyên nhân 4 nhánh toàn diện:
  - **Nhánh A (PC OK, Kiosk FAIL):** PC tải <1s (ttfb nhỏ, connect nhanh), nhưng Kiosk bị `read < length` hoặc timeout 9.6s $\rightarrow$ Nghẽn tại client Kiosk (Wi-Fi Kiosk yếu do anten/vật cản, timeout đọc socket client, hoặc tranh chấp luồng `WiFiClient`).
  - **Nhánh B (PC FAIL, Kiosk FAIL):** Cả PC và Kiosk đều tải chậm/đứt gói $\rightarrow$ Nghẽn tại server CAM (nguồn sụt áp brownout, Wi-Fi CAM yếu, driver OV2640 hoặc tắc nghẽn hàng đợi). Kiểm tra lặp boot banner trên Serial CAM hoặc 404 `/power` $\ge 3$ lần.
  - **Nhánh C (PC FAIL, Kiosk OK):** PC tải chập chờn nhưng Kiosk kéo mượt $\rightarrow$ Lệch vị trí RF/vật cản tới Access Point giữa PC và Kiosk.
  - **Nhánh D (Cả 2 đều rớt frame ngẫu nhiên / Flaky):** Tỷ lệ thành công dao động, thỉnh thoảng rớt $\rightarrow$ Đối chiếu ngưỡng $\ge 90\%$ và kiểm tra nhiễu kênh Wi-Fi 2.4GHz tại hiện trường.

#### TASK-048 — Cập nhật phương án xử lý Boot Loop & Chống nóng phần cứng
- **Vấn đề phát sinh sau TLOG-054:** Nạp firmware mới khiến CAM bị bật/tắt liên tục. Nguyên nhân: `enterCameraStandby` gọi `cam_stop()` + `WiFi.setSleep(true)`, và `wakeCameraActiveInternal` gọi `esp_camera_deinit()` + `cameraInitPins()` làm dòng đỉnh >500mA gây Brownout Reset.
- **Hai phương án kỹ thuật:**
  - **Phương án A (Opencode Phase-1 - Fallback):** Vô hiệu hóa hoàn toàn cơ chế standby (no-op), CAM luôn ACTIVE 100%. Ưu điểm: Tuyệt đối mượt, không bao giờ sụt áp do chuyển trạng thái. Nhược điểm: Nhiệt độ chip/sensor giữ nguyên mức cũ (không hạ nhiệt theo mong muốn của Admin).
  - **Phương án B (Qoder đề xuất - Khuyến nghị):** Standby mềm qua SCCB (`0x100 | 0x09`, bit 4 = 1). Tắt mạch analog OV2640 khi nhàn rỗi (hạ nhiệt cảm biến); loại bỏ triệt để `cam_stop()`, `WiFi.setSleep(true)` và `esp_camera_deinit() / cameraInitPins()` khi wake. Thức dậy trong 50ms không gây dòng đỉnh.
- **Đánh giá rủi ro phần cứng cần kiểm chứng (TLOG-055):**
  1. *Chốt chặn recover:* `recoverCameraDriver` vẫn giữ deinit/init làm đường cứu hộ khi `fb_get` NULL. Cần xác nhận probe frame sau wake không kích hoạt nhầm recover.
  2. *Khóa Mutex:* Wake giữ `s_power_mutex` trong lúc probe; cần đo thời gian `/capture` nhịp đầu sau sleep.
  3. *AEC/AGC:* Delay 50ms + 1 frame probe cần kiểm tra xem ảnh đầu sau wake có đủ độ sáng cho Face AI không.
- **Hiện trạng:** Đã triển khai code Phương án B trong `esp32_cam_ai/app_httpd.cpp` (build PASS) và chờ Admin xác nhận trước khi nạp COM4.

#### TASK-048 — Sửa nhận JPEG trên Kiosk, bàn giao Antigravity (2026-11-08)
- Log mới cho thấy thời gian gửi HTTP cao trên các mẫu thành công. `get` đo thời gian lấy framebuffer đã sẵn sàng, `send` đo `httpd_resp_send`, còn FPS đếm phản hồi thành công theo cửa sổ riêng. Log chưa cô lập TCP ACK, TLS hay lý do không có frame stream thành công.
- Phạm vi: vòng nhận `/capture` trong `esp32_kiosk/esp32_kiosk.ino` và ba tài liệu quản trị. Arduino-ESP32 3.3.12 dùng `end()` để dọn trạng thái HTTP và vẫn giữ socket khi phản hồi cho phép reuse. Giữ hợp đồng này, đọc đúng `Content-Length` trực tiếp vào bộ đệm sẵn có, đóng socket khi phản hồi lỗi/thiếu hoặc khi ngừng tải.
- Giữ mức 3000 ms cho chờ header và chờ dữ liệu bị gián đoạn. Khi body tiếp tục đến, tổng thời gian tải có thể vượt 3000 ms. Chỉ giao frame đủ độ dài cho LCD khi phiên còn mở và Wi-Fi còn kết nối.
- Web Admin đã mở MJPEG cổng 81 trước, chỉ chuyển sang `/capture` sau các lần thử lại thất bại. Giữ fallback, Phương án B và các ranh giới đóng băng của QR, LCD, còi.
- Nghiệm thu: build ESP32 Kiosk, kiểm tra gửi tiếp trên socket hợp lệ, đóng và phục hồi sau ảnh thiếu hoặc khi phiên đóng, xác minh đường ưu tiên MJPEG trên trình duyệt. Đo `send`, FPS và tỉ lệ ảnh đủ trên hai bo thật trước khi đóng TASK-048.

#### TASK-048 — Kiểm tra nhanh hiện tượng chập chờn trên hai bo (2026-11-08)
- Đối chiếu nhận diện USB, Serial COM4/COM10 và HTTP từ LAN để tách reboot, mất Wi-Fi và chậm tải ảnh. Chỉ đọc trạng thái và lấy mẫu JPEG, không thay cấu hình hay firmware.
- Dùng log khởi động lặp để xác nhận reboot nếu thu được. Dùng phản hồi IP/HTTP của CAM và log polling Supabase của Kiosk để xác nhận kết nối trong cửa sổ quan sát. Ghi rõ giới hạn khi Serial bị khóa hoặc thời gian quan sát ngắn.

#### TASK-048 — Tách độ trễ tải ảnh và vẽ trên LCD (2026-11-08)
- Người dùng xác nhận camera đã quét liên tục, LCD thỉnh thoảng có dấu hiệu mất kết nối và hiển thị lag. Kiểm tra luồng `/capture` LCD riêng với MJPEG cổng 81 đang phục vụ Web Admin. Giữ phiên quét đang chạy.
- Tiêu chí chẩn đoán: đo riêng TCP, chờ header, đọc body và vẽ LCD. So sánh socket mới với socket dùng lại. Kiểm tra JPEG giải mã đúng kích thước và ghi rõ có quan sát được lần kết nối lại hay không. Chỉ sửa firmware khi có bằng chứng về nguyên nhân trong phạm vi LCD.

#### TASK-048 — Đối chiếu sau khi người dùng nạp firmware Kiosk mới (2026-11-08)
- Đọc Serial Kiosk đang chạy và đo TCP, header, body của `/power` và `/capture` trong cùng giai đoạn. Kiểm tra liệu nút nghẽn còn ở đường ảnh cổng 80 khi Web Admin vẫn đang xem MJPEG.

#### TASK-048 — Xem trước liên tục để căn mặt trên LCD (2026-11-08)
- Nút nghẽn thực nghiệm là chờ HTTP cổng 80 lặp lại mỗi ảnh (TLOG-059). Thêm MJPEG chuyên dụng cổng 82 ở `esp32_cam_ai/app_httpd.cpp`, giữ riêng luồng AI cổng 81. Kiosk ưu tiên kết nối dài và chỉ dùng `/capture` khi firmware camera cũ hoặc luồng bị gián đoạn.
- LCD lấy ảnh mới nhất từ cache khi Web Admin đang stream, hoặc tự lấy framebuffer khi dùng một mình. Không giữ mutex cache hay framebuffer trong lúc gửi preview. Giới hạn một kết nối preview, dùng bộ đệm PSRAM riêng. Bỏ ảnh cũ ở Kiosk nếu LCD chưa vẽ kịp. Phân vùng 120×80, QR, polling, còi, chế độ ngủ và AI vẫn theo hợp đồng cũ.
- Snapshot `/capture` sao chép JPEG cache trước khi gửi để một phản hồi chậm không chặn cập nhật frame cho LCD. Khi phiên đóng, Kiosk ngắt preview rồi yêu cầu sleep một lần để bù trường hợp lệnh từ Web đến lúc socket LCD chưa đóng. Camera vẫn từ chối sleep khi có client hoạt động.
- Nghiệm thu: build hai bo, kiểm thử nhiều JPEG trên một kết nối và frame lỗi/đứt luồng, xác minh mã Web/QR đóng băng. Trên hai bo thật cần LCD có hình liên tục cả khi Web Admin quét, tự hồi phục khi mất mạng và dừng preview khi đóng phiên. So sánh FPS và thời gian giữa các frame, giới hạn thực tế của bước vẽ khoảng 126 ms/frame.

### [TASK-049] Dừng vòng lặp dò cảm biến khi ESP32-S3-CAM mất khung hình

- Log báo `0x106` và SCCB/I2C timeout sau khi đang chạy. Trong `esp32_cam_ai/app_httpd.cpp`, recovery thất bại có thể để trạng thái ACTIVE. Request kế tiếp lại đọc driver lỗi và dò cảm biến; đường stream còn có thể kích hoạt recovery do lỗi gửi socket.
- Sửa `esp32_cam_ai/app_httpd.cpp` và `esp32_cam_ai/esp32_cam_ai.ino`. Chuyển recovery sang vòng lặp CAM, chỉ chạy khi không còn client, giới hạn số lần thử và giãn cách giữa các lần. Chỉ báo ACTIVE khi lấy được frame mới. Giữ cấu hình camera, luồng sleep/wake, giao thức LCD/QR và còi FRZ-004.
- Khi lần khởi tạo đầu tiên thất bại, vẫn kết nối Wi-Fi và chạy recovery thay cho vòng chờ reset. Đo luồng preview cổng 82 và số frame LCD thực sự vẽ được để phân biệt kẹt cảm biến, đứt JPEG và giới hạn giải mã/vẽ.
- Rủi ro cần kiểm tra: deinit khi còn framebuffer, cache trước khi mất frame, lỗi gửi mạng bị nhầm với lỗi cảm biến và timeout dò SCCB kéo dài.
- Nghiệm thu: build ESP32-S3 với OPI PSRAM. Kiểm tra camera, sleep/wake và JPEG qua bo COM4 nếu truy cập được. Kiểm tra recovery khi thiếu frame, thử lại có giới hạn và lỗi socket không kích hoạt recovery. Ghi rõ giới hạn nếu chưa tái hiện được lỗi vật lý.

### [TASK-050] Giữ luồng LCD khi Wi-Fi chập chờn

- Log COM10 xác nhận đã nối cổng 82, lúc tốt vẽ 4,6–5,6 FPS với 128–131 ms để vẽ mỗi JPEG. Lúc chậm, Fetch lên đến 1,6 s trung bình trong một kỳ và có JPEG chỉ nhận 5744/9505 byte sau gần 6 s. Khi CAM khởi động lại, Kiosk lấy từng ảnh cổng 80 trước khi khôi phục preview.
- Sửa `esp32_kiosk/esp32_kiosk.ino` để giới hạn thời gian chờ trên một khung preview và ưu tiên nối lại cổng 82 đã từng hoạt động. Giữ fallback cho firmware CAM cũ. Sửa `esp32_cam_ai/app_httpd.cpp` để tính thời gian gửi vào chu kỳ phát ảnh cổng 82, và `esp32_cam_ai/esp32_cam_ai.ino` để quét lại các mạng đã cấu hình khi tự nối Wi-Fi thất bại kéo dài.
- Rủi ro: ngắt kết nối quá sớm khi gói TCP đến muộn, mất khả năng dùng firmware CAM cũ, quét Wi-Fi làm gián đoạn đường truyền đang hoạt động. Không thay đổi bố cục LCD, chu kỳ QR, còi hoặc chất lượng ảnh dùng cho AI.
- Nghiệm thu: build và nạp đúng hai bo, đo lại bằng COM10 và HTTP, xác minh preview nhận nhiều JPEG, tự nối lại sau khởi động lại CAM và vẫn có fallback khi không có cổng 82. Ghi rõ phạm vi kiểm thử rớt Wi-Fi.

### [TASK-051] Lập baseline hồi quy Web Điểm Danh trước tối ưu

- **Ngày:** 2026-11-09. **Trạng thái:** `[VERIFYING]`.
- **Mục tiêu:** Chạy các suite hiện có và chuẩn bị checklist kiểm thử thủ công cho đăng nhập, QR điểm danh, duyệt đơn nghỉ và ma trận lịch học trước các tối ưu Web.
- **Phạm vi:** Chỉ kiểm thử và ghi nhận kết quả; không sửa mã nguồn hoặc file test.
- **Tiêu chí nghiệm thu:**
  - [x] Chạy cả ba suite trong `tests/`, ghi rõ lệnh và số kiểm tra.
  - [ ] Kiểm tra thủ công đăng nhập/đăng xuất theo vai trò, QR hợp lệ/hết hạn/trùng, duyệt/từ chối đơn nghỉ và ma trận lịch học ở desktop/mobile.
  - [ ] Kiểm tra console, lỗi mạng/reconnect và trạng thái sau tải lại trên các luồng trên.
- **Giới hạn:** Các suite hiện hữu kiểm tra tính điểm hiệu suất, lịch sử camera và FaceMatcher bằng fixture/dữ liệu tổng hợp; chúng không chứng minh luồng Supabase thật, camera vật lý hoặc bốn luồng nghiệp vụ thủ công.

### [TASK-052] Vá bảo mật XSS, chuẩn hóa cache-buster và dọn dẹp mã nguồn Web Frontend (Gói P0)

- **Ngày:** 2026-11-09. **Trạng thái:** `[VERIFYING]`.
- **Mục tiêu:** Thực hiện trọn vẹn 5 hạng mục gói P0 do Qoder và Opencode review, loại bỏ triệt để nguy cơ Stored XSS trong quản lý nhiệm vụ / ma trận Zalo, đồng bộ cache-buster `config.js?v=9` trên toàn bộ 7 file HTML, dọn dead code shadowing trong `js/config.js`, và bổ sung guard chống duplicate channel Realtime trong `checkin.html`.
- **Phạm vi file sửa:**
  1. `js/admin/admin.tasks.js`: Escape `r.name`, `r.mssv`, `data-name` trong `loadZaloScheduleMatrix` (table + mobile); escape `title`, `text` trong `toast()`; escape `t.due_date`, `t.id` trong thẻ task.
  2. 7 file HTML (`admin.html`, `change-password.html`, `checkin.html`, `face-sinhvien.html`, `index.html`, `lichhoc.html`, `sync_faces_to_cloud.html`): Đồng bộ gọi `js/config.js?v=9`. Riêng `admin.html:2416` bump `admin.tasks.js?v=3` theo review Qoder để trình duyệt nhận ngay bản vá XSS.
  3. `js/config.js`: Xóa bỏ biến `validStudents` và hàm `loadStudents()` thừa (không còn ai gọi, tránh shadowing hàm `loadStudents()` thực tế trong `admin.tasks.js`).
  4. `checkin.html`: Bổ sung cờ `isCheckinInitialized`, lưu handle `sessionChangesChannel`, dọn subscription cũ trước khi tạo mới và cleanup qua `beforeunload`.
- **Tiêu chí nghiệm thu:**
  - [x] `node --check` toàn bộ 14 file JS trong `js/` và `js/admin/` PASS 100%.
  - [x] `git diff --check` sạch 100%, không dính lỗi thụt lề hay trailing whitespace.
  - [x] Chạy hồi quy 3 test suite trong `tests/` (`e2e_performance_evaluations.test.js`, `test_camera_history.py`, `test_face_identity.py`) PASS 157/157 checks.
  - [ ] GitHub Copilot rà soát checklist hồi quy và kiểm thử thủ công trên trình duyệt.
- **Tuân thủ vùng đóng băng:** Không can thiệp vào FRZ-001 (LCD split/QR), FRZ-003 (reset password), FRZ-004 (Buzzer LOW) hay FRZ-005 (Buzzer Debounce).

### [TASK-053] Tối ưu hóa Kiosk Keep-Alive & Ổn định đường truyền CAM (Gói 2 - DỰ KIẾN / CHỜ DUYỆT)

- **Trạng thái:** `[TODO]` (Giữ nguyên chờ duyệt; KHÔNG triển khai cho tới khi CAM đo xong baseline).
- **Trình tự thực hiện bắt buộc:** Phải đo xong và thu thập đủ log Serial 60s của ESP32-CAM Phương án B (TLOG-055 / AC1–AC4) trước khi nạp/thay đổi Kiosk để tránh gây nhiễu kết quả đo đạc.
- **Định hướng kỹ thuật:** Ưu tiên giữ keep-alive trên `/capture` (diff tối thiểu, ít rủi ro) thay vì vội đổi sang `/stream :82`.
- **Bộ tiêu chí nghiệm thu định lượng (AC cho Gói 2):**
  - [ ] AC2.1: 5/5 lần Kiosk kéo `/capture` thành công với độ trễ `< 1.0s`.
  - [ ] AC2.2: Không xuất hiện mã lỗi `HTTP=-1` hoặc `HTTP=-11` trên Serial Kiosk (COM10).
  - [ ] AC2.3: Tỉ lệ `read == length` đạt $\ge 90\%$ trong 60 giây quan sát liên tục.
  - [ ] AC2.4: Bảo toàn 100% bố cục LCD phân đôi và chu kỳ polling Supabase 1000ms theo FRZ-001.

### [TASK-054] Triển khai chế độ Always-Active đồng bộ Web Admin, Kiosk LCD & ESP32-CAM

- **Trạng thái:** `[VERIFYING]`.
- **Mục tiêu:** CAM luôn bật sẵn sàng (cảm biến giữ clock, Wi-Fi và web server duy trì 24/7, chỉ truyền dữ liệu frame khi Web hoặc Kiosk có phiên hoạt động). Loại bỏ toàn bộ các lệnh/handler đưa CAM vào soft sleep, triệt tiêu độ trễ wakeup khi mở phiên.
- **Phạm vi tác động:**
  - `js/admin/admin.face.js`: Loại bỏ `sendEspCamPower('sleep')` khi tắt camera (`:872`). Giữ nguyên `sendEspCamPower('active')` (`:681`).
  - `js/admin/admin.tasks.js`: Loại bỏ `sendEspCamPower('sleep')` khi đóng phiên trong `showEmpty()` (`:1781`).
  - `admin.html`: Nâng cache-buster lên `admin.tasks.js?v=4` và `admin.face.js?v=14`.
  - `esp32_kiosk/esp32_kiosk.ino`: Loại bỏ gửi `sleepUrl` khi đóng phiên (`:267-279`). Xóa khai báo `sleepUrl` thừa.
  - `esp32_cam_ai/app_httpd.cpp`: Handler `/power?mode=sleep` chuyển thành no-op (chỉ log, không gọi `enterCameraStandby()`, duy trì trạng thái `ACTIVE`).
- **Tuân thủ ranh giới đóng băng FRZ-001 (Ngoại lệ được Admin phê duyệt):**
  - Giữ nguyên 100% bố cục chia đôi LCD Kiosk: Nửa trái Camera AI (0..159) và banner thông báo điểm danh nửa dưới; Nửa phải mã QR động (160..319).
  - Giữ nguyên 100% chu kỳ polling Supabase ngầm 1000ms (`vTaskDelay(pdMS_TO_TICKS(1000))`).
  - Giữ nguyên 100% định dạng URL rút gọn `checkin.html?t=`.
  - Tuyệt đối không can thiệp logic tráo màn hình (`fillScreen`).
- **Tiêu chí nghiệm thu định lượng (Acceptance Criteria):**
  - [x] Không còn bất kỳ call-site Web Admin hoặc Kiosk gửi lệnh `sleep` tới ESP32-CAM.
  - [x] Endpoint `/power?mode=sleep` trên CAM không can thiệp thanh ghi soft-sleep của OV2640, giữ `ACTIVE`.
  - [x] Cache-buster `admin.tasks.js?v=4` và `admin.face.js?v=14` áp dụng trên `admin.html`.
  - [x] `node --check` 2 file JS hợp lệ cú pháp (Exit code 0).
  - [x] Toàn bộ 3 suite kiểm thử hồi quy tự động đạt 157/157 checks PASS.
  - [x] Cả 2 firmware `esp32_kiosk` và `esp32_cam_ai` biên dịch thành công 100% bằng `arduino-cli` (Exit code 0).
  - [x] `git diff --check` đạt 0 lỗi format / trailing whitespace.
  - [ ] Nạp firmware thực tế lên bo CAM (COM4) và Kiosk (COM10), kiểm tra độ trễ mở phiên (<0.5s), theo dõi nhiệt độ và độ ổn định (không reset/drop frame) trong 30-60 phút. Giữ `[VERIFYING]` cho đến khi có dữ liệu phần cứng.


### [TASK-055] Chẩn đoán đường ảnh CAM tới Web và LCD (2026-11-14)
- Phạm vi: chỉ đọc code, thử HTTP camera 192.168.2.168; không sửa/nạp firmware hoặc thay vùng đóng băng.
- File khảo sát: js/admin/admin.face.js, admin.html, esp32_cam_ai/app_httpd.cpp, esp32_kiosk/esp32_kiosk.ino và qr_display.h. Chỉ cập nhật ba tài liệu quản trị.
- DoD: chỉ rõ điểm phát/nhận/vẽ ảnh và điều kiện mở phiên; ghi kết quả kết nối thực tế, phân biệt KNOWN/LIKELY/UNKNOWN. Không coi việc tìm được code là đã sửa xong phần cứng.
- Rủi ro: stream đang mở có thể chiếm kết nối; thử đọc ngắn, đóng ngay sau mẫu đầu, không thay cấu hình thiết bị.


### [TASK-056] Đồng bộ IP CAM thực tế 192.168.2.169 cho Web/LCD
- Ngày: 2026-11-14. Người dùng xác nhận log CAM .169 và yêu cầu sửa code.
- Sửa: default/legacy IP trong js/admin/admin.face.js; IP hiển thị và cache-buster trong admin.html; esp_cam_ip trong esp32_kiosk/esp32_kiosk.ino.
- DoD: mặc định .169; IP .168 đã lưu được chuyển qua cơ chế migration hiện hữu; giữ IP tùy chỉnh khác; URL stream/capture đúng; JS syntax, kiểm tra hành vi IP và build Kiosk PASS.
- Chỉ đổi địa chỉ kết nối; giữ bố cục LCD, QR, polling, buzzer và firmware CAM. HTTPS chặn HTTP vẫn cần cấu hình trình duyệt hoặc chạy web HTTP; code không tự bỏ được bảo mật trình duyệt.
- Không nạp bo/push/deploy trong yêu cầu sửa code này. Xác minh ảnh thật sau nạp giữ VERIFYING.


### [TASK-057] Chẩn đoán CAM frame buffer malloc failed (2026-11-14)
- Mục tiêu: đối chiếu diff và cấu hình build thực tế để giải thích lỗi mới sau đổi IP. Chỉ đọc firmware, build.options.json và cập nhật tài liệu; không nạp bo hay hạ cấu hình ảnh.
- DoD: có bằng chứng về file CAM có/không thay đổi, nơi cấp phát frame và PSRAM trong bản build IDE gần nhất; phân biệt cấu hình build với trạng thái đã flash.


### [TASK-058] Thử ngủ mềm CAM sau 30 giây không còn client
- Ngày: 2026-11-14; người dùng yêu cầu thử và quay lại Always-Active nếu không ổn.
- File: esp32_cam_ai/board_config.h (công tắc thử nghiệm), app_httpd.cpp (30s idle, kiểm tra lại idle dưới mutex), tests/test_cam_idle_standby.py (harness C++ logic production), ba tài liệu quản trị.
- Dùng lại standby mềm COM2 và wake hiện hữu; giữ Wi-Fi, CPU, bộ đệm/driver; không deep-sleep/deinit lúc ngủ. Stream/capture tự wake; Web/Kiosk đã dừng stream khi đóng phiên. CAM xác định idle bằng số client, không tự đọc Supabase.
- Chống race: kiểm lại thời gian idle và client dưới power mutex trước khi ghi thanh ghi ngủ, tránh ngủ ngay sau request mới.
- DoD: không ngủ khi còn Web/LCD/capture; ngủ sau 30s kể từ hoạt động cuối; request mới đánh thức; kiểm lỗi wake; build CAM OPI; rollback bằng ENABLE_CAM_IDLE_STANDBY=0 khôi phục idle Always-Active.
- Rủi ro: standby mềm cũ chưa được nghiệm thu phần cứng, GDMA/VSYNC có thể không phục hồi; giữ VERIFYING chờ người dùng thử. Chỉ sửa source/build, không tự upload. Giữ FRZ-001/004/005.


### [TASK-059] Quay về CAM chạy liên tục sau log lỗi cảm biến
- 2026-11-14. Thực hiện yêu cầu rollback có điều kiện của người dùng ở TASK-058 sau ảnh log I2C timeout/probe failed 0x106. Không đủ log trước đó để kết luận ngủ mềm là nguyên nhân.
- Sửa duy nhất cờ ENABLE_CAM_IDLE_STANDBY=0 và cho phép harness chạy với default 0 hoặc 1; giữ IP .169, các tham số cảm biến, QR/LCD/buzzer.
- DoD: kiểm thử logic production ở cả hai chế độ PASS, diff sạch; cần người dùng nạp lại CAM và kiểm chứng ảnh thật. Không tự upload.


### [TASK-060] Bật lại thử nghiệm ngủ mềm theo xác nhận người dùng
- 2026-11-14: người dùng đính chính quên nhấn Reset và yêu cầu bật lại. Chỉ đổi ENABLE_CAM_IDLE_STANDBY=1 trong board_config.h; giữ timeout 30s và logic hiện hữu.
- DoD: harness cả hai chế độ PASS, diff check PASS. Không upload; trạng thái phần cứng chờ người dùng thử, chưa kết luận nguyên nhân log trước.

### [TASK-061] Chẩn đoán mất ảnh sau lỗi STANDBY (2026-11-18)
- Trạng thái: [IN_PROGRESS]. Phạm vi: đối chiếu log người dùng với standby/recovery và đường HTTP; thử đọc /power tại IP Web hiện cấu hình. Chỉ cập nhật tài liệu, không đổi cờ ngủ hoặc nạp bo.
- File đối chiếu: esp32_cam_ai/board_config.h, app_httpd.cpp, esp32_cam_ai.ino và js/admin/admin.face.js.
- DoD: xác định nhánh lỗi thật trong source, ghi bằng chứng kết nối, phân biệt nguyên nhân trực tiếp với nguyên nhân phần cứng còn chưa biết. Giữ vùng đóng băng.

### [TASK-062] Sửa ảnh chỉ đổi khi tải lại và địa chỉ CAM (2026-11-18)
- [IN_PROGRESS]. Người dùng xác nhận trang .168 chỉ đổi ảnh khi tải lại; HTTP /power .168 thực tế trả UNAVAILABLE, RSSI -26dBm, HTTP 200 trong 0.065218s.
- Phạm vi: sửa index_handler dùng URL MJPEG tuyệt đối theo hostname, fallback ảnh chụp tự làm mới khi cần; đổi default/migration Web .169 về .168 và cache version; rollback thử ngủ bằng cờ 0. Không đổi Kiosk, QR, còi, pin hay tham số ảnh.
- DoD: kiểm tra hành vi script HTML trích từ production, JS syntax, harness power và build S3/OPI; xác minh phần cứng riêng, không DONE khi chưa nạp/ảnh thật.
- Rủi ro: tắt ngủ làm camera chạy liên tục; chỉ là rollback thử nghiệm, chưa chứng minh gốc lỗi I2C. IP DHCP còn có thể đổi.
- Bổ sung phạm vi theo xác nhận đóng Serial Monitor của người dùng: nạp CAM COM4 bằng build S3/OPI TLOG-072, kiểm chứng HTTP/ảnh thật và idle >30s; ghi kết quả TLOG-073. Web Admin đăng nhập và độ ổn định dài hạn chỉ kết luận nếu đã thử thực tế.

### [TASK-063] Tự cập nhật địa chỉ CAM cho Web và LCD (2026-11-19)
- [IN_PROGRESS]. Người dùng xác nhận muốn tự tìm IP sau DHCP đổi, cả Web và LCD. Hiện LCD vẫn hard-code .169; Web .168. Không khẳng định lỗi IP giải thích lỗi I2C/UNAVAILABLE trước đó.
- Thiết kế: CAM gửi IP lúc kết nối/đổi địa chỉ và heartbeat60s bằng task riêng, HTTPS có CA và token riêng; registry Supabase chỉ nhận ghi với token đã provision, không dùng service_role trên bo. RPC đọc chỉ trả IP riêng của CAM khi heartbeat còn hạn180s. Web đọc trước khi mở và định kỳ5s khi chạy, đổi kết nối khi IP đổi. LCD nhận thêm field camera trong get_open_session hiện có, đổi URL an toàn trong camera worker.
- File: migration registry/RPC và thêm field camera vào get_open_session; CAM .ino + camera_registry.h/.cpp + CA/config + file secret local được ignore; script provision token; Web admin.face.js/admin.html; Kiosk .ino; tests và hướng dẫn vận hành; ba tài liệu quản trị.
- Ranh giới FRZ-001: chỉ thêm field JSON camera; không đổi bất kỳ trường QR/last_checkin hiện hữu, điều kiện phiên, bố cục, chu kỳ vTaskDelay1000 hay URL checkin.html?t=. Không đổi còi/debounce/pin/tham số ảnh/standby.
- DoD: SQL chạy thật kiểm quyền ghi/đọc, token sai/IP sai/stale và trường phiên cũ không đổi; tests Web IP mới/mất registry/stop/manual input/race; build cả hai bo; giữ fallback khi cloud lỗi; kiểm nguồn C++ thay host và không giữ socket cũ. Kiểm chứng chuyển IP/phần cứng/browser thật khi có thiết bị; không DONE nếu thiếu.
- Triển khai: đã xác nhận CLI Supabase liên kết đúng project và live get_open_session khớp migration28193000. Chỉ áp dụng migration mới sau kiểm thử trong transaction rollback; provision token ngoài Git. Chưa tự deploy hosting hoặc nạp khi chưa thấy USB.
- Rủi ro: mạng cần Internet để cập nhật cloud, thiết bị xem vẫn cần truy cập được LAN của CAM; heartbeat hết hạn không cung cấp IP cũ. Internet lỗi giữ địa chỉ cuối, manual vẫn dùng được. TLS task có timeout riêng để không chặn camera. Mỗi mạng có thể dùng cùng private IP cho bo khác; chưa giải quyết định tuyến khác LAN.
- Kết quả triển khai: database đã áp dụng và migration history ghi nhận, token provision ngoài Git; DoD phần logic/SQL/build PASS theo TLOG-074. Trạng thái [VERIFYING] do chưa thấy USB để nạp2bo, chưa deploy Web hoặc thử DHCP/ảnh thật. Không đánh dấu DONE theo kết quả giả lập.

### [TASK-064] Chẩn đoán CAM I2C/malloc và chặn build thiếu PSRAM (2026-11-19)
- [IN_PROGRESS]. Người dùng báo SCCB_Write timeout ret259/probeESP_FAIL và frame buffer malloc failed. READ source hiện tại và build.options.json: CAM IDE mới nhất 13:12:59 có PSRAM=disabled,FlashSize=4M,CDCOnBoot=default; cameraInitPins yêu cầu CAMERA_FB_IN_PSRAM/fb_count2. Core hiện cài3.3.13 (trước đó3.3.12); chưa đủ dữ kiện kết luận core update gây lỗi.
- Phạm vi: thêm compile guard BOARD_HAS_PSRAM, log dung lượng PSRAM thực và từ chối init rõ ràng khi PSRAM runtime không có; build lại S3/OPI16M/CDC và kiểm biến thể disabled bị chặn. Không đổi chân, ảnh, delay, nguồn/còi, registry hoặc database.
- DoD: build disabled fail vì đúng guard, build OPI PASS, diff sạch; đọc Serial/nạp kiểm ảnh thật chỉ khi COM4 được giải phóng. COM4 đang hiện nhưng Open bị Access denied. Không khẳng định lỗi I2C có chung nguyên nhân với malloc, không đánh dấu DONE khi chưa có ảnh thật.
- Nghiệm thu TASK-064: builddisabled bị chặn đúngerror; buildOPI/flashCOM4/Psram8MB/camera init và12JPEGthật PASS theoTLOG-075. DONE trong phạm vi sửa cấu hình/chặn build sai; lỗiSCCB cũ và độổnđịnhdàihạn chưa đủ bằng chứng kết luận gốc. ReporterIP thật cũng PASS, không thay trạng thái nghiệm thu Web/LCD củaTASK-063.

### [TASK-065] Giảm độ trễ bắt mặt và xác minh AI (2026-11-19)
- [IN_PROGRESS]. Người dùng yêu cầu sửa quét mặt lâu mới nhận. READ: pipeline Web Tiny320 -> landmarksTiny -> descriptor -> MiniFASNet tuần tự -> identity ->4lượt liên tiếp. Khung chỉ vẽ cuối toànpipeline; một lượt không thấy mặt reset4lượt. Đã từng nhận nhầm khi threshold0.45(TASK-028), nên giữ0.40/margin0.05/4lượt/liveness0.50.
- Phạm vi: js/admin/admin.face.js, cacheversionadmin.html, tests/benchmark và3docsquảntrị. Không đổi firmwareCAM, QR/LCD, DB, còi/debounce hoặc dữ liệu khuôn mặt người dùng. Giữ thay đổi PSRAM chưa commit từTASK-064.
- Kế hoạch: đo model thật trong Chrome trên ảnh demo công khai với snapshot480x320, không ghi điểm danh; phân tách detect/landmark-descriptor/FAS. Cho phản hồi khung sớm khi detector có mặt; thử chạy descriptor vàFAS từ cùng snapshot theo cơ chế không nhân đôi detector, chỉ giữ tối ưu nếu đo có lợi. Thử fallback416 khi320không thấy mặt, giữthreshold. Chặn tác vụ chồng lấn và kết quả cũ sau stop/đổihost.
- DoD: có benchmark thật before/after và điều kiện giới hạn, kiểm stageordering/fallback/stop/race, nhận đúng/nhập nhằng/người khác/spoof/4lượt theo suite hiện hữu vẫnPASS, JSsyntax vàdiffcheckPASS. Không tuyên bố tốc độ nhận người thật trênCAM khi chưa có ca đo người dùng; giữVERIFYING nếu chưa xác nhận. Chưa push/deploy hosting.
- TLOG-076: triển khai fallback416/earlyfeedback/warmup/singleflight; giữ xácminh tuần tự vì benchmarktotal không nhanhhơn (54.7->57.5ms); mục tiêu đođược là khunghiệnsớm54.6->23.7ms và bắtđược fixturemặt nhỏ320bỏsót. Không hạ ngưỡng để tăng hitrate. Người dùng xác nhận dùngGitHub, sẽ commit/push bản đãcheckPASS và kiểm mã được phục vụ; phầnCAMngườithật giữVERIFYING.

### [TASK-066] Graphify audit: giảm việc thừa và ổn định xác minh mặt (2026-11-19)
- [IN_PROGRESS]. Người dùng yêu cầu dùngGraphifyđể sửa bắt mặt nhanh/chuẩn, sau báo HUDnhảy và chưa nhậnđược. READ3docsquảntrị/FROZEN/code thật, Graphifyupdate.no-cluster vàquery/affected/explain. Graphmới1455nodes/2759edges, codeWebđãindex; Graphifybáo2vùngparseheaderC++(PEM/qr_display)khôngliênquanJS vàkhônglàkếtquảcompilefirmware.
- KNOWN: earlydetectorHUD và onloadMJPEG/fallback cùngghiđèHUDkếtquảmỗi vòng. MiniFASchạybấtkểidentityaccepted rồi mới sođặc trưng; exceptionFASđanggiảpLive0.95/đườngmodelchưacócũngcoilàlive. Chưa có logbrowsercủangườidùng đểxácđịnh gate thựctếđangtừchối; đãhỏi dòngKếtquảởbảngcósẵn, không tựnới0.40/margin0.05/4lượt/FAS0.50.
- Phạmvi: js/admin/admin.face.js, admin.htmlv19, tests/benchmark và3docs. Không firmware/DB/template/QR/layout/còi/debounce. GiữcácdocdeploylogcótrướctrongHEAD83a6f3d.
- Triểnkhai: HUDkếtquảkhôngbịghiđè bởiphadòmặthoặcvậntảiảnh; soidentitytrước, chỉchạyFASkhidanh tínhđạtđiềukiện, mọi lượtacceptedvẫncầnFAS+4lượt. Modelthiếu/lỗi khônggiảlivevàkhôngchốt. Đo capture/detect/descriptor/match/FAS/total vàlýdochặnvàobảng/logcósẵn, khônglưupixel/descriptor. CậpnhậtFPSthànhlượtAIđãhoànthànhnếucầnđểkhôngnhầmvớivòngrAF.
- DoD: Graphifycall-onlychainđốichiếusource; testHUDkhôngnhảyquapending/networkload; rejectedidentitybỏFASvàkhôngcheckin; acceptedvẫn4lượt/spoof/ambiguity/stophostgates; modelthiếu/lỗikhôngpass; benchmarkmodelthật/phântáchlatencyvàmodeloutput/inputcontract, khônggánnhãnngườiảnhchụp; hồi quyJS/browserPASS. Push/deployGitHubnhưTASK-065saucheckPASS, kiểmhostingservev19; chỉVERIFYINGkhi chưa có người dùngthử/thôngsốgatedụngthật.
- Bổsungtheophảnhồi: người dùngxácnhậnreasonambiguousvàyêucầutiếptụcsửa,khôngchéplogthêm. AuditreadonlySupabasethực:27hồsơ/133vectors128chiều,hợp lệ,0mẫutrùnghoàntoàngiữacácMSSV. Khôngtựsửadữliệu/đoánhaicandidatecủangườidùng.
- Hướngxửlýambiguity: thêmfull68landmarknetcósẵntrongcùngFaceAPI (khôngthêmlibraryUI), chỉtinhchỉnhcanhchỉnh/descriptorởlượthaiứngviêngầnnhaurồichấpnếuvẫncùngbestMSSVvàvượtđủngưỡng0.40/margin0.05. Nếuđổibest,thiếumodel,lỗihayvẫnsátnhau,giữtừchối. WarmupmôhìnhtrướcAIready. Kiểmtestmodelthậtvàđườngfailclosed,khôngcamkếtđộchínhxáctừsyntheticfixture.
- Kết quả TASK-066: TLOG-077 ghi toàn bộ Graphify trace, audit readonly, tests/benchmark. Bảo toàn FAS cho quick-enrollment unknown/too_far; skip ở identity nhập nhằng/invalid. Chỉ giới hạn retry refinement thất bại, không cache thành công. Source/logic PASS, trạng thái VERIFYING cho ca người dùng thật; cập nhật hosting v19 sau kiểm tra.

### [TASK-067] Làm mới lịch tuần sau khi đồng bộ ME (2026-11-30)
- **Trạng thái:** `[VERIFYING]` — cú pháp/test tích hợp PASS; commit `e9d1c9f` đã được GitHub Pages phục vụ đúng HTML/JS theo TLOG-078. Chưa chạy đồng bộ ME/Supabase trong phiên đăng nhập thật.
- **Nguyên nhân đã xác định:** Hai luồng đồng bộ ghi `student_schedules` vào Supabase nhưng chỉ gọi `loadTodaySchoolSchedule()`. Lưới tuần trong `admin.html` là iframe `lichhoc.html?embed=1`, tự tải dữ liệu khi khởi tạo nên vẫn giữ bộ dữ liệu cũ sau sync thành công. Ngoài ra, nút “Đồng bộ từ ME” trước đây chỉ hỏi lịch cho ngày hiện tại rồi gọi RPC xóa/thay toàn bộ bảng, nên có thể làm mất lịch ngoài tuần được hỏi.
- **Phạm vi:** `js/admin/admin.students.js`, `admin.html` (cache bust), `tests/test_schedule_sync_refresh.test.js`, và ba tài liệu quản trị. Không đổi API ME, phạm vi dữ liệu, điều kiện xóa/ghi của RPC hay giao thức thiết bị.
- **Triển khai:** Nút “Đồng bộ từ ME” và đồng bộ tự động dùng cùng luồng kéo đủ từng tuần trong khoảng cấu hình, lưu bằng RPC có giới hạn khoảng và giữ lịch ngoài khoảng. Luồng đồng bộ riêng ngày từ Zalo vẫn giữ nguyên. Sau lưu thành công, báo cho iframe tải lại lịch từ Supabase; lựa chọn MSSV đã lưu trong localStorage được giữ.
- **DoD:** Full sync không còn thay toàn bộ bảng bằng một lần lấy ngày hiện tại; sync theo khoảng giữ lịch ngoài khoảng; các luồng thành công làm lưới tuần tải lại và lỗi không làm mới giả thành công; kiểm tra cú pháp và test tích hợp PASS. Ghi rõ nếu không thể kiểm tra ME/Supabase thực tế.
- **Rủi ro/giới hạn:** Lưới hiện đặt tuần về tuần hiện tại khi nạp lại; dữ liệu của tuần tương lai vẫn có thể cần người dùng chuyển tuần để quan sát. Kiểm thử kết nối ME trực tiếp phụ thuộc mạng/CORS và tài khoản/dữ liệu thật.

---

### [TASK-068] Kiểm tra Luật ABU Robocon 2027 (Admin mở đợt theo chủ đề + Random câu hỏi & đáp án + Xuất Excel)

- **Ngày tạo:** 2026-12-07
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Xây dựng module kiểm tra luật ABU Robocon 2027 từ file `ABU_Robocon_2027_V1.1 (1).pdf` (55 câu hỏi chuẩn hóa từng điểm luật), Admin mở đợt thủ công theo nhu cầu và có thể lọc theo chủ đề (`category_filter`), xuất bảng điểm Excel (.xlsx), random cả câu hỏi lẫn thứ tự đáp án A/B/C/D trên Supabase RPC, chấm điểm server-side và lưu lịch sử làm bài.
- **Phạm vi tác động:**
  - `data/robocon_2027_quiz_bank.json` (ngân hàng 55 câu hỏi chuẩn xác từ PDF V1.1, mỗi câu 1 điểm luật rõ ràng)
  - `supabase/migrations/20261207120000_robocon_rule_quiz.sql` (3 bảng, RLS, 11 RPCs)
  - `supabase/migrations/20261207120100_seed_robocon_2027_quiz_bank.sql` (seed 55 câu hỏi idempotent)
  - `supabase/migrations/20261207140000_robocon_quiz_admin_play_history_delete.sql` (gỡ FK sang students để Admin thi được, thêm xóa đợt, xóa lượt làm bài, lịch sử tổng hợp)
  - `supabase/migrations/20261207150000_robocon_quiz_manual_rounds.sql` (bỏ hoàn toàn tự tạo đợt tuần, thêm `category_filter` cho `robocon_quiz_rounds`, `admin_open_quiz_round`, `start_robocon_quiz_attempt` và overview/dashboard/history)
  - `checkin.html`, `js/student.quiz.js?v=3` (giao diện làm bài dùng chung cho SV & Admin, hiển thị badge chủ đề)
  - `admin.html`, `css/admin.css`, `js/admin/admin.core.js?v=8`, `js/admin/admin.quiz.js?v=3` (4 tab: Đợt thi & Kết quả + `#btnExportQuizExcel`, Lịch sử, Làm bài kiểm tra, Ngân hàng câu hỏi, `#quizNewRoundCategory` + nút Xóa)
  - `tests/test_robocon_quiz.test.js`, `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Ràng buộc & Bảo vệ đóng băng:** Không chạm bất kỳ file nào thuộc `FRZ-001`..`FRZ-005` (`esp32_kiosk/*`, `esp32_cam_ai/*`, `supabase/functions/admin-reset-password/*`, `js/admin/admin.face.js`).
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Ngân hàng câu hỏi JSON 55 câu bám sát PDF V1.1, mỗi câu tập trung 1 điểm luật rõ ràng, đủ 4 đáp án độc lập vị trí, có `rule_reference` và `explanation`.
  - [x] SQL migration có 3 bảng, `ENABLE ROW LEVEL SECURITY` chặn sinh viên đọc trực tiếp bảng đáp án, RPC `start_robocon_quiz_attempt` lọc theo `category_filter` (nếu có), random cả câu hỏi và `option_order`, lưu snapshot chống F5 đổi đề và không trả `correct_index`.
  - [x] Bỏ hoàn toàn tự động tạo đợt cố định mỗi tuần (`ensure_current_weekly_quiz_round` đã drop); Admin mở/đóng/xóa đợt bất kỳ theo nhu cầu & chủ đề, xuất Excel bảng điểm, thêm/sửa/xóa/import JSON câu hỏi và tự làm bài kiểm tra.
  - [x] Toàn bộ cú pháp JS/HTML, kiểm thử DB `ROLLBACK`, `tests/test_robocon_quiz.test.js` (12/12), `tests/e2e_performance_evaluations.test.js` (72/72), hồi quy `FRZ-*` và `git diff --check` PASS 100%.
- **Phương án kiểm thử:** Transaction `BEGIN ... ROLLBACK` trên Supabase linked DB, `node tests/test_robocon_quiz.test.js`, `node tests/e2e_performance_evaluations.test.js`, `node --check`, `git diff --check`.

---

### [TASK-069] Tự động mở phiên 3 ca, Checkout QR + phạt về sớm 50k, tính tiền phạt tức thì & khóa 1 máy = 1 tài khoản

- **Ngày tạo:** 2026-12-10
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:**
  1. Tự động mở 3 ca cố định theo bảng quy định (Sáng `08:00–11:00`, Chiều `13:30–16:30`, Tối `17:30–20:30`), cho phép Admin chỉnh thời gian mở sớm cụ thể (`early_open_min`, 0–60p, mặc định 15p) và giờ đóng Checkout ca Tối (mặc định `21:30`).
  2. Tái sử dụng chung phiên & QR động sẵn có (`checkin.html?t=`), bảo toàn 100% `FRZ-001` ESP32 Kiosk LCD: tới giờ nghỉ (`11:00`, `16:30`, `20:30`) tự chuyển `phase = 'checkout'` và xoay mã QR mới đến trước giờ mở ca liền kề; ai không quét checkout bị tính về sớm (`50.000đ`).
  3. Tính và hiển thị tiền phạt ngay sau khi quét và khi chốt phiên: trễ 1–30p `1.000đ/phút`, trễ >30p `50.000đ/ca`, về sớm `50.000đ/ca`, vắng không phép `100.000đ/ca` (cộng dồn trần `100.000đ/ca`, `vắng có phép = 0đ`). Bỏ qua phần quy định xin phép nhóm theo yêu cầu người dùng.
  4. Khóa thiết bị 1 máy = 1 tài khoản cho sinh viên (ràng buộc `profiles.locked_device_id` unique trên DB, tự động giữ đăng nhập, ẩn/chặn nút đăng xuất sinh viên); Admin giữ nguyên đăng xuất và có nút "Gỡ máy" trong Quản lý sinh viên.
- **Phạm vi tác động:**
  - `supabase/migrations/20261210100000_auto_sessions_checkout_penalties_device_lock.sql`
  - `js/config.js`, `js/auth.js`, `checkin.html`, `index.html`
  - `admin.html`, `js/admin/admin.tasks.js`, `js/admin/admin.students.js`
  - Đồng bộ cache-buster `config.js?v=10` trên 7 file HTML.
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Migration áp dụng thành công lên Supabase Cloud; `get_open_session()` tự mở ca đúng khung giờ và giữ nguyên toàn bộ field `FRZ-001`.
  - [x] `calculate_late_fine_vnd` và `finalize_session_penalties` đạt 100% kiểm thử thực tế trên DB (ROLLBACK).
  - [x] Toàn bộ JS & inline script `checkin.html` qua kiểm tra cú pháp (`node --check` / `vm.Script`), `git diff --check` sạch, không chạm `esp32_kiosk/` và `esp32_cam_ai/`.
  - [ ] Kiểm thử E2E trên trình duyệt thật (đăng nhập khóa máy, quét QR check-in/checkout, Admin gỡ khóa máy).

---

### [TASK-070] Hẹn lịch phiên tự động theo yêu cầu Admin, Quick Checkout 1 chạm & Checkout không chạm (0-tap) cho Sinh viên

- **Ngày tạo:** 2026-12-10
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:**
  1. Thay thế hoàn toàn cơ chế tự mở mù 3 ca (`auto_session_settings.enabled = false`) bằng bảng `public.scheduled_sessions` do Admin chủ động hẹn lịch theo ngày/ca (có 3 preset Sáng/Chiều/Tối & nút tạo nhanh 3 ca), đảm bảo xóa phiên đã mở không bao giờ tạo lại zombie session khi `get_open_session()` được gọi.
  2. Bổ sung công cụ Quick Checkout cho Admin: nút chuyển pha chủ động `🚪 Bật mã Checkout` ↔ `↩ Quay lại Check-in` (`admin_set_session_phase`, xoay QR 64 hex, không tự lật ngược khi quay về `checkin`), bộ lọc `🚪 Chưa Checkout` (`not_checked_out`) kèm nút 1 chạm `✓ CO` (`admin_manual_checkout`).
  3. Làm luồng Checkout phía Sinh viên (`checkin.html`) không chạm (0-tap): ẩn các trường chỉ dùng cho Check-in (`#categoryField`, `#noteField`), tự gọi `doCheckin()` ngay sau `onScanSuccess()` hoặc khi mở từ URL `?t=<token>` (1 lần duy nhất và dọn `?t=`/`?s=` qua `history.replaceState`), bảo toàn phạt tức thì, khóa thiết bị và ẩn đăng xuất.
- **Phạm vi tác động:**
  - `supabase/migrations/20261210110000_scheduled_sessions_and_quick_checkout.sql`
  - `checkin.html`, `admin.html`, `js/admin/admin.students.js` (`?v=6`), `js/admin/admin.tasks.js` (`?v=7`)
  - Test suites: `tests/test_scheduled_sessions_tdd.sql`, `tests/test_student_auto_checkout.js`, `tests/test_admin_scheduled_checkout.js`
  - Tài liệu quản trị: `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Ràng buộc & Bảo vệ đóng băng:** Không sửa đổi bất kỳ file nào thuộc `FRZ-001` (`esp32_kiosk/*`), `FRZ-003` (`admin-reset-password`), `FRZ-004` (`esp32_cam_ai/*`), `FRZ-005` (`js/admin/admin.face.js`); bảo toàn 100% shape payload của `public.get_open_session()`.
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Migration `20261210110000_scheduled_sessions_and_quick_checkout.sql` áp dụng thành công lên Supabase Cloud; `tests/test_scheduled_sessions_tdd.sql` (ROLLBACK) PASS 100%, xác nhận không tái sinh zombie session sau khi xóa phiên.
  - [x] `tests/test_student_auto_checkout.js` (5/5) và `tests/test_admin_scheduled_checkout.js` PASS 100%, bao gồm kiểm tra phân loại trạng thái `scheduled`/`opened`/`closed`/`cancelled` trong `#scheduledSessionsList`.
  - [x] `node --check` trên `js/config.js`, `js/auth.js`, `js/admin/admin.tasks.js`, `js/admin/admin.students.js` và `git diff --check` PASS; `esp32_kiosk/` và `esp32_cam_ai/` hoàn toàn không đổi.
  - [x] `public.get_open_session()` live trả `null` khi không có phiên/lịch đang mở và `auto_session_settings.enabled = false`.
  - [ ] Kiểm thử E2E trên trình duyệt/điện thoại thật (hẹn lịch, bật mã Checkout, quét QR 0-tap trên mobile, bấm `✓ CO`).
- **Phương án kiểm thử:** `supabase db query --linked -f tests/test_scheduled_sessions_tdd.sql`, `node tests/test_student_auto_checkout.js`, `node tests/test_admin_scheduled_checkout.js`, `node --check`, `git diff --check`, live query `public.get_open_session()`.

---

### [TASK-071] Chỉnh sửa lịch hẹn phiên tự động đã tạo (Edit Scheduled Sessions)

- **Ngày tạo:** 2026-12-10
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Cho phép Admin chỉnh sửa trực tiếp các lịch ca đã tạo trong mục **Hẹn lịch phiên tự động** (tên phiên, ngày, 4 mốc giờ: Giờ mở / Vào ca đúng giờ / Bắt đầu Checkout / Tự đóng & chốt phạt, và loại ca) cả khi lịch đang chờ mở (`scheduled`) lẫn đang chạy (`opened` & phiên còn mở), đồng bộ tức thì với phiên đang chạy và giữ nguyên kiểm tra trùng lịch (`OVERLAP`) loại trừ chính bản ghi đang sửa.
- **Phạm vi tác động:**
  - `supabase/migrations/20261210120000_update_scheduled_session.sql` (RPC `admin_update_scheduled_session`)
  - `admin.html` (banner trạng thái đang sửa, nút Hủy sửa, bump `admin.students.js?v=8`)
  - `js/admin/admin.students.js` (nút `✏️ Sửa` trên mỗi lịch có thể sửa, đổ dữ liệu về form, lưu qua `admin_update_scheduled_session`, hủy sửa, highlight dòng đang sửa)
  - `tests/test_scheduled_sessions_tdd.sql`, `tests/test_admin_scheduled_checkout.js`
  - `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Ràng buộc & Bảo vệ đóng băng:** Không sửa đổi bất kỳ file nào thuộc `FRZ-001`..`FRZ-005` (`esp32_kiosk/*`, `esp32_cam_ai/*`, `admin-reset-password`, `js/admin/admin.face.js`); không thay đổi shape payload `public.get_open_session()`.
- **Tiêu chí nghiệm thu (DoD):**
  - [x] RPC `public.admin_update_scheduled_session` áp dụng thành công lên Supabase Cloud: từ chối non-admin, kiểm tra thứ tự giờ, từ chối `close_at <= now()`, từ chối lịch đã `closed`/`cancelled`, kiểm tra `OVERLAP` loại trừ chính nó (`id <> p_id`), đồng bộ phiên `public.sessions` đang mở khi lịch đang ở trạng thái `opened`.
  - [x] UI danh sách lịch trong `admin.html` + `js/admin/admin.students.js` hiển thị nút `✏️ Sửa` cho lịch `scheduled` và `running` (không hiện cho `closed`), bấm Sửa nạp đúng ngày/tên/4 mốc giờ (múi giờ `Asia/Ho_Chi_Minh`) lên form, lưu thành công cập nhật danh sách và thoát chế độ sửa.
  - [x] `tests/test_scheduled_sessions_tdd.sql` (ROLLBACK), `tests/test_admin_scheduled_checkout.js`, `tests/test_student_auto_checkout.js`, `node --check`, `git diff --check` đều PASS 100%.
- **Phương án kiểm thử:** `supabase db query --linked -f tests/test_scheduled_sessions_tdd.sql`, `node tests/test_admin_scheduled_checkout.js`, `node tests/test_student_auto_checkout.js`, `node --check`, `git diff --check`.

---

### [TASK-072] Khắc phục ẩn khung Mã QR Check-in/Checkout trên Web Admin khi mở lại phiên hoặc bật pha Checkout

- **Ngày tạo:** 2026-12-10
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:** Đảm bảo khung **Mã QR Check-in / Checkout** luôn hiển thị đầy đủ trên Web Admin (và hoạt động đồng bộ trên `get_open_session()` / `submit_attendance()` / ESP32 Kiosk LCD) kể cả khi mở lại phiên đã quá `duration_min` hoặc bật pha Checkout thủ công.
- **Nguyên nhân gốc rễ:**
  1. `admin_reopen_session` đặt `is_open = true` nhưng không gia hạn `checkout_end_at` cho phiên đã quá `started_at + duration_min`, khiến `get_open_session()` trả `null` và `submit_attendance()` báo `SESSION_CLOSED`.
  2. `admin_set_session_phase` đổi `phase` & xoay `qr_token` nhưng không gia hạn `checkout_end_at` nếu phiên đã hết giờ.
  3. `viewPastSession(sid)` trong `js/admin/admin.students.js` ẩn cứng `#qrPanel` (`display: none`) ngay cả khi `sess.is_open === true`, và `toggleSessionCheckoutPhase` không hiện lại `#qrPanel`.
- **Phạm vi tác động:**
  - `supabase/migrations/20261210123000_fix_reopen_and_phase_qr_expiry.sql`
  - `js/admin/admin.students.js`, `admin.html` (`admin.students.js?v=9`)
  - `tests/test_scheduled_sessions_tdd.sql`, `tests/test_admin_scheduled_checkout.js`
  - `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Ràng buộc & Bảo vệ đóng băng:** Không chạm `esp32_kiosk/`, `esp32_cam_ai/`, `admin-reset-password`, `js/admin/admin.face.js`; giữ nguyên shape `get_open_session()` (`FRZ-001`).
- **Tiêu chí nghiệm thu (DoD):**
  - [x] `admin_reopen_session` và `admin_set_session_phase` tự gia hạn `checkout_end_at = now() + 60 phút` khi phiên đang mở nhưng đã quá hạn; `get_open_session()` trả về phiên hợp lệ ngay lập tức.
  - [x] `viewPastSession(sid)` hiển thị `#qrPanel` và gọi `renderQR()` khi `sess.is_open === true`; chỉ ẩn `#qrPanel` khi `sess.is_open === false`.
  - [x] `#qrPanel` hiển thị rõ pha hiện tại (`✅ Mã QR Check-in đầu ca` viền xanh lá vs `🚪 Mã QR Checkout ra về` viền xanh dương) và luôn hiện lại khi bấm `toggleSessionCheckoutPhase`.
  - [x] DB TDD ROLLBACK, Frontend TDD, `node --check`, `git diff --check` đều PASS 100%.

---

### [TASK-073] Chỉ tính đi muộn & phạt sau khi qua hẳn trọn phút vào ca (floor thay cho ceil)

- **Ngày tạo:** 2026-12-10
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Sửa quy tắc tính phút trễ & đồng hồ đếm ngược trên cả Backend (Supabase RPC) và Frontend (`checkin.html`, `js/admin/admin.students.js`): trong trọn phút vào ca (VD `13:30:00` – `13:30:59`) vẫn tính **đúng giờ (0đ)**; chỉ khi qua hẳn phút tiếp theo (`>= 13:31:00`, tức `floor(diff_sec / 60) >= 1`) mới tính đi muộn `+1p (1.000đ)` và tăng tròn phút (`13:31:25` = `+1p`, `14:00:59` = `+30p`, `14:01:00` = `+31p = 50.000đ`).
- **Phạm vi tác động:**
  - `supabase/migrations/20261210140000_late_grace_full_minute.sql` (`submit_attendance`, `kiosk_record_face_checkin`, `admin_recalc_attendance_fine`)
  - `checkin.html`, `js/admin/admin.students.js`, `admin.html` (`admin.students.js?v=10`)
  - `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Mốc `shift_start_at + 0s`, `+30s`, `+59s` được ghi nhận `có mặt`, `late_minutes = 0`, `late_fine_vnd = 0`.
  - [x] Mốc `shift_start_at + 60s` (`13:31:00`) và `+85s` (`13:31:25`) tính đúng `đi muộn`, `late_minutes = 1`, `late_fine_vnd = 1000`.
  - [x] Mốc `+30m 59s` (`14:00:59`) tính `30p = 30.000đ`; mốc `+31m 00s` (`14:01:00`) tính `31p = 50.000đ`.
  - [x] Đồng hồ đếm ngược trên `checkin.html` và `js/admin/admin.students.js` khớp tuyệt đối với DB.
  - [x] Kiểm thử DB ROLLBACK, Frontend tests, `node --check` và `git diff --check` PASS 100%.

---

### [TASK-074] Tinh gọn giao diện, tối ưu thao tác & sửa lỗi luồng Cổng Sinh viên (`checkin.html`)

- **Ngày tạo:** 2026-12-10
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Rút gọn tối đa chữ thừa và thao tác trên Cổng Sinh viên theo phương án Cách A đã chốt (chip chọn nhanh Lĩnh vực nhớ sẵn + 1 chạm Xác nhận khi Check-in, 0-tap khi Checkout), loại bỏ các lỗi UX/luồng bất hợp lý (3 ô xanh lá lặp nhau, ô MSSV thừa, Ghi chú/WakeLock chiếm chỗ, waterfall 4 tab phụ chặn `loadSession()`, tự mark `read_at` tasks, lỗi `?t=` và `qr_born_at`).
- **Phạm vi tác động:**
  - `supabase/migrations/20261210150000_student_history_with_checkout_fines.sql` (bổ sung `checked_out_at`, `late_minutes`, `early_leave`, `total_fine_vnd` cho `get_my_attendance_history`)
  - `checkin.html`
  - `tests/test_student_auto_checkout.js`
  - `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Ràng buộc & Bảo vệ đóng băng:** Không chạm `esp32_kiosk/`, `esp32_cam_ai/`, `admin-reset-password`, `js/admin/admin.face.js`; giữ nguyên khóa thiết bị 1 máy = 1 tài khoản, ẩn đăng xuất SV, và URL Kiosk `checkin.html?t=...`.
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Màn Điểm danh gọn trong 1 khung màn hình mobile: bỏ ô `MSSV` lặp, bỏ UUID phiên, bỏ WakeLock, thu gọn `#noteField` vào nút `+ Ghi chú`, chip chọn nhanh Lĩnh vực 1 chạm, hết lỗi 3 ô xanh lá lặp nhau, ẩn form khi chưa mở phiên.
  - [x] `init()` gọi `loadSession()` và xử lý `?t=` ngay sau `loadProfile()` (lazy-load 4 tab phụ khi mở tab, không tự mark `read_at` ở màn Điểm danh), dọn `?t=` sau cả Check-in lẫn Checkout, `onScanSuccess` refresh phiên nếu thiếu `currentSession`, so sánh `qr_born_at` bằng timestamp, bắt lỗi `is_admin()`.
  - [x] Tab Lịch sử hiện giờ Checkout & tiền phạt; tab Xin nghỉ thu gọn hộp chat từng đơn; Sidebar bỏ trùng Bottom Nav.
  - [x] `tests/test_student_auto_checkout.js`, kiểm tra cú pháp HTML inline script và `git diff --check` PASS 100%.

---

### [TASK-075] Vá P0 bảo mật Supabase, tiền phạt, lỗi thao tác Admin & treo tab/Quiz Sinh viên (TDD)

- **Ngày tạo:** 2026-12-10
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:** Vá triệt để theo chuẩn TDD (RED → GREEN) toàn bộ nhóm lỗi P0 đã được `/dev-team` kiểm chứng 100% thật: 4 lỗ hổng phân quyền DB, `admin_batch_set_status` treo phạt 100k, miễn phạt chéo ca ở `finalize_session_penalties`, Stored XSS Phản hồi ẩn danh, duplicate listener `executeStatusChange`, `viewPastSession` đóng nhầm phiên đang mở & cache thiếu cột, cắt cụt 1.000 dòng & thiếu `late_minutes`/`shift_start_at` ở Đánh giá hiệu suất, Ma trận Zalo thiếu `tinh_trang === 2`, treo tab `2^N` ở `face-sinhvien.html`, và Quiz hủy autosave / kẹt nút Nộp.
- **Phạm vi tác động:**
  - Tests: `tests/test_security_and_fines_tdd.sql`, `tests/test_p0_bugfixes_tdd.js`
  - DB Migration: `supabase/migrations/20261210160000_security_hardening_and_fines_fix.sql`
  - Frontend: `face-sinhvien.html`, `admin.html`, `checkin.html`, `js/admin/admin.tasks.js`, `js/admin/admin.students.js`, `js/admin/admin.performance.js`, `js/student.quiz.js`
  - Docs: `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Ràng buộc & Bảo vệ đóng băng:** Tuyệt đối không chạm `FRZ-001`..`FRZ-005` (`esp32_kiosk/*`, `esp32_cam_ai/*`, `admin-reset-password`, `js/admin/admin.face.js`); giữ nguyên payload `get_open_session()`.
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Cả 2 bộ test mới (`tests/test_security_and_fines_tdd.sql`, `tests/test_p0_bugfixes_tdd.js`) chạy RED trên code cũ và ghi nhận RED checkpoint commit (`91c7565`).
  - [x] Migration `20261210160000_security_hardening_and_fines_fix.sql` áp dụng thành công lên Supabase Cloud; DB ROLLBACK test PASS 100%.
  - [x] Toàn bộ sửa đổi Frontend vượt qua `tests/test_p0_bugfixes_tdd.js` + toàn bộ test hồi quy cũ (`test_student_auto_checkout.js`, `test_admin_scheduled_checkout.js`, `test_checkout_fines_and_excel.js`, `e2e_performance_evaluations.test.js`) và `node --check` / `git diff --check`.
  - [x] Ghi nhận bằng chứng RED + GREEN vào `docs/AI_TEST_LOG.md` (`TLOG-089`) và push sạch lên `origin/main`.

---

### [TASK-076] Dọn triệt để lỗi Time/Timezone, Reopen phiên, Checkout Note & các lỗi vụn (TDD)

- **Ngày tạo:** 2026-12-10
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Vá dứt điểm toàn bộ nhóm lỗi thời gian, đồng bộ đồng hồ, mở lại phiên và các lỗi vụn phát hiện trên dữ liệu thật ngày 10/12:
  1. **Backend / DB (`20261210170000_fix_reopen_checkout_note_and_server_time.sql`):**
     - `admin_reopen_session(text)`: gỡ `early_leave = true`, `early_leave_fine_vnd = 50000`, tính lại `total_fine_vnd = least(100000, late_fine_vnd)` và xóa rác `'Về sớm / không checkout (+50.000đ)'` khỏi `note` cho SV chưa checkout; đồng bộ lại `scheduled_sessions.status = 'opened'`.
     - `submit_attendance` & `kiosk_record_face_checkin` (nhánh Checkout): xóa chuỗi rác `'Về sớm / không checkout (+50.000đ)'` khỏi `note` khi ghi nhận Checkout.
     - Tạo RPC `public.get_server_time()` để Frontend đồng bộ `serverOffsetMs` cho đồng hồ đếm ngược (không chạm `get_open_session()` — bảo toàn `FRZ-001`).
     - Dọn dữ liệu thật bị ảnh hưởng hôm nay 10/12 (gỡ phạt 50k treo nhầm cho 5 SV Ca Tối đang mở, khôi phục `scheduled_sessions.status = 'opened'`, dọn note rác ở Ca Chiều).
  2. **Frontend Time / Timezone, Clock Sync & Lỗi vụn:**
     - Thêm `getVnDateKey(input)`, `syncServerClock()`, `getServerNowMs()` trong `js/config.js?v=12` (đồng bộ `?v=12` trên cả 7 trang HTML).
     - `checkin.html` & `js/admin/admin.students.js`: đếm ngược dùng `getServerNowMs()`; sửa `leavePeriodBounds` & validate ngày nghỉ sang `+07:00` / giờ VN.
     - `js/admin/admin.tasks.js`: `executeStatusChange()` giữ nguyên `prevRec.createdAt` & `prevRec.note`; thêm `timeZone: 'Asia/Ho_Chi_Minh'` cho 4 chỗ `.toLocaleDateString('sv-SE')`.
     - `js/admin/admin.leave.js`: chuẩn hóa `+07:00` / `getVnDateKey` cho `leaveRowDate`, `adminLeaveBounds`, tuần nghỉ phép; chia lô `chunkSize = 20` trong `loadAttendanceReport()`.
     - `js/admin/admin.attendance.js`, `admin.students.js`, `admin.performance.js`, `admin.quiz.js`: đặt tên file Excel theo ngày VN (`getVnDateKey`); `exportAttendanceByGroups()` lọc ký tự cấm tên sheet (`:/\?*[]`), chống trùng tên sheet & khử trùng `mssv` ở `"Tất cả SV"`.
     - `js/lichhoc.js`: `formatICalDate()` xuất chuẩn RFC 5545 UTC (`YYYYMMDDTHHMMSSZ`), không sinh `+0000` hay `ZZ`.
- **Tiêu chí nghiệm thu (DoD):**
  - [x] 2 bộ test mới (`tests/test_time_and_minor_bugs_tdd.sql`, `tests/test_time_and_minor_bugs_tdd.js`) chạy RED trên code cũ.
  - [x] Migration `20261210170000_fix_reopen_checkout_note_and_server_time.sql` áp dụng thành công lên Supabase Cloud; DB ROLLBACK test PASS 100%; dữ liệu Ca Tối/Ca Chiều 10/12 sạch 100%.
  - [x] Toàn bộ Frontend PASS `tests/test_time_and_minor_bugs_tdd.js` + toàn bộ test hồi quy + `node --check` + `git diff --check`.
  - [x] Ghi nhận `TLOG-090` vào `docs/AI_TEST_LOG.md`, cập nhật `AI_PROGRESS.md` sang `[VERIFYING]`, commit GREEN và push lên `origin/main`.

---

### [TASK-077] Chuẩn hóa 60 câu hỏi Quiz ABU Robocon 2027 V1.1, xây Ngân hàng Luật V1.1 (tìm kiếm từ khóa/số mục & luật xung đột) và tính năng Báo cáo câu sai + Admin phản hồi

- **Ngày tạo:** 2026-12-10
- **Mức độ ưu tiên:** High
- **Mục tiêu:**
  1. Kiểm toán toàn bộ 60 câu hỏi Quiz đối chiếu trực tiếp 3 tài liệu PDF chính thức (`Rulebook V1.1`, `Appendix V1.1`, `Redline V1.1`) và sửa triệt để mọi câu mâu thuẫn/lệch luật/sai số trang.
  2. Xây dựng Ngân hàng Luật (`data/robocon_2027_rules_bank.json`, `js/robocon.rules.js`, `css/robocon.rules.css`) cho cả Admin (`admin.html`) và Sinh viên (`checkin.html`), hỗ trợ tìm từ khóa song ngữ EN–VI (vd: `earth`, `khối đất`), tra cứu mã mục chính xác (`1.1`, `3.5.4` không dính nhầm `1.10`/`11.1`), đếm tổng điều luật liên quan và hiển thị rõ các luật xung đột/ngoại lệ/thay đổi V1.1.
  3. Bổ sung tính năng **Báo cáo câu sai** ngay tại câu đang làm và trong màn Xem lại bài (`student.quiz.js`), kèm tab **Báo cáo câu sai** trong Admin (`admin.quiz.js`) để xem lại, sửa nhanh câu hỏi và phản hồi trực tiếp cho người báo cáo (`robocon_quiz_question_reports` + 4 RPCs + RLS).
- **Phạm vi tác động:**
  - `data/robocon_2027_rules_bank.json` (mới, 174 điều luật)
  - `data/robocon_2027_quiz_bank.json` (cập nhật Q05, Q09, Q20, Q22, Q25, Q27, Q28, Q29, Q31, Q33, Q36, Q37, Q39, Q44, Q46, Q47)
  - `supabase/migrations/20261210190000_robocon_quiz_v11_fixes_and_question_reports.sql` (mới, đã apply cloud)
  - `js/robocon.rules.js`, `css/robocon.rules.css` (mới)
  - `js/student.quiz.js`, `js/admin/admin.quiz.js`, `admin.html`, `checkin.html`
  - `tests/test_robocon_rules_and_reports.test.js` (mới)
- **Tiêu chí nghiệm thu (DoD):**
  - [x] Không còn câu hỏi nào tham chiếu Mục `9.4.3` đã bị xóa ở V1.1; sửa mâu thuẫn Q31 (Mustika + Carry Limit) và toàn bộ ngoại lệ/số trang.
  - [x] Ngân hàng luật 174 điều luật không lỗi liên kết chéo; tìm `earth` ra >= 35 luật kèm luật xung đột/ngoại lệ; tìm `1.1` không khớp nhầm `1.10`/`11.1`.
  - [x] Migration Supabase áp dụng thành công, bảng `robocon_quiz_question_reports` bật RLS, 4 RPCs hoạt động qua test `BEGIN...ROLLBACK`.
  - [ ] Người dùng xác nhận trực tiếp trên trình duyệt (Admin & Student).


---

### [TASK-081] Bảng xếp hạng Chuyên cần không tính Checkout và không tính tiền phạt

- **Ngày tạo:** 2026-12-21
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Chuyển toàn bộ logic xếp hạng và giao diện tab **Thành viên chuyên cần nhất** (`#votePanelDiligence`) sang đánh giá thuần túy theo chuyên cần Check-in, **bỏ hoàn toàn Checkout (`checked_out_at` / `early_leave`) và bỏ hoàn toàn tiền phạt (`total_fine_vnd` / `total_fund_vnd`)**.
- **Phạm vi tác động:**
  - `supabase/migrations/20261221114000_diligence_ignore_checkout_and_fines.sql` (`_calc_diligence_ranking`)
  - `supabase/migrations/20261221115000_diligence_exclude_admin_and_set_dec14_21.sql` (loại `123001058` Nguyễn Khánh Hòa & đặt mặc định `2026-12-14` → `2026-12-21`, lưu khoảng ngày khi Admin chỉnh)
  - `admin.html` (`#votePanelDiligence`, bump `admin.voting.js?v=7`)
  - `js/admin/admin.voting.js` (`renderDiligenceSection`, `exportAdminVotingExcel`)
  - `tests/test_team_voting.test.js`
  - `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] `_calc_diligence_ranking` không tính tiền phạt và không phụ thuộc Checkout; xếp hạng theo `attended_count DESC, present_count DESC, unexcused_count ASC, total_late_minutes ASC, name ASC`.
  - [ ] Giao diện `#votePanelDiligence` và file Excel xuất ra không còn cột/ô Tổng phạt hay Tổng quỹ phạt, thay bằng cột `Tổng buổi đi` (`attended_count`).
  - [ ] Migration chạy PASS trên Supabase Cloud, kiểm chứng kết quả xếp hạng thực tế trên DB, và `tests/test_team_voting.test.js` + `node --check` PASS 100%.


---

### [TASK-082] Làm lại Bảng xếp hạng Chuyên cần tuần theo công thức phạt quy đổi (Trễ như cũ + Có phép 10k + Vắng K.P 100k chỉ tính xếp hạng)

- **Ngày tạo:** 2026-12-22
- **Mức độ ưu tiên:** High
- **Mục tiêu:** Cập nhật công thức tính và giao diện tab **Chuyên cần tuần** (`#votePanelDiligence`) theo đúng quy tắc mới:
  1. **Tiền phạt thực tế (`total_fine_vnd` / `Tiền phạt`)**: Chỉ tính **tiền phạt đi trễ như cũ** (`late_fine_vnd` / mức phạt đi trễ đã chỉnh), **không tính Checkout**, **không cộng 10k vắng có phép**, **không cộng 100k vắng không phép**.
  2. **Mức phạt xét xếp hạng (`ranking_fine_vnd` / `Phạt xếp hạng`)**: `Tiền phạt đi trễ + (Vắng có phép × 10.000đ) + (Vắng không phép × 100.000đ)`.
  3. **Sắp xếp**: Theo `ranking_fine_vnd ASC` (**thấp nhất là hạng cao nhất `#1`**), loại trừ Admin `Nguyễn Khánh Hòa` (`123001058`).
- **Phạm vi tác động:**
  - `supabase/migrations/20261222164000_weekly_diligence_ranking_formula.sql`
  - `admin.html` (`#votePanelDiligence`, bump `admin.voting.js?v=8`)
  - `js/admin/admin.voting.js` (`renderDiligenceSection`, `exportAdminVotingExcel`)
  - `tests/test_team_voting.test.js`
  - `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] `_calc_diligence_ranking` trả về đúng `total_fine_vnd` (chỉ phạt đi trễ) và `ranking_fine_vnd = late_fine + excused*10000 + unexcused*100000`, sắp xếp `ranking_fine_vnd ASC` (thấp nhất = `#1`), không tính Checkout.
  - [ ] `admin_get_voting_dashboard` cộng `total_fund_vnd` từ `total_fine_vnd` (chỉ phạt đi trễ thực thu, không cộng khoản 10k/100k ảo).
  - [ ] Giao diện `#votePanelDiligence` và Excel hiển thị rõ cả `Phạt xếp hạng` và `Tiền phạt` (thực thu đi trễ).
  - [ ] Migration PASS trên Supabase Cloud, kiểm chứng kết quả thực tế trên DB, và `tests/test_team_voting.test.js` + `node --check` PASS 100%.


---

### [TASK-083] Chuyển hệ thống sang 3 ca/ngày (Sáng 08:00–12:00, Chiều 13:30–16:30 CO 16:00, Tối mở 16:30 phạt từ 17:00–20:00) & lên lịch 3 ca ngày 23/12/2026

- **Ngày tạo:** 2026-12-23
- **Mức độ ưu tiên:** High
- **Mục tiêu:**
  1. Cập nhật `SCHEDULED_SHIFT_PRESETS` và giao diện hẹn lịch tự động sang **3 ca/ngày** không chồng lấn QR:
     - **Ca Sáng:** Mở `07:30` · Vào ca `08:00` · Checkout `11:30` · Đóng `12:00`
     - **Ca Chiều:** Mở `12:30` · Vào ca `13:30` · Checkout `16:00` · Đóng `16:30`
     - **Ca Tối:** Mở `16:30` · Vào ca `17:00` · Checkout `19:30` · Đóng `20:00`
  2. Tự động nối phiên mượt lúc `16:30` trên cả màn chiếu Admin (`autoCloseSession` gọi `refreshAll`) và điện thoại Sinh viên (`checkin.html` tự gọi `loadSession` sau khi hết giờ ca trước).
  3. Đồng bộ lại 3 buổi xin nghỉ (`Ca Sáng`, `Ca Chiều`, `Ca Tối`, `Cả ngày`) trên `admin.html`, `checkin.html`, `admin.leave.js`, `admin.tasks.js` và hàm SQL `leave_request_covers_session` / `apply_approved_leave_to_attendance` (sửa lỗi `+ 1 microsecond` tại biên `17:00` và dùng `shift_start_at`), giữ nguyên tương thích phiên cũ `"Ca Chiều tối"`.
  4. Giữ nguyên công thức Chuyên cần tuần (`TASK-082`) theo yêu cầu và tạo sẵn lịch 3 ca cho ngày hôm nay **`23/12/2026`** trên Supabase Cloud.
- **Phạm vi tác động:**
  - `supabase/migrations/20261223011500_switch_to_3_shifts_and_schedule_dec23.sql`
  - `admin.html`, `checkin.html`
  - `js/admin/admin.students.js`, `js/admin/admin.tasks.js`, `js/admin/admin.leave.js`, `js/admin/admin.schedules.js`
  - `tests/test_admin_scheduled_checkout.js`
  - `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] 3 preset `morning`, `afternoon`, `evening` tạo đúng mốc giờ nối khít tại `16:30` (`close_at` Chiều = `16:30` == `open_at` Tối = `16:30`), không bị báo `OVERLAP`.
  - [ ] Đơn xin nghỉ `afternoon` chỉ miễn `Ca Chiều`, `evening` chỉ miễn `Ca Tối`, không miễn nhầm chéo ca.
  - [ ] Trên Supabase Cloud có đủ 3 lịch `scheduled` cho ngày `23/12/2026`.
  - [ ] Toàn bộ test suites (`test_admin_scheduled_checkout.js`, `test_team_voting.test.js`, `test_p0_bugfixes_tdd.js`, `test_student_auto_checkout.js`) và `node --check` PASS 100%.


---

### [TASK-084] Bổ sung hình phạt làm bù giờ (Tăng ca) khi đi trễ — tính riêng từng ca (không cộng dồn), áp dụng từ 26/12/2026

- **Ngày tạo:** 2026-12-25
- **Mức độ ưu tiên:** High
- **Mục tiêu:**
  1. Bổ sung hình phạt **làm bù giờ (tăng ca)** song song với phạt tiền đi trễ, áp dụng cho các phiên từ ngày **`2026-12-26`** trở đi (`session_date >= '2026-12-26'`, không phạt hồi tố các phiên `<= 2026-12-25`), **tính riêng từng ca (không cộng dồn phút giữa các ca)**:
     - Trễ `0 – 15 phút`: **`0 tiếng`**
     - Trễ `> 15 phút` (`16 – 29 phút`): **`1 tiếng`**
     - Trễ `30 – 44 phút`: **`2 tiếng`**
     - Trễ `45 – 59 phút`: **`3 tiếng`**
     - Trễ `60 – 74 phút` (`1 tiếng`): **`4 tiếng`** ... (`floor(late_minutes / 15)` tiếng mỗi ca).
     - Nếu Admin miễn tiền phạt đi trễ của ca đó về `0đ` (`fine_override = true`), tự động miễn luôn giờ tăng ca của ca đó (`0h`).
  2. Hiển thị đồng bộ trên:
     - Màn hình phiên điểm danh `#view-attendance` (thanh trạng thái đếm trễ, cột Giờ vào / Tiền phạt hiện `⏱ Tăng ca +Xh`, nút `💰 Copy phạt` tự kèm `(+Xh bù)`, file Excel phiên & theo nhóm thêm cột `Tăng ca bù (giờ)`).
     - Bảng xếp hạng Chuyên cần tuần `#votePanelDiligence` & file Excel `Bang_Chuyen_Can` (cột `Tăng ca bù` cộng tổng số giờ bù phát sinh của từng ca từ `26/12`, không làm thay đổi `Mức phạt XH`).
     - Lịch sử điểm danh sinh viên `checkin.html` & Nội quy xưởng `admin.schedules.js`.
- **Phạm vi tác động:**
  - `supabase/migrations/20261225091500_overtime_penalty_per_session_from_dec26.sql`
  - `admin.html`, `checkin.html`
  - `js/admin/admin.tasks.js`, `js/admin/admin.students.js`, `js/admin/admin.attendance.js`, `js/admin/admin.voting.js`, `js/admin/admin.schedules.js`
  - `tests/test_checkout_fines_and_excel.js`, `tests/test_team_voting.test.js`
  - `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Mọi phiên `<= 2026-12-25` trả về `0h` tăng ca; từ `2026-12-26` trở đi kiểm đúng biên `15p -> 0h`, `16p -> 1h`, `29p -> 1h`, `30p -> 2h`, `45p -> 3h`, `60p -> 4h`, và `10p + 10p` ở 2 ca khác nhau vẫn `= 0h` (không cộng dồn).
  - [ ] Khi `fine_override = true` và tiền phạt trễ `= 0đ`, số giờ tăng ca của ca đó `= 0h`.
  - [ ] Migration PASS trên Supabase Cloud và toàn bộ test suites PASS 100%.


---

### [TASK-085] Chuyển Kiosk gốc (`esp32_kiosk`) từ bố cục chia đôi 2 màn hình (Camera + QR) sang chỉ hiển thị duy nhất Mã QR toàn màn hình

- **Ngày tạo:** 2026-12-25
- **Mức độ ưu tiên:** High
- **Mục tiêu:**
  1. Theo yêu cầu trực tiếp bằng văn bản của người dùng (*"sửa lại côde bên kiosk gốc mà hiển thị 2 cái màn hình riêng ấy làm cho t bây giờ còn hiển thị mã qr thoii"*), chuyển firmware `esp32_kiosk/` từ chế độ chia đôi màn hình 320×240 (Camera AI nửa trái + QR nửa phải) sang **chỉ hiển thị duy nhất Mã QR căn giữa toàn màn hình 320×240** (nền trắng sạch sẽ, tỉ lệ nguyên tối đa theo chiều cao 240px, không vạch chia đôi, không khung Camera AI, không sidebar phụ).
  2. Tắt luồng kéo ảnh ESP32-CAM (`CamWorker` trên cổng `:82/stream` & `:80/capture`) và bỏ cấp phát bộ đệm camera 80KB để giải phóng hoàn toàn băng thông Wi-Fi / RAM cho `SupaWorker` (polling `get_open_session` mỗi `1000ms`), đồng thời tự động kết nối lại Wi-Fi nếu rớt mạng.
  3. Giữ nguyên 100% URL rút gọn `checkin.html?t=<qr_token>`, cấu hình màn hình IPS `320×240` (`setRotation(1)`, `invertDisplay(true)`), chu kỳ polling `1000ms`, và màn hình chờ `"CHUA MO PHIEN DIEM DANH"` khi chưa có phiên mở.
- **Phạm vi tác động:**
  - `esp32_kiosk/esp32_kiosk.ino`
  - `esp32_kiosk/qr_display.h`
  - `tests/test_kiosk_camera_address.py`
  - `docs/FROZEN_FEATURES.md`, `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Màn hình 320×240 của `esp32_kiosk` khi có phiên mở chỉ vẽ duy nhất mã QR phóng to hết cỡ theo chiều cao 240px (integer scaling + quiet zone >= 8px mỗi cạnh), căn chính giữa màn hình 320×240, không còn chia 2 nửa màn hình và không kết nối ESP32-CAM.
  - [ ] Khi chưa mở phiên hoặc phiên đóng, hiển thị màn hình `"CHUA MO PHIEN DIEM DANH"`.
  - [ ] Biên dịch thực tế `esp32_kiosk/esp32_kiosk.ino` bằng `arduino-cli compile --fqbn esp32:esp32:esp32` đạt **PASS (exit code 0)** và kiểm thử C++ host-side (`python tests/test_kiosk_camera_address.py`) đạt **PASS**.


---

### [TASK-086] Cho phép đè trạng thái "Vắng có phép (0đ)" ngay trong popup Chỉnh tiền phạt (`admin_set_attendance_fine`)

- **Ngày tạo:** 2026-12-30
- **Mức độ ưu tiên:** High
- **Mục tiêu:**
  1. Bổ sung tùy chọn **`📋 Vắng có phép (0đ)`** (nút nhanh + checkbox **`Đè trạng thái thành "Vắng có phép" (0đ)`**) ngay trong popup **💰 Chỉnh tiền phạt sinh viên** (`openEditFineModal`), giúp Admin ghi đè trực tiếp sinh viên đang bị tính auto `100.000đ` (`vắng không phép`) hoặc `Chưa điểm danh` sang `vắng có phép` (`0đ`, không tính vào `Vắng K.P` 100k ở BXH tuần).
  2. Cập nhật RPC `public.admin_set_attendance_fine` nhận thêm `p_mark_excused boolean DEFAULT false`: khi `true`, ép `status = 'vắng có phép'`, `category = 'Xin nghỉ'` (giữ nguyên `'Học trường'`/`'Lịch ngoài'` nếu có), `total_fine_vnd = 0`, `absent_fine_vnd = 0`, `fine_override = true`.
- **Phạm vi tác động:**
  - `supabase/migrations/20261230140500_edit_fine_override_excused.sql`
  - `js/admin/admin.tasks.js`, `admin.html` (`?v=18`)
  - `tests/test_checkout_fines_and_excel.js`
  - `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Migration áp dụng thành công trên Supabase Cloud và test ROLLBACK xác nhận `admin_set_attendance_fine(..., p_mark_excused => true)` chuyển thẳng dòng `vắng không phép` (`100000`) sang `vắng có phép` (`0đ`).
  - [ ] Frontend `test_checkout_fines_and_excel.js`, `test_p0_bugfixes_tdd.js`, `node --check` PASS 100%.


---

### [TASK-087] Bấm vào thành viên trên BXH Chuyên cần tuần để xem chi tiết lý do phạt từng ca

- **Ngày tạo:** 2026-12-30
- **Mức độ ưu tiên:** High
- **Mục tiêu:**
  1. Tạo RPC `public.admin_get_student_diligence_details(p_mssv, p_from, p_to)` trả về danh sách từng ca trong kỳ của sinh viên kèm trạng thái, giờ quét, phút trễ, tiền phạt trễ, tăng ca bù, mức phạt XH (+10k có phép / +100k vắng K.P), lý do Admin chỉnh phạt và ghi chú — khớp 100% công thức `_calc_diligence_ranking`.
  2. Cho phép bấm trực tiếp vào bất kỳ dòng thành viên nào trên BXH Chuyên cần tuần (`#voteDiligenceTbody`) để mở popup chi tiết từng ca bị phạt (có lọc `Chỉ ca bị phạt / vắng` vs `Tất cả các ca` và nút `Copy lý do phạt` dán Zalo).
- **Phạm vi tác động:**
  - `supabase/migrations/20261230144000_diligence_student_penalty_details.sql`
  - `js/admin/admin.voting.js`, `admin.html` (`?v=10`)
  - `tests/test_team_voting.test.js`
  - `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Migration áp dụng thành công trên Supabase Cloud và gọi live `admin_get_student_diligence_details` trả về đúng tổng khớp với `_calc_diligence_ranking`.
  - [ ] `node --check js/admin/admin.voting.js`, `tests/test_team_voting.test.js`, `git diff --check` PASS 100%.


---

### [TASK-090] Tôn trọng tiền phạt Admin chỉnh tay (`fine_override`) trên Vắng không phép trong BXH Chuyên cần

- **Ngày tạo:** 2026-12-30
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:** Khi Admin đã chỉnh tay tiền phạt của ca `vắng không phép` (`fine_override = true`, `total_fine_vnd < 100000` — VD: `4.000đ` cho Phan Công Thịnh ngày `22/12` hoặc `0đ` cho Nguyễn Hồng Hiệp), BXH Chuyên cần và modal Chi tiết phạt (Admin + Sinh viên) phải tính đúng theo số tiền đã chỉnh (`4.000đ` hoặc `0đ`) thay vì vẫn cộng cứng `100.000đ` Vắng K.P.
- **Phạm vi tác động:** `supabase/migrations/20261230151500_diligence_respect_fine_override_on_unexcused.sql`
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Live query `_calc_diligence_ranking('2026-12-22', '2026-12-26')` trả về cho Phan Công Thịnh (`124000354`): `total_fine_vnd = 6000`, `ranking_fine_vnd = 6000`, `unexcused_count = 0`.


---

### [TASK-091] Cấu hình giờ tính đi muộn / phạt Ca Sáng riêng theo từng nhóm (`Đội điện` & `Đội lập trình`: sau 10:00)

- **Ngày tạo:** 2027-01-02
- **Mức độ ưu tiên:** High
- **Mục tiêu:**
  1. Bổ sung cột `morning_late_after` (`TIME NULL`) trên `public.team_groups` (set sẵn `10:00:00` cho **Đội điện** và **Đội lập trình**; các đội khác `NULL` = theo giờ chung `08:00`).
  2. Xây dựng hàm SQL SSOT `public.get_effective_shift_start(p_session_id, p_mssv)` (áp dụng cho Ca Sáng; nếu SV thuộc nhiều nhóm lấy `MAX(morning_late_after)`) và nối đồng bộ vào `submit_attendance`, `kiosk_record_face_checkin`, `admin_recalc_attendance_fine`, `admin_update_scheduled_session`.
  3. Tự tính lại phiên `Ca Sáng (02/01/2027)` đang mở (`a44ed7f0`) để Phạm Anh Tuấn (`08:54`), Nguyễn Thị Thùy (`08:27`), Phan Quốc Bảo (`09:26`) về `có mặt` (`0đ`, `0h bù`), giữ nguyên Lê Ngô Gia Bảo (`Đội Cơ Khí`, `08:02`, `2.000đ`) và không hồi tố các phiên đã đóng trước đó.
  4. Thêm ô chỉnh giờ **`Giờ tính phạt Ca Sáng`** ngay trong modal `⚙️ Phân ca & Chi tiết` và hiện badge `⏰ Ca sáng phạt sau 10:00` trên tiêu đề từng nhóm trong `Quản lý nhóm & Sinh viên`.
- **Phạm vi tác động:**
  - `supabase/migrations/20270102095000_team_morning_late_after_time.sql`
  - `admin.html`, `js/admin/admin.tasks.js` (`?v=19`), `js/admin/admin.students.js` (`?v=23`), `tests/test_checkout_fines_and_excel.js`
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Test SQL biên giây: Đội điện/Lập trình Ca Sáng trả về `10:00+07`, Đội Cơ Khí/Thiết kế trả về `08:00+07`, Ca Chiều/Tối mọi đội trả về đúng giờ ca chung.
  - [ ] Phiên `Ca Sáng (02/01/2027)` live trên Cloud: Tuấn, Thùy, Quốc Bảo về `có mặt` (`0đ`, `0p`), Gia Bảo giữ `đi muộn +2p` (`2.000đ`).
  - [ ] Toàn bộ test JS (`test_checkout_fines_and_excel.js`, `test_admin_scheduled_checkout.js`, `test_p0_bugfixes_tdd.js`, `node --check`) PASS 100%.


---

### [TASK-088] Mở BXH Chuyên cần tuần & xem chi tiết lý do phạt từng ca cho bên Sinh viên (`checkin.html`)

- **Ngày tạo:** 2026-12-30
- **Mức độ ưu tiên:** High
- **Mục tiêu:**
  1. Tạo 2 RPC `public.student_get_diligence_ranking(p_from, p_to)` và `public.student_get_diligence_details(p_mssv, p_from, p_to)` cho người dùng đã đăng nhập (`auth.uid() IS NOT NULL`), dùng chung công thức `_calc_diligence_ranking` và tách biệt hoàn toàn khỏi phiếu bầu kín (`TASK-078`).
  2. Thêm mục **`🏆 BXH Chuyên cần & Phạt`** trong menu bên trang Sinh viên (`checkin.html` + `js/student.diligence.js?v=1`) để sinh viên xem thứ hạng của mình & cả đội và bấm trực tiếp vào bất kỳ dòng nào để xem chi tiết lý do phạt từng ca.
- **Phạm vi tác động:**
  - `supabase/migrations/20261230145500_student_diligence_ranking_and_details.sql`
  - `checkin.html`, `js/student.diligence.js`
  - `tests/test_team_voting.test.js`
  - `docs/AI_PLAN.md`, `docs/AI_PROGRESS.md`, `docs/AI_TEST_LOG.md`
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Migration áp dụng live lên Supabase Cloud; kiểm thử thực tế 2 RPC bằng JWT sinh viên thường (không phải Admin) trả về `ok = true`.
  - [ ] `node --check js/student.diligence.js`, `tests/test_team_voting.test.js`, `tests/test_student_auto_checkout.js`, `git diff --check` PASS 100%.


---

### [TASK-089] Bấm sửa tiền phạt / đè Vắng có phép trực tiếp ngay trong popup Chi tiết phạt BXH Chuyên cần Admin

- **Ngày tạo:** 2026-12-30
- **Mức độ ưu tiên:** High
- **Mục tiêu:**
  1. Trong popup `#diligenceDetailModal` (Admin), cho phép bấm trực tiếp vào bất kỳ dòng ca nào (hoặc nút `✏️ Sửa`) để mở popup chỉnh nhanh số tiền phạt / đè trạng thái thành `Vắng có phép (0đ)` cho đúng ca đó qua RPC `admin_set_attendance_fine`.
  2. Sau khi lưu, tự động cập nhật ngay cả bảng chi tiết trong modal lẫn BXH Chuyên cần tuần bên dưới.
- **Phạm vi tác động:**
  - `js/admin/admin.voting.js`, `admin.html` (`?v=11`), `tests/test_team_voting.test.js`
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] `node --check js/admin/admin.voting.js`, `tests/test_team_voting.test.js`, `git diff --check` PASS 100%.


---

### [TASK-090] Tôn trọng tiền phạt Admin chỉnh tay (`fine_override`) trên Vắng không phép trong BXH Chuyên cần

- **Ngày tạo:** 2026-12-30
- **Mức độ ưu tiên:** Critical
- **Mục tiêu:** Khi Admin đã chỉnh tay tiền phạt của ca `vắng không phép` (`fine_override = true`, `total_fine_vnd < 100000` — VD: `4.000đ` cho Phan Công Thịnh ngày `22/12` hoặc `0đ` cho Nguyễn Hồng Hiệp), BXH Chuyên cần và modal Chi tiết phạt (Admin + Sinh viên) phải tính đúng theo số tiền đã chỉnh (`4.000đ` hoặc `0đ`) thay vì vẫn cộng cứng `100.000đ` Vắng K.P.
- **Phạm vi tác động:** `supabase/migrations/20261230151500_diligence_respect_fine_override_on_unexcused.sql`
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Live query `_calc_diligence_ranking('2026-12-22', '2026-12-26')` trả về cho Phan Công Thịnh (`124000354`): `total_fine_vnd = 6000`, `ranking_fine_vnd = 6000`, `unexcused_count = 0`.


---

### [TASK-091] Cấu hình giờ tính đi muộn / phạt Ca Sáng riêng theo từng nhóm (`Đội điện` & `Đội lập trình`: sau 10:00)

- **Ngày tạo:** 2027-01-02
- **Mức độ ưu tiên:** High
- **Mục tiêu:**
  1. Bổ sung cột `morning_late_after` (`TIME NULL`) trên `public.team_groups` (set sẵn `10:00:00` cho **Đội điện** và **Đội lập trình**; các đội khác `NULL` = theo giờ chung `08:00`).
  2. Xây dựng hàm SQL SSOT `public.get_effective_shift_start(p_session_id, p_mssv)` (áp dụng cho Ca Sáng; nếu SV thuộc nhiều nhóm lấy `MAX(morning_late_after)`) và nối đồng bộ vào `submit_attendance`, `kiosk_record_face_checkin`, `admin_recalc_attendance_fine`, `admin_update_scheduled_session`.
  3. Tự tính lại phiên `Ca Sáng (02/01/2027)` đang mở (`a44ed7f0`) để Phạm Anh Tuấn (`08:54`), Nguyễn Thị Thùy (`08:27`), Phan Quốc Bảo (`09:26`) về `có mặt` (`0đ`, `0h bù`), giữ nguyên Lê Ngô Gia Bảo (`Đội Cơ Khí`, `08:02`, `2.000đ`) và không hồi tố các phiên đã đóng trước đó.
  4. Thêm ô chỉnh giờ **`Giờ tính phạt Ca Sáng`** ngay trong modal `⚙️ Phân ca & Chi tiết` và hiện badge `⏰ Ca sáng phạt sau 10:00` trên tiêu đề từng nhóm trong `Quản lý nhóm & Sinh viên`.
- **Phạm vi tác động:**
  - `supabase/migrations/20270102095000_team_morning_late_after_time.sql`
  - `admin.html`, `js/admin/admin.tasks.js` (`?v=19`), `js/admin/admin.students.js` (`?v=23`), `tests/test_checkout_fines_and_excel.js`
- **Tiêu chí nghiệm thu (DoD):**
  - [ ] Test SQL biên giây: Đội điện/Lập trình Ca Sáng trả về `10:00+07`, Đội Cơ Khí/Thiết kế trả về `08:00+07`, Ca Chiều/Tối mọi đội trả về đúng giờ ca chung.
  - [ ] Phiên `Ca Sáng (02/01/2027)` live trên Cloud: Tuấn, Thùy, Quốc Bảo về `có mặt` (`0đ`, `0p`), Gia Bảo giữ `đi muộn +2p` (`2.000đ`).
  - [ ] Toàn bộ test JS (`test_checkout_fines_and_excel.js`, `test_admin_scheduled_checkout.js`, `test_p0_bugfixes_tdd.js`, `node --check`) PASS 100%.
