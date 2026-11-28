const API_BASE = '/api';

export function getAuthToken(): string | null {
  return localStorage.getItem('taskmanly_token');
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem('taskmanly_token', token);
  } else {
    localStorage.removeItem('taskmanly_token');
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `HTTP error ${response.status}`);
  }

  return data as T;
}

export const api = {
  // Auth
  register: (payload: any) => request<any>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: any) => request<any>('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => request<any>('/auth/me'),

  // Users
  getUsers: (search?: string) => request<{ users: any[] }>(`/users${search ? `?search=${encodeURIComponent(search)}` : ''}`),

  // Projects
  getProjects: () => request<{ projects: any[] }>('/projects'),
  getProject: (id: string) => request<any>(`/projects/${id}`),
  createProject: (payload: any) => request<any>('/projects', { method: 'POST', body: JSON.stringify(payload) }),
  updateProject: (id: string, payload: any) => request<any>(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  addProjectMember: (projectId: string, payload: any) => request<any>(`/projects/${projectId}/members`, { method: 'POST', body: JSON.stringify(payload) }),

  // Columns
  createColumn: (payload: any) => request<any>('/columns', { method: 'POST', body: JSON.stringify(payload) }),
  updateColumn: (id: string, payload: any) => request<any>(`/columns/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteColumn: (id: string) => request<any>(`/columns/${id}`, { method: 'DELETE' }),

  // Tasks
  getMyTasks: () => request<{ tasks: any[] }>('/tasks/my'),
  createTask: (payload: any) => request<any>('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  updateTask: (id: string, payload: any) => request<any>(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  moveTask: (id: string, payload: any) => request<any>(`/tasks/${id}/move`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteTask: (id: string) => request<any>(`/tasks/${id}`, { method: 'DELETE' }),
  toggleStarTask: (id: string) => request<any>(`/tasks/${id}/star`, { method: 'PATCH' }),

  // Checklists
  addChecklist: (taskId: string, title: string) => request<any>(`/tasks/${taskId}/checklists`, { method: 'POST', body: JSON.stringify({ title }) }),
  updateChecklist: (taskId: string, checklistId: string, payload: any) =>
    request<any>(`/tasks/${taskId}/checklists/${checklistId}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Comments
  getComments: (taskId: string) => request<{ comments: any[] }>(`/tasks/${taskId}/comments`),
  addComment: (taskId: string, content: string) => request<any>(`/tasks/${taskId}/comments`, { method: 'POST', body: JSON.stringify({ content }) }),

  // Notifications
  getNotifications: () => request<{ notifications: any[]; unread_count: number }>('/notifications'),
  markNotificationRead: (id: string) => request<any>(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => request<any>('/notifications/read-all', { method: 'PATCH' }),

  // Request Forms
  getRequests: (projectId?: string) => request<{ requests: any[] }>(`/requests${projectId ? `?projectId=${projectId}` : ''}`),
  createRequest: (payload: any) => request<any>('/requests', { method: 'POST', body: JSON.stringify(payload) }),
  updateRequestStatus: (id: string, status: string) => request<any>(`/requests/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  // Timesheets
  getTimesheets: (projectId?: string, userId?: string) => {
    const params = new URLSearchParams();
    if (projectId) params.append('projectId', projectId);
    if (userId) params.append('userId', userId);
    return request<{ timesheets: any[] }>(`/timesheets?${params.toString()}`);
  },
  logTime: (payload: any) => request<any>('/timesheets', { method: 'POST', body: JSON.stringify(payload) }),
  deleteTimesheet: (id: string) => request<any>(`/timesheets/${id}`, { method: 'DELETE' }),

  // Activities
  getActivities: (projectId?: string) => request<{ activities: any[] }>(`/activities${projectId ? `?projectId=${projectId}` : ''}`),
};
