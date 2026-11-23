import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, ShoppingBag, ArrowRight } from 'lucide-react';
import AnimatedLogoVideo from '../components/AnimatedLogoVideo';

const RoleSelectionView = () => {
  const navigate = useNavigate();

  const handleSelectRole = (role: 'admin' | 'booker') => {
    localStorage.setItem('shaheen_app_mode', role);
    navigate(role === 'admin' ? '/admin' : '/booker');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0a0c] flex flex-col items-center justify-center p-6">
      <div className="max-w-2xl w-full">
        <div className="text-center mb-10">
          <div className="flex justify-center mb-5">
            <AnimatedLogoVideo mode="hero" className="w-24 h-24" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Configure Station Role</h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">Select the operational role for this device.</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {/* Admin Option */}
          <button
            onClick={() => handleSelectRole('admin')}
            className="group bg-white dark:bg-zinc-900/60 p-6 rounded-xl border border-slate-200 dark:border-zinc-800 hover:border-slate-400 dark:hover:border-zinc-600 shadow-sm transition-colors text-left cursor-pointer"
          >
            <div className="w-10 h-10 bg-slate-100 dark:bg-zinc-800 rounded-lg flex items-center justify-center mb-4 text-slate-700 dark:text-slate-300">
              <Shield size={20} />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-1.5">Administrator POS</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mb-4 leading-relaxed">
              Full inventory management, cash control, accounting ledgers, and settings for main terminal.
            </p>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
              <span>Open Admin Station</span>
              <ArrowRight size={14} />
            </div>
          </button>

          {/* Booker Option */}
          <button
            onClick={() => handleSelectRole('booker')}
            className="group bg-white dark:bg-zinc-900/60 p-6 rounded-xl border border-slate-200 dark:border-zinc-800 hover:border-slate-400 dark:hover:border-zinc-600 shadow-sm transition-colors text-left cursor-pointer"
          >
            <div className="w-10 h-10 bg-slate-100 dark:bg-zinc-800 rounded-lg flex items-center justify-center mb-4 text-slate-700 dark:text-slate-300">
              <ShoppingBag size={20} />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-1.5">Field Booker Portal</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mb-4 leading-relaxed">
              Order booking, catalog viewing, client registers, and GPS route logging for field devices.
            </p>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
              <span>Open Booker Station</span>
              <ArrowRight size={14} />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default RoleSelectionView;

