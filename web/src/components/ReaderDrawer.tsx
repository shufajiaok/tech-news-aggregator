import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  X,
  ChevronUp,
  ChevronDown,
  Bookmark,
  Link2,
  Check,
  ExternalLink,
} from 'lucide-react';
import type { NewsItem } from '../types';
import { categoryLabel, categoryDotColor } from '../lib/constants';
import { formatFullDateTime, parseAiSummary } from '../lib/format';

type CopyStatus = 'idle' | 'ok' | 'err';

interface ReaderDrawerProps {
  item: NewsItem | null;
  isBookmarked: boolean;
  onClose: () => void;
  onToggleBookmark: (id: string) => void;
  canGoPrev: boolean;
  canGoNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  positionLabel?: string;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export default function ReaderDrawer({
  item,
  isBookmarked,
  onClose,
  onToggleBookmark,
  canGoPrev,
  canGoNext,
  onPrev,
  onNext,
  positionLabel,
}: ReaderDrawerProps) {
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle');
  const scrollRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previousFocusRef = useRef<Element | null>(null);

  // Body scroll lock
  useEffect(() => {
    if (!item) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [item]);

  // Scroll to top on item change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [item?.id]);

  // Cleanup copy timer
  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Focus management: save previous, focus close button, trap tab, restore
  useEffect(() => {
    if (!item) return;

    previousFocusRef.current = document.activeElement;

    // Move focus to close button after render
    requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (!first || !last) return;

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      // Restore focus
      const prev = previousFocusRef.current;
      if (prev && prev.isConnected) {
        (prev as HTMLElement).focus();
      }
    };
  }, [item]);

  const handleCopy = useCallback(() => {
    const url = window.location.href;

    const showResult = (status: CopyStatus) => {
      setCopyStatus(status);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopyStatus('idle'), 1600);
    };

    const fallbackCopy = (): void => {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        showResult('ok');
      } catch {
        showResult('err');
      }
      document.body.removeChild(textarea);
    };

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(
        () => showResult('ok'),
        () => fallbackCopy(),
      );
    } else {
      fallbackCopy();
    }
  }, []);

  if (!item) return null;

  const parsed = parseAiSummary(item.ai_summary);

  const cleanAuthor = item.original_author?.replace(/^@+/, '').trim() ?? '';
  const showAuthor =
    cleanAuthor !== '' &&
    cleanAuthor.toLowerCase() !== item.source.trim().toLowerCase();

  const hasValidSourceUrl = /^https?:\/\//i.test(item.source_url);

  return (
    <>
      {/* Backdrop */}
      <div
        className="drawer-backdrop fixed inset-0 z-40 bg-[var(--backdrop)]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={item.title}
        className="drawer-panel fixed right-0 top-0 z-50 flex h-[100dvh] w-full flex-col bg-[var(--bg-canvas)] shadow-[var(--shadow-drawer)] lg:w-[min(680px,56vw)] lg:border-l lg:border-[var(--line)]"
      >
        {/* Sticky Top Bar */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--line)] px-4 sm:px-6">
          {/* Left: Close / Back */}
          <button
            ref={closeBtnRef}
            onClick={onClose}
            className="flex min-h-[40px] items-center gap-1.5 px-2 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-ink)] lg:min-h-[32px]"
          >
            <ArrowLeft size={16} strokeWidth={1.6} className="lg:hidden" />
            <span className="lg:hidden">返回</span>
            <X size={16} strokeWidth={1.6} className="hidden lg:block" />
            <span className="hidden lg:inline">关闭</span>
          </button>

          {/* Right: Actions */}
          <div className="flex items-center gap-1">
            <button
              onClick={onPrev}
              disabled={!canGoPrev}
              className="flex h-10 w-10 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-mist)] hover:text-[var(--text-ink)] disabled:opacity-30 disabled:pointer-events-none lg:h-8 lg:w-8"
              aria-label="上一篇"
              title="上一篇 (K)"
            >
              <ChevronUp size={16} strokeWidth={1.6} />
            </button>

            {positionLabel && (
              <span className="tnum text-[12px] text-[var(--text-muted)] px-1">
                {positionLabel}
              </span>
            )}

            <button
              onClick={onNext}
              disabled={!canGoNext}
              className="flex h-10 w-10 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-mist)] hover:text-[var(--text-ink)] disabled:opacity-30 disabled:pointer-events-none lg:h-8 lg:w-8"
              aria-label="下一篇"
              title="下一篇 (J)"
            >
              <ChevronDown size={16} strokeWidth={1.6} />
            </button>

            <button
              onClick={() => onToggleBookmark(item.id)}
              className="flex h-10 w-10 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-mist)] lg:h-8 lg:w-8"
              aria-label={isBookmarked ? '取消收藏' : '收藏'}
              aria-pressed={isBookmarked}
            >
              <Bookmark
                size={16}
                strokeWidth={1.6}
                className={
                  isBookmarked
                    ? 'fill-[var(--accent)] text-[var(--accent)]'
                    : 'text-[var(--text-muted)]'
                }
              />
            </button>

            <div className="relative">
              <button
                onClick={handleCopy}
                className="flex h-10 w-10 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-mist)] hover:text-[var(--text-ink)] lg:h-8 lg:w-8"
                aria-label={copyStatus === 'ok' ? '已复制分享链接' : '复制分享链接'}
              >
                {copyStatus === 'ok' ? (
                  <Check size={16} strokeWidth={1.6} className="text-[var(--accent)]" />
                ) : (
                  <Link2 size={16} strokeWidth={1.6} />
                )}
              </button>
              {copyStatus !== 'idle' && (
                <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--bg-mist)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">
                  {copyStatus === 'ok' ? '已复制' : '复制失败'}
                </span>
              )}
              <span className="sr-only" aria-live="polite">
                {copyStatus === 'ok' ? '已复制' : copyStatus === 'err' ? '复制失败' : ''}
              </span>
            </div>

            {hasValidSourceUrl && (
              <a
                href={item.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 w-10 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-mist)] hover:text-[var(--text-ink)] lg:h-8 lg:w-8"
                aria-label="阅读原文"
              >
                <ExternalLink size={16} strokeWidth={1.6} />
              </a>
            )}
          </div>
        </div>

        {/* Scrollable Body */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-8 sm:px-10 sm:py-10">
          <div className="read-measure mx-auto">
            {/* Meta Row */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] font-medium text-[var(--text-muted)]">
              <span
                className="cat-dot"
                style={{ backgroundColor: categoryDotColor(item.category) }}
              />
              <span>{categoryLabel(item.category)}</span>
              <span>·</span>
              <span>{item.source}</span>
              {showAuthor && (
                <>
                  <span>·</span>
                  <span>@{cleanAuthor}</span>
                </>
              )}
              <span>·</span>
              <span className="tnum">{formatFullDateTime(item.published_at || item.created_at)}</span>
            </div>

            {/* Title */}
            <h1
              className="mt-4 font-semibold text-[var(--text-ink)]"
              style={{
                fontSize: 'clamp(1.5rem, 2vw, 1.875rem)',
                lineHeight: 1.32,
                letterSpacing: '-0.02em',
                textWrap: 'balance',
              }}
            >
              {item.title}
            </h1>

            {/* Core Summary Block */}
            {item.summary && (
              <div className="mt-6 rounded-[16px] bg-[var(--bg-mist)] px-6 py-5">
                <p className="text-[15px] leading-[1.72] text-[var(--text-body)]">
                  {item.summary}
                </p>
              </div>
            )}

            {/* Key Points */}
            {item.key_points.length > 0 && (
              <div className="mt-8">
                <h2 className="text-[15px] font-semibold text-[var(--text-ink)]">
                  关键要点
                </h2>
                <ol className="mt-3 space-y-2.5">
                  {item.key_points.map((point, idx) => (
                    <li key={idx} className="flex gap-3 text-[15px] leading-[1.72] text-[var(--text-body)]">
                      <span className="tnum shrink-0 font-medium text-[var(--text-muted)]">
                        {idx + 1}.
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* AI Deep Summary / Fallback */}
            {(parsed.sections.length > 0 || parsed.paragraphs.length > 0) && (
              <div className="mt-8">
                {parsed.isFallback ? (
                  <>
                    <h2 className="text-[15px] font-semibold text-[var(--text-ink)]">
                      原文摘录
                    </h2>
                    <p className="mt-2 text-[13px] text-[var(--text-muted)]">
                      本篇暂未生成 AI 深度解读，以下为整理摘录
                    </p>
                    <div className="mt-4 space-y-4">
                      {parsed.paragraphs.map((para, idx) => (
                        <p
                          key={idx}
                          className="text-[16px] leading-[1.82] text-[var(--text-body)]"
                        >
                          {para}
                        </p>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <h2 className="text-[15px] font-semibold text-[var(--text-ink)]">
                      AI 深度解读
                    </h2>
                    {parsed.sections.length > 0 ? (
                      <div className="mt-4 space-y-5">
                        {parsed.sections.map((section, idx) => (
                          <div key={idx}>
                            <h3 className="text-[15px] font-semibold text-[var(--text-ink)]">
                              {section.heading}
                            </h3>
                            <p className="mt-1.5 text-[16px] leading-[1.82] text-[var(--text-body)]">
                              {section.body}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-4 space-y-4">
                        {parsed.paragraphs.map((para, idx) => (
                          <p
                            key={idx}
                            className="text-[16px] leading-[1.82] text-[var(--text-body)]"
                          >
                            {para}
                          </p>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Footer Attribution Bar */}
            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-6">
              <div className="text-[12.5px] text-[var(--text-muted)]">
                <span>{item.source}</span>
                <span className="mx-1.5">·</span>
                <span className="tnum">{formatFullDateTime(item.published_at || item.created_at)}</span>
              </div>
              {hasValidSourceUrl && (
                <a
                  href={item.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 py-2 text-[13px] font-medium text-[var(--accent-btn-fg)] transition-colors hover:bg-[var(--accent-hover)]"
                >
                  阅读原文
                  <ExternalLink size={14} strokeWidth={1.6} />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
