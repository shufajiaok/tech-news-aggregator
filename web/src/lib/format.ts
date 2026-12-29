import type { NewsItem, ParsedSummary, ParsedSummarySection, DayGroup } from '../types';
import { categoryLabel } from './constants';

export function formatRelativeTime(iso: string): string {
  const now = Date.now();
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';

  const diffMs = now - then;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 60) return '刚刚';
  if (diffMin < 60) return `${diffMin}分钟前`;
  if (diffHr < 24) return `${diffHr}小时前`;
  if (diffDay === 1) return '昨天';
  if (diffDay < 30) return `${diffDay}天前`;

  const d = new Date(iso);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

export function formatFullDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';

  const formatter = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(d);
  const get = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((p) => p.type === type)?.value ?? '';

  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}`;
}

export function getDayKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';

  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  return formatter.format(d);
}

export function formatDayGroupHeading(dayKey: string): string {
  if (dayKey === 'unknown') return '时间未知';

  const today = new Date();
  const todayKey = getDayKey(today.toISOString());

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getDayKey(yesterday.toISOString());

  const [y, m, d] = dayKey.split('-').map(Number);
  const dateLabel = `${m}月${d}日`;

  if (dayKey === todayKey) return `今天 · ${dateLabel}`;
  if (dayKey === yesterdayKey) return `昨天 · ${dateLabel}`;
  return `${y}年${m}月${d}日`;
}

const HEADING_PATTERNS = [
  '发生了什么',
  '为什么重要',
  '对行业有什么影响',
  '行业影响',
];

const FALLBACK_MARKER_RE =
  /[（(]\s*⚠️\s*AI总结未生成[^）)]*[）)]|^\s*⚠️\s*AI总结未生成.*$/m;

export function parseAiSummary(text: string): ParsedSummary {
  if (!text || text.trim() === '') {
    return { sections: [], paragraphs: [], isFallback: false };
  }

  const isFallback = FALLBACK_MARKER_RE.test(text);
  const cleaned = text.replace(FALLBACK_MARKER_RE, '').trim();

  const sections: ParsedSummarySection[] = [];

  for (const heading of HEADING_PATTERNS) {
    const regex = new RegExp(
      `^\\s*${heading}\\s*[：:]\\s*`,
      'm',
    );
    const match = cleaned.match(regex);
    if (match && match.index !== undefined) {
      const bodyStart = match.index + match[0].length;
      let bodyEnd = cleaned.length;

      for (const other of HEADING_PATTERNS) {
        if (other === heading) continue;
        const otherRegex = new RegExp(
          `^\\s*${other}\\s*[：:]`,
          'm',
        );
        const otherMatch = cleaned.substring(bodyStart).match(otherRegex);
        if (otherMatch && otherMatch.index !== undefined) {
          const candidate = bodyStart + otherMatch.index;
          if (candidate < bodyEnd) bodyEnd = candidate;
        }
      }

      const body = cleaned.substring(bodyStart, bodyEnd).trim();
      if (body) {
        sections.push({ heading, body });
      }
    }
  }

  if (!isFallback && sections.length >= 2) {
    return { sections, paragraphs: [], isFallback };
  }

  const paragraphs = cleaned
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p !== '');

  return { sections: [], paragraphs, isFallback };
}

export function matchesQuery(item: NewsItem, query: string): boolean {
  if (!query.trim()) return true;

  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const fields: string[] = [
    item.title,
    item.summary,
    item.ai_summary,
    item.source,
    categoryLabel(item.category),
    ...item.key_points,
  ];

  const searchable = fields.join(' ').toLowerCase();

  return tokens.every((token) => searchable.includes(token));
}

export function groupNewsByDay(items: NewsItem[]): DayGroup[] {
  const map = new Map<string, NewsItem[]>();

  for (const item of items) {
    const key = getDayKey(item.published_at || item.created_at) || 'unknown';
    const bucket = map.get(key);
    if (bucket) {
      bucket.push(item);
    } else {
      map.set(key, [item]);
    }
  }

  const sorted = Array.from(map.entries()).sort(([a], [b]) => {
    if (a === 'unknown') return 1;
    if (b === 'unknown') return -1;
    return b.localeCompare(a);
  });

  return sorted.map(([dayKey, dayItems]) => ({
    dayKey,
    heading: formatDayGroupHeading(dayKey),
    items: dayItems,
  }));
}
