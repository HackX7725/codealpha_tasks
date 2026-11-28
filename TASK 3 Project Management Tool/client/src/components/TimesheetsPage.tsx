import React, { useState, useEffect } from 'react';
import {
  Clock,
  Play,
  Square,
  Plus,
  Trash2,
  Calendar,
  CheckCircle2,
  DollarSign,
  Briefcase
} from 'lucide-react';
import { Timesheet } from '../types';
import { api } from '../services/api';
import { useProject } from '../context/ProjectContext';
import { useAuth } from '../context/AuthContext';

export const TimesheetsPage: React.FC = () => {
  const { currentProject, tasks } = useProject();
  const { user } = useAuth();

  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [loading, setLoading] = useState(true);

  // Manual log form
  const [taskId, setTaskId] = useState('');
  const [hours, setHours] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [isBillable, setIsBillable] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Active Timer state
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);

  useEffect(() => {
    let interval: any = null;
    if (timerRunning) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [timerRunning]);

  const formatTimer = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStopTimer = () => {
    setTimerRunning(false);
    const calculatedHours = (timerSeconds / 3600).toFixed(2);
    setHours(calculatedHours);
    setTimerSeconds(0);
  };

  const loadTimesheets = async () => {
    try {
      setLoading(true);
      const res = await api.getTimesheets(currentProject?.id);
      setTimesheets(res.timesheets);
    } catch (err) {
      console.error('Failed to load timesheets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimesheets();
  }, [currentProject]);

  const handleLogTime = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hours || !date || !currentProject || isSubmitting) return;

    try {
      setIsSubmitting(true);
      const res = await api.logTime({
        project_id: currentProject.id,
        task_id: taskId || null,
        hours: parseFloat(hours),
        description: description.trim(),
        date,
        is_billable: isBillable,
      });

      setTimesheets((prev) => [res.timesheet, ...prev]);
      setHours('');
      setDescription('');
      setTaskId('');
    } catch (err) {
      console.error('Failed to log timesheet:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Delete this timesheet entry?')) {
      try {
        await api.deleteTimesheet(id);
        setTimesheets((prev) => prev.filter((t) => t.id !== id));
      } catch (err) {
        console.error('Failed to delete timesheet:', err);
      }
    }
  };

  // Metrics
  const totalHours = timesheets.reduce((acc, curr) => acc + curr.hours, 0);
  const billableHours = timesheets.filter((t) => t.is_billable === 1).reduce((acc, curr) => acc + curr.hours, 0);

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-workspace-bg space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-workspace-border">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center font-bold">
              <Clock className="w-4 h-4" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Timesheets & Time Tracking</h1>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-brand text-white shadow-sm">
              {totalHours.toFixed(1)} hrs total
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Track daily engineering, design, and management hours for sprint allocation and billing.
          </p>
        </div>

        {/* Live Stopwatch Widget */}
        <div className="flex items-center space-x-3 bg-white px-4 py-2 rounded-xl border border-workspace-border shadow-sm">
          <div className="font-mono text-base font-bold text-slate-900">{formatTimer(timerSeconds)}</div>
          {timerRunning ? (
            <button
              onClick={handleStopTimer}
              className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white text-xs font-bold rounded-lg flex items-center space-x-1 shadow-sm"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop & Fill</span>
            </button>
          ) : (
            <button
              onClick={() => setTimerRunning(true)}
              className="px-3 py-1 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-lg flex items-center space-x-1 shadow-sm"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Start Timer</span>
            </button>
          )}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-xl border border-workspace-border shadow-card">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Total Hours Logged</div>
          <div className="text-2xl font-black text-slate-900">{totalHours.toFixed(1)}h</div>
          <div className="text-xs text-slate-400 mt-1">Across all sprint tasks</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-workspace-border shadow-card">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Billable Hours</div>
          <div className="text-2xl font-black text-emerald-600">{billableHours.toFixed(1)}h</div>
          <div className="text-xs text-slate-400 mt-1">{totalHours > 0 ? `${Math.round((billableHours / totalHours) * 100)}% billable` : '0%'}</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-workspace-border shadow-card">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Team Contributors</div>
          <div className="text-2xl font-black text-brand">{new Set(timesheets.map((t) => t.user_id)).size}</div>
          <div className="text-xs text-slate-400 mt-1">Active time loggers</div>
        </div>
      </div>

      {/* Log Time Form */}
      <div className="bg-white p-6 rounded-xl border border-workspace-border shadow-card">
        <h3 className="font-bold text-xs text-slate-700 uppercase tracking-wider mb-4">Log Work Session</h3>
        <form onSubmit={handleLogTime} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-bold text-slate-500 mb-1">Task</label>
            <select
              value={taskId}
              onChange={(e) => setTaskId(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-brand"
            >
              <option value="">General Project Work</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 mb-1">Hours *</label>
            <input
              type="number"
              step="0.25"
              required
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              placeholder="e.g. 2.5"
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-brand"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 mb-1">Date *</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-brand"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-[11px] font-bold text-slate-500 mb-1">Session Notes</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What did you work on?"
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-brand"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={isSubmitting || !hours}
              className="w-full py-2 bg-brand hover:bg-brand-hover disabled:bg-slate-300 text-white text-xs font-bold rounded-lg shadow-sm transition-all"
            >
              + Log Time
            </button>
          </div>
        </form>
      </div>

      {/* Logged Timesheets Table */}
      <div className="bg-white rounded-xl border border-workspace-border shadow-card overflow-hidden">
        <div className="px-6 py-3.5 bg-slate-50/70 border-b border-workspace-border text-xs font-bold text-slate-700">
          Recent Logged Entries
        </div>

        <div className="divide-y divide-slate-100">
          {timesheets.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">No time entries recorded yet.</div>
          ) : (
            timesheets.map((entry) => (
              <div key={entry.id} className="p-4 hover:bg-slate-50/80 flex items-center justify-between transition-colors">
                <div className="flex items-center space-x-3">
                  <img
                    src={entry.user_avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                    alt=""
                    className="w-7 h-7 rounded-full object-cover shrink-0"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900">{entry.user_name}</div>
                    <div className="text-[11px] text-slate-600">
                      {entry.task_title ? (
                        <span className="font-semibold text-brand mr-1">[{entry.task_title}]</span>
                      ) : (
                        <span className="text-slate-400 mr-1">[General Work]</span>
                      )}
                      <span>{entry.description || 'Session'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <span className="text-xs text-slate-400">{entry.date}</span>
                  <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-brand/10 text-brand">
                    {entry.hours} hrs
                  </span>
                  <button
                    onClick={() => handleDelete(entry.id)}
                    title="Delete entry"
                    className="p-1 text-slate-300 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

