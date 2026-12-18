# Bộ 45 Câu hỏi Tự luận & Vấn đáp Luật ABU Robocon 2027 (V1.1)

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


---

## VII. Mở rộng Tình huống Thực chiến & Bẫy Luật V1.1 (TL-26 → TL-45)

### TL-26 · Nhân sự & Setup (Cơ bản — Nên hỏi trước)
**Câu hỏi:** Điều kiện tư cách sinh viên của 3 thành viên chính thức và tối đa 3 thành viên Pit Crew (Điều 10.2–10.4) được quy định như thế nào?
- **Ý chấm điểm nhanh:**
  - Tất cả thành viên chính thức và Pit Crew phải là sinh viên cùng một trường Đại học/Cao đẳng/Học viện kỹ thuật (chưa tốt nghiệp và không phải học viên sau đại học).
  - Trong trận đấu 3 phút: chỉ 3 thành viên sinh viên (cùng 1 giảng viên hướng dẫn đăng ký) trực tiếp ở khu vực thi đấu.
  - Trong 1 phút Setup: tối đa 3 thành viên chính thức + tối đa 3 Pit Crew vào sân chuẩn bị; khi trận đấu bắt đầu Pit Crew phải rút về Pit Area.
- **Đáp án chuẩn:** Theo Điều 10.2–10.4, toàn bộ 3 thành viên chính thức và tối đa 3 Pit Crew phải là sinh viên chưa tốt nghiệp (không phải học viên sau đại học) thuộc cùng một trường đại học/cao đẳng đại diện dự thi, kèm 1 giảng viên hướng dẫn. Chỉ 3 sinh viên chính thức ở khu vực thi đấu suốt trận 3 phút; tối đa 3 Pit Crew chỉ được hỗ trợ trong 1 phút Setup rồi rút về Pit Area. (Rulebook V1.1 · Điều 10.2–10.4, tr. 25).

### TL-27 · Nhân sự & Setup (Tình huống thực chiến)
**Câu hỏi:** Sau khi hết 1 phút Setup, đội có được để lại laptop, thiết bị kích hoạt hoặc thước căn chỉnh trên sân thi đấu không?
- **Ý chấm điểm nhanh:**
  - Không — mọi dụng cụ hỗ trợ setup, laptop, nút kích hoạt rời ngoài robot phải mang ra khỏi sân trước khi trận đấu bắt đầu.
  - Các thiết bị chỉ dùng để setup/kích hoạt/retry được loại trừ khỏi tổng cân nặng 60 kg của TR+BR (Điều 11.8), nhưng bắt buộc rời khỏi sân khi vào trận.
- **Đáp án chuẩn:** Tuyệt đối không được để lại trên sân. Theo Điều 4.1.3 và Điều 11.8, trước khi kết thúc 1 phút chuẩn bị, đội phải rút toàn bộ dụng cụ căn chỉnh, laptop và nút kích hoạt rời ra khỏi sân đấu. Các thiết bị kích hoạt rời này không tính vào tổng giới hạn 60 kg của TR và BR. (Rulebook V1.1 · Điều 4.1.3, tr. 14 & Điều 11.8, tr. 26).

### TL-28 · Nhân sự & Setup (Tình huống thực chiến)
**Câu hỏi:** Trong suốt trận đấu 3 phút, Giảng viên hướng dẫn và Pit Crew có được tham gia điều khiển robot hay chạy vào sân Retry giúp không?
- **Ý chấm điểm nhanh:**
  - Giảng viên hướng dẫn không được chạm vào robot trong trận hay điều khiển tay cầm thay sinh viên.
  - Pit Crew phải ở lại Pit Area khi trận đấu bắt đầu, không được ở khu vực thi đấu hay thực hiện thao tác Retry trên sân.
  - Mọi thao tác hô "Retry!", bê robot về Retry Zone và bấm Start/Freeze-Resume đều do 3 thành viên sinh viên chính thức thực hiện.
- **Đáp án chuẩn:** Không. Suốt trận đấu 3 phút, Pit Crew phải rời sân về Pit Area (Điều 10.3), còn Giảng viên hướng dẫn không trực tiếp vận hành hay chạm vào robot. Chỉ 3 thành viên sinh viên chính thức được điều khiển TR, bấm Start/Freeze-Resume cho BR và thực hiện quy trình Retry theo hiệu lệnh trọng tài. (Rulebook V1.1 · Điều 10.2–10.3, tr. 25 & Điều 5.2, tr. 17).

### TL-29 · Sân & Cấu kiện (Cơ bản — Nên hỏi trước)
**Câu hỏi:** Hàng rào chu vi Level 1 (L1 Perimeter Barrier) có kích thước bao nhiêu, đặt bên trong hay ngoài ô 6000 × 6000 mm, và mở ở đâu?
- **Ý chấm điểm nhanh:**
  - Tiết diện hàng rào: dày 30 mm × cao 50 mm bao quanh chu vi Level 1.
  - Đặt bên trong ranh giới 6000 × 6000 mm → lòng sàn chạy thực tế của Level 1 là 5940 × 5940 mm.
  - Chỉ mở ngắt quãng tại đúng 2 vị trí Transfer Area (1000 × 1000 mm) của Đội Đỏ và Đội Xanh.
- **Đáp án chuẩn:** Theo Appendix V1.1 (Mục 3.3 & 3.6), L1 Perimeter Barrier dày 30 mm, cao 50 mm và được gắn vào mép trong của mặt sàn Level 1 (6000 × 6000 mm), làm kích thước lòng sàn sử dụng thực tế còn 5940 × 5940 mm. Hàng rào này khép kín chu vi và chỉ mở tại 2 Khu vực Chuyển giao (Transfer Area). (Appendix V1.1 · Sec. APP-3.3 & APP-3.6 (p. 6–9)).

### TL-30 · Sân & Cấu kiện (Tình huống thực chiến)
**Câu hỏi:** So sánh thông số đường dốc (Ramp) và cầu thang (Stairs) nối Ground Area lên Level 1 theo Rulebook & Appendix V1.1.
- **Ý chấm điểm nhanh:**
  - Đường dốc (Ramp): dài 3500 mm, rộng 1000 mm, dốc thoải liên tục lên cao độ 600 mm của Level 1.
  - Cầu thang (Stairs): gồm 3 bậc bước kích thước 300 mm (sâu) × 1000 mm (rộng) × 150 mm (cao mỗi bậc) dẫn lên Transfer Area ở cao độ 600 mm.
  - BR có thể dùng Ramp hoặc Stairs để lên Level 1; riêng từ Level 1 lên Level 2 (+300 mm) theo V1.1 KHÔNG có cầu thang.
- **Đáp án chuẩn:** Từ Ground (0 mm) lên Level 1 (600 mm) có hai lối cho mỗi đội: (1) Đường dốc Ramp dài 3500 mm, rộng 1000 mm; (2) Cầu thang Stairs rộng 1000 mm gồm 3 bậc bước (mỗi bậc sâu 300 mm, cao 150 mm) nối lên Transfer Area ở cao độ 600 mm. Từ L1 lên L2 hoàn toàn không có cầu thang theo bản V1.1. (Appendix V1.1 · Sec. APP-3.5 (p. 8)).

### TL-31 · Sân & Cấu kiện (Tình huống thực chiến)
**Câu hỏi:** Nêu kích thước và chức năng của 3 khu vực dùng chung (Shared Area) trên mặt đất, Level 1 và quanh Trụ Mustika.
- **Ý chấm điểm nhanh:**
  - Ground Shared Area: 1200 × 1200 mm ở trung tâm Ground Area, chứa lưới 5×5 đặt 12 Khối Trời (bỏ trống ô tâm).
  - L1 Shared Area: các vùng rộng 750 × 1000 mm nằm dọc đường trung tâm trên L1 chứa 2 Building Spot dùng chung (và toàn bộ sàn L2 3000 × 3000 mm là L2 Shared Area).
  - Vùng chung quanh Trụ Mustika: khu vực chung nhỏ quanh chân Trụ Mustika cho phép TR tiếp cận lấy Mustika.
- **Đáp án chuẩn:** Trên sân có: (1) Ground Shared Area (1200 × 1200 mm) nơi xếp 12 Khối Trời; (2) Khu vực chung quanh Trụ Mustika để TR lấy bóng; (3) L1 Shared Area (750 × 1000 mm dọc đường phân cách chứa 2 Building Spot chung trên L1) và toàn bộ L2 (3000 × 3000 mm) là L2 Shared Area chứa 4 Building Spot và Trụ Trung tâm. (Appendix V1.1 · Sec. APP-3.2, APP-3.3 & APP-3.4 (p. 5–7)).

### TL-32 · Chuyển giao & Mandate (Cơ bản — Nên hỏi trước)
**Câu hỏi:** Tại sao TR không được phép chạm sàn Ground Area trong lúc đặt khối lên Transfer Area, và xử lý vi phạm này ra sao?
- **Ý chấm điểm nhanh:**
  - Theo Điều 3.4.5, khi TR vẫn còn tiếp xúc vật lý với mặt sàn Ground Area, TR bị cấm đặt Khối Đất/Khối Trời xuống mặt sàn Transfer Area.
  - Mục đích: tránh robot đứng yên dưới Ground vươn tay dài đặt khối vào TA mà không thực sự leo/tiến lên vùng chuyển giao.
  - Tuy nhiên, TR có thể vươn tay từ Ground để trao trực tiếp trên không cho BR đang ở trong TA.
- **Đáp án chuẩn:** Điều 3.4.5 quy định TR không được đặt khối xuống sàn Transfer Area khi bản thân TR vẫn đang chạm Ground Area (nhưng được phép chuyển giao trực tiếp trên không cho BR trong TA). Quy định này buộc TR phải rời Ground hoàn toàn nếu muốn thả khối xuống sàn TA để ăn +5 điểm Transfer. (Rulebook V1.1 · Sec. 3.4.5 (p. 12)).

### TL-33 · Chuyển giao & Mandate (Tình huống thực chiến)
**Câu hỏi:** Trong quá trình chuyển giao vật phẩm tại Transfer Area, TR và BR chạm vào nhau có bị phạt lỗi không? Nếu va chạm ở nơi khác thì sao?
- **Ý chấm điểm nhanh:**
  - Hợp lệ trong TA (Điều 4.4.3): Tiếp xúc vật lý giữa TR và BR bên trong ranh giới Transfer Area trong lúc chuyển giao là hoàn toàn được phép.
  - Cần tránh: Sau khi nhận vật phẩm, hai xe phải tách nhau ra trước khi rời TA; đồng thời không để bộ phận TR vươn ra ngoài TA sang L1.
- **Đáp án chuẩn:** Theo Điều 4.4.3, việc tiếp xúc vật lý giữa TR và BR khi đang chuyển giao khối hoặc Mustika bên trong Transfer Area là hợp lệ và không bị thổi phạt. Tuy nhiên đội vẫn phải đảm bảo hình chiếu thẳng đứng của TR không lấn ra khỏi TA vào các phần khác của L1. (Rulebook V1.1 · Sec. 4.4.3 (p. 16)).

### TL-34 · Chuyển giao & Mandate (Tình huống thực chiến)
**Câu hỏi:** Trụ Mustika hoạt động theo cơ chế nạp bóng như thế nào và mỗi đội được phép giữ tối đa mấy quả Mustika cùng lúc?
- **Ý chấm điểm nhanh:**
  - Mỗi đội chỉ được giữ tối đa 1 quả Mustika tại một thời điểm (kèm điều kiện không mang thêm bất kỳ Khối Đất/Trời nào).
  - Ban Tổ chức chỉ nạp bổ sung quả Mustika mới lên Trụ Mustika của đội khi quả trước đó đã bị loại do lỗi hoặc Retry (Dropped/Invalid Mustika).
  - Việc nạp bổ sung dừng lại ngay khi có 1 quả Mustika đầu tiên của một trong hai đội được an vị thành công trên Central Pillar.
- **Đáp án chuẩn:** Theo Điều 3.6.6–3.6.8, mỗi đội chỉ giữ tối đa 1 quả Mustika tại cùng thời điểm. Nếu làm rơi hoặc bị Retry khi đang giữ Mustika, quả đó bị loại và trọng tài/trợ lý nạp lại quả mới lên Trụ Mustika của đội. Cơ chế nạp bổ sung này chấm dứt ngay khi có một đội an vị thành công quả Mustika đầu tiên lên Central Pillar. (Rulebook V1.1 · Sec. 3.6.6 & Sec. 3.6.8 (p. 13)).

### TL-35 · Chuyển giao & Mandate (Nâng cao)
**Câu hỏi:** Nếu Đội Đỏ vừa đặt thành công quả Mustika đầu tiên lên Central Pillar trong khi Đội Xanh cũng đang cầm 1 quả Mustika trên tay, quả của Đội Xanh tính thế nào?
- **Ý chấm điểm nhanh:**
  - Trận đấu KHÔNG dừng lại mà vẫn chạy đủ hết 3 phút.
  - Chỉ quả Mustika đầu tiên an vị hợp lệ lên Central Pillar mới ghi 250 điểm (Đội Đỏ).
  - Quả Mustika Đội Xanh đang cầm lúc đó mất cơ hội ghi điểm Mustika và không thể an vị tiếp lên Central Pillar (nhưng Đội Xanh vẫn tiếp tục xây/lật tháp trong thời gian còn lại để tranh điểm).
- **Đáp án chuẩn:** Theo Điều 3.6.8, 4.2.3 và 8.5.2: trận đấu vẫn diễn ra đủ 3 phút, nhưng quyền ghi 250 điểm Mustika chỉ thuộc về quả đầu tiên an vị hợp lệ trên Central Pillar (Đội Đỏ). Quả Mustika Đội Xanh đang giữ không còn giá trị ghi điểm Mustika nữa; Đội Xanh có thể bỏ qua nó để dồn lực xây/lật tháp L1–L2. (Rulebook V1.1 · Sec. 3.6.8 (p. 13), Sec. 4.2.3 (p. 15) & Sec. 8.5.2 (p. 23)).

### TL-36 · Chuyển giao & Mandate (Tình huống thực chiến)
**Câu hỏi:** Phân biệt hành vi Lật Sky Block hợp lệ trên tháp đối thủ (Điều 3.5.8) với hành vi mang Sky Block sang tháp khác.
- **Ý chấm điểm nhanh:**
  - Hợp lệ: BR nhấc Khối Trời ngay tại đỉnh tháp đó, xoay/lật để mặt màu đội mình hướng lên trên, rồi đặt lại ĐÚNG vào chính tháp đó.
  - Cấm: Nhặt Khối Trời từ tháp này mang sang đặt lên một tháp khác, hoặc làm rơi Khối Trời trong lúc đang lật.
  - Hình phạt nếu mang đi/làm rơi: Robot bị Forced Retry, khối bị rơi có thể bị loại và tháp gốc được khôi phục nguyên trạng.
- **Đáp án chuẩn:** Theo Điều 3.5.8, BR chỉ được nhấc Khối Trời của một tháp lên để lật đổi màu và bắt buộc đặt trở lại đúng chính tháp ban đầu (điểm đổi sau khi đặt xong hoàn chỉnh). Nếu BR nhấc Khối Trời mang sang Building Spot khác hoặc làm rơi trong quá trình lật, trọng tài thổi Forced Retry và khôi phục lại tháp gốc. (Rulebook V1.1 · Sec. 3.5.8 (p. 12)).

### TL-37 · Vi phạm & Retry (Nâng cao)
**Câu hỏi:** Nếu một robot vô tình va chạm làm 3 Khối Trời (Sky Block) cùng văng ra khỏi Ground Shared Area trong cùng một sự cố, trọng tài xử lý số khối này ra sao?
- **Ý chấm điểm nhanh:**
  - Robot phạm lỗi nhận ngay 1 lượt Forced Retry (Điều 6.3).
  - Để tránh làm cạn kiệt nguồn Khối Trời chung do một pha va chạm vô ý: CHỈ 1 Khối Trời bị loại vĩnh viễn.
  - 2 Khối Trời còn lại được trọng tài đặt trả về các ô trống hợp lệ trong Ground Shared Area khi khu vực an toàn.
- **Đáp án chuẩn:** Điều 6.3 quy định rõ ngoại lệ cho va chạm tập thể trên Ground Shared Area: robot vẫn chịu Forced Retry, nhưng chỉ có 1 Khối Trời bị loại bỏ; tất cả các Khối Trời khác rời khỏi vùng cùng sự cố đó sẽ được trọng tài đặt trả lại các ô trống trên Ground Shared Area ngay khi an toàn. (Rulebook V1.1 · Sec. 6.3 (p. 19)).

### TL-38 · Vi phạm & Retry (Tình huống thực chiến)
**Câu hỏi:** Nếu TR nhặt 4 khối cùng lúc, hoặc một robot đang cầm Mustika lại kẹp thêm 1 Khối Đất/Trời, trọng tài xử lý từng vật phẩm thế nào?
- **Ý chấm điểm nhanh:**
  - Vi phạm Carry Limit (Điều 6.4): TR tối đa 3 khối, BR tối đa 2 khối; khi cầm Mustika thì giới hạn mang khối = 0.
  - Robot bị Forced Retry ngay lập tức.
  - Nếu vượt số khối (vd 4 khối ở TR): chỉ khối lấy sau cùng vượt giới hạn bị loại; robot giữ lại 3 khối hợp lệ khi Retry. Nếu cầm khối kèm Mustika: khối mang kèm bị loại theo 6.4 và Mustika đang giữ cũng bị loại rồi nạp lại theo 5.1.3 & 6.2.
- **Đáp án chuẩn:** Theo Điều 6.4 kết hợp Điều 5.1.3 và 6.2: robot vi phạm giới hạn mang bị Forced Retry; khối lấy sau cùng vượt mức (hoặc khối mang kèm Mustika) bị hủy bỏ. Riêng nếu đang giữ Mustika khi bị Forced Retry thì quả Mustika đó cũng bị loại khỏi sân và được nạp quả mới lên Trụ Mustika. (Rulebook V1.1 · Sec. 6.4 (p. 19–20), Sec. 5.1.3 (p. 17) & Sec. 6.2 (p. 19)).

### TL-39 · Vi phạm & Retry (Cơ bản — Nên hỏi trước)
**Câu hỏi:** Trong tình huống Retry (tự xin hoặc Forced Retry), khi nào Builder Robot (BR) mới được quyền đặt về L1 Retry Zone trên Level 1?
- **Ý chấm điểm nhanh:**
  - TR luôn bắt buộc phải quay về một trong 2 ô Start/Retry Zone dưới Ground Area.
  - BR được tự chọn về Start/Retry Zone dưới Ground HOẶC L1 Retry Zone (700 × 700 mm trên L1).
  - Điều kiện bắt buộc để dùng L1 Retry Zone: BR phải đã từng di chuyển vào hoàn toàn sàn Level 1 ít nhất 1 lần trước đó trong trận đấu.
- **Đáp án chuẩn:** Theo Điều 5.3.1, TR luôn phải về Start/Retry Zone dưới Ground. Riêng BR chỉ được phép chọn đặt về L1 Retry Zone trên sàn Level 1 nếu trong trận đấu đó BR đã từng tiến vào hoàn toàn trên Level 1 ít nhất một lần; nếu chưa từng lên L1 hoàn toàn thì BR vẫn phải về Start/Retry Zone dưới mặt đất. (Rulebook V1.1 · Sec. 5.3.1 (p. 17)).

### TL-40 · Vi phạm & Retry (Nâng cao)
**Câu hỏi:** Trong pha tranh chấp trên Building Spot chung, nếu cả BR Đỏ và BR Xanh cùng lúc chạm làm đổ một tháp đã xây, trọng tài xử lý sao?
- **Ý chấm điểm nhanh:**
  - Cả hai robot tham gia va chạm đều bị tuyên bố Forced Retry (Điều 6.6).
  - Tháp bị đổ được trọng tài khôi phục lại nguyên trạng trước thời điểm xảy ra va chạm; các khối thuộc tháp đó KHÔNG bị tính là Failure/Invalid.
  - Nếu có khối mới đang được robot mang đến đặt trong lúc va chạm thì khối đang mang đó có thể bị loại tùy theo lỗi cụ thể.
- **Đáp án chuẩn:** Theo quy tắc Bảo vệ Tháp (Điều 6.6.1–6.6.4), khi cả hai robot cùng tác động làm đổ tháp thì cả hai đều chịu Forced Retry. Trọng tài sẽ dựng lại nguyên trạng tháp trước va chạm (các khối vốn nằm trên tháp không bị hủy), chỉ loại khối đang được mang tới đặt khi sự cố xảy ra. (Rulebook V1.1 · Sec. 6.6.1–6.6.4 (p. 20)).

### TL-41 · Tính điểm & Hòa (Cơ bản — Nên hỏi trước)
**Câu hỏi:** Nếu TR đã đặt thành công 1 Khối Đất gọn vào Transfer Area (+5đ), sau đó BR nhấc lên nhưng làm rơi xuống sàn L1, đội có bị trừ lại 5 điểm Transfer không?
- **Ý chấm điểm nhanh:**
  - Không bị trừ — Điểm Transfer (+5đ/khối) được cộng ngay khi khối nằm gọn hợp lệ trong Transfer Area và được giữ VĨNH VIỄN.
  - Mỗi khối chỉ được tính điểm Transfer tối đa 1 lần trong cả trận (lấy ra đặt vào lại TA không được cộng thêm +5đ nữa).
  - Khối Đất bị làm rơi sẽ bị loại theo lỗi Failure (Điều 5.1.4), riêng robot BR không bị Forced Retry.
- **Đáp án chuẩn:** Theo Điều 8.1, điểm Transfer (+5đ) một khi đã ghi nhận hợp lệ tại Transfer Area là giữ vĩnh viễn và không bị thu hồi dù sau đó khối bị Failure hay robot bị Retry. Tuy nhiên mỗi khối chỉ ăn điểm Transfer tối đa 1 lần trong trận, không thể thả lại để tính điểm lần hai. (Rulebook V1.1 · Sec. 8.1 (p. 22) & Sec. 5.1.4 (p. 17)).

### TL-42 · Tính điểm & Hòa (Nâng cao)
**Câu hỏi:** Một đội chỉ đặt toàn Khối Đất trên 2 tháp L1 (không đặt Sky Block) thì có mở được Sanctuary Mandate để ghi điểm Mustika 250đ không?
- **Ý chấm điểm nhanh:**
  - Không — điều kiện mở Sanctuary Mandate (Điều 3.6.1) yêu cầu tối thiểu 2 THÁP HOÀN CHỈNH (đủ Đất 1 + Đất 2 + Sky Block mặt đội mình hướng lên trên).
  - Trong đó ít nhất 1 Tháp Hoàn chỉnh phải nằm ở L1 Shared Area hoặc L2 Shared Area.
  - Vì vậy thiếu Sky Block trên đỉnh thì tháp chỉ ghi điểm khối Đất rời (10đ/20đ), chưa tính là Tháp Hoàn chỉnh.
- **Đáp án chuẩn:** Không. Theo Điều 3.6.1 và định nghĩa Tháp Hoàn chỉnh (Điều 3.5.7), đội bắt buộc phải hoàn thành đủ cấu trúc Đất → Đất → Sky Block (mặt màu mình hướng lên trên) ở ít nhất 2 tháp đứng cùng lúc, trong đó tối thiểu 1 tháp thuộc L1 Shared Area hoặc L2 Shared Area thì mới mở khóa được Sanctuary Mandate. (Rulebook V1.1 · Sec. 3.5.7 (p. 12) & Sec. 3.6.1 (p. 13)).

### TL-43 · Tính điểm & Hòa (Tình huống thực chiến)
**Câu hỏi:** Đúng lúc còi kết thúc 3 phút vang lên, BR vẫn đang chạm nhẹ vào quả Mustika đã đặt trên đỉnh Central Pillar (hoặc đang đỡ Khối Trời trên đỉnh tháp L2). Điểm phần đó tính thế nào?
- **Ý chấm điểm nhanh:**
  - 0 điểm cho vật phẩm vẫn còn bị robot chạm/đỡ (Điều 8.6.1 & 9.2).
  - Tại thời điểm tiếng còi kết thúc trận vang lên, mọi khối hoặc Mustika vẫn đang tiếp xúc với robot (kể cả chạm nhẹ hoặc đang giữ) đều không được tính điểm.
  - Vì vậy robot phải nhả cơ cấu và lùi tách hoàn toàn khỏi vật phẩm trước giây 0:00.
- **Đáp án chuẩn:** Theo Điều 8.6.1 và 9.2, bất kỳ Khối Đất, Khối Trời hay quả Mustika nào vẫn còn bị robot chạm vào tại thời điểm tiếng còi kết thúc 3 phút vang lên đều tính 0 điểm. Do đó ở những giây cuối, BR bắt buộc phải nhả và tách khỏi khối/Mustika hoàn toàn. (Rulebook V1.1 · Sec. 8.6.1 (p. 23) & Sec. 9.2 (p. 24)).

### TL-44 · Kỹ thuật & An toàn (Cơ bản — Nên hỏi trước)
**Câu hỏi:** Builder Robot (BR) được phép khởi động như thế nào theo Điều 11.19, và đội thường dễ trượt kiểm tra kỹ thuật ở các lỗi cân nặng/kích thước nào?
- **Ý chấm điểm nhanh:**
  - Khởi động BR (Điều 11.19): chỉ bằng một thao tác bấm công tắc Start (trên thân BR hoặc thiết bị kích hoạt rời) khi có hiệu lệnh bắt đầu hoặc sau Retry; sau đó cấm mọi can thiệp thủ công.
  - Lỗi cân nặng thường gặp: tổng 60 kg (Điều 11.8) tính gộp CẢ hai robot TR + BR cùng pin dự phòng trên xe, tay cầm và dây cáp dùng trong trận.
  - Lỗi kích thước ban đầu: mỗi xe ≤ 700 × 700 × 700 mm kể cả dây, ống khí, ăng-ten hay phần tay kẹp gập lại.
- **Đáp án chuẩn:** Theo Điều 11.19, BR chỉ được khởi động bằng thao tác bấm công tắc Start khi bắt đầu trận hoặc khi Retry được xác nhận. Khi kiểm tra kỹ thuật (Inspection), đội cần nhớ mức 60 kg là tổng khối lượng của CẢ hai robot kèm tay cầm và dây cáp dùng trong trận, đồng thời kích thước gập gọn ban đầu mỗi xe không được thò chi tiết nào vượt quá khối lập phương 700 mm. (Rulebook V1.1 · Sec. 11.5–11.8 & Sec. 11.19 (p. 26–27)).

### TL-45 · Kỹ thuật & An toàn (Nâng cao)
**Câu hỏi:** Những tình huống phát sinh trên sân chưa được nêu rõ trong Rulebook sẽ do ai quyết định cuối cùng, và đội gửi thắc mắc luật chính thức qua đâu?
- **Ý chấm điểm nhanh:**
  - Mọi tình huống chưa được đề cập rõ trong Rulebook thuộc quyền quyết định cuối cùng của Ban Giám khảo (Judges) và Ban Tổ chức (Điều 13.1).
  - Ban Tổ chức có quyền bổ sung quy định an toàn trong trường hợp cần thiết (Điều 13.2/13.4).
  - Mọi câu hỏi chính thức về luật thi đấu gửi qua website ABU Robocon 2027 để BTC phản hồi và cập nhật vào mục FAQ (Điều 13.3).
- **Đáp án chuẩn:** Theo Mục 13 (Điều 13.1 & 13.3), mọi tình huống chưa quy định cụ thể trong Rulebook sẽ do Ban Giám khảo và Ban Tổ chức đưa ra quyết định cuối cùng tại hiện trường. Trước giải đấu, các câu hỏi chính thức về giải thích luật phải gửi thông qua website chính thức của ABU Robocon 2027 để cập nhật vào mục FAQ chung. (Rulebook V1.1 · Sec. 13.1 & Sec. 13.3 (p. 29)).

## 7. CẬP NHẬT THỰC CHIẾN FAQ VERSION 1.0 (12/2026)

### TL-46. TR có bắt buộc phải leo hết lên mặt phẳng Transfer Area mới được đặt khối hoặc trao tay cho BR không? Chế móc bám thành L1 để nhấc bánh khỏi Ground Area có được không?
- **Mức độ:** Tình huống thực chiến
- **Ý chấm chính:**
  - KHÔNG bắt buộc leo hết lên Transfer Area: Ramp và Stairs không thuộc Ground Area — chỉ cần mọi bánh/điểm chạm của TR đang nằm trên Ramp, Stairs hoặc Transfer Area và 0% chạm sàn Ground Area là hợp lệ.
  - PHÁ SẢN phương án móc/hút thành L1: FAQ 3g cấm tuyệt đối treo bằng móc vào sàn/thành L1, cấm giác hút bám thành bên, cấm nhảy trên không thả khối và cấm ném/phóng.
  - Ranh giới L1: 0% bộ phận của TR được vượt qua mép Transfer Area sang Level 1 (Luật 6.1.1); khi trao tay trực tiếp, BR phải vươn tay sang vùng trời Transfer Area để đón.
- **Đáp án mẫu:** Theo FAQ 3g, TR không cần leo hết lên đỉnh Transfer Area: chỉ cần chạy lên dốc Ramp (hoặc Stairs) sao cho 100% bánh rời hẳn sàn Ground Area là được đặt khối hoặc trao tay cho BR, miễn không bộ phận nào của TR lấn sang Level 1. Ngược lại, mọi cơ cấu móc treo vào sàn/thành L1, giác hút bám thành bên để nhấc thân khỏi Ground Area, hay nhảy lên không trung thả khối đều bị cấm tuyệt đối.
- **Căn cứ luật:** FAQ V1.0 · FAQ-3g; FAQ-3i; FAQ-3j; Rulebook V1.1 · Sec. 3.4.5 & 6.1.1

### TL-47. Khi TR trao quả Mustika cho BR và khi cả 2 cùng giữ 1 khối lúc trao tay, cần thỏa mãn điều kiện nào để không bị lỗi?
- **Mức độ:** Tình huống thực chiến
- **Ý chấm chính:**
  - Trao Mustika (FAQ 3h): bắt buộc có khoảnh khắc CẢ TR và BR cùng chạm vào quả Mustika đồng thời; cấm thả rơi vào phễu hứng hay ném sang BR.
  - Vị trí trao (FAQ 3j): 1 robot có thể đứng ngoài Transfer Area miễn khối và phần tiếp xúc nằm trong Transfer Area (và TR không chạm Ground Area).
  - Giới hạn mang (FAQ 4c): lúc cả TR và BR cùng cầm 1 khối thì khối đó tính vào giới hạn mang của TR; khi TR nhả hẳn mới tính cho BR.
- **Đáp án mẫu:** Theo FAQ 3h, khi trao Mustika bắt buộc phải có khoảnh khắc cả TR và BR cùng chạm vào bóng đồng thời (cấm thả rơi hoặc ném). Theo FAQ 4c, trong lúc cả hai robot cùng giữ 1 khối, khối đó tính vào giới hạn mang của TR và chỉ chuyển sang tính cho BR khi TR đã nhả hẳn.
- **Căn cứ luật:** FAQ V1.0 · FAQ-3h; FAQ-3j; FAQ-4c

### TL-48. Thế nào mới được tính là "hiện diện vật lý trên Level 2"? Nếu BR chưa hiện diện trên L2 mà đặt Earth Block hoặc Sky Block thì phạt khác nhau ra sao?
- **Mức độ:** Tình huống thực chiến
- **Ý chấm chính:**
  - Hiện diện vật lý trên L2 (FAQ 3l): MỌI bộ phận tiếp xúc sân của BR phải chạm mặt sàn L2 — không chạm L1 và không chạm thành đứng 300mm của L2. Tay/phần trên được phép nhô ra vùng trời L1 của chính đội mình.
  - KHÔNG tính là hiện diện trên L2: đứng L1 vươn tay lên (FAQ 3o), treo mép/móc lên L2, chạm thành đứng, hoặc đang nhảy trên không (FAQ 3l). Áp dụng cho cả đặt khối lẫn lật Sky Block ở L2.
  - Hình phạt (FAQ 3m): đặt Sky Block → Forced Retry + hủy khối; đặt Earth Block → lỗi Failure + gỡ bỏ khối khỏi sân.
- **Đáp án mẫu:** Theo FAQ 3l–3o, BR chỉ được tính là hiện diện vật lý trên Level 2 khi toàn bộ điểm tiếp xúc sân của BR nằm trên mặt sàn L2 (không chạm L1, không chạm thành đứng 300mm, không bám mép hay nhảy), trong khi tay máy/khung phía trên cao ĐƯỢC PHÉP vươn ra vùng trời L1 của chính đội mình. Nếu vi phạm: đặt Sky Block bị Forced Retry + hủy khối, còn đặt Earth Block bị Failure + gỡ khối.
- **Căn cứ luật:** FAQ V1.0 · FAQ-3l; FAQ-3m; FAQ-3n; FAQ-3o; Rulebook V1.1 · Sec. 3.5.4

### TL-49. Luật Ưu tiên vào trước (Priority) áp dụng ở những khu vực nào trên sân và KHÔNG áp dụng ở đâu? Nếu 2 BR vào cùng lúc không phân định được thì xử lý sao?
- **Mức độ:** Tình huống thực chiến
- **Ý chấm chính:**
  - CÓ ưu tiên vào trước (FAQ 6e): toàn bộ mỗi ô L1 Shared Area (1000×750 mm) và từng Building Spot trên L2 — tính từ lúc BR hoặc khối BR cầm vào khu/vùng trời cho đến khi rời hoàn toàn.
  - Đối phương xâm nhập khu đang có ưu tiên → Forced Retry. Nếu trọng tài không xác định được ai vào trước → CẢ HAI BR đều bị Forced Retry.
  - KHÔNG có ưu tiên (FAQ 6d, 6e): Central Pillar (trụ giữa L2), Ground Shared Area và vùng quanh Mustika Pillar (2 đội vào cùng lúc được, nhưng cấm chạm vật đối phương đang cầm).
- **Đáp án mẫu:** Theo FAQ 6d & 6e, quyền ưu tiên vào trước chỉ áp dụng cho toàn bộ mỗi ô L1 Shared Area và từng Building Spot trên L2 (tính cả BR, khối đang cầm và vùng trời). Đối phương xâm nhập bị Forced Retry; nếu không rõ ai vào trước thì cả 2 BR đều bị Forced Retry. Riêng Central Pillar và Ground Shared Area không có luật ưu tiên.
- **Căn cứ luật:** FAQ V1.0 · FAQ-6d; FAQ-6e; Rulebook V1.1 · Sec. 6.5

### TL-50. Nếu BR hoặc TR của ta bị đối phương phạm luật ưu tiên/cản trở làm rơi khối đang cầm, khối đó có bị hủy hoặc tính Failure không?
- **Mức độ:** Tình huống thực chiến
- **Ý chấm chính:**
  - KHÔNG bị hủy và KHÔNG tính Failure; robot đối phương bị Forced Retry (FAQ 6f, 6g).
  - Với BR đang định đặt khối lên Building Spot: trọng tài/trợ lý đặt hộ khối đúng vị trí và TÍNH ĐIỂM cho đội bị hại.
  - Với khối chưa đặt được (hoặc rơi ngoài Building Spot ở L2 / khối của TR ở Ground Shared): đội viên được NẠP LẠI khối lên robot ngay tại vị trí hiện tại khi robot dừng/Freeze theo lệnh trọng tài.
- **Đáp án mẫu:** Theo FAQ 6f & 6g, khối rơi do lỗi ưu tiên hoặc vi phạm của đối phương không bị hủy và không tính Failure (đối phương nhận Forced Retry). Trọng tài sẽ đặt hộ và tính điểm các khối BR đang chuẩn bị đặt lên Building Spot; các khối còn lại (của BR hoặc TR) được đội viên nạp lại trực tiếp lên robot tại chỗ khi robot dừng/Freeze theo hiệu lệnh trọng tài.
- **Căn cứ luật:** FAQ V1.0 · FAQ-6f; FAQ-6g; Rulebook V1.1 · Sec. 6.5

### TL-51. Khi đặt tháp 3 tầng lên Building Spot 500×500 mm, các khối có bắt buộc phải vuông góc và nằm gọn 100% trong ô xanh cả 3 tầng không?
- **Mức độ:** Tình huống thực chiến
- **Ý chấm chính:**
  - Earth Block đáy (tầng 1): bắt buộc nằm phẳng và nằm 100% BÊN TRONG Building Spot 500×500 mm, nhưng xoay chéo góc bất kỳ đều hợp lệ (FAQ 3q, 8b).
  - Earth Block giữa (tầng 2) và Sky Block (tầng 3): chỉ cần nằm phẳng trên khối dưới hợp lệ và ĐƯỢC PHÉP NHÔ RA NGOÀI biên Building Spot (FAQ 8b).
  - BR được đặt 2 khối cùng lúc (FAQ 3k) miễn giữ đúng thứ tự và giới hạn mang; khối đặt trên khối không hợp lệ không có điểm.
- **Đáp án mẫu:** Không cần cả 3 tầng nằm trong ô và không cần vuông góc. Theo FAQ 3q & 8b, chỉ Earth Block đáy phải nằm phẳng và gọn 100% trong Building Spot (xoay góc tùy ý). Earth Block tầng 2 và Sky Block tầng 3 chỉ cần nằm phẳng trên khối dưới hợp lệ và được phép nhô ra ngoài viền Building Spot.
- **Căn cứ luật:** FAQ V1.0 · FAQ-3k; FAQ-3q; FAQ-8b; Rulebook V1.1 · Sec. 8.2

### TL-52. Trong tình huống lật Sky Block đối phương, BR được rút khối vào trong thân xe xoay không? Và chuyện gì xảy ra nếu đặt nhầm thêm 1 Sky Block thành tầng 4?
- **Mức độ:** Tình huống thực chiến
- **Ý chấm chính:**
  - Rút vào thân để xoay (FAQ 3s): ĐƯỢC PHÉP đưa Sky Block vào trong thân BR để xoay lật, nhưng bắt buộc trả lại đúng tháp cũ; CẤM giữ giấu trong thân hay đặt sang tháp khác; CẤM nhấc Sky Block đang ngửa màu đội mình.
  - Đặt thêm Sky Block tầng 4 lên Tháp hoàn chỉnh (FAQ 6c): robot đặt bị Forced Retry + hủy khối tầng 4; Sky Block tầng 3 VẪN GIỮ NGUYÊN ĐIỂM (bất kể đội nào đặt tầng 4).
- **Đáp án mẫu:** Theo FAQ 3s, BR được đưa Sky Block đối phương vào trong thân để xoay lật rồi đặt lại đúng tháp đó (cấm giấu trong thân, cấm đổi tháp, cấm nhấc khối đang ngửa màu mình). Theo FAQ 6c, nếu đặt nhầm thêm Sky Block tầng 4 lên tháp hoàn chỉnh, robot đặt bị Forced Retry và khối tầng 4 bị hủy, nhưng Sky Block tầng 3 vẫn giữ nguyên điểm.
- **Căn cứ luật:** FAQ V1.0 · FAQ-3s; FAQ-6c; Rulebook V1.1 · Sec. 3.5.8 & 6.3

### TL-53. Phân biệt chính xác khi nào BR xâm phạm vùng trời bị phạt (FAQ 3b, 6a, 6b) và khi nào BR mới được phép chạm khối ở Transfer Area?
- **Mức độ:** Tình huống thực chiến
- **Ý chấm chính:**
  - Sau khi BR đã vào hoàn toàn Transfer Area hoặc L1, bất kỳ bộ phận nào của BR quay lại vùng trời Ground Area / Ramp / Stairs đều VI PHẠM (ngoại lệ duy nhất: lúc đang restart từ L1 Retry Zone — FAQ 5a). Riêng khối BR cầm nhô ra vùng trời Ground không tự thành lỗi (FAQ 6a).
  - BR đang nằm hoàn toàn trên L2 mà bất kỳ bộ phận nào nhô sang vùng trời L1 của ĐỐI PHƯƠNG → VI PHẠM Luật 6.1.2 (FAQ 6b).
  - BR chỉ được chạm khối trong Transfer Area SAU KHI đã ít nhất 1 lần nằm hoàn toàn trong Transfer Area hoặc L1 (áp dụng cả sau restart từ Start/Retry Zone — FAQ 3b).
- **Đáp án mẫu:** Theo FAQ 3b, 6a & 6b: (1) BR phải vào hoàn toàn Transfer Area hoặc L1 ít nhất 1 lần rồi mới được chạm khối ở Transfer Area; (2) sau đó cấm bất kỳ bộ phận nào của BR lùi vào vùng trời Ground/Ramp/Stairs (trừ lúc restart từ L1 Retry Zone); (3) khi đứng trên L2 cấm nhô bộ phận sang vùng trời L1 đối phương.
- **Căn cứ luật:** FAQ V1.0 · FAQ-3b; FAQ-6a; FAQ-6b; Rulebook V1.1 · Sec. 3.2.2 & 6.1.2

### TL-54. Khi BR chạm vào tháp đang đứng, trường hợp nào bị tính lỗi Bảo vệ Tháp (Collapse) và trường hợp nào KHÔNG bị phạt?
- **Mức độ:** Tình huống thực chiến
- **Ý chấm chính:**
  - KHÔNG phạt (FAQ 6i, 6j): đi vào vùng trời trên ô trống, không chạm tháp, hoặc chạm nhẹ làm tháp xê dịch nhưng Earth Block đáy vẫn nằm phẳng trong Building Spot.
  - BỊ PHẠT Forced Retry + Khôi phục tháp (FAQ 6j): làm Earth Block (đối phương hoặc của mình) chạm sàn ngoài Building Spot hoặc không còn nằm phẳng; cầm Earth Block đối phương; cầm Earth Block mình khi đã có Sky Block/khối đối phương đè lên; nhấc Sky Block đang ngửa màu mình hoặc đặt Sky Block sang tháp khác.
- **Đáp án mẫu:** Theo FAQ 6i & 6j, chạm nhẹ hoặc làm tháp xê dịch trong khi Earth Block đáy vẫn nằm phẳng trong Building Spot không bị tính lỗi. Bảo vệ Tháp (Forced Retry + khôi phục) chỉ kích hoạt khi làm khối rơi chạm sàn ngoài ô, không còn nằm phẳng, cầm khối đối phương, cầm khối đáy của mình đã có tầng khác đè lên, hoặc thao tác sai với Sky Block.
- **Căn cứ luật:** FAQ V1.0 · FAQ-6i; FAQ-6j; Rulebook V1.1 · Sec. 6.6

### TL-55. Khi đối phương đã an vị Mustika trước trong lúc TR của ta vẫn đang cầm 1 quả Mustika khác, TR có được vứt quả đó đi hoặc lấy thêm khối không? Và TR có được đứng chờ sẵn cạnh Mustika Pillar trước Sanctuary Mandate không?
- **Mức độ:** Tình huống thực chiến
- **Ý chấm chính:**
  - Mustika vô hiệu vẫn áp luật như Mustika thường (FAQ 3u): robot đang giữ nó CẤM mang thêm khối, đánh rơi vẫn bị Forced Retry. Muốn bỏ đi bắt buộc phải xin Retry để đội viên giao lại cho trọng tài.
  - Cấm đứng chờ (FAQ 3t, 6h): TR chỉ được vào vùng 1000×1000 mm quanh Mustika Pillar SAU KHI đội đạt Sanctuary Mandate và không đang cầm Mustika; trước đó cấm đứng chờ trong vùng này.
- **Đáp án mẫu:** Theo FAQ 3u, Mustika đã vô hiệu vẫn bị xử như Mustika thường: không được mang thêm khối, làm rơi vẫn bị Forced Retry; muốn bỏ phải xin Retry để đội viên giao trọng tài. Đồng thời theo FAQ 3t & 6h, TR không được đứng chờ trong vùng 1000×1000 mm quanh Mustika Pillar trước khi đội hoàn thành Sanctuary Mandate.
- **Căn cứ luật:** FAQ V1.0 · FAQ-3t; FAQ-3u; FAQ-6h; Rulebook V1.1 · Sec. 3.6.6–3.6.8

### TL-56. Khi Restart sau Retry/Forced Retry, quy định vị trí trong Retry Zone, chọn ô và giữ khối khác gì so với lúc Setup đầu trận?
- **Mức độ:** Tình huống thực chiến
- **Ý chấm chính:**
  - Vị trí (FAQ 5a): khác với Setup (lọt gọn 100% hình chiếu đứng), khi Restart sau Retry chỉ cần MỌI BỘ PHẬN CHẠM SÀN nằm trong Retry Zone (tay máy/khung phía trên cao ĐƯỢC PHÉP vươn ra ngoài ô).
  - Chọn ô (FAQ 5d): robot được dùng bất kỳ 1 trong 2 Start/Retry Zone còn trống (không bắt buộc về lại ô xuất phát ban đầu).
  - Giữ khối (FAQ 5e): đội được chọn giữ lại khối đang cầm (trong giới hạn mang, trừ khối vô hiệu) và được cố định lại; khối nào không giữ (Earth/Sky) sẽ bị HỦY. Mustika luôn bị thu hồi & nạp lại trụ (FAQ 5b).
- **Đáp án mẫu:** Theo FAQ 5a, 5d & 5e: khi Restart sau Retry/Forced Retry, chỉ các bộ phận chạm sàn cần nằm trong Retry Zone (tay máy/khung phía trên cao ĐƯỢC PHÉP vươn ra ngoài ô), và robot được chọn 1 trong 2 Start/Retry Zone còn trống. Đội được chọn giữ khối đang cầm và cố định lại trên xe; khối không giữ bị hủy, còn Mustika luôn bị thu hồi và nạp lại trụ.
- **Căn cứ luật:** FAQ V1.0 · FAQ-5a; FAQ-5b; FAQ-5d; FAQ-5e; Rulebook V1.1 · Sec. 5.3

### TL-57. Trong trận đấu TR có được xếp chồng Earth Block cao 3 tầng trong Storage Area và xếp chồng khối trong Transfer Area không?
- **Mức độ:** Tình huống thực chiến
- **Ý chấm chính:**
  - Storage Area (FAQ 4a, 5c): giới hạn ≤ 2 tầng chỉ áp dụng trong 1 phút Setup (được xếp lệch). Khi trận đấu đã bắt đầu, TR ĐƯỢC PHÉP xếp chồng Earth Block cao ≥ 3 tầng bên trong Storage Area (nhưng rơi chạm sàn ngoài Storage vẫn là Failure).
  - Transfer Area (FAQ 8a): TR ĐƯỢC PHÉP xếp chồng khối lên khối khác trong Transfer Area, miễn TR đã nhả ra và khối nằm gọn trong biên thẳng đứng của Transfer Area.
- **Đáp án mẫu:** Cả hai đều ĐƯỢC PHÉP. Theo FAQ 5c, giới hạn 2 tầng ở Storage Area chỉ áp dụng lúc Setup — trong trận TR được xếp ≥ 3 tầng bên trong Storage Area. Theo FAQ 8a, TR cũng được xếp chồng khối trong Transfer Area miễn đã nhả và khối nằm gọn trong biên thẳng đứng của Transfer Area.
- **Căn cứ luật:** FAQ V1.0 · FAQ-4a; FAQ-5c; FAQ-8a

### TL-58. BR có được gửi trạng thái/telemetry (pin, tọa độ, số khối) về tay cầm TR hoặc PC trong trận không? Và có được cắm laptop vào BR lúc Setup/Retry không?
- **Mức độ:** Tình huống thực chiến
- **Ý chấm chính:**
  - Gửi trạng thái trong trận (FAQ 11e): CẤM TUYỆT ĐỐI — BR không được gửi trạng thái về tay cầm TR, PC hay đội viên trong trận (tránh đội viên truyền tin gián tiếp cho TR). Radio chỉ dùng cho 3 việc: lái tay TR, nút Start BR, Freeze/Resume.
  - Cắm laptop lúc Setup/Retry (FAQ 11c): ĐƯỢC PHÉP — đội viên được cắm laptop/thiết bị ngoài vào BR trong lúc Setup hoặc Retry/Forced Retry để chỉnh tham số, cập nhật code (bắt buộc rút ra trước khi robot chạy).
- **Đáp án mẫu:** Theo FAQ 11e, nghiêm cấm BR gửi trạng thái/telemetry về tay cầm TR, PC hay đội viên trong trận vì có thể bị truyền tin gián tiếp sang TR. Tuy nhiên theo FAQ 11c, đội viên được phép cắm laptop vào BR trong thời gian Setup và khi Retry/Forced Retry để chỉnh tham số hoặc nạp lại phần mềm, miễn rút ra trước khi robot khởi động lại.
- **Căn cứ luật:** FAQ V1.0 · FAQ-11c; FAQ-11e; Rulebook V1.1 · Sec. 11.8, 11.9 & 11.11

### TL-59. Quy định mới trong FAQ V1.0 về tay cầm có dây TR, Wi-Fi HaLow (802.11ah), cân nặng 60 kg (Freeze/AP) và khung bảo vệ (bumper) như thế nào?
- **Mức độ:** Cơ bản — Nên hỏi trước
- **Ý chấm chính:**
  - Tay cầm có dây TR (FAQ 11a): CẤM.
  - Wi-Fi HaLow IEEE 802.11ah (FAQ 11d): ĐƯỢC PHÉP (thuộc họ 802.11, tuân thủ quy định tần số Indonesia).
  - Cân nặng 60 kg (FAQ 11b): Thiết bị Freeze/Resume và Access Point chỉ dùng lúc setup/retry (không gắn trên xe) KHÔNG tính vào 60 kg; AP dùng điều khiển TR trong trận CÓ tính; đội viên được đeo AP trên lưng (đứng đúng khu).
  - Bumper (FAQ 11f): KHÔNG bắt buộc lắp khung bảo vệ (nhưng vẫn phải tuân thủ an toàn Mục 12).
- **Đáp án mẫu:** Theo FAQ 11a, 11b, 11d & 11f: cấm tay cầm có dây cho TR; Wi-Fi HaLow (802.11ah) được phép dùng; bộ Freeze/Resume và AP chỉ dùng lúc setup/retry không tính vào giới hạn 60 kg (AP dùng trong trận cho TR có tính, đội viên được đeo AP trên lưng); và không bắt buộc lắp khung bảo vệ (bumper) trên robot.
- **Căn cứ luật:** FAQ V1.0 · FAQ-11a; FAQ-11b; FAQ-11d; FAQ-11f

### TL-60. Khối bị vướng vào thân xe (không nằm trên tay kẹp) có tính vào giới hạn mang không? Và robot có được nhô tay ra ngoài biên sân trên không không?
- **Mức độ:** Tình huống thực chiến
- **Ý chấm chính:**
  - Khối vướng vào thân xe (FAQ 3e, 3f): CÓ tính là đang cầm (held) và tính vào giới hạn mang miễn khối đó chỉ chạm robot (không chạm sân) — dễ dính lỗi quá tải Luật 6.4 nếu không để ý.
  - Nhô ra ngoài biên sân trên không (FAQ 4b): ĐƯỢC PHÉP miễn không chạm bất kỳ vật gì hoặc người ngoài sân và không gây mất an toàn/cản trở đối phương (nếu chạm → Forced Retry + hủy vật phẩm bị chạm).
- **Đáp án mẫu:** Theo FAQ 3e & 3f, bất kỳ khối nào chỉ chạm robot (không chạm sân), kể cả bị vướng hoặc kẹt vào thân xe ngoài cơ cấu gắp, đều tính là đang cầm và cộng vào giới hạn mang. Theo FAQ 4b, robot được nhô trên không ra ngoài Game Field Boundary miễn không chạm vật/người ngoài sân (chạm sẽ bị Forced Retry và hủy vật phẩm liên quan).
- **Căn cứ luật:** FAQ V1.0 · FAQ-3e; FAQ-3f; FAQ-4b; Rulebook V1.1 · Sec. 6.4

