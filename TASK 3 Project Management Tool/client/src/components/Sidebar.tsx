import React from 'react';
import {
  LayoutDashboard,
  CheckSquare,
  FileText,
  Clock,
  BarChart3,
  Calendar,
  Users2,
  Activity,
  Star,
  Search,
  Plus,
  ChevronDown,
  Sparkles,
  LogOut,
  FolderKanban
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProject } from '../context/ProjectContext';
import { MainNavTab } from '../types';

interface SidebarProps {
  onOpenCreateProject?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onOpenCreateProject }) => {
  const { user, switchUser, logout } = useAuth();
  const {
    projects,
    currentProject,
    selectProject,
    mainNavTab,
    setMainNavTab,
    setIsCommandPaletteOpen,
    myTodoCount,
    starredCount,
  } = useProject();

  const coreLinks: { id: MainNavTab; label: string; icon: any; count: number | null }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, count: null },
    { id: 'todo', label: 'My To-Do', icon: CheckSquare, count: myTodoCount > 0 ? myTodoCount : null },
    { id: 'requests', label: 'Request Forms', icon: FileText, count: null },
    { id: 'timesheets', label: 'Timesheets', icon: Clock, count: null },
    { id: 'reports', label: 'Reports', icon: BarChart3, count: null },
    { id: 'calendars', label: 'Calendars', icon: Calendar, count: null },
    { id: 'workloads', label: 'Workloads', icon: Users2, count: null },
    { id: 'streams', label: 'Streams', icon: Activity, count: null },
    { id: 'starred', label: 'Starred Tasks', icon: Star, count: starredCount > 0 ? starredCount : null },
  ];

  const demoAccounts = [
    { email: 'alex@taskmanly.com', name: 'Alex Morgan', role: 'Lead Designer' },
    { email: 'sarah@taskmanly.com', name: 'Sarah Connor', role: 'Product Lead' },
    { email: 'david@taskmanly.com', name: 'David Miller', role: 'Senior Engineer' },
    { email: 'emma@taskmanly.com', name: 'Emma Watson', role: 'QA & Research' },
  ];

  return (
    <aside className="w-64 h-screen bg-sidebar-bg border-r border-sidebar-border flex flex-col justify-between shrink-0 select-none z-20">
      {/* Top Header & Search */}
      <div className="flex flex-col">
        {/* Brand Header */}
        <div className="px-5 py-4 flex items-center justify-between border-b border-sidebar-border">
          <div
            onClick={() => setMainNavTab('project')}
            className="flex items-center space-x-2.5 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-brand flex items-center justify-center text-white font-bold shadow-md shadow-brand/30">
              <span className="text-base tracking-tight font-black">T</span>
            </div>
            <div>
              <span className="text-white font-bold text-lg tracking-tight">Taskmanly</span>
              <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-semibold bg-brand/20 text-brand-300 rounded">PRO</span>
            </div>
          </div>
          <button
            onClick={onOpenCreateProject}
            title="Create Project"
            className="w-7 h-7 rounded-md bg-sidebar-hover hover:bg-brand text-sidebar-muted hover:text-white flex items-center justify-center transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Search Bar / Command Palette Trigger (Cmd+K) */}
        <div className="px-4 py-3">
          <div
            onClick={() => setIsCommandPaletteOpen(true)}
            className="relative flex items-center bg-[#151624] rounded-lg border border-sidebar-border hover:border-brand cursor-pointer focus-within:border-brand transition-all"
          >
            <Search className="w-4 h-4 text-sidebar-muted ml-3 shrink-0" />
            <input
              type="text"
              readOnly
              placeholder="Search or jump to..."
              className="w-full bg-transparent text-xs text-white placeholder-sidebar-muted py-2 pl-2 pr-3 cursor-pointer focus:outline-none"
            />
            <kbd className="hidden sm:inline-block mr-2 px-1.5 py-0.5 text-[9px] text-sidebar-muted bg-[#21223A] rounded border border-sidebar-border">⌘K</kbd>
          </div>
        </div>

        {/* Core Links */}
        <div className="px-3 py-1 space-y-0.5 overflow-y-auto max-h-[38vh] sidebar-scroll">
          <div className="px-2 pb-1 text-[11px] font-semibold tracking-wider text-sidebar-muted uppercase">
            Workspace
          </div>
          {coreLinks.map((link) => {
            const Icon = link.icon;
            const isActive = mainNavTab === link.id;

            return (
              <button
                key={link.id}
                onClick={() => setMainNavTab(link.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-brand text-white shadow-sm font-semibold'
                    : 'text-sidebar-text hover:bg-sidebar-hover hover:text-white'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-sidebar-muted'}`} />
                  <span>{link.label}</span>
                </div>
                {link.count !== null && (
                  <span
                    className={`px-1.5 py-0.2 text-[10px] font-bold rounded-full ${
                      isActive ? 'bg-white/20 text-white' : 'bg-[#21223A] text-sidebar-muted'
                    }`}
                  >
                    {link.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Projects Section */}
        <div className="px-3 pt-3 pb-1 border-t border-sidebar-border mt-2">
          <div className="flex items-center justify-between px-2 pb-1.5">
            <span className="text-[11px] font-semibold tracking-wider text-sidebar-muted uppercase">Projects</span>
            <span className="text-[10px] text-sidebar-muted font-medium">{projects.length}</span>
          </div>

          <div className="space-y-0.5 max-h-32 overflow-y-auto sidebar-scroll">
            {projects.map((proj) => {
              const isSelected = mainNavTab === 'project' && currentProject?.id === proj.id;
              return (
                <button
                  key={proj.id}
                  onClick={() => {
                    selectProject(proj.id);
                    setMainNavTab('project');
                  }}
                  className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-medium text-left transition-all ${
                    isSelected
                      ? 'bg-brand/20 text-brand-300 border border-brand/30'
                      : 'text-sidebar-text hover:bg-sidebar-hover hover:text-white'
                  }`}
                >
                  <div className="flex items-center space-x-2 truncate">
                    <FolderKanban className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-brand' : 'text-sidebar-muted'}`} />
                    <span className="truncate">{proj.title}</span>
                  </div>
                  <span className="w-2 h-2 rounded-full shrink-0 bg-status-completed" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Teams Section */}
        <div className="px-3 pt-3 pb-2 border-t border-sidebar-border mt-2">
          <div className="flex items-center justify-between px-2 pb-1.5">
            <span className="text-[11px] font-semibold tracking-wider text-sidebar-muted uppercase">Teams</span>
            <span className="w-2 h-2 rounded-full bg-status-completed animate-pulse" title="Connected" />
          </div>

          <div className="flex items-center justify-between px-3 py-2 bg-[#151624] rounded-lg border border-sidebar-border">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-medium text-white">Staff (Core)</span>
            </div>
            {/* Avatar Stack */}
            <div className="flex -space-x-1.5 overflow-hidden">
              <img className="inline-block h-5 w-5 rounded-full ring-2 ring-sidebar-bg object-cover" src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80" alt="Alex" />
              <img className="inline-block h-5 w-5 rounded-full ring-2 ring-sidebar-bg object-cover" src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&auto=format&fit=crop&q=80" alt="Sarah" />
              <img className="inline-block h-5 w-5 rounded-full ring-2 ring-sidebar-bg object-cover" src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80" alt="David" />
              <img className="inline-block h-5 w-5 rounded-full ring-2 ring-sidebar-bg object-cover" src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80" alt="Emma" />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Actions & User Profile */}
      <div className="p-3 border-t border-sidebar-border bg-[#0C0C16] space-y-2">
        {/* Active Teams CTA Button Styled with Royal Blue #4C4DDC */}
        <button
          onClick={onOpenCreateProject}
          className="w-full py-2 px-3 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-lg flex items-center justify-center space-x-2 shadow-md shadow-brand/20 transition-all active:scale-[0.98]"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Active Teams Workspace</span>
        </button>

        {/* Quick User Switcher Dropdown (for testing multi-user collaboration easily) */}
        <div className="relative group">
          <div className="flex items-center justify-between p-2 rounded-lg bg-sidebar-hover border border-sidebar-border hover:border-brand/50 transition-all cursor-pointer">
            <div className="flex items-center space-x-2.5 truncate">
              <div className="relative">
                <img
                  src={user?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                  alt={user?.name}
                  className="w-7 h-7 rounded-full object-cover ring-1 ring-brand"
                />
                <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-status-completed ring-1 ring-sidebar-bg" />
              </div>
              <div className="truncate text-left">
                <div className="text-xs font-semibold text-white truncate leading-tight">{user?.name}</div>
                <div className="text-[10px] text-sidebar-muted truncate">{user?.title || 'Team Member'}</div>
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-sidebar-muted group-hover:text-white transition-colors" />
          </div>

          {/* Quick Switch Dropdown Menu */}
          <div className="hidden group-hover:block absolute bottom-full left-0 w-full mb-1 p-1 bg-[#191A2E] border border-sidebar-border rounded-lg shadow-xl z-30">
            <div className="px-2 py-1 text-[10px] font-semibold text-sidebar-muted uppercase tracking-wider">
              Switch Persona (Live Demo)
            </div>
            {demoAccounts.map((acc) => (
              <button
                key={acc.email}
                onClick={() => switchUser(acc.email)}
                className={`w-full text-left px-2 py-1.5 rounded text-xs flex items-center justify-between transition-colors ${
                  user?.email === acc.email ? 'bg-brand text-white font-medium' : 'text-sidebar-text hover:bg-[#252642] hover:text-white'
                }`}
              >
                <div>
                  <div className="font-medium">{acc.name}</div>
                  <div className="text-[10px] opacity-75">{acc.role}</div>
                </div>
                {user?.email === acc.email && <span className="text-[10px] font-bold">Active</span>}
              </button>
            ))}
            <div className="border-t border-sidebar-border mt-1 pt-1">
              <button
                onClick={logout}
                className="w-full text-left px-2 py-1 rounded text-xs text-red-400 hover:bg-red-500/10 flex items-center space-x-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
