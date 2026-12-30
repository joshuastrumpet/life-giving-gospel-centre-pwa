export interface Progress {
  time: number;
  duration: number;
}

/** Talks to YouTube's embedded player with its own page messages, so no YouTube script is needed. */
export function connectPlayer(frame: HTMLIFrameElement, onProgress: (p: Progress) => void) {
  const send = (message: object) =>
    frame.contentWindow?.postMessage(JSON.stringify({ ...message, id: 1, channel: 'widget' }), '*');
  const command = (func: string, args: unknown[] = []) => send({ event: 'command', func, args });

  // YouTube starts reporting once it hears "listening"; it may not be ready for the first few.
  let tries = 0;
  const hello = setInterval(() => {
    send({ event: 'listening' });
    if (++tries >= 20) clearInterval(hello);
  }, 350);

  let last: Progress = { time: 0, duration: 0 };
  const onMessage = (e: MessageEvent) => {
    if (e.source !== frame.contentWindow || typeof e.data !== 'string') return;
    let data;
    try {
      data = JSON.parse(e.data);
    } catch {
      return;
    }
    if (data?.event) clearInterval(hello);
    const { currentTime, duration } = data?.info ?? {};
    if (typeof currentTime !== 'number' && typeof duration !== 'number') return;
    last = { time: currentTime ?? last.time, duration: duration || last.duration };
    onProgress(last);
  };
  addEventListener('message', onMessage);

  return {
    seek(seconds: number) {
      command('seekTo', [seconds, true]);
      command('playVideo');
      last = { ...last, time: seconds };
      onProgress(last);
    },
    disconnect() {
      clearInterval(hello);
      removeEventListener('message', onMessage);
    },
  };
}
