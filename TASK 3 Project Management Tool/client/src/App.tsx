import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProjectProvider, useProject } from './context/ProjectContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { ViewSwitcher } from './components/ViewSwitcher';
import { KanbanBoard } from './components/KanbanBoard';
import { ListView } from './components/ListView';
import { GanttView } from './components/GanttView';
import { WorkloadView } from './components/WorkloadView';
import { TaskModal } from './components/TaskModal';
import { CreateTaskModal } from './components/CreateTaskModal';
import { CreateProjectModal } from './components/CreateProjectModal';
import { NotificationDrawer } from './components/NotificationDrawer';
import { CommandPalette } from './components/CommandPalette';
import { DashboardPage } from './components/DashboardPage';
import { MyTodoPage } from './components/MyTodoPage';
import { RequestFormsPage } from './components/RequestFormsPage';
import { TimesheetsPage } from './components/TimesheetsPage';
import { ReportsPage } from './components/ReportsPage';
import { CalendarPage } from './components/CalendarPage';
import { StreamsPage } from './components/StreamsPage';
import { StarredTasksPage } from './components/StarredTasksPage';
import { AuthPage } from './components/AuthPage';
import { Notification } from './types';
import { api } from './services/api';
import { getSocket } from './services/socket';

function DashboardContent() {
  const { currentProject, viewMode, mainNavTab, selectedTaskId, setSelectedTaskId } = useProject();
  const { user } = useAuth();

  // Modals state
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [createTaskColumnId, setCreateTaskColumnId] = useState<string | undefined>(undefined);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Notifications state
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Toast alert state
  const [toast, setToast] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.getNotifications();
      setNotifications(res.notifications);
      setUnreadCount(res.unread_count);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  }, [user]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Listen for direct personal WebSocket notifications
  useEffect(() => {
    const socket = getSocket();

    const handleNewNotification = (notif: Notification) => {
      setNotifications((prev) => [notif, ...prev]);
      setUnreadCount((prev) => prev + 1);

      // Trigger pop toast
      setToast(notif.message);
      setTimeout(() => {
        setToast(null);
      }, 5000);
    };

    socket.on('new_notification', handleNewNotification);

    return () => {
      socket.off('new_notification', handleNewNotification);
    };
  }, []);

  const handleOpenCreateTaskWithColumn = (columnId?: string) => {
    setCreateTaskColumnId(columnId);
    setIsCreateTaskOpen(true);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-workspace-bg font-sans">
      {/* Toast Notification Alert */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-2xl border border-slate-700 flex items-center space-x-3 animate-slideUp">
          <span className="w-2 h-2 rounded-full bg-brand animate-ping" />
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="ml-2 text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Spotlight Command Palette (Cmd+K) */}
      <CommandPalette />

      {/* Left Dark Navigation Sidebar (#0F0F1A) */}
      <Sidebar onOpenCreateProject={() => setIsCreateProjectOpen(true)} />

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-workspace-bg">
        {/* Top Header & Breadcrumb Bar */}
        <Header
          onOpenCreateTask={() => handleOpenCreateTaskWithColumn()}
          onToggleNotifications={() => setIsNotificationsOpen(!isNotificationsOpen)}
          unreadCount={unreadCount}
        />

        {/* View Switcher Tabs (Only displayed on active project workspace) */}
        {mainNavTab === 'project' && <ViewSwitcher />}

        {/* Dynamic Viewport Router */}
        <main className="flex-1 flex overflow-hidden">
          {mainNavTab === 'project' && (
            <>
              {viewMode === 'board' && (
                <KanbanBoard onOpenCreateTaskWithColumn={handleOpenCreateTaskWithColumn} />
              )}
              {viewMode === 'list' && <ListView />}
              {viewMode === 'gantt' && <GanttView />}
              {viewMode === 'workload' && <WorkloadView />}
              {viewMode === 'calendar' && <CalendarPage />}
            </>
          )}

          {mainNavTab === 'dashboard' && (
            <DashboardPage
              onOpenCreateTask={() => handleOpenCreateTaskWithColumn()}
              onOpenCreateProject={() => setIsCreateProjectOpen(true)}
            />
          )}

          {mainNavTab === 'todo' && <MyTodoPage />}
          {mainNavTab === 'requests' && <RequestFormsPage />}
          {mainNavTab === 'timesheets' && <TimesheetsPage />}
          {mainNavTab === 'reports' && <ReportsPage />}
          {mainNavTab === 'calendars' && <CalendarPage />}
          {mainNavTab === 'workloads' && <WorkloadView />}
          {mainNavTab === 'streams' && <StreamsPage />}
          {mainNavTab === 'starred' && <StarredTasksPage />}
        </main>
      </div>

      {/* Task Deep Detail Modal */}
      {selectedTaskId && (
        <TaskModal
          taskId={selectedTaskId}
          onClose={() => setSelectedTaskId(null)}
        />
      )}

      {/* Create Task Modal */}
      {isCreateTaskOpen && (
        <CreateTaskModal
          initialColumnId={createTaskColumnId}
          onClose={() => setIsCreateTaskOpen(false)}
        />
      )}

      {/* Create Project Modal */}
      {isCreateProjectOpen && (
        <CreateProjectModal onClose={() => setIsCreateProjectOpen(false)} />
      )}

      {/* Slide-out Notification Drawer */}
      <NotificationDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        notifications={notifications}
        onRefreshNotifications={loadNotifications}
      />
    </div>
  );
}

function MainAppShell() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="h-screen w-screen bg-[#0F0F1A] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-brand border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase">Loading Taskmanly Workspace...</span>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <ProjectProvider>
      <DashboardContent />
    </ProjectProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainAppShell />
    </AuthProvider>
  );
}
