import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { GateView } from '../components/gates/GateView';
import { PlacementTestView } from '../components/placement/PlacementTestView';
import { GATES_BY_ID, PLACEMENT_TEST, isGate3Branching } from '../data/curriculumLoader';
import { AppProvider } from '../state/useAppStore';

describe('Piano Zero-to-Pro Web App Rendering & Flows', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders the full App and navigates across onboarding, roadmap, vault, and toolkit with zero errors', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<App />);

    expect(screen.getAllByText('Piano Zero-to-Pro').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Thiết lập phòng tập của bạn/i)).toBeInTheDocument();

    // Navigate to Roadmap view via sidebar
    fireEvent.click(screen.getAllByRole('button', { name: /Tổng quan & Lộ trình/i })[0]);
    expect(screen.getByText(/Giai đoạn 0 — Khởi đầu Từ Con số 0/i)).toBeInTheDocument();
    expect(screen.getByText(/Giai đoạn 5 — Hòa nhạc & Chuyên nghiệp/i)).toBeInTheDocument();

    // Navigate to Vault view and open Practice Toolkit drawer
    fireEvent.click(screen.getAllByRole('button', { name: /Kho Bảo trì Vault/i })[0]);
    expect(screen.getByRole('heading', { name: /Spaced Repetition Vault/i })).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /Bộ công cụ Tập đàn/i })[0]);
    expect(screen.getByRole('heading', { name: /Máy đếm nhịp & Luật 3x/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Máy lên dây \/ Nghe nốt/i })).toBeInTheDocument();

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('renders GATE_3 with separate Branch A, Branch B, and Both views', () => {
    const gate3 = GATES_BY_ID.GATE_3;
    if (!isGate3Branching(gate3)) {
      throw new Error('Expected GATE_3 to be a branching gate');
    }

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <AppProvider>
        <GateView gateId="GATE_3" />
      </AppProvider>,
    );

    // Common 70% requirement always visible
    expect(screen.getByText(/Yêu cầu Chung Bắt buộc \(70% Lõi chung\)/i)).toBeInTheDocument();
    expect(screen.getByText(gate3.common_requirement.name)).toBeInTheDocument();

    // Default state shows Branch A only
    expect(screen.getByText(gate3.branch_a_classical.branch_name)).toBeInTheDocument();
    expect(screen.queryByText(gate3.branch_b_modern_jazz.branch_name)).not.toBeInTheDocument();

    // Switch to Branch B
    fireEvent.click(screen.getByRole('button', { name: /Nhánh B: Hiện đại & Jazz/i }));
    expect(screen.getByText(gate3.branch_b_modern_jazz.branch_name)).toBeInTheDocument();
    expect(screen.queryByText(gate3.branch_a_classical.branch_name)).not.toBeInTheDocument();

    // Switch to Both branches
    fireEvent.click(screen.getByRole('button', { name: /Xem cả 2 nhánh/i }));
    expect(screen.getByText(gate3.branch_a_classical.branch_name)).toBeInTheDocument();
    expect(screen.getByText(gate3.branch_b_modern_jazz.branch_name)).toBeInTheDocument();

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('routes Placement Test Tests 2–5 accurately to M04, M08, M12, and M16', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <AppProvider>
        <PlacementTestView />
      </AppProvider>,
    );

    // Step through Test 2 -> Fail routes to M04 (STAGE_1)
    fireEvent.click(screen.getByRole('button', { name: /TEST_2 •/i }));
    fireEvent.click(screen.getByRole('button', { name: /Chưa đạt ngưỡng → Xếp vào M04/i }));
    expect(screen.getByText(/Module M04 \(STAGE_1\)/i)).toBeInTheDocument();

    // Test 3 -> Fail routes to M08 (STAGE_2)
    fireEvent.click(screen.getByRole('button', { name: /TEST_3 •/i }));
    fireEvent.click(screen.getByRole('button', { name: /Chưa đạt ngưỡng → Xếp vào M08/i }));
    expect(screen.getByText(/Module M08 \(STAGE_2\)/i)).toBeInTheDocument();

    // Test 4 -> Fail routes to M08 (STAGE_2)
    fireEvent.click(screen.getByRole('button', { name: /TEST_4 •/i }));
    fireEvent.click(screen.getByRole('button', { name: /Chưa đạt ngưỡng → Xếp vào M08/i }));
    expect(screen.getByText(/Module M08 \(STAGE_2\)/i)).toBeInTheDocument();

    // Test 5 -> Muscle memory only routes to M12; Full mastery routes to M16 (STAGE_4)
    fireEvent.click(screen.getByRole('button', { name: /TEST_5 •/i }));
    fireEvent.click(screen.getByRole('button', { name: /Trí nhớ tay .* → Bắt đầu từ M12/i }));
    expect(screen.getByText(/Module M12 \(STAGE_3\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Đạt toàn diện → Vào thẳng M16/i }));
    expect(screen.getByText(/Module M16 \(STAGE_4\)/i)).toBeInTheDocument();

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('auto-routes Test 1 to M01 when > 3 notes are missed in the 20-note challenge', () => {
    vi.useFakeTimers();

    render(
      <AppProvider>
        <PlacementTestView />
      </AppProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Bắt đầu Test 1 \(20 Nốt\)/i }));

    const test1Items = PLACEMENT_TEST.tests[0]?.test_1_detail?.items_and_answer_key ?? [];
    expect(test1Items).toHaveLength(20);

    for (const item of test1Items) {
      // Pick a guaranteed incorrect pitch for every prompt
      const wrongPitch = item.scientific_pitch === 'C#3' ? 'D#3' : 'C#3';
      const keyBtn = screen.getByRole('button', { name: `Phím ${wrongPitch}` });
      fireEvent.click(keyBtn);
      act(() => {
        vi.advanceTimersByTime(400);
      });
    }

    expect(screen.getByText(/Kết quả Test 1 \(20 Nốt\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Module M01 \(STAGE_0\)/i)).toBeInTheDocument();
  });
});
