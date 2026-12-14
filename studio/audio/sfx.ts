import presets from './presets.json';

export type SfxPreset = keyof typeof presets;

export const SFX_FILES: Record<SfxPreset, { file: string; defaultVolume: number; duration: number }> = presets;
