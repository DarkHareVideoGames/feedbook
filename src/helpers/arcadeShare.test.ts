import { describe, expect, it, vi } from 'vitest';
import { ARCADE_SHARE_URL, arcadeShareCopy, shareArcade } from './arcadeShare';

describe('arcade sharing', () => {
  it('shares the canonical game URL and translated invitation', async () => {
    for (const locale of ['pt-PT', 'en'] as const) {
      const share = vi.fn().mockResolvedValue(undefined);
      expect(await shareArcade(locale, { share })).toBe('shared');
      expect(share).toHaveBeenCalledWith({ title: arcadeShareCopy[locale].title, text: arcadeShareCopy[locale].text, url: ARCADE_SHARE_URL });
    }
  });

  it('copies when native sharing is unavailable or explicitly skipped', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const share = vi.fn();
    expect(await shareArcade('pt-PT', { clipboard: { writeText } })).toBe('copied');
    expect(await shareArcade('pt-PT', { share, clipboard: { writeText } }, true)).toBe('copied');
    expect(writeText).toHaveBeenCalledWith(ARCADE_SHARE_URL);
    expect(share).not.toHaveBeenCalled();
  });

  it('does not copy after the user cancels the share dialog', async () => {
    const share = vi.fn().mockRejectedValue(Object.assign(new Error('Cancelled'), { name: 'AbortError' }));
    const writeText = vi.fn();
    expect(await shareArcade('en', { share, clipboard: { writeText } })).toBe('cancelled');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('falls back to copying when sharing fails', async () => {
    const share = vi.fn().mockRejectedValue(new Error('Denied'));
    const writeText = vi.fn().mockResolvedValue(undefined);
    expect(await shareArcade('pt-PT', { share, clipboard: { writeText } })).toBe('copied');
  });

  it('reports missing or denied clipboard access for manual copying', async () => {
    await expect(shareArcade('en', {})).rejects.toThrow('Clipboard unavailable');
    await expect(shareArcade('en', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('Denied')) } })).rejects.toThrow('Denied');
  });
});