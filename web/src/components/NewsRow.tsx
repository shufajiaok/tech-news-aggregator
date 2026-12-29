import { Bookmark } from 'lucide-react';
import type { NewsItem } from '../types';
import { categoryLabel, categoryDotColor } from '../lib/constants';
import { formatRelativeTime } from '../lib/format';

interface NewsRowProps {
  item: NewsItem;
  isRead: boolean;
  isBookmarked: boolean;
  isFocused?: boolean;
  onOpen: (id: string) => void;
  onToggleBookmark: (id: string) => void;
}

export default function NewsRow({
  item,
  isRead,
  isBookmarked,
  isFocused = false,
  onOpen,
  onToggleBookmark,
}: NewsRowProps) {
  return (
    <div className="border-b border-[var(--line)] py-1.5">
      <article
        className={`group relative flex items-start gap-3 -mx-3 px-3 py-4 rounded-xl transition-colors duration-200 hover:bg-[var(--bg-mist)] ${isFocused ? 'feed-row-focused bg-[var(--bg-mist)]' : ''}`}
        data-article-id={item.id}
      >
        <div className="min-w-0 flex-1">
          {/* Meta line */}
          <div className="flex items-center gap-1.5 text-[12.5px] font-medium leading-[1.4] text-[var(--text-muted)] mb-1.5">
            <span
              className="cat-dot"
              data-cat={item.category}
              style={{ backgroundColor: categoryDotColor(item.category) }}
            />
            <span>{categoryLabel(item.category)}</span>
            <span aria-hidden="true">·</span>
            <span>{item.source}</span>
            <span aria-hidden="true">·</span>
            <span className="tnum">{formatRelativeTime(item.published_at || item.created_at)}</span>
            {isRead && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[var(--text-muted)]">已读</span>
              </>
            )}
          </div>

          {/* Title */}
          <h3
            className={`text-[16.5px] lg:text-[18px] font-semibold leading-[1.42] tracking-[-0.01em] transition-colors duration-200 ${
              isRead
                ? 'text-[var(--text-secondary)]'
                : 'text-[var(--text-ink)] group-hover:text-[var(--accent)]'
            }`}
            style={{ textWrap: 'balance' }}
          >
            <button
              type="button"
              onClick={() => onOpen(item.id)}
              className="text-left rounded-sm after:absolute after:inset-0 after:content-[''] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
            >
              {item.title}
            </button>
          </h3>

          {/* Summary */}
          <p className="mt-1.5 text-[14px] lg:text-[14.5px] leading-[1.65] text-[var(--text-secondary)] line-clamp-2">
            {item.summary}
          </p>
        </div>

        {/* Bookmark button */}
        <button
          type="button"
          className="relative z-10 shrink-0 mt-1 h-10 w-10 lg:h-9 lg:w-9 flex items-center justify-center rounded-lg transition-colors duration-150 hover:bg-[var(--accent-soft)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
          aria-label={isBookmarked ? '取消收藏' : '收藏'}
          aria-pressed={isBookmarked}
          onClick={(e) => {
            e.stopPropagation();
            onToggleBookmark(item.id);
          }}
        >
          <Bookmark
            size={16}
            strokeWidth={1.6}
            className={
              isBookmarked
                ? 'text-[var(--accent)] fill-[var(--accent)]'
                : 'text-[var(--text-muted)]'
            }
          />
        </button>
      </article>
    </div>
  );
}
