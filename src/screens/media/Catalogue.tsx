import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { GoTop } from '../../app/GoTop';
import { Icon } from '../../app/icons';
import { applyFilters, countBy, isUnfiltered, NO_FILTERS, yearsOf, type Filters, type Reader } from './filter';
import { MenuChip } from './Menu';

const PAGE = 30;

interface Props<T> {
  items: T[];
  read: Reader<T>;
  title: string;
  byline: string;
  searchHint: string;
  /** Filter pills in order: value (null = all), and text before the count. */
  groups: { value: string | null; label: string }[];
  noun: string;
  allHeading: string;
  filteredHeading: string;
  allTags: string;
  /** Series belong to one category, so they follow the chosen group; topics do not. */
  tagsFollowGroup?: boolean;
  featured?: (item: T) => ComponentChildren;
  card: (item: T) => ComponentChildren;
}

/** The searchable list used by both Watch and Read. */
export function Catalogue<T extends { id: string }>(props: Props<T>) {
  const { items, read, noun, tagsFollowGroup } = props;
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [shown, setShown] = useState(PAGE);
  const [showGoTop, setShowGoTop] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const more = useRef<HTMLDivElement>(null);

  const change = (part: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...part }));
    setShown(PAGE);
  };

  const groupCounts = useMemo(() => new Map(countBy(items.map(read.group))), [items]);
  const years = useMemo(() => yearsOf(items.map(read.year)), [items]);
  const tagGroup = tagsFollowGroup ? filters.group : null;
  const tags = useMemo(
    () => countBy(items.filter((i) => tagGroup === null || read.group(i) === tagGroup).flatMap(read.tags)),
    [items, tagGroup],
  );
  const found = useMemo(() => applyFilters(items, filters, read), [items, filters]);

  const unfiltered = isUnfiltered(filters);
  const featured = unfiltered && props.featured ? found[0] : undefined;
  const rest = featured ? found.slice(1) : found;

  // Draw more cards as the end comes near; 1000 at once would be slow on a phone.
  useEffect(() => {
    if (shown >= rest.length) return;
    const watcher = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setShown((n) => n + PAGE), {
      root: scroller.current,
      rootMargin: '1200px',
    });
    watcher.observe(more.current!);
    return () => watcher.disconnect();
  }, [shown, rest.length]);

  const onScroll = () => {
    const second = list.current?.children[1] as HTMLElement | undefined;
    setShowGoTop(!!second && scroller.current!.scrollTop >= second.offsetTop);
  };

  const tag = filters.tag;
  return (
    <>
      <div ref={scroller} class="catalogue" onScroll={onScroll}>
        <h1 class="headline-medium">{props.title}</h1>
        <p class="catalogue__byline body-medium">
          {props.byline} • {items.length} {noun === 'videos' ? 'messages' : noun}
        </p>

        <form class="search" role="search" onSubmit={(e) => (e.preventDefault(), (document.activeElement as HTMLElement)?.blur())}>
          <Icon name="search" />
          <input
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label={props.searchHint}
            placeholder={props.searchHint}
            value={filters.query}
            onInput={(e) => change({ query: e.currentTarget.value })}
          />
          {filters.query && (
            <button type="button" class="icon-button" aria-label="Clear search" onClick={() => change({ query: '' })}>
              <Icon name="close" />
            </button>
          )}
        </form>

        <div class="chips chips--groups">
          {props.groups.map(({ value, label }) => {
            const count = value === null ? items.length : (groupCounts.get(value) ?? 0);
            if (value !== null && !count) return null;
            return (
              <button
                key={label}
                type="button"
                class="chip chip--group"
                aria-pressed={filters.group === value}
                onClick={() => change(tagsFollowGroup ? { group: value, tag: null } : { group: value })}
              >
                {label} ({count})
              </button>
            );
          })}
        </div>

        <div class="chips">
          <button
            type="button"
            class="chip chip--start-icon"
            aria-pressed={!filters.newestFirst}
            onClick={() => change({ newestFirst: !filters.newestFirst })}
          >
            <Icon name="sort" />
            {filters.newestFirst ? 'Newest' : 'Oldest'}
          </button>
          <MenuChip
            label={filters.year ? `Year: ${filters.year}` : 'All Years'}
            selected={filters.year}
            options={[{ value: null, label: 'All Years' }, ...years.map((y) => ({ value: y, label: String(y) }))]}
            onSelect={(year) => change({ year })}
          />
          {tags.length > 0 && (
            <MenuChip
              label={tag === null ? props.allTags : tag.length > 22 ? `${tag.slice(0, 22)}…` : tag}
              selected={tag}
              options={[
                { value: null, label: tagsFollowGroup ? `${props.allTags} (${items.length})` : props.allTags },
                ...tags.map(([value, count]) => ({ value, label: `${value} (${count})` })),
              ]}
              onSelect={(value) => change({ tag: value })}
            />
          )}
          {!unfiltered && (
            <button type="button" class="chip chip--start-icon" onClick={() => change(NO_FILTERS)}>
              <Icon name="close" />
              Reset
            </button>
          )}
        </div>

        {featured && (
          <>
            <h2 class="catalogue__featured label-small">FEATURED MESSAGE</h2>
            {props.featured!(featured)}
          </>
        )}

        <div class="catalogue__count">
          <h2 class="title-medium serif">{unfiltered ? props.allHeading : props.filteredHeading}</h2>
          <span class="label-medium" role="status">
            {found.length} {noun}
          </span>
        </div>

        {items.length > 0 && found.length === 0 && (
          <p class="catalogue__empty body-medium">
            No {noun} match your current filters. Tap Reset to view all {items.length} {noun}.
          </p>
        )}
        <ul ref={list}>
          {rest.slice(0, shown).map((item) => (
            <li key={item.id}>{props.card(item)}</li>
          ))}
        </ul>
        <div ref={more} />
      </div>
      <GoTop visible={showGoTop} onClick={() => scroller.current?.scrollTo({ top: 0, behavior: 'smooth' })} />
    </>
  );
}
