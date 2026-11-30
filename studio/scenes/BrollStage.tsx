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
  fitBoxToAspect,
  FONT_MONO,
  FONT_SANS,
  GlassCard,
  resolveAccent,
} from '../design-system';

export interface BrollStageProps {
  number?: string;
  kicker?: string;
  title: string;
  watermark?: string;
  mediaSrc: string;
  mediaType: 'video' | 'image';
  /** Natural media width/height ratio (auto-injected by tools/cli.py). */
  mediaAspect?: number;
  fit?: 'contain' | 'cover';
  objectPosition?: string;
  playbackRate?: number;
  windowTitle?: string;
  accent?: string;
  notes?: { label: string; sub: string; at: number }[];
}

const TITLEBAR_H = 44;

export const BrollStage: React.FC<BrollStageProps> = ({
  number = '02',
  kicker,
  title,
  watermark = 'WINTER  ORIGINAL',
  mediaSrc,
  mediaType,
  mediaAspect,
  fit = 'contain',
  objectPosition = 'center center',
  playbackRate = 1,
  windowTitle = 'REAL SCREEN RECORDING',
  accent = 'yellow',
  notes = [],
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = resolveAccent(accent);
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });

  const hasNotes = notes.length > 0;
  const aspect = mediaAspect && mediaAspect > 0 ? mediaAspect : undefined;
  const isStacked = hasNotes && Boolean(aspect && aspect >= 2.25);
  const rightColW = aspect && aspect < 1.2 ? 540 : 480;
  const usableW = 1768;

  const vp = isStacked
    ? fitBoxToAspect(1520, 448 - TITLEBAR_H, aspect)
    : fitBoxToAspect(
        hasNotes ? usableW - rightColW - 32 : 1480,
        652 - TITLEBAR_H,
        aspect,
      );
  const winW = vp.width;
  const winH = vp.height + TITLEBAR_H;

  return (
    <AbsoluteFill>
      <DarkStudioBg accent={c} secondaryAccent={COLORS.emerald} watermarkText={watermark} />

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
        <div style={{ opacity: enter, flexShrink: 0 }}>
          <ChapterBadge number={number} kicker={kicker} title={title} accent={c} />
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: isStacked ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: isStacked ? 20 : 32,
            width: '100%',
            flex: 1,
          }}
        >
          {/* Exact-Aspect Bright Tactile Window (zero black bars & zero cropping) */}
          <GlassCard
            variant="light"
            style={{
              width: winW,
              height: winH,
              flexShrink: 0,
              display: 'flex',
              flexDirection: 'column',
              opacity: enter,
              transform: `translateY(${interpolate(enter, [0, 1], [28, 0])}px) rotate(-0.55deg)`,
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
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', gap: 7 }}>
                <div style={{ width: 11, height: 11, borderRadius: '50%', background: '#FF5F57' }} />
                <div style={{ width: 11, height: 11, borderRadius: '50%', background: '#FEBC2E' }} />
                <div style={{ width: 11, height: 11, borderRadius: '50%', background: '#28C840' }} />
              </div>
              <span style={{ fontFamily: FONT_SANS, fontSize: 15, fontWeight: 800, color: COLORS.textDark }}>
                {windowTitle}
              </span>
              <span style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 800, color: '#059669' }}>
                ● LIVE
              </span>
            </div>

            <div style={{ flex: 1, position: 'relative', overflow: 'hidden', background: '#111318' }}>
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
            </div>
          </GlassCard>

          {/* Optional Tactile Side Callout Notes */}
          {hasNotes && (
            <div
              style={
                isStacked
                  ? {
                      width: Math.min(usableW, Math.max(winW, 1140)),
                      display: 'grid',
                      gridTemplateColumns: `repeat(${notes.length}, 1fr)`,
                      gap: 18,
                    }
                  : {
                      width: rightColW,
                      flexShrink: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 18,
                    }
              }
            >
              {notes.map((n, idx) => {
                const active = frame >= n.at;
                const s = spring({
                  frame: Math.max(0, frame - n.at),
                  fps,
                  config: { damping: 16, stiffness: 150 },
                });
                const isFirst = idx === 0;
                return (
                  <GlassCard
                    key={n.label}
                    variant={isFirst ? 'yellow' : 'light'}
                    style={{
                      padding: '22px 24px',
                      opacity: active ? Math.max(0.22, s) : 0.22,
                      transform: active
                        ? `translateX(${interpolate(s, [0, 1], [24, 0])}px) rotate(${idx % 2 === 0 ? 0.8 : -0.7}deg)`
                        : 'none',
                    }}
                  >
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
                        letterSpacing: '0.1em',
                      }}
                    >
                      STEP 0{idx + 1}
                    </div>
                    <div
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 24,
                        fontWeight: 900,
                        color: COLORS.textDark,
                        marginTop: 8,
                      }}
                    >
                      {n.label}
                    </div>
                    <div
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 17,
                        fontWeight: 600,
                        lineHeight: 1.5,
                        color: 'rgba(20, 22, 27, 0.78)',
                        marginTop: 6,
                      }}
                    >
                      {n.sub}
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};
