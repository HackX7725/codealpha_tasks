export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url?: string;
  title?: string;
  role?: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  category: string;
  health: 'On track' | 'At risk' | 'Delayed';
  owner_id: string;
  owner_name?: string;
  owner_avatar?: string;
  members_count?: number;
  total_tasks?: number;
  completed_tasks?: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectMember {
  id: string;
  name: string;
  email: string;
  avatar_url?: string;
  title?: string;
  role: string;
  joined_at: string;
}

export interface Column {
  id: string;
  project_id: string;
  title: string;
  position: number;
  color?: string;
  created_at: string;
}

export interface ChecklistItem {
  id: string;
  task_id: string;
  title: string;
  is_completed: number;
  position: number;
  created_at: string;
}

export interface Comment {
  id: string;
  task_id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  user_email: string;
  user_title?: string;
  content: string;
  created_at: string;
}

export interface Task {
  id: string;
  project_id: string;
  column_id: string;
  title: string;
  description: string;
  priority: 'Urgent' | 'High' | 'Medium' | 'Low';
  phase: string;
  assignee_id?: string;
  assignee_name?: string;
  assignee_avatar?: string;
  assignee_email?: string;
  creator_id: string;
  creator_name?: string;
  creator_avatar?: string;
  due_date?: string;
  start_date?: string;
  progress: number;
  tags: string[];
  position: number;
  is_starred?: number;
  created_at: string;
  updated_at: string;
  checklists?: ChecklistItem[];
  comments_count?: number;
}

export interface Notification {
  id: string;
  user_id: string;
  actor_id?: string;
  actor_name?: string;
  actor_avatar?: string;
  type: string;
  message: string;
  entity_type: string;
  entity_id: string;
  is_read: number;
  created_at: string;
}

export interface RequestForm {
  id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  user_title?: string;
  project_id: string;
  project_title?: string;
  title: string;
  category: string;
  priority: 'Urgent' | 'High' | 'Medium' | 'Low';
  description: string;
  status: 'Submitted' | 'Under Review' | 'Approved' | 'Rejected';
  created_at: string;
}

export interface Timesheet {
  id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  task_id?: string;
  task_title?: string;
  project_id: string;
  project_title?: string;
  hours: number;
  description: string;
  date: string;
  is_billable: number;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  project_id: string;
  project_title?: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  user_title?: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  details: string;
  created_at: string;
}

export type ViewMode = 'board' | 'list' | 'gantt' | 'workload' | 'calendar';

export type MainNavTab =
  | 'project'       // Active project with ViewSwitcher (Board, List, Gantt, Workload, Calendar)
  | 'dashboard'     // Executive Dashboard
  | 'todo'          // My To-Do
  | 'requests'      // Request Forms
  | 'timesheets'    // Timesheets
  | 'reports'       // Reports & Analytics
  | 'calendars'     // Calendars
  | 'workloads'     // Workloads
  | 'streams'       // Streams
  | 'starred';      // Starred Tasks
