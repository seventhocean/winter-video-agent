import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

export const FONT_SANS =
  "'PingFang SC', 'SF Pro Rounded', 'SF Pro Display', 'Hiragino Sans GB', -apple-system, BlinkMacSystemFont, sans-serif";
export const FONT_MONO =
  "'SF Pro Rounded', 'SF Pro Display', 'JetBrains Mono', -apple-system, sans-serif";

export type AccentName = 'cyan' | 'emerald' | 'amber' | 'rose' | 'blue' | 'purple' | 'yellow' | 'coral';

export const COLORS = {
  // Neutral bright charcoal (TzFilm-style, NOT gloomy blue-black!)
  bg: '#191A1E',
  surfaceDark: '#23262E',
  surfaceDarkBorder: '#353945',
  surfaceLight: '#FFFFFF',
  surfaceYellow: '#FFE052',
  // Vibrant clean editorial palette
  cyan: '#5DD4FF',
  blue: '#4FA3FF',
  emerald: '#34D399',
  amber: '#FFE052',
  yellow: '#FFE052',
  coral: '#FF8A5B',
  rose: '#FF6B7A',
  purple: '#B794FF',
  googleBlue: '#1A56DB',
  textPrimary: '#FFFFFF',
  textDark: '#14161B',
  textSecondary: 'rgba(235, 238, 245, 0.82)',
  textMuted: 'rgba(180, 186, 198, 0.68)',
};

export function resolveAccent(name?: string): string {
  if (!name) return COLORS.cyan;
  if (name in COLORS) return COLORS[name as AccentName];
  return name;
}

/**
 * Compute an exact aspect-ratio-matched box (width x height) that fits inside
 * (maxW x maxH) with zero letterboxing, zero pillarboxing, and zero cropping.
 */
export function fitBoxToAspect(
  maxW: number,
  maxH: number,
  aspect?: number,
  minW = 200,
  minH = 140,
): { width: number; height: number } {
  if (!aspect || !Number.isFinite(aspect) || aspect <= 0) {
    return { width: Math.round(maxW), height: Math.round(maxH) };
  }
  const safeAspect = Math.min(5.0, Math.max(0.32, aspect));
  if (maxW / maxH > safeAspect) {
    const height = Math.max(minH, Math.round(maxH));
    const width = Math.min(Math.round(maxW), Math.max(minW, Math.round(height * safeAspect)));
    return { width, height };
  }
  const width = Math.max(minW, Math.round(maxW));
  const height = Math.min(Math.round(maxH), Math.max(minH, Math.round(width / safeAspect)));
  return { width, height };
}

/**
 * Bright neutral charcoal studio background with soft depth-of-field horizontal typography watermark.
 * Zero dark-tech dot grids, zero heavy gloomy vignette, zero sci-fi floating particles.
 */
export const DarkStudioBg: React.FC<{
  accent?: string;
  secondaryAccent?: string;
  watermarkText?: string;
}> = ({ watermarkText = 'WINTER  ORIGINAL' }) => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(ellipse at 50% 42%, #23252B 0%, #191A1E 58%, #141518 100%)',
        overflow: 'hidden',
      }}
    >
      {/* Clean, soft-focused horizontal architectural typography watermark (TzFilm signature) */}
      <div
        style={{
          position: 'absolute',
          inset: '-40px -160px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-around',
          opacity: 0.06,
          filter: 'blur(2px)',
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      >
        {[0, 1, 2, 3, 4].map((row) => (
          <div
            key={row}
            style={{
              whiteSpace: 'nowrap',
              fontFamily: FONT_SANS,
              fontSize: 138,
              fontWeight: 900,
              letterSpacing: '0.06em',
              color: '#FFFFFF',
              lineHeight: 1.0,
              transform: `translateX(${(row % 2 === 0 ? -1 : 1) * (frame * 0.25) + (row % 2 === 0 ? -80 : 120)}px)`,
            }}
          >
            {`${watermarkText}   ${watermarkText}   ${watermarkText}`}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export type TransitionStyle = 'none' | 'fade' | 'scan-sweep' | 'slide-push' | 'zoom-blur';

export const SceneTransition: React.FC<{
  styleType?: TransitionStyle;
  accent?: string;
  children: React.ReactNode;
}> = ({ styleType = 'fade', accent = COLORS.yellow, children }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const c = resolveAccent(accent);

  if (styleType === 'none') {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }

  const inDur = 10;
  const outDur = 9;
  const inP = interpolate(frame, [0, inDur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const outP = interpolate(frame, [durationInFrames - outDur, durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });

  if (styleType === 'slide-push') {
    const tx = interpolate(inP, [0, 1], [96, 0]) - interpolate(outP, [0, 1], [0, 72]);
    return (
      <AbsoluteFill style={{ opacity: inP * (1 - outP), transform: `translateX(${tx}px)` }}>
        {children}
      </AbsoluteFill>
    );
  }

  if (styleType === 'zoom-blur') {
    const scale = interpolate(inP, [0, 1], [1.04, 1.0]) + outP * 0.03;
    const blur = (1 - inP) * 7 + outP * 6;
    return (
      <AbsoluteFill
        style={{
          opacity: inP * (1 - outP),
          transform: `scale(${scale})`,
          filter: blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : 'none',
        }}
      >
        {children}
      </AbsoluteFill>
    );
  }

  if (styleType === 'scan-sweep') {
    const sweepY = interpolate(frame, [0, 15], [-10, 110], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    });
    return (
      <AbsoluteFill style={{ opacity: inP * (1 - outP) }}>
        {children}
        {frame < 15 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: `${sweepY}%`,
              height: 3,
              background: `linear-gradient(90deg, transparent, ${c}, #FFFFFF, ${c}, transparent)`,
              boxShadow: `0 0 22px ${c}`,
              pointerEvents: 'none',
              zIndex: 45,
            }}
          />
        )}
      </AbsoluteFill>
    );
  }

  return <AbsoluteFill style={{ opacity: inP * (1 - outP) }}>{children}</AbsoluteFill>;
};

/**
 * Tactile solid physical card (replaces gloomy dark-blue sci-fi glass cards).
 * Supports 'dark' (matte slate with crisp edge & thick drop shadow), 'light' (bright white Apple/Google UI sheet),
 * and 'yellow' (vibrant #FFE052 punchy highlight block with crisp black typography).
 */
export const GlassCard: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
  accentBorder?: string;
  glow?: boolean;
  variant?: 'dark' | 'light' | 'yellow';
}> = ({ children, style, accentBorder, glow = false, variant = 'dark' }) => {
  if (variant === 'light') {
    return (
      <div
        style={{
          position: 'relative',
          background: '#FFFFFF',
          border: `1.5px solid ${accentBorder || 'rgba(15, 23, 42, 0.12)'}`,
          borderRadius: 20,
          boxShadow:
            '0 24px 56px rgba(0, 0, 0, 0.42), 0 6px 0 rgba(0, 0, 0, 0.22)',
          overflow: 'hidden',
          color: COLORS.textDark,
          ...style,
        }}
      >
        {children}
      </div>
    );
  }

  if (variant === 'yellow') {
    return (
      <div
        style={{
          position: 'relative',
          background: 'linear-gradient(180deg, #FFE566 0%, #FFD633 100%)',
          border: '1.5px solid rgba(255, 255, 255, 0.45)',
          borderRadius: 20,
          boxShadow:
            '0 18px 42px rgba(0, 0, 0, 0.42), 0 6px 0 #C49B0E',
          overflow: 'hidden',
          color: COLORS.textDark,
          ...style,
        }}
      >
        {children}
      </div>
    );
  }

  const borderColor = accentBorder || 'rgba(255, 255, 255, 0.14)';
  return (
    <div
      style={{
        position: 'relative',
        background: 'linear-gradient(180deg, #282B34 0%, #20232B 100%)',
        border: `1.8px solid ${borderColor}`,
        borderRadius: 20,
        boxShadow: glow
          ? `0 22px 52px rgba(0, 0, 0, 0.52), 0 7px 0 rgba(10, 12, 16, 0.85), 0 0 28px ${accentBorder}2E`
          : '0 20px 48px rgba(0, 0, 0, 0.46), 0 7px 0 rgba(10, 12, 16, 0.8)',
        overflow: 'hidden',
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/**
 * Signature hollow glowing neon-tube element symbol (H, Ne, C, Ar) just like TzFilm's periodic table cards.
 */
export const NeonTubeSymbol: React.FC<{
  symbol: string;
  color: string;
  size?: number;
}> = ({ symbol, color, size = 122 }) => {
  const c = resolveAccent(color);
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: size * 1.15,
      }}
    >
      {/* Soft warm inner aura behind the tube */}
      <div
        style={{
          position: 'absolute',
          width: size * 1.35,
          height: size * 1.1,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${c}55 0%, transparent 68%)`,
          filter: 'blur(16px)',
          pointerEvents: 'none',
        }}
      />
      <svg
        width={Math.max(190, symbol.length * size * 0.92)}
        height={size * 1.15}
        viewBox={`0 0 ${Math.max(190, symbol.length * size * 0.92)} ${size * 1.15}`}
        style={{ overflow: 'visible' }}
      >
        {/* Outer colored glow stroke */}
        <text
          x="50%"
          y="55%"
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily={FONT_SANS}
          fontSize={size}
          fontWeight="600"
          fill="none"
          stroke={c}
          strokeWidth="6.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 12px ${c}) drop-shadow(0 0 26px ${c}AA)` }}
        >
          {symbol}
        </text>
        {/* Crisp bright white-tinted inner tube core */}
        <text
          x="50%"
          y="55%"
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily={FONT_SANS}
          fontSize={size}
          fontWeight="600"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.88"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          {symbol}
        </text>
      </svg>
    </div>
  );
};

/**
 * Clean, lightweight editorial pill header (replaces heavy sci-fi numbered header bar).
 */
export const ChapterBadge: React.FC<{
  number?: string;
  kicker?: string;
  title: string;
  accent?: string;
}> = ({ title, accent = COLORS.yellow }) => {
  const c = resolveAccent(accent);
  const isLightBadge = c === COLORS.yellow || c === COLORS.amber || c === COLORS.cyan || c === COLORS.emerald;
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 14 }}>
      <div
        style={{
          padding: '10px 26px',
          borderRadius: 999,
          background: c,
          color: isLightBadge ? COLORS.textDark : '#FFFFFF',
          fontFamily: FONT_SANS,
          fontSize: 24,
          fontWeight: 900,
          letterSpacing: '0.02em',
          boxShadow: '0 10px 26px rgba(0,0,0,0.38), 0 4px 0 rgba(0,0,0,0.22)',
        }}
      >
        {title}
      </div>
    </div>
  );
};

export interface SubtitleCue {
  from: number;
  to: number;
  zh: string;
  en?: string;
}

export interface SubtitleHighlight {
  word: string;
  color: string;
}

function renderHighlightedText(text: string, highlights: SubtitleHighlight[]): React.ReactNode {
  if (!highlights.length) return text;
  const sorted = [...highlights].sort((a, b) => b.word.length - a.word.length);
  const pattern = sorted.map((h) => h.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  if (!pattern) return text;
  const re = new RegExp(`(${pattern})`, 'g');
  const parts = text.split(re);
  return parts.map((part, idx) => {
    const match = sorted.find((h) => h.word === part);
    if (!match) return <React.Fragment key={idx}>{part}</React.Fragment>;
    const c = resolveAccent(match.color);
    return (
      <span key={idx} style={{ color: c }}>
        {part}
      </span>
    );
  });
}

export const CinemaSubtitles: React.FC<{
  cues: SubtitleCue[];
  highlights?: SubtitleHighlight[];
}> = ({ cues, highlights = [] }) => {
  const frame = useCurrentFrame();
  const activeIdx = cues.findIndex((c) => frame >= c.from && frame < c.to);
  if (activeIdx === -1) return null;

  const active = cues[activeIdx];
  const prev = activeIdx > 0 ? cues[activeIdx - 1] : null;
  const contiguousFromPrev = prev !== null && active.from - prev.to <= 2;

  const fadeIn = contiguousFromPrev
    ? 1
    : interpolate(frame, [active.from, active.from + 4], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
  const next = activeIdx < cues.length - 1 ? cues[activeIdx + 1] : null;
  const contiguousToNext = next !== null && next.from - active.to <= 2;
  const fadeOut = contiguousToNext
    ? 1
    : interpolate(frame, [active.to - 3, active.to], [1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });

  const opacity = Math.min(fadeIn, fadeOut);
  const y = contiguousFromPrev
    ? 0
    : interpolate(frame, [active.from, active.from + 5], [4, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 24,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 4,
        opacity,
        transform: `translateY(${y}px)`,
        pointerEvents: 'none',
        zIndex: 60,
      }}
    >
      <div
        style={{
          fontFamily: FONT_SANS,
          fontSize: 40,
          fontWeight: 700,
          color: '#FFFFFF',
          letterSpacing: '0.02em',
          padding: '5px 22px',
          borderRadius: 8,
          background: 'rgba(10, 11, 14, 0.78)',
        }}
      >
        {renderHighlightedText(active.zh, highlights)}
      </div>
      {active.en && (
        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: 23,
            fontWeight: 600,
            color: 'rgba(242, 245, 252, 0.92)',
            letterSpacing: '0.01em',
            padding: '3px 16px',
            borderRadius: 6,
            background: 'rgba(10, 11, 14, 0.68)',
          }}
        >
          {active.en}
        </div>
      )}
    </div>
  );
};
