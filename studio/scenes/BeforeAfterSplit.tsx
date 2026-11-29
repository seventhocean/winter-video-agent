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

export interface ComparePaneSpec {
  badge: string;
  title: string;
  src: string;
  mediaType?: 'image' | 'video';
  accent?: string;
  fit?: 'cover' | 'contain';
  objectPosition?: string;
  privacyBlurLeftPct?: number;
  lightSurface?: boolean;
}

export interface BeforeAfterSplitProps {
  number?: string;
  kicker: string;
  title: string;
  watermark?: string;
  left: ComparePaneSpec;
  right: ComparePaneSpec;
  connectorSymbol?: string;
  connectorLabel?: string;
  revealRightAt?: number;
  copyBanner?: {
    label: string;
    code: string;
    accent?: string;
  };
}

export const BeforeAfterSplit: React.FC<BeforeAfterSplitProps> = ({
  number = '02',
  kicker,
  title,
  watermark = 'BEFORE  ·  AFTER COMPARISON',
  left,
  right,
  connectorSymbol = '→',
  connectorLabel = '一键升级',
  revealRightAt = 24,
  copyBanner,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const leftEnter = spring({ frame, fps, config: { damping: 18, stiffness: 125 } });
  const rightEnter = spring({
    frame: Math.max(0, frame - revealRightAt),
    fps,
    config: { damping: 16, stiffness: 135 },
  });

  const rightAccent = resolveAccent(right.accent || 'emerald');
  const leftAccent = resolveAccent(left.accent || 'rose');
  const bannerAccent = resolveAccent(copyBanner?.accent || 'cyan');

  const renderMedia = (pane: ComparePaneSpec) => {
    const commonStyle: React.CSSProperties = {
      width: '100%',
      height: '100%',
      objectFit: pane.fit || 'cover',
      objectPosition: pane.objectPosition || 'center center',
    };
    return (
      <div
        style={{
          flex: 1,
          position: 'relative',
          overflow: 'hidden',
          background: pane.lightSurface ? '#F8FAFC' : '#06080D',
          padding: pane.lightSurface ? 16 : 0,
        }}
      >
        {pane.mediaType === 'video' ? (
          <OffthreadVideo src={staticFile(pane.src)} muted style={commonStyle} />
        ) : (
          <Img src={staticFile(pane.src)} style={commonStyle} />
        )}
        {pane.privacyBlurLeftPct && pane.privacyBlurLeftPct > 0 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${pane.privacyBlurLeftPct}%`,
              background: 'rgba(8, 10, 15, 0.58)',
              backdropFilter: 'blur(14px)',
              borderRight: '1px solid rgba(255,255,255,0.08)',
              pointerEvents: 'none',
            }}
          />
        )}
      </div>
    );
  };

  return (
    <AbsoluteFill>
      <DarkStudioBg accent={rightAccent} secondaryAccent={leftAccent} watermarkText={watermark} />

      <div
        style={{
          position: 'absolute',
          inset: '82px 78px 160px 78px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 20,
        }}
      >
        <div style={{ opacity: leftEnter }}>
          <ChapterBadge number={number} kicker={kicker} title={title} accent={rightAccent} />
        </div>

        {/* Dual Window Comparison */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 126px 1fr',
            gap: 16,
            alignItems: 'center',
            flex: 1,
          }}
        >
          {/* LEFT PANE */}
          <GlassCard
            accentBorder={`${leftAccent}66`}
            style={{
              height: copyBanner ? 510 : 590,
              display: 'flex',
              flexDirection: 'column',
              opacity: leftEnter * (frame >= revealRightAt + 12 ? 0.84 : 1),
              transform: `translateX(${interpolate(leftEnter, [0, 1], [-48, 0])}px)`,
            }}
          >
            <div
              style={{
                padding: '13px 20px',
                background: 'rgba(255,255,255,0.04)',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span
                style={{
                  padding: '3px 12px',
                  borderRadius: 999,
                  background: `${leftAccent}22`,
                  border: `1px solid ${leftAccent}66`,
                  fontFamily: FONT_MONO,
                  fontSize: 12,
                  fontWeight: 800,
                  color: leftAccent,
                }}
              >
                {left.badge}
              </span>
              <span style={{ fontFamily: FONT_SANS, fontSize: 18, fontWeight: 700, color: COLORS.textPrimary }}>
                {left.title}
              </span>
            </div>
            {renderMedia(left)}
          </GlassCard>

          {/* CENTER CONNECTOR */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
              opacity: rightEnter,
              transform: `scale(${interpolate(rightEnter, [0, 1], [0.65, 1])})`,
            }}
          >
            <div
              style={{
                width: 74,
                height: 74,
                borderRadius: '50%',
                background: `${rightAccent}24`,
                border: `2px solid ${rightAccent}`,
                boxShadow: `0 0 32px ${rightAccent}55`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: FONT_MONO,
                fontSize: 34,
                fontWeight: 900,
                color: rightAccent,
              }}
            >
              {connectorSymbol}
            </div>
            <span
              style={{
                fontFamily: FONT_SANS,
                fontSize: 15,
                fontWeight: 800,
                color: rightAccent,
                whiteSpace: 'nowrap',
              }}
            >
              {connectorLabel}
            </span>
          </div>

          {/* RIGHT PANE */}
          <GlassCard
            accentBorder={`${rightAccent}88`}
            glow={frame >= revealRightAt}
            style={{
              height: copyBanner ? 510 : 590,
              display: 'flex',
              flexDirection: 'column',
              opacity: frame >= revealRightAt ? rightEnter : 0.14,
              transform:
                frame >= revealRightAt
                  ? `translateX(${interpolate(rightEnter, [0, 1], [48, 0])}px)`
                  : 'none',
            }}
          >
            <div
              style={{
                padding: '13px 20px',
                background: 'rgba(255,255,255,0.04)',
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span
                style={{
                  padding: '3px 12px',
                  borderRadius: 999,
                  background: `${rightAccent}24`,
                  border: `1px solid ${rightAccent}88`,
                  fontFamily: FONT_MONO,
                  fontSize: 12,
                  fontWeight: 800,
                  color: rightAccent,
                }}
              >
                {right.badge}
              </span>
              <span style={{ fontFamily: FONT_SANS, fontSize: 18, fontWeight: 700, color: COLORS.textPrimary }}>
                {right.title}
              </span>
            </div>
            {renderMedia(right)}
          </GlassCard>
        </div>

        {/* Optional Copyable Code / Plugin Name Banner */}
        {copyBanner && (
          <GlassCard
            accentBorder={`${bannerAccent}70`}
            glow
            style={{
              padding: '14px 28px',
              borderRadius: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 20,
              opacity: rightEnter,
            }}
          >
            <span style={{ fontFamily: FONT_SANS, fontSize: 18, fontWeight: 700, color: COLORS.textSecondary }}>
              {copyBanner.label}
            </span>
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 28,
                fontWeight: 900,
                color: bannerAccent,
                letterSpacing: '0.03em',
                textShadow: `0 0 22px ${bannerAccent}55`,
              }}
            >
              {copyBanner.code}
            </span>
          </GlassCard>
        )}
      </div>
    </AbsoluteFill>
  );
};
