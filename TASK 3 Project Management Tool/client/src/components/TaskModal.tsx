import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  CheckSquare,
  MessageSquare,
  Send,
  Trash2,
  Clock,
  User,
  Tag,
  AlertCircle,
  Plus,
  CheckCircle2,
  Star
} from 'lucide-react';
import { Task, Comment, ChecklistItem } from '../types';
import { useProject } from '../context/ProjectContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { getSocket } from '../services/socket';

interface TaskModalProps {
  taskId: string;
  onClose: () => void;
}

export const TaskModal: React.FC<TaskModalProps> = ({ taskId, onClose }) => {
  const { tasks, columns, members, updateTask, deleteTask, toggleStarTask } = useProject();
  const { user } = useAuth();

  const task = tasks.find((t) => t.id === taskId);

  // Form states
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [columnId, setColumnId] = useState(task?.column_id || '');
  const [priority, setPriority] = useState(task?.priority || 'Medium');
  const [assigneeId, setAssigneeId] = useState(task?.assignee_id || '');
  const [phase, setPhase] = useState(task?.phase || 'General');
  const [dueDate, setDueDate] = useState(task?.due_date || '');

  // Comments state
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  // Checklist state
  const [newChecklistTitle, setNewChecklistTitle] = useState('');

  // Helper to safely add comment without duplicates
  const addUniqueComment = (prev: Comment[], newComment: Comment): Comment[] => {
    if (prev.some((c) => c.id === newComment.id)) {
      return prev;
    }
    return [...prev, newComment];
  };

  // Fetch comments
  useEffect(() => {
    async function loadComments() {
      try {
        const res = await api.getComments(taskId);
        setComments(res.comments);
      } catch (err) {
        console.error('Failed to load comments:', err);
      }
    }
    loadComments();
  }, [taskId]);

  // Listen for real-time comments on this task
  useEffect(() => {
    const socket = getSocket();
    const handleCommentAdded = ({ taskId: incomingTaskId, comment }: { taskId: string; comment: Comment }) => {
      if (incomingTaskId === taskId) {
        setComments((prev) => addUniqueComment(prev, comment));
      }
    };

    socket.on('comment_added', handleCommentAdded);
    return () => {
      socket.off('comment_added', handleCommentAdded);
    };
  }, [taskId]);

  if (!task) return null;

  const handleSaveField = async (field: string, value: any) => {
    try {
      await updateTask(taskId, { [field]: value });
    } catch (err) {
      console.error(`Failed to update ${field}:`, err);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = newComment.trim();
    if (!content || isSubmittingComment) return;

    try {
      setIsSubmittingComment(true);
      setNewComment('');
      const res = await api.addComment(taskId, content);
      setComments((prev) => addUniqueComment(prev, res.comment));
    } catch (err) {
      console.error('Failed to post comment:', err);
      setNewComment(content);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleAddChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChecklistTitle.trim()) return;

    try {
      await api.addChecklist(taskId, newChecklistTitle.trim());
      setNewChecklistTitle('');
      // Trigger reload of task in context
      const updated = await api.getProject(task.project_id);
    } catch (err) {
      console.error('Failed to add checklist:', err);
    }
  };

  const handleToggleChecklist = async (checklistId: string, currentStatus: number) => {
    try {
      await api.updateChecklist(taskId, checklistId, { is_completed: currentStatus ? 0 : 1 });
    } catch (err) {
      console.error('Failed to toggle checklist:', err);
    }
  };

  const handleDeleteTask = async () => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      await deleteTask(taskId);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div
        className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center space-x-2 text-xs text-slate-500 font-medium">
            <span>Task Details</span>
            <span>•</span>
            <span className="font-mono text-slate-400">{task.id}</span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => toggleStarTask(taskId)}
              title={task.is_starred ? 'Unstar task' : 'Star task'}
              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-50 transition-colors"
            >
              <Star className={`w-4 h-4 ${task.is_starred ? 'text-amber-500 fill-amber-500' : ''}`} />
            </button>
            <button
              onClick={handleDeleteTask}
              title="Delete Task"
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left Column: Title, Description, Checklists, Comments */}
          <div className="md:col-span-2 space-y-6">
            {/* Title */}
            <div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={() => handleSaveField('title', title)}
                className="w-full text-lg sm:text-xl font-bold text-slate-900 border border-transparent hover:border-slate-200 focus:border-brand rounded-lg px-2 py-1 focus:outline-none transition-all"
                placeholder="Task title..."
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Description & Notes
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onBlur={() => handleSaveField('description', description)}
                placeholder="Write detailed task specifications, requirements, or links..."
                className="w-full text-xs sm:text-sm text-slate-800 border border-slate-200 rounded-xl p-3 focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand leading-relaxed"
              />
            </div>

            {/* Checklists */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center">
                  <CheckSquare className="w-4 h-4 mr-1.5 text-brand" />
                  Subtasks & Checklist
                </label>
                <span className="text-xs font-bold text-slate-600">{task.progress}%</span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mb-3">
                <div
                  className={`h-full rounded-full transition-all ${
                    task.progress === 100 ? 'bg-status-completed' : 'bg-brand'
                  }`}
                  style={{ width: `${task.progress}%` }}
                />
              </div>

              {/* Checklist items */}
              <div className="space-y-1.5 mb-3">
                {task.checklists?.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleToggleChecklist(item.id, item.is_completed)}
                    className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors group"
                  >
                    <input
                      type="checkbox"
                      checked={item.is_completed === 1}
                      onChange={() => {}}
                      className="w-4 h-4 rounded text-brand focus:ring-brand border-slate-300 pointer-events-none"
                    />
                    <span
                      className={`text-xs ${
                        item.is_completed === 1 ? 'line-through text-slate-400' : 'text-slate-800'
                      }`}
                    >
                      {item.title}
                    </span>
                  </div>
                ))}
              </div>

              {/* Add checklist input */}
              <form onSubmit={handleAddChecklist} className="flex space-x-2">
                <input
                  type="text"
                  value={newChecklistTitle}
                  onChange={(e) => setNewChecklistTitle(e.target.value)}
                  placeholder="Add a subtask or checklist item..."
                  className="flex-1 text-xs px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:border-brand"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-slate-100 hover:bg-brand hover:text-white text-slate-700 text-xs font-semibold rounded-lg transition-colors flex items-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </form>
            </div>

            {/* Comments & Activity Stream */}
            <div className="pt-4 border-t border-slate-100">
              {(() => {
                const uniqueComments = Array.from(new Map(comments.map((c) => [c.id, c])).values());
                return (
                  <>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center">
                      <MessageSquare className="w-4 h-4 mr-1.5 text-brand" />
                      Discussion & Activity ({uniqueComments.length})
                    </label>

                    {/* Comments Feed */}
                    <div className="space-y-3.5 max-h-56 overflow-y-auto mb-4 pr-2">
                      {uniqueComments.length === 0 ? (
                        <div className="text-xs text-slate-400 italic py-2">
                          No comments yet. Start the conversation below!
                        </div>
                      ) : (
                        uniqueComments.map((comment) => (
                          <div key={comment.id} className="flex items-start space-x-3 text-xs">
                            <img
                              src={comment.user_avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                              alt={comment.user_name}
                              className="w-7 h-7 rounded-full object-cover shrink-0 ring-1 ring-slate-200 mt-0.5"
                            />
                            <div className="flex-1 bg-slate-50 p-3 rounded-xl border border-slate-100">
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-bold text-slate-900">{comment.user_name}</span>
                                <span className="text-[10px] text-slate-400">
                                  {new Date(comment.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                              <p className="text-slate-700 leading-relaxed select-text">{comment.content}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </>
                );
              })()}

              {/* Comment Input */}
              <form onSubmit={handlePostComment} className="flex items-center space-x-2">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Write a comment or mention @team..."
                  className="flex-1 text-xs px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-brand"
                />
                <button
                  type="submit"
                  disabled={!newComment.trim() || isSubmittingComment}
                  className="px-4 py-2 bg-brand hover:bg-brand-hover disabled:bg-slate-300 text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 shadow-sm transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          </div>

          {/* Right Column: Properties Sidebar */}
          <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 space-y-4 h-fit">
            <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider pb-2 border-b border-slate-200">
              Properties
            </h4>

            {/* Status / Column */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Status</label>
              <select
                value={columnId}
                onChange={(e) => {
                  setColumnId(e.target.value);
                  handleSaveField('column_id', e.target.value);
                }}
                className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 text-slate-800 font-semibold focus:outline-none focus:border-brand"
              >
                {columns.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Assignee */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Assignee</label>
              <select
                value={assigneeId}
                onChange={(e) => {
                  setAssigneeId(e.target.value);
                  handleSaveField('assignee_id', e.target.value);
                }}
                className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 text-slate-800 font-semibold focus:outline-none focus:border-brand"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.title || m.role})
                  </option>
                ))}
              </select>
            </div>

            {/* Priority */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => {
                  setPriority(e.target.value as any);
                  handleSaveField('priority', e.target.value);
                }}
                className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 text-slate-800 font-semibold focus:outline-none focus:border-brand"
              >
                <option value="Urgent">Urgent</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            {/* Phase */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Phase / Milestone</label>
              <select
                value={phase}
                onChange={(e) => {
                  setPhase(e.target.value);
                  handleSaveField('phase', e.target.value);
                }}
                className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 text-slate-800 font-semibold focus:outline-none focus:border-brand"
              >
                <option value="Kickoff">Kickoff</option>
                <option value="Research & Interviews">Research & Interviews</option>
                <option value="Wireframing">Wireframing</option>
                <option value="Visual Design System">Visual Design System</option>
                <option value="Prototyping & Testing">Prototyping & Testing</option>
                <option value="General">General</option>
              </select>
            </div>

            {/* Due Date */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  handleSaveField('due_date', e.target.value);
                }}
                className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 text-slate-800 font-semibold focus:outline-none focus:border-brand"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

