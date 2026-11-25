import React from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

export const FONT_SANS =
  "'PingFang SC', 'SF Pro Display', 'Hiragino Sans GB', -apple-system, BlinkMacSystemFont, sans-serif";
export const FONT_MONO =
  "'SF Mono', 'JetBrains Mono', ui-monospace, Menlo, monospace";

export type AccentName = 'cyan' | 'emerald' | 'amber' | 'rose';

export const COLORS = {
  bg: '#080A0F',
  cyan: '#38BDF8',
  emerald: '#10B981',
  amber: '#F59E0B',
  rose: '#F43F5E',
  textPrimary: '#F8FAFC',
  textSecondary: 'rgba(226, 232, 240, 0.76)',
  textMuted: 'rgba(148, 163, 184, 0.64)',
};

export function resolveAccent(name?: string): string {
  if (!name) return COLORS.cyan;
  if (name in COLORS) return COLORS[name as AccentName];
  return name;
}

/** Deterministic PRNG (mulberry32) so every seek(frame) renders identically */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const AMBIENT_PARTICLES = (() => {
  const rng = mulberry32(20261126);
  return Array.from({ length: 24 }, () => ({
    x: rng() * 1920,
    y: rng() * 880, // strictly above bottom 170px subtitle safe zone
    r: 1.4 + rng() * 2.4,
    speedY: 0.35 + rng() * 0.75,
    phase: rng() * Math.PI * 2,
  }));
})();

export const DarkStudioBg: React.FC<{
  accent?: string;
  secondaryAccent?: string;
  watermarkText?: string;
}> = ({
  accent = COLORS.cyan,
  secondaryAccent = COLORS.emerald,
  watermarkText = 'WINTER STUDIO  ·  MOTION SYSTEM',
}) => {
  const frame = useCurrentFrame();
  const driftX = Math.sin(frame * 0.015) * 42;
  const driftY = Math.cos(frame * 0.012) * 26;
  const c1 = resolveAccent(accent);
  const c2 = resolveAccent(secondaryAccent);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, overflow: 'hidden' }}>
      <AbsoluteFill
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.065) 1px, transparent 1px)',
          backgroundSize: '30px 30px',
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 920,
          height: 920,
          borderRadius: '50%',
          left: -180 + driftX,
          top: -220 + driftY,
          background: `radial-gradient(circle, ${c1}24 0%, transparent 65%)`,
          filter: 'blur(30px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 820,
          height: 820,
          borderRadius: '50%',
          right: -160 - driftX,
          bottom: -240 - driftY,
          background: `radial-gradient(circle, ${c2}1C 0%, transparent 65%)`,
          filter: 'blur(30px)',
        }}
      />
      {/* Ambient floating light specks (continuous secondary motion, strictly above y=900) */}
      <svg
        width="1920"
        height="900"
        viewBox="0 0 1920 900"
        style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}
      >
        {AMBIENT_PARTICLES.map((p, idx) => {
          const py = ((p.y - frame * p.speedY) % 880 + 880) % 880;
          const px = p.x + Math.sin(frame * 0.03 + p.phase) * 14;
          const op = 0.14 + 0.22 * (0.5 + 0.5 * Math.sin(frame * 0.08 + p.phase));
          return (
            <circle
              key={idx}
              cx={px}
              cy={py}
              r={p.r}
              fill={idx % 3 === 0 ? c1 : '#FFFFFF'}
              fillOpacity={op}
            />
          );
        })}
      </svg>

      <div
        style={{
          position: 'absolute',
          inset: -200,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-around',
          transform: 'rotate(-8deg)',
          opacity: 0.028,
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      >
        {[0, 1, 2, 3, 4, 5].map((row) => (
          <div
            key={row}
            style={{
              whiteSpace: 'nowrap',
              fontFamily: FONT_MONO,
              fontSize: 54,
              fontWeight: 800,
              letterSpacing: '0.16em',
              color: '#FFFFFF',
              transform: `translateX(${(row % 2 === 0 ? -1 : 1) * (frame * 0.35 + row * 90)}px)`,
            }}
          >
            {`${watermarkText}    ${watermarkText}    ${watermarkText}`}
          </div>
        ))}
      </div>
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(3, 5, 10, 0.78) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

export type TransitionStyle = 'none' | 'fade' | 'scan-sweep' | 'slide-push' | 'zoom-blur';

export const SceneTransition: React.FC<{
  styleType?: TransitionStyle;
  accent?: string;
  children: React.ReactNode;
}> = ({ styleType = 'fade', accent = COLORS.cyan, children }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const c = resolveAccent(accent);

  if (styleType === 'none') {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }

  const inDur = 11;
  const outDur = 10;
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
    const tx = interpolate(inP, [0, 1], [120, 0]) - interpolate(outP, [0, 1], [0, 90]);
    return (
      <AbsoluteFill style={{ opacity: inP * (1 - outP), transform: `translateX(${tx}px)` }}>
        {children}
      </AbsoluteFill>
    );
  }

  if (styleType === 'zoom-blur') {
    const scale = interpolate(inP, [0, 1], [1.06, 1.0]) + outP * 0.04;
    const blur = (1 - inP) * 10 + outP * 8;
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
    const sweepY = interpolate(frame, [0, 16], [-10, 110], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.inOut(Easing.cubic),
    });
    return (
      <AbsoluteFill style={{ opacity: inP * (1 - outP) }}>
        {children}
        {frame < 16 && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: `${sweepY}%`,
              height: 4,
              background: `linear-gradient(90deg, transparent, ${c}, #FFFFFF, ${c}, transparent)`,
              boxShadow: `0 0 28px ${c}, 0 0 10px #FFFFFF`,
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

export const GlassCard: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
  accentBorder?: string;
  glow?: boolean;
}> = ({ children, style, accentBorder, glow = false }) => {
  const borderColor = accentBorder || 'rgba(255, 255, 255, 0.12)';
  return (
    <div
      style={{
        position: 'relative',
        background:
          'linear-gradient(160deg, rgba(20, 26, 40, 0.88) 0%, rgba(11, 15, 24, 0.94) 100%)',
        border: `1px solid ${borderColor}`,
        borderRadius: 20,
        boxShadow: glow
          ? `0 28px 70px rgba(0, 0, 0, 0.65), 0 0 36px ${accentBorder}30, inset 0 1px 0 rgba(255,255,255,0.12)`
          : '0 24px 60px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255,255,255,0.09)',
        backdropFilter: 'blur(24px)',
        overflow: 'hidden',
        ...style,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: '12%',
          right: '12%',
          height: 1,
          background: accentBorder
            ? `linear-gradient(90deg, transparent, ${accentBorder}, transparent)`
            : 'linear-gradient(90deg, transparent, rgba(255,255,255,0.32), transparent)',
          pointerEvents: 'none',
        }}
      />
      {children}
    </div>
  );
};

export const ChapterBadge: React.FC<{
  number: string;
  kicker: string;
  title: string;
  accent?: string;
}> = ({ number, kicker, title, accent = COLORS.cyan }) => {
  const c = resolveAccent(accent);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
      <div
        style={{
          fontFamily: FONT_MONO,
          fontSize: 48,
          fontWeight: 800,
          lineHeight: 1,
          color: c,
          textShadow: `0 0 28px ${c}55`,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {number}
      </div>
      <div
        style={{
          width: 2,
          height: 40,
          background: `linear-gradient(180deg, ${c}, transparent)`,
          borderRadius: 2,
        }}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: '0.18em',
            color: c,
            textTransform: 'uppercase',
          }}
        >
          {kicker}
        </div>
        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: 24,
            fontWeight: 700,
            color: COLORS.textPrimary,
            letterSpacing: '0.02em',
          }}
        >
          {title}
        </div>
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
      <span
        key={idx}
        style={{
          color: c,
          textShadow: `0 0 18px ${c}66, 0 2px 10px rgba(0,0,0,0.9)`,
        }}
      >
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

  // Avoid subtitle blink when two cues are back-to-back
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
    : interpolate(frame, [active.from, active.from + 5], [5, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 30,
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
          fontSize: 38,
          fontWeight: 700,
          color: '#FFFFFF',
          letterSpacing: '0.03em',
          textShadow: '0 2px 14px rgba(0,0,0,0.92), 0 0 4px rgba(0,0,0,0.85)',
          padding: '6px 22px',
          borderRadius: 12,
          background: 'rgba(8, 10, 15, 0.58)',
          backdropFilter: 'blur(10px)',
        }}
      >
        {renderHighlightedText(active.zh, highlights)}
      </div>
      {active.en && (
        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: 16,
            fontWeight: 500,
            color: 'rgba(226, 232, 240, 0.85)',
            letterSpacing: '0.02em',
            textShadow: '0 2px 10px rgba(0,0,0,0.95)',
          }}
        >
          {active.en}
        </div>
      )}
    </div>
  );
};
