import type { Material } from './blaster';

export type RGB = readonly [number, number, number];
/** Looks of the blaster. Only colors: every skin has the same shape, sounds and damage. */
export interface Skin { id: string; name: string; materials: Record<Material, RGB>; /** core, cells and beam */ energy: RGB }

/** A hit and an empty gun are this color with any skin, so no energy may look like it. */
export const ALERT: RGB = [255, 90, 78];

export const SKINS: readonly [Skin, ...Skin[]] = [
  { id: 'plasma', name: 'Plasma', energy: [62, 230, 181], materials: { hull: [92, 74, 150], plate: [58, 44, 104], metal: [120, 124, 158], claw: [142, 132, 186], groove: [30, 20, 58] } },
  { id: 'hielo', name: 'Hielo', energy: [84, 196, 255], materials: { hull: [168, 188, 208], plate: [84, 112, 148], metal: [134, 148, 170], claw: [206, 222, 236], groove: [30, 46, 76] } },
  { id: 'faraon', name: 'Faraón', energy: [255, 216, 77], materials: { hull: [56, 50, 58], plate: [186, 138, 44], metal: [112, 98, 82], claw: [220, 172, 72], groove: [22, 17, 18] } },
  { id: 'acido', name: 'Ácido', energy: [176, 255, 64], materials: { hull: [74, 104, 66], plate: [40, 60, 46], metal: [112, 126, 100], claw: [162, 182, 104], groove: [18, 28, 20] } },
  { id: 'neon', name: 'Neón', energy: [206, 120, 255], materials: { hull: [44, 40, 70], plate: [28, 24, 50], metal: [92, 88, 138], claw: [212, 78, 190], groove: [14, 10, 28] } }
];

/** The skin with that id, or the first one (nothing saved, or a skin that no longer exists). */
export const skinOf = (id: string | null): Skin => SKINS.find(s => s.id === id) ?? SKINS[0];
export const rgba = (c: RGB, a = 1): string => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
