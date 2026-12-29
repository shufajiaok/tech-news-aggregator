import {
  SUPABASE_URL,
  SUPABASE_KEY,
  SUPABASE_TABLE,
  SUPABASE_SELECT_COLUMNS,
  SUPABASE_LIMIT,
  FETCH_TIMEOUT_MS,
  SNAPSHOT_PATH,
} from './constants';
import type { DataPayload, DataSource, NewsFetchResult, NewsItem } from '../types';

function cleanHtmlText(value: string, preserveNewlines = false): string {
  let s = value;

  // Decode common HTML entities (up to 2 passes for double-escaped sequences)
  for (let pass = 0; pass < 2; pass++) {
    s = s
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#0*39;/g, "'")
      .replace(/&#x0*27;/gi, "'")
      .replace(/&nbsp;/g, ' ')
      .replace(/&mdash;/g, '\u2014')
      .replace(/&ndash;/g, '\u2013')
      .replace(/&hellip;/g, '\u2026')
      .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
      .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
      .replace(/&amp;/g, '&');
  }

  // Strip leaked HTML tags
  s = s.replace(/<\/?[a-zA-Z][^>]*>/g, ' ');

  // Collapse repeated spaces/tabs
  if (preserveNewlines) {
    s = s.replace(/[ \t]+/g, ' ');
  } else {
    s = s.replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, ' ');
  }

  return s.trim();
}

function normalizeKeyPoints(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .filter((v): v is string => typeof v === 'string' && v.trim() !== '')
      .map((s) => cleanHtmlText(s))
      .filter((s) => s !== '');
  }
  if (typeof raw === 'string' && raw.trim() !== '') {
    return raw
      .split(/\n/)
      .map((s) => cleanHtmlText(s))
      .filter((s) => s !== '');
  }
  return [];
}

function normalizeRow(row: Record<string, unknown>): NewsItem {
  const rawUrl = String(row.source_url ?? '');
  const sourceUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : '';

  return {
    id: String(row.id ?? ''),
    title: cleanHtmlText(String(row.title ?? '')),
    summary: cleanHtmlText(String(row.summary ?? '')),
    key_points: normalizeKeyPoints(row.key_points),
    ai_summary: cleanHtmlText(String(row.ai_summary ?? ''), true),
    category: String(row.category ?? ''),
    source: cleanHtmlText(String(row.source ?? '')),
    source_url: sourceUrl,
    original_author: cleanHtmlText(String(row.original_author ?? '')),
    published_at: String(row.published_at ?? ''),
    created_at: String(row.created_at ?? ''),
  };
}

function normalizePayload(raw: Record<string, unknown>): DataPayload {
  const news: NewsItem[] = Array.isArray(raw.news)
    ? (raw.news as Record<string, unknown>[])
        .map(normalizeRow)
        .filter((item) => item.title !== '')
    : [];

  const updatedAt =
    (typeof raw.updated_at === 'string' && raw.updated_at) ||
    news.reduce<string>((newest, item) => {
      const ts = item.published_at || item.created_at;
      return ts > newest ? ts : newest;
    }, '');

  return {
    updated_at: updatedAt || null,
    count: typeof raw.count === 'number' ? raw.count : news.length,
    news,
  };
}

async function fetchFromSupabase(): Promise<DataPayload> {
  const url =
    `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}` +
    `?select=${SUPABASE_SELECT_COLUMNS}` +
    `&order=published_at.desc` +
    `&limit=${SUPABASE_LIMIT}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
    });

    if (!res.ok) throw new Error(`Supabase responded ${res.status}`);

    const rows: unknown = await res.json();
    if (!Array.isArray(rows)) throw new Error('Unexpected response shape');

    const news = (rows as Record<string, unknown>[])
      .map(normalizeRow)
      .filter((item) => item.title !== '');
    const updatedAt = news.reduce<string>((newest, item) => {
      const ts = item.published_at || item.created_at;
      return ts > newest ? ts : newest;
    }, '');

    return {
      updated_at: updatedAt || null,
      count: news.length,
      news,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchSnapshot(): Promise<DataPayload> {
  const res = await fetch(SNAPSHOT_PATH);
  if (!res.ok) throw new Error(`Snapshot fetch failed: ${res.status}`);
  const raw = (await res.json()) as Record<string, unknown>;
  return normalizePayload(raw);
}

export async function fetchNewsData(): Promise<NewsFetchResult> {
  try {
    const payload = await fetchFromSupabase();
    return { payload, source: 'live' as DataSource };
  } catch {
    const payload = await fetchSnapshot();
    return { payload, source: 'snapshot' as DataSource };
  }
}
