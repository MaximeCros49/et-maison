
import React from 'react';
import { ThresholdConfig } from '../types';

interface CategorySummaryCardProps {
  id: string;
  average: number;
  status: ThresholdConfig;
}

const CategorySummaryCard: React.FC<CategorySummaryCardProps> = ({ id, average, status }) => {
  const hexColor = status.color;
  
  return (
    <div className="bg-white/20 backdrop-blur-lg p-5 rounded-3xl border border-white/30 shadow-lg hover:shadow-xl transition-all group hover:-translate-y-1">
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-black text-white/80 uppercase tracking-widest">{id}</span>
        <div 
          style={{ 
            backgroundColor: `${hexColor}25`, 
            color: 'white', 
            borderColor: `${hexColor}90` 
          }}
          className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-tighter border-2 shadow-sm backdrop-blur-sm"
        >
          {status.label}
        </div>
      </div>
      <div className="flex items-baseline space-x-1">
        <span 
          className="text-3xl font-extrabold transition-colors text-white"
        >
          {average.toFixed(2)}
        </span>
      </div>
      <div className="mt-4 h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
        <div 
          className="h-full transition-all duration-1000"
          style={{ 
            width: `${Math.min((average / 15) * 100, 100)}%`,
            backgroundColor: hexColor
          }}
        ></div>
      </div>
    </div>
  );
};

export default CategorySummaryCard;
