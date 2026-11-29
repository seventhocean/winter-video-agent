import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  OffthreadVideo,
  spring,
  staticFile,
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

export interface SpeakerOverlayProps {
  mode: 'circle-pip' | 'cutout-corner' | 'split-card';
  sourceVideo?: string;
  startFromFrame?: number;
  position?: 'bottom-left' | 'bottom-right' | 'top-right' | 'top-left';
  size?: number;
  accent?: string;
  label?: string;
  // For cutout-corner mode (Vision alpha PNG sequence)
  matteDir?: string;
  matteFrames?: number;
  // For split-card mode ("Tips / Highlights" side-by-side layout)
  cardBadge?: string;
  cardTitle?: string;
  paragraphs?: { text: string; highlight?: string; at?: number }[];
  footerNote?: string;
}

export const SpeakerOverlay: React.FC<SpeakerOverlayProps> = ({
  mode,
  sourceVideo = 'assets/source.mp4',
  startFromFrame = 0,
  position = 'bottom-left',
  size = 228,
  accent = 'cyan',
  label,
  matteDir,
  matteFrames = 180,
  cardBadge = 'PRO TIPS',
  cardTitle = '',
  paragraphs = [],
  footerNote,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const c = resolveAccent(accent);

  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 145 } });
  const exit = interpolate(frame, [durationInFrames - 10, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  if (mode === 'circle-pip') {
    const isLeft = position === 'bottom-left' || position === 'top-left';
    const isTop = position === 'top-right' || position === 'top-left';
    return (
      <div
        style={{
          position: 'absolute',
          ...(isTop ? { top: 44 } : { bottom: 136 }),
          ...(isLeft ? { left: 60 } : { right: 60 }),
          zIndex: 46,
          opacity: enter * exit,
          transform: `scale(${interpolate(enter, [0, 1], [0.72, 1])})`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <div
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            padding: 4,
            background: `linear-gradient(135deg, ${c}, rgba(255,255,255,0.28), ${c})`,
            boxShadow: `0 18px 46px rgba(0,0,0,0.68), 0 0 28px ${c}44`,
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              overflow: 'hidden',
              background: '#090B10',
            }}
          >
            <OffthreadVideo
              src={staticFile(sourceVideo)}
              startFrom={startFromFrame}
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: 'scale(1.18)',
              }}
            />
          </div>
        </div>
        {label && (
          <div
            style={{
              padding: '4px 14px',
              borderRadius: 999,
              background: 'rgba(8, 10, 15, 0.78)',
              border: `1px solid ${c}66`,
              fontFamily: FONT_MONO,
              fontSize: 12,
              fontWeight: 700,
              color: c,
              letterSpacing: '0.1em',
            }}
          >
            {label}
          </div>
        )}
      </div>
    );
  }

  if (mode === 'cutout-corner' && matteDir) {
    const isLeft = position === 'bottom-left';
    const idx = Math.min(Math.max(0, frame), Math.max(0, matteFrames - 1));
    const cutoutW = size || 620;
    const cutoutH = Math.round((cutoutW * 9) / 16);
    return (
      <div
        style={{
          position: 'absolute',
          bottom: 118,
          ...(isLeft ? { left: -16 } : { right: -16 }),
          width: cutoutW,
          height: cutoutH,
          zIndex: 44,
          opacity: enter * exit,
          transform: `translateY(${interpolate(enter, [0, 1], [48, 0])}px)`,
          pointerEvents: 'none',
          filter: 'drop-shadow(0 18px 36px rgba(0, 0, 0, 0.72))',
        }}
      >
        <Img
          src={staticFile(`${matteDir}/frame_${String(idx).padStart(4, '0')}.png`)}
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      </div>
    );
  }

  // Split-card layout: Left rounded talking-head window + Right clean highlighted Tips card
  return (
    <AbsoluteFill style={{ opacity: exit }}>
      <DarkStudioBg accent={c} secondaryAccent={COLORS.emerald} watermarkText="WORKFLOW TIPS  ·  KEY INSIGHT" />
      <div
        style={{
          position: 'absolute',
          inset: '68px 88px 158px 88px',
          display: 'grid',
          gridTemplateColumns: '1.08fr 0.92fr',
          gap: 38,
          alignItems: 'stretch',
        }}
      >
        {/* Left: Crisp Rounded Talking-Head Frame */}
        <div
          style={{
            borderRadius: 24,
            overflow: 'hidden',
            border: `1.5px solid ${c}55`,
            boxShadow: `0 28px 70px rgba(0,0,0,0.68), 0 0 32px ${c}24`,
            opacity: enter,
            transform: `translateX(${interpolate(enter, [0, 1], [-44, 0])}px)`,
            position: 'relative',
          }}
        >
          <OffthreadVideo
            src={staticFile(sourceVideo)}
            startFrom={startFromFrame}
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          {label && (
            <div
              style={{
                position: 'absolute',
                left: 22,
                top: 22,
                padding: '7px 16px',
                borderRadius: 999,
                background: 'rgba(8, 10, 15, 0.74)',
                backdropFilter: 'blur(10px)',
                border: `1px solid ${c}66`,
                fontFamily: FONT_MONO,
                fontSize: 13,
                fontWeight: 700,
                color: c,
              }}
            >
              ● {label}
            </div>
          )}
        </div>

        {/* Right: Editorial Tips / Key Insight Card */}
        <GlassCard
          accentBorder={`${c}55`}
          glow
          style={{
            padding: '40px 42px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: enter,
            transform: `translateX(${interpolate(enter, [0, 1], [44, 0])}px)`,
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-block',
                padding: '7px 18px',
                borderRadius: 999,
                background: c,
                color: '#061018',
                fontFamily: FONT_MONO,
                fontSize: 14,
                fontWeight: 900,
                letterSpacing: '0.14em',
              }}
            >
              {cardBadge}
            </div>
            {cardTitle && (
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 36,
                  fontWeight: 800,
                  color: COLORS.textPrimary,
                  marginTop: 20,
                  lineHeight: 1.3,
                }}
              >
                {cardTitle}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 22, marginTop: 28 }}>
              {paragraphs.map((p, idx) => {
                const start = p.at ?? idx * 14;
                const s = spring({
                  frame: Math.max(0, frame - start),
                  fps,
                  config: { damping: 16, stiffness: 145 },
                });
                const visible = frame >= start;
                const pieces =
                  p.highlight && p.text.includes(p.highlight)
                    ? p.text.split(p.highlight)
                    : null;
                return (
                  <div
                    key={idx}
                    style={{
                      opacity: visible ? s : 0.14,
                      transform: visible ? `translateY(${interpolate(s, [0, 1], [16, 0])}px)` : 'none',
                      padding: '18px 22px',
                      borderRadius: 14,
                      background: 'rgba(255,255,255,0.04)',
                      borderLeft: `4px solid ${c}`,
                      fontFamily: FONT_SANS,
                      fontSize: 23,
                      lineHeight: 1.55,
                      color: COLORS.textPrimary,
                    }}
                  >
                    {pieces ? (
                      <>
                        {pieces[0]}
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 6,
                            background: `${c}2E`,
                            color: c,
                            fontWeight: 800,
                          }}
                        >
                          {p.highlight}
                        </span>
                        {pieces.slice(1).join(p.highlight)}
                      </>
                    ) : (
                      p.text
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {footerNote && (
            <div
              style={{
                paddingTop: 18,
                borderTop: '1px solid rgba(255,255,255,0.08)',
                fontFamily: FONT_MONO,
                fontSize: 14,
                fontWeight: 700,
                color: COLORS.textMuted,
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <span>KEY TAKEAWAY</span>
              <span style={{ color: c }}>{footerNote}</span>
            </div>
          )}
        </GlassCard>
      </div>
    </AbsoluteFill>
  );
};
