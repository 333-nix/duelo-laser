/** Game-wide constants. Tuning lives here so modules don't hide magic numbers. */
export const MAX_LIVES = 5;
/** Lives are counted in quarters so zone damage (¼, ½, ¾, 1) stays an integer. */
export const QUARTERS_PER_LIFE = 4;
export const MAX_QUARTERS = MAX_LIVES * QUARTERS_PER_LIFE;
export const MAX_AMMO = 6;

export const DETECT_EVERY_MS = { normal: 90, eco: 250 } as const;
export const CAMERA = {
  normal: { width: 1280, height: 720 },
  eco: { width: 640, height: 480, frameRate: { ideal: 24, max: 30 } }
} as const;

export const DUEL = {
  /** time to point the phone at the floor before the round arms */
  armGraceMs: 1800,
  /** "¡ya!" comes this long after the start, plus a random extra */
  goMinMs: 4000,
  goRandMs: 2500,
  /** no hit within this window after "¡ya!" counts as a miss */
  timeoutMs: 5000
} as const;

export const REVIEW = { before: 2, after: 2, votesNeeded: 2, maxWaitMs: 450 } as const;

export const SUPABASE = {
  url: import.meta.env.VITE_SUPABASE_URL as string | undefined,
  key: import.meta.env.VITE_SUPABASE_KEY as string | undefined
};
