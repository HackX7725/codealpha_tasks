import React, { useState } from 'react';
import {
  X,
  Zap,
  CheckCircle2,
  Bell,
  Star,
  Clock,
  ArrowRight,
  Plus,
  Sliders,
  Check
} from 'lucide-react';

interface AutomationRule {
  id: string;
  title: string;
  trigger: string;
  action: string;
  enabled: boolean;
  icon: any;
  iconColor: string;
}

interface AutomationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AutomationModal: React.FC<AutomationModalProps> = ({ isOpen, onClose }) => {
  const [rules, setRules] = useState<AutomationRule[]>([
    {
      id: 'rule-1',
      title: 'Auto-Complete Progress on Done',
      trigger: 'When task is moved to "Completed"',
      action: 'Set progress to 100% and notify project owner',
      enabled: true,
      icon: CheckCircle2,
      iconColor: 'text-emerald-500 bg-emerald-50',
    },
    {
      id: 'rule-2',
      title: 'Instant Assignment Notification',
      trigger: 'When task is assigned to a team member',
      action: 'Send direct real-time push alert & badge notification',
      enabled: true,
      icon: Bell,
      iconColor: 'text-brand bg-brand/10',
    },
    {
      id: 'rule-3',
      title: 'Auto-Star Urgent Deliverables',
      trigger: 'When priority is changed to "Urgent"',
      action: 'Star task and pin to executive attention queue',
      enabled: true,
      icon: Star,
      iconColor: 'text-amber-500 bg-amber-50',
    },
    {
      id: 'rule-4',
      title: 'Subtask Checklist Completion Transition',
      trigger: 'When all subtask checklists are checked',
      action: 'Transition task column to "Review"',
      enabled: false,
      icon: Sliders,
      iconColor: 'text-blue-500 bg-blue-50',
    },
    {
      id: 'rule-5',
      title: '24-Hour Deadline Reminder',
      trigger: 'When due date is within 24 hours',
      action: 'Highlight card in red and alert assignee',
      enabled: true,
      icon: Clock,
      iconColor: 'text-purple-500 bg-purple-50',
    },
  ]);

  const [showAddRule, setShowAddRule] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customTrigger, setCustomTrigger] = useState('When task is moved to Review');
  const [customAction, setCustomAction] = useState('Notify QA & Lead Reviewer');
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen) return null;

  const toggleRule = (id: string) => {
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;

    const newRule: AutomationRule = {
      id: `rule-${Date.now()}`,
      title: customTitle.trim(),
      trigger: customTrigger,
      action: customAction,
      enabled: true,
      icon: Zap,
      iconColor: 'text-amber-500 bg-amber-50',
    };

    setRules((prev) => [...prev, newRule]);
    setCustomTitle('');
    setShowAddRule(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-500 flex items-center justify-center font-bold">
              <Zap className="w-4 h-4 fill-amber-500" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">Workflow Automations</h3>
              <p className="text-[11px] text-slate-500">Auto-trigger actions based on board movements & status</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Banner */}
        <div className="bg-amber-50/60 px-6 py-3 border-b border-amber-100/60 flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs text-amber-900 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Rules Engine Active: <strong>{rules.filter(r => r.enabled).length} of {rules.length} rules enabled</strong></span>
          </div>
          <span className="text-[10px] text-amber-700 bg-amber-100/70 px-2 py-0.5 rounded font-bold">
            28 Runs Today
          </span>
        </div>

        {savedSuccess && (
          <div className="bg-emerald-50 text-emerald-800 text-xs px-6 py-2 flex items-center space-x-2 border-b border-emerald-100">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>Automation rule successfully configured and activated!</span>
          </div>
        )}

        {/* Rules List */}
        <div className="p-6 overflow-y-auto space-y-3.5 flex-1 divide-y divide-slate-100">
          {rules.map((rule) => {
            const Icon = rule.icon;
            return (
              <div
                key={rule.id}
                className="pt-3.5 first:pt-0 flex items-start justify-between gap-4 group"
              >
                <div className="flex items-start space-x-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${rule.iconColor}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-slate-900">{rule.title}</h4>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                      <span className="font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">{rule.trigger}</span>
                      <ArrowRight className="w-3 h-3 text-slate-400" />
                      <span className="font-semibold text-brand bg-brand/5 px-1.5 py-0.5 rounded">{rule.action}</span>
                    </div>
                  </div>
                </div>

                {/* Toggle Switch */}
                <button
                  type="button"
                  onClick={() => toggleRule(rule.id)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    rule.enabled ? 'bg-brand' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      rule.enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>

        {/* Add Custom Rule Form */}
        {showAddRule && (
          <form onSubmit={handleAddRule} className="p-6 bg-slate-50 border-t border-slate-200 space-y-3 animate-fadeIn">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Create New Automation</h4>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Rule Name</label>
              <input
                type="text"
                required
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g. Notify QA on Move to Review"
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-brand bg-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">When (Trigger)</label>
                <select
                  value={customTrigger}
                  onChange={(e) => setCustomTrigger(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="When task is moved to Review">When task is moved to Review</option>
                  <option value="When task is created">When task is created</option>
                  <option value="When assignee is removed">When assignee is removed</option>
                  <option value="When priority is set to Urgent">When priority is set to Urgent</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Then (Action)</label>
                <select
                  value={customAction}
                  onChange={(e) => setCustomAction(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="Notify QA & Lead Reviewer">Notify QA & Lead Reviewer</option>
                  <option value="Auto-assign to Emma Watson">Auto-assign to Emma Watson</option>
                  <option value="Pin to starred deliverables">Pin to starred deliverables</option>
                  <option value="Add tag #Automated">Add tag #Automated</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddRule(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-brand hover:bg-brand-hover text-white text-xs font-bold rounded-lg shadow-sm"
              >
                Activate Rule
              </button>
            </div>
          </form>
        )}

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between">
          <button
            onClick={() => setShowAddRule(!showAddRule)}
            className="text-xs font-bold text-brand hover:text-brand-hover flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Custom Automation</span>
          </button>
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

