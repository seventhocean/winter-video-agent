import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, FONT_MONO, FONT_SANS, GlassCard, resolveAccent } from '../design-system';

export interface StackCardItem {
  badge?: string;
  title: string;
  sub?: string;
  variant?: 'light' | 'yellow' | 'dark' | 'danger';
  at: number;
}

export interface CornerHudProps {
  mode: 'pill' | 'roadmap' | 'stack';
  kicker?: string;
  label?: string;
  accent?: string;
  position?: 'top-right' | 'top-left';
  steps?: { num: string; text: string; at: number }[];
  items?: StackCardItem[];
}

export const CornerHud: React.FC<CornerHudProps> = ({
  mode,
  kicker = '',
  label = '',
  accent = 'yellow',
  position = 'top-right',
  steps = [],
  items = [],
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 150 } });
  const c = resolveAccent(accent);

  if (mode === 'roadmap') {
    return (
      <div
        style={{
          position: 'absolute',
          top: 26,
          left: '50%',
          transform: `translateX(-50%) translateY(${interpolate(enter, [0, 1], [-20, 0])}px)`,
          opacity: enter,
          zIndex: 45,
        }}
      >
        <div
          style={{
            padding: '10px 26px',
            borderRadius: 999,
            background: 'rgba(25, 26, 30, 0.88)',
            border: '1.5px solid rgba(255, 255, 255, 0.16)',
            boxShadow: '0 14px 32px rgba(0,0,0,0.42)',
            display: 'flex',
            alignItems: 'center',
            gap: 20,
          }}
        >
          {steps.map((s, idx) => {
            const active = frame >= s.at;
            return (
              <React.Fragment key={s.num}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9, opacity: active ? 1 : 0.42 }}>
                  <span
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 13,
                      fontWeight: 900,
                      padding: '3px 9px',
                      borderRadius: 999,
                      background: active ? c : 'rgba(255,255,255,0.12)',
                      color: active ? COLORS.textDark : '#FFFFFF',
                    }}
                  >
                    {s.num}
                  </span>
                  <span style={{ fontFamily: FONT_SANS, fontSize: 17, fontWeight: 800, color: '#FFFFFF', whiteSpace: 'nowrap' }}>
                    {s.text}
                  </span>
                </div>
                {idx < steps.length - 1 && (
                  <span style={{ fontFamily: FONT_MONO, fontSize: 14, color: 'rgba(255,255,255,0.34)' }}>→</span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    );
  }

  if (mode === 'stack') {
    const isLeft = position === 'top-left';
    return (
      <div
        style={{
          position: 'absolute',
          top: 90,
          ...(isLeft ? { left: 46 } : { right: 46 }),
          width: 448,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          zIndex: 44,
          pointerEvents: 'none',
        }}
      >
        {label && (
          <div style={{ opacity: enter, alignSelf: isLeft ? 'flex-start' : 'flex-end' }}>
            <GlassCard variant="yellow" style={{ padding: '8px 22px', borderRadius: 999 }}>
              <span style={{ fontFamily: FONT_SANS, fontSize: 19, fontWeight: 900, color: COLORS.textDark }}>
                {label}
              </span>
            </GlassCard>
          </div>
        )}
        {items.map((item, idx) => {
          if (frame < item.at) return null;
          const s = spring({
            frame: Math.max(0, frame - item.at),
            fps,
            config: { damping: 15, stiffness: 160 },
          });
          const variant = item.variant ?? 'light';
          const isDanger = variant === 'danger';
          const cardVariant = isDanger ? 'dark' : variant;
          const tilt = (idx % 2 === 0 ? 1 : -1) * 0.8;
          return (
            <div
              key={`${item.title}-${idx}`}
              style={{
                opacity: s,
                transform: `translateX(${interpolate(s, [0, 1], [isLeft ? -42 : 42, 0])}px) rotate(${tilt}deg)`,
              }}
            >
              <GlassCard
                variant={cardVariant}
                accentBorder={isDanger ? COLORS.rose : undefined}
                glow={isDanger}
                style={{
                  padding: '15px 22px',
                  borderRadius: 16,
                  ...(isDanger
                    ? {
                        background: 'linear-gradient(180deg, #DC2626 0%, #B91C1C 100%)',
                        border: '2px solid #FCA5A5',
                        boxShadow: '0 18px 36px rgba(0,0,0,0.45), 0 5px 0 #7F1D1D',
                      }
                    : {}),
                }}
              >
                {item.badge && (
                  <div
                    style={{
                      display: 'inline-block',
                      padding: '2px 10px',
                      borderRadius: 6,
                      background: isDanger
                        ? 'rgba(255,255,255,0.22)'
                        : cardVariant === 'yellow'
                          ? 'rgba(20,22,27,0.12)'
                          : '#FEF08A',
                      fontFamily: FONT_MONO,
                      fontSize: 12,
                      fontWeight: 900,
                      color: isDanger ? '#FFFFFF' : COLORS.textDark,
                      letterSpacing: '0.08em',
                      marginBottom: 5,
                    }}
                  >
                    {item.badge}
                  </div>
                )}
                <div
                  style={{
                    fontFamily: FONT_SANS,
                    fontSize: 23,
                    fontWeight: 900,
                    color: isDanger || cardVariant === 'dark' ? '#FFFFFF' : COLORS.textDark,
                    lineHeight: 1.25,
                  }}
                >
                  {item.title}
                </div>
                {item.sub && (
                  <div
                    style={{
                      fontFamily: FONT_SANS,
                      fontSize: 16,
                      fontWeight: 600,
                      color:
                        isDanger || cardVariant === 'dark'
                          ? 'rgba(255,255,255,0.9)'
                          : 'rgba(20,22,27,0.74)',
                      marginTop: 4,
                      lineHeight: 1.4,
                    }}
                  >
                    {item.sub}
                  </div>
                )}
              </GlassCard>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: 68,
        ...(position === 'top-right' ? { right: 64 } : { left: 64 }),
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [-16, 0])}px) rotate(${position === 'top-right' ? 0.8 : -0.8}deg)`,
        zIndex: 42,
      }}
    >
      <GlassCard
        variant={accent === 'yellow' || accent === 'amber' ? 'yellow' : 'light'}
        style={{
          padding: '12px 24px',
          borderRadius: 16,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <div
          style={{
            width: 11,
            height: 11,
            borderRadius: '50%',
            backgroundColor: accent === 'yellow' || accent === 'amber' ? COLORS.textDark : c,
          }}
        />
        <div>
          {kicker && (
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 12,
                fontWeight: 900,
                color: 'rgba(20, 22, 27, 0.65)',
                letterSpacing: '0.12em',
              }}
            >
              {kicker}
            </div>
          )}
          <div style={{ fontFamily: FONT_SANS, fontSize: 21, fontWeight: 900, color: COLORS.textDark, marginTop: 1 }}>
            {label}
          </div>
        </div>
      </GlassCard>
    </div>
  );
};
