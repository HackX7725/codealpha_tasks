import React from 'react';
import { Users, CheckCircle2, Clock, AlertTriangle, TrendingUp } from 'lucide-react';
import { useProject } from '../context/ProjectContext';

export const WorkloadView: React.FC = () => {
  const { tasks, members, columns } = useProject();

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

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-workspace-bg space-y-6">
      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-xl border border-workspace-border shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Overall Progress</span>
            <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mb-1">{completionRate}%</div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div className="bg-brand h-full rounded-full" style={{ width: `${completionRate}%` }} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-workspace-border shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Completed Tasks</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mb-1">{completedTasks} / {totalTasks}</div>
          <div className="text-xs text-slate-500">Tasks verified & delivered</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-workspace-border shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">In Progress</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mb-1">{inProgressTasks}</div>
          <div className="text-xs text-slate-500">Active design & development</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-workspace-border shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Urgent Attention</span>
            <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-red-600 mb-1">{urgentTasks}</div>
          <div className="text-xs text-slate-500">Requires review today</div>
        </div>
      </div>

      {/* Member Capacity & Assignments */}
      <div className="bg-white rounded-xl border border-workspace-border shadow-card p-6">
        <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center">
          <Users className="w-4 h-4 mr-2 text-brand" />
          Team Workload Distribution
        </h3>

        <div className="space-y-4">
          {members.map((member) => {
            const memberTasks = tasks.filter((t) => t.assignee_id === member.id);
            const memberCompleted = memberTasks.filter((t) => {
              const col = columns.find((c) => c.id === t.column_id);
              return col && col.title.toLowerCase().includes('completed');
            }).length;
            const percentage = memberTasks.length > 0 ? Math.round((memberCompleted / memberTasks.length) * 100) : 0;

            return (
              <div key={member.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center space-x-3">
                  <img
                    src={member.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                    alt={member.name}
                    className="w-10 h-10 rounded-full object-cover ring-2 ring-white shadow-sm"
                  />
                  <div>
                    <div className="font-bold text-xs text-slate-900">{member.name}</div>
                    <div className="text-[11px] text-slate-500">{member.title || member.role}</div>
                  </div>
                </div>

                <div className="flex items-center space-x-6 w-full sm:w-auto justify-between sm:justify-end">
                  <div className="text-right">
                    <span className="text-xs font-bold text-slate-800">{memberTasks.length} tasks</span>
                    <span className="text-[11px] text-slate-500 block">({memberCompleted} done)</span>
                  </div>

                  <div className="w-32 bg-slate-200 h-2.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${percentage === 100 ? 'bg-status-completed' : 'bg-brand'}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <span className="text-xs font-bold text-slate-700 w-10 text-right">{percentage}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

