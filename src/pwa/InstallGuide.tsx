import { useState } from 'preact/hooks';
import { Dialog } from '../app/Dialog';
import { Icon, type IconName } from '../app/icons';
import { isApple, isInstalled, useInstallOffer } from './install';
import './install.css';

interface Step {
  icon: IconName;
  en: string;
  ta: string;
}
const APPLE: Step[] = [
  { icon: 'iosShare', en: 'Tap the Share button. If you do not see it, tap ••• first.', ta: 'Share பட்டனைத் தட்டவும். அது தெரியவில்லை என்றால், முதலில் ••• ஐத் தட்டவும்.' },
  { icon: 'addBox', en: 'Scroll down and tap “Add to Home Screen”.', ta: 'கீழே சென்று “Add to Home Screen” ஐத் தட்டவும்.' },
  { icon: 'install', en: 'Tap “Add”. Open the app from your Home Screen.', ta: '“Add” ஐத் தட்டவும். பிறகு Home Screen-இல் இருந்து செயலியைத் திறக்கவும்.' },
];
const OTHER: Step[] = [
  { icon: 'dots', en: 'Open your browser’s menu.', ta: 'உங்கள் browser-இன் menu-வைத் திறக்கவும்.' },
  { icon: 'install', en: 'Tap “Install app” or “Add to Home screen”.', ta: '“Install app” அல்லது “Add to Home screen” ஐத் தட்டவும்.' },
];

export function InstallDialog({ onClosed }: { onClosed: () => void }) {
  const install = useInstallOffer();
  return (
    <Dialog
      label="Install this app"
      onClosed={onClosed}
      title={
        <div class="install__title">
          <img src="./icons/apple-touch-icon.png" alt="" width="48" height="48" />
          <div>
            <h2 class="title-medium">Install this app</h2>
            <p class="body-small" lang="ta">
              செயலியை நிறுவவும்
            </p>
          </div>
        </div>
      }
    >
      {install ? (
        <button type="button" class="button button--filled install__button label-large" onClick={install}>
          <Icon name="install" /> Install
        </button>
      ) : (
        <ol class="install__steps">
          {(isApple() ? APPLE : OTHER).map((s) => (
            <li key={s.en}>
              <span class="install__icon">
                <Icon name={s.icon} />
              </span>
              <div>
                <p class="body-medium">{s.en}</p>
                <p class="body-small" lang="ta">
                  {s.ta}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Dialog>
  );
}

const HIDDEN = 'lggc.installBannerHidden';
const wasHidden = () => {
  try {
    return localStorage.getItem(HIDDEN) !== null;
  } catch {
    return false;
  }
};

/** A small reminder above the tab bar, until it is installed or closed. Phones and tablets only. */
export function InstallBanner() {
  const [hidden, setHidden] = useState(() => wasHidden() || isInstalled() || !matchMedia('(pointer: coarse)').matches);
  const [guide, setGuide] = useState(false);
  if (hidden) return null;
  const hide = () => {
    try {
      localStorage.setItem(HIDDEN, '1');
    } catch {
      // Hidden for this visit only.
    }
    setHidden(true);
  };
  return (
    <aside class="install-banner" aria-label="Install this app">
      <button type="button" class="install-banner__open" onClick={() => setGuide(true)}>
        <Icon name="install" />
        <span>
          <span class="label-medium strong">Install this app on your phone</span>
          <span class="body-small" lang="ta">
            உங்கள் போனில் நிறுவ இங்கே தட்டவும்
          </span>
        </span>
      </button>
      <button type="button" class="icon-button" aria-label="Hide" onClick={hide}>
        <Icon name="close" />
      </button>
      {guide && <InstallDialog onClosed={() => setGuide(false)} />}
    </aside>
  );
}
