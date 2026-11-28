import React from 'react';
import {
  Kanban,
  ListOrdered,
  Calendar,
  Users2,
  GitCommit,
  GanttChartSquare,
  Workflow
} from 'lucide-react';
import { ViewMode } from '../types';
import { useProject } from '../context/ProjectContext';

export const ViewSwitcher: React.FC = () => {
  const { viewMode, setViewMode } = useProject();

  const tabs: { id: ViewMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'board', label: 'Kanban Board', icon: Kanban },
    { id: 'list', label: 'List View', icon: ListOrdered },
    { id: 'gantt', label: 'Gantt & Timeline', icon: GanttChartSquare },
    { id: 'workload', label: 'Workload & Team', icon: Users2 },
    { id: 'calendar', label: 'Calendar', icon: Calendar },
  ];

  return (
    <div className="bg-white border-b border-workspace-border px-6 flex items-center justify-between select-none shrink-0">
      <div className="flex items-center space-x-1 overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = viewMode === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setViewMode(tab.id)}
              className={`flex items-center space-x-2 py-3 px-3.5 border-b-2 text-xs font-semibold transition-all whitespace-nowrap ${
                isActive
                  ? 'border-brand text-brand'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-brand' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

