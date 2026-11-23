import React from 'react';
import { Composition } from 'remotion';
import rawTimeline from '../timeline.json';
import { TimelineConfig, WinterStudioVideo } from './WinterStudioVideo';

const timeline = rawTimeline as TimelineConfig;

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="WinterStudioVideo"
      component={WinterStudioVideo}
      defaultProps={{ timeline }}
      durationInFrames={Math.max(1, timeline.durationInFrames || 300)}
      fps={timeline.fps || 30}
      width={timeline.width || 1920}
      height={timeline.height || 1080}
    />
  );
};
