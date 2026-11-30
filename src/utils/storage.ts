import { FocusSession, SoundChannelState, TaskItem, TimerDurations } from '../types';

const TASKS_KEY = 'cadence_tasks_v1';
const SESSIONS_KEY = 'cadence_sessions_v1';
const DURATIONS_KEY = 'cadence_durations_v1';
const THEME_KEY = 'cadence_theme_v1';

export const DEFAULT_DURATIONS: TimerDurations = {
  focus: 25,
  shortBreak: 5,
  longBreak: 15,
};

export const INITIAL_SOUND_CHANNELS: SoundChannelState[] = [
  {
    id: 'rain',
    label: '细雨窗檐',
    description: '柔和粉红噪声滤波，模拟平稳雨声',
    volume: 0.45,
    enabled: false,
  },
  {
    id: 'wind',
    label: '林间微风',
    description: '低频调制的空气流动声，平缓思绪',
    volume: 0.35,
    enabled: false,
  },
  {
    id: 'brown',
    label: '深层褐噪',
    description: '低沉温暖的宽频屏蔽音，隔绝外界干扰',
    volume: 0.5,
    enabled: false,
  },
  {
    id: 'crackle',
    label: '暖炉微火',
    description: '低频底噪搭配轻柔木柴爆裂质感',
    volume: 0.3,
    enabled: false,
  },
];

function createDefaultTasks(): TaskItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'task-1',
      title: '梳理本周产品迭代需求文档',
      category: '产品规划',
      estimatedRounds: 3,
      completedRounds: 1,
      completed: false,
      createdAt: now,
    },
    {
      id: 'task-2',
      title: '完成核心接口性能压测与日志排查',
      category: '工程开发',
      estimatedRounds: 4,
      completedRounds: 2,
      completed: false,
      createdAt: now,
    },
    {
      id: 'task-3',
      title: '阅读设计系统排版规范并整理笔记',
      category: '阅读学习',
      estimatedRounds: 2,
      completedRounds: 2,
      completed: true,
      createdAt: now,
    },
  ];
}

function createDefaultSessions(): FocusSession[] {
  const now = Date.now();
  const hour = 3600 * 1000;
  const day = 24 * hour;
  return [
    {
      id: 'sess-1',
      taskId: 'task-3',
      taskTitle: '阅读设计系统排版规范并整理笔记',
      mode: 'focus',
      durationMinutes: 25,
      completedAt: new Date(now - 2 * hour).toISOString(),
    },
    {
      id: 'sess-2',
      taskId: 'task-2',
      taskTitle: '完成核心接口性能压测与日志排查',
      mode: 'focus',
      durationMinutes: 25,
      completedAt: new Date(now - 4 * hour).toISOString(),
    },
    {
      id: 'sess-3',
      taskId: 'task-1',
      taskTitle: '梳理本周产品迭代需求文档',
      mode: 'focus',
      durationMinutes: 25,
      completedAt: new Date(now - 1 * day - 3 * hour).toISOString(),
    },
    {
      id: 'sess-4',
      taskId: 'task-2',
      taskTitle: '完成核心接口性能压测与日志排查',
      mode: 'focus',
      durationMinutes: 25,
      completedAt: new Date(now - 2 * day - 5 * hour).toISOString(),
    },
    {
      id: 'sess-5',
      taskId: 'task-3',
      taskTitle: '阅读设计系统排版规范并整理笔记',
      mode: 'focus',
      durationMinutes: 25,
      completedAt: new Date(now - 3 * day - 2 * hour).toISOString(),
    },
  ];
}

export function loadTasks(): TaskItem[] {
  try {
    const raw = localStorage.getItem(TASKS_KEY);
    if (!raw) return createDefaultTasks();
    return JSON.parse(raw) as TaskItem[];
  } catch {
    return createDefaultTasks();
  }
}

export function saveTasks(tasks: TaskItem[]): void {
  try {
    localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  } catch {
    // ignore storage errors
  }
}

export function loadSessions(): FocusSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return createDefaultSessions();
    return JSON.parse(raw) as FocusSession[];
  } catch {
    return createDefaultSessions();
  }
}

export function saveSessions(sessions: FocusSession[]): void {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {
    // ignore storage errors
  }
}

export function loadDurations(): TimerDurations {
  try {
    const raw = localStorage.getItem(DURATIONS_KEY);
    if (!raw) return DEFAULT_DURATIONS;
    return { ...DEFAULT_DURATIONS, ...(JSON.parse(raw) as Partial<TimerDurations>) };
  } catch {
    return DEFAULT_DURATIONS;
  }
}

export function saveDurations(durations: TimerDurations): void {
  try {
    localStorage.setItem(DURATIONS_KEY, JSON.stringify(durations));
  } catch {
    // ignore storage errors
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}
