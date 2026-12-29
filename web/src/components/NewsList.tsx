import type { DayGroup, NewsItem } from '../types';
import NewsRow from './NewsRow';

interface NewsListProps {
  dayGroups: DayGroup[];
  readIds: Set<string>;
  bookmarkIds: Set<string>;
  onOpen: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  shownCount: number;
  totalFilteredCount: number;
  hasMore: boolean;
  onLoadMore: () => void;
  focusedId?: string | null;
}

export default function NewsList({
  dayGroups,
  readIds,
  bookmarkIds,
  onOpen,
  onToggleBookmark,
  shownCount,
  totalFilteredCount,
  hasMore,
  onLoadMore,
  focusedId,
}: NewsListProps) {
  return (
    <div>
      {dayGroups.map((group) => (
        <section key={group.dayKey} className="mb-2">
          {/* Day heading */}
          <h2 className="text-[13px] font-semibold leading-[1.4] tracking-[0.01em] text-[var(--text-muted)] tnum pt-6 pb-3">
            {group.heading}
          </h2>

          {/* Items */}
          <div className="border-t border-[var(--line)]">
            {group.items.map((item: NewsItem) => (
              <NewsRow
                key={item.id}
                item={item}
                isRead={readIds.has(item.id)}
                isBookmarked={bookmarkIds.has(item.id)}
                isFocused={focusedId === item.id}
                onOpen={onOpen}
                onToggleBookmark={onToggleBookmark}
              />
            ))}
          </div>
        </section>
      ))}

      {/* Pagination */}
      {totalFilteredCount > 0 && (
        <div className="flex flex-col items-center gap-2 pt-8 pb-12">
          {hasMore && (
            <button
              type="button"
              className="min-h-[44px] px-7 py-2.5 rounded-full text-[14px] font-medium bg-[var(--bg-mist)] text-[var(--text-body)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
              onClick={onLoadMore}
            >
              加载更多
            </button>
          )}
          <span className="text-[12.5px] text-[var(--text-muted)] tnum">
            已展示 {shownCount} / {totalFilteredCount} 篇
          </span>
        </div>
      )}
    </div>
  );
}
