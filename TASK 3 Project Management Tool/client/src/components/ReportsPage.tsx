import React from 'react';
import {
  BarChart3,
  Download,
  PieChart,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileSpreadsheet,
  TrendingUp
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';

export const ReportsPage: React.FC = () => {
  const { currentProject, tasks, members, columns } = useProject();

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => {
    const col = columns.find((c) => c.id === t.column_id);
    return col && col.title.toLowerCase().includes('completed');
  }).length;
  const inProgressTasks = tasks.filter((t) => {
    const col = columns.find((c) => c.id === t.column_id);
    return col && col.title.toLowerCase().includes('progress');
  }).length;

  const phases = ['Kickoff', 'Research & Interviews', 'Wireframing', 'Visual Design System', 'Prototyping & Testing'];

  const exportCSV = () => {
    const headers = ['ID', 'Title', 'Phase', 'Priority', 'Progress (%)', 'Assignee', 'Due Date'];
    const rows = tasks.map((t) => [
      t.id,
      `"${t.title.replace(/"/g, '""')}"`,
      `"${t.phase}"`,
      t.priority,
      t.progress,
      `"${t.assignee_name || 'Unassigned'}"`,
      t.due_date || 'N/A',
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Taskmanly_Report_${currentProject?.title || 'Project'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-workspace-bg space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-workspace-border">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center font-bold">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Project Reports & Analytics</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Executive velocity metrics, stage completion breakdowns, and downloadable delivery summaries.
          </p>
        </div>

        <button
          onClick={exportCSV}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/20 flex items-center space-x-2 transition-all"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV Report</span>
        </button>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Phase Breakdown */}
        <div className="bg-white p-6 rounded-xl border border-workspace-border shadow-card space-y-4">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center">
            <TrendingUp className="w-4 h-4 mr-2 text-brand" />
            Phase Completion Breakdown
          </h3>

          <div className="space-y-4">
            {phases.map((phase) => {
              const phaseTasks = tasks.filter((t) => t.phase === phase);
              const phaseCompleted = phaseTasks.filter((t) => {
                const col = columns.find((c) => c.id === t.column_id);
                return col && col.title.toLowerCase().includes('completed');
              }).length;
              const percent = phaseTasks.length > 0 ? Math.round((phaseCompleted / phaseTasks.length) * 100) : 0;

              return (
                <div key={phase} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{phase}</span>
                    <span className="font-bold text-slate-600">
                      {phaseCompleted}/{phaseTasks.length} ({percent}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        percent === 100 ? 'bg-status-completed' : 'bg-brand'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Priority & Status Distribution */}
        <div className="bg-white p-6 rounded-xl border border-workspace-border shadow-card space-y-4">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center">
            <PieChart className="w-4 h-4 mr-2 text-brand" />
            Priority Health Distribution
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-red-100 bg-red-50/50">
              <span className="text-[10px] font-bold text-red-600 uppercase">Urgent</span>
              <div className="text-2xl font-black text-red-700 mt-1">
                {tasks.filter((t) => t.priority === 'Urgent').length}
              </div>
              <span className="text-[10px] text-red-500">Requires blocker removal</span>
            </div>

            <div className="p-4 rounded-xl border border-amber-100 bg-amber-50/50">
              <span className="text-[10px] font-bold text-amber-600 uppercase">High Priority</span>
              <div className="text-2xl font-black text-amber-700 mt-1">
                {tasks.filter((t) => t.priority === 'High').length}
              </div>
              <span className="text-[10px] text-amber-500">Scheduled for Q4 release</span>
            </div>

            <div className="p-4 rounded-xl border border-blue-100 bg-blue-50/50">
              <span className="text-[10px] font-bold text-blue-600 uppercase">Medium Priority</span>
              <div className="text-2xl font-black text-blue-700 mt-1">
                {tasks.filter((t) => t.priority === 'Medium').length}
              </div>
              <span className="text-[10px] text-blue-500">Core milestone scope</span>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
              <span className="text-[10px] font-bold text-slate-600 uppercase">Low Priority</span>
              <div className="text-2xl font-black text-slate-700 mt-1">
                {tasks.filter((t) => t.priority === 'Low').length}
              </div>
              <span className="text-[10px] text-slate-500">Backlog backlog improvements</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

