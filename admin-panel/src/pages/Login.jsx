import { useState } from 'react';
import api from '../api';
import { showAlert, showLoader, closeLoader } from '../utils/swalUtils';
import { Mail, Lock, ArrowRight, ShieldCheck } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    showLoader('Logging in', 'Verifying credentials...');
    try {
      const res = await api.post('/auth/login', { email, password });
      closeLoader();
      if (res.data.user.role === 'admin' || res.data.user.role === 'subadmin') {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        window.location.href = '/';
      } else {
        showAlert('Access Denied', 'Only admin or subadmin can login here.', 'error');
      }
    } catch {
      closeLoader();
      showAlert('Login Failed', 'Invalid credentials', 'error');
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{ backgroundColor: 'var(--bg-sidebar)' }}
    >
      {/* Ambient Background Glows */}
      <div
        className="absolute -top-32 -left-32 w-96 h-96 rounded-full blur-3xl opacity-30 pointer-events-none"
        style={{ background: 'var(--brand-primary)' }}
      />
      <div
        className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full blur-3xl opacity-25 pointer-events-none"
        style={{ background: 'var(--brand-secondary)' }}
      />

      <div className="relative z-10 w-full max-w-md qs-page">
        <div className="bg-white/95 backdrop-blur-xl p-8 md:p-10 rounded-3xl shadow-2xl border border-white/20">
          <div className="text-center mb-8">
            <div className="w-24 h-24 mx-auto mb-4 rounded-2xl overflow-hidden shadow-lg border-2 border-indigo-100 bg-slate-950 p-1">
              <img
                src="/logo.jpg"
                alt="Quick Service"
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight uppercase">
              Quick Service
            </h1>
            <p className="text-xs font-semibold tracking-wider text-slate-500 mt-1 uppercase">
              Nawadih, Jarmundi, Dumka • 9973546922
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold">
              <ShieldCheck size={14} /> Admin Portal
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="email"
                  className="qs-input pl-10 pr-4 py-3 text-sm"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@gmail.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="password"
                  className="qs-input pl-10 pr-4 py-3 text-sm"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="qs-btn-primary w-full py-3.5 text-sm flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              Sign In to Dashboard <ArrowRight size={17} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
