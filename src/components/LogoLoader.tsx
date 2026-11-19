import React from 'react';
import AnimatedLogoVideo, { type AnimatedLogoVideoProps } from './AnimatedLogoVideo';

export interface LogoLoaderProps extends Omit<AnimatedLogoVideoProps, 'mode'> {
  text?: string;
}

export default function LogoLoader({ text, label, size = 'md', className = '', ...props }: LogoLoaderProps) {
  return (
    <AnimatedLogoVideo
      mode="loader"
      size={size}
      label={text || label}
      className={className}
      {...props}
    />
  );
}
