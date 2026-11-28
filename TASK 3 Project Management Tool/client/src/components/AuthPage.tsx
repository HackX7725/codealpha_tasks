import React, { useState } from 'react';
import {
  Lock,
  Mail,
  User,
  Briefcase,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Users
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AuthPage: React.FC = () => {
  const { login, register } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('password123');
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const demoAccounts = [
    {
      name: 'Alex Morgan',
      email: 'alex@taskmanly.com',
      role: 'Lead Product Designer',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
      badge: 'Admin'
    },
    {
      name: 'Sarah Connor',
      email: 'sarah@taskmanly.com',
      role: 'Principal Product Manager',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=80',
      badge: 'Member'
    },
    {
      name: 'David Miller',
      email: 'david@taskmanly.com',
      role: 'Senior Frontend Engineer',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
      badge: 'Member'
    },
    {
      name: 'Emma Watson',
      email: 'emma@taskmanly.com',
      role: 'UX Researcher & QA',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80',
      badge: 'Member'
    }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'signin') {
        await login(email, password);
      } else {
        if (!name.trim()) throw new Error('Please enter your full name');
        await register(name.trim(), email.trim(), password, title.trim());
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string) => {
    setError(null);
    setLoading(true);
    try {
      await login(demoEmail, 'password123');
    } catch (err: any) {
      setError(err.message || 'Quick demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-[#0F0F1A] text-white flex flex-col justify-between select-none relative overflow-x-hidden font-sans">
      {/* Background Ambient Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-brand/20 blur-[130px] rounded-full pointer-events-none" />

      {/* Top Navbar */}
      <header className="px-8 py-6 flex items-center justify-between border-b border-[#1E1F36] relative z-10">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-brand flex items-center justify-center text-white font-bold shadow-lg shadow-brand/40">
            <span className="text-lg font-black tracking-tight">T</span>
          </div>
          <div>
            <span className="text-white font-black text-xl tracking-tight">Taskmanly</span>
            <span className="ml-2 px-2 py-0.5 text-[10px] font-bold bg-brand/20 text-brand-300 rounded border border-brand/30">
              PRO WORKSPACE
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Encrypted JWT & BCrypt Security</span>
        </div>
      </header>

      {/* Main Content Card Container */}
      <main className="flex-1 flex items-center justify-center p-6 relative z-10 my-4">
        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* Left Column: Brand Pitch & 1-Click Persona Login */}
          <div className="md:col-span-6 space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/30 text-brand-300 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Next-Gen Collaborative Platform</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
                Manage projects, collaborate in real time.
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed">
                Kanban boards, interactive Gantt timelines, deep subtask management, and WebSocket-powered instant updates.
              </p>
            </div>

            {/* 1-Click Quick Demo Access */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center">
                  <Users className="w-3.5 h-3.5 mr-1.5 text-brand" />
                  Instant Demo Login (1-Click)
                </span>
                <span className="text-[11px] text-brand-300">Pre-seeded accounts</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {demoAccounts.map((demo) => (
                  <button
                    key={demo.email}
                    type="button"
                    onClick={() => handleQuickDemoLogin(demo.email)}
                    disabled={loading}
                    className="p-3 rounded-xl bg-[#151627] hover:bg-[#1E1F38] border border-[#252642] hover:border-brand/60 text-left transition-all group active:scale-[0.98]"
                  >
                    <div className="flex items-center space-x-2.5 mb-1.5">
                      <img
                        src={demo.avatar}
                        alt={demo.name}
                        className="w-7 h-7 rounded-full object-cover ring-1 ring-brand/50"
                      />
                      <div className="truncate">
                        <div className="text-xs font-bold text-white group-hover:text-brand-300 transition-colors truncate">
                          {demo.name}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">{demo.role}</div>
                      </div>
                    </div>
                    <div className="text-[10px] font-mono text-brand flex items-center justify-between pt-1 border-t border-[#252642]/60">
                      <span>Click to Enter</span>
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Login / Register Card */}
          <div className="md:col-span-6 bg-[#151627] border border-[#252642] rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6">
            {/* Mode Tabs */}
            <div className="grid grid-cols-2 p-1 bg-[#0F0F1A] rounded-xl border border-[#252642]">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                }}
                className={`py-2 text-xs font-bold rounded-lg transition-all ${
                  mode === 'signin'
                    ? 'bg-brand text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`py-2 text-xs font-bold rounded-lg transition-all ${
                  mode === 'signup'
                    ? 'bg-brand text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs font-medium">
                {error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Full Name *</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Jordan Hayes"
                        className="w-full bg-[#0F0F1A] border border-[#252642] focus:border-brand rounded-xl py-2.5 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Job Title / Role</label>
                    <div className="relative">
                      <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Senior Mobile Engineer"
                        className="w-full bg-[#0F0F1A] border border-[#252642] focus:border-brand rounded-xl py-2.5 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Work Email *</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@taskmanly.com"
                    className="w-full bg-[#0F0F1A] border border-[#252642] focus:border-brand rounded-xl py-2.5 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Password *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#0F0F1A] border border-[#252642] focus:border-brand rounded-xl py-2.5 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              {mode === 'signin' && (
                <div className="p-3 bg-[#0F0F1A] border border-[#252642] rounded-xl space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-slate-300 font-semibold text-[11px]">
                    <span>Demo Password for all profiles:</span>
                    <span className="text-brand-300 bg-brand/20 px-2 py-0.5 rounded font-mono font-bold select-all">
                      password123
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 leading-relaxed">
                    💡 <em>Tip: You can also click any of the 4 persona cards on the left to sign in with 1-click!</em>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-brand hover:bg-brand-hover active:scale-[0.98] disabled:bg-slate-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-brand/30 flex items-center justify-center space-x-2 transition-all mt-2"
              >
                <span>{loading ? 'Authenticating...' : mode === 'signin' ? 'Sign In to Workspace' : 'Create Free Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-8 py-4 border-t border-[#1E1F36] text-center text-xs text-slate-500 relative z-10">
        Taskmanly SaaS Platform • Royal Electric Blue #4C4DDC Design System
      </footer>
    </div>
  );
};

