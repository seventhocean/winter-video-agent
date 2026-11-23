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
} from '../design-system';

export interface DualCompareProps {
  number?: string;
  kicker: string;
  title: string;
  watermark?: string;
  leftUrl: string;
  leftLabel: string;
  leftHeading: string;
  leftBadges?: string[];
  packetLabel: string;
  rightLabel: string;
  failAt?: number;
  failStamp: string;
  failDetail: string;
  failCode?: string;
}

export const DualCompareScene: React.FC<DualCompareProps> = ({
  number = '00',
  kicker,
  title,
  watermark = 'LOCALHOST  ·  CONNECTION REFUSED',
  leftUrl,
  leftLabel,
  leftHeading,
  leftBadges = ['UI Ready', 'API Ready', 'DB Ready'],
  packetLabel,
  rightLabel,
  failAt = 128,
  failStamp,
  failDetail,
  failCode = 'ERR_CONNECTION_REFUSED',
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const packetProgress = interpolate(frame, [46, 94], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const hitFail = frame >= failAt;
  const stampSpring = spring({
    frame: Math.max(0, frame - failAt),
    fps,
    config: { damping: 12, stiffness: 220, mass: 0.7 },
  });
  const shakeX =
    frame >= failAt && frame < failAt + 12
      ? Math.sin((frame - failAt) * 2.4) * interpolate(frame, [failAt, failAt + 12], [14, 0])
      : 0;

  const exit = interpolate(frame, [durationInFrames - 12, durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });

  const dashOffset = -frame * 5;

  return (
    <AbsoluteFill
      style={{
        opacity: 1 - exit,
        transform: `translateX(${shakeX}px) scale(${1 + exit * 0.03})`,
      }}
    >
      <DarkStudioBg
        accent={hitFail ? COLORS.rose : COLORS.cyan}
        secondaryAccent={COLORS.emerald}
        watermarkText={watermark}
      />

      <div
        style={{
          position: 'absolute',
          inset: '58px 90px 136px 90px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: enter }}>
          <ChapterBadge
            number={number}
            kicker={kicker}
            title={title}
            accent={hitFail ? COLORS.rose : COLORS.cyan}
          />
          <div
            style={{
              padding: '10px 20px',
              borderRadius: 999,
              background: hitFail ? 'rgba(244, 63, 94, 0.16)' : 'rgba(16, 185, 129, 0.14)',
              border: `1px solid ${hitFail ? 'rgba(244, 63, 94, 0.5)' : 'rgba(16, 185, 129, 0.4)'}`,
              fontFamily: FONT_MONO,
              fontSize: 15,
              fontWeight: 700,
              color: hitFail ? COLORS.rose : COLORS.emerald,
            }}
          >
            {hitFail ? `✕ ${failCode}` : '● LOCAL RUNNING'}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 220px 1fr',
            alignItems: 'center',
            gap: 20,
            flex: 1,
            marginTop: 30,
            perspective: 1400,
          }}
        >
          {/* LEFT Browser */}
          <GlassCard
            accentBorder="rgba(16, 185, 129, 0.45)"
            glow
            style={{
              height: 560,
              display: 'flex',
              flexDirection: 'column',
              opacity: enter,
              transform: `translateX(${interpolate(enter, [0, 1], [-60, 0])}px) rotateY(4deg)`,
            }}
          >
            <div
              style={{
                padding: '16px 22px',
                background: 'rgba(255,255,255,0.04)',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FF5F57' }} />
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FEBC2E' }} />
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#28C840' }} />
              </div>
              <div
                style={{
                  flex: 1,
                  padding: '7px 16px',
                  borderRadius: 9,
                  background: 'rgba(0,0,0,0.4)',
                  border: '1px solid rgba(16,185,129,0.35)',
                  fontFamily: FONT_MONO,
                  fontSize: 15,
                  color: COLORS.emerald,
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>{leftUrl}</span>
                <span>200 OK</span>
              </div>
            </div>

            <div style={{ padding: 30, flex: 1, display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontFamily: FONT_MONO, fontSize: 12, color: COLORS.emerald, letterSpacing: '0.14em' }}>
                    {leftLabel}
                  </div>
                  <div style={{ fontFamily: FONT_SANS, fontSize: 28, fontWeight: 800, color: COLORS.textPrimary, marginTop: 4 }}>
                    {leftHeading}
                  </div>
                </div>
                <div
                  style={{
                    padding: '6px 14px',
                    borderRadius: 999,
                    background: 'rgba(16,185,129,0.16)',
                    color: COLORS.emerald,
                    fontFamily: FONT_MONO,
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  ● LIVE
                </div>
              </div>

              <div
                style={{
                  flex: 1,
                  borderRadius: 14,
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  padding: 22,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: `repeat(${leftBadges.length}, 1fr)`, gap: 14 }}>
                  {leftBadges.map((t) => (
                    <div
                      key={t}
                      style={{
                        padding: '14px 16px',
                        borderRadius: 10,
                        background: 'rgba(16,185,129,0.09)',
                        border: '1px solid rgba(16,185,129,0.22)',
                        fontFamily: FONT_MONO,
                        fontSize: 14,
                        fontWeight: 700,
                        color: '#A7F3D0',
                      }}
                    >
                      ✓ {t}
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 150 }}>
                  {[42, 68, 55, 86, 74, 96, 82, 92].map((h, i) => (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        height: `${h * interpolate(enter, [0, 1], [0.2, 1])}%`,
                        borderRadius: '8px 8px 3px 3px',
                        background:
                          i === 5
                            ? 'linear-gradient(180deg, #34D399, #059669)'
                            : 'linear-gradient(180deg, rgba(56,189,248,0.65), rgba(56,189,248,0.18))',
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </GlassCard>

          {/* CENTER Trajectory */}
          <div style={{ position: 'relative', height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="220" height="120" viewBox="0 0 220 120" fill="none">
              <path
                d="M 0 60 L 220 60"
                stroke={hitFail ? 'rgba(244,63,94,0.35)' : 'rgba(56,189,248,0.3)'}
                strokeWidth="3"
                strokeDasharray="10 10"
                strokeDashoffset={dashOffset}
              />
            </svg>
            {frame >= 46 && (
              <div
                style={{
                  position: 'absolute',
                  left: interpolate(packetProgress, [0, 1], [-10, 76]),
                  padding: '8px 16px',
                  borderRadius: 999,
                  background: hitFail ? COLORS.rose : COLORS.cyan,
                  color: '#061018',
                  fontFamily: FONT_MONO,
                  fontSize: 14,
                  fontWeight: 800,
                  boxShadow: hitFail
                    ? '0 0 28px rgba(244,63,94,0.75)'
                    : '0 0 28px rgba(56,189,248,0.7)',
                  whiteSpace: 'nowrap',
                }}
              >
                {hitFail ? '✕ BLOCKED' : `${packetLabel} →`}
              </div>
            )}
          </div>

          {/* RIGHT Browser */}
          <GlassCard
            accentBorder={hitFail ? 'rgba(244, 63, 94, 0.7)' : 'rgba(255, 255, 255, 0.12)'}
            glow={hitFail}
            style={{
              height: 560,
              display: 'flex',
              flexDirection: 'column',
              opacity: interpolate(frame, [38, 56], [0.25, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
              transform: `translateX(${interpolate(enter, [0, 1], [60, 0])}px) rotateY(-4deg)`,
            }}
          >
            <div
              style={{
                padding: '16px 22px',
                background: 'rgba(255,255,255,0.04)',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FF5F57' }} />
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FEBC2E' }} />
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#28C840' }} />
              </div>
              <div
                style={{
                  flex: 1,
                  padding: '7px 16px',
                  borderRadius: 9,
                  background: 'rgba(0,0,0,0.4)',
                  border: hitFail ? '1px solid rgba(244,63,94,0.65)' : '1px solid rgba(255,255,255,0.1)',
                  fontFamily: FONT_MONO,
                  fontSize: 15,
                  color: hitFail ? COLORS.rose : COLORS.textMuted,
                }}
              >
                {frame >= 94 ? leftUrl : '等待打开链接...'}
              </div>
            </div>

            <div
              style={{
                flex: 1,
                padding: 36,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 20,
              }}
            >
              <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: COLORS.textMuted, letterSpacing: '0.16em' }}>
                {rightLabel}
              </div>

              {!hitFail ? (
                <div style={{ fontFamily: FONT_SANS, fontSize: 24, color: COLORS.textSecondary }}>
                  {frame >= 94 ? `正在尝试连接 ${packetLabel} ...` : '收到分享链接'}
                </div>
              ) : (
                <>
                  <div
                    style={{
                      transform: `scale(${interpolate(stampSpring, [0, 1], [1.9, 1])}) rotate(-3deg)`,
                      opacity: stampSpring,
                      padding: '22px 46px',
                      borderRadius: 18,
                      border: `4px solid ${COLORS.rose}`,
                      background: 'rgba(244, 63, 94, 0.16)',
                      boxShadow: '0 0 60px rgba(244, 63, 94, 0.45)',
                    }}
                  >
                    <div
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 82,
                        fontWeight: 900,
                        color: '#FDA4AF',
                        letterSpacing: '0.12em',
                        lineHeight: 1.05,
                        textShadow: '0 0 26px rgba(244,63,94,0.75)',
                      }}
                    >
                      {failStamp}
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 16,
                      color: 'rgba(253, 164, 175, 0.8)',
                      marginTop: 8,
                    }}
                  >
                    {failDetail}
                  </div>
                </>
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </AbsoluteFill>
  );
};
