import React from 'react';
import {
  AbsoluteFill,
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
  GlassCard,
  resolveAccent,
} from '../design-system';

export interface TableSpotlightCue {
  colIndex: number;
  label: string;
  color: string;
  from: number;
}

export interface TableSpotlightProps {
  number?: string;
  kicker: string;
  title: string;
  watermark?: string;
  headers: string[];
  rows: string[][];
  spotlights: TableSpotlightCue[];
}

export const TableSpotlight: React.FC<TableSpotlightProps> = ({
  number = '01',
  kicker,
  title,
  watermark = 'STRUCTURED SCRIPT  ·  COLUMN SPOTLIGHT',
  headers,
  rows,
  spotlights,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });

  // Find currently active spotlight column
  let activeCue: TableSpotlightCue | null = null;
  for (const cue of spotlights) {
    if (frame >= cue.from) activeCue = cue;
  }

  const cueAnim = activeCue
    ? spring({
        frame: Math.max(0, frame - activeCue.from),
        fps,
        config: { damping: 15, stiffness: 170 },
      })
    : 0;
  const activeColor = resolveAccent(activeCue?.color || 'amber');

  return (
    <AbsoluteFill>
      <DarkStudioBg accent={activeColor} secondaryAccent={COLORS.cyan} watermarkText={watermark} />

      <div
        style={{
          position: 'absolute',
          inset: '54px 86px 158px 86px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            opacity: enter,
          }}
        >
          <ChapterBadge number={number} kicker={kicker} title={title} accent={activeColor} />

          {activeCue && (
            <div
              key={activeCue.label}
              style={{
                padding: '10px 24px',
                borderRadius: 12,
                background: activeColor,
                color: '#061018',
                fontFamily: FONT_SANS,
                fontSize: 20,
                fontWeight: 900,
                boxShadow: `0 12px 34px ${activeColor}66`,
                transform: `scale(${interpolate(cueAnim, [0, 1], [0.85, 1])})`,
              }}
            >
              聚焦列 · {activeCue.label}
            </div>
          )}
        </div>

        {/* Structured Multi-Column Table with Column Spotlight */}
        <GlassCard
          accentBorder="rgba(255,255,255,0.12)"
          style={{
            flex: 1,
            marginTop: 26,
            padding: 24,
            display: 'flex',
            flexDirection: 'column',
            opacity: enter,
            transform: `translateY(${interpolate(enter, [0, 1], [28, 0])}px)`,
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${headers.length}, 1fr)`,
              gap: 14,
              flex: 1,
            }}
          >
            {headers.map((header, colIdx) => {
              const isFocused = activeCue !== null && activeCue.colIndex === colIdx;
              const isDimmed = activeCue !== null && !isFocused;
              return (
                <div
                  key={header}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                    padding: 16,
                    borderRadius: 16,
                    background: isFocused
                      ? `${activeColor}18`
                      : 'rgba(255,255,255,0.025)',
                    border: isFocused
                      ? `2px solid ${activeColor}`
                      : '1px solid rgba(255,255,255,0.07)',
                    boxShadow: isFocused ? `0 0 38px ${activeColor}36` : 'none',
                    opacity: isDimmed ? 0.34 : 1,
                    transform: isFocused
                      ? `scale(${interpolate(cueAnim, [0, 1], [1.0, 1.025])})`
                      : 'scale(0.99)',
                  }}
                >
                  {/* Column Header */}
                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: 10,
                      background: isFocused ? activeColor : 'rgba(255,255,255,0.08)',
                      color: isFocused ? '#061018' : COLORS.textPrimary,
                      fontFamily: FONT_SANS,
                      fontSize: 20,
                      fontWeight: 800,
                      textAlign: 'center',
                    }}
                  >
                    {header}
                  </div>

                  {/* Column Cells */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                    {rows.map((row, rowIdx) => (
                      <div
                        key={rowIdx}
                        style={{
                          flex: 1,
                          padding: '14px 16px',
                          borderRadius: 10,
                          background: isFocused
                            ? 'rgba(8, 12, 22, 0.78)'
                            : 'rgba(255,255,255,0.03)',
                          border: isFocused
                            ? `1px solid ${activeColor}44`
                            : '1px solid rgba(255,255,255,0.05)',
                          fontFamily: FONT_SANS,
                          fontSize: 18,
                          lineHeight: 1.45,
                          fontWeight: isFocused ? 700 : 500,
                          color: isFocused ? '#FFFFFF' : COLORS.textSecondary,
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        {row[colIdx] || '—'}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </GlassCard>
      </div>
    </AbsoluteFill>
  );
};
