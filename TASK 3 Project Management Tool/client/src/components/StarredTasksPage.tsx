import React from 'react';
import {
  Star,
  CheckCircle2,
  Clock,
  Calendar,
  AlertCircle,
  Tag
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';

export const StarredTasksPage: React.FC = () => {
  const { tasks, toggleStarTask, setSelectedTaskId } = useProject();

  const starredTasks = tasks.filter((t) => t.is_starred === 1);

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-workspace-bg space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-workspace-border">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-500 flex items-center justify-center font-bold">
              <Star className="w-4 h-4 fill-amber-500" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Starred & Favorited Deliverables</h1>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
              {starredTasks.length} starred
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Quick priority bookmarks for key deliverables across your portfolio.
          </p>
        </div>
      </div>

      {/* Starred List */}
      <div className="bg-white rounded-xl border border-workspace-border shadow-card p-6">
        {starredTasks.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs space-y-2">
            <Star className="w-8 h-8 mx-auto text-slate-300" />
            <p>No starred tasks yet. Click the star icon on any task card to pin it here!</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {starredTasks.map((task) => (
              <div
                key={task.id}
                className="py-4 flex items-center justify-between hover:bg-slate-50/80 px-3 rounded-xl transition-colors group cursor-pointer"
              >
                <div className="flex items-center space-x-3.5 truncate pr-4">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleStarTask(task.id);
                    }}
                    title="Unstar task"
                    className="p-1 text-amber-400 hover:text-slate-400 transition-colors"
                  >
                    <Star className="w-4 h-4 fill-amber-400" />
                  </button>

                  <div
                    onClick={() => setSelectedTaskId(task.id)}
                    className="truncate"
                  >
                    <span className="text-xs font-bold text-slate-900 group-hover:text-brand transition-colors block truncate">
                      {task.title}
                    </span>
                    <div className="flex items-center space-x-2 text-[10px] text-slate-400 mt-0.5">
                      <span className="uppercase font-mono">{task.phase}</span>
                      <span>•</span>
                      <span>{task.due_date ? `Due ${task.due_date}` : 'No deadline'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-4 shrink-0">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    task.priority === 'Urgent' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {task.priority}
                  </span>

                  <div className="w-20 bg-slate-100 h-1.5 rounded-full overflow-hidden hidden sm:block">
                    <div className="bg-brand h-full rounded-full" style={{ width: `${task.progress}%` }} />
                  </div>

                  {task.assignee_avatar ? (
                    <img
                      src={task.assignee_avatar}
                      alt=""
                      className="w-6 h-6 rounded-full object-cover ring-1 ring-slate-200"
                    />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-slate-100 text-[10px] text-slate-400 flex items-center justify-center font-bold">
                      ?
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

