import React, { useState, useEffect } from 'react';
import { Shield, Lock, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import AnimatedLogoVideo from '../components/AnimatedLogoVideo';

import { computeSecureHash } from '../utils/cryptoUtils';

interface AuthViewProps {
  onLogin: (bookerName?: string) => void;
}

export default function AuthView({ onLogin }: AuthViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!navigator.onLine) {
        // Offline Login Fallback using salted cryptographic hash
        const savedEmail = localStorage.getItem('admin_offline_email');
        const savedHash = localStorage.getItem('admin_offline_hash');
        const secureHash = await computeSecureHash(password);
        
        if (savedEmail === email && (savedHash === secureHash || savedHash === btoa(password))) {
          localStorage.setItem('admin_offline_hash', secureHash);
          localStorage.setItem('shaheen_admin_login_time', Date.now().toString());
          localStorage.setItem('shaheen_admin_auth', 'true');
          onLogin('Admin');
        } else {
          throw new Error('You are offline. Invalid cached credentials or never logged in.');
        }
        return;
      }

      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) throw authError;

      // Verify if the user is an admin
      if (data.session) {
        // Save offline fallback credentials with salted cryptographic hashing
        const secureHash = await computeSecureHash(password);
        localStorage.setItem('admin_offline_email', email);
        localStorage.setItem('admin_offline_hash', secureHash);
        localStorage.setItem('shaheen_admin_login_time', Date.now().toString());
        localStorage.setItem('shaheen_admin_auth', 'true');
        onLogin('Admin');
      }
    } catch (err: any) {
      const msg = err?.message || '';
      if (
        msg.toLowerCase().includes('invalid login credentials') || 
        msg.toLowerCase().includes('invalid email or password') || 
        msg.toLowerCase().includes('invalid cached credentials')
      ) {
        setError('Invalid password or credentials. Pay First!');
      } else {
        setError(msg || 'Invalid email or password. Pay First!');
      }
    } finally {
      setLoading(false);
    }
  };

  const [storeName, setStoreName] = useState(() => {
    const n = localStorage.getItem('shaheen_store_name');
    return (!n || n.toLowerCase().includes('shaheen')) ? 'Distributor Management System' : n;
  });
  const getCleanLogo = () => {
    const raw = localStorage.getItem('shaheen_logo') || localStorage.getItem('shaheen_store_logo');
    return (!raw || raw.toLowerCase().includes('shaheen') || raw === '/logo_old.png') ? '/logo_transparent.png' : raw;
  };
  const [logo, setLogo] = useState(getCleanLogo);

  useEffect(() => {
    const handleBranding = () => {
      const n = localStorage.getItem('shaheen_store_name');
      setStoreName((!n || n.toLowerCase().includes('shaheen')) ? 'Distributor Management System' : n);
      setLogo(getCleanLogo());
    };
    window.addEventListener('branding_updated', handleBranding);
    return () => window.removeEventListener('branding_updated', handleBranding);
  }, []);

  return (
    <div className="fixed inset-0 bg-slate-50 dark:bg-[#0a0a0c] flex items-center justify-center font-sans">
      <div className="bg-white dark:bg-zinc-900/60 backdrop-blur-md border border-slate-200 dark:border-zinc-800/50 rounded-lg shadow-sm p-10 w-[440px] max-w-[90%] flex flex-col items-center">
        
        {/* Animated Video Logo Hero */}
        <div className="mb-4">
          <AnimatedLogoVideo mode="hero" className="w-28 h-28" />
        </div>
        
        <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-slate-50 mb-1">{storeName}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-8 text-center flex items-center justify-center gap-1.5 font-medium">
          <Lock size={14} className="text-indigo-500" /> Admin Access Portal
        </p>

        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Admin Email</label>
            <input 
              type="email" 
              placeholder="admin@dms.local"
              value={email}
              onChange={e => setEmail(e.target.value)}
              onPaste={e => {
                // Prevent clipboard attacks on sensitive fields
                e.preventDefault();
                toast.error("Pasting disabled for security reasons.");
              }}
              className="w-full bg-white dark:bg-[#0a0a0c] border border-slate-200 dark:border-zinc-800/50 rounded-md px-3 pr-10 py-2 text-sm text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all placeholder:text-slate-400"
              autoFocus
              required
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-[34px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          <div className="relative">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Password</label>
            <input 
              type={showPassword ? "text" : "password"} 
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              onPaste={(e) => {
                e.preventDefault();
                toast.error("Pasting disabled for security reasons.");
              }}
              className="w-full bg-white dark:bg-[#0a0a0c] border border-slate-200 dark:border-zinc-800/50 rounded-md px-3 pr-10 py-2 text-sm text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all placeholder:text-slate-400"
              required
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-[34px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {error && <p className="text-rose-500 text-xs font-semibold text-center mt-1 bg-rose-50 dark:bg-rose-900/20 p-2 rounded">{error}</p>}

          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 dark:bg-indigo-500 text-white font-bold text-sm rounded-md py-3 mt-2 hover:bg-indigo-700 dark:hover:bg-indigo-600 transition-colors shadow-sm disabled:opacity-50"
          >
            {loading ? 'Authenticating...' : 'Access Terminal'}
          </button>
        </form>
      </div>
    </div>
  );
}
