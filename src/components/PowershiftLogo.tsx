import React from 'react';
import psBlackLogo from '../assets/ps-black.png';
import psWhiteLogo from '../assets/ps-white.png';

interface PowershiftLogoProps {
  className?: string;
  height?: number;
  variant?: 'dark-ui' | 'light-paper';
  flushLeft?: boolean;
}

export const PowershiftLogo: React.FC<PowershiftLogoProps> = ({
  className = '',
  height = 30,
  variant = 'dark-ui',
  flushLeft = false,
}) => {
  const src = variant === 'light-paper' ? psBlackLogo : psWhiteLogo;
  const width = Math.round((height / 67) * 300);
  const leftComp = flushLeft ? -Math.round((15 / 300) * width) : 0;

  return (
    <img
      src={src}
      alt="Powershift"
      width={width}
      height={height}
      className={className}
      draggable={false}
      style={{
        display: 'block',
        height,
        width: 'auto',
        objectFit: 'contain',
        flexShrink: 0,
        marginLeft: leftComp || undefined,
      }}
    />
  );
};
