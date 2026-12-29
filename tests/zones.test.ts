import { describe, expect, it } from 'vitest';
import { bestZone, bodyOf, zoneAt, type Landmark } from '../src/core/zones';

const W = 640, H = 480;
/** A front-facing body in video pixels. */
function pose(overrides: Record<number, [number, number, number?]> = {}): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  const at: Record<number, [number, number, number?]> = {
    0: [320, 100], 7: [300, 100], 8: [340, 100], 11: [280, 150], 12: [360, 150], 23: [290, 280], 24: [350, 280],
    13: [260, 210], 15: [250, 270], 14: [380, 210], 16: [390, 270], 25: [290, 360], 27: [290, 440], 26: [350, 360], 28: [350, 440],
    ...overrides
  };
  for (const [i, [x, y, v]] of Object.entries(at)) lm[+i] = { x: x / W, y: y / H, visibility: v ?? 0.9 };
  return lm;
}

describe('zones', () => {
  const body = bodyOf(pose(), W, H)!;
  it.each([
    [320, 100, 'head'], [320, 200, 'crit'], [290, 160, 'torso'], [255, 240, 'arm'], [290, 400, 'leg'], [200, 200, null]
  ])('(%i,%i) is %s', (x, y, zone) => expect(zoneAt(body, { x, y })).toBe(zone));

  it('needs both shoulders', () => {
    expect(bodyOf(pose({ 11: [280, 150, 0.1] }), W, H)).toBeNull();
  });
  it('guesses the torso when the hips are out of frame', () => {
    const b = bodyOf(pose({ 23: [0, 0, 0], 24: [0, 0, 0] }), W, H)!;
    expect(zoneAt(b, { x: 320, y: 220 })).toBe('crit');
  });
  it('drops limbs it cannot see', () => {
    const b = bodyOf(pose({ 15: [250, 270, 0.1] }), W, H)!;
    expect(b.arms).toHaveLength(1);
  });
  it('picks the most damaging zone when bodies overlap', () => {
    const near = bodyOf(pose(), W, H)!;
    const behind = bodyOf(pose({ 0: [290, 160] }), W, H)!; // its head sits on the first one's torso
    expect(bestZone([near, behind], { x: 290, y: 160 })).toBe('head');
  });
});
