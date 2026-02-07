
import React from 'react';
import { ThresholdConfig } from '../types';
import { COLOR_MAP } from '../constants';

interface HeatmapCellProps {
  value: number | null;
  size?: 'sm' | 'md';
  thresholds: ThresholdConfig[];
  fullWidth?: boolean;
}

const interpolateColors = (color1: string, color2: string, factor: number) => {
  // Simple check for hex format
  const parseColor = (c: string) => {
    if (c.startsWith('#')) {
      const r = parseInt(c.substring(1, 3), 16);
      const g = parseInt(c.substring(3, 5), 16);
      const b = parseInt(c.substring(5, 7), 16);
      return { r, g, b };
    }
    // Fallback if not hex (shouldn't happen with our picker)
    return { r: 128, g: 128, b: 128 };
  };

  const { r: r1, g: g1, b: b1 } = parseColor(color1);
  const { r: r2, g: g2, b: b2 } = parseColor(color2);

  const r = Math.round(r1 + factor * (r2 - r1));
  const g = Math.round(g1 + factor * (g2 - g1));
  const b = Math.round(b1 + factor * (b2 - b1));

  return `rgb(${r}, ${g}, ${b})`;
};

const HeatmapCell: React.FC<HeatmapCellProps> = ({ value, size = 'md', thresholds, fullWidth = false }) => {
  const getStyle = (val: number | null) => {
    if (val === null) return { backgroundColor: 'transparent' };

    const excellence = thresholds.find(t => t.id === 'excellence')?.color || '#00ff11';
    const target = thresholds.find(t => t.id === 'target')?.color || '#75ff7e';
    const attention = thresholds.find(t => t.id === 'attention')?.color || '#9ff95a';
    const horsCible = thresholds.find(t => t.id === 'horsCible')?.color || '#f5a59d';

    const excVal = thresholds.find(t => t.id === 'excellence')!.value;
    const targetVal = thresholds.find(t => t.id === 'target')!.value;
    const attVal = thresholds.find(t => t.id === 'attention')!.value;

    let baseColor = '';

    if (val < excVal) {
      baseColor = excellence;
    } else if (val <= targetVal) {
      const factor = (val - excVal) / (targetVal - excVal);
      baseColor = interpolateColors(excellence, target, factor);
    } else if (val <= attVal) {
      const factor = (val - targetVal) / (attVal - targetVal);
      baseColor = interpolateColors(target, attention, factor);
    } else {
      const factor = Math.min((val - attVal) / 2, 1);
      baseColor = interpolateColors(attention, horsCible, factor);
    }

    return {
      backgroundColor: baseColor,
      backgroundImage: 'linear-gradient(135deg, rgba(255,255,255,0.15) 0%, rgba(0,0,0,0.05) 100%)',
      boxShadow: `0 4px 12px ${baseColor}33`
    };
  };

  const widthClass = fullWidth ? 'w-full' : (size === 'sm' ? 'w-9' : 'w-11');
  const heightClass = size === 'sm' ? 'h-9' : 'h-11';
  const textClass = size === 'sm' ? 'text-[10px]' : 'text-xs';
  
  const cellStyle = getStyle(value);

  return (
    <div 
      style={cellStyle}
      className={`
        ${widthClass} ${heightClass} ${textClass}
        flex items-center justify-center
        rounded-md font-bold transition-all duration-500
        hover:scale-[1.1] hover:z-20 cursor-default
        border border-white/20 text-white
        ${value === null ? 'bg-slate-100 !text-slate-300 shadow-none border-transparent' : ''}
      `}
    >
      {value !== null ? value.toFixed(1) : '–'}
    </div>
  );
};

export default HeatmapCell;
