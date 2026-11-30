import { Fragment } from 'react';

export interface ReadableTextProps {
  text: string;
  className?: string;
}

function renderInlineBold(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-theme-primary">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

/**
 * Formats dense Vietnamese curriculum explanations into readable paragraphs,
 * splitting inline numbered points (e.g. "1) ... 2) ...") or explicit newlines.
 */
export function ReadableText({ text, className = '' }: ReadableTextProps) {
  const normalized = text
    .trim()
    .replace(/\s+(?=\d+\)\s)/g, '\n')
    .replace(/\s+(?=-\sPhút\s\d+)/g, '\n');

  const paragraphs = normalized
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) {
    return null;
  }

  return (
    <div className={`space-y-2.5 text-[15px] leading-relaxed text-theme-secondary ${className}`}>
      {paragraphs.map((paragraph, index) => {
        const numberedMatch = paragraph.match(/^(\d+\))\s+([\s\S]+)$/);
        if (numberedMatch) {
          return (
            <div
              key={index}
              className="flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <span
                className="font-mono-tabular mt-0.5 inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-lg px-1.5 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--accent-primary-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                {numberedMatch[1].replace(')', '')}
              </span>
              <p className="flex-1">{renderInlineBold(numberedMatch[2])}</p>
            </div>
          );
        }

        const bulletMatch = paragraph.match(/^-\s+([\s\S]+)$/);
        if (bulletMatch) {
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: 'var(--accent-primary)' }}
                aria-hidden="true"
              />
              <p className="flex-1">{renderInlineBold(bulletMatch[1])}</p>
            </div>
          );
        }

        return <p key={index}>{renderInlineBold(paragraph)}</p>;
      })}
    </div>
  );
}
