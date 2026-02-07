
import React from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend,
  ReferenceLine,
  Label
} from 'recharts';
import { CategoryData } from '../types';
import { COLOR_MAP, MONTHS } from '../constants';

interface TrendChartProps {
  data: CategoryData[];
  targetValue: number;
  currentPeriod: { month: string; year: number };
}

const TrendChart: React.FC<TrendChartProps> = ({ data, targetValue, currentPeriod }) => {
  // Calcul du nombre de jours dans le mois sélectionné
  const monthIndex = MONTHS.indexOf(currentPeriod.month);
  const daysInMonth = new Date(currentPeriod.year, monthIndex + 1, 0).getDate();

  // Transformation des données pour Recharts : un objet par jour pour TOUS les jours du mois
  const chartData = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const dayObj: any = { day };
    data.forEach(cat => {
      const val = cat.days.find(d => d.day === day)?.value;
      if (val !== null && val !== undefined) {
        dayObj[cat.id] = parseFloat(val.toFixed(2));
      }
    });
    return dayObj;
  });

  // Palette mise à jour
  const seriesColors = [
    COLOR_MAP.indigo, // CDD1 - Bleu Profond
    COLOR_MAP.emerald, // CDD2 - Vert
    COLOR_MAP.orange, // CDD3 - Orange
    COLOR_MAP.violet, // CDD4 - Violet
    COLOR_MAP.sky     // CDD5 - Bleu Ciel
  ];

  return (
    <div className="w-full h-[380px] mt-4 bg-white/30 backdrop-blur-md rounded-[2.5rem] p-6 border border-white/20 shadow-inner">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 10, right: 30, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.4)" />
          <XAxis 
            dataKey="day" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 10, fontWeight: 800 }}
            dy={10}
            interval={0}
            ticks={Array.from({length: daysInMonth}, (_, i) => i + 1)}
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 10, fontWeight: 800 }}
            domain={[0, 'auto']}
          />
          <Tooltip 
            contentStyle={{ 
              borderRadius: '20px', 
              border: 'none', 
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
              padding: '16px',
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(8px)'
            }}
            itemStyle={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', padding: '2px 0' }}
            labelStyle={{ marginBottom: '8px', fontWeight: 900, color: '#1e293b', fontSize: '14px' }}
            cursor={{ stroke: 'rgba(255,255,255,0.3)', strokeWidth: 2 }}
          />
          <Legend 
            verticalAlign="top" 
            align="right" 
            iconType="circle"
            iconSize={10}
            wrapperStyle={{ paddingBottom: '20px', fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', color: 'white' }}
          />
          
          <ReferenceLine 
            y={targetValue} 
            stroke="#ef4444" 
            strokeDasharray="8 4" 
            strokeWidth={4}
          >
            <Label 
              value={`Cible: ${targetValue.toFixed(1)}`} 
              position="top" 
              fill="#ef4444" 
              fontSize={10} 
              fontWeight={900} 
              offset={10}
            />
          </ReferenceLine>

          {data.map((cat, index) => (
            <Line
              key={cat.id}
              type="monotone"
              dataKey={cat.id}
              name={cat.id}
              stroke={seriesColors[index % seriesColors.length]}
              strokeWidth={5}
              dot={{ r: 4, strokeWidth: 2, fill: '#fff', stroke: seriesColors[index % seriesColors.length] }}
              activeDot={{ r: 7, strokeWidth: 0, fill: seriesColors[index % seriesColors.length] }}
              animationDuration={1500}
              connectNulls={true}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default TrendChart;
