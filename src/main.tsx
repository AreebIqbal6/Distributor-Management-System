import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import ErrorBoundary from './components/ErrorBoundary.tsx'
import { registerSW } from 'virtual:pwa-register'
import toast from 'react-hot-toast';
import packageJson from '../package.json';
import { updateDynamicBrandAndIcons } from './utils/dynamicBrandUpdater';

const CURRENT_VERSION = packageJson.version;

// Pre-flight boot self-healing & automatic cache purging on version upgrade
try {
  // Check for force-update or cache-bust parameters in URL
  if (typeof window !== 'undefined' && window.location) {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.has('force_update') || searchParams.has('dms_v')) {
      if ('caches' in window) {
        caches.keys().then(keys => Promise.all(keys.map(k => caches.delete(k)))).catch(() => {});
      }
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then(regs => {
          regs.forEach(r => r.update().catch(() => {}));
        }).catch(() => {});
      }
      searchParams.delete('force_update');
      searchParams.delete('dms_v');
      const cleanSearch = searchParams.toString() ? '?' + searchParams.toString() : '';
      window.history.replaceState(null, '', window.location.pathname + cleanSearch + window.location.hash);
    }
  }

  const legacyStoreName = localStorage.getItem('shaheen_store_name');
  if (!legacyStoreName || legacyStoreName.toLowerCase().includes('shaheen')) {
    localStorage.setItem('shaheen_store_name', 'Distributor Management System');
  }

  const legacyLogo = localStorage.getItem('shaheen_logo');
  if (!legacyLogo || legacyLogo.toLowerCase().includes('shaheen') || legacyLogo === '/logo_old.png') {
    localStorage.setItem('shaheen_logo', '/logo_transparent.png');
  }

  const legacyStoreLogo = localStorage.getItem('shaheen_store_logo');
  if (!legacyStoreLogo || legacyStoreLogo.toLowerCase().includes('shaheen') || legacyStoreLogo === '/logo_old.png') {
    localStorage.setItem('shaheen_store_logo', '/logo_transparent.png');
  }

  // Version check for CacheStorage purging
  const storedVersion = localStorage.getItem('dms_app_version');
  if (storedVersion !== CURRENT_VERSION) {
    console.log(`[Version Transition] Upgrading from ${storedVersion || 'legacy'} to ${CURRENT_VERSION}`);
    localStorage.setItem('dms_app_version', CURRENT_VERSION);
    if (typeof window !== 'undefined' && 'caches' in window) {
      caches.keys().then((keys) => {
        keys.forEach((key) => caches.delete(key));
      }).catch(console.warn);
    }
  }

  // Apply clean dynamic branding & cache-busted icons immediately at boot
  const bootStoreName = localStorage.getItem('shaheen_store_name') || 'Distributor Management System';
  const bootLogo = localStorage.getItem('shaheen_logo') || '/logo_transparent.png';
  updateDynamicBrandAndIcons(bootStoreName, bootLogo, CURRENT_VERSION);
} catch (e) {
  console.warn('[Bootstrap] Error during pre-flight setup:', e);
}

// Controller change listener for instant seamless reload on SW activation
let refreshing = false;
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!refreshing) {
      refreshing = true;
      console.log('[PWA] Service Worker updated and claimed clients. Reloading...');
      window.location.reload();
    }
  });
}

// Register PWA service worker with automatic prompt and auto-activation
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    console.log('[PWA] New version detected! Automatically activating update...');
    toast.loading('Applying system update...', { id: 'pwa-auto-update', duration: 2500 });
    // Proactively skip waiting and claim clients
    updateSW(true);
  },
  onOfflineReady() {
    console.log('[PWA] App ready to work offline');
  },
});

// Check for updates every 3 minutes
setInterval(() => {
  updateSW(false);
}, 3 * 60 * 1000);

// Also check when tab / app comes into foreground
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    updateSW(false);
  }
});

// Auto-recover from Vite chunk hash mismatches during app updates / Vercel deployments
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  const lastReload = sessionStorage.getItem('shaheen_last_chunk_reload');
  const now = Date.now();
  // Prevent infinite reload loops (only reload if not reloaded in the last 15 seconds)
  if (!lastReload || now - parseInt(lastReload, 10) > 15000) {
    sessionStorage.setItem('shaheen_last_chunk_reload', now.toString());
    window.location.reload();
  }
});

// Capture PWA install prompt globally before React lazy loads views
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  (window as any).deferredPrompt = e;
});

// Track when app is successfully installed
window.addEventListener('appinstalled', () => {
  localStorage.setItem('shaheen_pwa_installed', 'true');
  console.log('PWA was installed');
});

// If the app is currently running in standalone mode, it must be installed
if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone) {
  localStorage.setItem('shaheen_pwa_installed', 'true');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
