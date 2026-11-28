import React, { useState, useEffect } from 'react';
import {
  FileText,
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  Filter,
  Send,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { RequestForm } from '../types';
import { api } from '../services/api';
import { useProject } from '../context/ProjectContext';
import { useAuth } from '../context/AuthContext';

export const RequestFormsPage: React.FC = () => {
  const { currentProject, createTask } = useProject();
  const { user } = useAuth();

  const [requests, setRequests] = useState<RequestForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form inputs
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Feature Request');
  const [priority, setPriority] = useState<'Urgent' | 'High' | 'Medium' | 'Low'>('Medium');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const res = await api.getRequests(currentProject?.id);
      setRequests(res.requests);
    } catch (err) {
      console.error('Failed to load requests:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, [currentProject]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !currentProject || isSubmitting) return;

    try {
      setIsSubmitting(true);
      const res = await api.createRequest({
        project_id: currentProject.id,
        title: title.trim(),
        category,
        priority,
        description: description.trim(),
      });
      setRequests((prev) => [res.request, ...prev]);
      setTitle('');
      setDescription('');
      setIsModalOpen(false);
    } catch (err) {
      console.error('Failed to submit request:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      const res = await api.updateRequestStatus(id, status);
      setRequests((prev) => prev.map((r) => (r.id === id ? res.request : r)));
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleConvertToTask = async (req: RequestForm) => {
    try {
      await createTask({
        title: `[${req.category}] ${req.title}`,
        description: `${req.description}\n\nSubmitted by ${req.user_name}`,
        priority: req.priority,
        phase: 'General',
      });
      await handleUpdateStatus(req.id, 'Approved');
      alert(`Request "${req.title}" converted into an active task on the Kanban board!`);
    } catch (err) {
      console.error('Failed to convert to task:', err);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Approved':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Under Review':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Rejected':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-blue-50 text-blue-700 border-blue-200';
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-workspace-bg space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-workspace-border">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center font-bold">
              <FileText className="w-4 h-4" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Request Forms & Intake</h1>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-200 text-slate-700">
              {requests.length} requests
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Submit change requests, bug reports, or feature proposals for stakeholder review.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 bg-brand hover:bg-brand-hover active:scale-[0.98] text-white text-xs font-bold rounded-xl shadow-md shadow-brand/20 flex items-center space-x-2 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>+ Submit New Request</span>
        </button>
      </div>

      {/* Requests Grid / Table */}
      <div className="space-y-4">
        {requests.map((req) => (
          <div
            key={req.id}
            className="bg-white p-5 rounded-xl border border-workspace-border shadow-card hover:border-brand/40 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
          >
            <div className="space-y-1.5 flex-1 pr-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase tracking-wide">
                  {req.category}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getStatusBadge(req.status)}`}>
                  {req.status}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200">
                  {req.priority}
                </span>
              </div>

              <h3 className="font-bold text-sm text-slate-900">{req.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{req.description}</p>

              <div className="flex items-center space-x-2 text-[11px] text-slate-400 pt-1">
                <img
                  src={req.user_avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                  alt=""
                  className="w-4 h-4 rounded-full object-cover"
                />
                <span>Submitted by <strong>{req.user_name}</strong></span>
                <span>•</span>
                <span>{new Date(req.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-2 shrink-0 self-end md:self-center">
              <select
                value={req.status}
                onChange={(e) => handleUpdateStatus(req.id, e.target.value)}
                className="text-xs font-semibold px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-brand"
              >
                <option value="Submitted">Submitted</option>
                <option value="Under Review">Under Review</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>

              {req.status !== 'Approved' && (
                <button
                  onClick={() => handleConvertToTask(req)}
                  className="px-3 py-1.5 bg-brand/10 hover:bg-brand text-brand hover:text-white text-xs font-semibold rounded-lg flex items-center space-x-1.5 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Convert to Task</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Submission Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-fadeIn">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="font-bold text-sm text-slate-900">Submit Change / Feature Request</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Request Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Add Biometric Facial Login on iOS"
                  className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-brand"
                  >
                    <option value="Feature Request">Feature Request</option>
                    <option value="Bug Report">Bug Report</option>
                    <option value="Asset Request">Asset Request</option>
                    <option value="General">General</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-brand"
                  >
                    <option value="Urgent">Urgent</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Description & Justification *</label>
                <textarea
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide context, problem statement, or acceptance details..."
                  className="w-full text-xs px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-brand"
                />
              </div>

              <div className="pt-3 flex items-center justify-end space-x-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !title.trim()}
                  className="px-5 py-2 bg-brand hover:bg-brand-hover disabled:bg-slate-300 text-white text-xs font-bold rounded-xl shadow-md shadow-brand/20 transition-all"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

