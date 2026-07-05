## 1. 架构设计

```mermaid
graph TD
    subgraph 前端层
        A["React SPA"] --> B["书架首页"]
        A --> C["阅读器界面"]
    end

    subgraph 状态管理
        D["Zustand Store"] --> E["书籍状态"]
        D --> F["阅读状态"]
        D --> G["用户配置"]
    end

    subgraph 数据层
        H["LocalStorage"] --> I["书籍元数据"]
        H --> J["阅读进度"]
        H --> K["批注数据"]
        H --> L["计时统计"]
        H --> M["用户设置"]
    end

    subgraph 外部服务
        N["AI API"] --> O["批注交互"]
        N --> P["阅读总结"]
        N --> Q["模糊搜索"]
        N --> R["目录生成"]
    end

    A --> D
    D --> H
    C --> N
```

## 2. 技术选型

- **前端框架**：React@18 + TypeScript
- **样式方案**：Tailwind CSS@3
- **状态管理**：Zustand
- **路由**：React Router DOM v6
- **图标**：Lucide React
- **文档解析**：PDF.js（PDF）、Mammoth.js（Word）、Epub.js（EPUB）
- **AI接口**：OpenAI 兼容 API（可配置）
- **构建工具**：Vite
- **存储方案**：LocalStorage + IndexedDB（大文件存储）
- **初始化工具**：vite-init（react-ts 模板）

## 3. 路由定义

| 路由 | 页面 | 说明 |
|------|------|------|
| / | 书架首页 | 书籍展示、上传入口、阅读统计 |
| /reader/:bookId | 阅读器界面 | 全屏沉浸阅读，包含所有阅读功能 |

## 4. 数据模型

### 4.1 核心数据结构

```typescript
// 书籍
interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl: string;
  fileData: ArrayBuffer; // 原始文件数据
  fileType: 'pdf' | 'docx' | 'epub';
  totalPages: number;
  currentPage: number;
  readCount: number; // 阅读次数
  totalReadingTime: number; // 累计阅读时长（秒）
  createdAt: string;
  toc: TocItem[]; // 目录
  content: PageContent[]; // 解析后的页面内容
}

// 目录项
interface TocItem {
  id: string;
  title: string;
  page: number;
  level: number;
  children?: TocItem[];
}

// 页面内容
interface PageContent {
  page: number;
  text: string;
  html: string;
}

// 批注
interface Annotation {
  id: string;
  bookId: string;
  page: number;
  type: 'highlight' | 'page_note';
  text: string; // 选中的文本或整页感想
  note: string; // 用户批注内容
  color: string; // 高亮颜色
  aiResponse?: string; // AI回应
  createdAt: string;
}

// 阅读会话
interface ReadingSession {
  id: string;
  bookId: string;
  startTime: string;
  endTime?: string;
  duration: number; // 本次会话时长
  annotations: string[]; // 批注ID列表
  isCompleted: boolean; // 是否读完
}

// 用户设置
interface UserSettings {
  avatarUrl: string;
  backgroundUrl: string;
  readingMode: 'scroll' | 'pagination';
  theme: 'light' | 'warm' | 'dark';
  fontSize: number;
  aiApiKey?: string;
  aiApiEndpoint?: string;
}
```

### 4.2 LocalStorage 存储结构

| Key | Value | 说明 |
|-----|-------|------|
| books | Book[] | 书籍列表 |
| annotations | Annotation[] | 所有批注 |
| sessions | ReadingSession[] | 阅读会话历史 |
| settings | UserSettings | 用户设置 |
| stats | ReadingStats | 阅读统计数据 |

## 5. 组件树

```
App
├── BookshelfPage（书架首页）
│   ├── UserHeader（头像、背景、统计）
│   ├── BookGrid（书籍卡片网格）
│   │   └── BookCard（单本书卡片）
│   ├── UploadZone（文件上传区域）
│   └── SettingsModal（设置弹窗）
│
├── ReaderPage（阅读器界面）
│   ├── ReaderContent（阅读内容区）
│   │   ├── ScrollReader（滚动模式）
│   │   └── PaginationReader（翻页模式）
│   ├── BottomToolbar（底部操作栏）
│   │   ├── ModeToggle（模式切换）
│   │   ├── PageIndicator（页码显示）
│   │   ├── Timer（计时器）
│   │   └── ActionButtons（功能按钮组）
│   ├── TocSidebar（目录侧边栏）
│   ├── SearchModal（搜索弹窗）
│   ├── AnnotationPanel（批注悬浮面板）
│   │   ├── HighlightPicker（高亮颜色选择）
│   │   ├── NoteInput（批注输入）
│   │   └── AiChatBubble（AI回应气泡）
│   ├── PageJumpModal（页码跳转弹窗）
│   ├── ReadingSummary（每日总结弹窗）
│   └── BookCompleteSummary（全书总结弹窗）
```

## 6. AI 服务设计

### 6.1 API 接口定义

```typescript
// AI 服务统一接口
interface AIService {
  // 批注交互 - 倾听并引发思考
  respondToAnnotation(note: string, context: string): Promise<string>;
  
  // 每日阅读总结
  generateDailySummary(session: ReadingSession, annotations: Annotation[]): Promise<string>;
  
  // 全书完读总结
  generateBookSummary(book: Book, allAnnotations: Annotation[]): Promise<string>;
  
  // 模糊搜索定位
  fuzzySearch(query: string, bookContent: PageContent[]): Promise<SearchResult[]>;
  
  // 目录自动生成
  generateTOC(bookContent: PageContent[]): Promise<TocItem[]>;
}

interface SearchResult {
  page: number;
  excerpt: string;
  relevance: number;
}
```

### 6.2 AI Prompt 设计原则

- **批注交互**：System prompt 设定为"阅读伴侣"，倾听者角色，绝不直接回答，用提问引导思考
- **每日总结**：System prompt 设定为"阅读导师"，总结阅读成果，补充见解
- **全书总结**：System prompt 设定为"文学评论家"，深度评价阅读感悟
- **模糊搜索**：返回 JSON 格式匹配结果，包含页码和摘录
- **目录生成**：返回 JSON 格式目录结构