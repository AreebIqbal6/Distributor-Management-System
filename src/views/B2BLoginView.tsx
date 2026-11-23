import type { Booker } from '../types/index';
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Shield, ArrowRight, User, Key, WifiOff, Smartphone, Eye, EyeOff } from 'lucide-react';
import { verifyPassword } from '../utils/cryptoUtils';
import toast from 'react-hot-toast';
import AnimatedLogoVideo from '../components/AnimatedLogoVideo';

export default function B2BLoginView({ onLoginSuccess }: { onLoginSuccess: () => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [deferredPrompt, setDeferredPrompt] = useState<any>((window as any).deferredPrompt || null);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone) {
      setIsStandalone(true);
    }
  }, []);

  // We are storing the offline login explicitly since Bookers use weak network
  const handleOfflineLogin = async () => {
    const cachedBookers = localStorage.getItem('shaheen_bookers');
    if (cachedBookers) {
      const bookers = JSON.parse(cachedBookers);
      const target = bookers.find((b: Booker) => b.username === username);
      if (target && await verifyPassword(password, target.auth_token)) {
        // Authenticated offline!
        localStorage.setItem('shaheen_active_booker', JSON.stringify(target));
        localStorage.setItem('shaheen_bookerName', target.name);
        onLoginSuccess();
        return true;
      }
    }
    return false;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      if (!username || !password) throw new Error('Username and password are required');
      
      if (navigator.onLine) {
        // Online: verify against database directly to guarantee credential freshness
        const { data, error: fetchErr } = await supabase
          .from('bookers')
          .select('*')
          .eq('username', username)
          .single();
          
        if (fetchErr || !data) {
          throw new Error('Invalid username or password. Pay First!');
        }

        const isValid = await verifyPassword(password, data.auth_token);
        if (!isValid) {
          throw new Error('Invalid username or password. Pay First!');
        }

        // Success! Cache booker credentials for offline use and active session validation
        const cachedBookers = localStorage.getItem('shaheen_bookers');
        const bookersList = cachedBookers ? JSON.parse(cachedBookers) : [];
        const existingIdx = bookersList.findIndex((b: Booker) => b.id === data.id || b.username === data.username);
        if (existingIdx >= 0) {
          bookersList[existingIdx] = data;
        } else {
          bookersList.push(data);
        }
        localStorage.setItem('shaheen_bookers', JSON.stringify(bookersList));

        // Keep auth_token and username so B2BAuthWrapper can detect credential changes and log out
        localStorage.setItem('shaheen_active_booker', JSON.stringify(data));
        localStorage.setItem('shaheen_bookerName', data.name);
        localStorage.setItem('shaheen_booker_login_time', Date.now().toString());
        onLoginSuccess();
      } else {
        // Offline: try cached credentials
        const offlineSuccess = await handleOfflineLogin();
        if (!offlineSuccess) {
          throw new Error('You are offline. Invalid credentials. Pay First!');
        }
      }

    } catch (err: unknown) {
      console.error('Login Error:', err);
      setError(err.message || 'Failed to authenticate. Check your connection.');
    } finally {
      setIsLoading(false);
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
    
    const handleBeforeInstallPrompt = (e: unknown) => {
      (e as any).preventDefault();
      setDeferredPrompt(e);
      (window as any).deferredPrompt = e;
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    
    if ((window as any).deferredPrompt) {
      setDeferredPrompt((window as any).deferredPrompt);
    }
    
    return () => {
      window.removeEventListener('branding_updated', handleBranding);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  return (
    <div className="fixed inset-0 bg-slate-50 dark:bg-[#0a0a0c] flex flex-col items-center justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="mx-auto mb-6 flex justify-center">
          <AnimatedLogoVideo mode="hero" className="w-32 h-32" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          Booker Portal
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 mb-4">
          Field Agent Station Access
        </p>

        {!isStandalone && (
        <button
          onClick={async () => {
            if (deferredPrompt) {
              deferredPrompt.prompt();
              const { outcome } = await deferredPrompt.userChoice;
              if (outcome === 'accepted') {
                setDeferredPrompt(null);
              }
            } else {
              const isIos = () => {
                const userAgent = window.navigator.userAgent.toLowerCase();
                return /iphone|ipad|ipod/.test(userAgent);
              };
              if (isIos()) {
                toast.success("To install on iPhone: Tap the Share button at the bottom, then 'Add to Home Screen'.", { duration: 5000 });
              } else {
                toast("App might already be installed, or your browser doesn't support automatic installation. Try opening browser menu and selecting 'Install App' or 'Add to Home Screen'.", { duration: 5000 });
              }
            }
          }}
          className="mx-auto flex items-center gap-2 bg-slate-900 dark:bg-slate-50 text-white dark:text-slate-900 px-4 py-2 rounded-lg text-xs font-semibold shadow-sm hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer"
        >
          <Smartphone size={14} /> Install Booker App
        </button>
        )}
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white dark:bg-zinc-900/60 backdrop-blur-md py-6 px-4 shadow-sm sm:rounded-xl sm:px-8 border border-slate-200 dark:border-zinc-800">
          
          <div className="mb-5 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 p-2.5 rounded-lg flex items-center gap-2 text-xs font-medium border border-amber-200/60 dark:border-amber-800/30">
             <WifiOff size={15} /> Offline Login Supported
          </div>

          <form className="space-y-4" onSubmit={handleLogin}>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="appearance-none block w-full pl-9 pr-3 py-2 text-sm border border-slate-300 dark:border-zinc-700 rounded-lg shadow-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-slate-50 dark:bg-[#0a0a0c] text-slate-900 dark:text-white transition-colors"
                  placeholder="Enter your username"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Key className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="appearance-none block w-full pl-9 pr-3 py-2 text-sm border border-slate-300 dark:border-zinc-700 rounded-lg shadow-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-slate-50 dark:bg-[#0a0a0c] text-slate-900 dark:text-white transition-colors"
                  placeholder="Enter your password"
                />
              </div>
            </div>

            {error && (
              <div className="text-red-500 text-xs font-medium bg-red-50 dark:bg-red-900/20 p-2.5 rounded-lg border border-red-200 dark:border-red-800/30">
                {error}
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center items-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Authenticating...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    Sign In Securely <ArrowRight size={18} />
                  </div>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
