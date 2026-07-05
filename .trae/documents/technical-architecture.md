## 1. 架构设计

```mermaid
graph TD
    A["前端 React + TypeScript"] --> B["状态管理 Zustand"]
    A --> C["路由 React Router"]
    A --> D["UI 框架 Tailwind CSS"]
    A --> E["图标库 Lucide React"]
    A --> F["文档解析"]
    F --> F1["PDF.js (PDF解析)"]
    F --> F2["mammoth (Word解析)"]
    F --> F3["epub.js (EPUB解析)"]
    A --> G["AI交互模块 (模拟)"]
    A --> H["本地存储 localStorage"]
    H --> H1["图书数据"]
    H --> H2["阅读进度"]
    H --> H3["批注数据"]
    H --> H4["用户设置"]
```

## 2. 技术描述

- **前端**：React@18 + TypeScript + Vite
- **状态管理**：Zustand
- **路由**：react-router-dom@6
- **样式**：Tailwind CSS@3
- **图标**：lucide-react
- **文档解析**：
  - PDF: pdfjs-dist
  - Word: mammoth
  - EPUB: epubjs
- **数据存储**：localStorage（前端本地存储模拟）
- **AI交互**：前端模拟AI响应（预置响应模板 + 随机引导性提问）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 首页 - 书架、用户信息、上传入口、数据统计 |
| `/reader/:bookId` | 阅读界面 - 全屏阅读、批注、AI交互 |

## 4. 数据模型

### 4.1 数据模型定义

```mermaid
erDiagram
    USER {
        string id
        string name
        string avatar
        string background
        number totalReadTime
        number booksReadCount
    }
    BOOK {
        string id
        string title
        string author
        string format
        string fileData
        number totalPages
        number currentPage
        number readCount
        number totalReadTime
        string coverImage
        boolean hasGeneratedToc
        datetime lastReadAt
    }
    ANNOTATION {
        string id
        string bookId
        string type
        number page
        string text
        string content
        string aiResponse
        datetime createdAt
    }
    CHAPTER {
        string id
        string bookId
        string title
        number startPage
        number level
    }
    READING_SESSION {
        string id
        string bookId
        number startTime
        number endTime
        number duration
        string date
    }
```

### 4.2 状态管理结构

- **userStore**: 用户信息、头像、背景、阅读统计
- **bookStore**: 图书列表、当前图书、上传功能
- **readerStore**: 阅读状态、页码、阅读模式、计时
- **annotationStore**: 批注数据、AI交互记录
- **uiStore**: UI状态、侧边栏、对话框等

## 5. 核心模块说明

### 5.1 文档解析模块
- 统一的文档解析接口，支持多格式
- 解析后转换为统一的内部格式用于渲染
- 支持文本提取用于AI搜索和目录生成

### 5.2 阅读引擎模块
- 上下滚动模式：虚拟滚动 + 流式布局
- 左右翻页模式：分页渲染 + 翻页动画
- 文本选择与高亮渲染

### 5.3 批注系统模块
- 单句高亮：选区捕获 + 高亮层渲染
- 整页感想：页面关联的笔记系统
- 悬浮批注栏：可拖拽定位

### 5.4 AI交互模块（前端模拟）
- 倾听式回应：对批注的共情性回复
- 引导性提问：基于批注内容引发深度思考
- 阅读总结：汇总当日/全书批注数据
- 模糊搜索：关键词匹配 + 智能定位
- 目录生成：标题识别 + 层级结构构建

### 5.5 计时系统模块
- 精确计时：秒级统计
- 暂停/继续：页面可见性变化自动处理
- 数据持久化：localStorage 保存累计数据
