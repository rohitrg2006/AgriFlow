import React, { useState } from 'react';
import { Lock, ArrowRight, AlertCircle, Smartphone, ShieldCheck } from 'lucide-react';

export type AppRole = 'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: { email: string; name: string; role: AppRole; token: string }) => void;
  initialRole?: AppRole;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  initialRole = 'CENTRE_OPERATOR',
}) => {
  const normalizeRole = (role: AppRole): 'FARMER' | 'CENTRE_OPERATOR' =>
    role === 'FARMER' ? 'FARMER' : 'CENTRE_OPERATOR';

  const [selectedRole, setSelectedRole] = useState<'FARMER' | 'CENTRE_OPERATOR'>(normalizeRole(initialRole));
  const [email, setEmail] = useState(
    normalizeRole(initialRole) === 'FARMER' ? 'farmer@demo.com' : 'operator@demo.com'
  );
  const [password, setPassword] = useState('password123');
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleRoleTabChange = (role: 'FARMER' | 'CENTRE_OPERATOR') => {
    setSelectedRole(role);
    setErrorMsg('');
    setEmail(role === 'FARMER' ? 'farmer@demo.com' : 'operator@demo.com');
    setPassword('password123');
  };

  const performLogin = async (loginEmail: string, loginPassword: string, fallbackRole: 'FARMER' | 'CENTRE_OPERATOR') => {
    setIsLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.user && data.token) {
        onLoginSuccess({
          email: data.user.email,
          name: data.user.name,
          role: data.user.role,
          token: data.token,
        });
        onClose();
        return;
      }

      setErrorMsg(data.error || 'Invalid email or password. Demo password is: password123');
    } catch {
      // Offline fallback strictly for demo credentials
      if (loginPassword === 'password123') {
        onLoginSuccess({
          email: loginEmail.trim(),
          name: fallbackRole === 'FARMER' ? 'Ramesh Gowda' : 'Suresh Patil (Operator)',
          role: fallbackRole,
          token: `offline-token-${Date.now()}`,
        });
        onClose();
      } else {
        setErrorMsg('Cannot reach server. Demo password is: password123');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLogin(email, password, selectedRole);
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#131b2e] border border-slate-200 dark:border-[#26334d] rounded-2xl p-6 max-w-md w-full space-y-5 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#26334d]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white font-mono">SIGN IN TO AGRI-FLOW</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">One simple operator login for all centre &amp; district tasks</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login dialog"
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white font-mono text-sm cursor-pointer p-1"
          >
            ✕
          </button>
        </div>

        {/* Simple 2-Role Selector */}
        <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-[#0b0f19] p-1 rounded-xl border border-slate-200 dark:border-[#26334d]">
          <button
            type="button"
            onClick={() => handleRoleTabChange('FARMER')}
            className={`py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              selectedRole === 'FARMER'
                ? 'bg-emerald-600 text-white shadow-xs font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Farmer
          </button>

          <button
            type="button"
            onClick={() => handleRoleTabChange('CENTRE_OPERATOR')}
            className={`py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              selectedRole === 'CENTRE_OPERATOR'
                ? 'bg-amber-600 text-white shadow-xs font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Operator (All Tasks)
          </button>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-700/60 rounded-xl p-3 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
            {errorMsg}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="text-slate-700 dark:text-slate-300 block mb-1 font-mono font-medium">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-300 dark:border-[#26334d] rounded-lg p-2.5 text-slate-900 dark:text-white font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="text-slate-700 dark:text-slate-300 block mb-1 font-mono font-medium">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-50 dark:bg-[#0b0f19] border border-slate-300 dark:border-[#26334d] rounded-lg p-2.5 text-slate-900 dark:text-white font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-3 rounded-xl font-bold text-xs text-white shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${
                selectedRole === 'CENTRE_OPERATOR'
                  ? 'bg-amber-600 hover:bg-amber-500'
                  : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              {isLoading
                ? 'Signing In...'
                : selectedRole === 'FARMER'
                ? 'Sign In as Farmer'
                : 'Sign In as Operator (All Access)'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>

        {/* 1-Click Demo Access */}
        <div className="bg-slate-50 dark:bg-[#0b0f19] rounded-xl p-3 border border-slate-200 dark:border-[#26334d] text-[11px] space-y-2">
          <span className="text-emerald-700 dark:text-emerald-400 font-bold block">1-Click Quick Sign In:</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => performLogin('farmer@demo.com', 'password123', 'FARMER')}
              className="bg-emerald-100 hover:bg-emerald-200 dark:bg-[#1e293b] dark:hover:bg-[#26334d] text-emerald-800 dark:text-emerald-300 px-3 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800 cursor-pointer font-semibold"
            >
              Farmer Demo
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => performLogin('operator@demo.com', 'password123', 'CENTRE_OPERATOR')}
              className="bg-amber-100 hover:bg-amber-200 dark:bg-[#1e293b] dark:hover:bg-[#26334d] text-amber-800 dark:text-amber-300 px-3 py-2 rounded-lg border border-amber-300 dark:border-amber-800 cursor-pointer font-semibold"
            >
              Operator Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
