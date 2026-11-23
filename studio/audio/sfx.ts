export type SfxPreset =
  | 'swoosh'
  | 'whoosh'
  | 'pop'
  | 'snap'
  | 'soft'
  | 'click'
  | 'sparkle'
  | 'impact'
  | 'keyboard';

export const SFX_FILES: Record<SfxPreset, { file: string; defaultVolume: number; duration: number }> = {
  swoosh: { file: 'sfx/swoosh-quick.mp3', defaultVolume: 0.3, duration: 24 },
  whoosh: { file: 'sfx/whoosh-fast.mp3', defaultVolume: 0.3, duration: 28 },
  pop: { file: 'sfx/pop.mp3', defaultVolume: 0.24, duration: 18 },
  snap: { file: 'sfx/transition-snap.mp3', defaultVolume: 0.34, duration: 24 },
  soft: { file: 'sfx/transition-soft.mp3', defaultVolume: 0.26, duration: 26 },
  click: { file: 'sfx/click-camera.mp3', defaultVolume: 0.32, duration: 20 },
  sparkle: { file: 'sfx/sparkle.mp3', defaultVolume: 0.26, duration: 36 },
  impact: { file: 'sfx/impact-cine.mp3', defaultVolume: 0.36, duration: 42 },
  keyboard: { file: 'sfx/keyboard.mp3', defaultVolume: 0.22, duration: 36 },
};
