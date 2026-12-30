import { useEffect, useRef, useState } from 'preact/hooks';
import { setOwnBack } from '../../app/navigation';
import { Icon } from '../../app/icons';
import { Overlay } from '../../app/Overlay';
import { MINISTRY_APPS } from './ministry-apps';
import { keepOffline } from './keep-offline';

type AppWindow = Window & { appSmartBack?: () => unknown };

/** Shows one ministry app full screen. Back moves inside the app first, then leaves it. */
export function MinistryApp({ id, onClose }: { id: string; onClose: () => void }) {
  const app = MINISTRY_APPS.find((a) => a.id === id);
  const src = `./ministry_apps/${id}/index.html`;
  const [state, setState] = useState<'checking' | 'loading' | 'open' | 'missing'>('checking');
  const frame = useRef<HTMLIFrameElement>(null);

  // Without this, an app that is not saved yet would show the browser's own error page when offline.
  const check = () => {
    setState('checking');
    fetch(src).then(
      (res) => setState(res.ok ? 'loading' : 'missing'),
      () => setState('missing'),
    );
  };

  useEffect(() => {
    if (!app) return onClose();
    check();
    let leaving = false;
    let askingApp = false;
    // Sent by the app's own exit button, or by appSmartBack when it is on its first page.
    const onExit = () => {
      leaving = true;
      if (!askingApp) onClose();
    };
    addEventListener('ministry-exit', onExit);
    setOwnBack(() => {
      const smartBack = (frame.current?.contentWindow as AppWindow | null)?.appSmartBack;
      if (leaving || !smartBack) return false;
      askingApp = true;
      smartBack();
      askingApp = false;
      return !leaving;
    });
    return () => {
      removeEventListener('ministry-exit', onExit);
      setOwnBack(null);
    };
  }, []);

  if (!app) return null;
  return (
    <Overlay label={app.title} class="ministry" onClose={onClose} style={{ '--top': app.topBar, '--bottom': app.bottomBar }}>
      {(state === 'checking' || state === 'loading') && <div class="loading-line" />}
      {state === 'missing' && (
        <div class="ministry__missing">
          <button type="button" class="icon-button" aria-label="Back" onClick={onClose}>
            <Icon name="back" />
          </button>
          <h1 class="title-large">{app.title}</h1>
          <p>Connect to the internet and open this app once. After that it works offline.</p>
          <p lang="ta">இணையத்துடன் இணைத்து இந்த செயலியை ஒருமுறை திறக்கவும். பிறகு இணையம் இல்லாமலும் இயங்கும்.</p>
          <button type="button" class="ministry__retry" onClick={check}>
            Try again
          </button>
        </div>
      )}
      {(state === 'loading' || state === 'open') && <iframe
        ref={frame}
        title={app.title}
        src={src}
        allow="clipboard-write; autoplay; fullscreen; web-share"
        onLoad={() => {
          setState('open');
          frame.current?.contentWindow?.focus();
          void keepOffline(app.id);
        }}
      />}
    </Overlay>
  );
}
