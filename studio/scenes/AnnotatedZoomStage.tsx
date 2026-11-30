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
  fitBoxToAspect,
  FONT_MONO,
  FONT_SANS,
  GlassCard,
  resolveAccent,
} from '../design-system';

export interface ZoomCalloutBox {
  /** Percentage coordinates relative to exact rendered media bounds (0..100) */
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
  /** Natural media width/height ratio (auto-injected by tools/cli.py). Guarantees zero pillarbox/letterbox/cropping. */
  mediaAspect?: number;
  layout?: 'auto' | 'side' | 'stack';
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

const TITLEBAR_H = 44;

export const AnnotatedZoomStage: React.FC<AnnotatedZoomStageProps> = ({
  title,
  watermark = 'WINTER  ORIGINAL',
  mediaSrc,
  mediaType = 'image',
  mediaAspect,
  layout = 'auto',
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
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });

  const hasScale = Boolean(scaleMeter);
  const hasNotes = sideNotes.length > 0;
  const aspect = mediaAspect && mediaAspect > 0 ? mediaAspect : undefined;
  const isStacked =
    layout === 'stack' ||
    (layout !== 'side' && !hasScale && hasNotes && Boolean(aspect && aspect >= 2.25));

  const lightPad = lightSurface ? 16 : 0;
  const usableW = 1768;
  const colGap = 32;

  let vpWidth: number;
  let vpHeight: number;
  let rightColW = 520;

  if (isStacked) {
    const maxWinW = 1520;
    const maxWinH = contextBar ? 340 : 448;
    const vp = fitBoxToAspect(
      maxWinW - lightPad * 2,
      maxWinH - TITLEBAR_H - lightPad * 2,
      aspect,
    );
    vpWidth = vp.width;
    vpHeight = vp.height;
  } else {
    const maxWinH = contextBar ? 542 : 656;
    if (hasNotes) {
      if (aspect && aspect < 1.15) {
        rightColW = hasScale ? 500 : 590;
      } else if (aspect && aspect < 1.45) {
        rightColW = hasScale ? 460 : 540;
      } else {
        rightColW = hasScale ? 430 : 495;
      }
    } else {
      rightColW = 0;
    }
    const scaleColW = hasScale ? 92 : 0;
    const reservedW =
      (hasScale ? scaleColW + colGap : 0) + (hasNotes ? rightColW + colGap : 0);
    const maxWinW = hasNotes || hasScale ? usableW - reservedW : 1480;
    const vp = fitBoxToAspect(
      maxWinW - lightPad * 2,
      maxWinH - TITLEBAR_H - lightPad * 2,
      aspect,
    );
    vpWidth = vp.width;
    vpHeight = vp.height;
  }

  const winW = vpWidth + lightPad * 2;
  const winH = vpHeight + lightPad * 2 + TITLEBAR_H;
  const isSingleSideNote = !isStacked && sideNotes.length === 1;

  const compAt = contextBar?.compressAt ?? 9999;
  const compScale =
    contextBar && frame >= compAt
      ? interpolate(frame, [compAt, compAt + 24], [1, 0.24], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;

  const renderNoteCard = (
    note: { badge?: string; title: string; desc: string; color?: string; at: number },
    idx: number,
  ) => {
    const visible = frame >= note.at;
    const s = spring({
      frame: Math.max(0, frame - note.at),
      fps,
      config: { damping: 15, stiffness: 155 },
    });
    const isFirst = idx === 0;
    const badgeBg = note.color
      ? resolveAccent(note.color)
      : isFirst
        ? 'rgba(20,22,27,0.12)'
        : '#FEF08A';
    return (
      <GlassCard
        key={`${note.title}-${idx}`}
        variant={isFirst ? 'yellow' : 'light'}
        style={{
          padding: isSingleSideNote ? '30px 32px' : isStacked ? '18px 24px' : '22px 26px',
          opacity: visible ? Math.max(0.22, s) : 0.22,
          transform: visible
            ? isStacked
              ? `translateY(${interpolate(s, [0, 1], [18, 0])}px) rotate(${idx % 2 === 0 ? -0.45 : 0.45}deg)`
              : `translateX(${interpolate(s, [0, 1], [28, 0])}px) rotate(${idx % 2 === 0 ? 1.0 : -0.75}deg)`
            : 'none',
        }}
      >
        {note.badge && (
          <div
            style={{
              display: 'inline-block',
              padding: '3px 10px',
              borderRadius: 6,
              background: badgeBg,
              fontFamily: FONT_MONO,
              fontSize: 12,
              fontWeight: 900,
              color: COLORS.textDark,
              letterSpacing: '0.08em',
              marginBottom: 9,
            }}
          >
            {note.badge}
          </div>
        )}
        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: isSingleSideNote ? 30 : isStacked ? 23 : 25,
            fontWeight: 900,
            color: COLORS.textDark,
            lineHeight: 1.26,
          }}
        >
          {note.title}
        </div>
        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: isSingleSideNote ? 20 : isStacked ? 16.5 : 17.5,
            fontWeight: 600,
            lineHeight: 1.5,
            color: 'rgba(20, 22, 27, 0.80)',
            marginTop: 7,
          }}
        >
          {note.desc}
        </div>
      </GlassCard>
    );
  };

  return (
    <AbsoluteFill>
      <DarkStudioBg watermarkText={watermark} />

      <div
        style={{
          position: 'absolute',
          inset: '78px 76px 168px 76px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        {/* Clean Bright Pill Title */}
        <div style={{ opacity: enter, flexShrink: 0 }}>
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

        {/* Main Adaptive Composition Stage */}
        <div
          style={{
            display: 'flex',
            flexDirection: isStacked ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: isStacked ? 20 : colGap,
            width: '100%',
            flex: 1,
          }}
        >
          {/* Exact-Aspect Bright Mac Window (zero pillarbox / zero letterbox / zero crop) */}
          <GlassCard
            variant="light"
            style={{
              width: winW,
              height: winH,
              flexShrink: 0,
              display: 'flex',
              flexDirection: 'column',
              opacity: enter,
              transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px) rotate(-0.6deg)`,
            }}
          >
            <div
              style={{
                height: TITLEBAR_H,
                flexShrink: 0,
                padding: '0 18px',
                background: '#F3F4F6',
                borderBottom: '1px solid #E5E7EB',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', gap: 7, flexShrink: 0 }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FF5F57' }} />
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#FEBC2E' }} />
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#28C840' }} />
              </div>
              <span
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 15,
                  fontWeight: 800,
                  color: COLORS.textDark,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  padding: '0 12px',
                }}
              >
                {windowTitle}
              </span>
              <div style={{ width: 46, flexShrink: 0 }} />
            </div>

            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: lightSurface ? '#FFFFFF' : '#111318',
                padding: lightPad,
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {/* Exact Media Viewport: 0..100% callouts & privacyBlur map 1:1 onto media pixels */}
              <div
                style={{
                  position: 'relative',
                  width: vpWidth,
                  height: vpHeight,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    overflow: 'hidden',
                    borderRadius: lightSurface ? 6 : 0,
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
                </div>

                {/* Crisp Highlight Boxes locked strictly to exact image pixels */}
                {callouts.map((box, idx) => {
                  const active = frame >= box.from && (box.to === undefined || frame < box.to);
                  if (!active) return null;
                  const s = spring({
                    frame: Math.max(0, frame - box.from),
                    fps,
                    config: { damping: 15, stiffness: 180 },
                  });
                  const bc = resolveAccent(box.color);
                  const placeInsideTop = box.y < 5;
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
                        transform: `scale(${interpolate(s, [0, 1], [1.04, 1])})`,
                        pointerEvents: 'none',
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          top: placeInsideTop ? 6 : -28,
                          right: placeInsideTop ? 6 : 0,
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
            </div>
          </GlassCard>

          {/* Clean Vertical Scale Meter */}
          {scaleMeter && (
            <div
              style={{
                width: 92,
                height: Math.min(520, winH - 60),
                flexShrink: 0,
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

          {/* Bright Tactile Side Cards (Vertical Stack OR Horizontal Row under ultra-wide media) */}
          {hasNotes &&
            (isStacked ? (
              <div
                style={{
                  width: Math.min(usableW, Math.max(winW, 1140)),
                  display: 'grid',
                  gridTemplateColumns: `repeat(${sideNotes.length}, 1fr)`,
                  gap: 20,
                  alignItems: 'stretch',
                }}
              >
                {sideNotes.map((note, idx) => renderNoteCard(note, idx))}
              </div>
            ) : (
              <div
                style={{
                  width: rightColW,
                  flexShrink: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 18,
                }}
              >
                {sideNotes.map((note, idx) => renderNoteCard(note, idx))}
              </div>
            ))}
        </div>

        {/* Bright Tactile Context Compression Bar */}
        {contextBar && (
          <GlassCard
            variant="light"
            style={{ width: Math.min(usableW, Math.max(winW, 1280)), padding: '15px 26px', borderRadius: 16, flexShrink: 0 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 9 }}>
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
                height: 28,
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
