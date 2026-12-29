import { Inbox, AlertCircle } from 'lucide-react';

export function LoadingSkeleton() {
  return (
    <div>
      {/* Lead Story Skeleton */}
      <div className="rounded-[20px] bg-[var(--bg-mist)] p-6 sm:p-8">
        <div className="flex items-center gap-2">
          <div className="skeleton h-[6px] w-[6px] rounded-full" />
          <div className="skeleton h-3 w-16 rounded" />
          <div className="skeleton h-3 w-12 rounded" />
        </div>
        <div className="mt-4 space-y-2.5">
          <div className="skeleton h-6 w-4/5 rounded" />
          <div className="skeleton h-6 w-3/5 rounded" />
        </div>
        <div className="mt-4 space-y-2">
          <div className="skeleton h-3.5 w-full rounded" />
          <div className="skeleton h-3.5 w-4/5 rounded" />
        </div>
        <div className="mt-5 space-y-2">
          <div className="skeleton h-3 w-3/4 rounded" />
          <div className="skeleton h-3 w-2/3 rounded" />
          <div className="skeleton h-3 w-1/2 rounded" />
        </div>
      </div>

      {/* Timeline Rows Skeleton */}
      <div className="mt-8">
        <div className="skeleton h-3 w-20 rounded" />
        <div className="mt-4 divide-y divide-[var(--line)]">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="py-5">
              <div className="flex items-center gap-2">
                <div className="skeleton h-[6px] w-[6px] rounded-full" />
                <div className="skeleton h-3 w-14 rounded" />
                <div className="skeleton h-3 w-10 rounded" />
              </div>
              <div className="mt-2.5 space-y-1.5">
                <div className="skeleton h-[18px] w-4/5 rounded" />
              </div>
              <div className="mt-2 space-y-1.5">
                <div className="skeleton h-3 w-full rounded" />
                <div className="skeleton h-3 w-3/4 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface EmptyStateProps {
  savedOnly: boolean;
  hasFilters: boolean;
  onReset: () => void;
}

export function EmptyState({ savedOnly, hasFilters, onReset }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <Inbox size={32} strokeWidth={1.6} className="text-[var(--text-muted)]" />
      <p className="mt-4 text-[15px] font-medium text-[var(--text-secondary)]">
        {savedOnly
          ? '暂无收藏内容'
          : hasFilters
            ? '没有匹配的新闻'
            : '暂无新闻'}
      </p>
      <p className="mt-1.5 text-[13px] text-[var(--text-muted)]">
        {savedOnly
          ? '点击新闻右侧的收藏按钮，将感兴趣的内容保存到这里'
          : hasFilters
            ? '尝试调整筛选条件或清除当前筛选'
            : '请稍后再来查看'}
      </p>
      {hasFilters && (
        <button
          onClick={onReset}
          className="mt-5 min-h-[44px] rounded-full border border-[var(--line-strong)] px-6 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-mist)] hover:text-[var(--text-ink)]"
        >
          清除筛选
        </button>
      )}
    </div>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <AlertCircle size={32} strokeWidth={1.6} className="text-[var(--text-muted)]" />
      <p className="mt-4 text-[15px] font-medium text-[var(--text-secondary)]">
        加载失败
      </p>
      <p className="mt-1.5 max-w-sm text-[13px] text-[var(--text-muted)]">
        {message}
      </p>
      <button
        onClick={onRetry}
        className="mt-5 min-h-[44px] rounded-full bg-[var(--accent)] px-6 text-[13px] font-medium text-[var(--accent-btn-fg)] transition-colors hover:bg-[var(--accent-hover)]"
      >
        重试
      </button>
    </div>
  );
}
