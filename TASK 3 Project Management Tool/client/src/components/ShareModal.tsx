import React, { useState, useEffect } from 'react';
import {
  X,
  Share2,
  Copy,
  Check,
  UserPlus,
  Shield,
  Globe,
  Lock,
  Mail
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import { api } from '../services/api';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose }) => {
  const { currentProject, members, refreshProject } = useProject();

  const [copied, setCopied] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [inviteRole, setInviteRole] = useState('Member');
  const [availableUsers, setAvailableUsers] = useState<any[]>([]);
  const [isInviting, setIsInviting] = useState(false);
  const [inviteSuccess, setInviteSuccess] = useState(false);

  useEffect(() => {
    async function loadAvailableUsers() {
      try {
        const res = await api.getUsers();
        // Filter out users who are already members
        const currentMemberIds = new Set(members.map((m) => m.id));
        const filtered = res.users.filter((u: any) => !currentMemberIds.has(u.id));
        setAvailableUsers(filtered);
      } catch (err) {
        console.error('Failed to load users:', err);
      }
    }

    if (isOpen) {
      loadAvailableUsers();
    }
  }, [isOpen, members]);

  if (!isOpen || !currentProject) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId || isInviting) return;

    try {
      setIsInviting(true);
      await api.addProjectMember(currentProject.id, {
        user_id: selectedUserId,
        role: inviteRole,
      });
      await refreshProject();
      setSelectedUserId('');
      setInviteSuccess(true);
      setTimeout(() => setInviteSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to invite member:', err);
    } finally {
      setIsInviting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center font-bold">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">Share "{currentProject.title}"</h3>
              <p className="text-[11px] text-slate-500">Manage member access and collaboration permissions</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Copy Link Section */}
        <div className="p-6 pb-4 border-b border-slate-100">
          <label className="block text-xs font-bold text-slate-600 mb-1.5">Shareable Workspace Link</label>
          <div className="flex items-center space-x-2">
            <input
              type="text"
              readOnly
              value={window.location.href}
              className="flex-1 text-xs px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-600 font-mono focus:outline-none"
            />
            <button
              onClick={handleCopyLink}
              className={`px-4 py-2.5 text-xs font-bold rounded-xl flex items-center space-x-1.5 transition-all shadow-sm ${
                copied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-brand hover:bg-brand-hover text-white shadow-brand/20'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Invite Member Section */}
        <div className="p-6 pb-4 border-b border-slate-100 bg-slate-50/40">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5 flex items-center">
            <UserPlus className="w-4 h-4 mr-1.5 text-brand" />
            Invite Teammate to Project
          </h4>

          {inviteSuccess && (
            <div className="mb-3 bg-emerald-50 text-emerald-800 text-xs px-3 py-2 rounded-lg flex items-center space-x-2 border border-emerald-200">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>Teammate successfully added to the project roster!</span>
            </div>
          )}

          <form onSubmit={handleInvite} className="flex items-center space-x-2">
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="flex-1 text-xs px-3.5 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-brand"
            >
              <option value="">Select a team member to add...</option>
              {availableUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} — {u.title || u.email}
                </option>
              ))}
            </select>

            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              className="w-28 text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-brand font-semibold"
            >
              <option value="Member">Editor</option>
              <option value="Viewer">Viewer</option>
              <option value="Admin">Admin</option>
            </select>

            <button
              type="submit"
              disabled={!selectedUserId || isInviting}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-bold rounded-xl transition-all shadow-sm"
            >
              Invite
            </button>
          </form>
        </div>

        {/* Project Members List */}
        <div className="p-6 overflow-y-auto flex-1 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Project Members ({members.length})</span>
            <span>Role</span>
          </div>

          <div className="space-y-2">
            {members.map((member) => (
              <div
                key={member.id}
                className="p-3 rounded-xl border border-slate-100 hover:border-slate-200 bg-white flex items-center justify-between transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <img
                    src={member.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                    alt={member.name}
                    className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900">{member.name}</div>
                    <div className="text-[11px] text-slate-500">{member.email}</div>
                  </div>
                </div>

                <span
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                    member.role === 'Owner'
                      ? 'bg-brand/10 text-brand border border-brand/20'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {member.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between">
          <div className="flex items-center space-x-1.5 text-xs text-slate-500">
            <Globe className="w-3.5 h-3.5 text-emerald-500" />
            <span>Workspace access enabled</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

