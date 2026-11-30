# 节律工作台（Cadence Module）— Vue 3 / Nuxt 模块化架构与迁移指南

本项目已从 React + Vite 改造为**基于 Vue 3 Composition API + TypeScript + Nuxt 目录规范的独立业务模块**。模块与宿主构建解耦，可直接在当前 Vite 环境独立运行预览，也可整体复制接入现有的 Nuxt 3 / Nuxt 4 全栈项目。

---

## 1. 模块目录结构

```text
src/
├── types/
│   └── cadence.ts                        # 全量 TypeScript 数据类型与接口定义
├── utils/
│   └── soundEngine.ts                    # 独立、无框架耦合、SSR 安全的 Web Audio 声学引擎
├── services/
│   └── cadenceRepository.ts              # 统一数据访问层（ICadenceRepository + localStorage 实现）
├── composables/
│   ├── useFocusTimer.ts                  # 计时器状态、倒计时调度、标题同步与快捷键逻辑
│   ├── useAmbientSound.ts                # 声学混音台状态与音频引擎生命周期封装
│   └── useCadenceWorkspace.ts            # 业务编排（任务 CRUD、记录归档、主题与统计汇总）
├── components/
│   └── cadence/
│       ├── CadenceWorkspace.vue          # 业务模块总入口组件（支持 Props 注入自定义配置/仓储）
│       ├── TimerWorkbench.vue            # 专注计时表盘与四路环境音混音台
│       ├── TaskManager.vue               # 任务队列增删改查、筛选与搜索
│       └── SessionHistory.vue            # 产出概览、近 7 日分布与 CSV 台账导出
├── App.vue                               # [仅独立运行宿主壳层] 渲染 <CadenceWorkspace />
├── main.ts                               # [仅独立运行宿主入口] 挂载 Vue 应用
├── index.css                             # [仅独立运行宿主样式] Tailwind v4 + dark 变体
└── env.d.ts                              # Vite / Vue SFC 类型声明
```

> **迁移裁剪边界**：复制到目标 Nuxt 项目时，**只需复制 `types/`、`utils/soundEngine.ts`、`services/cadenceRepository.ts`、`composables/`、`components/cadence/` 五个业务目录**；`App.vue`、`main.ts`、`index.css` 属于当前独立运行壳层，无需带入目标项目。

---

## 2. 依赖说明

### 核心运行时依赖（业务模块必需）
| 包名 | 用途 | 接入 Nuxt 要求 |
| :--- | :--- | :--- |
| `vue` (`^3.5.46`) | Vue 3 Composition API 运行时 | Nuxt 3/4 已内置 |
| `lucide-vue-next` (`^1.0.0`) | UI 线性图标 | 目标 Nuxt 项目需安装：`npm i lucide-vue-next` |
| Tailwind CSS (`^4.3.3`) | 原子化样式（组件内无任何自定义全局 CSS 类） | 若目标 Nuxt 已配置 Tailwind v3/v4 即可直接生效 |

### 独立运行开发依赖（仅当前 Vite 预览使用）
- `@vitejs/plugin-vue`、`vite`、`@tailwindcss/vite`、`typescript`

### 与全局环境的低耦合设计
- **无路由依赖**：内部通过本地状态 `section`（`'timer' | 'tasks' | 'history'`）切换视图，不依赖 `vue-router` 或 Nuxt `pages/`。
- **无全局 Store 依赖**：不依赖 Pinia 或模块级全局可变状态（避免 Nuxt SSR 跨请求状态污染）。
- **无全局自定义 CSS**：所有组件仅使用标准 Tailwind 工具类（如 `font-mono tabular-nums`），不依赖自定义 `.css` 类名。
- **可嵌入宿主布局**：`<CadenceWorkspace />` 提供 `:show-sidebar="false"` 与 `:manage-document-theme="false"` 等 Props，方便无缝嵌入已有主站侧边栏和主题体系。

---

## 3. Nuxt SSR 兼容性设计

1. **`soundEngine.ts` 严格延迟初始化**：
   - 不在模块顶层或构造函数中访问 `window`、`AudioContext`；
   - `isSupported()` 显式判断 `typeof window !== 'undefined'`；
   - `AudioContext` 仅在浏览器端用户点击开关/预设/完成提示时创建，并在组件 `onUnmounted` 时自动调用 `engine.dispose()` 释放音频节点。
2. **`cadenceRepository.ts` 客户端安全访问**：
   - `LocalStorageCadenceRepository` 通过 `typeof window !== 'undefined'` 安全守卫所有 `localStorage` 读写，在服务端渲染阶段返回确定性空值/默认值。
3. **无 SSR Hydration 错配**：
   - `useCadenceWorkspace.ts` 将本地数据加载放在 `onMounted` 中异步执行，确保服务端初始渲染与客户端首帧挂载 DOM 完全一致。
4. **DOM 副作用隔离**：
   - `setInterval`、`window.addEventListener('keydown')`、`document.title` 同步与 `document.documentElement.classList` 主题切换均置于 `onMounted`/`onUnmounted` 生命周期或客户端判断中。

---

## 4. 数据契约与数据访问层（Repository）

### 数据类型定义（`src/types/cadence.ts`）

- **`TaskItem`**：`id`, `title`, `category`, `estimatedRounds`, `completedRounds`, `completed`, `createdAt`
- **`FocusSession`**：`id`, `taskId`, `taskTitle`, `mode` (`'focus' | 'shortBreak' | 'longBreak'`), `durationMinutes`, `completedAt`
- **`TimerDurations`**：`focus` (25), `shortBreak` (5), `longBreak` (15)
- **`ThemeMode`**：`'light' | 'dark'`

### 本地存储 Key 契约（`LocalStorageCadenceRepository`）

默认前缀为 `cadence_`（可通过 `<CadenceWorkspace storage-prefix="my_app_" />` 自定义，避免与宿主项目冲突）：

- `${prefix}tasks_v1` → `TaskItem[]`
- `${prefix}sessions_v1` → `FocusSession[]`
- `${prefix}durations_v1` → `TimerDurations`
- `${prefix}theme_v1` → `'light' | 'dark'`

### 统一数据访问接口（`ICadenceRepository`）

```ts
export interface ICadenceRepository {
  getTasks(): Promise<TaskItem[]>;
  createTask(payload: CreateTaskPayload): Promise<TaskItem>;
  updateTask(id: string, patch: Partial<Omit<TaskItem, 'id' | 'createdAt'>>): Promise<TaskItem | null>;
  deleteTask(id: string): Promise<void>;

  getSessions(): Promise<FocusSession[]>;
  createSession(session: Omit<FocusSession, 'id'>): Promise<FocusSession>;
  clearSessions(): Promise<void>;

  getDurations(): Promise<TimerDurations>;
  saveDurations(durations: TimerDurations): Promise<TimerDurations>;

  getTheme(): Promise<ThemeMode>;
  saveTheme(theme: ThemeMode): Promise<ThemeMode>;
}
```

---

## 5. 迁移接入目标 Nuxt 项目的步骤

### 第一步：复制业务模块目录
将以下目录复制到目标 Nuxt 项目的源码根目录（Nuxt 3 为项目根目录，Nuxt 4 为 `app/` 目录）：
- `types/cadence.ts`
- `utils/soundEngine.ts`
- `services/cadenceRepository.ts`
- `composables/useFocusTimer.ts`
- `composables/useAmbientSound.ts`
- `composables/useCadenceWorkspace.ts`
- `components/cadence/*.vue`

> 模块内部全部使用显式相对路径导入（如 `../../types/cadence`），不依赖 Nuxt 魔术自动导入，可直接兼容任意目录配置。

### 第二步：安装图标依赖并确认 Tailwind Dark 模式
```bash
npm install lucide-vue-next
```
若目标项目使用 Tailwind v4 并通过 `<html class="dark">` 切换主题，请确保样式入口包含 `@custom-variant dark (&:where(.dark, .dark *));`；若目标项目已有自己的顶栏与主题控制器，接入时可传入 `:manage-document-theme="false"`。

### 第三步：在 Nuxt 页面中引入组件
```vue
<!-- pages/cadence.vue -->
<script setup lang="ts">
import CadenceWorkspace from '~/components/cadence/CadenceWorkspace.vue';
</script>

<template>
  <!-- 如目标项目已有全局侧边栏，可传 :show-sidebar="false" -->
  <CadenceWorkspace />
</template>
```

### 第四步：后续替换为 Nuxt 后端 API（零 UI 改动）
当目标 Nuxt 项目准备好 `server/api/*` 接口（对接 PostgreSQL / MySQL / Drizzle 等）时，只需实现一个新的 `HttpCadenceRepository implements ICadenceRepository` 并通过 Prop 传入：

```ts
// services/httpCadenceRepository.ts
import type { ICadenceRepository } from './cadenceRepository';

export const httpCadenceRepository: ICadenceRepository = {
  getTasks: () => $fetch('/api/cadence/tasks'),
  createTask: (payload) => $fetch('/api/cadence/tasks', { method: 'POST', body: payload }),
  updateTask: (id, patch) => $fetch(`/api/cadence/tasks/${id}`, { method: 'PATCH', body: patch }),
  deleteTask: (id) => $fetch(`/api/cadence/tasks/${id}`, { method: 'DELETE' }),
  getSessions: () => $fetch('/api/cadence/sessions'),
  createSession: (session) => $fetch('/api/cadence/sessions', { method: 'POST', body: session }),
  clearSessions: () => $fetch('/api/cadence/sessions', { method: 'DELETE' }),
  getDurations: () => $fetch('/api/cadence/durations'),
  saveDurations: (durations) => $fetch('/api/cadence/durations', { method: 'PUT', body: durations }),
  getTheme: () => $fetch('/api/cadence/theme'),
  saveTheme: (theme) => $fetch('/api/cadence/theme', { method: 'PUT', body: { theme } }),
};
```

然后在 Nuxt 页面直接注入即可，**所有组件和 composables 无需修改一行代码**：
```vue
<CadenceWorkspace
  :repository="httpCadenceRepository"
  :show-sidebar="false"
  :manage-document-theme="false"
/>
```
