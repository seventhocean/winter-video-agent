import React from 'react';
import {
  AbsoluteFill,
  Audio,
  interpolate,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { SFX_FILES, SfxPreset } from '../audio/sfx';
import { CinemaSubtitles, COLORS, SubtitleCue } from '../design-system';
import { BehindPersonTitle } from '../scenes/BehindPersonTitle';
import { BrollStage } from '../scenes/BrollStage';
import { CornerHud } from '../scenes/CornerHud';
import { DualCompareScene } from '../scenes/DualCompareScene';
import { GlobalNetworkNode } from '../scenes/GlobalNetworkNode';
import { HardwareBreakdown } from '../scenes/HardwareBreakdown';
import { MetricBarCompare } from '../scenes/MetricBarCompare';
import { SeriesTitleCard } from '../scenes/SeriesTitleCard';

export interface TimelineSegment {
  type:
    | 'behind-person-title'
    | 'corner-hud'
    | 'dual-compare'
    | 'series-title'
    | 'global-node'
    | 'hardware-breakdown'
    | 'metric-bar-compare'
    | 'broll-stage';
  from: number;
  duration: number;
  props: Record<string, any>;
}

export interface TimelineSfx {
  from: number;
  preset: SfxPreset;
  volume?: number;
}

export interface TimelineConfig {
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  sourceVideo: string;
  segments: TimelineSegment[];
  subtitles: SubtitleCue[];
  sfx: TimelineSfx[];
}

function renderSegment(seg: TimelineSegment): React.ReactNode {
  switch (seg.type) {
    case 'behind-person-title':
      return <BehindPersonTitle {...(seg.props as any)} />;
    case 'corner-hud':
      return <CornerHud {...(seg.props as any)} />;
    case 'dual-compare':
      return <DualCompareScene {...(seg.props as any)} />;
    case 'series-title':
      return <SeriesTitleCard {...(seg.props as any)} />;
    case 'global-node':
      return <GlobalNetworkNode {...(seg.props as any)} />;
    case 'hardware-breakdown':
      return <HardwareBreakdown {...(seg.props as any)} />;
    case 'metric-bar-compare':
      return <MetricBarCompare {...(seg.props as any)} />;
    case 'broll-stage':
      return <BrollStage {...(seg.props as any)} />;
    default:
      return null;
  }
}

export const WinterStudioVideo: React.FC<{ timeline: TimelineConfig }> = ({ timeline }) => {
  const frame = useCurrentFrame();
  const subtleScale = interpolate(frame % 180, [0, 180], [1.0, 1.032], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      {/* Continuous Master Audio */}
      <Audio src={staticFile(timeline.sourceVideo)} volume={1.0} />

      {/* Clean Talking Head Base Layer (ZERO half-screen dark mask!) */}
      <AbsoluteFill style={{ overflow: 'hidden' }}>
        <OffthreadVideo
          src={staticFile(timeline.sourceVideo)}
          muted
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${subtleScale})`,
          }}
        />
      </AbsoluteFill>

      {/* Visual Segments */}
      {timeline.segments.map((seg, idx) => (
        <Sequence key={`${seg.type}-${idx}`} from={seg.from} durationInFrames={seg.duration}>
          {renderSegment(seg)}
        </Sequence>
      ))}

      {/* Clean Cinema Subtitles */}
      <CinemaSubtitles cues={timeline.subtitles} />

      {/* Crisp SFX Track */}
      {timeline.sfx.map((cue, idx) => {
        const spec = SFX_FILES[cue.preset];
        if (!spec) return null;
        return (
          <Sequence key={`sfx-${idx}`} from={cue.from} durationInFrames={spec.duration}>
            <Audio src={staticFile(spec.file)} volume={cue.volume ?? spec.defaultVolume} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
