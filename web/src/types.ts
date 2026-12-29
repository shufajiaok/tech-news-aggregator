export type CategoryKey =
  | 'AI'
  | 'GPU'
  | 'CPU'
  | 'Foundry'
  | 'Semiconductor'
  | 'Digital';

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  key_points: string[];
  ai_summary: string;
  category: CategoryKey | string;
  source: string;
  source_url: string;
  original_author: string;
  published_at: string;
  created_at: string;
}

export interface DataPayload {
  updated_at: string | null;
  count: number;
  news: NewsItem[];
}

export interface ParsedSummarySection {
  heading: string;
  body: string;
}

export interface ParsedSummary {
  sections: ParsedSummarySection[];
  paragraphs: string[];
  isFallback?: boolean;
}

export interface CategoryMeta {
  /** 空字符串代表"全部" */
  key: string;
  label: string;
  /** 语义色点的 CSS 变量名（浅色 / 深色由 index.css 中的变量切换） */
  dotVar: string;
  light: string;
  dark: string;
}

export interface SourceStat {
  source: string;
  count: number;
}

export interface FilterState {
  category: string;
  source: string;
  query: string;
  savedOnly: boolean;
}

export interface DayGroup {
  dayKey: string;
  heading: string;
  items: NewsItem[];
}

export type DataSource = 'live' | 'snapshot';

export interface NewsFetchResult {
  payload: DataPayload;
  source: DataSource;
}

export type LoadStatus = 'loading' | 'ready' | 'error';

export type Theme = 'light' | 'dark';
