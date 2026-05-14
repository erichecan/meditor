# 产品需求说明文档
**Markdown Pro — Chrome 浏览器扩展**
PRD v1.1（基于 v1.0 更新）

---

## 1. 产品概述

### 1.1 背景与问题

在日常工作中，用户常从 AI 工具（如 ChatGPT、Claude、Gemini 等）复制 Markdown 格式的内容。然而，将这些内容粘贴至 Word、记事本或其他富文本编辑器时，Markdown 语法符号（如 `#`、`*`、`-` 等）会以纯文本的形式呈现，无法自动渲染为对应的格式，严重影响内容的可读性与专业性。

此外，AI 生成的内容往往带有明显的语言模式特征（如"综上所述"、"值得注意的是"、"As an AI language model"等），在正式文档场景中显得生硬，需要人工识别并清理。

### 1.2 产品定位

Markdown Pro 是一款 Chrome 浏览器扩展，提供即开即用的 Markdown 实时渲染与编辑环境。用户将 Markdown 文本粘贴进扩展后，可立即看到格式化后的视觉效果，并可通过内置 AI 痕迹检测功能清理内容，最终导出为 PDF、HTML 或 Markdown 文件。

### 1.3 目标用户

- 经常使用 AI 工具生成报告、文档、总结的知识工作者
- 需要将 AI 输出内容整理为可分享文档的职场人士
- 写作者、开发者、产品经理等有 Markdown 使用习惯的用户

### 1.4 核心价值主张

- **零配置**：安装即用，无需本地服务器或额外工具
- **即时渲染**：粘贴 Markdown 即时看到格式化效果（Vditor IR 模式）
- **AI 净化**：自动检测并清除 AI 语言特征，提升文档专业度
- **多样输出**：支持 PDF 导出、HTML 复制、Markdown 下载
- **持久存储**：多文档管理，自动保存，随时续写
- **隐私安全**：完全本地运行，不上传任何用户数据

---

## 2. 功能需求

### 2.1 核心功能（MVP）

#### 2.1.1 Markdown 实时渲染编辑器

采用 **Vditor** 编辑器（IR 即时渲染模式），用户输入 Markdown 语法后光标离开即实时渲染，支持以下语法元素：

- 标题（H1–H6）
- 加粗、斜体、删除线
- 无序列表、有序列表（支持多级嵌套）
- 代码行内格式与代码块（含语法高亮，180+ 编程语言）
- 引用块（blockquote）
- 表格
- 分割线
- 超链接与图片

Vditor 提供中文界面、快捷键支持、工具栏操作，适合中文用户使用习惯。

#### 2.1.2 视图切换

工具栏提供三种视图模式，适应不同使用场景：

- **分屏模式**（默认）：左右并列显示编辑与预览
- **纯编辑模式**：全屏显示源码编辑区
- **纯预览模式**：全屏显示渲染结果

通过 Vditor 内置模式切换实现（`ir` / `sv` / `wysiwyg`）。

#### 2.1.3 PDF 导出

用户点击「导出 PDF」按钮后，调用浏览器原生打印功能（`window.print()`），通过 CSS `@media print` 媒体查询隐藏工具栏，仅输出渲染后的内容，用户选择「另存为 PDF」完成导出。

#### 2.1.4 HTML 复制

用户点击「复制 HTML」按钮后，将渲染区的 `innerHTML` 写入系统剪贴板。用户可将该富文本内容粘贴至 Word、Notion、邮件等支持富文本的应用中，保留格式。

#### 2.1.5 Markdown 下载

用户点击「下载 Markdown」按钮后，将编辑器中的原始 Markdown 文本以 `.md` 文件格式下载至本地。

---

### 2.2 文档存储（MVP）

#### 2.2.1 多文档管理

基于 `chrome.storage.local` 实现本地多文档存储：

- 创建新文档（自动生成唯一 ID：时间戳 + 随机后缀）
- 保存 / 加载文档
- 文档列表（按修改时间倒序排列）
- 删除文档

#### 2.2.2 自动保存

编辑器内容变更后，5 秒防抖触发自动保存，无需用户手动操作。状态栏显示保存状态（「已保存」/ 「正在保存…」）。

#### 2.2.3 文档标题

编辑器顶栏提供文档标题输入框，标题随文档一同保存。默认标题为「未命名文档」。

#### 2.2.4 最近文档（Popup）

扩展 Popup 页面展示最近修改的 5 篇文档，点击可直接在编辑器中打开。

---

### 2.3 AI 痕迹检测（MVP）

#### 2.3.1 自动扫描

编辑器内容变更时，自动运行防抖扫描（300ms），识别内容中的 AI 生成特征短语，结果在侧边栏实时更新，顶栏 Badge 显示检测数量。

#### 2.3.2 严重程度分级

| 级别 | 说明 | 示例 |
|------|------|------|
| 高   | 明确的 AI 自我声明 | "作为一个AI"、"As an AI language model" |
| 中   | 常见 AI 话语模式 | "综上所述"、"值得注意的是"、"In conclusion" |
| 低   | AI 偏好词汇 | "不可或缺"、"delve"、"leverage" |

#### 2.3.3 清理操作

- 单条删除：点击单条结果的删除按钮，仅移除该短语
- 批量清理：一键清除所有高/中严重程度条目
- 清理后自动重新扫描，更新结果

#### 2.3.4 规则库

- 中文规则：约 30 条（高/中/低各级别）
- 英文规则：约 20 条（高/中/低各级别）
- 规则存储于 `js/ai-rules.js`，可独立维护扩展

---

### 2.4 进阶功能（V2 迭代）

- 分屏拖拽调整比例
- 右键菜单集成（contextMenus）：选中网页文本后直接在扩展中打开编辑
- 剪贴板自动检测：Popup 打开时检测剪贴板是否含 Markdown，提示一键导入

---

## 3. 技术架构

### 3.1 扩展类型与入口

本扩展基于 **Chrome Manifest V3** 规范开发，采用独立标签页（`chrome.tabs.create`）作为主界面，Popup 作为快捷入口。

- **`popup.html` + `popup.js`**：扩展弹窗，剪贴板检测、最近文档列表、新建/打开编辑器
- **`editor.html` + `js/editor.js`**：主编辑器界面，集成 Vditor、AI 检测侧边栏、导出功能

### 3.2 文件结构

```
meditor/
├── manifest.json
├── popup.html / popup.js
├── editor.html
├── js/
│   ├── editor.js        # 主编辑器逻辑
│   ├── storage.js       # chrome.storage.local 封装
│   ├── ai-cleaner.js    # AI 痕迹检测引擎
│   ├── ai-rules.js      # 规则数据库
│   └── export.js        # PDF / HTML / Markdown 导出
├── css/
├── lib/
│   └── vditor/dist/     # Vditor 本地打包
├── icons/
└── _locales/zh_CN/
```

### 3.3 核心依赖

| 库 | 版本 | 用途 |
|----|------|------|
| Vditor | 3.x | Markdown 编辑器（IR 模式），含 highlight.js |
| github-markdown-css | — | Vditor content-theme，与 GitHub 一致的渲染样式 |

所有第三方库本地打包至 `lib/` 目录，无需网络请求，符合 Manifest V3 CSP 要求。

### 3.4 关键权限声明（manifest.json）

```json
"permissions": ["storage", "activeTab", "clipboardWrite"]
```

- `storage`：多文档本地持久化
- `activeTab`：获取当前标签页信息
- `clipboardWrite`：HTML 复制功能（写入富文本到剪贴板）

---

## 4. 界面设计规范

### 4.1 整体布局

编辑器采用全屏独立标签页形式，顶部为工具栏，下方为主体面板（编辑器 + 可折叠 AI 侧边栏），底部为状态栏。

### 4.2 工具栏元素（从左至右）

- 扩展 Logo + 产品名称
- 文档标题输入框
- AI 检测 Badge（显示问题数量）
- 主题切换按钮（深色/浅色）
- 导出下拉菜单（PDF / 复制 HTML / 下载 Markdown）

### 4.3 编辑区（Vditor）

- 字体：等宽字体（JetBrains Mono / monospace），字号 13px，行高 1.65
- IR 模式：Markdown 语法即时渲染，光标停留时显示原始语法
- Tab 键：插入两个空格

### 4.4 预览区

- 样式：Vditor content-theme（github light/dark），字号 15px，行高 1.7
- 代码块：带圆角背景，语法高亮
- 超链接：蓝色下划线，点击在新标签页打开
- 图片：最大宽度 100%，自适应

### 4.5 响应式适配（V2）

- 宽度 < 768px：自动切换为单栏模式，隐藏编辑区，仅显示预览
- 宽度 ≥ 768px：默认分屏模式

### 4.6 主题

- 浅色模式（默认）
- 深色模式
- 主题选择存储于 `localStorage`，下次打开保持

---

## 5. 用户体验设计

### 5.1 核心用户流程

1. 用户在 AI 对话界面（ChatGPT / Claude 等）复制 Markdown 格式回复
2. 点击 Chrome 工具栏中的 Markdown Pro 图标，Popup 检测到剪贴板含 Markdown 内容
3. 点击「粘贴并打开」，编辑器自动填入内容
4. Vditor IR 模式实时渲染，AI 检测侧边栏自动扫描
5. 根据 AI 检测结果，一键清理或逐条处理
6. 内容自动保存，编辑完成后导出 PDF / 复制 HTML / 下载 Markdown

### 5.2 空状态引导

编辑区为空时，显示占位提示文字：「在此处粘贴 Markdown 内容（Ctrl+V），右侧实时预览渲染结果。」

### 5.3 操作反馈

- 复制 HTML 成功后：右下角显示「已复制 HTML」Toast 提示，2 秒后自动消失
- 导出 PDF：调用系统打印对话框
- 自动保存：状态栏显示「已保存」

---

## 6. 非功能性需求

### 6.1 性能

- 渲染延迟：输入后 100ms 内完成 Markdown 解析与 DOM 更新（防抖处理）
- AI 扫描延迟：内容变更后 300ms 防抖触发
- 大文件支持：10,000 字以内内容渲染流畅，无明显卡顿
- 扩展包体积：< 500KB（所有资源本地打包）

### 6.2 安全与隐私

- 所有处理完全在本地浏览器内完成，不发送任何网络请求
- 不收集用户数据，不需要用户登录
- 遵守 Chrome Web Store 开发者政策
- CSP：仅允许加载本地资源

### 6.3 兼容性

- Chrome 版本：支持 Chrome 88 及以上（Manifest V3 最低要求）
- 操作系统：Windows、macOS、Linux、ChromeOS
- 不支持其他浏览器（Firefox、Edge 等）的扩展格式

---

## 7. 遗留功能 Gap（待实现）

| 功能 | PRD 位置 | 当前状态 |
|------|----------|----------|
| 分屏拖拽调整比例 | §4.1 | 未实现（V2） |
| 右键菜单（contextMenus） | §3.4 | 未实现（V2） |
| 空状态占位引导文字 | §5.2 | Vditor 默认 placeholder，未定制文案 |
| 响应式适配 <768px | §4.5 | 未实现（V2） |

---

## 8. 附录

### 8.1 术语表

| 术语 | 说明 |
|------|------|
| IR 模式 | Instant Render，Vditor 的即时渲染模式，光标离开后自动渲染 |
| GFM | GitHub Flavored Markdown，GitHub 扩展的 Markdown 标准 |
| CSP | Content Security Policy，内容安全策略 |
| AI 痕迹 | AI 生成内容中常见的语言模式特征短语 |

### 8.2 参考资料

- Chrome Extension Manifest V3 官方文档：https://developer.chrome.com/docs/extensions/mv3/
- Vditor 官方文档：https://b3log.org/vditor/
- github-markdown-css：https://github.com/sindresorhus/github-markdown-css
