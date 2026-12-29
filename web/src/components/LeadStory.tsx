import { ArrowRight, Bookmark } from 'lucide-react';
import type { NewsItem } from '../types';
import { categoryLabel, categoryDotColor } from '../lib/constants';
import { formatRelativeTime } from '../lib/format';

interface LeadStoryProps {
  item: NewsItem;
  isRead: boolean;
  isBookmarked: boolean;
  onOpen: (id: string) => void;
  onToggleBookmark: (id: string) => void;
}

export default function LeadStory({
  item,
  isRead,
  isBookmarked,
  onOpen,
  onToggleBookmark,
}: LeadStoryProps) {
  const keyPoints = item.key_points?.slice(0, 3) ?? [];

  return (
    <article className="group relative rounded-[20px] bg-[var(--bg-mist)] p-6 sm:p-8 transition-colors">
      {/* Meta Row */}
      <div className="mb-3 flex items-center gap-2 text-[12.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
        <span
          className="cat-dot"
          data-cat={item.category}
          style={{ background: categoryDotColor(item.category) }}
        />
        <span>{categoryLabel(item.category)}</span>
        <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>·</span>
        <span>{item.source}</span>
        <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>·</span>
        <span className="tnum">{formatRelativeTime(item.published_at || item.created_at)}</span>
        <button
          type="button"
          onClick={() => onToggleBookmark(item.id)}
          className="relative z-10 ml-auto flex h-10 w-10 lg:h-8 lg:w-8 items-center justify-center rounded-lg transition-colors"
          style={{ color: isBookmarked ? 'var(--accent)' : 'var(--text-muted)' }}
          aria-label={isBookmarked ? '取消收藏' : '收藏'}
          aria-pressed={isBookmarked}
        >
          <Bookmark size={15} strokeWidth={1.6} fill={isBookmarked ? 'var(--accent)' : 'none'} />
        </button>
      </div>

      {/* Title */}
      <h2
        className={`mb-3 font-semibold transition-colors ${isRead ? '' : 'group-hover:text-[var(--accent)]'}`}
        style={{
          fontSize: 'clamp(1.5rem, 2.6vw, 2.125rem)',
          lineHeight: 1.28,
          letterSpacing: '-0.025em',
          color: isRead ? 'var(--text-secondary)' : 'var(--text-ink)',
          textWrap: 'balance',
        }}
      >
        <button
          type="button"
          onClick={() => onOpen(item.id)}
          className="text-left focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-4 rounded-sm after:absolute after:inset-0 after:content-['']"
        >
          {item.title}
        </button>
      </h2>

      {/* Summary */}
      <p
        className="mb-4"
        style={{
          fontSize: '14.5px',
          lineHeight: 1.65,
          color: 'var(--text-secondary)',
        }}
      >
        {item.summary}
      </p>

      {/* Key Points */}
      {keyPoints.length > 0 && (
        <ul className="mb-5 space-y-1.5">
          {keyPoints.map((point, i) => (
            <li
              key={i}
              className="flex items-start gap-2 text-[13.5px]"
              style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}
            >
              <span
                className="mt-[7px] h-[5px] w-[5px] shrink-0 rounded-full"
                style={{ background: 'var(--line-strong)' }}
              />
              {point}
            </li>
          ))}
        </ul>
      )}

      {/* CTA */}
      <div
        className="flex items-center gap-1 text-[13px] font-medium"
        style={{ color: 'var(--accent-text)' }}
      >
        <span>阅读深度解读</span>
        <ArrowRight size={14} strokeWidth={1.6} className="transition-transform duration-200 group-hover:translate-x-0.5" />
      </div>
    </article>
  );
}
