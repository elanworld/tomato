import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  ListTodo,
  BarChart3,
  Sun,
  Moon,
  Plus,
  Menu,
  X,
} from 'lucide-react';
import {
  FocusSession,
  NavSection,
  SoundChannelId,
  SoundChannelState,
  TaskItem,
  TimerDurations,
  TimerMode,
} from './types';
import {
  INITIAL_SOUND_CHANNELS,
  loadDurations,
  loadSessions,
  loadTasks,
  loadTheme,
  saveDurations,
  saveSessions,
  saveTasks,
  saveTheme,
} from './utils/storage';
import { soundEngine } from './utils/soundEngine';
import { TimerWorkbench } from './components/TimerWorkbench';
import { TaskManager } from './components/TaskManager';
import { SessionHistory } from './components/SessionHistory';

const SECTION_LABELS: Record<NavSection, string> = {
  timer: '专注计时',
  tasks: '任务队列',
  history: '专注记录',
};

export default function App() {
  const [section, setSection] = useState<NavSection>('timer');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());

  const [durations, setDurations] = useState<TimerDurations>(() => loadDurations());
  const [mode, setMode] = useState<TimerMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(() => loadDurations().focus * 60);
  const [isRunning, setIsRunning] = useState(false);

  const [tasks, setTasks] = useState<TaskItem[]>(() => loadTasks());
  const [activeTaskId, setActiveTaskId] = useState<string | null>(() => {
    const initial = loadTasks();
    const firstPending = initial.find((t) => !t.completed);
    return firstPending ? firstPending.id : null;
  });

  const [sessions, setSessions] = useState<FocusSession[]>(() => loadSessions());
  const [soundChannels, setSoundChannels] = useState<SoundChannelState[]>(INITIAL_SOUND_CHANNELS);
  const [isMasterMuted, setIsMasterMuted] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const taskInputRef = useRef<HTMLInputElement | null>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  // Persist data changes
  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveDurations(durations);
  }, [durations]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      soundEngine.stopAll();
    };
  }, []);

  const activeTask = useMemo(
    () => tasks.find((t) => t.id === activeTaskId) ?? null,
    [tasks, activeTaskId]
  );

  const pendingTasks = useMemo(
    () => tasks.filter((t) => !t.completed),
    [tasks]
  );

  const todaySummary = useMemo(() => {
    const todayKey = new Date().toISOString().slice(0, 10);
    const todayFocus = sessions.filter(
      (s) => s.mode === 'focus' && s.completedAt.slice(0, 10) === todayKey
    );
    const minutes = todayFocus.reduce((acc, s) => acc + s.durationMinutes, 0);
    return {
      minutes,
      rounds: todayFocus.length,
      pendingCount: pendingTasks.length,
    };
  }, [sessions, pendingTasks.length]);

  const completePhase = useCallback(
    (recordSession: boolean) => {
      setIsRunning(false);
      soundEngine.playCompletionChime();

      if (recordSession) {
        const newSession: FocusSession = {
          id: `sess-${Date.now()}`,
          taskId: activeTask?.id ?? null,
          taskTitle: activeTask ? activeTask.title : '自由专注时段',
          mode,
          durationMinutes: durations[mode],
          completedAt: new Date().toISOString(),
        };
        setSessions((prev) => [newSession, ...prev]);

        if (mode === 'focus' && activeTask) {
          setTasks((prev) =>
            prev.map((t) =>
              t.id === activeTask.id
                ? { ...t, completedRounds: t.completedRounds + 1 }
                : t
            )
          );
        }
      }

      const nextMode: TimerMode = mode === 'focus' ? 'shortBreak' : 'focus';
      setMode(nextMode);
      setSecondsLeft(durations[nextMode] * 60);
      setStatusNotice(
        mode === 'focus'
          ? '本轮专注已完成，已切换至短时休息'
          : '休息结束，已准备好开始下一轮专注'
      );
    },
    [activeTask, durations, mode]
  );

  // Timer tick
  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          // Defer phase completion outside state updater
          window.setTimeout(() => completePhase(true), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning, completePhase]);

  // Reflect countdown in document title while running
  useEffect(() => {
    if (!isRunning) {
      document.title = '节律工作台 — 专注计时与环境声学实验室';
      return;
    }
    const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const secs = String(secondsLeft % 60).padStart(2, '0');
    const label = mode === 'focus' ? '专注' : '休息';
    document.title = `${mins}:${secs} · ${label} | 节律工作台`;
  }, [isRunning, secondsLeft, mode]);

  // Auto-dismiss status notice
  useEffect(() => {
    if (!statusNotice) return;
    const t = window.setTimeout(() => setStatusNotice(null), 5000);
    return () => window.clearTimeout(t);
  }, [statusNotice]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.code === 'Space' && section === 'timer') {
        e.preventDefault();
        setIsRunning((r) => !r);
      } else if ((e.key === 'r' || e.key === 'R') && section === 'timer') {
        e.preventDefault();
        setIsRunning(false);
        setSecondsLeft(durations[mode] * 60);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [section, durations, mode]);

  const handleModeChange = (nextMode: TimerMode) => {
    setIsRunning(false);
    setMode(nextMode);
    setSecondsLeft(durations[nextMode] * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(durations[mode] * 60);
  };

  const handleSkip = () => {
    completePhase(false);
  };

  const handleAdjustDuration = (targetMode: TimerMode, deltaMinutes: number) => {
    if (isRunning) return;
    setDurations((prev) => {
      const updated = Math.min(90, Math.max(5, prev[targetMode] + deltaMinutes));
      const next = { ...prev, [targetMode]: updated };
      if (targetMode === mode) {
        setSecondsLeft(updated * 60);
      }
      return next;
    });
  };

  const handleToggleChannel = (id: SoundChannelId) => {
    setSoundChannels((prev) =>
      prev.map((ch) => {
        if (ch.id !== id) return ch;
        const nextEnabled = !ch.enabled;
        soundEngine.setChannel(id, nextEnabled, ch.volume);
        return { ...ch, enabled: nextEnabled };
      })
    );
  };

  const handleChangeChannelVolume = (id: SoundChannelId, volume: number) => {
    setSoundChannels((prev) =>
      prev.map((ch) => {
        if (ch.id !== id) return ch;
        if (ch.enabled) {
          soundEngine.setChannel(id, true, volume);
        }
        return { ...ch, volume };
      })
    );
  };

  const handleToggleMasterMute = () => {
    const nextMuted = !isMasterMuted;
    setIsMasterMuted(nextMuted);
    soundEngine.setMasterMuted(nextMuted);
  };

  const handleApplyPreset = (
    preset: 'rain-study' | 'deep-shield' | 'forest' | 'mute-all'
  ) => {
    const config: Record<SoundChannelId, { enabled: boolean; volume: number }> = {
      rain: { enabled: false, volume: 0.45 },
      wind: { enabled: false, volume: 0.35 },
      brown: { enabled: false, volume: 0.5 },
      crackle: { enabled: false, volume: 0.3 },
    };

    if (preset === 'rain-study') {
      config.rain = { enabled: true, volume: 0.5 };
      config.crackle = { enabled: true, volume: 0.35 };
    } else if (preset === 'deep-shield') {
      config.brown = { enabled: true, volume: 0.6 };
    } else if (preset === 'forest') {
      config.wind = { enabled: true, volume: 0.5 };
      config.rain = { enabled: true, volume: 0.25 };
    }

    if (isMasterMuted && preset !== 'mute-all') {
      setIsMasterMuted(false);
      soundEngine.setMasterMuted(false);
    }

    setSoundChannels((prev) =>
      prev.map((ch) => {
        const target = config[ch.id];
        soundEngine.setChannel(ch.id, target.enabled, target.volume);
        return { ...ch, enabled: target.enabled, volume: target.volume };
      })
    );
  };

  const handleAddTask = (title: string, category: string, estimatedRounds: number) => {
    const newTask: TaskItem = {
      id: `task-${Date.now()}`,
      title,
      category,
      estimatedRounds,
      completedRounds: 0,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setTasks((prev) => [newTask, ...prev]);
    if (!activeTaskId) {
      setActiveTaskId(newTask.id);
    }
  };

  const handleToggleTaskComplete = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
    if (activeTaskId === id) {
      setActiveTaskId(null);
    }
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (activeTaskId === id) {
      setActiveTaskId(null);
    }
  };

  const handleSelectForFocus = (id: string) => {
    setActiveTaskId(id);
    setSection('timer');
    setMobileMenuOpen(false);
  };

  const handleQuickNewTask = () => {
    setSection('tasks');
    setMobileMenuOpen(false);
    window.setTimeout(() => {
      taskInputRef.current?.focus();
    }, 60);
  };

  const navItems: { id: NavSection; label: string; icon: typeof Clock }[] = [
    { id: 'timer', label: '专注计时', icon: Clock },
    { id: 'tasks', label: '任务队列', icon: ListTodo },
    { id: 'history', label: '专注记录', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 justify-between">
        <div className="p-6">
          <div className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            节律工作台
          </div>

          <nav aria-label="主导航" className="mt-8 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Clean Unboxed Daily Summary in Sidebar Footer */}
        <div className="p-6 border-t border-slate-100 dark:border-slate-800 space-y-3 text-xs">
          <div className="font-medium text-slate-500 dark:text-slate-400">今日节律概览</div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">专注时长</span>
            <span className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
              {todaySummary.minutes} 分钟
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">完成轮次</span>
            <span className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
              {todaySummary.rounds} 轮
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">待办任务</span>
            <span className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
              {todaySummary.pendingCount} 项
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between z-50">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-lg font-semibold tracking-tight">节律工作台</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="关闭导航菜单"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="mt-6 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSection(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on Left, 1-2 Actions on Right */}
        <header className="h-16 px-4 sm:px-8 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="打开导航菜单"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 whitespace-nowrap truncate">
              <span>工作台</span>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {SECTION_LABELS[section]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'light' ? '切换到深色模式' : '切换到浅色模式'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleQuickNewTask}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>新建任务</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {statusNotice && (
            <div
              role="status"
              className="mb-6 px-4 py-3 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 text-sm text-blue-800 dark:text-blue-200 flex items-center justify-between gap-4"
            >
              <span>{statusNotice}</span>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                aria-label="关闭提示"
                className="text-xs font-medium hover:underline shrink-0 cursor-pointer"
              >
                知道了
              </button>
            </div>
          )}

          {section === 'timer' && (
            <TimerWorkbench
              mode={mode}
              secondsLeft={secondsLeft}
              isRunning={isRunning}
              durations={durations}
              activeTask={activeTask}
              pendingTasks={pendingTasks}
              soundChannels={soundChannels}
              isMasterMuted={isMasterMuted}
              onModeChange={handleModeChange}
              onToggleRun={() => setIsRunning((r) => !r)}
              onReset={handleReset}
              onSkip={handleSkip}
              onAdjustDuration={handleAdjustDuration}
              onSelectActiveTask={setActiveTaskId}
              onToggleChannel={handleToggleChannel}
              onChangeChannelVolume={handleChangeChannelVolume}
              onToggleMasterMute={handleToggleMasterMute}
              onApplyPreset={handleApplyPreset}
              onNavigateToTasks={() => setSection('tasks')}
            />
          )}

          {section === 'tasks' && (
            <TaskManager
              tasks={tasks}
              activeTaskId={activeTaskId}
              onAddTask={handleAddTask}
              onToggleComplete={handleToggleTaskComplete}
              onDeleteTask={handleDeleteTask}
              onSelectForFocus={handleSelectForFocus}
              inputRef={taskInputRef}
            />
          )}

          {section === 'history' && (
            <SessionHistory
              sessions={sessions}
              onClearHistory={() => setSessions([])}
            />
          )}
        </main>
      </div>
    </div>
  );
}
