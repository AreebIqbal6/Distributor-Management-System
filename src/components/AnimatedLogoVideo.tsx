import React, { useState, useEffect, useRef } from 'react';

export interface AnimatedLogoVideoProps {
  mode?: 'loader' | 'hero' | 'splash';
  className?: string;
  label?: string;
  onComplete?: () => void;
  loop?: boolean;
  autoPlay?: boolean;
  interactive?: boolean;
}

export default function AnimatedLogoVideo({
  mode = 'loader',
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
  const [hasError, setHasError] = useState(false);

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

  // Determine video sources based on orientation
  const mp4Src = isMobile ? '/intro_mobile.mp4' : '/intro_pc.mp4';
  const webmSrc = isMobile ? '/intro_mobile.webm' : '/intro_pc.webm';
  const posterSrc = isMobile ? '/intro_final_frame_mobile.webp' : '/intro_final_frame_pc.webp';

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

  // Determine loop behavior
  const shouldLoop = loop !== undefined ? loop : mode === 'loader';

  if (mode === 'splash') {
    return (
      <div 
        onClick={handleSkip}
        className={`fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-white transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] select-none ${
          isFadingOut ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
        }`}
        style={{ willChange: 'opacity, transform' }}
      >
        <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            key={mp4Src}
            autoPlay
            muted
            playsInline
            loop={false}
            preload="auto"
            poster={posterSrc}
            onEnded={handleEnded}
            onLoadedData={handleLoadedData}
            onError={() => {
              setHasError(true);
              // Fallback dismiss after 1s if video fails
              setTimeout(handleSkip, 1000);
            }}
            className="w-full h-full object-cover sm:object-contain transition-opacity duration-300"
          >
            <source src={webmSrc} type="video/webm" />
            <source src={mp4Src} type="video/mp4" />
            <img src="/logo_transparent.png" alt="Distributor Management System" className="w-48 h-48 object-contain" />
          </video>
        </div>

        {/* Minimalist skip pill */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleSkip();
          }}
          className="absolute bottom-6 right-6 px-4 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 bg-slate-100/80 hover:bg-slate-200/90 backdrop-blur-md rounded-full shadow-sm transition-all active:scale-95 border border-slate-200/60"
        >
          Skip Intro
        </button>
      </div>
    );
  }

  if (mode === 'loader') {
    return (
      <div className={`flex flex-col items-center justify-center p-6 ${className || 'min-h-[280px] w-full'}`}>
        <div className="relative w-44 h-44 sm:w-56 sm:h-56 rounded-2xl overflow-hidden bg-white/60 dark:bg-zinc-900/40 backdrop-blur-md border border-slate-100 dark:border-zinc-800/80 shadow-sm flex items-center justify-center p-2">
          {!hasError ? (
            <video
              ref={videoRef}
              key={`loader-${mp4Src}`}
              autoPlay
              muted
              playsInline
              loop={shouldLoop}
              preload="auto"
              poster={posterSrc}
              onLoadedData={handleLoadedData}
              onError={() => setHasError(true)}
              className="w-full h-full object-contain rounded-xl"
            >
              <source src={webmSrc} type="video/webm" />
              <source src={mp4Src} type="video/mp4" />
              <img src="/logo_transparent.png" alt="DMS" className="w-24 h-24 object-contain animate-pulse" />
            </video>
          ) : (
            <img src="/logo_transparent.png" alt="DMS" className="w-24 h-24 object-contain animate-pulse" />
          )}
        </div>
        {label && (
          <p className="mt-4 text-xs sm:text-sm font-medium tracking-wide text-slate-600 dark:text-zinc-400 animate-pulse text-center">
            {label}
          </p>
        )}
      </div>
    );
  }

  // Hero Mode (used inside Auth / Login / Role cards)
  return (
    <div 
      onClick={handleHeroClick}
      title={interactive ? 'Click to replay animation' : undefined}
      className={`relative rounded-2xl overflow-hidden bg-white/80 dark:bg-zinc-900/80 border border-slate-200/80 dark:border-zinc-800 shadow-sm group ${
        interactive ? 'cursor-pointer hover:shadow-md hover:border-slate-300 dark:hover:border-zinc-700 active:scale-95' : ''
      } transition-all duration-300 ${className || 'w-28 h-28'}`}
    >
      {!hasError ? (
        <video
          ref={videoRef}
          key={`hero-${mp4Src}`}
          autoPlay
          muted
          playsInline
          loop={shouldLoop}
          preload="auto"
          poster={posterSrc}
          onLoadedData={handleLoadedData}
          onError={() => setHasError(true)}
          className="w-full h-full object-contain p-1 rounded-xl transition-transform duration-300 group-hover:scale-105"
        >
          <source src={webmSrc} type="video/webm" />
          <source src={mp4Src} type="video/mp4" />
          <img src="/logo_transparent.png" alt="DMS" className="w-full h-full object-contain" />
        </video>
      ) : (
        <img src="/logo_transparent.png" alt="DMS" className="w-full h-full object-contain p-2" />
      )}
    </div>
  );
}
