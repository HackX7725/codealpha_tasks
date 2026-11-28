import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckSquare,
  CheckCircle2,
  Clock,
  Plus,
  Calendar,
  AlertCircle,
  Filter,
  Check,
  FolderKanban,
  Sparkles
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Task } from '../types';

export const MyTodoPage: React.FC = () => {
  const { tasks, columns, updateTask, createTask, setSelectedTaskId, currentProject, projects } = useProject();
  const { user } = useAuth();
  const [quickTitle, setQuickTitle] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [isAdding, setIsAdding] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [allMyTasks, setAllMyTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);

  // Load all tasks assigned to the current user across all projects
  const fetchMyTasks = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      const res = await api.getMyTasks();
      if (res && res.tasks) {
        setAllMyTasks(res.tasks);
      }
    } catch (err) {
      console.error('Failed to fetch personal tasks:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchMyTasks();
  }, [fetchMyTasks]);

  // Combine tasks from current project context and allMyTasks
  const mergedTasksMap = new Map<string, Task>();
  for (const t of allMyTasks) {
    mergedTasksMap.set(t.id, t);
  }
  for (const t of tasks) {
    if (t.assignee_id === user?.id || t.creator_id === user?.id) {
      mergedTasksMap.set(t.id, t);
    }
  }
  const myTasks = Array.from(mergedTasksMap.values());

  const completedColumn = columns.find((c) => c.title.toLowerCase().includes('completed'));
  const inProgressColumn = columns.find((c) => c.title.toLowerCase().includes('progress')) || columns[1];

  const handleToggleComplete = async (taskId: string, currentColId: string) => {
    try {
      const isAlreadyCompleted = completedColumn ? currentColId === completedColumn.id : false;
      const targetColId = isAlreadyCompleted ? (inProgressColumn?.id || columns[0]?.id || 'col-todo') : (completedColumn?.id || 'col-completed');
      const newProgress = isAlreadyCompleted ? 50 : 100;

      // Optimistic update
      setAllMyTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, column_id: targetColId, progress: newProgress } : t))
      );

      await updateTask(taskId, {
        column_id: targetColId,
        progress: newProgress,
      });

      fetchMyTasks();
    } catch (err) {
      console.error('Failed to toggle completion:', err);
    }
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title || isAdding) return;

    try {
      setIsAdding(true);
      setErrorMsg(null);

      const targetProjectId = currentProject?.id || (projects.length > 0 ? projects[0].id : undefined);
      const targetColId = columns[0]?.id || 'col-todo';

      const created = await createTask({
        project_id: targetProjectId,
        column_id: targetColId,
        title,
        assignee_id: user?.id,
        priority,
        phase: 'General Deliverable',
        due_date: new Date().toISOString().split('T')[0],
      });

      if (created) {
        setAllMyTasks((prev) => [created, ...prev]);
      }

      setQuickTitle('');
      fetchMyTasks();
    } catch (err: any) {
      console.error('Failed to create personal task:', err);
      setErrorMsg(err.message || 'Could not add to-do task. Please check server connection.');
    } finally {
      setIsAdding(false);
    }
  };

  const activeTasks = myTasks.filter((t) => {
    if (completedColumn) return t.column_id !== completedColumn.id;
    return t.progress < 100;
  });

  const doneTasks = myTasks.filter((t) => {
    if (completedColumn) return t.column_id === completedColumn.id;
    return t.progress >= 100;
  });

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-workspace-bg space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-workspace-border">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center font-bold">
              <CheckSquare className="w-4 h-4" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">My To-Do Tasks</h1>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-brand text-white shadow-sm">
              {activeTasks.length} pending
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Personal deliverables across projects assigned to <strong className="text-slate-800">{user?.name}</strong>.
          </p>
        </div>

        {/* Quick Add Form */}
        <form onSubmit={handleQuickAdd} className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="+ Add personal task..."
            disabled={isAdding}
            className="text-xs px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-brand w-64 bg-white shadow-sm disabled:opacity-50"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            disabled={isAdding}
            className="text-xs px-2.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-brand bg-white text-slate-700 shadow-sm disabled:opacity-50"
          >
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>
          <button
            type="submit"
            disabled={!quickTitle.trim() || isAdding}
            className="px-4 py-2 bg-brand hover:bg-brand-hover disabled:bg-slate-300 text-white text-xs font-semibold rounded-xl shadow-sm transition-all flex items-center space-x-1.5"
          >
            {isAdding ? (
              <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Error alert if any */}
      {errorMsg && (
        <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 flex items-center justify-between animate-fadeIn">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-red-500 hover:text-red-800 font-bold ml-2">✕</button>
        </div>
      )}

      {/* Active Tasks List */}
      <div className="bg-white rounded-xl border border-workspace-border shadow-card p-6">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center justify-between">
          <span>In Progress & Pending ({activeTasks.length})</span>
          {loading && <span className="text-[10px] text-slate-400">Syncing...</span>}
        </h3>

        {activeTasks.length === 0 ? (
          <div className="p-10 text-center flex flex-col items-center justify-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-brand/10 text-brand flex items-center justify-center">
              <CheckSquare className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-700">🎉 Great job! You have no pending tasks</p>
              <p className="text-xs text-slate-400 mt-1">
                Type in the box above to quickly record your personal tasks and deliverables.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {activeTasks.map((task) => (
              <div
                key={task.id}
                className="p-3.5 rounded-xl border border-slate-100 hover:border-brand/40 bg-slate-50/50 hover:bg-brand/5 flex items-center justify-between transition-all group"
              >
                <div className="flex items-center space-x-3 truncate pr-4">
                  <button
                    onClick={() => handleToggleComplete(task.id, task.column_id)}
                    title="Mark as completed"
                    className="w-5 h-5 rounded-md border border-slate-300 group-hover:border-brand flex items-center justify-center transition-colors shrink-0 bg-white"
                  >
                    <Check className="w-3.5 h-3.5 text-transparent group-hover:text-brand" />
                  </button>

                  <div
                    onClick={() => setSelectedTaskId(task.id)}
                    className="cursor-pointer truncate"
                  >
                    <span className="text-xs font-semibold text-slate-900 group-hover:text-brand transition-colors block truncate">
                      {task.title}
                    </span>
                    <div className="flex items-center space-x-2 mt-0.5">
                      <span className="text-[10px] text-slate-400 uppercase font-mono">{task.phase}</span>
                      {(task as any).project_title && (
                        <span className="text-[10px] text-brand/80 font-medium flex items-center space-x-1">
                          <FolderKanban className="w-2.5 h-2.5 inline" />
                          <span>{(task as any).project_title}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3 shrink-0">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      task.priority === 'Urgent'
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : task.priority === 'High'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {task.priority}
                  </span>
                  <span className="text-xs text-slate-500 font-medium flex items-center space-x-1">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    <span>{task.due_date || 'Today'}</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Completed Tasks List */}
      {doneTasks.length > 0 && (
        <div className="bg-white rounded-xl border border-workspace-border shadow-card p-6">
          <h3 className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-4 flex items-center">
            <CheckCircle2 className="w-4 h-4 mr-1.5" />
            Completed ({doneTasks.length})
          </h3>

          <div className="space-y-2">
            {doneTasks.map((task) => (
              <div
                key={task.id}
                className="p-3 rounded-xl border border-slate-100 bg-emerald-50/20 flex items-center justify-between"
              >
                <div className="flex items-center space-x-3 truncate pr-4">
                  <button
                    onClick={() => handleToggleComplete(task.id, task.column_id)}
                    title="Mark uncompleted"
                    className="w-5 h-5 rounded-md bg-emerald-500 text-white flex items-center justify-center shrink-0"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </button>
                  <span
                    onClick={() => setSelectedTaskId(task.id)}
                    className="text-xs font-medium text-slate-500 line-through truncate cursor-pointer hover:text-slate-800"
                  >
                    {task.title}
                  </span>
                </div>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                  Done
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
