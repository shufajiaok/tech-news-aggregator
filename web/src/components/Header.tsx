import { useEffect, useRef } from 'react';
import { Search, X, Bookmark, Sun, Moon } from 'lucide-react';
import { CATEGORIES } from '../lib/constants';
import type { Theme } from '../types';

interface HeaderProps {
  activeCategory: string;
  onSelectCategory: (c: string) => void;
  query: string;
  onQueryChange: (q: string) => void;
  searchOpen: boolean;
  onSearchOpenChange: (open: boolean) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  savedOnly: boolean;
  onToggleSavedOnly: () => void;
  bookmarkCount: number;
  theme: Theme;
  onToggleTheme: () => void;
  onLogoClick: () => void;
}

export default function Header({
  activeCategory,
  onSelectCategory,
  query,
  onQueryChange,
  searchOpen,
  onSearchOpenChange,
  searchInputRef,
  savedOnly,
  onToggleSavedOnly,
  bookmarkCount,
  theme,
  onToggleTheme,
  onLogoClick,
}: HeaderProps) {
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen, searchInputRef]);

  useEffect(() => {
    if (!searchOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        if (!query.trim()) {
          onSearchOpenChange(false);
        }
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [searchOpen, query, onSearchOpenChange]);

  return (
    <header className="app-header sticky top-0 z-30">
      {/* Row 1: Logo + Actions */}
      <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between px-6 lg:px-8">
        {/* Logo */}
        <button
          type="button"
          onClick={onLogoClick}
          className="flex min-h-[40px] shrink-0 items-center px-1.5 text-[17px] font-semibold tracking-[-0.02em] lg:min-h-[36px] lg:text-[18px]"
          style={{ color: 'var(--text-ink)', lineHeight: 1.2 }}
          aria-label="返回首页 TechPulse"
        >
          TechPulse
        </button>

        {/* Desktop Category Tabs */}
        <nav aria-label="新闻分类" className="hidden items-center gap-1 lg:flex">
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => onSelectCategory(cat.key)}
                aria-current={isActive ? 'page' : undefined}
                className="flex min-h-[32px] items-center rounded-full px-3 text-[13px] font-medium transition-colors"
                style={{
                  color: isActive ? 'var(--accent-text)' : 'var(--text-secondary)',
                  background: isActive ? 'var(--accent-soft)' : 'transparent',
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1">
          {/* Search */}
          <div ref={searchContainerRef} className="relative flex items-center">
            {searchOpen ? (
              <div className="flex items-center">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => onQueryChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.stopPropagation();
                      onSearchOpenChange(false);
                      onQueryChange('');
                    }
                  }}
                  placeholder="搜索标题、摘要、解读、信源…"
                  className="fade-in h-8 w-[160px] rounded-lg border px-3 pr-7 text-[13px] outline-none sm:w-[200px]"
                  style={{
                    background: 'var(--bg-canvas)',
                    borderColor: 'var(--line-strong)',
                    color: 'var(--text-ink)',
                  }}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      onQueryChange('');
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-1.5 flex h-5 w-5 items-center justify-center rounded-full"
                    style={{ color: 'var(--text-muted)' }}
                    aria-label="清除搜索"
                  >
                    <X size={14} strokeWidth={1.6} />
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onSearchOpenChange(true)}
                className="flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-mist)] lg:h-8 lg:w-8"
                style={{ color: 'var(--text-secondary)' }}
                aria-label="搜索"
                title="搜索 (/)"
              >
                <Search size={16} strokeWidth={1.6} />
              </button>
            )}
          </div>

          {/* Bookmarks */}
          <button
            type="button"
            onClick={onToggleSavedOnly}
            aria-pressed={savedOnly}
            aria-label={bookmarkCount > 0 ? `仅看收藏，已收藏 ${bookmarkCount} 篇` : '仅看收藏'}
            className="relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-mist)] lg:h-8 lg:w-8"
            style={{
              color: savedOnly ? 'var(--accent)' : 'var(--text-secondary)',
              background: savedOnly ? 'var(--accent-soft)' : 'transparent',
            }}
          >
            <Bookmark size={16} strokeWidth={1.6} />
            {bookmarkCount > 0 && (
              <span
                className="tnum absolute -right-0.5 -top-0.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full px-[3px] text-[10px] font-semibold leading-none"
                style={{
                  background: 'var(--accent)',
                  color: 'var(--accent-btn-fg)',
                }}
              >
                {bookmarkCount}
              </span>
            )}
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-mist)] lg:h-8 lg:w-8"
            style={{ color: 'var(--text-secondary)' }}
            aria-label={theme === 'light' ? '切换深色模式' : '切换浅色模式'}
          >
            {theme === 'light' ? (
              <Moon size={16} strokeWidth={1.6} />
            ) : (
              <Sun size={16} strokeWidth={1.6} />
            )}
          </button>
        </div>
      </div>

      {/* Row 2: Mobile Category Tabs */}
      <nav aria-label="新闻分类（移动端）" className="no-scrollbar flex items-center gap-1 overflow-x-auto px-6 pb-2 lg:hidden">
        {CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => onSelectCategory(cat.key)}
              aria-current={isActive ? 'page' : undefined}
              className="flex min-h-[40px] shrink-0 items-center rounded-full px-3.5 text-[12.5px] font-medium transition-colors"
              style={{
                color: isActive ? 'var(--accent-text)' : 'var(--text-secondary)',
                background: isActive ? 'var(--accent-soft)' : 'transparent',
              }}
            >
              {cat.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
