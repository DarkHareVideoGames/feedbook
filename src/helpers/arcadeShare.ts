export const ARCADE_SHARE_URL = 'https://www.ensaiosfeedback.pt/404NotFound';

export const arcadeShareCopy = {
  'pt-PT': {
    title: 'Página não encontrada - 404NotFound',
    text: 'Joga o nosso jogo e mete o teu nome nos rankings!',
    share: 'Partilhar jogo', copy: 'Copiar ligação', copied: 'Ligação copiada!',
    failed: 'Não foi possível partilhar. Copia a ligação abaixo.',
    link: 'Ligação do jogo', label: 'Partilhar 404NotFound',
  },
  en: {
    title: 'Page not found - 404NotFound',
    text: 'Play our game and get your name on the leaderboards!',
    share: 'Share game', copy: 'Copy link', copied: 'Link copied!',
    failed: 'Could not share. Copy the link below.',
    link: 'Game link', label: 'Share 404NotFound',
  },
};

type ShareNavigator = {
  share?: (data: ShareData) => Promise<void>;
  clipboard?: { writeText: (text: string) => Promise<void> };
};

export async function shareArcade(locale: keyof typeof arcadeShareCopy, nav: ShareNavigator, copyOnly = false) {
  if (!copyOnly && nav.share) {
    try {
      const { title, text } = arcadeShareCopy[locale];
      await nav.share({ title, text, url: ARCADE_SHARE_URL });
      return 'shared' as const;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return 'cancelled' as const;
      // Unsupported or denied sharing can still fall back to copying the URL.
    }
  }
  if (!nav.clipboard) throw new Error('Clipboard unavailable');
  await nav.clipboard.writeText(ARCADE_SHARE_URL);
  return 'copied' as const;
}