import type { ReactNode } from 'react';
import tutorAvatarWebp from '../../assets/illustrations/tutor-avatar.webp';
import stage0Webp from '../../assets/illustrations/stage-0.webp';
import stage1Webp from '../../assets/illustrations/stage-1.webp';
import type { IllustrationId } from '../../types/lesson';

export interface IllustrationProps {
  id: IllustrationId;
  alt?: string;
  caption?: string;
  size?: 'avatar' | 'sm' | 'md' | 'lg';
  className?: string;
}

interface IllustrationMeta {
  title: string;
  subtitle: string;
  accentBg: string;
  accentColor: string;
  renderGraphic: () => ReactNode;
}

/**
 * Static WebP asset map for generated illustrations, with editorial SVG fallbacks for the rest.
 */
const ILLUSTRATION_MAP: Partial<Record<IllustrationId, string>> = {
  'tutor-avatar': tutorAvatarWebp,
  'stage-0': stage0Webp,
  'stage-1': stage1Webp,
};

function renderTutorAvatarGraphic() {
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
      <circle cx="60" cy="60" r="56" fill="#F5EBDD" stroke="#8A5A2B" strokeWidth="3" />
      <circle cx="60" cy="46" r="20" fill="#E8C39E" />
      <path d="M40 42 C42 22, 78 22, 80 42 C72 34, 48 34, 40 42 Z" fill="#3B2B22" />
      <circle cx="53" cy="46" r="2.3" fill="#2A1E17" />
      <circle cx="67" cy="46" r="2.3" fill="#2A1E17" />
      <path
        d="M53 54 Q60 60 67 54"
        fill="none"
        stroke="#8A5A2B"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d="M30 98 C34 75, 86 75, 90 98 Z" fill="#2C5F63" />
      <rect x="44" y="84" width="32" height="12" rx="3" fill="#FFFFFF" stroke="#CFC2AF" />
      <line x1="52" y1="84" x2="52" y2="91" stroke="#1F1B16" strokeWidth="2.5" />
      <line x1="60" y1="84" x2="60" y2="91" stroke="#1F1B16" strokeWidth="2.5" />
      <line x1="68" y1="84" x2="68" y2="91" stroke="#1F1B16" strokeWidth="2.5" />
    </svg>
  );
}

function renderPostureGraphic() {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" aria-hidden="true">
      <rect x="14" y="114" width="212" height="8" rx="4" fill="#CFC2AF" />
      <rect x="144" y="54" width="76" height="60" rx="6" fill="#8A5A2B" />
      <rect x="132" y="76" width="18" height="8" rx="2" fill="#FFFDF9" stroke="#574F45" />
      <rect x="48" y="88" width="44" height="10" rx="4" fill="#574F45" />
      <line x1="56" y1="98" x2="56" y2="114" stroke="#574F45" strokeWidth="4" />
      <line x1="84" y1="98" x2="84" y2="114" stroke="#574F45" strokeWidth="4" />
      <circle cx="72" cy="36" r="12" fill="#E8C39E" />
      <path
        d="M72 48 L70 86 L92 86 L94 114"
        fill="none"
        stroke="#2C5F63"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M72 56 L104 76 L134 76"
        fill="none"
        stroke="#8A5A2B"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="100"
        y1="76"
        x2="146"
        y2="76"
        stroke="#2A6F4E"
        strokeWidth="2"
        strokeDasharray="4 3"
      />
    </svg>
  );
}

function renderHandShapeGraphic() {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" aria-hidden="true">
      <rect x="24" y="102" width="192" height="24" rx="5" fill="#FFFDF9" stroke="#CFC2AF" />
      <circle cx="120" cy="84" r="24" fill="#E3F0F0" stroke="#2C5F63" strokeWidth="2" />
      <path
        d="M66 96 C78 52, 152 48, 168 96"
        fill="none"
        stroke="#8A5A2B"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <circle cx="94" cy="58" r="6" fill="#2A6F4E" />
      <circle cx="122" cy="54" r="6" fill="#2A6F4E" />
      <circle cx="148" cy="60" r="6" fill="#2A6F4E" />
      <circle cx="168" cy="96" r="6" fill="#D9A05B" />
    </svg>
  );
}

function renderKeyboardLandmarksGraphic() {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
        <rect
          key={idx}
          x={28 + idx * 26}
          y="36"
          width="24"
          height="84"
          rx="3"
          fill={idx === 0 ? '#F5EBDD' : '#FFFFFF'}
          stroke="#574F45"
          strokeWidth="1.5"
        />
      ))}
      {[0, 1, 3, 4, 5].map((idx) => (
        <rect key={idx} x={44 + idx * 26} y="36" width="15" height="50" rx="2" fill="#2C5F63" />
      ))}
      <circle cx="40" cy="105" r="7" fill="#8A5A2B" />
      <text x="40" y="109" textAnchor="middle" fontSize="9" fill="#FFFFFF" fontWeight="bold">
        C4
      </text>
    </svg>
  );
}

function renderMetronomeGraphic() {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" aria-hidden="true">
      <polygon points="88,124 152,124 134,26 106,26" fill="#8A5A2B" />
      <polygon points="98,116 142,116 129,36 111,36" fill="#F5EBDD" />
      <line
        x1="120"
        y1="112"
        x2="148"
        y2="42"
        stroke="#2C5F63"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="139" cy="64" r="8" fill="#D9A05B" stroke="#1F1B16" strokeWidth="1.5" />
      <path
        d="M84 48 Q120 26 156 48"
        fill="none"
        stroke="#2A6F4E"
        strokeWidth="2.5"
        strokeDasharray="5 4"
      />
    </svg>
  );
}

function renderStaffGraphic() {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" aria-hidden="true">
      {[42, 56, 70, 84, 98].map((y) => (
        <line key={y} x1="24" y1={y} x2="216" y2={y} stroke="#7C7266" strokeWidth="1.6" />
      ))}
      <ellipse cx="86" cy="84" rx="9" ry="6.5" fill="#1F1B16" transform="rotate(-15 86 84)" />
      <line x1="94" y1="84" x2="94" y2="46" stroke="#1F1B16" strokeWidth="2.2" />
      <ellipse cx="132" cy="70" rx="9" ry="6.5" fill="#2C5F63" transform="rotate(-15 132 70)" />
      <line x1="140" y1="70" x2="140" y2="32" stroke="#2C5F63" strokeWidth="2.2" />
      <ellipse cx="178" cy="56" rx="9" ry="6.5" fill="#8A5A2B" transform="rotate(-15 178 56)" />
      <line x1="186" y1="56" x2="186" y2="92" stroke="#8A5A2B" strokeWidth="2.2" />
    </svg>
  );
}

function renderCelebrateGraphic() {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" aria-hidden="true">
      <circle cx="120" cy="75" r="46" fill="#F5EBDD" stroke="#D9A05B" strokeWidth="3" />
      <polygon
        points="120,38 129,61 154,61 134,76 141,100 120,86 99,100 106,76 86,61 111,61"
        fill="#D9A05B"
        stroke="#8A5A2B"
        strokeWidth="2"
      />
      <circle cx="62" cy="46" r="5" fill="#2A6F4E" />
      <circle cx="182" cy="48" r="5" fill="#2C5F63" />
      <circle cx="70" cy="110" r="4" fill="#A86416" />
      <circle cx="174" cy="108" r="4" fill="#8A5A2B" />
    </svg>
  );
}

function renderStageBadgeGraphic(stageNumber: string, accent: string) {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" aria-hidden="true">
      <rect
        x="24"
        y="22"
        width="192"
        height="106"
        rx="18"
        fill="#FFFDF9"
        stroke={accent}
        strokeWidth="3"
      />
      <circle cx="78" cy="75" r="30" fill={accent} opacity="0.16" />
      <text x="78" y="85" textAnchor="middle" fontSize="28" fontWeight="bold" fill={accent}>
        {stageNumber}
      </text>
      <rect x="122" y="54" width="74" height="42" rx="6" fill="#FFFFFF" stroke="#CFC2AF" />
      {[0, 1, 2, 3].map((idx) => (
        <rect key={idx} x={132 + idx * 16} y="54" width="6" height="24" rx="1" fill="#1F1B16" />
      ))}
    </svg>
  );
}

function renderRestBreakGraphic() {
  return (
    <svg viewBox="0 0 240 150" className="h-full w-full" aria-hidden="true">
      <circle cx="120" cy="75" r="46" fill="#E6F4EC" stroke="#2A6F4E" strokeWidth="2.5" />
      <rect
        x="92"
        y="66"
        width="48"
        height="34"
        rx="8"
        fill="#FFFFFF"
        stroke="#2A6F4E"
        strokeWidth="2.5"
      />
      <path d="M140 74 C154 74, 154 92, 140 92" fill="none" stroke="#2A6F4E" strokeWidth="2.5" />
      <path
        d="M106 54 Q102 44 108 38"
        fill="none"
        stroke="#2A6F4E"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M122 54 Q118 44 124 38"
        fill="none"
        stroke="#2A6F4E"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

const ILLUSTRATION_CATALOG: Record<IllustrationId, IllustrationMeta> = {
  'tutor-avatar': {
    title: 'Gia sư Piano 1:1',
    subtitle: 'Đồng hành từng nốt nhạc',
    accentBg: 'var(--accent-primary-soft)',
    accentColor: 'var(--accent-primary)',
    renderGraphic: renderTutorAvatarGraphic,
  },
  'posture-side': {
    title: 'Tư thế ngồi chuẩn',
    subtitle: 'Lưng thẳng, vai thả lỏng, khuỷu tay ngang mặt phím',
    accentBg: 'var(--accent-secondary-soft)',
    accentColor: 'var(--accent-secondary)',
    renderGraphic: renderPostureGraphic,
  },
  'bench-height': {
    title: 'Chiều cao ghế đàn',
    subtitle: 'Cẳng tay song song với sàn để truyền trọng lực tự nhiên',
    accentBg: 'var(--accent-secondary-soft)',
    accentColor: 'var(--accent-secondary)',
    renderGraphic: renderPostureGraphic,
  },
  'hand-shape-ball': {
    title: 'Vòm bàn tay tự nhiên',
    subtitle: 'Như đang ôm nhẹ một quả bóng nhỏ, ngón tay cong mềm',
    accentBg: 'var(--accent-primary-soft)',
    accentColor: 'var(--accent-primary)',
    renderGraphic: renderHandShapeGraphic,
  },
  'finger-hands': {
    title: 'Đánh số ngón tay 1–5',
    subtitle: 'Ngón cái số 1 đến ngón út số 5 đối xứng hai bàn tay',
    accentBg: 'var(--accent-primary-soft)',
    accentColor: 'var(--accent-primary)',
    renderGraphic: renderHandShapeGraphic,
  },
  'keyboard-landmarks': {
    title: 'Điểm mốc phím đàn & Đô Giữa',
    subtitle: 'Nhóm 2 phím đen tìm Đô (C), nhóm 3 phím đen tìm Fa (F)',
    accentBg: 'var(--accent-primary-soft)',
    accentColor: 'var(--accent-primary)',
    renderGraphic: renderKeyboardLandmarksGraphic,
  },
  'arm-weight': {
    title: 'Trọng lực cánh tay (Arm Weight)',
    subtitle: 'Thả trọng lượng tự nhiên từ vai qua ngón, không gồng',
    accentBg: 'var(--status-success-soft)',
    accentColor: 'var(--status-success)',
    renderGraphic: renderHandShapeGraphic,
  },
  'forearm-rotation': {
    title: 'Xoay cẳng tay (Forearm Rotation)',
    subtitle: 'Chuyển động xoay trục cẳng tay nhẹ nhàng khi đổi ngón',
    accentBg: 'var(--accent-secondary-soft)',
    accentColor: 'var(--accent-secondary)',
    renderGraphic: renderHandShapeGraphic,
  },
  'thumb-under': {
    title: 'Luồn ngón cái chạy gam',
    subtitle: 'Đưa ngón 1 êm dưới lòng bàn tay mà không nhấc khuỷu',
    accentBg: 'var(--accent-primary-soft)',
    accentColor: 'var(--accent-primary)',
    renderGraphic: renderKeyboardLandmarksGraphic,
  },
  'pedal-foot': {
    title: 'Kỹ thuật Pedal vang (Syncopated)',
    subtitle: 'Gót chân đặt sàn, nhấc và đạp ngay sau khi phím vang',
    accentBg: 'var(--accent-secondary-soft)',
    accentColor: 'var(--accent-secondary)',
    renderGraphic: renderPostureGraphic,
  },
  'metronome-practice': {
    title: 'Quy tắc Metronome 3x',
    subtitle: 'Đúng 3 lần liên tiếp mới tăng nhịp +4 BPM',
    accentBg: 'var(--accent-primary-soft)',
    accentColor: 'var(--accent-primary)',
    renderGraphic: renderMetronomeGraphic,
  },
  'reverse-chunking': {
    title: 'Chia khúc ngược (Reverse Chunking)',
    subtitle: 'Tập từ câu cuối ghép ngược lên để thuộc chắc không vấp',
    accentBg: 'var(--accent-secondary-soft)',
    accentColor: 'var(--accent-secondary)',
    renderGraphic: renderStaffGraphic,
  },
  'rest-break': {
    title: 'Nghỉ ngơi bảo vệ gân tay',
    subtitle: 'Nghỉ 2 phút mỗi 10 phút luyện tốc độ hoặc giãn ngón',
    accentBg: 'var(--status-success-soft)',
    accentColor: 'var(--status-success)',
    renderGraphic: renderRestBreakGraphic,
  },
  'sight-reading': {
    title: 'Thị tấu khuông nhạc (Sight-Reading)',
    subtitle: 'Đọc trước 1 ô nhịp, giữ nhịp đều không dừng sửa lỗi',
    accentBg: 'var(--accent-secondary-soft)',
    accentColor: 'var(--accent-secondary)',
    renderGraphic: renderStaffGraphic,
  },
  'listening-ear': {
    title: 'Luyện tai nghe (Ear Training)',
    subtitle: 'Hát thầm cao độ và phân biệt màu sắc quãng & hợp âm',
    accentBg: 'var(--accent-primary-soft)',
    accentColor: 'var(--accent-primary)',
    renderGraphic: renderStaffGraphic,
  },
  'baroque-counterpoint': {
    title: 'Phức điệu Baroque',
    subtitle: 'Tách rõ 2–3 bè độc lập như các giọng hát đối đáp',
    accentBg: 'var(--accent-primary-soft)',
    accentColor: 'var(--accent-primary)',
    renderGraphic: renderStaffGraphic,
  },
  'romantic-expression': {
    title: 'Biểu cảm Lãng mạn & Cantabile',
    subtitle: 'Giai điệu hát vang trên nền đệm mềm mại, rubato tinh tế',
    accentBg: 'var(--accent-secondary-soft)',
    accentColor: 'var(--accent-secondary)',
    renderGraphic: renderStaffGraphic,
  },
  'jazz-voicing': {
    title: 'Xếp hợp âm Jazz & Groove',
    subtitle: 'Shell voicings (3–7) và rootless II–V–I giàu màu sắc',
    accentBg: 'var(--accent-primary-soft)',
    accentColor: 'var(--accent-primary)',
    renderGraphic: renderKeyboardLandmarksGraphic,
  },
  'stage-performance': {
    title: 'Bản lĩnh sân khấu',
    subtitle: 'Giữ nhịp thở, tập trung vào âm thanh và câu chuyện bản nhạc',
    accentBg: 'var(--accent-secondary-soft)',
    accentColor: 'var(--accent-secondary)',
    renderGraphic: renderCelebrateGraphic,
  },
  'recording-review': {
    title: 'Tự thu âm & soi lỗi',
    subtitle: 'Lắng nghe lại như khán giả để chỉnh sắc thái và nhịp điệu',
    accentBg: 'var(--accent-secondary-soft)',
    accentColor: 'var(--accent-secondary)',
    renderGraphic: renderMetronomeGraphic,
  },
  celebrate: {
    title: 'Hoàn thành xuất sắc!',
    subtitle: 'Thêm một bước tiến vững chắc trên hành trình piano',
    accentBg: 'var(--status-success-soft)',
    accentColor: 'var(--status-success)',
    renderGraphic: renderCelebrateGraphic,
  },
  'stage-0': {
    title: 'Giai đoạn 0: Khởi đầu từ con số 0',
    subtitle: 'Làm quen phím đàn, tư thế và 2 khóa nhạc',
    accentBg: 'var(--accent-primary-soft)',
    accentColor: 'var(--accent-primary)',
    renderGraphic: () => renderStageBadgeGraphic('0', '#8A5A2B'),
  },
  'stage-1': {
    title: 'Giai đoạn 1: Nền tảng Sơ cấp',
    subtitle: 'Luồn ngón cái, Baroque cơ bản & Pedal vang',
    accentBg: 'var(--accent-secondary-soft)',
    accentColor: 'var(--accent-secondary)',
    renderGraphic: () => renderStageBadgeGraphic('1', '#2C5F63'),
  },
  'stage-2': {
    title: 'Giai đoạn 2: Trung cấp Sơ khởi',
    subtitle: '12 giọng, Bach 2 bè, Sonatina & Đệm hát',
    accentBg: 'var(--status-success-soft)',
    accentColor: 'var(--status-success)',
    renderGraphic: () => renderStageBadgeGraphic('2', '#2A6F4E'),
  },
  'stage-3': {
    title: 'Giai đoạn 3: Trung cấp Cao (70/30)',
    subtitle: 'Lõi tốc độ & phân nhánh Cổ điển / Jazz',
    accentBg: 'var(--accent-primary-soft)',
    accentColor: 'var(--accent-primary)',
    renderGraphic: () => renderStageBadgeGraphic('3', '#A86416'),
  },
  'stage-4': {
    title: 'Giai đoạn 4: Nâng cao & Biểu diễn',
    subtitle: 'Fugue, Sonata, Chopin Etude & Sân khấu',
    accentBg: 'var(--accent-secondary-soft)',
    accentColor: 'var(--accent-secondary)',
    renderGraphic: () => renderStageBadgeGraphic('4', '#2C5F63'),
  },
  'stage-5': {
    title: 'Giai đoạn 5: Hòa nhạc & Chuyên nghiệp',
    subtitle: 'Repertoire đỉnh cao, Hòa tấu & Capstone',
    accentBg: 'var(--accent-primary-soft)',
    accentColor: 'var(--accent-primary)',
    renderGraphic: () => renderStageBadgeGraphic('5', '#8A5A2B'),
  },
};

export function Illustration({ id, alt, caption, size = 'md', className = '' }: IllustrationProps) {
  const meta = ILLUSTRATION_CATALOG[id] ?? ILLUSTRATION_CATALOG['tutor-avatar'];
  const assetUrl = ILLUSTRATION_MAP[id];

  if (size === 'avatar') {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-full border ${className}`}
        style={{
          width: '48px',
          height: '48px',
          borderColor: 'var(--border-strong)',
          backgroundColor: meta.accentBg,
        }}
      >
        {assetUrl ? (
          <img src={assetUrl} alt={alt ?? meta.title} className="h-full w-full object-cover" />
        ) : (
          meta.renderGraphic()
        )}
      </div>
    );
  }

  const sizeClass =
    size === 'sm' ? 'max-w-[240px]' : size === 'lg' ? 'max-w-[440px]' : 'max-w-[340px]';

  return (
    <figure
      className={`mx-auto w-full overflow-hidden rounded-2xl border p-3 shadow-xs ${sizeClass} ${className}`}
      style={{
        backgroundColor: 'var(--bg-surface-elevated)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {assetUrl ? (
        <img
          src={assetUrl}
          alt={alt ?? meta.title}
          className="h-auto w-full rounded-xl object-contain"
        />
      ) : (
        <div
          className="flex flex-col items-center gap-2 rounded-xl p-3"
          style={{ backgroundColor: meta.accentBg }}
        >
          <div className="aspect-[16/10] w-full max-w-[280px]">{meta.renderGraphic()}</div>
          <div className="text-center">
            <p className="text-sm font-semibold" style={{ color: meta.accentColor }}>
              {meta.title}
            </p>
            <p className="text-xs text-theme-secondary">{meta.subtitle}</p>
          </div>
        </div>
      )}
      {caption && (
        <figcaption className="mt-2 text-center text-xs text-theme-muted">{caption}</figcaption>
      )}
    </figure>
  );
}
