# HÀNG ĐỢI 6 LÔ CÔNG VIỆC GIAO CHO ĐỘI NGŨ AGENT (EXECUTION QUEUE)

## HƯỚNG DẪN VẬN HÀNH NHANH CHO NGƯỜI DÙNG
1. Đưa 3 file `01_PIANO_MASTER_SPEC.md`, `02_AGENT_ORCHESTRATOR_PROMPT.md`, và `03_OUTPUT_SCHEMA_AND_QA_RUBRIC.md` vào thư mục dự án (hoặc đính kèm làm Context/Knowledge cho hệ thống Agent của bạn).
2. Chọn định dạng mong muốn (`MARKDOWN` hoặc `JSON`) ở đầu mỗi lệnh dưới đây.
3. Gửi lần lượt từng **Batch (từ Batch 1 đến Batch 6)** để tránh tình trạng AI bị cắt cụt nội dung do giới hạn độ dài đầu ra. Sau khi kiểm tra dấu `APPROVED` của Agent 4 ở Batch trước thì mới chạy tiếp Batch sau.

---

### BATCH 1: GIAI ĐOẠN 0 — KHỞI ĐỘNG & HÌNH THỂ (`M01`–`M03`) + BÀI TEST XẾP LỚP
```text
[LỆNH CHẠY BATCH 1]
Hãy đọc toàn bộ 3 file cấu hình: `01_PIANO_MASTER_SPEC.md`, `02_AGENT_ORCHESTRATOR_PROMPT.md`, và `03_OUTPUT_SCHEMA_AND_QA_RUBRIC.md`.
- Định dạng đầu ra (`OUTPUT_FORMAT`): [Điền: MARKDOWN hoặc JSON]
- Nhiệm vụ:
  1. Đóng gói bản hoàn chỉnh Bài Kiểm tra Xếp lớp Đầu vào (Diagnostic Placement Test) thành phiếu tự kiểm tra chi tiết cho người dùng mới.
  2. Chạy đầy đủ dây chuyền 5 Agent (kèm vòng lặp QA 10 tiêu chí) để sản xuất trọn vẹn Giai đoạn 0 gồm 3 Module: `M01`, `M02`, `M03` và Phiếu chấm Cổng kiểm duyệt `GATE_0`.
- Lưu ý: Viết cực kỳ dễ hiểu cho người mới hoàn toàn chưa từng chạm vào phím đàn. Không viết tắt bất kỳ ngày tập nào.
```

---

### BATCH 2: GIAI ĐOẠN 1 — ĐỘC LẬP 2 TAY & CẢM XÚC ĐẦU TIÊN (`M04`–`M07`)
```text
[LỆNH CHẠY BATCH 2]
Dựa trên bộ 3 file cấu hình lõi và tiếp nối phong cách đã duyệt từ Batch 1:
- Định dạng đầu ra (`OUTPUT_FORMAT`): [Điền: MARKDOWN hoặc JSON]
- Nhiệm vụ: Chạy đầy đủ dây chuyền 5 Agent để sản xuất trọn vẹn Giai đoạn 1 gồm 4 Module: `M04`, `M05`, `M06`, `M07` và Phiếu chấm Cổng kiểm duyệt `GATE_1`.
- Trọng tâm kiểm duyệt của Agent 4: Kiểm tra thật kỹ hướng dẫn kỹ thuật luồn ngón cái (không vặn cổ tay) ở `M04`, kỹ thuật đạp pedal trễ (syncopated pedaling) ở `M06`, và mổ xẻ chi tiết hai bài thi *Minuet in G Major BWV Anh. 114* và *Burgmüller Arabesque Op. 100 No. 2*.
```

---

### BATCH 3: GIAI ĐOẠN 2 — TRUNG CẤP SƠ KHỞI (`M08`–`M11`)
```text
[LỆNH CHẠY BATCH 3]
Dựa trên bộ 3 file cấu hình lõi:
- Định dạng đầu ra (`OUTPUT_FORMAT`): [Điền: MARKDOWN hoặc JSON]
- Nhiệm vụ: Chạy đầy đủ dây chuyền 5 Agent để sản xuất trọn vẹn Giai đoạn 2 gồm 4 Module: `M08`, `M09`, `M10`, `M11` và Phiếu chấm Cổng kiểm duyệt `GATE_2`.
- Trọng tâm kiểm duyệt của Agent 4:
  1. Ở `M08` (*Hanon 1–10*), bắt buộc phải tích hợp Luật Xoay Cẳng tay và cảnh báo chống viêm gân.
  2. Ở `M09` (*Bach Two-Part Inventions*), phải có bài tập tập tách bè và hát một bè trong khi đánh bè còn lại.
  3. Ở `M11`, phải xây dựng giáo án chuyển đổi mượt từ tư duy cổ điển sang đệm hát từ Lead sheet thực tế.
```

---

### BATCH 4: GIAI ĐOẠN 3 — TRUNG CẤP NÂNG CAO & PHÂN NHÁNH 70/30 (`M12`–`M15`)
```text
[LỆNH CHẠY BATCH 4]
Dựa trên bộ 3 file cấu hình lõi:
- Định dạng đầu ra (`OUTPUT_FORMAT`): [Điền: MARKDOWN hoặc JSON]
- Nhiệm vụ: Chạy đầy đủ dây chuyền 5 Agent để sản xuất trọn vẹn Giai đoạn 3 gồm:
  - Lõi chung (70%): `M12`, `M13`, `M15`.
  - Nhánh tự chọn Cổ điển (30%): `M14A`.
  - Nhánh tự chọn Hiện đại/Jazz (30%): `M14B`.
  - Phiếu chấm Cổng kiểm duyệt `GATE_3` (tách riêng tiêu chí cho Nhánh A và Nhánh B).
- Trọng tâm kiểm duyệt của Agent 4: Đảm bảo hướng dẫn thực hành rõ ràng cho đa tiết tấu 3:2 ở `M13`, kỹ thuật tách giọng (voicing) & nửa pedal ở `M14A`, và cách bấm *rootless voicings* trên vòng II–V–I ở `M14B`.
```

---

### BATCH 5: GIAI ĐOẠN 4 — NÂNG CAO & NGHỆ THUẬT BIỂU DIỄN (`M16`–`M19`)
```text
[LỆNH CHẠY BATCH 5]
Dựa trên bộ 3 file cấu hình lõi:
- Định dạng đầu ra (`OUTPUT_FORMAT`): [Điền: MARKDOWN hoặc JSON]
- Nhiệm vụ: Chạy đầy đủ dây chuyền 5 Agent để sản xuất trọn vẹn Giai đoạn 4 gồm 4 Module: `M16`, `M17`, `M18`, `M19` và Phiếu chấm Cổng kiểm duyệt `GATE_4`.
- Trọng tâm kiểm duyệt của Agent 4: Tập trung vào độ sâu kỹ thuật biểu diễn bậc cao (quãng 8 cổ tay, quãng 3 đôi không gây chấn thương ở `M16`; phương pháp quản lý sức bền cho *Beethoven Sonata* ở `M17`; kịch bản diễn thử giả lập sân khấu và bảng tự chấm thu âm ở `M19`).
```

---

### BATCH 6: GIAI ĐOẠN 5 — CHUYÊN NGHIỆP (`M20`–`M24`) & BỘ CÔNG CỤ THEO DÕI TỔNG
```text
[LỆNH CHẠY BATCH 6]
Dựa trên bộ 3 file cấu hình lõi:
- Định dạng đầu ra (`OUTPUT_FORMAT`): [Điền: MARKDOWN hoặc JSON]
- Nhiệm vụ:
  1. Chạy đầy đủ dây chuyền 5 Agent để sản xuất trọn vẹn Giai đoạn 5 gồm 5 Module: `M20`, `M21`, `M22`, `M23`, `M24` và Phiếu chấm Cổng kiểm duyệt `GATE_5`.
  2. Xuất thêm tệp tổng hợp **Master Progress Tracker & Spaced Repetition Vault** (bảng theo dõi tiến độ toàn trình 24 Module + bảng quản lý chu kỳ ôn bài cũ Ngày 1 -> 3 -> 7 -> 14 -> 30) tương thích với `OUTPUT_FORMAT` đã chọn.
```
