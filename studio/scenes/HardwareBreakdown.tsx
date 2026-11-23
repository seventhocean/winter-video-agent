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

export interface HardwareSpecItem {
  label: string;
  value: string;
  sub: string;
  bayTag: string;
  color: string;
  at: number;
}

export interface HardwareBreakdownProps {
  number?: string;
  kicker: string;
  title: string;
  chassisLabel?: string;
  watermark?: string;
  specs: HardwareSpecItem[];
  excluded?: {
    showAt: number;
    strikeAt: number;
    items: { title: string; en: string; icon: string }[];
    summary: string;
  };
}

export const HardwareBreakdown: React.FC<HardwareBreakdownProps> = ({
  number = '01',
  kicker,
  title,
  chassisLabel = 'CLOUD NODE · 01',
  watermark = 'CLOUD SERVER  ·  HEADLESS PC',
  specs,
  excluded,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const fanRot = frame * 11;

  const periphIn = excluded
    ? spring({ frame: Math.max(0, frame - excluded.showAt), fps, config: { damping: 16, stiffness: 150 } })
    : 0;
  const strikeProgress = excluded
    ? interpolate(frame, [excluded.strikeAt, excluded.strikeAt + 18], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      })
    : 0;
  const isHeadless = excluded ? frame >= excluded.strikeAt + 8 : false;

  return (
    <AbsoluteFill>
      <DarkStudioBg
        accent={COLORS.cyan}
        secondaryAccent={isHeadless ? COLORS.emerald : COLORS.amber}
        watermarkText={watermark}
      />

      <div
        style={{
          position: 'absolute',
          inset: '56px 90px 136px 90px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: enter }}>
          <ChapterBadge number={number} kicker={kicker} title={title} accent={COLORS.cyan} />
          <div
            style={{
              padding: '10px 20px',
              borderRadius: 999,
              background: isHeadless ? 'rgba(16, 185, 129, 0.16)' : 'rgba(56, 189, 248, 0.14)',
              border: `1px solid ${isHeadless ? 'rgba(16, 185, 129, 0.5)' : 'rgba(56, 189, 248, 0.4)'}`,
              fontFamily: FONT_MONO,
              fontSize: 15,
              fontWeight: 700,
              color: isHeadless ? COLORS.emerald : COLORS.cyan,
            }}
          >
            {isHeadless ? '● HEADLESS · 纯净无外设运行' : 'ARCHITECTURE · 硬件拆解'}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: excluded ? '380px 1fr 370px' : '400px 1fr',
            gap: 36,
            alignItems: 'center',
            flex: 1,
            marginTop: 26,
          }}
        >
          {/* Chassis */}
          <div
            style={{
              opacity: enter,
              transform: `scale(${interpolate(enter, [0, 1], [0.9, 1])})`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <GlassCard
              accentBorder={isHeadless ? 'rgba(16,185,129,0.55)' : 'rgba(56,189,248,0.4)'}
              glow
              style={{
                width: 330,
                height: 490,
                padding: 28,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                background:
                  'linear-gradient(170deg, rgba(24, 32, 48, 0.95) 0%, rgba(12, 16, 26, 0.98) 100%)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 800, color: COLORS.cyan, letterSpacing: '0.16em' }}>
                  {chassisLabel}
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS.emerald, boxShadow: `0 0 10px ${COLORS.emerald}` }} />
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS.cyan }} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: 26, margin: '12px 0' }}>
                {[0, 1].map((idx) => (
                  <div
                    key={idx}
                    style={{
                      width: 108,
                      height: 108,
                      borderRadius: '50%',
                      border: '2px solid rgba(56,189,248,0.35)',
                      background: 'rgba(6, 10, 18, 0.9)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: 'inset 0 0 24px rgba(56,189,248,0.18)',
                    }}
                  >
                    <svg
                      width="84"
                      height="84"
                      viewBox="0 0 84 84"
                      style={{ transform: `rotate(${fanRot * (idx === 0 ? 1 : -1)}deg)` }}
                    >
                      {[0, 60, 120, 180, 240, 300].map((deg) => (
                        <path
                          key={deg}
                          d="M42 42 C 48 22, 62 18, 66 28 C 60 36, 52 40, 42 42 Z"
                          fill="rgba(56,189,248,0.55)"
                          transform={`rotate(${deg} 42 42)`}
                        />
                      ))}
                      <circle cx="42" cy="42" r="10" fill="#0F172A" stroke={COLORS.cyan} strokeWidth="2" />
                    </svg>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {specs.map((sp) => {
                  const col = resolveAccent(sp.color);
                  const active = frame >= sp.at;
                  return (
                    <div
                      key={sp.bayTag}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 10,
                        background: active ? `${col}1A` : 'rgba(255,255,255,0.03)',
                        border: `1px solid ${active ? `${col}66` : 'rgba(255,255,255,0.07)'}`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 700, color: active ? '#FFFFFF' : COLORS.textMuted }}>
                        {sp.bayTag}
                      </span>
                      <div
                        style={{
                          width: 44,
                          height: 5,
                          borderRadius: 99,
                          background: active ? col : 'rgba(255,255,255,0.1)',
                          boxShadow: active ? `0 0 12px ${col}` : 'none',
                        }}
                      />
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  paddingTop: 14,
                  borderTop: '1px solid rgba(255,255,255,0.08)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontFamily: FONT_MONO,
                  fontSize: 12,
                  color: COLORS.emerald,
                }}
              >
                <span>UPTIME 99.99%</span>
                <span>24×7 ONLINE</span>
              </div>
            </GlassCard>
          </div>

          {/* Spec Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {specs.map((sp) => {
              const col = resolveAccent(sp.color);
              const visible = frame >= sp.at;
              const anim = spring({
                frame: Math.max(0, frame - sp.at),
                fps,
                config: { damping: 16, stiffness: 160 },
              });
              return (
                <GlassCard
                  key={sp.label}
                  accentBorder={visible ? `${col}70` : 'rgba(255,255,255,0.08)'}
                  glow={visible}
                  style={{
                    padding: '24px 30px',
                    opacity: visible ? anim : 0.16,
                    transform: visible ? `translateX(${interpolate(anim, [0, 1], [-36, 0])}px)` : 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontFamily: FONT_MONO, fontSize: 14, fontWeight: 800, color: col, letterSpacing: '0.12em' }}>
                      {sp.label}
                    </div>
                    <div style={{ fontFamily: FONT_SANS, fontSize: 18, color: COLORS.textSecondary, marginTop: 6 }}>
                      {sp.sub}
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 40,
                      fontWeight: 800,
                      color: COLORS.textPrimary,
                      textShadow: visible ? `0 0 24px ${col}55` : 'none',
                    }}
                  >
                    {sp.value}
                  </div>
                </GlassCard>
              );
            })}
          </div>

          {/* Excluded Peripherals */}
          {excluded && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 22,
                opacity: frame >= excluded.showAt ? periphIn : 0,
                transform: `translateY(${interpolate(periphIn, [0, 1], [30, 0])}px)`,
              }}
            >
              {excluded.items.map((item) => (
                <GlassCard
                  key={item.title}
                  accentBorder={isHeadless ? 'rgba(244, 63, 94, 0.5)' : 'rgba(255, 255, 255, 0.14)'}
                  style={{
                    padding: '30px 28px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    opacity: isHeadless ? 0.58 : 1,
                    position: 'relative',
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: FONT_MONO,
                        fontSize: 12,
                        fontWeight: 800,
                        color: isHeadless ? COLORS.rose : COLORS.textMuted,
                        letterSpacing: '0.14em',
                      }}
                    >
                      {item.en}
                    </div>
                    <div style={{ fontFamily: FONT_SANS, fontSize: 30, fontWeight: 800, color: COLORS.textPrimary, marginTop: 4 }}>
                      {item.title}
                    </div>
                  </div>
                  <div style={{ fontSize: 42, filter: isHeadless ? 'grayscale(1)' : 'none' }}>{item.icon}</div>

                  {strikeProgress > 0 && (
                    <svg
                      width="100%"
                      height="100%"
                      viewBox="0 0 360 130"
                      preserveAspectRatio="none"
                      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
                    >
                      <line
                        x1="24"
                        y1="108"
                        x2={24 + 312 * strikeProgress}
                        y2={108 - 86 * strikeProgress}
                        stroke={COLORS.rose}
                        strokeWidth="6"
                        strokeLinecap="round"
                        style={{ filter: 'drop-shadow(0 0 12px rgba(244,63,94,0.85))' }}
                      />
                    </svg>
                  )}
                </GlassCard>
              ))}

              {isHeadless && (
                <div
                  style={{
                    padding: '14px 20px',
                    borderRadius: 14,
                    background: 'rgba(16, 185, 129, 0.14)',
                    border: '1px solid rgba(16, 185, 129, 0.45)',
                    fontFamily: FONT_SANS,
                    fontSize: 17,
                    fontWeight: 700,
                    color: '#A7F3D0',
                    textAlign: 'center',
                  }}
                >
                  {excluded.summary}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};
