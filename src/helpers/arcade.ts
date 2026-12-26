export const GRAVITY = 2200;
export const JUMP = 640;
export const PLAYER_X = 52;
export const PLAYER_WIDTH = 60;
export const PLAYER_HEIGHT = 88;
export const OBSTACLE_WIDTH = 30;
export const OBSTACLE_HEIGHT = 50;
export const JUMP_BUFFER = 0.12;
export const PLAYER_INSET = 14;
export const OBSTACLE_INSET = 2;
const STEP = 1 / 120;

export function createArcadeState() {
  return { y: 0, vy: 0, score: 0, spawn: 1.4, jumpBuffer: 0, xs: [] as number[] };
}

type ArcadeState = ReturnType<typeof createArcadeState>;

export function requestJump(state: ArcadeState) {
  state.jumpBuffer = JUMP_BUFFER;
  if (state.y === 0) {
    state.vy = JUMP;
    state.jumpBuffer = 0;
    return true;
  }
  return false;
}

export function difficulty(score: number, width: number) {
  const progress = Math.min(1, Math.max(0, score) / 900);
  const level = progress * progress * (3 - 2 * progress);
  return {
    // Keep at least 650 ms of visible warning, even on narrow screens.
    speed: Math.min((260 + level * 160) * Math.min(1, Math.max(0.85, width / 600)),
      Math.max(180, (width - PLAYER_X - PLAYER_WIDTH) / 0.65)),
    interval: 1.65 - level * 0.65,
  };
}

export function collides(x: number, y: number) {
  return PLAYER_X + PLAYER_WIDTH - PLAYER_INSET > x + OBSTACLE_INSET
    && PLAYER_X + PLAYER_INSET < x + OBSTACLE_WIDTH - OBSTACLE_INSET
    && y + 4 < OBSTACLE_HEIGHT;
}

export function advanceArcade(state: ArcadeState, dt: number, width: number, random = Math.random) {
  let jumped = false;
  // Small physics steps avoid missed collisions and frame-rate-dependent jumps.
  for (let remaining = Math.min(Math.max(0, dt), 0.1); remaining > 1e-9;) {
    const step = Math.min(STEP, remaining);
    remaining -= step;
    if (state.y === 0 && state.jumpBuffer > 0) jumped = requestJump(state) || jumped;
    state.jumpBuffer = Math.max(0, state.jumpBuffer - step);
    state.y = Math.max(0, state.y + state.vy * step - GRAVITY * step * step / 2);
    state.vy = state.y === 0 ? 0 : state.vy - GRAVITY * step;
    const d = difficulty(state.score, width);
    state.spawn -= step;
    if (state.spawn <= 0) {
      state.xs.push(width + OBSTACLE_WIDTH);
      state.spawn += d.interval + random() * 0.24;
    }
    state.xs = state.xs.map(x => x - d.speed * step).filter(x => x > -OBSTACLE_WIDTH);
    state.score += step * 10;
    if (state.xs.some(x => collides(x, state.y))) return { hit: true, jumped };
  }
  return { hit: false, jumped };
}

export function validNick(nick: string) {
  return /^[A-Z0-9_-]{3,12}$/.test(nick);
}