import { useEffect, useState } from 'preact/hooks';

interface InstallEvent extends Event {
  prompt(): Promise<{ outcome: string }>;
}

let offer: InstallEvent | null = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  offer = e as InstallEvent;
  dispatchEvent(new Event('lggc-install'));
});
addEventListener('appinstalled', () => {
  offer = null;
  dispatchEvent(new Event('lggc-install'));
});

export const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** iPads say they are Macs, but only they have a touch screen. */
export const isApple = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** The browser's own install question (Android and computers), or null where there is none. */
export function useInstallOffer() {
  const [, redraw] = useState(0);
  useEffect(() => {
    const update = () => redraw((n) => n + 1);
    addEventListener('lggc-install', update);
    return () => removeEventListener('lggc-install', update);
  }, []);
  const current = offer;
  return (
    current &&
    (async () => {
      offer = null; // Browsers allow one question per offer.
      await current.prompt();
      dispatchEvent(new Event('lggc-install'));
    })
  );
}
