import { Icon } from '../../app/icons';
import { Thumbnail } from '../../app/Thumbnail';
import { articleNumber, dateLabel, SPEAKER, useArticles, useVideos, type Article, type Video } from '../../data/content';
import { GatheringsCard } from './GatheringsCard';
import { VerseCard } from './VerseCard';
import './home.css';

interface Props {
  onWatchAll: () => void;
  onReadAll: () => void;
  onOpenVideo: (id: string) => void;
  onOpenArticle: (number: string) => void;
}

export function Home({ onWatchAll, onReadAll, onOpenVideo, onOpenArticle }: Props) {
  const video = useVideos()[0];
  const article = useArticles()[0];

  return (
    <div class="home">
      <h1 class="headline-medium">Grace & Peace</h1>
      <p class="home__church body-medium">Life Giving Gospel Centre</p>
      <VerseCard />
      <GatheringsCard onWatch={onWatchAll} />
      {video && (
        <>
          <SectionHead title="Latest Message" action="Watch All >" onAction={onWatchAll} />
          <MessageCard video={video} onOpen={() => onOpenVideo(video.id)} />
        </>
      )}
      {article && (
        <>
          <SectionHead title="Pilgrim Echoes" action="Read All >" onAction={onReadAll} />
          <ArticleCard article={article} onOpen={() => onOpenArticle(articleNumber(article))} />
        </>
      )}
    </div>
  );
}

function SectionHead(props: { title: string; action: string; onAction: () => void }) {
  return (
    <div class="section-head">
      <h2 class="title-medium serif">{props.title}</h2>
      <button type="button" class="label-medium" onClick={props.onAction}>
        {props.action}
      </button>
    </div>
  );
}

function MessageCard({ video, onOpen }: { video: Video; onOpen: () => void }) {
  return (
    <button type="button" class="message" onClick={onOpen}>
      <span class="message__picture">
        <Thumbnail id={video.id} />
        <span class="message__play">
          <Icon name="play" />
        </span>
        {video.duration && <span class="message__length">{video.duration}</span>}
      </span>
      <span class="message__text">
        <span class="card-title clamp-2">{video.title}</span>
        <span class="body-small faded">
          {SPEAKER} • {dateLabel(video)}
        </span>
      </span>
    </button>
  );
}

function ArticleCard({ article, onOpen }: { article: Article; onOpen: () => void }) {
  return (
    <button type="button" class="article" onClick={onOpen}>
      <span class="article__kind label-small">ARTICLE • {article.readTimeMinutes} MIN READ</span>
      <span class="card-title clamp-2">{article.title}</span>
      <span class="article__summary body-small faded clamp-2">{article.summary}</span>
    </button>
  );
}
