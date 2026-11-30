# KHUÔN MẪU ĐẦU RA CHUẨN & BỘ TIÊU CHÍ KIỂM ĐỊNH QA

Tài liệu này quy định định dạng bắt buộc cho **Agent 5 (Packager)** và bảng chấm lỗi bắt buộc cho **Agent 4 (QA Auditor)**.

---

## PHẦN 1: KHUÔN MẪU ĐẦU RA DẠNG MARKDOWN (`OUTPUT_FORMAT = MARKDOWN`)

Mỗi Module (`M01` đến `M24`) khi xuất ra file Markdown hoặc dán vào Notion BẮT BUỘC tuân theo đúng cấu trúc cây sau:

```markdown
# [MÃ MODULE]: [TÊN MODULE]
> **Giai đoạn:** [Tên Giai đoạn] | **Cấp độ tương đương:** [ABRSM/RCM] | **Thời lượng dự kiến:** [Số tuần]
> **Tài liệu chuẩn cần mở:** [Liệt kê chính xác tên sách, số bài/Opus theo Spec]

## 1. MỤC TIÊU ĐẦU RA (LEARNING OUTCOMES)
- [ ] Kỹ thuật (`TECH`): ...
- [ ] Thị tấu (`READ`): ...
- [ ] Nhạc lý (`THEORY`): ...
- [ ] Cảm âm (`EAR`): ...
- [ ] Tác phẩm (`REP`): ...

## 2. GIÁO ÁN CHUYÊN MÔN (AGENT 1 & AGENT 3)
### 2.1. Kỹ thuật Cơ học & Phòng tránh chấn thương
- Mô tả thao tác cơ thể chi tiết (nhúng Luật Trọng lượng / Xoay cẳng tay).
- **Cảnh báo an toàn:** ...

### 2.2. Nhạc lý Ứng dụng trên Phím đàn
- **Khái niệm cốt lõi:** [Giải thích đời thường]
- **Tại sao cần học:** [Lý do thực tế]
- **Thực hành 5 phút trên đàn:** [Hướng dẫn bấm phím từng bước]

### 2.3. Bài tập Cảm âm & Tiết tấu (Kèm đáp án tự chấm)
- Bài tập 1 (Tiết tấu): ...
- Bài tập 2 (Nghe nhận diện): ...
- **Đáp án & Cách tự chấm:** ...

### 2.4. Mổ xẻ Tác phẩm Chỉ định (Repertoire Breakdown)
- **Tác phẩm:** [Tên đầy đủ + Opus/BWV]
- **Sơ đồ chia cụm (Reverse Chunking):** Chia rõ Cụm 1 (ô ...), Cụm 2 (ô ...), thứ tự tập ưu tiên.
- **Điểm nghẽn dễ sai & Cách gỡ lỗi:** Chỉ rõ tối thiểu 2–3 vị trí khó trong bài.

## 3. LỊCH TẬP THỰC CHIẾN HÀNG NGÀY (AGENT 2)
*(Trình bày chi tiết Ngày 1 đến Ngày 7 cho khung 60 phút, kèm bảng rút gọn/mở rộng cho khung 30 phút và 90 phút)*
- **Ngày 1:**
  - [10p] Khởi động & Kỹ thuật: ... (Metronome: $X \rightarrow Y\text{ BPM}$, Luật 3x)
  - [10p] Thị tấu: ...
  - [25p] Mổ xẻ tác phẩm chính: ...
  - [10p] Nhạc lý & Cảm âm: ...
  - [5p] Bảo trì bài cũ (Spaced Repetition): ...
- *(Viết đầy đủ đến Ngày 7 — không viết tắt)*
- **Checklist 30 giây kiểm tra tư thế mỗi buổi tập:**
  - [ ] Vai thả lỏng, không nhún lên khi gặp đoạn khó.
  - [ ] Cổ tay mềm dẻo, không gãy gập hoặc khóa cứng.
  - [ ] Ngón tay cong tự nhiên, đầu ngón chạm phím chắc chắn.

## 4. PHIẾU TỰ CHẤM QUA MODULE (SELF-ASSESSMENT)
| Tiêu chí đo lường | Ngưỡng đạt chuẩn | Tự chấm (Đạt / Chưa) |
| :--- | :--- | :---: |
| Tốc độ & Độ đều nhịp | Đạt mục tiêu BPM với $\le 2$ lỗi | [ ] |
| Tư thế & Độ thả lỏng | Video 30s không có dấu hiệu gồng cứng | [ ] |
| Nhạc lý & Cảm âm | Đúng $\ge 80\%$ bài tự kiểm tra | [ ] |

## 5. BÁO CÁO KIỂM ĐỊNH QA (AGENT 4)
- **Trạng thái:** `APPROVED` (10/10 tiêu chí)
- **Các điểm đã rà soát & hiệu chỉnh:** [Tóm tắt ngắn gọn]
```

---

## PHẦN 2: KHUÔN MẪU ĐẦU RA DẠNG JSON (`OUTPUT_FORMAT = JSON`)

Nếu người dùng chọn `OUTPUT_FORMAT = JSON` để nạp trực tiếp vào cơ sở dữ liệu hoặc Web App học piano, Agent 5 xuất dữ liệu theo đúng lược đồ sau:

```json
{
  "module_id": "M01",
  "stage_id": "STAGE_0",
  "title": "Tư thế, Bàn phím & Nhịp phách căn bản",
  "abrsm_equivalent": "Pre-Grade 1",
  "estimated_weeks": 2,
  "canonical_sources": [
    {
      "book_title": "Faber Adult Piano Adventures Book 1",
      "section": "Unit 1-3"
    }
  ],
  "pillar_weights": {
    "tech": 30,
    "read": 25,
    "theory": 15,
    "ear": 15,
    "rep": 15
  },
  "biomechanics_protocol": {
    "laws_applied": ["Arm Weight"],
    "safety_warning": "Nghỉ 2 phút nếu thấy mỏi vai hoặc căng cổ tay.",
    "posture_checklist": [
      "Cẳng tay song song mặt phím",
      "Vai thả lỏng tự nhiên"
    ]
  },
  "theory_and_ear": {
    "concept_plain_vietnamese": "...",
    "why_it_matters": "...",
    "keyboard_drill_5min": "...",
    "ear_training_drills": [
      {
        "drill_name": "...",
        "instructions": "...",
        "self_check_answer": "..."
      }
    ]
  },
  "repertoire_breakdown": [
    {
      "piece_name": "...",
      "chunks": [
        {
          "chunk_id": "C1",
          "measures": "1-4",
          "practice_order": 2,
          "bpm_start": 60,
          "bpm_target": 76,
          "common_traps_and_fixes": "..."
        }
      ]
    }
  ],
  "daily_practice_schedule": {
    "plan_60_min": [
      {
        "day": 1,
        "blocks": [
          { "pillar": "TECH", "minutes": 10, "task": "...", "bpm_range": "60-72" },
          { "pillar": "READ", "minutes": 10, "task": "..." },
          { "pillar": "REP", "minutes": 25, "task": "..." },
          { "pillar": "THEORY_EAR", "minutes": 10, "task": "..." },
          { "pillar": "REVIEW", "minutes": 5, "task": "..." }
        ]
      }
    ],
    "plan_30_min_adaptation": "...",
    "plan_90_min_adaptation": "..."
  },
  "mastery_gate_criteria": [
    {
      "metric": "BPM & Accuracy",
      "threshold": "76 BPM, <= 2 errors"
    }
  ],
  "qa_audit": {
    "status": "APPROVED",
    "score": "10/10",
    "notes": "..."
  }
}
```

---

## PHẦN 3: BẢNG TIÊU CHÍ KIỂM ĐỊNH 10 ĐIỂM (DÀNH CHO AGENT 4 — QA AUDITOR)

Agent 4 BẮT BUỘC chấm đủ 10 tiêu chí sau trước khi cấp dấu `APPROVED`. Chỉ cần **1 tiêu chí bị `FAIL`** là phải đẩy ngược lại để sửa:

| STT | Tiêu chí kiểm định | Yêu cầu bắt buộc để đạt `PASS` |
| :---: | :--- | :--- |
| 1 | **Khớp Đặc tả Lõi** | Đúng mã Module (`M01`–`M24`), đúng mục tiêu và không tự ý đổi cấu trúc giai đoạn. |
| 2 | **Chính xác Nguồn tài liệu** | 100% tên sách, tác giả, số Opus/BWV khớp với `01_PIANO_MASTER_SPEC.md`, không bịa link tải. |
| 3 | **Không nhảy cóc độ khó** | Không đưa tác phẩm hoặc kỹ thuật của giai đoạn cao hơn lọt vào giai đoạn thấp. |
| 4 | **Đủ 5 Trụ cột Đồng bộ** | Có đầy đủ nội dung cho cả `TECH`, `READ`, `THEORY`, `EAR`, `REP`. |
| 5 | **An toàn Cơ học** | Áp dụng rõ Luật Trọng lượng / Xoay cẳng tay; có cảnh báo chống chấn thương khi tập tốc độ/giãn ngón. |
| 6 | **Phương pháp Tập thông minh** | Có chia cụm *Reverse Chunking*, tập tách tay (HS) trước ghép tay (HT), và áp dụng Luật 3 lần đúng liên tiếp ($+5\text{ BPM}$). |
| 7 | **Khớp Toán học Giờ tập** | Tổng số phút các khối trong ngày tập cộng lại đúng bằng 30, 60 hoặc 90 phút theo bảng Phần 5. |
| 8 | **Nhạc lý Dễ hiểu & Thực chiến** | Đủ 3 phần (Giải thích đời thường $\rightarrow$ Tại sao cần $\rightarrow$ Thực hành 5 phút trên đàn); giải thích rõ mọi thuật ngữ nước ngoài. |
| 9 | **Không viết tắt / Lười biếng** | Không xuất hiện các cụm từ bỏ qua như *"...làm tương tự"*, *"...xem lại ngày trước"*. |
| 10 | **Đo lường được Đầu ra** | Tiêu chí qua Module và Cổng kiểm duyệt có con số cụ thể (BPM, số lỗi tối đa, số ô nhịp thị tấu). |
