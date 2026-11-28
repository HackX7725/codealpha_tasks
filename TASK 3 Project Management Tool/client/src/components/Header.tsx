import React, { useState } from 'react';
import {
  Plus,
  Zap,
  SlidersHorizontal,
  Share2,
  Bell,
  ChevronRight,
  Search,
  Filter
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import { AutomationModal } from './AutomationModal';
import { CustomizeModal } from './CustomizeModal';
import { ShareModal } from './ShareModal';

interface HeaderProps {
  onOpenCreateTask: () => void;
  onToggleNotifications: () => void;
  unreadCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenCreateTask,
  onToggleNotifications,
  unreadCount,
}) => {
  const { currentProject, activeViewers, searchQuery, setSearchQuery, assigneeFilter, setAssigneeFilter, priorityFilter, setPriorityFilter, members } = useProject();
  const [showFilters, setShowFilters] = useState(false);

  // Modals for the top buttons
  const [isAutomationOpen, setIsAutomationOpen] = useState(false);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  const getHealthBadgeStyle = (health?: string) => {
    switch (health) {
      case 'Delayed':
        return {
          pill: 'bg-red-50 text-red-700 border-red-200/80 hover:bg-red-100',
          dot: 'bg-red-500',
        };
      case 'At risk':
        return {
          pill: 'bg-amber-50 text-amber-700 border-amber-200/80 hover:bg-amber-100',
          dot: 'bg-amber-500',
        };
      default:
        return {
          pill: 'bg-emerald-50 text-emerald-700 border-emerald-200/60 hover:bg-emerald-100',
          dot: 'bg-emerald-500',
        };
    }
  };

  const healthStyle = getHealthBadgeStyle(currentProject?.health);

  return (
    <header className="bg-white border-b border-workspace-border shrink-0 select-none">
      {/* Top Breadcrumb & Actions Bar */}
      <div className="px-6 py-3 flex items-center justify-between">
        {/* Left: Breadcrumbs & Status Health Pill */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center text-sm font-medium text-slate-500">
            <span>{currentProject?.category || 'Portfolios'}</span>
            <ChevronRight className="w-4 h-4 mx-1.5 text-slate-400" />
            <span className="font-bold text-slate-900 text-base">{currentProject?.title || 'Loading project...'}</span>
          </div>

          {/* Dynamic Health Indicator Pill */}
          <div
            onClick={() => setIsCustomizeOpen(true)}
            title="Click to customize project health & settings"
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border shadow-sm cursor-pointer transition-colors ${healthStyle.pill}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full mr-1.5 animate-pulse ${healthStyle.dot}`} />
            <span>{currentProject?.health || 'On track'}</span>
          </div>
        </div>

        {/* Right: Actions, Real-time Viewers, Notification Bell */}
        <div className="flex items-center space-x-3">
          {/* Real-time Socket.IO Active Viewers Stack */}
          {activeViewers.length > 0 && (
            <div className="hidden md:flex items-center space-x-2 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg">
              <span className="text-[11px] font-medium text-slate-500 flex items-center">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5" />
                Live:
              </span>
              <div className="flex -space-x-1.5 overflow-hidden">
                {activeViewers.map((viewer) => (
                  <img
                    key={viewer.id}
                    title={`${viewer.name} (Active)`}
                    src={viewer.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                    alt={viewer.name}
                    className="inline-block h-6 w-6 rounded-full ring-2 ring-white object-cover"
                  />
                ))}
              </div>
            </div>
          )}

          {/* Automation Control Button */}
          <button
            onClick={() => setIsAutomationOpen(true)}
            className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 rounded-lg transition-all shadow-sm active:scale-95"
            title="Configure workflow automations"
          >
            <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            <span>Automation</span>
          </button>

          {/* Customize Control Button */}
          <button
            onClick={() => setIsCustomizeOpen(true)}
            className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 rounded-lg transition-all shadow-sm active:scale-95"
            title="Customize columns and board settings"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
            <span>Customize</span>
          </button>

          {/* Share Control Button */}
          <button
            onClick={() => setIsShareOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 rounded-lg transition-all shadow-sm active:scale-95"
            title="Share project with team members"
          >
            <Share2 className="w-3.5 h-3.5 text-slate-500" />
            <span>Share</span>
          </button>

          {/* Notification Bell with Badge */}
          <button
            onClick={onToggleNotifications}
            className="relative p-2 text-slate-600 hover:text-brand hover:bg-slate-100 rounded-lg transition-colors"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[18px] h-[18px] flex items-center justify-center px-1 text-[10px] font-bold text-white bg-red-500 rounded-full ring-2 ring-white animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Primary '+ Add work' Button in Royal Electric Blue #4C4DDC */}
          <button
            onClick={onOpenCreateTask}
            className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-bold text-white bg-brand hover:bg-brand-hover active:scale-[0.98] rounded-lg shadow-md shadow-brand/25 transition-all"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>+ Add work</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="px-6 py-2 bg-slate-50/70 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-3 flex-1 max-w-lg">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter tasks by name, tag, or description..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand text-slate-800 placeholder-slate-400 shadow-sm"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* Toggle Filter Dropdowns */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-all ${
              showFilters || assigneeFilter || priorityFilter
                ? 'bg-brand/10 border-brand/30 text-brand font-semibold'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filters</span>
            {(assigneeFilter || priorityFilter) && (
              <span className="w-1.5 h-1.5 rounded-full bg-brand ml-1" />
            )}
          </button>
        </div>

        {/* Filter Pills */}
        {showFilters && (
          <div className="flex items-center space-x-2 py-1 animate-fadeIn">
            {/* Assignee Filter */}
            <select
              value={assigneeFilter || ''}
              onChange={(e) => setAssigneeFilter(e.target.value || null)}
              className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 focus:outline-none focus:border-brand"
            >
              <option value="">All Assignees</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>

            {/* Priority Filter */}
            <select
              value={priorityFilter || ''}
              onChange={(e) => setPriorityFilter(e.target.value || null)}
              className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 focus:outline-none focus:border-brand"
            >
              <option value="">All Priorities</option>
              <option value="Urgent">Urgent</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            {(assigneeFilter || priorityFilter) && (
              <button
                onClick={() => {
                  setAssigneeFilter(null);
                  setPriorityFilter(null);
                }}
                className="text-[11px] text-slate-500 hover:text-red-500 underline"
              >
                Reset
              </button>
            )}
          </div>
        )}
      </div>

      {/* Modals for Automation, Customize, and Share */}
      <AutomationModal
        isOpen={isAutomationOpen}
        onClose={() => setIsAutomationOpen(false)}
      />

      <CustomizeModal
        isOpen={isCustomizeOpen}
        onClose={() => setIsCustomizeOpen(false)}
      />

      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
      />
    </header>
  );
};
