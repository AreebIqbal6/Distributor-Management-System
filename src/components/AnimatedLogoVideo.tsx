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
  // xs: 28px–32px (micro indicators)
  // sm: 40px–48px (table row / compact card loaders)
  // md: 64px–80px (modal / section loaders)
  // lg: 96px–112px (auth / hero cards)
  // xl: 128px–144px (full-page portal loader & session verifier)
  const sizeClasses: Record<string, string> = {
    xs: 'w-7 h-7 sm:w-8 sm:h-8',
    sm: 'w-10 h-10 sm:w-12 sm:h-12',
    md: 'w-16 h-16 sm:w-20 sm:h-20',
    lg: 'w-24 h-24 sm:w-28 sm:h-28',
    xl: 'w-32 h-32 sm:w-36 sm:h-36',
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
            <picture className="w-48 h-48 sm:w-64 sm:h-64 flex items-center justify-center">
              <source srcSet="/logo_transparent.webp" type="image/webp" />
              <img
                src="/logo_transparent.png"
                alt="Distributor Management System"
                className="w-full h-full object-contain"
              />
            </picture>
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

  // 2. TRANSPARENT COME-AND-GO CONTINUOUS ANIMATED LOADER
  // Calibrated 1.8s loop (Come -> Hold -> Go) matching the exact rhythm of loading.
  // 100% true alpha transparency, zero cream box, instant 0ms first frame.
  if (mode === 'loader') {
    return (
      <div className={`flex flex-col items-center justify-center ${className}`}>
        <style>{`
          @keyframes dms-come-and-go {
            0% {
              opacity: 0.35;
              transform: scale(0.92);
              filter: drop-shadow(0 4px 12px rgba(16, 185, 129, 0.15));
            }
            40% {
              opacity: 1;
              transform: scale(1.02);
              filter: drop-shadow(0 12px 28px rgba(16, 185, 129, 0.35));
            }
            60% {
              opacity: 1;
              transform: scale(1.00);
              filter: drop-shadow(0 8px 22px rgba(16, 185, 129, 0.28));
            }
            100% {
              opacity: 0.35;
              transform: scale(0.92);
              filter: drop-shadow(0 4px 12px rgba(16, 185, 129, 0.15));
            }
          }
          @keyframes dms-glow-breathe {
            0%, 100% {
              transform: scale(0.85);
              opacity: 0.15;
            }
            50% {
              transform: scale(1.15);
              opacity: 0.35;
            }
          }
        `}</style>
        <div className={`relative ${sizeClass} flex items-center justify-center select-none`}>
          {/* Ambient emerald & navy breathing glow backlight */}
          <div
            className="absolute inset-0 rounded-full bg-emerald-500/20 dark:bg-emerald-400/25 blur-xl pointer-events-none"
            style={{
              animation: 'dms-glow-breathe 1.8s ease-in-out infinite',
              willChange: 'transform, opacity',
            }}
          />

          {/* Active 100% Transparent Calibrated Come-and-Go Animated Emblem */}
          <picture
            className="relative z-10 w-full h-full flex items-center justify-center"
            style={{
              animation: 'dms-come-and-go 1.8s cubic-bezier(0.4, 0, 0.2, 1) infinite',
              willChange: 'transform, opacity',
            }}
          >
            <source srcSet="/logo_transparent.webp" type="image/webp" />
            <img
              src="/logo_transparent.png"
              alt="Distributor Management System"
              className="w-full h-full object-contain pointer-events-none select-none"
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
        <source srcSet="/logo_transparent.webp" type="image/webp" />
        <img
          src="/logo_transparent.png"
          alt="Distributor Management System Logo"
          className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_4px_12px_rgba(16,185,129,0.20)]"
          loading="eager"
          decoding="sync"
        />
      </picture>
    </div>
  );
}
