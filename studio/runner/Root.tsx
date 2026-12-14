import React from 'react';
import { Composition } from 'remotion';
import rawTimeline from '../timeline.json';
import { TimelineConfig, WinterStudioAudio, WinterStudioVideo } from './WinterStudioVideo';

const timeline = rawTimeline as TimelineConfig;

const config = {
  defaultProps: { timeline },
  durationInFrames: Math.max(1, timeline.durationInFrames || 300),
  fps: timeline.fps || 30,
  width: timeline.width || 1920,
  height: timeline.height || 1080,
};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="WinterStudioVideo" component={WinterStudioVideo} {...config} />
    <Composition id="WinterStudioAudio" component={WinterStudioAudio} {...config} />
  </>
);
