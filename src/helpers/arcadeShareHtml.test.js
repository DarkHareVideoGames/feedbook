import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const html = read('../../404NotFound.html');
const config = JSON.parse(read('../../vercel.json'));

describe('404NotFound social page', () => {
  it('includes social metadata without requiring JavaScript', () => {
    const head = html.split('</head>')[0];
    for (const field of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt']) {
      expect(head).toContain(`property="${field}"`);
    }
    expect(head).toContain('content="Página não encontrada - 404NotFound"');
    expect(head).toContain('content="Joga o nosso jogo e mete o teu nome nos rankings!"');
    expect(head).toContain('property="og:image" content="https://www.ensaiosfeedback.pt/404NotFound-social-square.png"');
    expect(head).toContain('name="twitter:image" content="https://www.ensaiosfeedback.pt/404NotFound-social-square.png"');
    expect(head).toContain('property="og:image:width" content="1200"');
    expect(head).toContain('property="og:image:height" content="1200"');
    expect(head).toContain('name="twitter:card" content="summary"');
    expect(head).not.toContain('404NotFound-social.png');
  });

  it('rewrites only the explicit game URL without swallowing genuine 404s', () => {
    for (const source of ['/404NotFound', '/404NotFound/']) {
      expect(config.rewrites).toContainEqual({ source, destination: '/404NotFound.html' });
    }
    expect(config.rewrites.some(rule => rule.source === '/(.*)' || rule.source === '/:path*')).toBe(false);
    expect(read('../../404.html')).toContain('name="robots" content="noindex, nofollow"');
    expect(read('../../vite.config.ts')).toContain("'404NotFound.html'");
  });

  it('ships a square 1200 by 1200 PNG social image', () => {
    const png = readFileSync(new URL('../../public/404NotFound-social-square.png', import.meta.url));
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(1200);
  });
});