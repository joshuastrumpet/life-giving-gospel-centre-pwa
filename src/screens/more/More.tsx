import { useState } from 'preact/hooks';
import { Icon, type IconName } from '../../app/icons';
import type { Settings } from '../../app/settings';
import { BLOG_URL, WHATSAPP_CHANNEL_URL, WHATSAPP_URL, YOUTUBE_URL } from '../../data/church';
import { pushOffered, pushState } from '../../push/push';
import { InstallDialog } from '../../pwa/InstallGuide';
import { isInstalled } from '../../pwa/install';
import { AboutDialog } from './AboutDialog';
import { ContactDialog } from './ContactDialog';
import { NotificationsDialog } from './NotificationsDialog';
import { TextSizeDialog, ThemeDialog } from './PreferenceDialogs';
import { TimingsDialog } from './TimingsDialog';
import './more.css';

const THEME_TEXT = {
  light: 'Light theme',
  dark: 'Dark theme',
  sepia: 'Warm Sepia reading theme',
  system: 'System default',
};
const SIZE_TEXT = { small: 'Small text (0.875x)', default: 'Default text (1.0x)', large: 'Large text (1.15x)' };

type Popup = 'about' | 'timings' | 'contact' | 'theme' | 'size' | 'install' | 'notifications';

interface Props {
  settings: Settings;
  onSettings: (s: Settings) => void;
  onAdmin: () => void;
  onTour: () => void;
}

export function More({ settings, onSettings, onAdmin, onTour }: Props) {
  const [popup, setPopup] = useState<Popup | null>(null);
  const onClosed = () => setPopup(null);

  return (
    <div class="more">
      <h1 class="headline-medium">More</h1>

      <h2 class="label-medium">ABOUT & CONNECT</h2>
      <div class="more__card">
        <Row icon="church" title="About our church" text="Neelankarai & Kannagi Nagar Assemblies" onClick={() => setPopup('about')} />
        <Row icon="clock" title="Assemblies & Timings" text="ECR & OMR weekly gathering schedules" onClick={() => setPopup('timings')} />
        <Row icon="contact" title="Contact us" text="WhatsApp, Call & Email enquiries" onClick={() => setPopup('contact')} />
        <Row icon="chat" title="WhatsApp Direct" text="+91 8682040383 (Pastor Joshua)" href={WHATSAPP_URL} />
        <Row icon="channel" title="WhatsApp Channel" text="Follow our channel for updates" href={WHATSAPP_CHANNEL_URL} />
        <Row icon="playFilled" title="YouTube channel" text="@joshuagnanasekar sermons & studies" href={YOUTUBE_URL} />
        <Row icon="web" title="Visit our website / blog" text="pilgrimechoes.blogspot.com" href={BLOG_URL} />
      </div>

      <h2 class="label-medium">APP PREFERENCES</h2>
      <div class="more__card">
        <Row icon="palette" title="Appearance" text={THEME_TEXT[settings.theme]} onClick={() => setPopup('theme')} />
        <Row icon="textSize" title="Text size" text={SIZE_TEXT[settings.textSize]} onClick={() => setPopup('size')} />
        {pushOffered() && (
          <Row
            icon="bell"
            title="Notifications"
            text={pushState() === 'on' ? 'On' : 'Off • Tap to turn on'}
            onClick={() => setPopup('notifications')}
          />
        )}
        <Row icon="tour" title="Tour of the app" text="See what is where" onClick={onTour} />
        {!isInstalled() && (
          <Row icon="install" title="Install this app" text="Add it to your Home Screen" onClick={() => setPopup('install')} />
        )}
      </div>

      {popup === 'about' && <AboutDialog onClosed={onClosed} onAdmin={onAdmin} />}
      {popup === 'timings' && <TimingsDialog onClosed={onClosed} />}
      {popup === 'contact' && <ContactDialog onClosed={onClosed} />}
      {popup === 'theme' && <ThemeDialog value={settings.theme} onPick={(theme) => onSettings({ ...settings, theme })} onClosed={onClosed} />}
      {popup === 'size' && (
        <TextSizeDialog value={settings.textSize} onPick={(textSize) => onSettings({ ...settings, textSize })} onClosed={onClosed} />
      )}
      {popup === 'notifications' && <NotificationsDialog onClosed={onClosed} />}
      {popup === 'install' && <InstallDialog onClosed={onClosed} />}
    </div>
  );
}

function Row(props: { icon: IconName; title: string; text: string; href?: string; onClick?: () => void }) {
  const inside = (
    <>
      <Icon name={props.icon} />
      <span class="more__text">
        <span class="body-large clamp-1">{props.title}</span>
        <span class="body-small clamp-1">{props.text}</span>
      </span>
      <Icon name="forward" class="more__arrow" />
    </>
  );
  return props.href ? (
    <a class="more__row" href={props.href} target="_blank" rel="noopener">
      {inside}
    </a>
  ) : (
    <button type="button" class="more__row" onClick={props.onClick}>
      {inside}
    </button>
  );
}

/** Round icon with a title and a line below, at the top of a pop-up. */
export function PopupTitle(props: { icon: IconName; title: string; text: string; class?: string }) {
  return (
    <div class="popup-title">
      <span class="popup-title__icon">
        <Icon name={props.icon} />
      </span>
      <div>
        <h2 class="title-medium">{props.title}</h2>
        <p class={`body-small ${props.class ?? ''}`}>{props.text}</p>
      </div>
    </div>
  );
}
