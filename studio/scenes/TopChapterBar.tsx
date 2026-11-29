import React from 'react';
import { useCurrentFrame } from 'remotion';
import { COLORS, FONT_SANS, resolveAccent } from '../design-system';

export interface ChapterBarItem {
  label: string;
  from: number;
  to: number;
}

export interface TopChapterBarProps {
  items: ChapterBarItem[];
  accent?: string;
}

export const TopChapterBar: React.FC<TopChapterBarProps> = ({ items, accent = 'yellow' }) => {
  const frame = useCurrentFrame();
  const c = resolveAccent(accent);

  const activeIdx = items.findIndex((it) => frame >= it.from && frame < it.to);
  if (activeIdx === -1) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: 16,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 55,
        padding: '7px 22px',
        borderRadius: 999,
        background: 'rgba(25, 26, 30, 0.86)',
        border: '1.5px solid rgba(255, 255, 255, 0.14)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        pointerEvents: 'none',
        boxShadow: '0 10px 26px rgba(0,0,0,0.42)',
      }}
    >
      {items.map((item, idx) => {
        const isCurrent = idx === activeIdx;
        const isPast = idx < activeIdx;
        return (
          <React.Fragment key={item.label}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <div
                style={{
                  width: isCurrent ? 9 : 7,
                  height: isCurrent ? 9 : 7,
                  borderRadius: '50%',
                  background: isCurrent
                    ? c
                    : isPast
                      ? COLORS.emerald
                      : 'rgba(255,255,255,0.25)',
                  boxShadow: isCurrent ? `0 0 12px ${c}` : 'none',
                }}
              />
              <span
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 14,
                  fontWeight: isCurrent ? 800 : 600,
                  color: isCurrent
                    ? '#FFFFFF'
                    : isPast
                      ? 'rgba(226,232,240,0.75)'
                      : 'rgba(148,163,184,0.55)',
                  letterSpacing: '0.03em',
                  whiteSpace: 'nowrap',
                }}
              >
                {item.label}
              </span>
            </div>
            {idx < items.length - 1 && (
              <div
                style={{
                  width: 18,
                  height: 1.5,
                  background: isPast ? `${COLORS.emerald}88` : 'rgba(255,255,255,0.18)',
                }}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
