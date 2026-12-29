import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { useTheme } from './hooks/useTheme';
import { useNews } from './hooks/useNews';
import Header from './components/Header';
import LeadStory from './components/LeadStory';
import NewsList from './components/NewsList';
import Sidebar from './components/Sidebar';
import ReaderDrawer from './components/ReaderDrawer';
import { LoadingSkeleton, EmptyState, ErrorState } from './components/States';
import { formatFullDateTime } from './lib/format';
import { categoryLabel } from './lib/constants';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const news = useNews();

  /* ── search open state ── */
  const [searchOpen, setSearchOpen] = useState(!!news.query);
  const searchInputRef = useRef<HTMLInputElement>(null);

  /* ── mobile source filter ── */
  const [mobileSourceOpen, setMobileSourceOpen] = useState(false);
  const mobileSourceRef = useRef<HTMLDivElement>(null);

  /* ── focused article id for keyboard nav ── */
  const [focusedId, setFocusedId] = useState<string | null>(null);

  /* ── dismissible notice state ── */
  const [snapshotDismissed, setSnapshotDismissed] = useState(false);
  const [missingDismissed, setMissingDismissed] = useState(false);

  /* ── inert shell ref ── */
  const shellRef = useRef<HTMLDivElement>(null);

  /* ── has active filters ── */
  const hasFilters = !!(news.category || news.source || news.query.trim() || news.savedOnly);

  /* ── inert background when drawer is open ── */
  useEffect(() => {
    const el = shellRef.current;
    if (el) {
      el.toggleAttribute('inert', Boolean(news.selectedItem));
    }
  }, [news.selectedItem]);

  /* ── shared reset handler ── */
  const handleResetFilters = useCallback(() => {
    news.resetFilters();
    setSearchOpen(false);
    setFocusedId(null);
  }, [news]);

  /* ── logo click ── */
  const handleLogoClick = useCallback(() => {
    handleResetFilters();
    setMobileSourceOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [handleResetFilters]);

  /* ── keyboard shortcuts ── */
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName;
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        (e.target as HTMLElement).isContentEditable;

      if (e.key === 'Escape') {
        if (news.selectedId) {
          news.selectArticle(null);
          return;
        }
        if (mobileSourceOpen) {
          setMobileSourceOpen(false);
          return;
        }
        if (searchOpen || news.query) {
          news.setQuery('');
          setSearchOpen(false);
          return;
        }
        return;
      }

      if (isEditable) return;

      if (e.key === '/') {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 60);
        return;
      }

      if (news.selectedId) {
        if (e.key === 'j' || e.key === 'ArrowDown') {
          if (news.canGoNext) {
            e.preventDefault();
            news.goNext();
          }
          return;
        }
        if (e.key === 'k' || e.key === 'ArrowUp') {
          if (news.canGoPrev) {
            e.preventDefault();
            news.goPrev();
          }
          return;
        }
      } else {
        if (e.key === 'j' || e.key === 'ArrowDown') {
          e.preventDefault();
          const items = news.filteredItems;
          if (items.length === 0) return;
          const currentIdx = focusedId ? items.findIndex((i) => i.id === focusedId) : -1;
          const nextIdx = currentIdx < items.length - 1 ? currentIdx + 1 : 0;
          const nextItem = items[nextIdx];
          if (nextItem) {
            setFocusedId(nextItem.id);
            requestAnimationFrame(() => {
              const el = document.querySelector(`[data-article-id="${nextItem.id}"]`);
              el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
          }
          return;
        }
        if (e.key === 'k' || e.key === 'ArrowUp') {
          e.preventDefault();
          const items = news.filteredItems;
          if (items.length === 0) return;
          const currentIdx = focusedId ? items.findIndex((i) => i.id === focusedId) : 0;
          const prevIdx = currentIdx > 0 ? currentIdx - 1 : items.length - 1;
          const prevItem = items[prevIdx];
          if (prevItem) {
            setFocusedId(prevItem.id);
            requestAnimationFrame(() => {
              const el = document.querySelector(`[data-article-id="${prevItem.id}"]`);
              el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
          }
          return;
        }
        if (e.key === 'Enter' && focusedId) {
          e.preventDefault();
          news.selectArticle(focusedId);
          return;
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [
    news.selectedId,
    news.canGoNext,
    news.canGoPrev,
    news.goNext,
    news.goPrev,
    news.selectArticle,
    news.setQuery,
    news.query,
    news.filteredItems,
    searchOpen,
    mobileSourceOpen,
    focusedId,
  ]);

  /* ── mobile source outside-click ── */
  useEffect(() => {
    if (!mobileSourceOpen) return;
    function handleClick(e: MouseEvent) {
      if (mobileSourceRef.current && !mobileSourceRef.current.contains(e.target as Node)) {
        setMobileSourceOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [mobileSourceOpen]);

  /* ── footer text ── */
  const sourceCount = news.sourceStats.length || 7;
  const footerUpdatedAt = news.updatedAt;

  /* ── main content ── */
  const mainContent = useMemo(() => {
    if (news.status === 'loading') {
      return <LoadingSkeleton />;
    }

    if (news.status === 'error') {
      return (
        <ErrorState
          message="无法加载新闻数据，请检查网络连接后重试。"
          onRetry={news.retry}
        />
      );
    }

    if (news.filteredItems.length === 0) {
      return (
        <EmptyState
          savedOnly={news.savedOnly}
          hasFilters={hasFilters}
          onReset={handleResetFilters}
        />
      );
    }

    return (
      <>
        {news.leadStory && (
          <div className="mb-8">
            <LeadStory
              item={news.leadStory}
              isRead={news.readIds.has(news.leadStory.id)}
              isBookmarked={news.bookmarkIds.has(news.leadStory.id)}
              onOpen={news.selectArticle}
              onToggleBookmark={news.toggleBookmark}
            />
          </div>
        )}

        <NewsList
          dayGroups={news.dayGroups}
          readIds={news.readIds}
          bookmarkIds={news.bookmarkIds}
          onOpen={news.selectArticle}
          onToggleBookmark={news.toggleBookmark}
          shownCount={news.visibleStreamItems.length}
          totalFilteredCount={news.streamItems.length}
          hasMore={news.hasMore}
          onLoadMore={news.loadMore}
          focusedId={focusedId}
        />
      </>
    );
  }, [news, hasFilters, handleResetFilters, focusedId]);

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-canvas)', color: 'var(--text-ink)' }}>
      {/* Skip-to-content link */}
      <a href="#main-content" className="skip-link">跳至正文</a>

      {/* Semantic h1 */}
      <h1 className="sr-only">TechPulse — 科技与半导体简报</h1>

      <Header
        activeCategory={news.category}
        onSelectCategory={news.setCategory}
        query={news.query}
        onQueryChange={news.setQuery}
        searchOpen={searchOpen}
        onSearchOpenChange={setSearchOpen}
        searchInputRef={searchInputRef}
        savedOnly={news.savedOnly}
        onToggleSavedOnly={() => news.setSavedOnly(!news.savedOnly)}
        bookmarkCount={news.bookmarkIds.size}
        theme={theme}
        onToggleTheme={toggleTheme}
        onLogoClick={handleLogoClick}
      />

      <div ref={shellRef} className="shell py-8 lg:py-10">
        {/* Dismissible notice banners */}
        {news.dataSource === 'snapshot' && !snapshotDismissed && (
          <div
            className="mb-4 flex items-center justify-between rounded-lg px-4 py-2.5 text-[13px]"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
            role="alert"
          >
            <span>当前使用离线快照数据（实时接口暂不可用）</span>
            <button
              type="button"
              onClick={() => setSnapshotDismissed(true)}
              className="ml-3 rounded p-0.5 transition-opacity hover:opacity-70"
              aria-label="关闭提示"
            >
              <X size={14} strokeWidth={1.6} />
            </button>
          </div>
        )}
        {news.missingArticleNotice && !missingDismissed && (
          <div
            className="mb-4 flex items-center justify-between rounded-lg px-4 py-2.5 text-[13px]"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
            role="alert"
          >
            <span>未找到该链接对应的文章，已返回最新列表</span>
            <button
              type="button"
              onClick={() => setMissingDismissed(true)}
              className="ml-3 rounded p-0.5 transition-opacity hover:opacity-70"
              aria-label="关闭提示"
            >
              <X size={14} strokeWidth={1.6} />
            </button>
          </div>
        )}

        {/* Active filter summary strip */}
        {hasFilters && news.status === 'ready' && (
          <div className="mb-6 flex flex-wrap items-center gap-2 text-[13px]">
            <span aria-live="polite" className="text-[var(--text-muted)]">
              找到 {news.filteredItems.length} 篇
            </span>
            {news.category && (
              <span
                className="rounded-full px-2.5 py-0.5 text-[12px] font-medium"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
              >
                {categoryLabel(news.category)}
              </span>
            )}
            {news.source && (
              <span
                className="rounded-full px-2.5 py-0.5 text-[12px] font-medium"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
              >
                {news.source}
              </span>
            )}
            {news.query.trim() && (
              <span
                className="rounded-full px-2.5 py-0.5 text-[12px] font-medium"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
              >
                搜索: {news.query.trim()}
              </span>
            )}
            {news.savedOnly && (
              <span
                className="rounded-full px-2.5 py-0.5 text-[12px] font-medium"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
              >
                仅收藏
              </span>
            )}
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-[12px] font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
            >
              清除筛选
            </button>
          </div>
        )}

        {/* Mobile source filter */}
        {news.status === 'ready' && news.sourceStats.length > 0 && (
          <div className="mb-5 lg:hidden" ref={mobileSourceRef}>
            <button
              type="button"
              onClick={() => setMobileSourceOpen(!mobileSourceOpen)}
              aria-expanded={mobileSourceOpen}
              className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors"
              style={{
                background: mobileSourceOpen ? 'var(--accent-soft)' : 'var(--bg-mist)',
                color: news.source ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              {news.source || '信源筛选'}
              <ChevronDown
                size={14}
                strokeWidth={1.6}
                className="transition-transform"
                style={{
                  transform: mobileSourceOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                }}
              />
            </button>
            {mobileSourceOpen && (
              <div
                className="fade-in mt-2 rounded-xl p-3"
                style={{ background: 'var(--bg-mist)' }}
              >
                <ul className="space-y-0.5">
                  {news.sourceStats.map((stat) => {
                    const isActive = news.source === stat.source;
                    return (
                      <li key={stat.source}>
                        <button
                          type="button"
                          className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] transition-colors"
                          style={{
                            background: isActive ? 'var(--accent-soft)' : 'transparent',
                            color: isActive ? 'var(--text-ink)' : 'var(--text-body)',
                            fontWeight: isActive ? 500 : 400,
                          }}
                          onClick={() => {
                            news.setSource(isActive ? '' : stat.source);
                            setMobileSourceOpen(false);
                          }}
                        >
                          <span className="truncate">{stat.source}</span>
                          <span className="tnum ml-2 text-[var(--text-muted)]">
                            {stat.count}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {news.source && (
                  <button
                    type="button"
                    onClick={() => {
                      news.setSource('');
                      setMobileSourceOpen(false);
                    }}
                    className="mt-2 text-[12px] font-medium text-[var(--accent)]"
                  >
                    清除信源筛选
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Desktop grid layout */}
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-14 lg:items-start">
          <main id="main-content" className="min-w-0">
            {mainContent}
          </main>

          <Sidebar
            updatedAt={news.updatedAt}
            dataSource={news.dataSource}
            totalCount={news.totalCount}
            filteredCount={news.filteredItems.length}
            activeCategory={news.category}
            onSelectCategory={news.setCategory}
            categoryCounts={news.categoryCounts}
            sourceStats={news.sourceStats}
            activeSource={news.source}
            onSelectSource={news.setSource}
          />
        </div>
      </div>

      {/* Footer */}
      <footer
        className="border-t border-[var(--line)] px-6 py-8 lg:px-8"
      >
        <div className="mx-auto max-w-[1120px] text-center">
          <p className="text-[12.5px] text-[var(--text-muted)]">
            TechPulse — 每日 09:00 / 21:00 自动聚合 · 来自 {sourceCount} 个科技与半导体信源
          </p>
          {footerUpdatedAt && (
            <p className="tnum mt-1 text-[12px] text-[var(--text-muted)]">
              最近更新 {formatFullDateTime(footerUpdatedAt)}（北京时间）
            </p>
          )}
        </div>
      </footer>

      {/* Reader Drawer */}
      <ReaderDrawer
        item={news.selectedItem}
        isBookmarked={news.selectedItem ? news.bookmarkIds.has(news.selectedItem.id) : false}
        onClose={() => news.selectArticle(null)}
        onToggleBookmark={news.toggleBookmark}
        canGoPrev={news.canGoPrev}
        canGoNext={news.canGoNext}
        onPrev={news.goPrev}
        onNext={news.goNext}
        positionLabel={news.selectedIndex >= 0 ? `${news.selectedIndex + 1} / ${news.filteredItems.length}` : undefined}
      />
    </div>
  );
}
