import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  ChapterBadge,
  COLORS,
  DarkStudioBg,
  FONT_MONO,
  FONT_SANS,
  resolveAccent,
} from '../design-system';

export interface MetricBarCompareProps {
  number?: string;
  kicker: string;
  title: string;
  watermark?: string;
  bars: { label: string; valueText: string; ratio: number; color: string }[];
  callout: {
    bigText: string;
    subText: string;
    at?: number;
    color?: string;
  };
}

export const MetricBarCompare: React.FC<MetricBarCompareProps> = ({
  number = '02',
  kicker,
  title,
  watermark = 'BENCHMARK  ·  COMPARISON',
  bars,
  callout,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const barGrow = interpolate(frame, [10, 44], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const calloutAt = callout.at ?? 36;
  const calloutAnim = spring({
    frame: Math.max(0, frame - calloutAt),
    fps,
    config: { damping: 14, stiffness: 180 },
  });
  const calloutColor = resolveAccent(callout.color || 'amber');

  return (
    <AbsoluteFill>
      <DarkStudioBg accent={COLORS.amber} secondaryAccent={COLORS.cyan} watermarkText={watermark} />
      <div
        style={{
          position: 'absolute',
          inset: '60px 100px 140px 100px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ opacity: enter }}>
          <ChapterBadge number={number} kicker={kicker} title={title} accent={COLORS.amber} />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 480px',
            gap: 64,
            alignItems: 'center',
            flex: 1,
            marginTop: 20,
          }}
        >
          {/* Vertical Bars */}
          <div
            style={{
              height: 480,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-around',
              padding: '0 40px',
              borderBottom: '2px solid rgba(255,255,255,0.14)',
            }}
          >
            {bars.map((b) => {
              const col = resolveAccent(b.color);
              return (
                <div
                  key={b.label}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 14,
                    width: 170,
                  }}
                >
                  <div
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 32,
                      fontWeight: 800,
                      color: col,
                      textShadow: `0 0 20px ${col}55`,
                    }}
                  >
                    {b.valueText}
                  </div>
                  <div
                    style={{
                      width: 130,
                      height: Math.max(24, 340 * b.ratio * barGrow),
                      borderRadius: '14px 14px 4px 4px',
                      background: `linear-gradient(180deg, ${col}, ${col}66)`,
                      boxShadow: `0 0 32px ${col}44`,
                    }}
                  />
                  <div
                    style={{
                      fontFamily: FONT_SANS,
                      fontSize: 22,
                      fontWeight: 700,
                      color: COLORS.textPrimary,
                      paddingBottom: 14,
                    }}
                  >
                    {b.label}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Big Multiplier Callout Card (homage to TzFilm 26× yellow box) */}
          {frame >= calloutAt && (
            <div
              style={{
                opacity: calloutAnim,
                transform: `scale(${interpolate(calloutAnim, [0, 1], [0.8, 1])})`,
                padding: '44px 42px',
                borderRadius: 24,
                background: calloutColor,
                boxShadow: `0 28px 80px ${calloutColor}55`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 112,
                  fontWeight: 900,
                  lineHeight: 1,
                  color: '#090B10',
                }}
              >
                {callout.bigText}
              </div>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 24,
                  fontWeight: 800,
                  color: 'rgba(9, 11, 16, 0.82)',
                }}
              >
                {callout.subText}
              </div>
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};
