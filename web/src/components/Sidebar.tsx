import { CATEGORIES, categoryDotColor } from '../lib/constants';
import { formatFullDateTime } from '../lib/format';
import type { DataSource, SourceStat } from '../types';

interface SidebarProps {
  updatedAt: string | null;
  dataSource: DataSource;
  totalCount: number;
  filteredCount: number;
  activeCategory: string;
  onSelectCategory: (c: string) => void;
  categoryCounts: Record<string, number>;
  sourceStats: SourceStat[];
  activeSource: string;
  onSelectSource: (source: string) => void;
}

export default function Sidebar({
  updatedAt,
  dataSource,
  totalCount,
  filteredCount,
  activeCategory,
  onSelectCategory,
  categoryCounts,
  sourceStats,
  activeSource,
  onSelectSource,
}: SidebarProps) {
  return (
    <aside aria-label="简报概览与筛选" className="hidden lg:block w-[260px] shrink-0">
      <div className="sticky top-[84px] space-y-0">
        {/* Section 1: 简报概况 */}
        <div className="pb-5 mb-5 border-b border-[var(--line)]">
          <h2 className="text-[12.5px] font-semibold text-[var(--text-muted)] mb-2.5">
            简报概况
          </h2>
          {updatedAt && (
            <p className="text-[13px] text-[var(--text-secondary)] tnum mb-1">
              最近更新 {formatFullDateTime(updatedAt)}{' '}
              <span className="text-[var(--text-muted)]">(北京时间)</span>
            </p>
          )}
          <p className="text-[13px] text-[var(--text-secondary)] tnum">
            当前 {filteredCount} / 共 {totalCount} 篇
          </p>
          {dataSource === 'snapshot' && (
            <p className="text-[12px] text-[var(--text-muted)] mt-1.5">
              当前使用离线快照
            </p>
          )}
        </div>

        {/* Section 2: 分类 */}
        <div className="pb-5 mb-5 border-b border-[var(--line)]">
          <h2 className="text-[12.5px] font-semibold text-[var(--text-muted)] mb-2.5">
            分类
          </h2>
          <ul className="space-y-1">
            {CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.key;
              const count = cat.key === '' ? totalCount : (categoryCounts[cat.key] ?? 0);
              return (
                <li key={cat.key}>
                  <button
                    type="button"
                    aria-current={isActive ? 'true' : undefined}
                    className={`flex items-center gap-2 w-full px-2 py-1.5 min-h-[34px] rounded-md text-[13px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2 ${
                      isActive
                        ? 'bg-[var(--accent-soft)] text-[var(--text-ink)] font-medium'
                        : 'text-[var(--text-body)] hover:bg-[var(--bg-mist)]'
                    }`}
                    onClick={() => onSelectCategory(cat.key)}
                  >
                    {cat.key !== '' && (
                      <span
                        className="cat-dot"
                        data-cat={cat.key}
                        style={{ backgroundColor: categoryDotColor(cat.key) }}
                      />
                    )}
                    <span className="flex-1 text-left">{cat.label}</span>
                    <span className="tnum text-[var(--text-muted)]">{count}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Section 3: 信源 */}
        <div className="pb-5 mb-5 border-b border-[var(--line)]">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[12.5px] font-semibold text-[var(--text-muted)]">
              信源
            </h2>
            {activeSource && (
              <button
                type="button"
                className="text-[12px] text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors duration-150"
                onClick={() => onSelectSource('')}
              >
                清除
              </button>
            )}
          </div>
          <ul className="space-y-1">
            {sourceStats.map((stat) => {
              const isActive = activeSource === stat.source;
              return (
                <li key={stat.source}>
                  <button
                    type="button"
                    aria-current={isActive ? 'true' : undefined}
                    className={`flex items-center justify-between w-full px-2 py-1.5 min-h-[34px] rounded-md text-[13px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2 ${
                      isActive
                        ? 'bg-[var(--accent-soft)] text-[var(--text-ink)] font-medium'
                        : 'text-[var(--text-body)] hover:bg-[var(--bg-mist)]'
                    }`}
                    onClick={() => onSelectSource(isActive ? '' : stat.source)}
                  >
                    <span className="truncate">{stat.source}</span>
                    <span className="tnum text-[var(--text-muted)] ml-2">{stat.count}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Section 4: 快捷键提示 */}
        <div className="pb-4">
          <p className="text-[12px] text-[var(--text-muted)] leading-[1.6]">
            / 搜索 · J/K 切换 · Enter 打开 · Esc 关闭
          </p>
        </div>
      </div>
    </aside>
  );
}
