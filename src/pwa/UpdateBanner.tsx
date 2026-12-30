import { useEffect, useState } from 'preact/hooks';
import { Icon } from '../app/icons';

/** True once a newer version has been saved while the app is open. */
export function useUpdateReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const worker = navigator.serviceWorker;
    if (!worker) return;
    // On the very first visit nothing controls the page yet, and that change is not an update.
    let first = !worker.controller;
    const onChange = () => {
      if (!first) setReady(true);
      first = false;
    };
    worker.addEventListener('controllerchange', onChange);
    return () => worker.removeEventListener('controllerchange', onChange);
  }, []);
  return ready;
}

export function UpdateBanner() {
  return (
    <div class="install-banner" role="status">
      <button type="button" class="install-banner__open" onClick={() => location.reload()}>
        <Icon name="install" />
        <span>
          <span class="label-medium strong">New version ready. Tap to refresh</span>
          <span class="body-small" lang="ta">
            புதிய பதிப்பு தயார். இங்கே தட்டவும்
          </span>
        </span>
      </button>
    </div>
  );
}
