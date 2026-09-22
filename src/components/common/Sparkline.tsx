import React, { useMemo } from 'react';

interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  isPositive?: boolean;
  color?: string;
  strokeWidth?: number;
  className?: string;
}

export const Sparkline: React.FC<SparklineProps> = ({
  data,
  width = 120,
  height = 36,
  isPositive = true,
  color,
  strokeWidth = 1.5,
  className = '',
}) => {
  const points = useMemo(() => {
    if (!data || data.length < 2) return '';
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const padding = 2;
    const innerHeight = height - padding * 2;
    const innerWidth = width - padding * 2;

    return data
      .map((val, idx) => {
        const x = padding + (idx / (data.length - 1)) * innerWidth;
        const y = padding + innerHeight - ((val - min) / range) * innerHeight;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [data, width, height]);

  const strokeColor = color || (isPositive ? '#10b981' : '#f43f5e');
  const gradientId = useMemo(() => `sparkline-grad-${Math.random().toString(36).substring(2, 9)}`, []);

  if (!data || data.length < 2) {
    return <div style={{ width, height }} className={`opacity-20 bg-neutral-800 rounded ${className}`} />;
  }

  // Create area polygon for subtle under-fill
  const areaPoints = useMemo(() => {
    if (!points) return '';
    const firstX = '2';
    const lastX = (width - 2).toString();
    const bottomY = (height - 2).toString();
    return `${firstX},${bottomY} ${points} ${lastX},${bottomY}`;
  }, [points, width, height]);

  return (
    <svg
      width={width}
      height={height}
      className={`overflow-visible ${className}`}
      viewBox={`0 0 ${width} ${height}`}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity={0.22} />
          <stop offset="100%" stopColor={strokeColor} stopOpacity={0.0} />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#${gradientId})`} />
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
};
