import { Icon } from '../../app/icons';
import { Thumbnail } from '../../app/Thumbnail';
import {
  articleNumber,
  dateLabel,
  isTamil,
  SPEAKER,
  useArticles,
  useVideos,
  type Article,
  type Video,
} from '../../data/content';
import { Catalogue } from './Catalogue';
import type { Reader } from './filter';
import './media.css';

export type MediaTab = 'watch' | 'read';
interface Props {
  part: MediaTab;
  onPart: (part: MediaTab) => void;
  onOpenVideo: (id: string) => void;
  onOpenArticle: (number: string) => void;
}

const PARTS: { id: MediaTab; label: string }[] = [
  { id: 'watch', label: 'Watch Sermons' },
  { id: 'read', label: 'Read Articles' },
];

const CATEGORIES = ['Sunday Sermons', 'Bible Studies', 'Shorts', 'Special Meetings', 'Apologetics & TAM'];
const VIDEO_GROUPS = [{ value: null, label: 'All' }, ...CATEGORIES.map((c) => ({ value: c, label: c }))];
const ARTICLE_GROUPS = [
  { value: null, label: 'All' },
  { value: 'Tamil', label: 'தமிழ்' },
  { value: 'English', label: 'English' },
];

const readVideo: Reader<Video> = {
  group: (v) => v.category,
  year: (v) => v.publishedYear,
  tags: (v) => [v.series],
  searchText: (v) => [v.title, v.series, v.category],
};
const labelsOf = (a: Article) => a.labels.split(',').map((l) => l.trim()).filter(Boolean);
const readArticle: Reader<Article> = {
  group: (a) => (isTamil(a) ? 'Tamil' : 'English'),
  year: (a) => a.publishedYear,
  tags: labelsOf,
  searchText: (a) => [a.title, a.summary, ...labelsOf(a)],
};

export function Media({ part, onPart, onOpenVideo, onOpenArticle }: Props) {
  const videos = useVideos();
  const articles = useArticles();

  return (
    <div class="media">
      <div class="media__tabs">
        {PARTS.map((p) => (
          <button key={p.id} type="button" aria-pressed={p.id === part} onClick={() => onPart(p.id)}>
            {p.label}
          </button>
        ))}
      </div>
      <div class="media__parts">
        <div class="media__part" aria-hidden={part !== 'watch'}>
          <Catalogue
            items={videos}
            read={readVideo}
            title="Watch & Learn"
            byline={SPEAKER}
            searchHint="Search sermons, Bible books, series…"
            groups={VIDEO_GROUPS}
            noun="videos"
            allHeading="All Teachings"
            filteredHeading="Filtered Results"
            allTags="All Series"
            tagsFollowGroup
            featured={(v) => <FeaturedVideo video={v} onOpen={() => onOpenVideo(v.id)} />}
            card={(v) => <VideoCard video={v} onOpen={() => onOpenVideo(v.id)} />}
          />
        </div>
        <div class="media__part" aria-hidden={part !== 'read'}>
          <Catalogue
            items={articles}
            read={readArticle}
            title="Pilgrim Echoes"
            byline="Biblical Reflections by Joshua TG"
            searchHint="Search articles, Tamil or English…"
            groups={ARTICLE_GROUPS}
            noun="articles"
            allHeading="All Reflections"
            filteredHeading="Filtered Articles"
            allTags="All Topics"
            card={(a) => <ArticleCard article={a} onOpen={() => onOpenArticle(articleNumber(a))} />}
          />
        </div>
      </div>
    </div>
  );
}

function FeaturedVideo({ video, onOpen }: { video: Video; onOpen: () => void }) {
  return (
    <button type="button" class="featured" onClick={onOpen}>
      <span class="featured__picture">
        <Thumbnail id={video.id} />
        <span class="featured__play">
          <Icon name="play" />
        </span>
        {video.duration && <span class="featured__length">{video.duration}</span>}
      </span>
      <span class="featured__text">
        <span class="title-medium serif clamp-2">{video.title}</span>
        <span class="featured__by body-small">
          <Icon name="playOutline" />
          <span class="clamp-1">
            {SPEAKER} • {dateLabel(video)}
          </span>
        </span>
      </span>
    </button>
  );
}

function VideoCard({ video, onOpen }: { video: Video; onOpen: () => void }) {
  return (
    <button type="button" class="video-card" onClick={onOpen}>
      <span class="video-card__picture">
        <Thumbnail id={video.id} />
        <span class="video-card__play">
          <Icon name="play" />
        </span>
        {video.duration && <span class="video-card__length">{video.duration}</span>}
      </span>
      <span class="video-card__text">
        <span class="video-card__title clamp-2">{video.title}</span>
        {video.series && <span class="tag clamp-1">{video.series}</span>}
        <span class="video-card__info clamp-1">
          {video.category} • {dateLabel(video)}
        </span>
      </span>
    </button>
  );
}

function ArticleCard({ article, onOpen }: { article: Article; onOpen: () => void }) {
  return (
    <button type="button" class="article-card" onClick={onOpen}>
      <span class="article-card__top">
        <span class="article-card__kind label-small">
          {article.readTimeMinutes} MIN READ • {isTamil(article) ? 'தமிழ்' : 'EN'}
        </span>
        <span class="article-card__date">{article.publishedDate}</span>
      </span>
      <span class="article-card__title clamp-2">{article.title}</span>
      {article.summary && <span class="article-card__summary clamp-3">{article.summary}</span>}
      {labelsOf(article).length > 0 && (
        <span class="article-card__tags">
          {labelsOf(article)
            .slice(0, 3)
            .map((l) => (
              <span key={l} class="tag">
                {l}
              </span>
            ))}
        </span>
      )}
      <span class="article-card__author label-medium clamp-1">By {article.author}</span>
      <span class="article-card__more label-medium">
        Read article
        <Icon name="forward" />
      </span>
    </button>
  );
}
