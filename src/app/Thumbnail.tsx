import { useState } from 'preact/hooks';
import { thumbnailUrl } from '../data/content';

/** A video's picture, or the sunrise picture when it cannot be loaded. */
export function Thumbnail({ id }: { id: string }) {
  const [failedId, setFailedId] = useState('');
  return (
    <img
      src={failedId === id ? './images/img_sermon_sunrise.webp' : thumbnailUrl(id)}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailedId(id)}
    />
  );
}
