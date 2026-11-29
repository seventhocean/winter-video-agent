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
import { COLORS, FONT_MONO, FONT_SANS, GlassCard, resolveAccent } from '../design-system';

export interface BehindPersonTitleItem {
  text: string;
  from: number;
  to?: number;
  color?: string;
  fontSize?: number;
  yOffset?: number;
  solid?: boolean;
}

export interface BehindPersonTitleProps {
  matteDir: string;
  matteFrames: number;
  titles: BehindPersonTitleItem[];
  cornerTag?: {
    from: number;
    kicker: string;
    label: string;
    accent?: string;
  };
}

export const BehindPersonTitle: React.FC<BehindPersonTitleProps> = ({
  matteDir,
  matteFrames,
  titles,
  cornerTag,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const fadeOut = interpolate(frame, [durationInFrames - 12, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const frameIndex = Math.min(Math.max(0, frame), Math.max(0, matteFrames - 1));
  const activeTitle = titles.find(
    (t) => frame >= t.from && (t.to === undefined || frame < t.to),
  );

  const titleAnim = activeTitle
    ? spring({
        frame: Math.max(0, frame - activeTitle.from),
        fps,
        config: { damping: 14, stiffness: 150 },
      })
    : 0;

  const tagAccent = resolveAccent(cornerTag?.accent || 'cyan');
  const tagAnim = cornerTag
    ? spring({
        frame: Math.max(0, frame - cornerTag.from),
        fps,
        config: { damping: 16, stiffness: 145 },
      })
    : 0;

  const activeColor = resolveAccent(activeTitle?.color || 'cyan');

  return (
    <AbsoluteFill>
      {/* Layer 1: Original clean bright footage */}
      <OffthreadVideo
        src={staticFile(`${matteDir}/src.mp4`)}
        muted
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />

      {/* Layer 2: Giant Typography BEHIND the speaker */}
      <AbsoluteFill
        style={{
          zIndex: 5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: 180 + (activeTitle?.yOffset ?? 0),
          opacity: fadeOut,
          pointerEvents: 'none',
        }}
      >
        {activeTitle && (
          <div
            key={activeTitle.text}
            style={{
              fontFamily: FONT_MONO,
              fontSize: activeTitle.fontSize || 340,
              fontWeight: 900,
              letterSpacing: '0.02em',
              lineHeight: 0.9,
              textAlign: 'center',
              ...(activeTitle.solid
                ? {
                    color: activeColor,
                    WebkitTextStroke: '2px rgba(20, 22, 27, 0.25)',
                    filter: 'drop-shadow(0 18px 34px rgba(0,0,0,0.46))',
                  }
                : {
                    background: `linear-gradient(180deg, ${activeColor} 0%, ${activeColor}EE 75%, ${activeColor}99 100%)`,
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    filter: 'drop-shadow(0 18px 36px rgba(0,0,0,0.48))',
                  }),
              opacity: titleAnim,
              transform: `translateY(${interpolate(titleAnim, [0, 1], [90, 0])}px) scale(${interpolate(titleAnim, [0, 1], [0.88, 1])})`,
            }}
          >
            {activeTitle.text}
          </div>
        )}
      </AbsoluteFill>

      {/* Layer 3: Vision-segmented Person Foreground Alpha PNG */}
      <AbsoluteFill style={{ zIndex: 10, pointerEvents: 'none' }}>
        <Img
          src={staticFile(
            `${matteDir}/frame_${String(frameIndex).padStart(4, '0')}.png`,
          )}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </AbsoluteFill>

      {/* Optional compact bright tactile corner badge */}
      {cornerTag && frame >= cornerTag.from && (
        <div
          style={{
            position: 'absolute',
            zIndex: 15,
            right: 68,
            top: 72,
            opacity: tagAnim * fadeOut,
            transform: `translateY(${interpolate(tagAnim, [0, 1], [16, 0])}px) rotate(1deg)`,
          }}
        >
          <GlassCard
            variant="yellow"
            style={{ padding: '12px 24px', borderRadius: 16 }}
          >
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 12,
                fontWeight: 900,
                color: 'rgba(20, 22, 27, 0.72)',
                letterSpacing: '0.14em',
              }}
            >
              {cornerTag.kicker}
            </div>
            <div
              style={{
                fontFamily: FONT_SANS,
                fontSize: 22,
                fontWeight: 900,
                color: COLORS.textDark,
                marginTop: 2,
              }}
            >
              {cornerTag.label}
            </div>
          </GlassCard>
        </div>
      )}
    </AbsoluteFill>
  );
};
