import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, FONT_MONO, FONT_SANS, GlassCard } from '../design-system';

export interface FloatingCalloutItem {
  side: 'left' | 'right';
  icon?: string;
  badge?: string;
  title: string;
  sub?: string;
  variant?: 'light' | 'yellow' | 'dark' | 'danger';
  at: number;
  until?: number;
  y?: number;
}

export interface ImpactStampItem {
  side: 'left' | 'right';
  text: string;
  sub?: string;
  tone?: 'danger' | 'yellow' | 'emerald';
  at: number;
  until?: number;
  y?: number;
  rotate?: number;
}

export interface KineticTalkingHeadProps {
  headerPill?: {
    text: string;
    at?: number;
  };
  items?: FloatingCalloutItem[];
  stamps?: ImpactStampItem[];
}

export const KineticTalkingHead: React.FC<KineticTalkingHeadProps> = ({
  headerPill,
  items = [],
  stamps = [],
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const globalExit = interpolate(frame, [durationInFrames - 10, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const leftItems = items.filter((it) => it.side === 'left');
  const rightItems = items.filter((it) => it.side === 'right');

  const renderColumn = (colItems: FloatingCalloutItem[], side: 'left' | 'right') => {
    const isLeft = side === 'left';
    return (
      <div
        style={{
          position: 'absolute',
          top: 108,
          ...(isLeft ? { left: 46 } : { right: 46 }),
          width: 432,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          zIndex: 43,
          pointerEvents: 'none',
          opacity: globalExit,
        }}
      >
        {colItems.map((item, idx) => {
          if (frame < item.at) return null;
          if (item.until !== undefined && frame >= item.until) return null;
          const local = frame - item.at;
          const s = spring({
            frame: local,
            fps,
            config: { damping: 13, stiffness: 175, mass: 0.78 },
          });
          const itemFadeOut =
            item.until !== undefined
              ? interpolate(frame, [item.until - 8, item.until], [1, 0], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })
              : 1;
          const floatY = Math.sin((local + idx * 17) * 0.085) * 4.5;
          const tilt = (isLeft ? -1 : 1) * (idx % 2 === 0 ? 1.3 : -0.9);
          const variant = item.variant ?? 'light';
          const isDanger = variant === 'danger';
          const cardVariant = isDanger ? 'dark' : variant;

          return (
            <div
              key={`${side}-${item.title}-${idx}`}
              style={{
                marginTop: item.y ?? 0,
                opacity: s * itemFadeOut,
                transform: `translateX(${interpolate(s, [0, 1], [isLeft ? -56 : 56, 0])}px) translateY(${floatY}px) scale(${interpolate(s, [0, 1], [0.88, 1])}) rotate(${tilt}deg)`,
              }}
            >
              <GlassCard
                variant={cardVariant}
                style={{
                  padding: '16px 22px',
                  borderRadius: 18,
                  ...(isDanger
                    ? {
                        background: 'linear-gradient(180deg, #DC2626 0%, #B91C1C 100%)',
                        border: '2px solid #FCA5A5',
                        boxShadow: '0 18px 36px rgba(0,0,0,0.45), 0 5px 0 #7F1D1D',
                      }
                    : {}),
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                  {item.icon && (
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        background: isDanger
                          ? 'rgba(255,255,255,0.18)'
                          : cardVariant === 'yellow'
                            ? 'rgba(20,22,27,0.12)'
                            : '#FEF08A',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 24,
                        flexShrink: 0,
                      }}
                    >
                      {item.icon}
                    </div>
                  )}
                  <div style={{ flex: 1 }}>
                    {item.badge && (
                      <div
                        style={{
                          display: 'inline-block',
                          padding: '2px 9px',
                          borderRadius: 6,
                          background: isDanger
                            ? 'rgba(255,255,255,0.22)'
                            : cardVariant === 'yellow'
                              ? 'rgba(20,22,27,0.12)'
                              : '#FEF08A',
                          fontFamily: FONT_MONO,
                          fontSize: 11,
                          fontWeight: 900,
                          color: isDanger ? '#FFFFFF' : COLORS.textDark,
                          letterSpacing: '0.08em',
                          marginBottom: 4,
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
                          lineHeight: 1.38,
                        }}
                      >
                        {item.sub}
                      </div>
                    )}
                  </div>
                </div>
              </GlassCard>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {headerPill && frame >= (headerPill.at ?? 0) && (
        <div
          style={{
            position: 'absolute',
            top: 78,
            left: '50%',
            transform: `translateX(-50%) scale(${interpolate(
              spring({ frame: Math.max(0, frame - (headerPill.at ?? 0)), fps, config: { damping: 14, stiffness: 180 } }),
              [0, 1],
              [0.86, 1],
            )})`,
            opacity: globalExit,
            zIndex: 44,
            pointerEvents: 'none',
          }}
        >
          <GlassCard variant="yellow" style={{ padding: '9px 28px', borderRadius: 999 }}>
            <span style={{ fontFamily: FONT_SANS, fontSize: 22, fontWeight: 900, color: COLORS.textDark }}>
              {headerPill.text}
            </span>
          </GlassCard>
        </div>
      )}

      {leftItems.length > 0 && renderColumn(leftItems, 'left')}
      {rightItems.length > 0 && renderColumn(rightItems, 'right')}

      {/* High-energy angled rubber-stamp / sticker slam overlays */}
      {stamps.map((st, idx) => {
        if (frame < st.at) return null;
        if (st.until !== undefined && frame >= st.until) return null;
        const local = frame - st.at;
        const slam = spring({
          frame: local,
          fps,
          config: { damping: 11, stiffness: 240, mass: 0.65 },
        });
        const fadeOut =
          st.until !== undefined
            ? interpolate(frame, [st.until - 8, st.until], [1, 0], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })
            : 1;
        const isLeft = st.side === 'left';
        const tone = st.tone || 'yellow';
        const bg =
          tone === 'danger'
            ? 'linear-gradient(180deg, #EF4444 0%, #B91C1C 100%)'
            : tone === 'emerald'
              ? 'linear-gradient(180deg, #34D399 0%, #059669 100%)'
              : 'linear-gradient(180deg, #FFE566 0%, #FFD633 100%)';
        const textColor = tone === 'yellow' ? COLORS.textDark : '#FFFFFF';
        const shadowEdge = tone === 'danger' ? '#7F1D1D' : tone === 'emerald' ? '#065F46' : '#C49B0E';
        const rot = st.rotate ?? (isLeft ? -5.5 : 5.5);

        return (
          <div
            key={`stamp-${st.text}-${idx}`}
            style={{
              position: 'absolute',
              top: st.y ?? 520,
              ...(isLeft ? { left: 64 } : { right: 64 }),
              zIndex: 46,
              opacity: slam * fadeOut * globalExit,
              transform: `scale(${interpolate(slam, [0, 1], [1.75, 1])}) rotate(${rot}deg)`,
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                padding: '16px 32px',
                borderRadius: 18,
                background: bg,
                border: '3px solid rgba(255,255,255,0.8)',
                boxShadow: `0 22px 44px rgba(0,0,0,0.48), 0 6px 0 ${shadowEdge}`,
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 40,
                  fontWeight: 900,
                  color: textColor,
                  letterSpacing: '0.04em',
                  lineHeight: 1.05,
                }}
              >
                {st.text}
              </div>
              {st.sub && (
                <div
                  style={{
                    fontFamily: FONT_SANS,
                    fontSize: 17,
                    fontWeight: 800,
                    color: tone === 'yellow' ? 'rgba(20,22,27,0.78)' : 'rgba(255,255,255,0.92)',
                    marginTop: 5,
                  }}
                >
                  {st.sub}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </>
  );
};
