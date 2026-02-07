
import React from 'react';
import { Target, AlertCircle, CheckCircle2, AlertTriangle } from 'lucide-react';
import { ThresholdConfig } from '../types';

interface MetricsHeaderProps {
  globalScore: number;
  monthlyAverage: number;
  thresholds: ThresholdConfig[];
}

const MetricsHeader: React.FC<MetricsHeaderProps> = ({ globalScore, monthlyAverage, thresholds }) => {
  const excellence = thresholds.find(t => t.id === 'excellence')!;
  const target = thresholds.find(t => t.id === 'target')!;
  const attention = thresholds.find(t => t.id === 'attention')!;
  const horsCible = thresholds.find(t => t.id === 'horsCible')!;

  // Monthly Status logic
  let monthlyStatus = horsCible;
  if (monthlyAverage < excellence.value) monthlyStatus = excellence;
  else if (monthlyAverage <= target.value) monthlyStatus = target;
  else if (monthlyAverage <= attention.value) monthlyStatus = attention;
  const monthlyHex = monthlyStatus.color;

  // Global Status logic
  let globalStatus = horsCible;
  if (globalScore < excellence.value) globalStatus = excellence;
  else if (globalScore <= target.value) globalStatus = target;
  else if (globalScore <= attention.value) globalStatus = attention;
  const globalHex = globalStatus.color;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-8">
      {/* GLOBAL SCORE CARD */}
      <div 
        className="md:col-span-12 lg:col-span-8 bg-white/25 backdrop-blur-2xl p-8 rounded-[2.5rem] shadow-xl border border-white/30 flex flex-col md:flex-row items-center justify-between relative overflow-hidden transition-all duration-1000 group"
      >
        {/* Visual decoration */}
        <div 
          style={{ backgroundColor: `${globalHex}30` }}
          className="absolute -right-4 -top-4 w-48 h-48 rounded-full opacity-60 transition-all group-hover:scale-125 pointer-events-none"
        ></div>

        <div className="w-full md:w-auto z-10">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-white/70 uppercase tracking-[0.2em] mb-1 ml-1">Ecart type annuel</span>
            <div className="flex items-baseline space-x-4">
              <h2 className="text-[7.5rem] font-black text-white tracking-tighter leading-none">
                {globalScore.toFixed(2)}
              </h2>
            </div>
          </div>
        </div>

        {/* TARGET SUB-CARD */}
        <div className="mt-8 md:mt-0 w-full md:w-[35%] bg-white/15 backdrop-blur-md rounded-[2rem] p-7 border border-white/40 flex flex-col items-center justify-center z-10 transition-all hover:bg-white/25 group/target">
          <div className="bg-white p-4 rounded-2xl mb-4 shadow-sm border border-slate-100 group-hover/target:scale-110 transition-transform">
             <Target size={32} className="text-[#0069b3]" />
          </div>
          <p className="text-[10px] text-white/60 font-black uppercase tracking-[0.2em] mb-1">Objectif Cible</p>
          <div className="flex items-baseline space-x-1">
            <span className="text-4xl font-black text-white tracking-tighter">
              <span className="text-white/40 mr-1.5">≤</span>{target.value.toFixed(2)}
            </span>
          </div>
          <div className="mt-4 w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div 
              className="h-full transition-all duration-1000"
              style={{ 
                width: `${Math.min((globalScore / 15) * 100, 100)}%`,
                backgroundColor: globalHex
              }}
            ></div>
          </div>
        </div>
      </div>

      {/* MONTHLY AVERAGE CARD */}
      <div className="md:col-span-12 lg:col-span-4 bg-white/25 backdrop-blur-2xl p-8 rounded-[2.5rem] shadow-xl border border-white/30 flex flex-col justify-between transition-all hover:shadow-2xl relative overflow-hidden group">
        <div 
          style={{ backgroundColor: `${monthlyHex}30` }}
          className="absolute -right-4 -top-4 w-32 h-32 rounded-full opacity-60 transition-all group-hover:scale-125"
        ></div>
        
        <div>
          <div className="flex items-center mb-8 relative">
            <div>
              <span className="block text-white/70 text-[10px] font-black uppercase tracking-[0.2em] leading-none mb-1">Période en cours</span>
              <span className="text-sm font-bold text-white">Moyenne du mois</span>
            </div>
          </div>

          <div className="flex items-baseline space-x-2 relative">
            <div className="text-7xl font-black text-white tracking-tighter">
              {monthlyAverage.toFixed(2)}
            </div>
          </div>
        </div>

        <div className="mt-8 relative">
          <div 
            style={{ 
              backgroundColor: `${monthlyHex}20`, 
              borderColor: `${monthlyHex}90`,
              color: 'white' 
            }}
            className="flex items-center space-x-3 p-4 rounded-2xl border-2 shadow-sm backdrop-blur-sm"
          >
             {monthlyStatus.id === 'excellence' || monthlyStatus.id === 'target' ? (
              <CheckCircle2 size={18} className="text-white" />
             ) : monthlyStatus.id === 'attention' ? (
              <AlertTriangle size={18} className="text-white" />
             ) : (
              <AlertCircle size={18} className="text-white" />
             )}
             <span className="text-[11px] font-black uppercase tracking-[0.1em]">
               {monthlyStatus.label}
             </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MetricsHeader;
