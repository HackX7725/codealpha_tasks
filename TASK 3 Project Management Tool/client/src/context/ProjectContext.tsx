import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Project, Column, Task, ProjectMember, ViewMode, MainNavTab } from '../types';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import { useAuth } from './AuthContext';

interface ActiveViewer {
  id: string;
  name: string;
  avatar_url?: string;
}

interface ProjectContextType {
  projects: Project[];
  currentProject: Project | null;
  columns: Column[];
  tasks: Task[];
  members: ProjectMember[];
  activeViewers: ActiveViewer[];
  loading: boolean;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  mainNavTab: MainNavTab;
  setMainNavTab: (tab: MainNavTab) => void;
  isCommandPaletteOpen: boolean;
  setIsCommandPaletteOpen: (open: boolean) => void;
  selectedTaskId: string | null;
  setSelectedTaskId: (id: string | null) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  assigneeFilter: string | null;
  setAssigneeFilter: (userId: string | null) => void;
  priorityFilter: string | null;
  setPriorityFilter: (priority: string | null) => void;
  selectProject: (projectId: string) => Promise<void>;
  moveTask: (taskId: string, destColId: string, destPos: number) => Promise<void>;
  createTask: (payload: any) => Promise<any>;
  updateTask: (taskId: string, payload: any) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  toggleStarTask: (taskId: string) => Promise<void>;
  refreshProject: () => Promise<void>;
  createColumn: (title: string, color?: string) => Promise<void>;
  createProject: (title: string, description?: string) => Promise<void>;
  updateProject: (projectId: string, payload: any) => Promise<void>;
  myTodoCount: number;
  starredCount: number;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export const ProjectProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [columns, setColumns] = useState<Column[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [activeViewers, setActiveViewers] = useState<ActiveViewer[]>([]);
  const [loading, setLoading] = useState(true);

  // Navigation states
  const [viewMode, setViewMode] = useState<ViewMode>('board');
  const [mainNavTab, setMainNavTab] = useState<MainNavTab>('project');
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState<string | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<string | null>(null);

  // Keyboard shortcut listener for Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Select project & fetch columns, tasks, members
  const selectProject = useCallback(async (projectId: string) => {
    try {
      setLoading(true);
      const res = await api.getProject(projectId);
      setCurrentProject(res.project);
      setColumns(res.columns);
      setTasks(res.tasks);
      setMembers(res.members);

      // Join Socket room
      const socket = getSocket();
      socket.emit('join_project', { projectId, user });
    } catch (err) {
      console.error('Error selecting project:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Load all projects for current user
  const loadProjects = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.getProjects();
      setProjects(res.projects);
      if (res.projects.length > 0) {
        await selectProject(res.projects[0].id);
      }
    } catch (err) {
      console.error('Error fetching projects:', err);
    } finally {
      setLoading(false);
    }
  }, [user, selectProject]);

  useEffect(() => {
    if (user) {
      loadProjects();
    }
  }, [user, loadProjects]);

  const refreshProject = async () => {
    if (!currentProject) return;
    try {
      const res = await api.getProject(currentProject.id);
      setCurrentProject(res.project);
      setColumns(res.columns);
      setTasks(res.tasks);
      setMembers(res.members);
      setProjects((prev) => prev.map((p) => (p.id === res.project.id ? res.project : p)));
    } catch (err) {
      console.error('Error refreshing project:', err);
    }
  };

  const updateProject = async (projectId: string, payload: any) => {
    try {
      const res = await api.updateProject(projectId, payload);
      setCurrentProject((prev) => (prev && prev.id === projectId ? { ...prev, ...res.project } : prev));
      setProjects((prev) => prev.map((p) => (p.id === projectId ? { ...p, ...res.project } : p)));
    } catch (err) {
      console.error('Failed to update project:', err);
      throw err;
    }
  };

  // Socket.IO event listeners
  useEffect(() => {
    const socket = getSocket();

    const handleActiveViewers = ({ projectId, viewers }: { projectId: string; viewers: ActiveViewer[] }) => {
      if (currentProject && currentProject.id === projectId) {
        setActiveViewers(viewers);
      }
    };

    const handleProjectUpdated = ({ project }: { project: Project }) => {
      setCurrentProject((prev) => (prev && prev.id === project.id ? { ...prev, ...project } : prev));
      setProjects((prev) => prev.map((p) => (p.id === project.id ? { ...p, ...project } : p)));
    };

    const handleTaskMoved = ({ taskId, task }: any) => {
      setTasks((prev) => {
        const remaining = prev.filter((t) => t.id !== taskId);
        return [...remaining, task].sort((a, b) => a.position - b.position);
      });
    };

    const handleTaskCreated = ({ task }: { task: Task }) => {
      setTasks((prev) => {
        if (prev.some((t) => t.id === task.id)) return prev;
        return [...prev, task];
      });
    };

    const handleTaskUpdated = ({ task }: { task: Task }) => {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
    };

    const handleTaskDeleted = ({ taskId }: { taskId: string }) => {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      if (selectedTaskId === taskId) {
        setSelectedTaskId(null);
      }
    };

    const handleColumnCreated = ({ column }: { column: Column }) => {
      setColumns((prev) => {
        if (prev.some((c) => c.id === column.id)) return prev;
        return [...prev, column].sort((a, b) => a.position - b.position);
      });
    };

    socket.on('active_viewers_updated', handleActiveViewers);
    socket.on('task_moved', handleTaskMoved);
    socket.on('task_created', handleTaskCreated);
    socket.on('task_updated', handleTaskUpdated);
    socket.on('task_deleted', handleTaskDeleted);
    socket.on('column_created', handleColumnCreated);
    socket.on('project_updated', handleProjectUpdated);

    return () => {
      socket.off('active_viewers_updated', handleActiveViewers);
      socket.off('project_updated', handleProjectUpdated);
      socket.off('task_moved', handleTaskMoved);
      socket.off('task_created', handleTaskCreated);
      socket.off('task_updated', handleTaskUpdated);
      socket.off('task_deleted', handleTaskDeleted);
      socket.off('column_created', handleColumnCreated);
    };
  }, [currentProject, selectedTaskId]);

  // Move task (optimistic update + API call)
  const moveTask = async (taskId: string, destColId: string, destPos: number) => {
    setTasks((prev) => {
      const taskIndex = prev.findIndex((t) => t.id === taskId);
      if (taskIndex === -1) return prev;

      const target = { ...prev[taskIndex], column_id: destColId, position: destPos };
      const rest = prev.filter((t) => t.id !== taskId);
      return [...rest, target];
    });

    try {
      await api.moveTask(taskId, {
        destination_column_id: destColId,
        destination_position: destPos,
      });
    } catch (err) {
      console.error('Failed to move task on server, reverting:', err);
      refreshProject();
    }
  };

  const createTask = async (payload: any) => {
    try {
      let targetProjectId = payload.project_id || currentProject?.id;
      if (!targetProjectId) {
        if (projects.length > 0) {
          targetProjectId = projects[0].id;
        } else {
          const newP = await api.createProject({
            title: `${user?.name || 'Personal'} Workspace`,
            description: 'Personal task and deliverable board',
          });
          targetProjectId = newP.project.id;
          setProjects((prev) => [newP.project, ...prev]);
        }
      }

      let targetColumnId = payload.column_id;
      if (!targetColumnId) {
        if (columns.length > 0) {
          targetColumnId = columns[0].id;
        } else if (targetProjectId) {
          try {
            const pData = await api.getProject(targetProjectId);
            targetColumnId = pData.columns[0]?.id;
          } catch (e) {
            console.error('Failed to resolve project column:', e);
          }
        }
      }

      const res = await api.createTask({
        ...payload,
        project_id: targetProjectId,
        column_id: targetColumnId,
      });

      setTasks((prev) => {
        if (prev.some((t) => t.id === res.task.id)) return prev;
        return [...prev, res.task];
      });

      if (!currentProject && targetProjectId) {
        await selectProject(targetProjectId);
      }

      return res.task;
    } catch (err) {
      console.error('Failed to create task:', err);
      throw err;
    }
  };

  const updateTask = async (taskId: string, payload: any) => {
    try {
      const res = await api.updateTask(taskId, payload);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? res.task : t)));
    } catch (err) {
      console.error('Failed to update task:', err);
      throw err;
    }
  };

  const toggleStarTask = async (taskId: string) => {
    try {
      const res = await api.toggleStarTask(taskId);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? res.task : t)));
    } catch (err) {
      console.error('Failed to toggle star:', err);
    }
  };

  const deleteTask = async (taskId: string) => {
    try {
      await api.deleteTask(taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      if (selectedTaskId === taskId) setSelectedTaskId(null);
    } catch (err) {
      console.error('Failed to delete task:', err);
      throw err;
    }
  };

  const createColumn = async (title: string, color = '#4C4DDC') => {
    if (!currentProject) return;
    try {
      const res = await api.createColumn({
        project_id: currentProject.id,
        title,
        color,
      });
      setColumns((prev) => [...prev, res.column]);
    } catch (err) {
      console.error('Failed to create column:', err);
      throw err;
    }
  };

  const createProject = async (title: string, description = '') => {
    try {
      const res = await api.createProject({ title, description });
      setProjects((prev) => [res.project, ...prev]);
      await selectProject(res.project.id);
    } catch (err) {
      console.error('Failed to create project:', err);
      throw err;
    }
  };

  // Compute badges
  const myTodoCount = tasks.filter((t) => t.assignee_id === user?.id || t.creator_id === user?.id).length;
  const starredCount = tasks.filter((t) => t.is_starred === 1).length;

  return (
    <ProjectContext.Provider
      value={{
        projects,
        currentProject,
        columns,
        tasks,
        members,
        activeViewers,
        loading,
        viewMode,
        setViewMode,
        mainNavTab,
        setMainNavTab,
        isCommandPaletteOpen,
        setIsCommandPaletteOpen,
        selectedTaskId,
        setSelectedTaskId,
        searchQuery,
        setSearchQuery,
        assigneeFilter,
        setAssigneeFilter,
        priorityFilter,
        setPriorityFilter,
        selectProject,
        moveTask,
        createTask,
        updateTask,
        deleteTask,
        toggleStarTask,
        refreshProject,
        createColumn,
        createProject,
        updateProject,
        myTodoCount,
        starredCount,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
};

export function useProject() {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error('useProject must be used within a ProjectProvider');
  }
  return context;
}
