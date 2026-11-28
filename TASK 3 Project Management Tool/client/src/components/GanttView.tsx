import React from 'react';
import { Calendar, Clock, ChevronRight, Layers } from 'lucide-react';
import { useProject } from '../context/ProjectContext';

export const GanttView: React.FC = () => {
  const { tasks, setSelectedTaskId } = useProject();

  // Distinct phases
  const phases = ['Kickoff', 'Research & Interviews', 'Wireframing', 'Visual Design System', 'Prototyping & Testing'];

  // Demo calendar timeline weeks for October & November 2026
  const timelineWeeks = [
    { label: 'Oct 12 - Oct 18', startDay: 12, endDay: 18, month: 'Oct' },
    { label: 'Oct 19 - Oct 25', startDay: 19, endDay: 25, month: 'Oct' },
    { label: 'Oct 26 - Nov 01', startDay: 26, endDay: 31, month: 'Oct' },
    { label: 'Nov 02 - Nov 08', startDay: 1, endDay: 8, month: 'Nov' },
    { label: 'Nov 09 - Nov 15', startDay: 9, endDay: 15, month: 'Nov' },
    { label: 'Nov 16 - Nov 22', startDay: 16, endDay: 22, month: 'Nov' },
  ];

  // Helper to calculate mock horizontal position based on task phase
  const getGanttSpan = (phase: string, progress: number) => {
    switch (phase) {
      case 'Kickoff':
        return { left: '4%', width: '15%', color: '#10B981' };
      case 'Research & Interviews':
        return { left: '16%', width: '18%', color: '#10B981' };
      case 'Wireframing':
        return { left: '32%', width: '22%', color: '#EAB308' };
      case 'Visual Design System':
        return { left: '44%', width: '25%', color: '#4C4DDC' };
      case 'Prototyping & Testing':
        return { left: '60%', width: '32%', color: '#4C4DDC' };
      default:
        return { left: '20%', width: '20%', color: '#6B7280' };
    }
  };

  return (
    <div className="flex-1 overflow-x-auto p-6 bg-workspace-bg">
      <div className="bg-white rounded-xl border border-workspace-border shadow-card min-w-[950px] overflow-hidden">
        {/* Timeline Header */}
        <div className="grid grid-cols-12 bg-slate-50 border-b border-workspace-border">
          <div className="col-span-4 px-6 py-3 text-xs font-bold text-slate-700 uppercase tracking-wider border-r border-slate-200">
            Phase / Deliverable
          </div>
          <div className="col-span-8 grid grid-cols-6 divide-x divide-slate-200">
            {timelineWeeks.map((week, idx) => (
              <div key={idx} className="py-2.5 px-2 text-center">
                <span className="block text-[11px] font-bold text-slate-800">{week.month}</span>
                <span className="block text-[10px] text-slate-400 font-medium">{week.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Phase Timeline Groups */}
        <div className="divide-y divide-slate-100">
          {phases.map((phase) => {
            const phaseTasks = tasks.filter((t) => t.phase === phase);
            if (phaseTasks.length === 0) return null;

            return (
              <div key={phase} className="bg-white">
                {/* Phase Section Title */}
                <div className="px-6 py-2 bg-slate-50/60 border-b border-slate-100 flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-brand" />
                  <span className="text-xs font-bold text-slate-900">{phase}</span>
                </div>

                {/* Task Gantt Rows */}
                {phaseTasks.map((task) => {
                  const span = getGanttSpan(task.phase, task.progress);

                  return (
                    <div
                      key={task.id}
                      onClick={() => setSelectedTaskId(task.id)}
                      className="grid grid-cols-12 items-center hover:bg-slate-50/80 cursor-pointer transition-colors group"
                    >
                      {/* Left: Task Name & Assignee */}
                      <div className="col-span-4 px-6 py-3 border-r border-slate-200 flex items-center justify-between">
                        <div className="truncate pr-3">
                          <span className="text-xs font-semibold text-slate-900 group-hover:text-brand transition-colors truncate block">
                            {task.title}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {task.start_date || 'Oct 15'} → {task.due_date || 'Nov 15'}
                          </span>
                        </div>
                        {task.assignee_avatar && (
                          <img
                            src={task.assignee_avatar}
                            alt=""
                            className="w-5 h-5 rounded-full object-cover shrink-0"
                          />
                        )}
                      </div>

                      {/* Right: Gantt Visual Bar */}
                      <div className="col-span-8 px-4 py-2 relative h-12 flex items-center">
                        {/* Background Grid Lines */}
                        <div className="absolute inset-0 grid grid-cols-6 pointer-events-none divide-x divide-slate-100">
                          <div /><div /><div /><div /><div /><div />
                        </div>

                        {/* Interactive Timeline Bar */}
                        <div
                          className="absolute h-7 rounded-lg shadow-sm flex items-center px-2.5 text-[11px] font-bold text-white transition-all hover:brightness-105"
                          style={{
                            left: span.left,
                            width: span.width,
                            backgroundColor: span.color,
                          }}
                        >
                          <span className="truncate">{task.progress}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

