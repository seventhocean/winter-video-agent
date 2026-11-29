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
  ChapterBadge,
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
  kicker: string;
  title: string;
  watermark?: string;
  mediaSrc: string;
  mediaType?: 'image' | 'video';
  windowTitle?: string;
  accent?: string;
  fit?: 'contain' | 'cover';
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
  number = '04',
  kicker,
  title,
  watermark = 'INTERFACE DEEP DIVE  ·  SPOTLIGHT',
  mediaSrc,
  mediaType = 'image',
  windowTitle = 'ANTIGRAVITY UI',
  accent = 'cyan',
  fit = 'contain',
  privacyBlurLeftPct = 0,
  callouts = [],
  scaleMeter,
  sideNotes = [],
  contextBar,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = resolveAccent(accent);
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 125 } });

  const hasRightCol = Boolean(scaleMeter) || sideNotes.length > 0;
  const gridCols = scaleMeter
    ? sideNotes.length > 0
      ? '1fr 84px 430px'
      : '1fr 110px'
    : sideNotes.length > 0
      ? '1.15fr 0.85fr'
      : '1fr';

  // Optional context bar compression progress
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
      <DarkStudioBg accent={c} secondaryAccent={COLORS.emerald} watermarkText={watermark} />

      <div
        style={{
          position: 'absolute',
          inset: '82px 80px 160px 80px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 20,
        }}
      >
        <div style={{ opacity: enter }}>
          <ChapterBadge number={number} kicker={kicker} title={title} accent={c} />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: gridCols,
            gap: 28,
            alignItems: 'center',
            flex: 1,
          }}
        >
          {/* Media Stage with Spotlight Boxes */}
          <GlassCard
            accentBorder={`${c}66`}
            glow
            style={{
              height: contextBar ? 495 : 590,
              display: 'flex',
              flexDirection: 'column',
              opacity: enter,
              transform: `translateY(${interpolate(enter, [0, 1], [26, 0])}px)`,
            }}
          >
            <div
              style={{
                padding: '12px 20px',
                background: 'rgba(255,255,255,0.04)',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ width: 11, height: 11, borderRadius: '50%', background: '#FF5F57' }} />
                <div style={{ width: 11, height: 11, borderRadius: '50%', background: '#FEBC2E' }} />
                <div style={{ width: 11, height: 11, borderRadius: '50%', background: '#28C840' }} />
              </div>
              <span style={{ fontFamily: FONT_MONO, fontSize: 13, fontWeight: 700, color: COLORS.textSecondary }}>
                {windowTitle}
              </span>
              <span style={{ fontFamily: FONT_MONO, fontSize: 12, color: COLORS.emerald }}>● FOCUS</span>
            </div>

            <div style={{ flex: 1, position: 'relative', overflow: 'hidden', background: '#07090F' }}>
              {mediaType === 'video' ? (
                <OffthreadVideo
                  src={staticFile(mediaSrc)}
                  muted
                  style={{ width: '100%', height: '100%', objectFit: fit }}
                />
              ) : (
                <Img
                  src={staticFile(mediaSrc)}
                  style={{ width: '100%', height: '100%', objectFit: fit }}
                />
              )}

              {/* Optional left-sidebar privacy blur */}
              {privacyBlurLeftPct > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${privacyBlurLeftPct}%`,
                    background: 'rgba(8, 10, 15, 0.56)',
                    backdropFilter: 'blur(14px)',
                    pointerEvents: 'none',
                  }}
                />
              )}

              {/* Spotlight Callout Frames */}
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
                      borderRadius: 12,
                      border: `3px solid ${bc}`,
                      background: `${bc}18`,
                      boxShadow: `0 0 28px ${bc}66, inset 0 0 18px ${bc}24`,
                      opacity: s,
                      transform: `scale(${interpolate(s, [0, 1], [1.06, 1])})`,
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
                        color: '#061018',
                        fontFamily: FONT_SANS,
                        fontSize: 13,
                        fontWeight: 900,
                        whiteSpace: 'nowrap',
                        boxShadow: `0 6px 18px ${bc}66`,
                      }}
                    >
                      {box.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>

          {/* Optional Vertical Semantic Scale Meter (e.g. 最严 ↑ — ↓ 最松) */}
          {scaleMeter && (
            <div
              style={{
                height: 480,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'space-between',
                opacity: enter,
              }}
            >
              <span
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 18,
                  fontWeight: 900,
                  color: resolveAccent(scaleMeter.topColor || 'emerald'),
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
                  background: `linear-gradient(180deg, ${resolveAccent(scaleMeter.topColor || 'emerald')}, ${COLORS.cyan}, ${resolveAccent(scaleMeter.bottomColor || 'rose')})`,
                  boxShadow: `0 0 18px ${c}55`,
                }}
              />
              <span
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 18,
                  fontWeight: 900,
                  color: resolveAccent(scaleMeter.bottomColor || 'rose'),
                }}
              >
                {scaleMeter.bottomLabel}
              </span>
            </div>
          )}

          {/* Optional Side Explanation Cards */}
          {hasRightCol && sideNotes.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {sideNotes.map((note, idx) => {
                const col = resolveAccent(note.color || accent);
                const visible = frame >= note.at;
                const s = spring({
                  frame: Math.max(0, frame - note.at),
                  fps,
                  config: { damping: 16, stiffness: 155 },
                });
                return (
                  <GlassCard
                    key={`${note.title}-${idx}`}
                    accentBorder={visible ? `${col}77` : 'rgba(255,255,255,0.08)'}
                    glow={visible}
                    style={{
                      padding: '22px 26px',
                      opacity: visible ? s : 0.2,
                      transform: visible ? `translateX(${interpolate(s, [0, 1], [28, 0])}px)` : 'none',
                    }}
                  >
                    {note.badge && (
                      <div
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: 12,
                          fontWeight: 800,
                          color: col,
                          letterSpacing: '0.14em',
                          marginBottom: 6,
                        }}
                      >
                        {note.badge}
                      </div>
                    )}
                    <div
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 24,
                        fontWeight: 800,
                        color: COLORS.textPrimary,
                      }}
                    >
                      {note.title}
                    </div>
                    <div
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 18,
                        lineHeight: 1.5,
                        color: COLORS.textSecondary,
                        marginTop: 6,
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

        {/* Optional Context Window Compression Bar (homage to TzFilm 256K bar for /compact) */}
        {contextBar && (
          <GlassCard
            accentBorder={frame >= compAt ? 'rgba(16,185,129,0.6)' : 'rgba(244,63,94,0.45)'}
            style={{ padding: '16px 24px', borderRadius: 14 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontFamily: FONT_MONO, fontSize: 14, fontWeight: 800, color: COLORS.textPrimary }}>
                {contextBar.label}
              </span>
              <span
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 14,
                  fontWeight: 800,
                  color: frame >= compAt ? COLORS.emerald : COLORS.rose,
                }}
              >
                {frame >= compAt ? '✓ /compact 压缩完成 · 省额度提速' : contextBar.thresholdText}
              </span>
            </div>
            <div
              style={{
                height: 28,
                borderRadius: 8,
                background: 'rgba(255,255,255,0.06)',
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
                    fontSize: 12,
                    fontWeight: 800,
                    color: '#061018',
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
