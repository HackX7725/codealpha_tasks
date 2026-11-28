import React, { useState, useEffect } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  MessageSquare,
  FileText,
  UserCheck,
  Zap,
  ArrowRight
} from 'lucide-react';
import { ActivityLog } from '../types';
import { api } from '../services/api';
import { useProject } from '../context/ProjectContext';
import { getSocket } from '../services/socket';

export const StreamsPage: React.FC = () => {
  const { currentProject, setSelectedTaskId } = useProject();
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  const loadActivities = async () => {
    try {
      setLoading(true);
      const res = await api.getActivities(currentProject?.id);
      setActivities(res.activities);
    } catch (err) {
      console.error('Failed to load activities:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivities();
  }, [currentProject]);

  // Listen for real-time stream events
  useEffect(() => {
    const socket = getSocket();

    const handleTaskMoved = (data: any) => {
      loadActivities();
    };
    const handleTaskCreated = (data: any) => {
      loadActivities();
    };
    const handleCommentAdded = (data: any) => {
      loadActivities();
    };

    socket.on('task_moved', handleTaskMoved);
    socket.on('task_created', handleTaskCreated);
    socket.on('comment_added', handleCommentAdded);

    return () => {
      socket.off('task_moved', handleTaskMoved);
      socket.off('task_created', handleTaskCreated);
      socket.off('comment_added', handleCommentAdded);
    };
  }, []);

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'moved_task':
        return <Clock className="w-4 h-4 text-brand" />;
      case 'created_task':
        return <Zap className="w-4 h-4 text-amber-500" />;
      case 'completed_task':
        return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'submitted_request':
        return <FileText className="w-4 h-4 text-blue-500" />;
      case 'logged_time':
        return <Clock className="w-4 h-4 text-purple-500" />;
      default:
        return <Activity className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-workspace-bg space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-workspace-border">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center font-bold">
              <Activity className="w-4 h-4" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Workspace Activity Streams</h1>
            <span className="flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>Live Synced</span>
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time audit log of team movements, status updates, reviews, and time logs.
          </p>
        </div>
      </div>

      {/* Stream Feed */}
      <div className="bg-white rounded-xl border border-workspace-border shadow-card p-6">
        <div className="space-y-6 relative before:absolute before:inset-0 before:left-5 before:w-0.5 before:bg-slate-100">
          {activities.map((act) => (
            <div key={act.id} className="relative flex items-start space-x-4 pl-2">
              {/* Icon Bubble */}
              <div className="w-8 h-8 rounded-full bg-white border-2 border-slate-200 shadow-sm flex items-center justify-center shrink-0 z-10">
                {getActionIcon(act.action)}
              </div>

              {/* Event Content */}
              <div className="flex-1 bg-slate-50/70 p-4 rounded-xl border border-slate-100 hover:border-brand/30 transition-all">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center space-x-2">
                    <img
                      src={act.user_avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                      alt=""
                      className="w-5 h-5 rounded-full object-cover"
                    />
                    <span className="font-bold text-xs text-slate-900">{act.user_name}</span>
                    <span className="text-[10px] text-slate-400">({act.user_title || 'Team Member'})</span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} •{' '}
                    {new Date(act.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </span>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed font-medium">{act.details}</p>

                {act.entity_type === 'task' && act.entity_id && (
                  <button
                    onClick={() => setSelectedTaskId(act.entity_id!)}
                    className="mt-2 text-[11px] font-semibold text-brand hover:underline flex items-center space-x-1"
                  >
                    <span>Inspect Task</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

