import React, { useState, useEffect } from 'react';

export interface AnimatedLogoVideoProps {
  mode?: 'loader' | 'hero' | 'splash';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  label?: string;
  onComplete?: () => void;
  loop?: boolean;
  interactive?: boolean;
}

export default function AnimatedLogoVideo({
  mode = 'loader',
  size = 'md',
  className = '',
  label,
  onComplete,
  interactive = true,
}: AnimatedLogoVideoProps) {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768 || window.innerHeight > window.innerWidth;
  });
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    const checkOrientation = () => {
      setIsMobile(window.innerWidth < 768 || window.innerHeight > window.innerWidth);
    };

    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  // Standard responsive sizing scale (1:1 aspect ratio):
  // xs: 32px (micro status)
  // sm: 48px (compact cards / table loaders)
  // md: 80px (modals, section loaders)
  // lg: 120px (auth hero cards)
  // xl: 144px–192px (desktop full-page portal loader & session verifier)
  const sizeClasses: Record<string, string> = {
    xs: 'w-8 h-8',
    sm: 'w-12 h-12',
    md: 'w-20 h-20',
    lg: 'w-28 h-28 sm:w-32 sm:h-32',
    xl: 'w-32 h-32 sm:w-40 sm:h-40 md:w-44 md:h-44',
  };

  const hasCustomSize = className.includes('w-') || className.includes('h-');
  const sizeClass = hasCustomSize ? '' : (sizeClasses[size] || sizeClasses.md);

  // Handle splash completion
  const handleSkip = () => {
    if (mode === 'splash') {
      setIsFadingOut(true);
      setTimeout(() => {
        onComplete?.();
      }, 300);
    }
  };

  // 1. FULLSCREEN INTRO SPLASH MODE
  if (mode === 'splash') {
    const splashWebm = isMobile
      ? '/logo_reveal_transparent_vertical.webm'
      : '/logo_reveal_transparent_horizontal.webm';

    return (
      <div
        onClick={handleSkip}
        className={`fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-white dark:bg-[#0a0a0c] transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] select-none ${
          isFadingOut ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
        }`}
        style={{ willChange: 'opacity, transform' }}
      >
        <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
          <video
            autoPlay
            muted
            playsInline
            loop={false}
            preload="auto"
            onEnded={() => {
              setIsFadingOut(true);
              setTimeout(() => onComplete?.(), 400);
            }}
            onError={handleSkip}
            className="w-full h-full object-contain pointer-events-none"
          >
            <source src={splashWebm} type="video/webm" />
            <source src="/logo_loader.webm" type="video/webm" />
            <img
              src="/logo_loader.webp"
              alt="Distributor Management System"
              className="w-48 h-48 sm:w-64 sm:h-64 object-contain"
            />
          </video>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            handleSkip();
          }}
          className="absolute bottom-6 right-6 px-4 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white bg-slate-100/80 dark:bg-zinc-800/80 hover:bg-slate-200/90 dark:hover:bg-zinc-700/90 backdrop-blur-md rounded-full shadow-sm transition-all active:scale-95 border border-slate-200/60 dark:border-zinc-700/60"
        >
          Skip Intro
        </button>
      </div>
    );
  }

  // 2. TRANSPARENT COME-AND-GO ANIMATED LOADER
  // Calibrated 1.5s loop (Come -> Hold -> Go) matching the exact rhythm of loading.
  // 100% true alpha transparency, visible from frame 0 with zero blank canvas.
  if (mode === 'loader') {
    return (
      <div className={`flex flex-col items-center justify-center ${className}`}>
        <div className={`relative ${sizeClass} flex items-center justify-center select-none`}>
          {/* Ambient emerald & navy breathing glow backdrop */}
          <div
            className="absolute inset-0 rounded-full bg-emerald-500/15 dark:bg-emerald-400/20 blur-xl pointer-events-none animate-pulse"
            style={{ animationDuration: '1.5s' }}
          />

          {/* Active 100% Transparent Calibrated Come-and-Go Animated Emblem */}
          <picture className="relative z-10 w-full h-full flex items-center justify-center">
            <source srcSet="/logo_loader.webp" type="image/webp" />
            <img
              src="/logo_loader.webp"
              alt="Distributor Management System"
              className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_8px_20px_rgba(16,185,129,0.22)]"
              loading="eager"
              decoding="sync"
            />
          </picture>
        </div>
        {label && (
          <p className="mt-4 text-xs sm:text-sm font-semibold tracking-wide text-slate-700 dark:text-zinc-200 text-center animate-pulse">
            {label}
          </p>
        )}
      </div>
    );
  }

  // 3. HERO EMBLEM MODE (Used in Auth / Booker Login / Role Selection cards)
  return (
    <div
      title={interactive ? 'Distributor Management System' : undefined}
      className={`relative ${sizeClass} flex items-center justify-center transition-transform duration-300 ${
        interactive ? 'cursor-pointer hover:scale-105 active:scale-95' : ''
      } ${className}`}
    >
      <div
        className="absolute inset-0 rounded-full bg-emerald-500/10 dark:bg-emerald-400/15 blur-lg pointer-events-none"
      />
      <picture className="relative z-10 w-full h-full flex items-center justify-center">
        <source srcSet="/logo_loader.webp" type="image/webp" />
        <img
          src="/logo_loader.webp"
          alt="Distributor Management System Logo"
          className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_4px_12px_rgba(16,185,129,0.20)]"
          loading="eager"
          decoding="sync"
        />
      </picture>
    </div>
  );
}
