import { useState } from 'preact/hooks';
import { Dialog } from '../../app/Dialog';
import { pushState, turnOff, turnOn, type PushState } from '../../push/push';
import { isApple } from '../../pwa/install';
import { PopupTitle } from './More';

const TEXT: Record<PushState, { en: string; ta: string }> = {
  on: { en: 'Notifications are on. You will get messages from the church.', ta: 'அறிவிப்புகள் இயக்கத்தில் உள்ளன.' },
  off: { en: 'Get church news and announcements on this phone.', ta: 'சபை அறிவிப்புகளை இந்த போனில் பெறுங்கள்.' },
  blocked: {
    en: isApple()
      ? 'Notifications are blocked. Open Settings → Notifications → Life Giving, and turn on “Allow Notifications”.'
      : 'Notifications are blocked. Open your phone’s settings for this app or browser, and allow notifications.',
    ta: 'அறிவிப்புகள் தடுக்கப்பட்டுள்ளன. போனின் Settings-இல் அனுமதிக்கவும்.',
  },
  install: {
    en: 'First add this app to your Home Screen (More → Install this app). Then open it from there and turn on notifications.',
    ta: 'முதலில் செயலியை Home Screen-இல் சேர்க்கவும். பிறகு அங்கிருந்து திறக்கவும்.',
  },
  unsupported: {
    en: isApple() ? 'Notifications need iOS 16.4 or newer. Please update your iPhone.' : 'This browser cannot show notifications.',
    ta: 'இந்த போனில் அறிவிப்புகளைப் பெற முடியாது.',
  },
};

/** `first`: the app asks by itself, right after it was installed. */
export function NotificationsDialog({ onClosed, first }: { onClosed: () => void; first?: boolean }) {
  const [state, setState] = useState(pushState);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const change = async (work: () => Promise<PushState>) => {
    setBusy(true);
    setFailed(false);
    try {
      setState(await work());
    } catch (e) {
      console.warn(e);
      setFailed(true);
    }
    setBusy(false);
  };
  return (
    <Dialog
      label="Notifications"
      onClosed={onClosed}
      closeLabel={first && state === 'off' ? 'Not now' : 'Close'}
      title={<PopupTitle icon="bell" title={first ? 'Get church messages' : 'Notifications'} text="Church announcements" />}
    >
      <div class="notifications">
        <p class="body-medium">{TEXT[state].en}</p>
        <p class="body-small" lang="ta">
          {TEXT[state].ta}
        </p>
        {failed && (
          <p class="notifications__error body-small" role="alert">
            That did not work. Check your internet and try again.
          </p>
        )}
        {(state === 'on' || state === 'off') && (
          <button
            type="button"
            class={`button label-large ${state === 'off' ? 'button--filled' : ''}`}
            disabled={busy}
            onClick={() => change(state === 'on' ? turnOff : turnOn)}
          >
            {busy ? 'Please wait…' : state === 'on' ? 'Turn off notifications' : 'Turn on notifications'}
          </button>
        )}
      </div>
    </Dialog>
  );
}
