import React from 'react';
import {
  TrendingUp,
  CheckCircle2,
  Clock,
  AlertCircle,
  FolderKanban,
  Users,
  Plus,
  ArrowUpRight,
  Calendar,
  Sparkles,
  Zap,
  Activity
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import { useAuth } from '../context/AuthContext';

interface DashboardPageProps {
  onOpenCreateTask: () => void;
  onOpenCreateProject: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onOpenCreateTask, onOpenCreateProject }) => {
  const { currentProject, projects, tasks, members, columns, setSelectedTaskId, setMainNavTab } = useProject();
  const { user } = useAuth();

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => {
    const col = columns.find((c) => c.id === t.column_id);
    return col && col.title.toLowerCase().includes('completed');
  }).length;
  const inProgressTasks = tasks.filter((t) => {
    const col = columns.find((c) => c.id === t.column_id);
    return col && col.title.toLowerCase().includes('progress');
  }).length;
  const urgentTasks = tasks.filter((t) => t.priority === 'Urgent').length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const urgentList = tasks.filter((t) => t.priority === 'Urgent' || t.priority === 'High').slice(0, 5);

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-workspace-bg space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#0F0F1A] via-[#1A1B30] to-[#252642] p-6 sm:p-8 rounded-2xl text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-[#2B2C4D]">
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-brand text-white shadow-sm">
              EXECUTIVE OVERVIEW
            </span>
            <span className="text-slate-400 text-xs">Q4 2026 Milestone Cycle</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            Welcome back, {user?.name || 'Lead Designer'} 👋
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
            All systems in <strong className="text-white">{currentProject?.title}</strong> are operating smoothly. You have <strong className="text-brand-300">{tasks.filter(t => t.assignee_id === user?.id).length} active deliverables</strong> assigned to you today.
          </p>
        </div>

        <div className="flex items-center space-x-3 shrink-0">
          <button
            onClick={onOpenCreateTask}
            className="px-4 py-2.5 bg-brand hover:bg-brand-hover active:scale-[0.98] text-white text-xs font-bold rounded-xl shadow-md shadow-brand/30 flex items-center space-x-2 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Deliverable</span>
          </button>
          <button
            onClick={() => setMainNavTab('project')}
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-xl border border-white/20 flex items-center space-x-2 transition-all"
          >
            <span>Open Board</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-xl border border-workspace-border shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Overall Velocity</span>
            <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mb-1">{completionRate}%</div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div className="bg-brand h-full rounded-full transition-all duration-500" style={{ width: `${completionRate}%` }} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-workspace-border shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Completed</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mb-1">{completedTasks} / {totalTasks}</div>
          <div className="text-xs text-slate-500">Verified & approved tasks</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-workspace-border shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">In Progress</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mb-1">{inProgressTasks}</div>
          <div className="text-xs text-slate-500">Active engineering & design</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-workspace-border shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Urgent Deliverables</span>
            <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-red-600 mb-1">{urgentTasks}</div>
          <div className="text-xs text-slate-500">Scheduled for immediate review</div>
        </div>
      </div>

      {/* Main Grid: Urgent Tasks & Portfolio Health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Urgent Attention Table */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-workspace-border shadow-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Priority & Urgent Deliverables</h3>
              <p className="text-xs text-slate-500">Tasks requiring immediate attention or review</p>
            </div>
            <button
              onClick={() => setMainNavTab('starred')}
              className="text-xs font-semibold text-brand hover:underline"
            >
              View Starred →
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {urgentList.map((task) => (
              <div
                key={task.id}
                onClick={() => setSelectedTaskId(task.id)}
                className="py-3 flex items-center justify-between hover:bg-slate-50 rounded-lg px-2 cursor-pointer transition-colors group"
              >
                <div className="flex items-center space-x-3 truncate pr-4">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    task.priority === 'Urgent' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}>
                    {task.priority}
                  </span>
                  <div className="truncate">
                    <span className="text-xs font-semibold text-slate-900 group-hover:text-brand transition-colors block truncate">
                      {task.title}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase font-mono">{task.phase}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-3 shrink-0">
                  <span className="text-xs text-slate-500 font-medium">{task.due_date || 'Nov 15'}</span>
                  {task.assignee_avatar ? (
                    <img src={task.assignee_avatar} alt="" className="w-6 h-6 rounded-full object-cover" />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center text-[10px]">?</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Portfolio & Quick Access */}
        <div className="bg-white rounded-xl border border-workspace-border shadow-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-slate-900">Active Portfolios</h3>
              <button onClick={onOpenCreateProject} className="text-xs text-brand font-semibold hover:underline">
                + New
              </button>
            </div>

            <div className="space-y-3">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  onClick={() => {
                    setMainNavTab('project');
                  }}
                  className="p-3 rounded-xl border border-slate-200 hover:border-brand/40 bg-slate-50/50 hover:bg-brand/5 cursor-pointer transition-all"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-slate-900 truncate">{proj.title}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                      {proj.health}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-2">{proj.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 mt-6">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Quick Actions</h4>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setMainNavTab('timesheets')}
                className="p-2.5 rounded-lg border border-slate-200 hover:border-brand/30 hover:bg-slate-50 text-xs font-semibold text-slate-700 text-left transition-all"
              >
                ⏱️ Log Timesheet
              </button>
              <button
                onClick={() => setMainNavTab('requests')}
                className="p-2.5 rounded-lg border border-slate-200 hover:border-brand/30 hover:bg-slate-50 text-xs font-semibold text-slate-700 text-left transition-all"
              >
                📝 Submit Request
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

