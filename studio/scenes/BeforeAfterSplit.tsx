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
  kicker?: string;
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
  title,
  watermark = 'WINTER  ORIGINAL',
  left,
  right,
  connectorSymbol = '→',
  connectorLabel = '一键美化',
  revealRightAt = 20,
  copyBanner,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const leftEnter = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });
  const rightEnter = spring({
    frame: Math.max(0, frame - revealRightAt),
    fps,
    config: { damping: 15, stiffness: 140 },
  });

  const rightAccent = resolveAccent(right.accent || 'cyan');
  const leftAccent = resolveAccent(left.accent || 'coral');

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
          background: pane.lightSurface ? '#FFFFFF' : '#111318',
          padding: pane.lightSurface ? 14 : 0,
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
              background: 'rgba(20, 22, 28, 0.55)',
              backdropFilter: 'blur(14px)',
              pointerEvents: 'none',
            }}
          />
        )}
      </div>
    );
  };

  return (
    <AbsoluteFill>
      <DarkStudioBg watermarkText={watermark} />

      <div
        style={{
          position: 'absolute',
          inset: '84px 78px 158px 78px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 18,
        }}
      >
        {/* Clean Bright Header Pill */}
        <div style={{ opacity: leftEnter }}>
          <GlassCard
            variant="light"
            style={{
              padding: '10px 30px',
              borderRadius: 999,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <span style={{ fontFamily: FONT_SANS, fontSize: 25, fontWeight: 900, color: COLORS.textDark }}>
              {title}
            </span>
          </GlassCard>
        </div>

        {/* Playful Tilted Dual Windows */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 122px 1fr',
            gap: 14,
            alignItems: 'center',
            width: '100%',
            flex: 1,
          }}
        >
          {/* LEFT PANE (Bright white chrome header -> crisp & modern!) */}
          <GlassCard
            variant="light"
            style={{
              height: copyBanner ? 495 : 570,
              display: 'flex',
              flexDirection: 'column',
              opacity: leftEnter * (frame >= revealRightAt + 12 ? 0.88 : 1),
              transform: `translateX(${interpolate(leftEnter, [0, 1], [-44, 0])}px) rotate(-1.1deg)`,
            }}
          >
            <div
              style={{
                padding: '12px 18px',
                background: '#F3F4F6',
                borderBottom: '1px solid #E5E7EB',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <div style={{ width: 11, height: 11, borderRadius: '50%', background: '#FF5F57' }} />
                  <div style={{ width: 11, height: 11, borderRadius: '50%', background: '#FEBC2E' }} />
                  <div style={{ width: 11, height: 11, borderRadius: '50%', background: '#28C840' }} />
                </div>
                <span
                  style={{
                    padding: '3px 10px',
                    borderRadius: 6,
                    background: `${leftAccent}28`,
                    fontFamily: FONT_MONO,
                    fontSize: 12,
                    fontWeight: 900,
                    color: '#991B1B',
                  }}
                >
                  {left.badge}
                </span>
              </div>
              <span style={{ fontFamily: FONT_SANS, fontSize: 18, fontWeight: 800, color: COLORS.textDark }}>
                {left.title}
              </span>
            </div>
            {renderMedia(left)}
          </GlassCard>

          {/* CENTER BRIGHT YELLOW CONNECTOR */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
              opacity: rightEnter,
              transform: `scale(${interpolate(rightEnter, [0, 1], [0.68, 1])})`,
            }}
          >
            <GlassCard
              variant="yellow"
              style={{
                width: 76,
                height: 76,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: FONT_MONO,
                fontSize: 36,
                fontWeight: 900,
                color: COLORS.textDark,
              }}
            >
              {connectorSymbol}
            </GlassCard>
            <span
              style={{
                padding: '4px 12px',
                borderRadius: 999,
                background: 'rgba(255,255,255,0.12)',
                fontFamily: FONT_SANS,
                fontSize: 14,
                fontWeight: 800,
                color: COLORS.yellow,
                whiteSpace: 'nowrap',
              }}
            >
              {connectorLabel}
            </span>
          </div>

          {/* RIGHT PANE */}
          <GlassCard
            variant="light"
            accentBorder={rightAccent}
            style={{
              height: copyBanner ? 495 : 570,
              display: 'flex',
              flexDirection: 'column',
              opacity: frame >= revealRightAt ? rightEnter : 0.16,
              transform:
                frame >= revealRightAt
                  ? `translateX(${interpolate(rightEnter, [0, 1], [44, 0])}px) rotate(1.1deg)`
                  : 'rotate(1.1deg)',
            }}
          >
            <div
              style={{
                padding: '12px 18px',
                background: '#F3F4F6',
                borderBottom: '1px solid #E5E7EB',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <div style={{ width: 11, height: 11, borderRadius: '50%', background: '#FF5F57' }} />
                  <div style={{ width: 11, height: 11, borderRadius: '50%', background: '#FEBC2E' }} />
                  <div style={{ width: 11, height: 11, borderRadius: '50%', background: '#28C840' }} />
                </div>
                <span
                  style={{
                    padding: '3px 10px',
                    borderRadius: 6,
                    background: COLORS.yellow,
                    fontFamily: FONT_MONO,
                    fontSize: 12,
                    fontWeight: 900,
                    color: COLORS.textDark,
                  }}
                >
                  {right.badge}
                </span>
              </div>
              <span style={{ fontFamily: FONT_SANS, fontSize: 18, fontWeight: 800, color: COLORS.textDark }}>
                {right.title}
              </span>
            </div>
            {renderMedia(right)}
          </GlassCard>
        </div>

        {/* Bright Yellow Tactile Copyable Code Bar */}
        {copyBanner && (
          <GlassCard
            variant="yellow"
            style={{
              padding: '14px 36px',
              borderRadius: 18,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 20,
              opacity: rightEnter,
              transform: `rotate(-0.5deg)`,
            }}
          >
            <span style={{ fontFamily: FONT_SANS, fontSize: 19, fontWeight: 800, color: 'rgba(20,22,27,0.78)' }}>
              {copyBanner.label}
            </span>
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 30,
                fontWeight: 900,
                color: COLORS.textDark,
                letterSpacing: '0.02em',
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
