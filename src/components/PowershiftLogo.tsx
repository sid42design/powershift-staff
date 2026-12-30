import React from 'react';
import {
  POWERSHIFT_MARK_PATH,
  POWERSHIFT_WORD_PATHS,
  POWERSHIFT_WORD_POLYGONS,
  POWERSHIFT_WORD_RECT,
} from '../utils/powershiftLogoSvg';

interface PowershiftLogoProps {
  className?: string;
  height?: number;
  variant?: 'dark-ui' | 'light-paper' | 'monochrome-dark';
  accentMark?: boolean;
}

export const PowershiftLogo: React.FC<PowershiftLogoProps> = ({
  className = '',
  height = 24,
  variant = 'dark-ui',
  accentMark = true,
}) => {
  const width = Math.round((height / 25) * 150);
  const wordColor = variant === 'dark-ui' ? '#ffffff' : '#111114';
  const markColor =
    variant === 'monochrome-dark'
      ? '#111114'
      : accentMark
      ? '#bce13a'
      : wordColor;

  return (
    <svg
      viewBox="0 0 150 25"
      width={width}
      height={height}
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Powershift"
    >
      <g>
        <path fill={markColor} d={POWERSHIFT_MARK_PATH} />
        {POWERSHIFT_WORD_PATHS.map((d, i) => (
          <path key={i} fill={wordColor} d={d} />
        ))}
        {POWERSHIFT_WORD_POLYGONS.map((points, i) => (
          <polygon key={i} fill={wordColor} points={points} />
        ))}
        <rect
          fill={wordColor}
          x={POWERSHIFT_WORD_RECT.x}
          y={POWERSHIFT_WORD_RECT.y}
          width={POWERSHIFT_WORD_RECT.width}
          height={POWERSHIFT_WORD_RECT.height}
        />
      </g>
    </svg>
  );
};
