export interface Scene {
  title: string;
  durationMs: number;
  fps: number;
  audio: string;
  marker: { word: string; ms: number };
  arrow: { start: number; end: number; path: string };
  steps: { ms: number; label: string }[];
  captions: { start: number; end: number; text: string }[];
  example: [string, string];
}

// Everything visible is a function of the audio position, including after a seek.
export function at(scene: Scene, positionMs: number) {
  const ms = Math.max(0, Math.min(positionMs, scene.durationMs));
  const { start, end } = scene.arrow;
  const step = scene.steps.reduce((n, s, i) => ms >= s.ms ? i : n, -1);
  const cue = scene.captions.findIndex(c => ms >= c.start && ms < c.end);
  const line = Math.min(1, Math.max(0, (ms - start) / (end - start)));
  return { step, cue, line, ms };
}
export function clock(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
