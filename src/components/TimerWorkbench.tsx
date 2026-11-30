import React from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  CheckCircle2,
  Minus,
  Plus,
} from 'lucide-react';
import {
  SoundChannelId,
  SoundChannelState,
  TaskItem,
  TimerDurations,
  TimerMode,
} from '../types';

interface TimerWorkbenchProps {
  mode: TimerMode;
  secondsLeft: number;
  isRunning: boolean;
  durations: TimerDurations;
  activeTask: TaskItem | null;
  pendingTasks: TaskItem[];
  soundChannels: SoundChannelState[];
  isMasterMuted: boolean;
  onModeChange: (mode: TimerMode) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onSkip: () => void;
  onAdjustDuration: (mode: TimerMode, deltaMinutes: number) => void;
  onSelectActiveTask: (taskId: string | null) => void;
  onToggleChannel: (id: SoundChannelId) => void;
  onChangeChannelVolume: (id: SoundChannelId, volume: number) => void;
  onToggleMasterMute: () => void;
  onApplyPreset: (preset: 'rain-study' | 'deep-shield' | 'forest' | 'mute-all') => void;
  onNavigateToTasks: () => void;
}

const MODE_LABELS: Record<TimerMode, string> = {
  focus: '深度专注',
  shortBreak: '短时休息',
  longBreak: '长时休整',
};

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const TimerWorkbench: React.FC<TimerWorkbenchProps> = ({
  mode,
  secondsLeft,
  isRunning,
  durations,
  activeTask,
  pendingTasks,
  soundChannels,
  isMasterMuted,
  onModeChange,
  onToggleRun,
  onReset,
  onSkip,
  onAdjustDuration,
  onSelectActiveTask,
  onToggleChannel,
  onChangeChannelVolume,
  onToggleMasterMute,
  onApplyPreset,
  onNavigateToTasks,
}) => {
  const totalSeconds = durations[mode] * 60;
  const progress = totalSeconds > 0 ? Math.min(1, Math.max(0, 1 - secondsLeft / totalSeconds)) : 0;
  const activeChannelCount = soundChannels.filter((c) => c.enabled).length;

  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
      {/* Primary Focus Instrument */}
      <section
        aria-label="专注计时器"
        className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {MODE_LABELS[mode]}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              <span>{durations[mode]} 分钟节律</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>{isRunning ? '计时进行中' : '等待启动'}</span>
            </p>
          </div>

          {/* Interactive Mode Segmented Tabs */}
          <div
            role="tablist"
            aria-label="计时模式切换"
            className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start sm:self-auto"
          >
            {(['focus', 'shortBreak', 'longBreak'] as TimerMode[]).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                type="button"
                onClick={() => onModeChange(m)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === m
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {MODE_LABELS[m]}
              </button>
            ))}
          </div>
        </div>

        {/* Center Countdown Dial */}
        <div className="py-8 sm:py-10 flex flex-col items-center justify-center">
          <div className="relative w-64 h-64 flex items-center justify-center">
            <svg
              className="w-full h-full -rotate-90"
              viewBox="0 0 256 256"
              aria-hidden="true"
            >
              <circle
                cx="128"
                cy="128"
                r={radius}
                fill="none"
                strokeWidth="5"
                className="stroke-slate-100 dark:stroke-slate-800"
              />
              <circle
                cx="128"
                cy="128"
                r={radius}
                fill="none"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className={`transition-[stroke-dashoffset] duration-300 ease-out ${
                  mode === 'focus'
                    ? 'stroke-blue-600 dark:stroke-blue-500'
                    : 'stroke-amber-600 dark:stroke-amber-500'
                }`}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <div
                aria-live="polite"
                className="font-mono-tabular text-5xl sm:text-6xl font-semibold tracking-tight text-slate-900 dark:text-slate-50"
              >
                {formatClock(secondsLeft)}
              </div>
              <div className="mt-3 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <button
                  type="button"
                  onClick={() => onAdjustDuration(mode, -5)}
                  disabled={isRunning || durations[mode] <= 5}
                  aria-label="减少5分钟"
                  className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="tabular-nums min-w-14 text-center">
                  {durations[mode]} 分钟
                </span>
                <button
                  type="button"
                  onClick={() => onAdjustDuration(mode, 5)}
                  disabled={isRunning || durations[mode] >= 90}
                  aria-label="增加5分钟"
                  className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Primary Controls */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onToggleRun}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>暂停计时</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>开始计时</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>重置</span>
            </button>

            <button
              type="button"
              onClick={onSkip}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
              <span>下一阶段</span>
            </button>
          </div>

          <p className="mt-4 text-xs text-slate-400 dark:text-slate-500">
            <span>快捷键：空格 开始或暂停</span>
            <span aria-hidden="true" className="mx-2">·</span>
            <span>R 重置当前计时</span>
          </p>
        </div>

        {/* Active Task Binding Footer */}
        <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="shrink-0 text-slate-500 dark:text-slate-400">当前关联任务：</span>
            {activeTask ? (
              <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                {activeTask.title}
              </span>
            ) : (
              <span className="text-slate-400 dark:text-slate-500">自由专注（未绑定任务）</span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              aria-label="选择要关联的任务"
              value={activeTask?.id ?? ''}
              onChange={(e) => onSelectActiveTask(e.target.value || null)}
              className="text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 max-w-52 truncate focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <option value="">自由专注模式</option>
              {pendingTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.completedRounds}/{t.estimatedRounds})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onNavigateToTasks}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 px-2 py-1.5 cursor-pointer"
            >
              管理队列
            </button>
          </div>
        </div>
      </section>

      {/* Real-time Web Audio Ambient Soundscape Studio */}
      <section
        aria-label="声学环境混音台"
        className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-slate-500" />
                <span>环境声学混音台</span>
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                <span>浏览器实时合成音频</span>
                <span aria-hidden="true" className="mx-2">·</span>
                <span className="tabular-nums">已开启 {activeChannelCount} 路</span>
              </p>
            </div>

            <button
              type="button"
              onClick={onToggleMasterMute}
              aria-label={isMasterMuted ? '取消静音' : '全部静音'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isMasterMuted
                  ? 'border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {isMasterMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{isMasterMuted ? '已静音' : '声音开启'}</span>
            </button>
          </div>

          {/* Preset Quick Mixes */}
          <div className="mt-5">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2.5">
              快速场景预设
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onApplyPreset('rain-study')}
                className="px-3 py-2 text-xs font-medium text-left rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap truncate cursor-pointer"
              >
                雨夜阅读（雨声 + 炉火）
              </button>
              <button
                type="button"
                onClick={() => onApplyPreset('deep-shield')}
                className="px-3 py-2 text-xs font-medium text-left rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap truncate cursor-pointer"
              >
                深度屏蔽（褐噪主声道）
              </button>
              <button
                type="button"
                onClick={() => onApplyPreset('forest')}
                className="px-3 py-2 text-xs font-medium text-left rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap truncate cursor-pointer"
              >
                林间清风（微风 + 细雨）
              </button>
              <button
                type="button"
                onClick={() => onApplyPreset('mute-all')}
                className="px-3 py-2 text-xs font-medium text-left rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-500 dark:text-slate-400 transition-colors whitespace-nowrap truncate cursor-pointer"
              >
                关闭所有声道
              </button>
            </div>
          </div>

          {/* Individual Channels */}
          <div className="mt-6 divide-y divide-slate-100 dark:divide-slate-800">
            {soundChannels.map((ch) => (
              <div key={ch.id} className="py-4 first:pt-2 last:pb-0">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {ch.label}
                      </span>
                      <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                        {ch.enabled ? `${Math.round(ch.volume * 100)}%` : '未开启'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {ch.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={ch.enabled}
                    aria-label={`切换${ch.label}`}
                    onClick={() => onToggleChannel(ch.id)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                      ch.enabled ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-150 ${
                        ch.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(ch.volume * 100)}
                    aria-label={`${ch.label}音量`}
                    onChange={(e) => onChangeChannelVolume(ch.id, Number(e.target.value) / 100)}
                    className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400 dark:text-slate-500">
          提示：所有音轨均由本地 Web Audio 引擎实时合成，无需外部音频流量。
        </p>
      </section>
    </div>
  );
};
