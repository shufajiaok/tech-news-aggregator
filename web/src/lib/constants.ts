import type { CategoryMeta } from '../types';

export const SUPABASE_URL = 'https://spzerhlpmzsvzwbhrdmz.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_j9UNOuDWNeJrG9cCAZp2IQ_vryI02cy';
export const SUPABASE_TABLE = 'tech_news';

/** 显式字段查询：绝不使用 select=*，剔除脏字段 full_content */
export const SUPABASE_SELECT_COLUMNS = [
  'id',
  'title',
  'summary',
  'key_points',
  'ai_summary',
  'category',
  'source',
  'source_url',
  'original_author',
  'published_at',
  'created_at',
].join(',');

export const SUPABASE_LIMIT = 300;
export const FETCH_TIMEOUT_MS = 3500;
export const SNAPSHOT_PATH = '/data.json';

export const PAGE_SIZE = 24;
export const PAGE_STEP = 24;
export const MAX_READ_IDS = 500;

export const CATEGORY_KEYS = [
  'AI',
  'GPU',
  'CPU',
  'Foundry',
  'Semiconductor',
  'Digital',
] as const;

/** 分类导航顺序：全部 / AI / GPU / CPU / 代工 / 半导体 / 数码 */
export const CATEGORIES: CategoryMeta[] = [
  { key: '', label: '全部', dotVar: '--accent', light: '#0071E3', dark: '#2997FF' },
  { key: 'AI', label: 'AI', dotVar: '--cat-ai', light: '#0071E3', dark: '#2997FF' },
  { key: 'GPU', label: 'GPU', dotVar: '--cat-gpu', light: '#0D9488', dark: '#2DD4BF' },
  { key: 'CPU', label: 'CPU', dotVar: '--cat-cpu', light: '#C2410C', dark: '#FB923C' },
  { key: 'Foundry', label: '代工', dotVar: '--cat-foundry', light: '#8C5A3C', dark: '#D69F7E' },
  { key: 'Semiconductor', label: '半导体', dotVar: '--cat-semiconductor', light: '#047857', dark: '#34D399' },
  { key: 'Digital', label: '数码', dotVar: '--cat-digital', light: '#6E6E73', dark: '#A1A1A6' },
];

export function findCategoryMeta(key: string): CategoryMeta | undefined {
  return CATEGORIES.find((meta) => meta.key === key);
}

export function categoryLabel(key: string): string {
  const meta = findCategoryMeta(key);
  if (meta) return meta.label;
  return key.trim() === '' ? '全部' : key;
}

export function categoryDotColor(key: string): string {
  const meta = findCategoryMeta(key);
  return meta ? `var(${meta.dotVar})` : 'var(--text-muted)';
}

export function isKnownCategory(key: string): boolean {
  return CATEGORIES.some((meta) => meta.key === key);
}
