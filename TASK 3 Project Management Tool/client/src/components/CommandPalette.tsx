import React, { useState, useEffect } from 'react';
import {
  Search,
  CheckSquare,
  FolderKanban,
  Kanban,
  ListOrdered,
  Calendar,
  Users2,
  Clock,
  Star,
  FileText,
  BarChart3,
  Activity,
  ArrowRight,
  X
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import { MainNavTab, ViewMode } from '../types';

export const CommandPalette: React.FC = () => {
  const {
    isCommandPaletteOpen,
    setIsCommandPaletteOpen,
    tasks,
    projects,
    selectProject,
    setSelectedTaskId,
    setMainNavTab,
    setViewMode,
  } = useProject();

  const [query, setQuery] = useState('');

  if (!isCommandPaletteOpen) return null;

  const filteredTasks = tasks.filter((t) =>
    t.title.toLowerCase().includes(query.toLowerCase()) ||
    t.tags?.some((tag) => tag.toLowerCase().includes(query.toLowerCase()))
  ).slice(0, 5);

  const filteredProjects = projects.filter((p) =>
    p.title.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 3);

  const navigationCommands: { label: string; tab: MainNavTab; viewMode?: ViewMode; icon: any; category: string }[] = [
    { label: 'Go to Dashboard', tab: 'dashboard', icon: BarChart3, category: 'Navigation' },
    { label: 'Go to My To-Do', tab: 'todo', icon: CheckSquare, category: 'Navigation' },
    { label: 'Go to Request Forms', tab: 'requests', icon: FileText, category: 'Navigation' },
    { label: 'Go to Timesheets', tab: 'timesheets', icon: Clock, category: 'Navigation' },
    { label: 'Go to Reports & Analytics', tab: 'reports', icon: BarChart3, category: 'Navigation' },
    { label: 'Go to Calendars', tab: 'calendars', icon: Calendar, category: 'Navigation' },
    { label: 'Go to Workloads', tab: 'workloads', icon: Users2, category: 'Navigation' },
    { label: 'Go to Streams (Live Feed)', tab: 'streams', icon: Activity, category: 'Navigation' },
    { label: 'Go to Starred Tasks', tab: 'starred', icon: Star, category: 'Navigation' },
    { label: 'Switch to Kanban Board', tab: 'project', viewMode: 'board', icon: Kanban, category: 'Views' },
    { label: 'Switch to List View', tab: 'project', viewMode: 'list', icon: ListOrdered, category: 'Views' },
    { label: 'Switch to Gantt & Timeline', tab: 'project', viewMode: 'gantt', icon: Calendar, category: 'Views' },
  ];

  const matchedCommands = navigationCommands.filter((cmd) =>
    cmd.label.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 5);

  const handleSelectNav = (tab: MainNavTab, viewMode?: ViewMode) => {
    setMainNavTab(tab);
    if (viewMode) setViewMode(viewMode);
    setIsCommandPaletteOpen(false);
  };

  const handleSelectTask = (taskId: string) => {
    setSelectedTaskId(taskId);
    setIsCommandPaletteOpen(false);
  };

  const handleSelectProject = (projectId: string) => {
    selectProject(projectId);
    setMainNavTab('project');
    setIsCommandPaletteOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-start justify-center pt-20 p-4">
      <div
        className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="relative flex items-center px-4 py-3 border-b border-slate-100 bg-slate-50/50">
          <Search className="w-5 h-5 text-slate-400 mr-3" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, task title, or navigate..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
          />
          <button
            onClick={() => setIsCommandPaletteOpen(false)}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-2 divide-y divide-slate-100">
          {/* Quick Navigation Commands */}
          {matchedCommands.length > 0 && (
            <div className="py-2">
              <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Quick Actions & Navigation
              </div>
              {matchedCommands.map((cmd, i) => {
                const Icon = cmd.icon;
                return (
                  <button
                    key={i}
                    onClick={() => handleSelectNav(cmd.tab, cmd.viewMode)}
                    className="w-full px-3 py-2 rounded-lg text-xs flex items-center justify-between hover:bg-brand/10 hover:text-brand text-slate-700 transition-colors"
                  >
                    <div className="flex items-center space-x-2.5">
                      <Icon className="w-4 h-4 text-slate-400" />
                      <span className="font-medium">{cmd.label}</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                );
              })}
            </div>
          )}

          {/* Tasks Results */}
          {filteredTasks.length > 0 && (
            <div className="py-2">
              <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Tasks ({filteredTasks.length})
              </div>
              {filteredTasks.map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleSelectTask(t.id)}
                  className="w-full px-3 py-2 rounded-lg text-xs flex items-center justify-between hover:bg-brand/10 hover:text-brand text-slate-700 transition-colors text-left"
                >
                  <div className="flex items-center space-x-2.5 truncate">
                    <CheckSquare className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="font-semibold text-slate-900 truncate">{t.title}</span>
                    <span className="text-[10px] text-slate-400 shrink-0 uppercase font-mono">({t.phase})</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-slate-100 text-slate-600 shrink-0">
                    {t.priority}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Projects Results */}
          {filteredProjects.length > 0 && (
            <div className="py-2">
              <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Projects
              </div>
              {filteredProjects.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleSelectProject(p.id)}
                  className="w-full px-3 py-2 rounded-lg text-xs flex items-center justify-between hover:bg-brand/10 hover:text-brand text-slate-700 transition-colors"
                >
                  <div className="flex items-center space-x-2.5 truncate">
                    <FolderKanban className="w-4 h-4 text-brand shrink-0" />
                    <span className="font-semibold text-slate-900 truncate">{p.title}</span>
                  </div>
                  <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
                    {p.health}
                  </span>
                </button>
              ))}
            </div>
          )}

          {matchedCommands.length === 0 && filteredTasks.length === 0 && filteredProjects.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-400">
              No matching commands or tasks found for "{query}".
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>Navigate with mouse or arrows</span>
          <span>Press ESC to close</span>
        </div>
      </div>
    </div>
  );
};

