# Kế hoạch: Sản xuất Giáo trình Piano Zero-to-Pro (24 Modules)

## Mục tiêu
Xây dựng trọn bộ giáo trình học Piano Zero-to-Pro (`M01`–`M24` + `GATE_0`–`GATE_5` + Bài Kiểm tra Xếp lớp + Master Progress Tracker & Spaced Repetition Vault) tuân thủ 100% đặc tả trong `01_PIANO_MASTER_SPEC.md`, quy trình 5 Agent + vòng lặp QA 10 tiêu chí trong `02_AGENT_ORCHESTRATOR_PROMPT.md`, và chuẩn đầu ra trong `03_OUTPUT_SCHEMA_AND_QA_RUBRIC.md`, thực hiện qua `/swarm` theo từng Batch trong `04_TASK_BATCHES_QUEUE.md`.

## Trạng thái: DONE

## Các bước
- [x] Khởi tạo thư mục dự án & lưu 4 tệp đặc tả nguồn (`01`–`04`) — DONE
- [x] Xác nhận cấu hình đầu ra (`OUTPUT_FORMAT = JSON`, chạy nối tiếp Batch 1–6 sau mỗi `APPROVED`) — DONE
- [x] Chạy Batch 1: Bài Kiểm tra Xếp lớp + Giai đoạn 0 (`M01`–`M03`, `GATE_0`) — DONE
- [x] Chạy Batch 2: Giai đoạn 1 (`M04`–`M07`, `GATE_1`) — DONE
- [x] Chạy Batch 3: Giai đoạn 2 (`M08`–`M11`, `GATE_2`) — DONE
- [x] Chạy Batch 4: Giai đoạn 3 (`M12`, `M13`, `M14A`, `M14B`, `M15`, `GATE_3`) — DONE
- [x] Chạy Batch 5: Giai đoạn 4 (`M16`–`M19`, `GATE_4`) — DONE
- [x] Chạy Batch 6: Giai đoạn 5 (`M20`–`M24`, `GATE_5`) + Master Progress Tracker & Spaced Repetition Vault — DONE
- [x] Giai đoạn 2 — Dựng Web App học Piano TypeScript/React (`web/`) nạp trực tiếp 33 tệp JSON — DONE
- [x] Giai đoạn 3 — Nâng cấp Gia sư 1:1:
  - [x] Lesson schema & integration (`types/lesson.ts`, `lessonLoader.ts`, store, `App.tsx`, `start-piano.bat`) — DONE
  - [x] Mic listener (`src/audio/listener/**`, `useMicListener.ts`, synthetic tests) — DONE (13/13 tests passed)
  - [x] Tutor UI + SVG visuals (`KeyboardDiagram`, `StaffView`, `Illustration`, `TutorBubble`, `LessonPlayer`, `TodayView`, `OnboardingView`, `ModuleLessonList`, `compress_illustrations.py`) — DONE
  - [x] AI tutor (`src/ai/**`, `TutorChatPanel.tsx`, BYOK settings + offline mode) — DONE
  - [x] Lesson content M01–M24 (`src/data/lessons/*.lesson.json` + `lesson_review.md`) — DONE (25 files, 145 lessons, 1,524 steps approved)
  - [x] Illustrations (`assets-src/illustrations/*.png` -> `src/assets/illustrations/*.webp`) — DONE (3 AI webps: `tutor-avatar`, `stage-0`, `stage-1` + 24 bespoke editorial SVG fallbacks due to image-gen 429 quota)
  - [x] UX redesign (`layout/`, `roadmap/`, `module/`, `gates/`, `placement/`, `vault/`, `toolkit/`, `index.css`) — DONE
  - [x] Verification & standalone HTML (`lessonData.test.ts`, lint/format/test/build/build:html, browser + `file://` JSDOM check) — DONE
- [x] Giai đoạn 4 — Đóng gói App Android (Capacitor) kèm quyền Micro native & workflow build `.apk` — DONE

## Quyết định đã đưa ra
- Thư mục dự án: `C:\Users\PhamVanKhai\.gemini\antigravity\scratch\piano-curriculum` (do người dùng chưa mở workspace, lưu vào thư mục scratch chuẩn).
- Sử dụng `/planning-with-files` (`PLAN.md`) để theo dõi tiến độ xuyên suốt 6 Batch và dùng `/swarm` để vận hành dây chuyền 5 Agent song song + kiểm định QA.
- `OUTPUT_FORMAT`: `JSON` (nạp trực tiếp vào Web App / Database).
- Chế độ thực thi: Tự động chạy nối tiếp Batch 1 đến Batch 6 sau mỗi lần Agent 4 (`qa-auditor`) ký `APPROVED` và Agent 5 (`packager`) đóng gói + validate JSON xong.

## Vấn đề còn mở
- Không còn (đã chốt định dạng `JSON` và chế độ chạy nối tiếp 6 Batch).

## Ghi chú
- `02_AGENT_ORCHESTRATOR_PROMPT.md` đặt mặc định `OUTPUT_FORMAT = MARKDOWN`, `DEFAULT_PRACTICE_PLAN = 30/60/90 phút (chi tiết 60 phút)`, `LANGUAGE = Tiếng Việt`.
- Ảnh hướng dẫn người dùng gửi kèm nhắc điền `MARKDOWN` hoặc `JSON` vào dòng `OUTPUT_FORMAT` ở Batch 1 trong `04_TASK_BATCHES_QUEUE.md`.
