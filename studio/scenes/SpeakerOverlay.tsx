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
  objectPosition?: string;
  zoom?: number;
  // For cutout-corner mode (Vision alpha PNG sequence)
  matteDir?: string;
  matteFrames?: number;
  offsetX?: number;
  offsetY?: number;
  // For split-card mode ("Tips / Highlights" or tall vertical image side-by-side layout)
  cardBadge?: string;
  cardTitle?: string;
  paragraphs?: { text: string; highlight?: string; at?: number }[];
  footerNote?: string;
  rightImage?: string;
  rightImageTitle?: string;
}

export const SpeakerOverlay: React.FC<SpeakerOverlayProps> = ({
  mode,
  sourceVideo = 'assets/source.mp4',
  startFromFrame = 0,
  position = 'bottom-left',
  size = 228,
  accent = 'yellow',
  label,
  objectPosition = '50% 35%',
  zoom = 1.24,
  matteDir,
  matteFrames = 180,
  offsetX = 0,
  offsetY = 0,
  cardBadge = 'PRO TIPS',
  cardTitle = '',
  paragraphs = [],
  footerNote,
  rightImage,
  rightImageTitle,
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
            padding: 3,
            background: 'rgba(255, 255, 255, 0.28)',
            boxShadow: '0 16px 40px rgba(0,0,0,0.58)',
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              overflow: 'hidden',
              background: '#141518',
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
                objectPosition,
                transform: `scale(${zoom})`,
                transformOrigin: objectPosition,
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
          bottom: 120 + offsetY,
          ...(isLeft ? { left: -16 + offsetX } : { right: -16 - offsetX }),
          width: cutoutW,
          height: cutoutH,
          zIndex: 44,
          opacity: enter * exit,
          transform: `translateY(${interpolate(enter, [0, 1], [44, 0])}px)`,
          pointerEvents: 'none',
          filter: 'drop-shadow(0 16px 32px rgba(0, 0, 0, 0.56))',
        }}
      >
        <Img
          src={staticFile(`${matteDir}/frame_${String(idx).padStart(4, '0')}.png`)}
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      </div>
    );
  }

  // Split-card layout: Left rounded talking-head window + Right clean tactile card OR vertical cheatsheet image
  return (
    <AbsoluteFill style={{ opacity: exit }}>
      <DarkStudioBg watermarkText="WINTER  ORIGINAL" />
      <div
        style={{
          position: 'absolute',
          inset: '82px 84px 160px 84px',
          display: 'grid',
          gridTemplateColumns: rightImage ? '1.15fr 0.85fr' : '1.08fr 0.92fr',
          gap: 36,
          alignItems: 'stretch',
        }}
      >
        {/* Left: Crisp Rounded Talking-Head Frame */}
        <GlassCard
          variant="light"
          style={{
            padding: 8,
            opacity: enter,
            transform: `translateX(${interpolate(enter, [0, 1], [-44, 0])}px) rotate(-0.7deg)`,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ flex: 1, borderRadius: 14, overflow: 'hidden', position: 'relative', background: '#141518' }}>
            <OffthreadVideo
              src={staticFile(sourceVideo)}
              startFrom={startFromFrame}
              muted
              style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition }}
            />
            {label && (
              <div
                style={{
                  position: 'absolute',
                  left: 20,
                  top: 20,
                  padding: '6px 18px',
                  borderRadius: 999,
                  background: COLORS.yellow,
                  fontFamily: FONT_SANS,
                  fontSize: 16,
                  fontWeight: 900,
                  color: COLORS.textDark,
                  boxShadow: '0 8px 20px rgba(0,0,0,0.35)',
                }}
              >
                {label}
              </div>
            )}
          </div>
        </GlassCard>

        {/* Right: Either tall vertical image showcase (e.g. outro cheatsheet) OR tactile Tips Card */}
        {rightImage ? (
          <GlassCard
            variant="light"
            style={{
              display: 'flex',
              flexDirection: 'column',
              opacity: enter,
              transform: `translateX(${interpolate(enter, [0, 1], [44, 0])}px) rotate(0.9deg)`,
            }}
          >
            <div
              style={{
                padding: '12px 20px',
                background: COLORS.yellow,
                borderBottom: '1px solid rgba(20,22,27,0.1)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontFamily: FONT_SANS, fontSize: 19, fontWeight: 900, color: COLORS.textDark }}>
                {rightImageTitle || cardTitle || '建议截图收藏'}
              </span>
              <span
                style={{
                  padding: '3px 12px',
                  borderRadius: 999,
                  background: 'rgba(20,22,27,0.14)',
                  fontFamily: FONT_MONO,
                  fontSize: 12,
                  fontWeight: 900,
                  color: COLORS.textDark,
                }}
              >
                {cardBadge}
              </span>
            </div>
            <div
              style={{
                flex: 1,
                background: '#0A0F1A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                padding: 4,
              }}
            >
              <Img
                src={staticFile(rightImage)}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </div>
          </GlassCard>
        ) : (
          <GlassCard
            variant="light"
            style={{
              padding: '34px 36px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              opacity: enter,
              transform: `translateX(${interpolate(enter, [0, 1], [44, 0])}px) rotate(0.8deg)`,
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-block',
                  padding: '6px 18px',
                  borderRadius: 999,
                  background: COLORS.yellow,
                  color: COLORS.textDark,
                  fontFamily: FONT_MONO,
                  fontSize: 14,
                  fontWeight: 900,
                  letterSpacing: '0.1em',
                }}
              >
                {cardBadge}
              </div>
              {cardTitle && (
                <div
                  style={{
                    fontFamily: FONT_SANS,
                    fontSize: 34,
                    fontWeight: 900,
                    color: COLORS.textDark,
                    marginTop: 18,
                    lineHeight: 1.28,
                  }}
                >
                  {cardTitle}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 24 }}>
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
                        opacity: visible ? s : 0.16,
                        transform: visible ? `translateY(${interpolate(s, [0, 1], [14, 0])}px)` : 'none',
                        padding: '16px 20px',
                        borderRadius: 14,
                        background: '#F3F4F6',
                        borderLeft: `5px solid ${c === COLORS.yellow ? '#EAB308' : c}`,
                        fontFamily: FONT_SANS,
                        fontSize: 22,
                        fontWeight: 600,
                        lineHeight: 1.5,
                        color: COLORS.textDark,
                      }}
                    >
                      {pieces ? (
                        <>
                          {pieces[0]}
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: 6,
                              background: COLORS.yellow,
                              color: COLORS.textDark,
                              fontWeight: 900,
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
                  paddingTop: 14,
                  borderTop: '1px solid #E5E7EB',
                  fontFamily: FONT_MONO,
                  fontSize: 14,
                  fontWeight: 800,
                  color: 'rgba(20,22,27,0.65)',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>KEY TAKEAWAY</span>
                <span style={{ color: COLORS.textDark }}>{footerNote}</span>
              </div>
            )}
          </GlassCard>
        )}
      </div>
    </AbsoluteFill>
  );
};
