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

export interface ElementModelCard {
  atomicNumber: string;
  symbol: string;
  zhName: string;
  modelName: string;
  tier: string;
  roleTag: string;
  desc: string;
  accent: string;
  recommended?: boolean;
  at: number;
}

export interface ElementCardMatrixProps {
  number?: string;
  kicker: string;
  title: string;
  watermark?: string;
  cards: ElementModelCard[];
  footerNote?: string;
}

export const ElementCardMatrix: React.FC<ElementCardMatrixProps> = ({
  number = '03',
  kicker,
  title,
  watermark = 'GEMINI 4  ·  MODEL MATRIX',
  cards,
  footerNote,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });

  // Latest active card index
  let activeIdx = -1;
  cards.forEach((card, idx) => {
    if (frame >= card.at) activeIdx = idx;
  });

  return (
    <AbsoluteFill>
      <DarkStudioBg
        accent={activeIdx >= 0 ? cards[activeIdx].accent : COLORS.cyan}
        secondaryAccent={COLORS.amber}
        watermarkText={watermark}
      />

      <div
        style={{
          position: 'absolute',
          inset: '86px 88px 168px 88px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ opacity: enter }}>
          <ChapterBadge
            number={number}
            kicker={kicker}
            title={title}
            accent={activeIdx >= 0 ? cards[activeIdx].accent : COLORS.cyan}
          />
        </div>

        {/* Periodic-table style element cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${cards.length}, 1fr)`,
            gap: 32,
            flex: 1,
            alignItems: 'center',
            marginTop: 18,
          }}
        >
          {cards.map((card, idx) => {
            const col = resolveAccent(card.accent);
            const shown = frame >= card.at;
            const isCurrent = idx === activeIdx;
            const s = spring({
              frame: Math.max(0, frame - card.at),
              fps,
              config: { damping: 15, stiffness: 150 },
            });
            const breath = isCurrent ? 1 + Math.sin(frame * 0.08) * 0.008 : 1;

            return (
              <GlassCard
                key={card.symbol}
                accentBorder={isCurrent ? col : shown ? `${col}66` : 'rgba(255,255,255,0.08)'}
                glow={isCurrent || Boolean(shown && card.recommended)}
                style={{
                  height: 520,
                  padding: '28px 30px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  opacity: shown ? (isCurrent ? 1 : 0.74) * s : 0.18,
                  transform: shown
                    ? `translateY(${interpolate(s, [0, 1], [36, 0]) + (isCurrent ? -14 : 0)}px) scale(${(isCurrent ? 1.03 : 0.98) * breath})`
                    : 'scale(0.96)',
                }}
              >
                {/* Top row: Atomic number & Tier badge */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 34,
                      fontWeight: 800,
                      color: col,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {card.atomicNumber}
                  </span>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {card.recommended && (
                      <span
                        style={{
                          padding: '5px 12px',
                          borderRadius: 999,
                          background: `${COLORS.emerald}26`,
                          border: `1px solid ${COLORS.emerald}88`,
                          fontFamily: FONT_SANS,
                          fontSize: 13,
                          fontWeight: 800,
                          color: '#6EE7B7',
                        }}
                      >
                        ★ 主力推荐
                      </span>
                    )}
                    <span
                      style={{
                        padding: '5px 14px',
                        borderRadius: 8,
                        background: `${col}22`,
                        border: `1px solid ${col}70`,
                        fontFamily: FONT_MONO,
                        fontSize: 13,
                        fontWeight: 800,
                        letterSpacing: '0.12em',
                        color: col,
                      }}
                    >
                      {card.tier}
                    </span>
                  </div>
                </div>

                {/* Center: Giant Periodic Symbol */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 8,
                    margin: '6px 0',
                  }}
                >
                  <div
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 148,
                      fontWeight: 900,
                      lineHeight: 0.95,
                      color: col,
                      textShadow: `0 0 46px ${col}66, 0 8px 24px rgba(0,0,0,0.6)`,
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {card.symbol}
                  </div>
                  <div
                    style={{
                      fontFamily: FONT_SANS,
                      fontSize: 28,
                      fontWeight: 800,
                      color: COLORS.textPrimary,
                    }}
                  >
                    {card.zhName}
                  </div>
                  <div
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 16,
                      fontWeight: 700,
                      color: COLORS.textSecondary,
                      letterSpacing: '0.04em',
                    }}
                  >
                    {card.modelName}
                  </div>
                </div>

                {/* Bottom: Role pill + Plain-English description */}
                <div
                  style={{
                    paddingTop: 18,
                    borderTop: '1px solid rgba(255,255,255,0.09)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      display: 'inline-block',
                      alignSelf: 'flex-start',
                      padding: '4px 12px',
                      borderRadius: 8,
                      background: `${col}1E`,
                      fontFamily: FONT_SANS,
                      fontSize: 16,
                      fontWeight: 800,
                      color: col,
                    }}
                  >
                    {card.roleTag}
                  </div>
                  <div
                    style={{
                      fontFamily: FONT_SANS,
                      fontSize: 18,
                      lineHeight: 1.5,
                      color: COLORS.textSecondary,
                    }}
                  >
                    {card.desc}
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>

        {footerNote && (
          <div
            style={{
              textAlign: 'center',
              fontFamily: FONT_MONO,
              fontSize: 14,
              fontWeight: 700,
              color: COLORS.textMuted,
              letterSpacing: '0.08em',
            }}
          >
            {footerNote}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
