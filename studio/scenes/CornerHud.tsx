import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS, FONT_MONO, FONT_SANS, GlassCard, resolveAccent } from '../design-system';

export interface CornerHudProps {
  mode: 'pill' | 'roadmap';
  kicker?: string;
  label?: string;
  accent?: string;
  position?: 'top-right' | 'top-left';
  steps?: { num: string; text: string; at: number }[];
}

export const CornerHud: React.FC<CornerHudProps> = ({
  mode,
  kicker = '',
  label = '',
  accent = 'cyan',
  position = 'top-right',
  steps = [],
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 150 } });
  const c = resolveAccent(accent);

  if (mode === 'roadmap') {
    return (
      <div
        style={{
          position: 'absolute',
          top: 48,
          left: '50%',
          transform: `translateX(-50%) translateY(${interpolate(enter, [0, 1], [-24, 0])}px)`,
          opacity: enter,
        }}
      >
        <GlassCard
          accentBorder={`${c}66`}
          style={{
            padding: '12px 24px',
            borderRadius: 999,
            display: 'flex',
            alignItems: 'center',
            gap: 24,
          }}
        >
          {steps.map((s, idx) => {
            const active = frame >= s.at;
            return (
              <React.Fragment key={s.num}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, opacity: active ? 1 : 0.42 }}>
                  <span
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 13,
                      fontWeight: 800,
                      padding: '3px 8px',
                      borderRadius: 999,
                      background: active ? c : 'rgba(255,255,255,0.1)',
                      color: active ? '#061018' : '#FFFFFF',
                    }}
                  >
                    {s.num}
                  </span>
                  <span style={{ fontFamily: FONT_SANS, fontSize: 17, fontWeight: 700, color: '#FFFFFF' }}>
                    {s.text}
                  </span>
                </div>
                {idx < steps.length - 1 && (
                  <span style={{ fontFamily: FONT_MONO, fontSize: 14, color: 'rgba(255,255,255,0.3)' }}>→</span>
                )}
              </React.Fragment>
            );
          })}
        </GlassCard>
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: 56,
        ...(position === 'top-right' ? { right: 64 } : { left: 64 }),
        opacity: enter,
        transform: `translateY(${interpolate(enter, [0, 1], [-18, 0])}px)`,
      }}
    >
      <GlassCard
        accentBorder={`${c}66`}
        style={{
          padding: '12px 22px',
          borderRadius: 14,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <div
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            backgroundColor: c,
            boxShadow: `0 0 12px ${c}`,
          }}
        />
        <div>
          <div style={{ fontFamily: FONT_MONO, fontSize: 11, fontWeight: 800, color: c, letterSpacing: '0.16em' }}>
            {kicker}
          </div>
          <div style={{ fontFamily: FONT_SANS, fontSize: 18, fontWeight: 700, color: '#FFFFFF', marginTop: 1 }}>
            {label}
          </div>
        </div>
      </GlassCard>
    </div>
  );
};
