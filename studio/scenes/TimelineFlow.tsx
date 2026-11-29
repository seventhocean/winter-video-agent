import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  COLORS,
  DarkStudioBg,
  FONT_MONO,
  FONT_SANS,
  GlassCard,
  resolveAccent,
} from '../design-system';

export interface TimelineFlowStep {
  num: string;
  title: string;
  en: string;
  desc: string;
  accent?: string;
  at: number;
}

export interface TimelineFlowProps {
  number?: string;
  kicker?: string;
  title: string;
  watermark?: string;
  steps: TimelineFlowStep[];
}

const TILTS = [-1.1, 0.5, 1.1, -0.8];

export const TimelineFlow: React.FC<TimelineFlowProps> = ({
  title,
  watermark = 'WINTER  ORIGINAL',
  steps,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });

  const lastAt = steps.length > 0 ? Math.max(...steps.map((s) => s.at)) : 60;
  const lineProgress = interpolate(frame, [6, Math.max(24, lastAt + 14)], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  let currentIdx = -1;
  steps.forEach((s, idx) => {
    if (frame >= s.at) currentIdx = idx;
  });

  return (
    <AbsoluteFill>
      <DarkStudioBg watermarkText={watermark} />

      <div
        style={{
          position: 'absolute',
          inset: '86px 88px 168px 88px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 24,
        }}
      >
        <div style={{ opacity: enter }}>
          <GlassCard variant="yellow" style={{ padding: '11px 34px', borderRadius: 999 }}>
            <span style={{ fontFamily: FONT_SANS, fontSize: 27, fontWeight: 900, color: COLORS.textDark }}>
              {title}
            </span>
          </GlassCard>
        </div>

        {/* Horizontal Progress Rail + Tactile Cards */}
        <div style={{ position: 'relative', flex: 1, width: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 32 }}>
          <div
            style={{
              position: 'relative',
              height: 6,
              margin: '0 76px',
              borderRadius: 99,
              background: 'rgba(255,255,255,0.14)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${lineProgress}%`,
                height: '100%',
                background: `linear-gradient(90deg, ${COLORS.yellow}, ${COLORS.cyan}, ${COLORS.emerald})`,
              }}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${steps.length}, 1fr)`,
              gap: 28,
              alignItems: 'stretch',
            }}
          >
            {steps.map((st, idx) => {
              const active = frame >= st.at;
              const isCurrent = idx === currentIdx;
              const s = spring({
                frame: Math.max(0, frame - st.at),
                fps,
                config: { damping: 14, stiffness: 155 },
              });
              const tilt = TILTS[idx % TILTS.length];
              return (
                <GlassCard
                  key={st.num}
                  variant={isCurrent ? 'yellow' : 'light'}
                  style={{
                    padding: '32px 28px',
                    minHeight: 340,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    opacity: active ? s : 0.22,
                    transform: active
                      ? `translateY(${interpolate(s, [0, 1], [32, 0]) + (isCurrent ? -10 : 0)}px) rotate(${tilt}deg) scale(${isCurrent ? 1.03 : 0.99})`
                      : `rotate(${tilt}deg)`,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: 44,
                          fontWeight: 900,
                          lineHeight: 1,
                          color: COLORS.textDark,
                        }}
                      >
                        {st.num}
                      </span>
                      <span
                        style={{
                          padding: '4px 12px',
                          borderRadius: 999,
                          background: isCurrent ? 'rgba(20,22,27,0.14)' : '#FEF08A',
                          fontFamily: FONT_MONO,
                          fontSize: 12,
                          fontWeight: 900,
                          color: COLORS.textDark,
                          letterSpacing: '0.08em',
                        }}
                      >
                        {st.en}
                      </span>
                    </div>
                    <div
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 31,
                        fontWeight: 900,
                        color: COLORS.textDark,
                        marginTop: 22,
                        lineHeight: 1.25,
                      }}
                    >
                      {st.title}
                    </div>
                  </div>

                  <div
                    style={{
                      paddingTop: 16,
                      borderTop: '1px solid rgba(20,22,27,0.12)',
                      fontFamily: FONT_SANS,
                      fontSize: 19,
                      fontWeight: 600,
                      lineHeight: 1.5,
                      color: 'rgba(20, 22, 27, 0.78)',
                    }}
                  >
                    {st.desc}
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
