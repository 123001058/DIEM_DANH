# Bộ 25 Câu hỏi Tự luận & Vấn đáp Luật ABU Robocon 2027 (V1.1)

> Dùng cho Đội trưởng / Mentor kiểm tra vấn đáp thành viên trước khi ra sân hoặc phỏng vấn phân vai TR/BR/Pit Crew.
> Toàn bộ đáp án đối chiếu chuẩn **ABU Robocon 2027 Rulebook V1.1** & **Appendix V1.1**.

---

## I. Nhân sự, Setup & Vai trò trên sân

### TL-01 · Số lượng thành viên ra sân & nhiệm vụ
**Câu hỏi:** Mỗi đội được cử bao nhiêu thành viên chính thức ra sân thi đấu, bao nhiêu Pit Crew lúc chuẩn bị, và nhiệm vụ cụ thể của họ là gì?

- **Đáp án chuẩn:**
  - **Trong trận đấu chính thức (3 phút):** Đúng **3 thành viên sinh viên chính thức** trực tiếp ở khu vực thi đấu (cùng 1 giảng viên hướng dẫn đăng ký theo đội — Điều 10.2).
  - **Trong 1 phút Setup trước trận:** Tối đa **3 thành viên chính thức + tối đa 3 Pit Crew** (tổng tối đa **6 sinh viên**) được phép vào sân hỗ trợ chuẩn bị (Điều 4.1.6, 10.3).
  - **Khi còi bắt đầu trận đấu vang lên:** Pit Crew **bắt buộc rút khỏi sân về lại Pit Area** trong suốt trận đấu (Điều 10.3).
  - **Nhiệm vụ của 3 thành viên chính thức:**
    1. Setup TR/BR lọt hoàn toàn trong 2 ô Start/Retry Zone (700 × 700 mm), xếp 20 Khối Đất (≤ 2 tầng/cột) vào Storage Area và mang các thiết bị kích hoạt/setup ra khỏi sân.
    2. Điều khiển TR (bằng tay cầm chuẩn Wi-Fi/Zigbee 802.15.4/Bluetooth hoặc chạy tự động).
    3. Bấm công tắc Start cho BR lúc khai cuộc / Retry và giữ nút **Freeze/Resume** từ xa cho BR (chỉ bấm khi trọng tài yêu cầu hoặc cho phép).
    4. **Đội trưởng** giơ tay hô **"Retry!"**, đợi trọng tài xác nhận rồi đưa robot lỗi về đúng Retry Zone.
    5. Bấm nút **E-Stop vật lý** trên robot khi có lệnh trọng tài hoặc sự cố mất an toàn.

### TL-02 · Setup 1 phút & Storage Area
**Câu hỏi:** Trong 1 phút Setup, vị trí đặt TR/BR và cách xếp 20 Khối Đất phải tuân thủ quy tắc gì?
- **Đáp án:** TR và BR phải đặt lọt hoàn toàn bên trong 2 ô Start/Retry Zone `700 × 700 mm` (hình chiếu đứng không bộ phận nào vượt ngoài; kích thước ban đầu mỗi xe `≤ 700 × 700 × 700 mm`), đội tự chọn ô cho từng robot. 20 Khối Đất phải nằm gọn trong Storage Area `1000 × 2000 mm`, cao tối đa `2 khối/cột`. Thiết bị phụ trợ setup phải rút khỏi sân trước khi trận bắt đầu (Điều 4.1.1–4.1.3, 11.5, 11.8).

### TL-03 · Phân biệt Freeze/Resume & E-Stop
**Câu hỏi:** Nút Freeze/Resume từ xa của BR khác gì nút E-Stop và khi nào được bấm Freeze/Resume?
- **Đáp án:** E-Stop bắt buộc là nút đỏ vật lý đi dây cứng trên thân mỗi robot (cấm E-Stop từ xa — Điều 12.2). Freeze/Resume là tín hiệu không dây riêng cho BR, **chỉ được bấm khi trọng tài yêu cầu/cho phép** (thường lúc có thành viên cần vào Shared Area để Retry) và chỉ Resume khi trọng tài cho phép. Dùng đúng mục đích không tính là vi phạm giao tiếp (Điều 11.4, 11.11).

### TL-04 · Quy tắc chạm vào robot trong trận
**Câu hỏi:** Khi nào thành viên được phép chạm vào robot/sân/vật phẩm sau khi còi bắt đầu vang lên?
- **Đáp án:** Cấm tuyệt đối suốt trận, trừ 2 tình huống: (1) Đang thực hiện một lượt Retry đã được trọng tài xác nhận/tuyên bố; (2) Bấm nút E-Stop khẩn cấp theo lệnh trọng tài hoặc lý do an toàn (Điều 4.2.4, 7.4).

---

## II. Sân thi đấu, Kích thước & Vật phẩm

### TL-05 · Kích thước sân & rào L1 theo Appendix V1.1
**Câu hỏi:** Hãy nêu cấu trúc độ cao, kích thước Ground, L1, L2 và lối di chuyển giữa các tầng.
- **Đáp án:** Sân `11000 × 11000 mm`. Level 1 `6000 × 6000 mm` cao `600 mm` so với Ground, có `L1 Perimeter Barrier` (`30 mm` dày × `50 mm` cao) đặt bên trong nên lòng sàn thực `5940 × 5940 mm` và **chỉ mở tại 2 Transfer Area** (`1000 × 1000 mm`). Từ Ground lên L1 có Ramp (`3500 mm`) và Stairs (`3` bậc bước `300 × 1000 × 150 mm` + bước lên TA `600 mm`). Level 2 `3000 × 3000 mm` cao `900 mm` (`+300 mm` so với L1), là khu vực chung hoàn toàn và theo V1.1 **không có cầu thang L1→L2** (Điều 2, Appendix 3.1–3.6).

### TL-06 · Thông số 3 loại vật phẩm
**Câu hỏi:** Phân biệt thông số của Khối Đất, Khối Trời và Mustika.
- **Đáp án:**
  - **Khối Đất:** `350 × 350 × 350 mm` (±5%), ~`600 g` (±20%), carton 3 lớp đồng màu Đỏ/Xanh, `20` khối/đội ở Storage Area.
  - **Khối Trời:** `200 × 200 × 200 mm` (±5%), ~`220 g` (±20%), carton 3 lớp một phía Đỏ – một phía Xanh, `12` khối chung tại Ground Shared Area (`1200 × 1200 mm`, lưới 5×5 bỏ ô tâm, mặt màu quay ngang).
  - **Mustika:** Bóng chuyền **Mikasa V300W** cỡ 5 nguyên bản (`Ø ≈ 210 mm`, `260–280 g`), đặt trên Trụ Mustika (`500 mm`, Ø270/hốc Ø180×100) để an vị lên Trụ Trung tâm L2 (`800 mm`, đỉnh `1700 mm`).

### TL-07 · Số Building Spot & vị trí các Retry Zone
**Câu hỏi:** Toàn sân có bao nhiêu Building Spot và L1/L2 Retry Zone bố trí ra sao?
- **Đáp án:** Có **10 Building Spot** (`500 × 500 mm`): 6 ô trên L1 (2 riêng Đỏ, 2 riêng Xanh, 2 chung dọc trung tâm) và 4 ô góc chung trên L2. Mỗi đội có 2 `Start/Retry Zone` (`700 × 700 mm`) dưới Ground và 1 `L1 Retry Zone` (`700 × 700 mm`) trên sàn L1 đặt sát mặt trong hàng rào.

### TL-08 · Ý nghĩa bố cục Sky Block đối xứng gương V1.1
**Câu hỏi:** Luật V1.1 chỉnh sửa Figure 4 bố cục 12 Khối Trời so với V1.0 nhằm mục đích gì?
- **Đáp án:** Sửa thành bố cục đối xứng gương qua đường trung tâm kèm đảo màu Đỏ/Xanh, giúp cự ly và thế xoay/gắp khối của hai đội Đỏ–Xanh công bằng tuyệt đối; mọi mặt màu ban đầu đều dựng đứng nên buộc phải lật 90° (Điều 4.1.4).

---

## III. Quy trình vận hành, Chuyển giao & Sanctuary Mandate

### TL-09 · Operating Areas & tiêu chí chấm vi phạm khu vực
**Câu hỏi:** Phân biệt vùng hoạt động của TR và BR, và cách trọng tài chấm lỗi xâm phạm khu vực.
- **Đáp án:** TR chỉ hoạt động ở Ground Area và Transfer Area (cấm vào L1 ngoài TA và L2). BR hoạt động ở TA, L1, L2 (chỉ chạm Ground khi Retry hoặc lúc leo lên L1 qua dốc/cầu thang). Chấm theo **hình chiếu thẳng đứng của bất kỳ bộ phận nào trên robot** vượt vào vùng cấm → Forced Retry (Điều 3.2, 4.3, 6.1).

### TL-10 · Giới hạn mang & quy tắc chuyển giao ở Transfer Area
**Câu hỏi:** So sánh chuyển giao Khối (Đất/Trời) và chuyển giao Mustika tại Transfer Area.
- **Đáp án:** TR mang tối đa **3 khối**, BR tối đa **2 khối**; khi mang Mustika **không được mang thêm bất kỳ khối nào**. Với Khối Đất/Trời: có thể trao trực tiếp hoặc đặt xuống sàn trong ranh giới TA (nhưng khi còn chạm Ground Area thì TR không được đặt lên TA). Với Mustika: **phải trao trực tiếp trên không TR → BR trong TA**, cấm chạm sàn (chạm sàn = Dropped Mustika, bị loại và nạp quả mới lên Trụ Mustika). Tiếp xúc vật lý TR–BR trong ranh giới TA là hợp lệ (Điều 3.4.3–3.4.6, 4.4.2–4.4.3).

### TL-11 · Sanctuary Mandate
**Câu hỏi:** Điều kiện mở khóa Sanctuary Mandate là gì và có mất quyền nếu bị đối phương lật tháp sau đó không?
- **Đáp án:** Phải có ít nhất **2 Tháp Hoàn chỉnh đứng cùng lúc**, trong đó **ít nhất 1 tháp thuộc L1 Shared Area hoặc L2 Shared Area**. Một khi đã hoàn thành thì **giữ vĩnh viễn** dù đối phương lật đổi màu tháp sau đó (Điều 3.6.1–3.6.2).

### TL-12 · Đặt Sky Block trên L2 & Lật Sky Block
**Câu hỏi:** Cần điều kiện gì để BR đặt Sky Block ở L2 và lật Sky Block trên tháp đối thủ?
- **Đáp án:** Để đặt Sky Block lên tháp L2, **BR phải đứng vật lý trên sàn L2** (Điều 3.5.4). Khi lật Sky Block trên tháp đối phương, chỉ được nhấc ra để lật mặt và **bắt buộc đặt lại đúng tháp đó**; điểm chỉ đổi sau khi đặt xong. Mang sang tháp khác hoặc làm rơi sẽ bị Forced Retry và khôi phục tháp gốc (Điều 3.5.8).

### TL-13 · Thứ tự xếp tháp, cấm đẩy kéo & tự chỉnh Khối Đất
**Câu hỏi:** Nêu quy tắc thứ tự xếp tháp, nhấc mang khối và quyền chỉnh sửa Khối Đất.
- **Đáp án:** Bắt buộc đúng thứ tự `Earth → Earth → Sky`; phải nhấc mang, cấm đẩy/kéo/trượt khối trên sàn (Điều 3.5.3, 4.4.1). Không được đụng Khối Đất đã đặt đúng của đối phương; chỉ được chỉnh Khối Đất của chính đội mình khi phía trên chưa có Sky Block đối phương (Điều 3.5.5).

---

## IV. Vi phạm, Failure & Retry

### TL-14 · Phân biệt Failure (Khối Đất) vs Invalidation (Khối Trời)
**Câu hỏi:** Khối Đất chạm sàn ngoài vùng hợp lệ khác gì với Khối Trời chạm sàn ngoài vùng hợp lệ?
- **Đáp án:**
  - **Khối Đất (Điều 5.1.4 — Failure):** Chạm sàn ngoài Storage Area / TA / Building Spot (kể cả đang giữ) hoặc đặt sai thứ tự → **khối bị loại**, **KHÔNG bị Forced Retry**.
  - **Khối Trời (Điều 6.3):** Rơi, đẩy khỏi Ground Shared Area, chạm sàn ngoài Ground Shared Area / TA / Building Spot (kể cả đang giữ), hoặc đặt sai thứ tự → **khối bị loại VÀ robot bị Forced Retry**. (Nếu nhiều Sky rời Ground Shared Area trong 1 sự cố → chỉ loại 1 khối, các khối còn lại trả về chỗ trống).
  - Điểm Transfer (+5) đã ghi hợp lệ trước đó vẫn giữ nguyên.

### TL-15 · Thủ tục đưa robot về Retry & xử lý vật phẩm đang giữ
**Câu hỏi:** Khi Retry, TR/BR đưa về đâu và các vật phẩm đang cầm được xử lý thế nào?
- **Đáp án:** TR luôn về `Start/Retry Zone`; BR có thể về `Start/Retry Zone` hoặc `L1 Retry Zone` (nếu BR đã từng vào hoàn toàn L1 ít nhất 1 lần trong trận). Các khối Đất/Trời hợp lệ đang cầm được giữ lại để tiếp tục khi restart; vật phẩm đã đặt gọn trong TA/Building Spot giữ nguyên. Riêng Mustika đang giữ lúc Retry bị loại khỏi sân và nạp quả mới lên Trụ Mustika (Điều 5.1.3, 5.3.1–5.3.2).

### TL-16 · Tower Protection (Điều 6.6)
**Câu hỏi:** Nếu robot vô tình làm đổ tháp trên Building Spot thì trọng tài xử lý thế nào?
- **Đáp án:** Bất kể vô ý hay cố ý, robot làm đổ/lệch tháp chịu Forced Retry (cả 2 chạm thì cả 2 Retry). Trọng tài khôi phục lại tháp nguyên trạng trước sự cố (không tính Failure/Invalid cho các khối thuộc tháp đó); chỉ khối đang được mang tới đặt lúc xảy ra va chạm mới bị loại (Điều 6.6.1–6.6.4).

### TL-17 · Các lỗi bị Truất quyền thi đấu (Mục 7)
**Câu hỏi:** Những hành vi nào bị xử Truất quyền (thua 0 điểm)?
- **Đáp án:** (7.1) Cố ý phá hoại sân, vật phẩm hoặc robot bạn; (7.2) Robot gây mất an toàn (cháy/khói pin, chi tiết sắc nhọn...); (7.3) Hành vi phi thể thao, cãi trọng tài, hoặc **cố ý vô hiệu hóa Sky Block dùng chung**; (7.4) Chạm robot/sân/vật phẩm trái phép.

---

## V. Tính điểm, Tháp đa đội & Phân định hòa

### TL-18 · Bảng điểm & chấm trạng thái lúc hết 3 phút
**Câu hỏi:** Nêu chi tiết thang điểm trận đấu và nguyên tắc lúc còi kết thúc 3 phút.
- **Đáp án:** Transfer `+5đ/khối` (tính 1 lần/khối, giữ vĩnh viễn, Mustika = 0đ). Tháp L1: `10 + 20 + 40 = 70đ`; L2: `20 + 40 + 80 = 140đ`. Mustika hợp lệ đầu tiên trên Central Pillar: `+250đ`. Trận đấu chạy đủ 3 phút (không thắng sớm). Mọi khối/Mustika vẫn bị robot chạm/kẹp/đỡ lúc tiếng còi vang đều 0 điểm (Mục 8 & 9).

### TL-19 · Bài tập tính điểm tháp đa đội
**Câu hỏi:** Trên L2, Đỏ đặt Đất 1, Xanh đặt Đất 2, Đỏ đặt Sky Đỏ, cuối trận Xanh lật thành Sky Xanh. Mỗi đội được bao nhiêu điểm riêng tháp này (không tính Transfer)?
- **Đáp án:** **Đỏ 20 điểm** (Đất 1 L2 khóa cho Đỏ) và **Xanh 120 điểm** (40đ Đất 2 L2 + 80đ Sky L2 mặt Xanh lúc hết giờ). Lật Sky không chiếm quyền sở hữu Khối Đất bên dưới (Điều 8.3–8.4).

### TL-20 · Sky Block bị xoay nghiêng (Điều 3.5.6)
**Câu hỏi:** Nếu Sky Block đã ghi điểm bị xoay nghiêng khiến không có mặt màu nào hướng lên trên thì tính điểm cho ai?
- **Đáp án:** Sky Block chỉ bắt đầu ghi điểm khi nằm phẳng với 1 màu hướng trọn lên trên; nhưng nếu đã ghi điểm rồi bị xoay nghiêng làm mất mặt màu hướng lên, điểm vẫn giữ cho **đội có màu hướng lên gần nhất trước khi bị xoay** (Điều 3.5.6).

### TL-21 · Thứ tự Tie-breaker (Điều 9.3)
**Câu hỏi:** Khi hai đội hòa tổng điểm lúc hết giờ, thứ tự ưu tiên phân thắng bại là gì?
- **Đáp án:** (1) `9.3.1` Đội an vị Mustika trên Central Pillar → (2) `9.3.2` Nhiều Sky Block quay màu mình lên trên hơn → (3) `9.3.3` Tổng số khối hợp lệ trên L2 nhiều hơn → (4) `9.3.4` Tổng số khối hợp lệ trên L1 nhiều hơn → (5) `9.3.5` Ban giám khảo quyết định dựa trên kỹ thuật & tinh thần thể thao.

---

## VI. Kỹ thuật Robot & An toàn

### TL-22 · Kích thước & Trọng lượng robot (V1.1)
**Câu hỏi:** Nêu giới hạn kích thước ban đầu, mở rộng và tổng trọng lượng hai robot theo V1.1.
- **Đáp án:** Ban đầu mỗi xe ≤ `700 × 700 × 700 mm`. Mở rộng tối đa trong trận ≤ `1400 × 1000 × 1200 mm` (D × R × C). Tổng trọng lượng cả **hai robot (TR + BR)** gồm pin, tay cầm, dây cáp dùng trong trận **≤ 60 kg** (riêng laptop/nút kích hoạt rời được loại trừ nhưng phải rút khỏi sân trước khi chạy — Điều 11.5–11.8).

### TL-23 · Giao tiếp RF, cấm liên lạc TR–BR & cảm biến BR
**Câu hỏi:** Chuẩn RF nào được phép dùng? TR và BR giao tiếp thế nào và BR có được dùng camera/LiDAR không?
- **Đáp án:** Chỉ dùng **Wi-Fi (802.11)**, **Zigbee (802.15.4)** và **Bluetooth** cho tay cầm TR, công tắc Start BR và Freeze/Resume. Cấm TR hoặc thiết bị ngoài gửi dữ liệu/tín hiệu điều hướng cho BR; nhưng BR **được phép dùng cảm biến riêng trên xe** để quan sát sân, khối và robot khác nhằm tự quyết định độc lập (Điều 11.9–11.11).

### TL-24 · Giới hạn Pin, Khí nén, Hút chân không & Laser
**Câu hỏi:** Nêu các thông số an toàn về điện áp, khí nén, cơ cấu hút và Laser.
- **Đáp án:** Pin danh định ≤ `24V` (kể cả ghép nối tiếp), mạch động lực ≤ `42V`; cấm ắc-quy chì-axit và pin dán keo. Khí nén ≤ `600 kPa` (bình chuyên dụng hoặc chai nhựa nguyên vẹn). Laser chỉ dùng **Class 1 hoặc Class 2** chuẩn IEC 60825-1. Cơ cấu hút chân không được phép dùng miễn không để lại cặn bẩn hoặc làm hỏng sân/khối (Điều 11.12–11.18).

### TL-25 · Hộp vận chuyển & Thứ tự hiệu lực tài liệu
**Câu hỏi:** Quy định hộp vận chuyển robot và cách xử lý khi Appendix khác Rulebook?
- **Đáp án:** Mỗi đội tối đa **1 hộp vận chuyển** ≤ `1500 × 800 × 900 mm` và tổng khối lượng ≤ `180 kg` (Điều 11.17). Dung sai chung ±5% (Điều 13.2). Nếu có sai khác giữa Appendix V1.1 và Rulebook V1.1 thì **Rulebook V1.1 được ưu tiên áp dụng** (Appendix 1.3).
