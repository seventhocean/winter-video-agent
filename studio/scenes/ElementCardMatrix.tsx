import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  COLORS,
  DarkStudioBg,
  FONT_MONO,
  FONT_SANS,
  GlassCard,
  NeonTubeSymbol,
  resolveAccent,
} from '../design-system';

export interface ElementModelCard {
  atomicNumber: string;
  symbol: string;
  zhName: string;
  modelName: string;
  tier?: string;
  roleTag: string;
  desc: string;
  accent: string;
  recommended?: boolean;
  at: number;
}

export interface ElementCardMatrixProps {
  number?: string;
  kicker?: string;
  title: string;
  watermark?: string;
  cards: ElementModelCard[];
  summaryCard?: {
    title: string;
    subtitle: string;
    badge?: string;
  };
  footerNote?: string;
}

const TILTS = [-1.6, 0.5, 1.8, -1.2];

export const ElementCardMatrix: React.FC<ElementCardMatrixProps> = ({
  title,
  watermark = 'WINTER  ORIGINAL',
  cards,
  summaryCard,
  footerNote,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });

  let activeIdx = -1;
  cards.forEach((card, idx) => {
    if (frame >= card.at) activeIdx = idx;
  });

  return (
    <AbsoluteFill>
      <DarkStudioBg watermarkText={watermark} />

      <div
        style={{
          position: 'absolute',
          inset: '86px 100px 158px 100px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Top punchy bright yellow tactile pill (TzFilm signature) */}
        <div
          style={{
            opacity: enter,
            transform: `translateY(${interpolate(enter, [0, 1], [-18, 0])}px)`,
          }}
        >
          <GlassCard
            variant="yellow"
            style={{
              padding: '12px 34px',
              borderRadius: 999,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <span
              style={{
                fontFamily: FONT_SANS,
                fontSize: 28,
                fontWeight: 900,
                color: COLORS.textDark,
                letterSpacing: '0.02em',
              }}
            >
              {title}
            </span>
          </GlassCard>
        </div>

        {/* Center: Compact tactile periodic-table poker cards + bottom shelf */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 24,
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 44,
              width: '100%',
            }}
          >
            {cards.map((card, idx) => {
              const col = resolveAccent(card.accent);
              const shown = frame >= card.at;
              const isCurrent = idx === activeIdx;
              const s = spring({
                frame: Math.max(0, frame - card.at),
                fps,
                config: { damping: 14, stiffness: 150 },
              });
              const tilt = TILTS[idx % TILTS.length];
              const breath = isCurrent ? 1 + Math.sin(frame * 0.08) * 0.01 : 1;

              return (
                <div
                  key={card.symbol}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 18,
                    opacity: shown ? s : 0.18,
                    transform: shown
                      ? `translateY(${interpolate(s, [0, 1], [34, 0]) + (isCurrent ? -10 : 0)}px) rotate(${tilt}deg) scale(${(isCurrent ? 1.05 : 0.98) * breath})`
                      : `rotate(${tilt}deg) scale(0.95)`,
                  }}
                >
                  {/* Tactile Periodic Element Card */}
                  <GlassCard
                    variant="dark"
                    accentBorder={col}
                    glow={isCurrent || Boolean(card.recommended)}
                    style={{
                      width: 286,
                      height: 340,
                      padding: '20px 24px 24px 24px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    {/* Atomic number & tier badge */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: 32,
                          fontWeight: 800,
                          color: col,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {card.atomicNumber}
                      </span>
                      {card.tier && (
                        <span
                          style={{
                            padding: '4px 14px',
                            borderRadius: 999,
                            background:
                              card.tier === 'ULTRA' || card.recommended
                                ? COLORS.yellow
                                : 'rgba(255,255,255,0.12)',
                            color:
                              card.tier === 'ULTRA' || card.recommended
                                ? COLORS.textDark
                                : '#FFFFFF',
                            fontFamily: FONT_MONO,
                            fontSize: 13,
                            fontWeight: 900,
                            letterSpacing: '0.08em',
                          }}
                        >
                          {card.recommended ? `★ ${card.tier}` : card.tier}
                        </span>
                      )}
                    </div>

                    {/* Signature Hollow Neon Tube Symbol */}
                    <NeonTubeSymbol symbol={card.symbol} color={col} size={118} />

                    {/* Chinese Element Name + Full Model Name */}
                    <div style={{ textAlign: 'center' }}>
                      <div
                        style={{
                          fontFamily: FONT_SANS,
                          fontSize: 34,
                          fontWeight: 900,
                          color: '#FFFFFF',
                          lineHeight: 1.15,
                        }}
                      >
                        {card.zhName}
                      </div>
                      <div
                        style={{
                          fontFamily: FONT_MONO,
                          fontSize: 17,
                          fontWeight: 600,
                          color: COLORS.textSecondary,
                          marginTop: 6,
                        }}
                      >
                        {card.modelName}
                      </div>
                    </div>
                  </GlassCard>

                  {/* Bright tactile role block under each element card */}
                  <GlassCard
                    variant={card.recommended ? 'yellow' : 'light'}
                    style={{
                      width: 286,
                      padding: '14px 18px',
                      borderRadius: 16,
                      textAlign: 'center',
                    }}
                  >
                    <div
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 21,
                        fontWeight: 900,
                        color: COLORS.textDark,
                      }}
                    >
                      {card.roleTag}
                    </div>
                    <div
                      style={{
                        fontFamily: FONT_SANS,
                        fontSize: 15,
                        fontWeight: 600,
                        color: 'rgba(20, 22, 27, 0.72)',
                        marginTop: 4,
                        lineHeight: 1.35,
                      }}
                    >
                      {card.desc}
                    </div>
                  </GlassCard>
                </div>
              );
            })}
          </div>

          {/* Optional bright summary bar */}
          {summaryCard && (
            <GlassCard
              variant="yellow"
              style={{
                padding: '12px 30px',
                borderRadius: 16,
                display: 'flex',
                alignItems: 'center',
                gap: 16,
              }}
            >
              <span style={{ fontFamily: FONT_SANS, fontSize: 22, fontWeight: 900, color: COLORS.textDark }}>
                {summaryCard.title}
              </span>
              <span style={{ fontFamily: FONT_SANS, fontSize: 18, fontWeight: 700, color: 'rgba(20,22,27,0.75)' }}>
                {summaryCard.subtitle}
              </span>
            </GlassCard>
          )}
        </div>

        {/* Crisp minimal magazine footnote bottom-right */}
        {footerNote && (
          <div
            style={{
              alignSelf: 'flex-end',
              fontFamily: FONT_MONO,
              fontSize: 13,
              fontWeight: 700,
              color: 'rgba(255,255,255,0.48)',
              letterSpacing: '0.1em',
            }}
          >
            {footerNote}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
