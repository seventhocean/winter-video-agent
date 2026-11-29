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

export interface ZoomCalloutBox {
  /** Percentage coordinates relative to media viewport (0..100) */
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  color: string;
  from: number;
  to?: number;
}

export interface AnnotatedZoomStageProps {
  number?: string;
  kicker?: string;
  title: string;
  watermark?: string;
  mediaSrc: string;
  mediaType?: 'image' | 'video';
  playbackRate?: number;
  objectPosition?: string;
  windowTitle?: string;
  accent?: string;
  fit?: 'contain' | 'cover';
  lightSurface?: boolean;
  privacyBlurLeftPct?: number;
  callouts?: ZoomCalloutBox[];
  scaleMeter?: {
    topLabel: string;
    bottomLabel: string;
    topColor?: string;
    bottomColor?: string;
  };
  sideNotes?: { badge?: string; title: string; desc: string; color?: string; at: number }[];
  contextBar?: {
    label: string;
    thresholdText: string;
    segments: { name: string; pct: number; color: string }[];
    compressAt?: number;
  };
}

export const AnnotatedZoomStage: React.FC<AnnotatedZoomStageProps> = ({
  title,
  watermark = 'WINTER  ORIGINAL',
  mediaSrc,
  mediaType = 'image',
  playbackRate = 1,
  objectPosition = 'center center',
  windowTitle = 'Antigravity',
  accent = 'yellow',
  fit = 'contain',
  lightSurface = false,
  privacyBlurLeftPct = 0,
  callouts = [],
  scaleMeter,
  sideNotes = [],
  contextBar,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = resolveAccent(accent);
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });

  const hasRightCol = Boolean(scaleMeter) || sideNotes.length > 0;
  const gridCols = scaleMeter
    ? sideNotes.length > 0
      ? '1.05fr 84px 440px'
      : '1fr 110px'
    : sideNotes.length > 0
      ? '1.18fr 0.82fr'
      : '1fr';

  const compAt = contextBar?.compressAt ?? 9999;
  const compScale =
    contextBar && frame >= compAt
      ? interpolate(frame, [compAt, compAt + 24], [1, 0.24], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;

  return (
    <AbsoluteFill>
      <DarkStudioBg watermarkText={watermark} />

      <div
        style={{
          position: 'absolute',
          inset: '84px 82px 158px 82px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 18,
        }}
      >
        {/* Clean Bright Pill Title */}
        <div style={{ opacity: enter }}>
          <GlassCard
            variant="yellow"
            style={{
              padding: '10px 30px',
              borderRadius: 999,
            }}
          >
            <span style={{ fontFamily: FONT_SANS, fontSize: 25, fontWeight: 900, color: COLORS.textDark }}>
              {title}
            </span>
          </GlassCard>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: gridCols,
            gap: 28,
            alignItems: 'center',
            width: '100%',
            flex: 1,
          }}
        >
          {/* Bright White Mac Frame around Media (brightens the whole composition!) */}
          <GlassCard
            variant="light"
            style={{
              height: contextBar ? 470 : 565,
              display: 'flex',
              flexDirection: 'column',
              opacity: enter,
              transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px) rotate(-0.7deg)`,
            }}
          >
            <div
              style={{
                padding: '11px 18px',
                background: '#F3F4F6',
                borderBottom: '1px solid #E5E7EB',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', gap: 7 }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FF5F57' }} />
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FEBC2E' }} />
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#28C840' }} />
              </div>
              <span style={{ fontFamily: FONT_SANS, fontSize: 16, fontWeight: 800, color: COLORS.textDark }}>
                {windowTitle}
              </span>
              <div style={{ width: 46 }} />
            </div>

            <div
              style={{
                flex: 1,
                position: 'relative',
                overflow: 'hidden',
                background: lightSurface ? '#FFFFFF' : '#111318',
                padding: lightSurface ? 18 : 0,
              }}
            >
              {mediaType === 'video' ? (
                <OffthreadVideo
                  src={staticFile(mediaSrc)}
                  playbackRate={playbackRate}
                  muted
                  style={{ width: '100%', height: '100%', objectFit: fit, objectPosition }}
                />
              ) : (
                <Img
                  src={staticFile(mediaSrc)}
                  style={{ width: '100%', height: '100%', objectFit: fit, objectPosition }}
                />
              )}

              {privacyBlurLeftPct > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${privacyBlurLeftPct}%`,
                    background: 'rgba(20, 22, 28, 0.55)',
                    backdropFilter: 'blur(14px)',
                    pointerEvents: 'none',
                  }}
                />
              )}

              {/* Crisp Highlight Boxes */}
              {callouts.map((box, idx) => {
                const active = frame >= box.from && (box.to === undefined || frame < box.to);
                if (!active) return null;
                const s = spring({
                  frame: Math.max(0, frame - box.from),
                  fps,
                  config: { damping: 15, stiffness: 180 },
                });
                const bc = resolveAccent(box.color);
                return (
                  <div
                    key={`${box.label}-${idx}`}
                    style={{
                      position: 'absolute',
                      left: `${box.x}%`,
                      top: `${box.y}%`,
                      width: `${box.w}%`,
                      height: `${box.h}%`,
                      borderRadius: 10,
                      border: `3px solid ${bc}`,
                      background: `${bc}24`,
                      boxShadow: `0 0 20px ${bc}66`,
                      opacity: s,
                      transform: `scale(${interpolate(s, [0, 1], [1.05, 1])})`,
                      pointerEvents: 'none',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        top: -28,
                        right: 0,
                        padding: '3px 12px',
                        borderRadius: 7,
                        background: bc,
                        color: COLORS.textDark,
                        fontFamily: FONT_SANS,
                        fontSize: 13,
                        fontWeight: 900,
                        whiteSpace: 'nowrap',
                        boxShadow: '0 6px 14px rgba(0,0,0,0.35)',
                      }}
                    >
                      {box.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>

          {/* Clean Vertical Scale Meter */}
          {scaleMeter && (
            <div
              style={{
                height: 450,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: enter,
              }}
            >
              <span
                style={{
                  padding: '5px 14px',
                  borderRadius: 999,
                  background: COLORS.yellow,
                  fontFamily: FONT_SANS,
                  fontSize: 16,
                  fontWeight: 900,
                  color: COLORS.textDark,
                }}
              >
                {scaleMeter.topLabel}
              </span>
              <div
                style={{
                  width: 6,
                  flex: 1,
                  margin: '14px 0',
                  borderRadius: 99,
                  background: `linear-gradient(180deg, ${COLORS.yellow}, ${COLORS.cyan}, ${COLORS.coral})`,
                }}
              />
              <span
                style={{
                  padding: '5px 14px',
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.14)',
                  fontFamily: FONT_SANS,
                  fontSize: 16,
                  fontWeight: 800,
                  color: '#FFFFFF',
                }}
              >
                {scaleMeter.bottomLabel}
              </span>
            </div>
          )}

          {/* Bright White Tactile Side Cards (high-contrast editorial pop!) */}
          {hasRightCol && sideNotes.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              {sideNotes.map((note, idx) => {
                const visible = frame >= note.at;
                const s = spring({
                  frame: Math.max(0, frame - note.at),
                  fps,
                  config: { damping: 15, stiffness: 155 },
                });
                const isFirst = idx === 0;
                return (
                  <GlassCard
                    key={`${note.title}-${idx}`}
                    variant={isFirst ? 'yellow' : 'light'}
                    style={{
                      padding: '24px 28px',
                      opacity: visible ? s : 0.2,
                      transform: visible
                        ? `translateX(${interpolate(s, [0, 1], [28, 0])}px) rotate(${idx % 2 === 0 ? 1.1 : -0.8}deg)`
                        : 'none',
                    }}
                  >
                    {note.badge && (
                      <div
                        style={{
                          display: 'inline-block',
                          padding: '3px 10px',
                          borderRadius: 6,
                          background: isFirst ? 'rgba(20,22,27,0.12)' : '#FEF08A',
                          fontFamily: FONT_MONO,
                          fontSize: 12,
                          fontWeight: 900,
                          color: COLORS.textDark,
                          letterSpacing: '0.08em',
                          marginBottom: 10,
                        }}
                      >
                        {note.badge}
                      </div>
                    )}
                    <div
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 27,
                        fontWeight: 900,
                        color: COLORS.textDark,
                      }}
                    >
                      {note.title}
                    </div>
                    <div
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 18,
                        fontWeight: 600,
                        lineHeight: 1.5,
                        color: 'rgba(20, 22, 27, 0.78)',
                        marginTop: 8,
                      }}
                    >
                      {note.desc}
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          )}
        </div>

        {/* Bright Tactile Context Compression Bar */}
        {contextBar && (
          <GlassCard
            variant="light"
            style={{ width: '100%', padding: '16px 26px', borderRadius: 16 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontFamily: FONT_MONO, fontSize: 15, fontWeight: 900, color: COLORS.textDark }}>
                {contextBar.label}
              </span>
              <span
                style={{
                  padding: '4px 14px',
                  borderRadius: 999,
                  background: frame >= compAt ? COLORS.yellow : '#FEE2E2',
                  fontFamily: FONT_SANS,
                  fontSize: 14,
                  fontWeight: 900,
                  color: frame >= compAt ? COLORS.textDark : '#B91C1C',
                }}
              >
                {frame >= compAt ? '✓ /compact 压缩完成 · 省额度提速' : contextBar.thresholdText}
              </span>
            </div>
            <div
              style={{
                height: 30,
                borderRadius: 9,
                background: '#E5E7EB',
                overflow: 'hidden',
                display: 'flex',
                gap: 4,
                padding: 3,
              }}
            >
              {contextBar.segments.map((seg) => (
                <div
                  key={seg.name}
                  style={{
                    width: `${seg.pct * compScale}%`,
                    height: '100%',
                    borderRadius: 6,
                    background: resolveAccent(seg.color),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: FONT_SANS,
                    fontSize: 13,
                    fontWeight: 900,
                    color: COLORS.textDark,
                    overflow: 'hidden',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {seg.name}
                </div>
              ))}
            </div>
          </GlassCard>
        )}
      </div>
    </AbsoluteFill>
  );
};
