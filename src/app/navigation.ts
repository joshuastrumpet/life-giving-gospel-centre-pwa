import { useCallback, useEffect, useState } from 'preact/hooks';

export const TABS = ['home', 'resources', 'media', 'apps', 'more'] as const;
export type Tab = (typeof TABS)[number];
const OVERLAYS = ['video', 'article', 'app', 'bibles', 'bible', 'admin', 'messages'] as const;
export type OverlayKind = (typeof OVERLAYS)[number];
/** Addresses look like #/media or, with something open on top, #/media/video/abc123 */
export interface Route {
  tab: Tab;
  overlay?: { kind: OverlayKind; id: string };
}

export function parseHash(hash: string): Route {
  const [name, kindName, id] = hash.replace(/^#\/?/, '').split('/');
  const tab = TABS.find((t) => t === name) ?? 'home';
  const kind = OVERLAYS.find((k) => k === kindName);
  return kind && id ? { tab, overlay: { kind, id } } : { tab };
}

export type Move = 'none' | 'push' | 'replace' | 'back';

/** Android back stack: Home is always at the bottom, with at most one other tab above it. */
export function moveFor(from: Tab, to: Tab, homeIsBelow: boolean): Move {
  if (from === to) return 'none';
  if (from === 'home') return 'push';
  if (to === 'home' && homeIsBelow) return 'back';
  return 'replace';
}

interface Entry {
  homeIsBelow?: boolean;
  /** This entry was added on top of its tab, so Back closes it. */
  overlay?: boolean;
  /** A pop-up is open in this entry. */
  dialog?: boolean;
}
const entry = (): Entry => history.state ?? {};

let ownBack: (() => boolean) | null = null;
/** Lets an open screen use Back itself. The handler returns true when it stayed open. */
export function setOwnBack(handler: (() => boolean) | null) {
  ownBack = handler;
}

/** Adds a history entry for a pop-up, so Back closes it. Returns a function that closes it. */
export function pushDialog(onClosed: () => void) {
  history.pushState({ ...entry(), dialog: true }, '', location.hash);
  addEventListener('popstate', onClosed, { once: true });
  let closing = false;
  return () => {
    if (!closing) history.back();
    closing = true;
  };
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash));

  useEffect(() => {
    // Opened directly on a tab or a video: put the screens below it so Back works as on Android.
    const first = parseHash(location.hash);
    const address = location.hash;
    if ((first.tab !== 'home' && !entry().homeIsBelow) || (first.overlay && !entry().overlay)) {
      const homeIsBelow = first.tab !== 'home';
      history.replaceState(null, '', '#/home');
      if (homeIsBelow) history.pushState({ homeIsBelow }, '', `#/${first.tab}`);
      if (first.overlay) history.pushState({ homeIsBelow, overlay: true }, '', address);
    } else if (entry().dialog) {
      history.back(); // Reloaded with a pop-up open.
    }

    let here = { state: entry(), hash: location.hash };
    const sync = () => {
      const next = parseHash(location.hash);
      if (ownBack && !next.overlay && ownBack()) {
        history.pushState(here.state, '', here.hash);
        return;
      }
      setRoute(next);
    };
    const remember = () => (here = { state: entry(), hash: location.hash });
    addEventListener('popstate', sync);
    addEventListener('lggc-opened', remember);
    return () => {
      removeEventListener('popstate', sync);
      removeEventListener('lggc-opened', remember);
    };
  }, []);

  const go = useCallback((to: Tab) => {
    const { homeIsBelow = false } = entry();
    const move = moveFor(parseHash(location.hash).tab, to, homeIsBelow);
    if (move === 'none') return;
    if (move === 'back') {
      history.back();
      return;
    }
    if (move === 'push') history.pushState({ homeIsBelow: true }, '', `#/${to}`);
    else history.replaceState({ homeIsBelow }, '', `#/${to}`);
    setRoute({ tab: to });
  }, []);

  const open = useCallback((kind: OverlayKind, id: string) => {
    const { tab, overlay } = parseHash(location.hash);
    if (overlay?.kind === kind) return; // A double tap must not open it twice.
    history.pushState({ ...entry(), overlay: true }, '', `#/${tab}/${kind}/${id}`);
    dispatchEvent(new Event('lggc-opened'));
    setRoute({ tab, overlay: { kind, id } });
  }, []);

  const close = useCallback(() => {
    if (parseHash(location.hash).overlay) history.back();
  }, []);

  return { route, go, open, close };
}
