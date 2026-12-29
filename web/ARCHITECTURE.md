# TechPulse 前端重写架构设计（ARCHITECTURE.md）

## 1. 技术栈
- **Vite 6** + **React 19** + **TypeScript** + **Tailwind CSS v4**（`@tailwindcss/vite`）
- **图标**：`lucide-react`（唯一图标库，禁止 emoji）
- **部署目标**：Cloudflare Pages（纯静态构建输出 `dist/`）
- **RAM 友好原则**：零多余重量级依赖（不装 Redux / Framer Motion / AntD / UI 组件库 / 图表库），纯原生 CSS 动效 + React Hooks。

## 2. 目录结构
```text
tech-news-aggregator-web/
├── index.html                  # 中文 lang="zh-CN"，预加载主题防闪烁脚本，干净标题
├── package.json
├── vite.config.ts
├── tsconfig.json
├── DESIGN.md
├── ARCHITECTURE.md
├── public/
│   └── data.json               # 从仓库裁剪 full_content 后的静态兜底快照
└── src/
    ├── main.tsx
    ├── index.css               # Tailwind v4 @import + DESIGN.md CSS Variables + 基础排版与动效
    ├── types.ts                # NewsItem, CategoryKey, SourceStat, ParsedAiSummary 等
    ├── lib/
    │   ├── constants.ts        # SUPABASE_URL/KEY、分类定义与点缀色映射
    │   ├── api.ts              # Supabase REST 显式字段查询 + data.json 自动回退
    │   ├── format.ts           # 时间格式化、日期分组、3段式 ai_summary 解析器、关键词匹配
    │   └── storage.ts          # localStorage 读写：theme、readIds、bookmarkIds
    ├── hooks/
    │   ├── useTheme.ts         # 浅色优先 + 深色切换 + data-theme 同步
    │   └── useNews.ts          # 数据加载（优先 Supabase，失败/超时自动回退 data.json）、筛选、搜索、URL 同步
    ├── components/
    │   ├── Header.tsx          # 吸顶顶栏（Masthead + 分类导航 + 搜索/收藏/主题）
    │   ├── LeadStory.tsx       # 焦点头条（雾灰大圆角，无重边框）
    │   ├── NewsRow.tsx         # 单条新闻纯排版行（1px 细线分隔，无卡片套娃）
    │   ├── NewsList.tsx        # 按日期分组的时间线列表 + 加载更多
    │   ├── Sidebar.tsx         # 桌面右栏（更新概况、分类计数、来源筛选、快捷键）
    │   ├── ReaderDrawer.tsx    # 右侧滑出 / 移动端全屏阅读器（3段式 AI 解读）
    │   └── States.tsx          # 骨架屏、空态、错误态
    └── App.tsx                 # 状态协调、键盘快捷键（/、j/k、Esc）、布局组合
```

## 3. 数据契约（严格匹配真实 Supabase / `data.json`）

```ts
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
```

### API 查询与回退策略（关键优化）
- **绝不使用 `select=*`**，剔除巨大的脏字段 `full_content`：
  ```
  GET https://spzerhlpmzsvzwbhrdmz.supabase.co/rest/v1/tech_news
    ?select=id,title,summary,key_points,ai_summary,category,source,source_url,original_author,published_at,created_at
    &order=published_at.desc
    &limit=300
  ```
- Headers：`apikey: sb_publishable_j9UNOuDWNeJrG9cCAZp2IQ_vryI02cy` 和 `Authorization: Bearer sb_publishable_j9UNOuDWNeJrG9cCAZp2IQ_vryI02cy`。
- **超时 6000ms**：一次性拉取最近 300 条（剔除 `full_content` 后体积很小），带来秒开搜索、分类计数、来源筛选、零延迟打开阅读抽屉！
- **自动回退**：若 Supabase 请求失败或超时（如离线/网络波动），自动 `fetch('/data.json')` 并设置 `dataSource: 'snapshot'`（在侧栏和页脚温和标注“离线快照”及快照时间，不弹窗打扰）。
- **容错规范化**：确保 `key_points` 始终规范为 `string[]`（若某条异常为 null 或字符串也能安全转换）。

## 4. 三段式 `ai_summary` 解析器规范（`src/lib/format.ts`）
`data.json` 中 227/300 条采用以下固定中文段落前缀：
- `发生了什么：`（或 `发生了什么:`）
- `为什么重要：`（或 `为什么重要:`）
- `对行业有什么影响：`（或 `行业影响：`）

解析器按这些标题（允许行首空白或 `\n` 分隔）提取 `{ heading: string; body: string }[]`。
- 若成功识别 ≥ 2 段，按结构化 3 段式排版渲染；
- 否则按 `\n\n` 切分成普通自然段渲染（`sections: []`, `paragraphs: string[]`）。

## 5. 交互与状态同步
- **URL 查询参数同步**（`history.replaceState`）：
  - `cat`：当前分类（空表示全部）
  - `source`：当前来源筛选
  - `q`：搜索关键词
  - `saved=1`：仅看收藏
  - `article`：当前打开抽屉的文章 ID
- **键盘快捷键**（输入框聚焦时不触发）：
  - `/`：展开并聚焦搜索框
  - `Escape`：依次关闭阅读抽屉 → 清空/收起搜索框
  - `j` / `ArrowDown`（抽屉打开时）：下一篇
  - `k` / `ArrowUp`（抽屉打开时）：上一篇
- **已读 / 收藏**：持久化在 `localStorage`：
  - `techpulse:theme`（`'light' | 'dark'`，默认 `'light'`）
  - `techpulse:read`（最多保留最近 500 个 ID）
  - `techpulse:bookmarks`（文章 ID 数组）
- **分类显示顺序与中文名**：
  - `''` → `全部`
  - `'AI'` → `AI`
  - `'GPU'` → `GPU`
  - `'CPU'` → `CPU`
  - `'Foundry'` → `代工`
  - `'Semiconductor'` → `半导体`
  - `'Digital'` → `数码`
