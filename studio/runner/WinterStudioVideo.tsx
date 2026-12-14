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
import {
  CinemaSubtitles,
  COLORS,
  SceneTransition,
  SubtitleCue,
  SubtitleHighlight,
  TransitionStyle,
} from '../design-system';
import { AnnotatedZoomStage } from '../scenes/AnnotatedZoomStage';
import { BeforeAfterSplit } from '../scenes/BeforeAfterSplit';
import { BehindPersonTitle } from '../scenes/BehindPersonTitle';
import { BrollStage } from '../scenes/BrollStage';
import { ContrastCards } from '../scenes/ContrastCards';
import { CornerHud } from '../scenes/CornerHud';
import { DualCompareScene } from '../scenes/DualCompareScene';
import { ElementCardMatrix } from '../scenes/ElementCardMatrix';
import { GlobalNetworkNode } from '../scenes/GlobalNetworkNode';
import { HardwareBreakdown } from '../scenes/HardwareBreakdown';
import { KineticTalkingHead } from '../scenes/KineticTalkingHead';
import { MetricBarCompare } from '../scenes/MetricBarCompare';
import { SeriesTitleCard } from '../scenes/SeriesTitleCard';
import { SpeakerOverlay } from '../scenes/SpeakerOverlay';
import { TableSpotlight } from '../scenes/TableSpotlight';
import { TimelineFlow } from '../scenes/TimelineFlow';
import { ChapterBarItem, TopChapterBar } from '../scenes/TopChapterBar';

export interface TimelineSegment {
  type:
    | 'behind-person-title'
    | 'corner-hud'
    | 'dual-compare'
    | 'series-title'
    | 'global-node'
    | 'hardware-breakdown'
    | 'metric-bar-compare'
    | 'broll-stage'
    | 'speaker-overlay'
    | 'table-spotlight'
    | 'timeline-flow'
    | 'element-card-matrix'
    | 'before-after-split'
    | 'annotated-zoom-stage'
    | 'top-chapter-bar'
    | 'kinetic-talking-head'
    | 'contrast-cards';
  from: number;
  duration: number;
  transition?: TransitionStyle;
  props: Record<string, any>;
}

export interface TimelineSfx {
  from: number;
  preset: SfxPreset;
  volume?: number;
}

export interface TimelineBgm {
  src: string;
  volume?: number;
  duckVolume?: number;
  fadeInFrames?: number;
  fadeOutFrames?: number;
}

export interface CameraCue {
  from: number;
  to: number;
  scale: number;
}

export interface TimelineConfig {
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  sourceVideo?: string;
  sourceHasAudio?: boolean;
  bgm?: TimelineBgm | null;
  chapterBar?: { items: ChapterBarItem[]; accent?: string } | null;
  cameraCues?: CameraCue[];
  subtitleHighlights?: SubtitleHighlight[];
  segments: TimelineSegment[];
  subtitles: SubtitleCue[];
  sfx: TimelineSfx[];
}

function renderSegment(seg: TimelineSegment, sourceVideo?: string): React.ReactNode {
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
    case 'speaker-overlay':
      return (
        <SpeakerOverlay
          sourceVideo={sourceVideo || 'assets/source.mp4'}
          startFromFrame={seg.from}
          {...(seg.props as any)}
        />
      );
    case 'table-spotlight':
      return <TableSpotlight {...(seg.props as any)} />;
    case 'timeline-flow':
      return <TimelineFlow {...(seg.props as any)} />;
    case 'element-card-matrix':
      return <ElementCardMatrix {...(seg.props as any)} />;
    case 'before-after-split':
      return <BeforeAfterSplit {...(seg.props as any)} />;
    case 'annotated-zoom-stage':
      return <AnnotatedZoomStage {...(seg.props as any)} />;
    case 'top-chapter-bar':
      return <TopChapterBar {...(seg.props as any)} />;
    case 'kinetic-talking-head':
      return <KineticTalkingHead {...(seg.props as any)} />;
    case 'contrast-cards':
      return <ContrastCards {...(seg.props as any)} />;
    default:
      return null;
  }
}

const OPAQUE_FULLSCREEN_TYPES = new Set([
  'behind-person-title',
  'dual-compare',
  'series-title',
  'global-node',
  'hardware-breakdown',
  'metric-bar-compare',
  'broll-stage',
  'table-spotlight',
  'timeline-flow',
  'element-card-matrix',
  'before-after-split',
  'annotated-zoom-stage',
  'contrast-cards',
]);

function isBaseVideoOccluded(frame: number, segments: TimelineSegment[]): boolean {
  for (const seg of segments) {
    const isOpaque =
      OPAQUE_FULLSCREEN_TYPES.has(seg.type) ||
      (seg.type === 'speaker-overlay' && seg.props?.mode === 'split-card');
    if (!isOpaque) continue;
    const hasTrans = Boolean(seg.transition && seg.transition !== 'none');
    const padIn = hasTrans ? 11 : 0;
    const padOut = hasTrans ? 10 : 0;
    if (frame >= seg.from + padIn && frame < seg.from + seg.duration - padOut) {
      return true;
    }
  }
  return false;
}

// The audio-only composition shares the exact same mix without mounting visual scenes.
export const WinterStudioAudio: React.FC<{ timeline: TimelineConfig }> = ({ timeline }) => {
  const bgm = timeline.bgm;
  const totalFrames = Math.max(1, timeline.durationInFrames || 300);

  return (
    <>
      {/* Continuous Master Audio (optional so pure-MG pre-production previews also work) */}
      {timeline.sourceVideo && timeline.sourceHasAudio !== false && (
        <Audio src={staticFile(timeline.sourceVideo)} volume={1.0} />
      )}

      {/* Optional Real BGM Track with Auto-Loop, Fade In/Out, and Voice Ducking */}
      {bgm?.src && (
        <Audio
          src={staticFile(bgm.src)}
          loop
          volume={(f) => {
            const baseVol = bgm.volume ?? 0.11;
            const duckVol = bgm.duckVolume ?? baseVol;
            const fadeIn = interpolate(f, [0, bgm.fadeInFrames ?? 24], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const fadeOut = interpolate(
              f,
              [totalFrames - (bgm.fadeOutFrames ?? 36), totalFrames],
              [1, 0],
              { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
            );
            const hasSpeech = timeline.subtitles.some((s) => f >= s.from && f < s.to);
            const target = hasSpeech ? duckVol : Math.min(0.22, baseVol * 1.45);
            return target * fadeIn * fadeOut;
          }}
        />
      )}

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
    </>
  );
};

export const WinterStudioVideo: React.FC<{ timeline: TimelineConfig }> = ({ timeline }) => {
  const frame = useCurrentFrame();
  const baseOccluded = isBaseVideoOccluded(frame, timeline.segments);
  // Smooth continuous organic breathing (zero abrupt periodic jump!) + optional director punch-in cues
  const organicBreath = 1.0 + (1 - Math.cos((frame * Math.PI) / 150)) * 0.015;
  let punchScale = 1.0;
  for (const cue of timeline.cameraCues || []) {
    if (frame >= cue.from && frame < cue.to) {
      const rampIn = interpolate(frame, [cue.from, cue.from + 14], [1.0, cue.scale], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const rampOut = interpolate(frame, [cue.to - 12, cue.to], [cue.scale, 1.0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      punchScale = Math.min(rampIn, rampOut);
      break;
    }
  }
  const subtleScale = organicBreath * punchScale;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <WinterStudioAudio timeline={timeline} />

      {/* Clean Talking Head Base Layer (skipped when 100% occluded by full-screen opaque MG to cut render time ~2x) */}
      {timeline.sourceVideo && !baseOccluded && (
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
      )}

      {/* Visual Segments (with optional transition wrappers) */}
      {timeline.segments.map((seg, idx) => {
        const content = renderSegment(seg, timeline.sourceVideo);
        const wrapped =
          seg.transition && seg.transition !== 'none' ? (
            <SceneTransition styleType={seg.transition} accent={seg.props?.accent}>
              {content}
            </SceneTransition>
          ) : (
            content
          );
        return (
          <Sequence key={`${seg.type}-${idx}`} from={seg.from} durationInFrames={seg.duration}>
            {wrapped}
          </Sequence>
        );
      })}

      {/* Optional Persistent Top Chapter Progress Breadcrumb */}
      {timeline.chapterBar && timeline.chapterBar.items.length > 0 && (
        <TopChapterBar
          items={timeline.chapterBar.items}
          accent={timeline.chapterBar.accent}
        />
      )}

      {/* Clean Cinema Subtitles with Global A/B Keyword Highlights */}
      <CinemaSubtitles
        cues={timeline.subtitles}
        highlights={timeline.subtitleHighlights || []}
      />
    </AbsoluteFill>
  );
};
