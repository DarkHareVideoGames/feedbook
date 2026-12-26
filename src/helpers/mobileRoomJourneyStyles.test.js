import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const styles = readFileSync(new URL('../components/ui/MobileRoomJourney.css', import.meta.url), 'utf8');
const component = readFileSync(new URL('../components/ui/MobileRoomJourney.tsx', import.meta.url), 'utf8');

describe('mobile room scrolling and entrance reveal', () => {
  it('keeps rooms in normal flow without a fixed-height stage or nested scroll', () => {
    expect(styles).toMatch(/\.room-journey \{[^}]*display: grid/);
    expect(styles).toMatch(/\.room-journey-chapter \{[^}]*position: relative/);
    expect(styles).not.toContain('--stage-height');
    expect(styles).not.toContain('overflow-y: auto');
    expect(styles).not.toContain('visibility: hidden');
    expect(component).not.toContain('inert');
  });

  it('uses native gestures rather than blocking touch and wheel events', () => {
    expect(component).not.toMatch(/addEventListener\('(wheel|touchmove|touchstart|touchend)'/);
    expect(component).not.toContain('roomStageTarget');
    expect(component).toContain("scrollIntoView({ behavior: getScrollBehavior(), block: 'start' })");
  });

  it('progressively reveals off-screen cards without zoom or blur', () => {
    expect(component).toContain("typeof IntersectionObserver === 'undefined'");
    expect(component).toContain('root: scroller');
    expect(component).toContain('observer?.unobserve(entry.target)');
    expect(styles).toContain('transition: opacity 600ms ease');
    expect(styles).toContain('.room-journey-chapter:focus-within');
    expect(styles).not.toMatch(/scale\(|blur\(/);
  });

  it('disables reveals and transitions for reduced motion, including preference changes', () => {
    expect(component).toContain('if (motion.matches) return');
    expect(component).toContain("motion.addEventListener('change', setup)");
    expect(component).toContain("motion.removeEventListener('change', setup)");
    const reduced = styles.slice(styles.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toContain('opacity: 1; transform: none; transition: none');
    expect(reduced).toContain('animation: none; transition: none');
  });
});
