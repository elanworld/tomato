import React, { useMemo, useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { FocusSession, TimerMode } from '../types';

interface SessionHistoryProps {
  sessions: FocusSession[];
  onClearHistory: () => void;
}

const MODE_LABELS: Record<TimerMode, string> = {
  focus: '深度专注',
  shortBreak: '短时休息',
  longBreak: '长时休整',
};

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hour = String(d.getHours()).padStart(2, '0');
  const minute = String(d.getMinutes()).padStart(2, '0');
  return `${month}-${day} ${hour}:${minute}`;
}

export const SessionHistory: React.FC<SessionHistoryProps> = ({
  sessions,
  onClearHistory,
}) => {
  const [modeFilter, setModeFilter] = useState<'all' | TimerMode>('all');

  const stats = useMemo(() => {
    const focusSessions = sessions.filter((s) => s.mode === 'focus');
    const totalMinutes = focusSessions.reduce((acc, s) => acc + s.durationMinutes, 0);

    const todayKey = new Date().toISOString().slice(0, 10);
    const todayMinutes = focusSessions
      .filter((s) => s.completedAt.slice(0, 10) === todayKey)
      .reduce((acc, s) => acc + s.durationMinutes, 0);

    return {
      totalSessions: focusSessions.length,
      totalMinutes,
      todayMinutes,
    };
  }, [sessions]);

  const weeklyBars = useMemo(() => {
    const days: { dateKey: string; label: string; minutes: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dateKey = d.toISOString().slice(0, 10);
      const label = i === 0 ? '今天' : `${d.getMonth() + 1}/${d.getDate()}`;
      const minutes = sessions
        .filter((s) => s.mode === 'focus' && s.completedAt.slice(0, 10) === dateKey)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      days.push({ dateKey, label, minutes });
    }
    const maxMinutes = Math.max(50, ...days.map((d) => d.minutes));
    return { days, maxMinutes };
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => (modeFilter === 'all' ? true : s.mode === modeFilter));
  }, [sessions, modeFilter]);

  const handleExportCsv = () => {
    const header = '完成时间,模式,任务名称,时长(分钟)\n';
    const rows = filteredSessions
      .map((s) => {
        const safeTitle = `"${s.taskTitle.replace(/"/g, '""')}"`;
        return `${s.completedAt},${MODE_LABELS[s.mode]},${safeTitle},${s.durationMinutes}`;
      })
      .join('\n');

    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cadence-sessions-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* KPI Overview + 7-Day Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          aria-label="累计统计"
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            专注产出概览
          </h2>

          <div className="mt-6 grid grid-cols-3 gap-4 divide-x divide-slate-100 dark:divide-slate-800">
            <div className="pr-2">
              <div className="text-xs text-slate-500 dark:text-slate-400">今日专注</div>
              <div className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900 dark:text-slate-100">
                {stats.todayMinutes}
                <span className="text-xs font-normal text-slate-500 ml-1">分</span>
              </div>
            </div>
            <div className="px-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">累计专注</div>
              <div className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900 dark:text-slate-100">
                {stats.totalMinutes}
                <span className="text-xs font-normal text-slate-500 ml-1">分</span>
              </div>
            </div>
            <div className="pl-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">完成轮次</div>
              <div className="mt-1 font-mono-tabular text-2xl font-semibold text-slate-900 dark:text-slate-100">
                {stats.totalSessions}
                <span className="text-xs font-normal text-slate-500 ml-1">轮</span>
              </div>
            </div>
          </div>

          <p className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            每次自然结束的专注计时会自动归档到下方台账。
          </p>
        </section>

        <section
          aria-label="近七日专注分布"
          className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6"
        >
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              近 7 日专注时长分布
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">单位：分钟</span>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-36 pt-4">
            {weeklyBars.days.map((day) => {
              const heightPct = Math.round((day.minutes / weeklyBars.maxMinutes) * 100);
              return (
                <div key={day.dateKey} className="flex flex-col items-center h-full justify-end">
                  <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 mb-1.5">
                    {day.minutes > 0 ? day.minutes : '0'}
                  </span>
                  <div className="w-full max-w-9 h-24 bg-slate-100 dark:bg-slate-800 rounded-md flex items-end overflow-hidden">
                    <div
                      style={{ height: `${Math.max(day.minutes > 0 ? 8 : 0, heightPct)}%` }}
                      className="w-full bg-blue-600 dark:bg-blue-500 rounded-t-sm transition-all duration-300"
                    />
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 mt-2 whitespace-nowrap">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Session Ledger Table */}
      <section
        aria-label="专注记录明细"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
      >
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start sm:self-auto">
            {(
              [
                { key: 'all', label: '全部记录' },
                { key: 'focus', label: '深度专注' },
                { key: 'shortBreak', label: '短时休息' },
                { key: 'longBreak', label: '长时休整' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setModeFilter(tab.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  modeFilter === tab.key
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredSessions.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Download className="w-3.5 h-3.5" />
              <span>导出 CSV</span>
            </button>
            <button
              type="button"
              onClick={onClearHistory}
              disabled={sessions.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>清空记录</span>
            </button>
          </div>
        </div>

        {filteredSessions.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              暂无专注记录
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              完成一轮专注计时或点击“下一阶段”后，记录会显示在这里。
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
                  <th className="py-3 px-5">完成时间</th>
                  <th className="py-3 px-5">关联任务</th>
                  <th className="py-3 px-5">阶段类型</th>
                  <th className="py-3 px-5 text-right">时长</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredSessions.map((session) => (
                  <tr
                    key={session.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3 px-5 font-mono-tabular text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {formatDateTime(session.completedAt)}
                    </td>
                    <td className="py-3 px-5 font-medium text-slate-900 dark:text-slate-100 max-w-md truncate">
                      {session.taskTitle}
                    </td>
                    <td className="py-3 px-5 text-xs whitespace-nowrap">
                      <span
                        className={
                          session.mode === 'focus'
                            ? 'text-blue-600 dark:text-blue-400 font-medium'
                            : 'text-amber-600 dark:text-amber-400'
                        }
                      >
                        {MODE_LABELS[session.mode]}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right font-mono-tabular text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {session.durationMinutes} 分钟
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
