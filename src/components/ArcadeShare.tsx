import { useState } from 'react';
import { useI18n } from '../i18n';
import { ARCADE_SHARE_URL, arcadeShareCopy, shareArcade } from '../helpers/arcadeShare';

export default function ArcadeShare() {
  const { locale } = useI18n();
  const t = arcadeShareCopy[locale];
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState(false);

  async function share(copyOnly = false) {
    setBusy(true);
    setStatus('');
    setManual(false);
    try {
      const result = await shareArcade(locale, navigator, copyOnly);
      if (result === 'copied') setStatus(t.copied);
    } catch {
      setStatus(t.failed);
      setManual(true);
    } finally { setBusy(false); }
  }

  return <section className="arcade-share" aria-label={t.label}>
    <div className="arcade-share-actions">
      <button type="button" className="secondary-button" disabled={busy} onClick={() => void share()}>{t.share}</button>
      <button type="button" className="secondary-button" disabled={busy} onClick={() => void share(true)}>{t.copy}</button>
    </div>
    <p role="status">{status}</p>
    {manual && <label>{t.link}
      <input readOnly value={ARCADE_SHARE_URL} onFocus={event => event.currentTarget.select()} />
    </label>}
  </section>;
}