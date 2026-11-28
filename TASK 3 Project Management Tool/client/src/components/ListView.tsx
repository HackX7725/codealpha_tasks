import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Clock,
  CheckCircle2,
  Calendar,
  Plus,
  MoreVertical,
  CheckSquare
} from 'lucide-react';
import { Task, Column } from '../types';
import { useProject } from '../context/ProjectContext';

export const ListView: React.FC = () => {
  const { tasks, columns, setSelectedTaskId, searchQuery, assigneeFilter, priorityFilter } = useProject();

  // Distinct phases
  const phases = ['Kickoff', 'Research & Interviews', 'Wireframing', 'Visual Design System', 'Prototyping & Testing', 'General'];

  // Collapsed phases state
  const [collapsedPhases, setCollapsedPhases] = useState<Record<string, boolean>>({});

  const togglePhase = (phase: string) => {
    setCollapsedPhases((prev) => ({ ...prev, [phase]: !prev[phase] }));
  };

  const filteredTasks = tasks.filter((task) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = task.title.toLowerCase().includes(q);
      const matchDesc = task.description?.toLowerCase().includes(q);
      const matchTags = task.tags?.some((t) => t.toLowerCase().includes(q));
      if (!matchTitle && !matchDesc && !matchTags) return false;
    }
    if (assigneeFilter && task.assignee_id !== assigneeFilter) return false;
    if (priorityFilter && task.priority !== priorityFilter) return false;
    return true;
  });

  const getColumnTitle = (colId: string) => {
    const col = columns.find((c) => c.id === colId);
    return col ? col.title : 'To Do';
  };

  const getStatusBadge = (colId: string) => {
    const title = getColumnTitle(colId).toLowerCase();
    if (title.includes('completed') || title.includes('done')) {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (title.includes('progress')) {
      return 'bg-brand/10 text-brand border-brand/20';
    }
    if (title.includes('review')) {
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'Urgent':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'High':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Medium':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Low':
        return 'bg-slate-50 text-slate-700 border-slate-200';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-workspace-bg">
      <div className="bg-white rounded-xl border border-workspace-border shadow-card overflow-hidden">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 px-6 py-3.5 bg-slate-50/80 border-b border-workspace-border text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          <div className="col-span-4">Task Name & Details</div>
          <div className="col-span-2">Assignee</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-1">Priority</div>
          <div className="col-span-1">Due Date</div>
          <div className="col-span-2 text-right">Progress</div>
        </div>

        {/* Phase Groups */}
        <div className="divide-y divide-slate-100">
          {phases.map((phase) => {
            const phaseTasks = filteredTasks.filter((t) => t.phase === phase);
            if (phaseTasks.length === 0) return null;

            const isCollapsed = collapsedPhases[phase];
            const completedCount = phaseTasks.filter((t) => getColumnTitle(t.column_id).toLowerCase().includes('completed')).length;

            return (
              <div key={phase} className="bg-white">
                {/* Collapsible Phase Header Row */}
                <div
                  onClick={() => togglePhase(phase)}
                  className="px-6 py-2.5 bg-slate-50/40 hover:bg-slate-100/60 flex items-center justify-between cursor-pointer transition-colors border-b border-slate-100"
                >
                  <div className="flex items-center space-x-2.5">
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                    <span className="font-bold text-xs text-slate-800 tracking-tight">{phase}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200/70 text-slate-600">
                      {phaseTasks.length} {phaseTasks.length === 1 ? 'task' : 'tasks'}
                    </span>
                  </div>

                  <div className="text-[11px] font-medium text-slate-500">
                    {completedCount} of {phaseTasks.length} completed
                  </div>
                </div>

                {/* Task Rows */}
                {!isCollapsed && (
                  <div className="divide-y divide-slate-100">
                    {phaseTasks.map((task) => (
                      <div
                        key={task.id}
                        onClick={() => setSelectedTaskId(task.id)}
                        className="grid grid-cols-12 gap-4 px-6 py-3 items-center hover:bg-brand/5 cursor-pointer transition-colors group"
                      >
                        {/* Task Title & Tags */}
                        <div className="col-span-4 flex items-center space-x-3">
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 ${
                              task.progress === 100 ? 'text-status-completed' : 'text-slate-300 group-hover:text-brand'
                            }`}
                          />
                          <div className="truncate">
                            <span className="text-xs font-semibold text-slate-900 group-hover:text-brand transition-colors truncate block">
                              {task.title}
                            </span>
                            {task.tags && task.tags.length > 0 && (
                              <div className="flex gap-1 mt-0.5">
                                {task.tags.map((t, i) => (
                                  <span key={i} className="text-[10px] text-slate-400">
                                    #{t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Assignee */}
                        <div className="col-span-2 flex items-center space-x-2">
                          {task.assignee_avatar ? (
                            <img
                              src={task.assignee_avatar}
                              alt={task.assignee_name || 'Assignee'}
                              className="w-6 h-6 rounded-full object-cover ring-1 ring-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-full border border-dashed border-slate-300 flex items-center justify-center text-[10px] text-slate-400 shrink-0">
                              ?
                            </div>
                          )}
                          <span className="text-xs text-slate-700 truncate font-medium">
                            {task.assignee_name || 'Unassigned'}
                          </span>
                        </div>

                        {/* Status */}
                        <div className="col-span-2">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${getStatusBadge(
                              task.column_id
                            )}`}
                          >
                            {getColumnTitle(task.column_id)}
                          </span>
                        </div>

                        {/* Priority */}
                        <div className="col-span-1">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold border ${getPriorityBadge(
                              task.priority
                            )}`}
                          >
                            {task.priority}
                          </span>
                        </div>

                        {/* Due Date */}
                        <div className="col-span-1 text-xs text-slate-600 font-medium whitespace-nowrap">
                          {task.due_date || '—'}
                        </div>

                        {/* Progress Bar */}
                        <div className="col-span-2 flex items-center justify-end space-x-3">
                          <div className="w-24 bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                task.progress === 100 ? 'bg-status-completed' : 'bg-brand'
                              }`}
                              style={{ width: `${task.progress}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-slate-700 w-8 text-right">
                            {task.progress}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

