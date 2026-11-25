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
  ChapterBadge,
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
  kicker: string;
  title: string;
  watermark?: string;
  steps: TimelineFlowStep[];
}

export const TimelineFlow: React.FC<TimelineFlowProps> = ({
  number = '01',
  kicker,
  title,
  watermark = 'WORKFLOW OVERVIEW  ·  END TO END',
  steps,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });

  // Progress bar advances across steps
  const lastAt = steps.length > 0 ? Math.max(...steps.map((s) => s.at)) : 60;
  const lineProgress = interpolate(frame, [6, Math.max(24, lastAt + 14)], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // Determine latest active step
  let currentIdx = -1;
  steps.forEach((s, idx) => {
    if (frame >= s.at) currentIdx = idx;
  });

  return (
    <AbsoluteFill>
      <DarkStudioBg accent={COLORS.cyan} secondaryAccent={COLORS.emerald} watermarkText={watermark} />

      <div
        style={{
          position: 'absolute',
          inset: '58px 86px 248px 86px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ opacity: enter }}>
          <ChapterBadge number={number} kicker={kicker} title={title} accent={COLORS.cyan} />
        </div>

        {/* Horizontal Timeline Connector + Cards */}
        <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 36 }}>
          {/* Connecting Progress Rail */}
          <div
            style={{
              position: 'relative',
              height: 4,
              margin: '0 80px',
              borderRadius: 99,
              background: 'rgba(255,255,255,0.12)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${lineProgress}%`,
                height: '100%',
                background: `linear-gradient(90deg, ${COLORS.cyan}, ${COLORS.emerald}, ${COLORS.amber})`,
                boxShadow: `0 0 18px ${COLORS.cyan}`,
              }}
            />
          </div>

          {/* Step Cards Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${steps.length}, 1fr)`,
              gap: 24,
              alignItems: 'stretch',
            }}
          >
            {steps.map((st, idx) => {
              const col = resolveAccent(st.accent || (idx % 2 === 0 ? 'cyan' : 'emerald'));
              const active = frame >= st.at;
              const isCurrent = idx === currentIdx;
              const s = spring({
                frame: Math.max(0, frame - st.at),
                fps,
                config: { damping: 15, stiffness: 155 },
              });
              return (
                <GlassCard
                  key={st.num}
                  accentBorder={isCurrent ? col : active ? `${col}66` : 'rgba(255,255,255,0.08)'}
                  glow={isCurrent}
                  style={{
                    padding: '32px 28px',
                    minHeight: 330,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    opacity: active ? s : 0.22,
                    transform: active
                      ? `translateY(${interpolate(s, [0, 1], [32, 0]) + (isCurrent ? -12 : 0)}px) scale(${isCurrent ? 1.03 : 1})`
                      : 'none',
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
                          color: col,
                          textShadow: active ? `0 0 24px ${col}55` : 'none',
                        }}
                      >
                        {st.num}
                      </span>
                      <span
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          background: active ? col : 'rgba(255,255,255,0.18)',
                          boxShadow: isCurrent ? `0 0 16px ${col}` : 'none',
                        }}
                      />
                    </div>
                    <div
                      style={{
                        fontFamily: FONT_MONO,
                        fontSize: 13,
                        fontWeight: 700,
                        letterSpacing: '0.16em',
                        color: col,
                        marginTop: 18,
                      }}
                    >
                      {st.en}
                    </div>
                    <div
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 30,
                        fontWeight: 800,
                        color: COLORS.textPrimary,
                        marginTop: 6,
                      }}
                    >
                      {st.title}
                    </div>
                  </div>

                  <div
                    style={{
                      paddingTop: 16,
                      borderTop: '1px solid rgba(255,255,255,0.08)',
                      fontFamily: FONT_SANS,
                      fontSize: 18,
                      lineHeight: 1.5,
                      color: COLORS.textSecondary,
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
