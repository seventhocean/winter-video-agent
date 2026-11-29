import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, DarkStudioBg, FONT_MONO, FONT_SANS, GlassCard } from '../design-system';

export interface ContrastSideSpec {
  badge: string;
  icon: string;
  title: string;
  points: string[];
  stamp?: string;
  tone: 'good' | 'bad' | 'neutral';
}

export interface ContrastCardsProps {
  title: string;
  watermark?: string;
  left: ContrastSideSpec;
  right: ContrastSideSpec;
  revealRightAt?: number;
  stampAt?: number;
  footerBanner?: string;
}

export const ContrastCards: React.FC<ContrastCardsProps> = ({
  title,
  watermark = 'WINTER  ORIGINAL',
  left,
  right,
  revealRightAt = 24,
  stampAt = 48,
  footerBanner,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const leftEnter = spring({ frame, fps, config: { damping: 14, stiffness: 150 } });
  const rightEnter = spring({
    frame: Math.max(0, frame - revealRightAt),
    fps,
    config: { damping: 14, stiffness: 155 },
  });
  const stampEnter = spring({
    frame: Math.max(0, frame - stampAt),
    fps,
    config: { damping: 11, stiffness: 230, mass: 0.7 },
  });

  const renderCard = (side: ContrastSideSpec, anim: number, tilt: number, isRight: boolean) => {
    const isBad = side.tone === 'bad';
    const isGood = side.tone === 'good';
    const variant = isGood ? 'yellow' : isBad ? 'dark' : 'light';
    const isDarkSurface = isBad;

    return (
      <div
        style={{
          position: 'relative',
          opacity: isRight && frame < revealRightAt ? 0.16 : anim,
          transform: `translateY(${interpolate(anim, [0, 1], [36, 0])}px) rotate(${tilt}deg) scale(${isGood && anim > 0.5 ? 1.03 : 1})`,
        }}
      >
        <GlassCard
          variant={variant}
          style={{
            height: footerBanner ? 480 : 540,
            padding: '32px 36px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            ...(isBad
              ? {
                  background: 'linear-gradient(180deg, #2D2227 0%, #20181C 100%)',
                  border: '2px solid rgba(248, 113, 113, 0.55)',
                  boxShadow: '0 22px 48px rgba(0,0,0,0.52), 0 7px 0 #150F12',
                }
              : {}),
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                style={{
                  padding: '5px 15px',
                  borderRadius: 999,
                  background: isBad
                    ? '#DC2626'
                    : isGood
                      ? 'rgba(20,22,27,0.14)'
                      : '#E5E7EB',
                  fontFamily: FONT_MONO,
                  fontSize: 13,
                  fontWeight: 900,
                  color: isBad ? '#FFFFFF' : COLORS.textDark,
                  letterSpacing: '0.08em',
                }}
              >
                {side.badge}
              </span>
              <span style={{ fontSize: 44, lineHeight: 1 }}>{side.icon}</span>
            </div>

            <div
              style={{
                fontFamily: FONT_SANS,
                fontSize: 38,
                fontWeight: 900,
                color: isDarkSurface ? '#FFFFFF' : COLORS.textDark,
                marginTop: 22,
                lineHeight: 1.2,
              }}
            >
              {side.title}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 26 }}>
              {side.points.map((pt, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '13px 18px',
                    borderRadius: 12,
                    background: isDarkSurface
                      ? 'rgba(255,255,255,0.06)'
                      : isGood
                        ? 'rgba(255,255,255,0.58)'
                        : '#F3F4F6',
                    fontFamily: FONT_SANS,
                    fontSize: 21,
                    fontWeight: 700,
                    color: isDarkSurface ? 'rgba(255,255,255,0.92)' : COLORS.textDark,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <span style={{ fontWeight: 900, color: isBad ? '#F87171' : isGood ? '#15803D' : '#64748B' }}>
                    {isBad ? '✕' : '✓'}
                  </span>
                  <span>{pt}</span>
                </div>
              ))}
            </div>
          </div>

          {side.stamp && frame >= stampAt && (
            <div
              style={{
                alignSelf: 'flex-end',
                opacity: stampEnter,
                transform: `scale(${interpolate(stampEnter, [0, 1], [1.8, 1])}) rotate(${isBad ? -4 : 3}deg)`,
                padding: '10px 24px',
                borderRadius: 14,
                background: isBad ? '#DC2626' : '#14161B',
                border: '2px solid rgba(255,255,255,0.5)',
                color: isBad ? '#FFFFFF' : COLORS.yellow,
                fontFamily: FONT_SANS,
                fontSize: 24,
                fontWeight: 900,
                boxShadow: '0 12px 26px rgba(0,0,0,0.42)',
              }}
            >
              {side.stamp}
            </div>
          )}
        </GlassCard>
      </div>
    );
  };

  return (
    <AbsoluteFill>
      <DarkStudioBg watermarkText={watermark} />
      <div
        style={{
          position: 'absolute',
          inset: '86px 94px 160px 94px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 20,
        }}
      >
        <div style={{ opacity: leftEnter }}>
          <GlassCard variant="light" style={{ padding: '10px 34px', borderRadius: 999 }}>
            <span style={{ fontFamily: FONT_SANS, fontSize: 26, fontWeight: 900, color: COLORS.textDark }}>
              {title}
            </span>
          </GlassCard>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 104px 1fr',
            gap: 18,
            alignItems: 'center',
            width: '100%',
            flex: 1,
          }}
        >
          {renderCard(left, leftEnter, -1.2, false)}

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              opacity: rightEnter,
              transform: `scale(${interpolate(rightEnter, [0, 1], [0.6, 1])})`,
            }}
          >
            <GlassCard
              variant="yellow"
              style={{
                width: 82,
                height: 82,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: FONT_MONO,
                fontSize: 30,
                fontWeight: 900,
                color: COLORS.textDark,
              }}
            >
              VS
            </GlassCard>
          </div>

          {renderCard(right, rightEnter, 1.2, true)}
        </div>

        {footerBanner && (
          <GlassCard variant="yellow" style={{ padding: '11px 32px', borderRadius: 16, opacity: rightEnter }}>
            <span style={{ fontFamily: FONT_SANS, fontSize: 22, fontWeight: 900, color: COLORS.textDark }}>
              {footerBanner}
            </span>
          </GlassCard>
        )}
      </div>
    </AbsoluteFill>
  );
};
