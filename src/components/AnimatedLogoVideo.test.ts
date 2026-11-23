import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import AnimatedLogoVideo from './AnimatedLogoVideo';

describe('AnimatedLogoVideo Component', () => {
  it('renders in loader mode with calibrated come-and-go keyframes and label', () => {
    const html = renderToStaticMarkup(
      React.createElement(AnimatedLogoVideo, {
        mode: 'loader',
        size: 'xl',
        label: 'Loading portal...',
      })
    );

    expect(html).toContain('Loading portal...');
    expect(html).toContain('logo_transparent.webp');
    expect(html).toContain('logo_transparent.png');
    expect(html).toContain('dms-come-and-go');
    expect(html).toContain('dms-glow-breathe');
  });

  it('renders in hero mode with proper size and accessibility title', () => {
    const html = renderToStaticMarkup(
      React.createElement(AnimatedLogoVideo, {
        mode: 'hero',
        size: 'lg',
        interactive: true,
      })
    );

    expect(html).toContain('Distributor Management System');
    expect(html).toContain('logo_transparent.webp');
    expect(html).toContain('cursor-pointer');
  });

  it('renders in splash mode with video element, tap-to-skip button and fallback', () => {
    const html = renderToStaticMarkup(
      React.createElement(AnimatedLogoVideo, {
        mode: 'splash',
      })
    );

    expect(html).toContain('Skip Intro');
    expect(html).toContain('<video');
    expect(html).toContain('logo_transparent.webp');
  });

  it('supports all standard responsive sizes gracefully', () => {
    const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
    for (const size of sizes) {
      const html = renderToStaticMarkup(
        React.createElement(AnimatedLogoVideo, {
          mode: 'loader',
          size,
        })
      );
      expect(html).toContain('logo_transparent.png');
    }
  });
});
