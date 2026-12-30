import { lazy, Suspense } from 'preact/compat';
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { useMessages, watchMessages } from '../push/messages';
import { pushOffered, shouldAsk, wasAsked } from '../push/push';
import { InstallBanner } from '../pwa/InstallGuide';
import { UpdateBanner, useUpdateReady } from '../pwa/UpdateBanner';
import { Apps } from '../screens/apps/Apps';
import { MinistryApp } from '../screens/apps/MinistryApp';
import { Home } from '../screens/home/Home';
import { ArticleReader } from '../screens/media/ArticleReader';
import { Media, type MediaTab } from '../screens/media/Media';
import { VideoPlayer } from '../screens/media/VideoPlayer';
import { Messages } from '../screens/messages/Messages';
import { NotificationsDialog } from '../screens/more/NotificationsDialog';
import { More } from '../screens/more/More';
import { BibleEditions } from '../screens/resources/BibleEditions';
import { BibleReader } from '../screens/resources/BibleReader';
import { Resources } from '../screens/resources/Resources';
import { shouldTour, Tour } from '../screens/tour/Tour';
import { Icon, TabIcon } from './icons';
import { TABS, useRoute, type Tab } from './navigation';
import { useOnline } from './online';
import { useSettings } from './settings';

const Admin = lazy(() => import('../screens/admin/Admin').then((m) => m.Admin));

const LABELS: Record<Tab, string> = {
  home: 'Home',
  resources: 'Resources',
  media: 'Media',
  apps: 'Apps',
  more: 'More',
};

export function App() {
  const [settings, setSettings] = useSettings();
  const online = useOnline();
  const updateReady = useUpdateReady();
  const { route, go, open, close } = useRoute();
  const { tab, overlay } = route;
  const { unread } = useMessages();
  const [mediaTab, setMediaTab] = useState<MediaTab>('watch');
  const visited = useRef(new Set<Tab>()).current;
  visited.add(tab);

  const openMedia = (part: MediaTab) => {
    setMediaTab(part);
    go('media');
  };
  const openVideo = useCallback((id: string) => open('video', id), [open]);
  const openArticle = useCallback((number: string) => open('article', number), [open]);

  const openMessages = useCallback(() => {
    if (!history.state?.dialog) open('messages', 'all'); // A pop-up would stay on top of it.
  }, [open]);
  useEffect(() => watchMessages(openMessages), [openMessages]);

  const [touring, setTouring] = useState(false);
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (touring) return;
    // A moment later, so that people first see the app. The tour comes first, then the question about notifications.
    const timer = setTimeout(() => {
      if (history.state?.dialog || history.state?.overlay) return;
      if (shouldTour()) setTouring(true);
      else if (shouldAsk()) setAsking(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, [touring]);

  const screen = (t: Tab) => {
    switch (t) {
      case 'home':
        return (
          <Home
            onWatchAll={() => openMedia('watch')}
            onReadAll={() => openMedia('read')}
            onOpenVideo={openVideo}
            onOpenArticle={openArticle}
          />
        );
      case 'media':
        return <Media part={mediaTab} onPart={setMediaTab} onOpenVideo={openVideo} onOpenArticle={openArticle} />;
      case 'resources':
        return <Resources onOpen={(language) => open('bibles', language)} />;
      case 'apps':
        return <Apps onOpen={(id) => open('app', id)} />;
      case 'more':
        return <More settings={settings} onSettings={setSettings} onAdmin={() => open('admin', 'messages')} onTour={() => setTouring(true)} />;
    }
  };

  return (
    <>
      <div class="shell" inert={!!overlay}>
        <header class="top-bar">
          <img src="./church_logo.png" alt="Life Giving Gospel Centre" />
          <div>
            <span class="top-bar__name">Life Giving</span>
            <span class="top-bar__centre">Gospel Centre</span>
          </div>
          {pushOffered() && (
            <button type="button" class="icon-button top-bar__bell" aria-label={unread ? 'Notifications, new' : 'Notifications'} onClick={openMessages}>
              <Icon name="bellOutline" />
              {unread && <span class="top-bar__dot" />}
            </button>
          )}
        </header>

        {!online && (
          <p class="offline-bar" role="status">
            You are offline • <span lang="ta">இணைய இணைப்பு இல்லை</span>
          </p>
        )}

        <main class="tabs">
          {TABS.filter((t) => visited.has(t)).map((t) => (
            <section key={t} class="tab" aria-label={LABELS[t]} aria-hidden={t !== tab}>
              {screen(t)}
            </section>
          ))}
        </main>

        {updateReady ? <UpdateBanner /> : tab === 'home' && <InstallBanner />}
        <nav class="nav-bar" aria-label="Main">
          {TABS.map((t) => (
            <button key={t} type="button" class="nav-item" aria-current={t === tab ? 'page' : undefined} onClick={() => go(t)}>
              <span class="nav-item__pill">
                <TabIcon tab={t} />
              </span>
              {LABELS[t]}
            </button>
          ))}
        </nav>
      </div>
      {touring && <Tour onClosed={() => setTouring(false)} />}
      {asking && (
        <NotificationsDialog
          first
          onClosed={() => {
            wasAsked();
            setAsking(false);
          }}
        />
      )}
      {overlay?.kind === 'video' && <VideoPlayer key={overlay.id} id={overlay.id} onClose={close} />}
      {overlay?.kind === 'app' && <MinistryApp key={overlay.id} id={overlay.id} onClose={close} />}
      {overlay?.kind === 'bibles' && <BibleEditions language={overlay.id} onClose={close} onOpen={(id) => open('bible', id)} />}
      {overlay?.kind === 'bible' && <BibleReader key={overlay.id} id={overlay.id} onClose={close} />}
      {overlay?.kind === 'messages' && <Messages onClose={close} />}
      {overlay?.kind === 'admin' && (
        <Suspense fallback={null}>
          <Admin onClose={close} />
        </Suspense>
      )}
      {overlay?.kind === 'article' && <ArticleReader key={overlay.id} number={overlay.id} onClose={close} />}
    </>
  );
}
