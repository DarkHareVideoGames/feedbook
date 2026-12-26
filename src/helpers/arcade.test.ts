import { describe, expect, it } from 'vitest';
import { advanceArcade, collides, createArcadeState, difficulty, GRAVITY, JUMP, JUMP_BUFFER, PLAYER_X, PLAYER_WIDTH, PLAYER_INSET, OBSTACLE_WIDTH, OBSTACLE_INSET, requestJump, validNick } from './arcade';

describe('404 arcade', () => {
  it('aumenta dificuldade com limite e adapta velocidade ao mobile', () => {
    expect(difficulty(0, 760).speed).toBe(260);
    expect(difficulty(900, 760).speed).toBe(420);
    expect(difficulty(99999, 760)).toEqual(difficulty(900, 760));
    expect(difficulty(-100, 760)).toEqual(difficulty(0, 760));
    expect(difficulty(0, 280).speed).toBe(221);
    for (const width of [240, 280, 390, 600, 760]) {
      let previous = difficulty(0, width);
      for (let score = 10; score <= 900; score += 10) {
        const next = difficulty(score, width);
        expect(next.speed).toBeGreaterThanOrEqual(previous.speed);
        expect(next.interval).toBeLessThan(previous.interval);
        expect(next.speed - previous.speed).toBeLessThan(3);
        previous = next;
      }
    }
  });
  it('mantém intervalo mínimo maior do que a duração de um salto', () => {
    expect(difficulty(900, 760).interval).toBeGreaterThan(2 * JUMP / GRAVITY + JUMP_BUFFER);
  });
  it('deteta colisões e permite saltar amplificadores', () => {
    expect(collides(70, 0)).toBe(true);
    expect(collides(94, 0)).toBe(true);
    expect(collides(98, 0)).toBe(false);
    expect(collides(112, 0)).toBe(false);
    expect(collides(70, 60)).toBe(false);
    expect(collides(300, 0)).toBe(false);
    expect(collides(0, 0)).toBe(false);
  });
  it('mantém altura e duração do salto consistentes a 30, 60 e 144 Hz', () => {
    for (const fps of [30, 60, 144]) {
      const state = createArcadeState();
      requestJump(state);
      let peak = 0;
      for (let frame = 0; frame < fps; frame++) {
        advanceArcade(state, 1 / fps, 760, () => 0);
        peak = Math.max(peak, state.y);
      }
      expect(peak).toBeCloseTo(JUMP * JUMP / (2 * GRAVITY), 0);
      expect(state.y).toBe(0);
      expect(state.vy).toBe(0);
      expect(state.score).toBeCloseTo(10, 6);
    }
  });
  it('guarda um toque antes de aterrar sem permitir saltos duplos', () => {
    const state = createArcadeState();
    requestJump(state);
    advanceArcade(state, 0.1, 760);
    const velocity = state.vy;
    expect(requestJump(state)).toBe(false);
    expect(state.vy).toBe(velocity);
    for (let i = 0; i < 4; i++) advanceArcade(state, 0.1, 760);
    requestJump(state);
    const result = advanceArcade(state, 0.1, 760);
    expect(result.jumped).toBe(true);
    expect(state.y).toBeGreaterThan(0);
  });
  it('expira toques antecipados e limita pausas longas', () => {
    const state = createArcadeState();
    requestJump(state);
    advanceArcade(state, 0.1, 760);
    requestJump(state);
    for (let i = 0; i < 6; i++) advanceArcade(state, 0.1, 760);
    expect(state.y).toBe(0);
    expect(state.jumpBuffer).toBe(0);
    const score = state.score;
    advanceArcade(state, 30, 760);
    expect(state.score - score).toBeCloseTo(1);
  });
  it('permite ultrapassar sequências no mobile e desktop em toda a progressão', () => {
    for (const width of [240, 280, 390, 760]) {
      for (const score of [0, 450, 900]) {
        for (const fps of [30, 60, 144]) {
          const state = createArcadeState();
          state.score = score;
          let jumps = 0;
          for (let frame = 0; frame < fps * 12; frame++) {
            const speed = difficulty(state.score, width).speed;
            // Aim for the centre of the collision window at the jump apex.
            const contactX = PLAYER_X + PLAYER_WIDTH - PLAYER_INSET - OBSTACLE_INSET;
            const crossing = PLAYER_WIDTH - 2 * PLAYER_INSET + OBSTACLE_WIDTH - 2 * OBSTACLE_INSET;
            const lead = speed * JUMP / GRAVITY - crossing / 2;
            const next = state.xs.find(x => x >= contactX);
            if (state.y === 0 && next !== undefined && next - contactX <= lead) {
              requestJump(state);
              jumps++;
            }
            expect(advanceArcade(state, 1 / fps, width, () => 0).hit,
              `width=${width}, score=${score}, fps=${fps}, frame=${frame}`).toBe(false);
          }
          expect(jumps).toBeGreaterThan(3);
        }
      }
    }
  });
  it('valida nicks arcade e rejeita HTML/dados longos', () => {
    expect(validNick('ROCKER_42')).toBe(true);
    for (const nick of ['AB', 'aBc', '<script>', 'NAME WITH SPACE', 'ABCDEFGHIJKLM']) expect(validNick(nick)).toBe(false);
  });
});