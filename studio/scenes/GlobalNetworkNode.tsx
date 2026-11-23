import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { COLORS, DarkStudioBg, FONT_MONO, FONT_SANS, GlassCard } from '../design-system';

export interface GlobalNetworkNodeProps {
  kicker: string;
  title: string;
  urlPill: string;
  watermark?: string;
  nodes?: string[];
}

const NODE_COORDS = [
  { x: 260, y: 260 },
  { x: 1620, y: 250 },
  { x: 310, y: 740 },
  { x: 1580, y: 730 },
];

export const GlobalNetworkNode: React.FC<GlobalNetworkNodeProps> = ({
  kicker,
  title,
  urlPill,
  watermark = 'PUBLIC IP  ·  ALWAYS ONLINE',
  nodes = ['TOKYO · 用户', 'SAN FRANCISCO · 朋友', 'SHANGHAI · 访客', 'LONDON · 客户'],
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });
  const exit = interpolate(frame, [durationInFrames - 10, durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const dashOffset = -frame * 4;

  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <DarkStudioBg accent={COLORS.emerald} secondaryAccent={COLORS.cyan} watermarkText={watermark} />

      <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        {NODE_COORDS.map((c, i) => (
          <g key={i}>
            <line x1={c.x} y1={c.y} x2={960} y2={490} stroke="rgba(56,189,248,0.22)" strokeWidth="2.5" />
            <line
              x1={c.x}
              y1={c.y}
              x2={960}
              y2={490}
              stroke={COLORS.emerald}
              strokeWidth="2.5"
              strokeDasharray="12 14"
              strokeDashoffset={dashOffset}
            />
            <circle cx={c.x} cy={c.y} r="10" fill={COLORS.cyan} />
            <circle cx={c.x} cy={c.y} r="22" fill="none" stroke={COLORS.cyan} strokeOpacity="0.35" strokeWidth="1.5" />
          </g>
        ))}

        {[0, 1, 2].map((ring) => {
          const r = 110 + ((frame * 2.5 + ring * 90) % 270);
          const op = interpolate(r, [110, 380], [0.45, 0]);
          return (
            <circle
              key={ring}
              cx="960"
              cy="490"
              r={r}
              fill="none"
              stroke={COLORS.emerald}
              strokeOpacity={op}
              strokeWidth="2"
            />
          );
        })}
      </svg>

      {NODE_COORDS.map((c, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: c.x - 105,
            top: c.y + 28,
            width: 210,
            textAlign: 'center',
            fontFamily: FONT_MONO,
            fontSize: 13,
            fontWeight: 700,
            color: COLORS.textSecondary,
            letterSpacing: '0.08em',
            opacity: enter,
          }}
        >
          {nodes[i] || `NODE 0${i + 1}`}
        </div>
      ))}

      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 490,
          transform: `translate(-50%, -50%) scale(${interpolate(enter, [0, 1], [0.82, 1])})`,
          opacity: enter,
        }}
      >
        <GlassCard
          accentBorder="rgba(16, 185, 129, 0.7)"
          glow
          style={{
            padding: '34px 52px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ fontFamily: FONT_MONO, fontSize: 14, fontWeight: 800, color: COLORS.emerald, letterSpacing: '0.2em' }}>
            ● {kicker}
          </div>
          <div style={{ fontFamily: FONT_SANS, fontSize: 44, fontWeight: 900, color: COLORS.textPrimary }}>
            {title}
          </div>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 18,
              color: COLORS.cyan,
              padding: '6px 18px',
              borderRadius: 999,
              background: 'rgba(56,189,248,0.12)',
              border: '1px solid rgba(56,189,248,0.35)',
            }}
          >
            {urlPill}
          </div>
        </GlassCard>
      </div>
    </AbsoluteFill>
  );
};
