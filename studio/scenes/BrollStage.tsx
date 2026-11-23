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

export interface BrollStageProps {
  number?: string;
  kicker: string;
  title: string;
  mediaSrc: string;
  mediaType: 'video' | 'image';
  windowTitle?: string;
  accent?: string;
  notes?: { label: string; sub: string; at: number }[];
}

export const BrollStage: React.FC<BrollStageProps> = ({
  number = '02',
  kicker,
  title,
  mediaSrc,
  mediaType,
  windowTitle = 'REAL SCREEN RECORDING',
  accent = 'cyan',
  notes = [],
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = resolveAccent(accent);
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });

  return (
    <AbsoluteFill>
      <DarkStudioBg accent={c} secondaryAccent={COLORS.emerald} watermarkText="REAL PROOF  ·  LIVE DEMO" />

      <div
        style={{
          position: 'absolute',
          inset: '54px 84px 136px 84px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ opacity: enter }}>
          <ChapterBadge number={number} kicker={kicker} title={title} accent={c} />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: notes.length > 0 ? '1fr 440px' : '1fr',
            gap: 36,
            alignItems: 'center',
            flex: 1,
            marginTop: 24,
            perspective: 1400,
          }}
        >
          {/* Real Screen / Video Window */}
          <GlassCard
            accentBorder={`${c}66`}
            glow
            style={{
              height: 610,
              display: 'flex',
              flexDirection: 'column',
              opacity: enter,
              transform: `translateY(${interpolate(enter, [0, 1], [32, 0])}px) rotateY(${notes.length > 0 ? 3 : 0}deg)`,
            }}
          >
            <div
              style={{
                padding: '13px 20px',
                background: 'rgba(255,255,255,0.04)',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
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
              <span style={{ fontFamily: FONT_MONO, fontSize: 12, color: COLORS.emerald }}>● LIVE</span>
            </div>

            <div style={{ flex: 1, position: 'relative', overflow: 'hidden', background: '#000' }}>
              {mediaType === 'video' ? (
                <OffthreadVideo
                  src={staticFile(mediaSrc)}
                  muted
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <Img
                  src={staticFile(mediaSrc)}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              )}
            </div>
          </GlassCard>

          {/* Optional Side Callout Notes */}
          {notes.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {notes.map((n, idx) => {
                const active = frame >= n.at;
                const s = spring({
                  frame: Math.max(0, frame - n.at),
                  fps,
                  config: { damping: 16, stiffness: 150 },
                });
                return (
                  <GlassCard
                    key={n.label}
                    accentBorder={active ? `${c}70` : 'rgba(255,255,255,0.08)'}
                    glow={active}
                    style={{
                      padding: '22px 24px',
                      opacity: active ? s : 0.25,
                      transform: active ? `translateX(${interpolate(s, [0, 1], [24, 0])}px)` : 'none',
                    }}
                  >
                    <div style={{ fontFamily: FONT_MONO, fontSize: 12, fontWeight: 800, color: c, letterSpacing: '0.14em' }}>
                      STEP 0{idx + 1}
                    </div>
                    <div style={{ fontFamily: FONT_SANS, fontSize: 22, fontWeight: 800, color: COLORS.textPrimary, marginTop: 4 }}>
                      {n.label}
                    </div>
                    <div style={{ fontFamily: FONT_SANS, fontSize: 16, color: COLORS.textSecondary, marginTop: 4 }}>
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
