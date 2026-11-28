import React from 'react';
import { X, Check, Bell, MessageSquare, UserCheck, CheckCircle2, Clock } from 'lucide-react';
import { Notification } from '../types';
import { api } from '../services/api';
import { useProject } from '../context/ProjectContext';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: Notification[];
  onRefreshNotifications: () => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  notifications,
  onRefreshNotifications,
}) => {
  const { setSelectedTaskId } = useProject();

  if (!isOpen) return null;

  const handleMarkAsRead = async (id: string) => {
    try {
      await api.markNotificationRead(id);
      onRefreshNotifications();
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      onRefreshNotifications();
    } catch (err) {
      console.error('Failed to mark all read:', err);
    }
  };

  const handleClickNotification = async (notif: Notification) => {
    if (notif.is_read === 0) {
      await handleMarkAsRead(notif.id);
    }
    if (notif.entity_type === 'task' && notif.entity_id) {
      setSelectedTaskId(notif.entity_id);
      onClose();
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'task_assigned':
        return <UserCheck className="w-4 h-4 text-brand" />;
      case 'comment_added':
        return <MessageSquare className="w-4 h-4 text-amber-500" />;
      case 'status_changed':
        return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      default:
        return <Bell className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden select-none">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-sm sm:max-w-md bg-white shadow-drawer border-l border-slate-200 flex flex-col animate-slideLeft">
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <div className="flex items-center space-x-2">
              <Bell className="w-5 h-5 text-brand" />
              <h3 className="font-bold text-sm text-slate-900">Notifications</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand/10 text-brand">
                {notifications.filter((n) => n.is_read === 0).length} unread
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleMarkAllRead}
                className="text-[11px] font-semibold text-brand hover:text-brand-hover hover:underline"
              >
                Mark all read
              </button>
              <button
                onClick={onClose}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Notifications List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                You're all caught up! No notifications yet.
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => handleClickNotification(notif)}
                  className={`p-4 hover:bg-slate-50 transition-colors cursor-pointer flex items-start space-x-3 ${
                    notif.is_read === 0 ? 'bg-brand/[0.03]' : ''
                  }`}
                >
                  <div className="p-2 rounded-xl bg-slate-100 border border-slate-200 shrink-0 mt-0.5">
                    {getIcon(notif.type)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className={`text-xs ${notif.is_read === 0 ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>
                      {notif.message}
                    </p>
                    <span className="text-[10px] text-slate-400 flex items-center mt-1">
                      <Clock className="w-3 h-3 mr-1" />
                      {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} •{' '}
                      {new Date(notif.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>

                  {notif.is_read === 0 && (
                    <span className="w-2 h-2 rounded-full bg-brand shrink-0 mt-2" />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

