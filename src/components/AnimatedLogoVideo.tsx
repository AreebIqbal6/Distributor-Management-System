import React, { useState, useEffect, useRef } from 'react';

export interface AnimatedLogoVideoProps {
  mode?: 'loader' | 'hero' | 'splash';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  label?: string;
  onComplete?: () => void;
  loop?: boolean;
  autoPlay?: boolean;
  interactive?: boolean;
}

export default function AnimatedLogoVideo({
  mode = 'loader',
  size = 'md',
  className = '',
  label,
  onComplete,
  loop,
  autoPlay = true,
  interactive = true,
}: AnimatedLogoVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768 || window.innerHeight > window.innerWidth;
  });
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    const checkOrientation = () => {
      const mobile = window.innerWidth < 768 || window.innerHeight > window.innerWidth;
      setIsMobile(mobile);
    };

    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  // Size mapping for transparent loader and hero
  const sizeClasses: Record<string, string> = {
    xs: 'w-8 h-8',
    sm: 'w-12 h-12',
    md: 'w-20 h-20',
    lg: 'w-28 h-28',
    xl: 'w-36 h-36',
  };
  const sizeClass = sizeClasses[size] || sizeClasses.md;

  // Handle splash completion
  const handleEnded = () => {
    if (mode === 'splash') {
      setIsFadingOut(true);
      setTimeout(() => {
        onComplete?.();
      }, 400);
    }
  };

  const handleSkip = () => {
    if (mode === 'splash') {
      setIsFadingOut(true);
      setTimeout(() => {
        onComplete?.();
      }, 250);
    }
  };

  // Replay on click/touch for hero mode
  const handleHeroClick = () => {
    if (interactive && videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
  };

  // Ensure playback starts smoothly
  const handleLoadedData = () => {
    if (autoPlay && videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  };

  const shouldLoop = loop !== undefined ? loop : mode === 'loader';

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
            ref={videoRef}
            key={`splash-${splashWebm}`}
            autoPlay
            muted
            playsInline
            loop={false}
            preload="auto"
            onEnded={handleEnded}
            onLoadedData={handleLoadedData}
            onError={handleSkip}
            className="w-full h-full object-contain pointer-events-none"
          >
            <source src={splashWebm} type="video/webm" />
            <source src="/logo_loader.webm" type="video/webm" />
            <img
              src="/logo_loader.webp"
              alt="Distributor Management System"
              className="w-48 h-48 object-contain"
            />
          </video>
        </div>

        {/* Minimalist skip pill */}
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

  // 2. TRANSPARENT CIRCLE-SPINNER REPLACEMENT (LOADER MODE)
  if (mode === 'loader') {
    return (
      <div className={`flex flex-col items-center justify-center ${className}`}>
        <div className={`relative ${sizeClass} flex items-center justify-center select-none`}>
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            loop={shouldLoop}
            preload="auto"
            onLoadedData={handleLoadedData}
            className="w-full h-full object-contain pointer-events-none"
          >
            <source src="/logo_loader.webm" type="video/webm" />
            <img
              src="/logo_loader.webp"
              alt="Loading..."
              className="w-full h-full object-contain pointer-events-none drop-shadow-sm"
            />
          </video>
        </div>
        {label && (
          <p className="mt-3 text-xs sm:text-sm font-medium tracking-tight text-slate-500 dark:text-zinc-400 text-center animate-pulse">
            {label}
          </p>
        )}
      </div>
    );
  }

  // 3. HERO EMBLEM MODE (Used in Auth / Booker Login / Role Selection cards)
  return (
    <div
      onClick={handleHeroClick}
      title={interactive ? 'Click to replay animation' : undefined}
      className={`relative ${sizeClass} flex items-center justify-center transition-transform duration-300 ${
        interactive ? 'cursor-pointer hover:scale-105 active:scale-95' : ''
      } ${className}`}
    >
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        loop={shouldLoop}
        preload="auto"
        onLoadedData={handleLoadedData}
        className="w-full h-full object-contain pointer-events-none"
      >
        <source src="/logo_loader.webm" type="video/webm" />
        <img
          src="/logo_loader.webp"
          alt="DMS Logo"
          className="w-full h-full object-contain pointer-events-none"
        />
      </video>
    </div>
  );
}
