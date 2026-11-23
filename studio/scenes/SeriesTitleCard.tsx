import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { COLORS, DarkStudioBg, FONT_MONO, FONT_SANS, GlassCard, resolveAccent } from '../design-system';

export interface SeriesTitleCardProps {
  badge: string;
  title: string;
  watermark?: string;
  accent?: string;
  pills?: string[];
}

export const SeriesTitleCard: React.FC<SeriesTitleCardProps> = ({
  badge,
  title,
  watermark = 'WINTER STUDIO  ·  EPISODE',
  accent = 'cyan',
  pills = [],
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const c = resolveAccent(accent);

  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const exit = interpolate(frame, [durationInFrames - 12, durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
  const lineW = interpolate(frame, [8, 38], [0, 520], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{ opacity: 1 - exit, transform: `scale(${1 + exit * 0.04})` }}>
      <DarkStudioBg accent={c} secondaryAccent={COLORS.amber} watermarkText={watermark} />
      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: 60,
        }}
      >
        <div
          style={{
            opacity: enter,
            transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px)`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 24,
          }}
        >
          <div
            style={{
              padding: '8px 22px',
              borderRadius: 999,
              background: `${c}22`,
              border: `1px solid ${c}70`,
              fontFamily: FONT_MONO,
              fontSize: 16,
              fontWeight: 800,
              letterSpacing: '0.2em',
              color: c,
            }}
          >
            {badge}
          </div>

          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 84,
              fontWeight: 900,
              color: COLORS.textPrimary,
              letterSpacing: '0.04em',
              textAlign: 'center',
              textShadow: '0 10px 40px rgba(0,0,0,0.65)',
            }}
          >
            {title}
          </div>

          <div
            style={{
              width: lineW,
              height: 3,
              borderRadius: 2,
              background: `linear-gradient(90deg, transparent, ${c}, ${COLORS.emerald}, transparent)`,
              boxShadow: `0 0 20px ${c}`,
            }}
          />

          {pills.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginTop: 8 }}>
              {pills.map((p, idx) => (
                <React.Fragment key={p}>
                  <GlassCard accentBorder={`${c}66`} style={{ padding: '14px 28px', borderRadius: 14 }}>
                    <span style={{ fontFamily: FONT_SANS, fontSize: 24, fontWeight: 700, color: COLORS.textPrimary }}>
                      {p}
                    </span>
                  </GlassCard>
                  {idx < pills.length - 1 && (
                    <span style={{ fontFamily: FONT_MONO, fontSize: 24, color: c }}>→</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
