import { memo, useEffect, useRef, useState } from 'react';
import { parseSpoilerTokens } from '../../lib/spoilerText';

export interface SpoilerTextProps {
  text: string;
  spoilerSafe: boolean;
  className?: string;
}

export const SpoilerText = memo(function SpoilerText({
  text,
  spoilerSafe,
  className,
}: SpoilerTextProps) {
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const revealedRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const [pendingFocusKey, setPendingFocusKey] = useState<string | null>(null);

  useEffect(() => {
    if (spoilerSafe) setRevealed({});
  }, [spoilerSafe]);

  useEffect(() => {
    if (!pendingFocusKey) return;
    const element = revealedRefs.current[pendingFocusKey];
    if (element) element.focus({ preventScroll: true });
    setPendingFocusKey(null);
  }, [pendingFocusKey, revealed]);

  const segments = parseSpoilerTokens(text);

  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        if (seg.type === 'text') return <span key={idx}>{seg.value}</span>;
        const tokenKey = seg.tokenKey ?? `${idx}`;
        const isShown = !spoilerSafe || Boolean(revealed[tokenKey]);
        if (isShown) {
          return (
            <span
              key={tokenKey}
              ref={(el) => {
                revealedRefs.current[tokenKey] = el;
              }}
              tabIndex={-1}
              className="res-spoiler-revealed"
            >
              <span>{seg.secret}</span>
              {spoilerSafe && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRevealed((prev) => ({ ...prev, [tokenKey]: false }));
                  }}
                  className="res-spoiler-toggle-note underline text-[var(--accent-gold)]"
                  aria-label={`Hide spoiler for ${seg.alias}`}
                >
                  [hide]
                </button>
              )}
            </span>
          );
        }
        return (
          <button
            key={tokenKey}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setRevealed((prev) => ({ ...prev, [tokenKey]: true }));
              setPendingFocusKey(tokenKey);
            }}
            className="res-spoiler-chip"
            title="Hidden to protect story spoilers — click to reveal"
            aria-label={`Reveal spoiler for ${seg.alias}`}
          >
            <span>{seg.alias}</span>
            <span className="res-spoiler-toggle-note">[reveal]</span>
          </button>
        );
      })}
    </span>
  );
});
