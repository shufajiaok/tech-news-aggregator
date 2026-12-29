import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type {
  NewsItem,
  FilterState,
  SourceStat,
  DayGroup,
  DataSource,
  LoadStatus,
} from '../types';
import { fetchNewsData } from '../lib/api';
import { PAGE_SIZE, PAGE_STEP } from '../lib/constants';
import { matchesQuery, groupNewsByDay } from '../lib/format';
import {
  loadReadIds,
  saveReadIds,
  loadBookmarkIds,
  saveBookmarkIds,
} from '../lib/storage';

function readUrlParams(): FilterState & { articleId: string | null } {
  const params = new URLSearchParams(window.location.search);
  return {
    category: params.get('cat') ?? '',
    source: params.get('source') ?? '',
    query: params.get('q') ?? '',
    savedOnly: params.get('saved') === '1',
    articleId: params.get('article'),
  };
}

function buildQueryString(
  filters: FilterState,
  articleId: string | null,
): string {
  const params = new URLSearchParams();
  if (filters.category) params.set('cat', filters.category);
  if (filters.source) params.set('source', filters.source);
  if (filters.query.trim()) params.set('q', filters.query.trim());
  if (filters.savedOnly) params.set('saved', '1');
  if (articleId) params.set('article', articleId);
  return params.toString();
}

function syncUrl(
  filters: FilterState,
  articleId: string | null,
): void {
  const qs = buildQueryString(filters, articleId);
  const url = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState(null, '', url);
}

function pushUrl(
  filters: FilterState,
  articleId: string | null,
): void {
  const qs = buildQueryString(filters, articleId);
  const url = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.pushState(null, '', url);
}

export function useNews() {
  /* ── data ── */
  const [items, setItems] = useState<NewsItem[]>([]);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [dataSource, setDataSource] = useState<DataSource>('live');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  /* ── hydrate from URL ── */
  const initial = useRef(readUrlParams());

  /* ── filters ── */
  const [category, setCategory] = useState(initial.current.category);
  const [source, setSource] = useState(initial.current.source);
  const [query, setQuery] = useState(initial.current.query);
  const [savedOnly, setSavedOnly] = useState(initial.current.savedOnly);

  /* ── pagination ── */
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  /* ── read / bookmark ── */
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set(loadReadIds()));
  const [bookmarkIds, setBookmarkIds] = useState<Set<string>>(() => new Set(loadBookmarkIds()));

  /* ── selected article ── */
  const [selectedId, setSelectedId] = useState<string | null>(initial.current.articleId);

  /* ── missing article notice ── */
  const [missingArticleNotice, setMissingArticleNotice] = useState(false);

  const dismissMissingArticleNotice = useCallback(() => {
    setMissingArticleNotice(false);
  }, []);

  /* ── request sequence guard ── */
  const requestIdRef = useRef(0);

  /* ── fetch ── */
  const load = useCallback(() => {
    const thisRequestId = ++requestIdRef.current;
    setStatus('loading');
    fetchNewsData()
      .then(({ payload, source: src }) => {
        if (thisRequestId !== requestIdRef.current) return;
        setItems(payload.news);
        setDataSource(src);
        setUpdatedAt(payload.updated_at);
        setStatus('ready');
      })
      .catch(() => {
        if (thisRequestId !== requestIdRef.current) return;
        setStatus('error');
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /* ── markAsRead ── */
  const markAsRead = useCallback((id: string) => {
    setReadIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      saveReadIds(Array.from(next));
      return next;
    });
  }, []);

  /* ── toggleBookmark ── */
  const toggleBookmark = useCallback((id: string) => {
    setBookmarkIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      saveBookmarkIds(Array.from(next));
      return next;
    });
  }, []);

  /* ── resetFilters ── */
  const resetFilters = useCallback(() => {
    setCategory('');
    setSource('');
    setQuery('');
    setSavedOnly(false);
  }, []);

  /* ── selectArticle ── */
  const selectArticle = useCallback(
    (id: string | null) => {
      setSelectedId(id);
      if (id) markAsRead(id);
    },
    [markAsRead],
  );

  /* ── URL sync: pushState on selectedId change, replaceState on filter change ── */
  const prevSelectedIdRef = useRef<string | null>(initial.current.articleId);
  const prevFiltersRef = useRef<FilterState>({
    category: initial.current.category,
    source: initial.current.source,
    query: initial.current.query,
    savedOnly: initial.current.savedOnly,
  });

  useEffect(() => {
    const filters: FilterState = { category, source, query, savedOnly };
    const prevFilters = prevFiltersRef.current;
    const prevSelectedId = prevSelectedIdRef.current;

    const selectedIdChanged = selectedId !== prevSelectedId;
    const filtersChanged =
      filters.category !== prevFilters.category ||
      filters.source !== prevFilters.source ||
      filters.query !== prevFilters.query ||
      filters.savedOnly !== prevFilters.savedOnly;

    if (selectedIdChanged) {
      pushUrl(filters, selectedId);
    } else if (filtersChanged) {
      syncUrl(filters, selectedId);
    }

    prevSelectedIdRef.current = selectedId;
    prevFiltersRef.current = filters;
  }, [category, source, query, savedOnly, selectedId]);

  /* ── popstate listener: sync selectedId from URL ── */
  useEffect(() => {
    const handlePopState = (): void => {
      const params = readUrlParams();
      setSelectedId(params.articleId);
      setCategory(params.category);
      setSource(params.source);
      setQuery(params.query);
      setSavedOnly(params.savedOnly);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  /* ── reset pagination on filter change ── */
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [category, source, query, savedOnly]);

  /* ── stale/missing article handling ── */
  useEffect(() => {
    if (status !== 'ready' || !selectedId) return;
    const found = items.some((item) => item.id === selectedId);
    if (!found) {
      setSelectedId(null);
      const filters: FilterState = { category, source, query, savedOnly };
      syncUrl(filters, null);
      setMissingArticleNotice(true);
    }
  }, [status, selectedId, items, category, source, query, savedOnly]);

  /* ── loadMore ── */
  const loadMore = useCallback(() => {
    setVisibleCount((c) => c + PAGE_STEP);
  }, []);

  /* ── derived: filteredItems ── */
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (category && item.category !== category) return false;
      if (source && item.source !== source) return false;
      if (savedOnly && !bookmarkIds.has(item.id)) return false;
      if (!matchesQuery(item, query)) return false;
      return true;
    });
  }, [items, category, source, query, savedOnly, bookmarkIds]);

  /* ── derived: showLead / leadStory / streamItems ── */
  const showLead = useMemo(
    () =>
      !category &&
      !source &&
      !query.trim() &&
      !savedOnly &&
      filteredItems.length > 0,
    [category, source, query, savedOnly, filteredItems.length],
  );

  const leadStory: NewsItem | null = showLead ? filteredItems[0] ?? null : null;

  const streamItems = useMemo(() => {
    if (showLead) return filteredItems.slice(1);
    return filteredItems;
  }, [showLead, filteredItems]);

  /* ── derived: visibleStreamItems ── */
  const visibleStreamItems = useMemo(
    () => streamItems.slice(0, visibleCount),
    [streamItems, visibleCount],
  );

  /* ── derived: dayGroups ── */
  const dayGroups: DayGroup[] = useMemo(
    () => groupNewsByDay(visibleStreamItems),
    [visibleStreamItems],
  );

  /* ── derived: hasMore ── */
  const hasMore = visibleCount < streamItems.length;

  /* ── derived: categoryCounts ── */
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of items) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [items]);

  /* ── derived: sourceStats ── */
  const sourceStats: SourceStat[] = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of items) {
      counts[item.source] = (counts[item.source] ?? 0) + 1;
    }
    return Object.entries(counts)
      .map(([src, count]) => ({ source: src, count }))
      .sort((a, b) => b.count - a.count);
  }, [items]);

  /* ── derived: navigation (selectedIndex on filteredItems for prev/next) ── */
  const selectedIndex = useMemo(() => {
    if (!selectedId) return -1;
    return filteredItems.findIndex((item) => item.id === selectedId);
  }, [selectedId, filteredItems]);

  /* ── selectedItem resolved from items (NOT filteredItems) ── */
  const selectedItem: NewsItem | null = useMemo(() => {
    if (!selectedId) return null;
    return items.find((item) => item.id === selectedId) ?? null;
  }, [selectedId, items]);

  const canGoPrev = selectedIndex > 0;
  const canGoNext = selectedIndex >= 0 && selectedIndex < filteredItems.length - 1;

  const goPrev = useCallback(() => {
    if (selectedIndex > 0) {
      const prev = filteredItems[selectedIndex - 1];
      if (prev) selectArticle(prev.id);
    }
  }, [selectedIndex, filteredItems, selectArticle]);

  const goNext = useCallback(() => {
    if (selectedIndex >= 0 && selectedIndex < filteredItems.length - 1) {
      const next = filteredItems[selectedIndex + 1];
      if (next) selectArticle(next.id);
    }
  }, [selectedIndex, filteredItems, selectArticle]);

  /* ── derived: totalCount ── */
  const totalCount = items.length;

  return {
    /* data */
    items,
    status,
    retry: load,
    dataSource,
    updatedAt,
    totalCount,

    /* filters */
    category,
    setCategory,
    source,
    setSource,
    query,
    setQuery,
    savedOnly,
    setSavedOnly,
    resetFilters,

    /* pagination */
    loadMore,
    hasMore,

    /* read / bookmark */
    readIds,
    markAsRead,
    bookmarkIds,
    toggleBookmark,

    /* derived */
    filteredItems,
    showLead,
    leadStory,
    streamItems,
    visibleStreamItems,
    dayGroups,
    categoryCounts,
    sourceStats,

    /* article selection */
    selectedId,
    selectArticle,
    selectedItem,
    selectedIndex,
    canGoPrev,
    canGoNext,
    goPrev,
    goNext,

    /* missing article notice */
    missingArticleNotice,
    dismissMissingArticleNotice,
  };
}
